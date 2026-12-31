"""Low-memory inference adapter for the official LatentSync 1.6 UNet and Whisper encoder."""
from pathlib import Path
import gc
import json
import math
import os
import subprocess
import sys
import time

import cv2
import mediapipe as mp
import numpy as np
import torch
import torch.nn.functional as F
from accelerate import init_empty_weights
from diffusers import AutoencoderKL, DDIMScheduler
from omegaconf import OmegaConf

ROOT = Path(os.environ["A2V_STUDIO_HOME"]) / "engines/latent"
SOURCE = ROOT / "upstream"
sys.path.insert(0, str(SOURCE))
from latentsync.models.unet import UNet3DConditionModel
from latentsync.whisper.audio2feature import Audio2Feature

DTYPE = torch.float16
SCALE = .18215
SIZE = 512
FPS = 25


def read_exact(stream, size):
    frame = stream.read(size)
    if len(frame) != size:
        raise ValueError("Presenter take ended before the requested out point")
    return frame


def faces(task, count):
    video = task["video"]
    width, height = task["size"]
    filters = "fps=25"
    if task.get("matrix") == "smpte170m":
        filters += ",scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,format=yuv420p"
    args = ["ffmpeg","-nostdin","-v","error","-ss",str(task["offset"]),"-i",video,
            "-an","-vf",filters,"-frames:v",str(count),"-pix_fmt","rgb24","-f","rawvideo","-"]
    # The model uses two brow centers and a nose center in a 75 by 100 reference crop.
    target = np.float32([[17,20],[58,20],[37.5,40]]) * (SIZE/256 * 2.8)
    ref = np.array([[SIZE/420,0,0],[0,SIZE/560,0]],dtype=np.float32)
    saved, aligned, transforms = [], [], []
    with subprocess.Popen(args, stdout=subprocess.PIPE) as stream, mp.solutions.face_mesh.FaceMesh(
            static_image_mode=False, max_num_faces=1, min_detection_confidence=.6, min_tracking_confidence=.6) as detector:
        for i in range(count):
            image = np.frombuffer(read_exact(stream.stdout,width*height*3),np.uint8).reshape(height,width,3)
            result = detector.process(image)
            if not result.multi_face_landmarks:
                raise ValueError(f"Missing face on frame {i+1} of {task['id']}")
            points = np.float32([[p.x*width,p.y*height] for p in result.multi_face_landmarks[0].landmark])
            coords = np.float32([points[ix].mean(axis=0) for ix in
                                 [[70,63,105,66,107],[336,296,334,293,300],[168,197,5,4]]])
            a = coords - coords.mean(axis=0)
            b = target - target.mean(axis=0)
            scale = np.sum(a*b)/np.sum(a*a)
            rotation = np.sum(a[:,0]*b[:,1]-a[:,1]*b[:,0])/np.sum(a*a)
            linear = np.float32([[scale,-rotation],[rotation,scale]])
            matrix = np.column_stack((linear,target.mean(axis=0)-linear @ coords.mean(axis=0)))
            if transforms:
                matrix = .7*matrix + .3*previous
            previous = matrix
            matrix = ref[:,:2] @ matrix
            mouth = cv2.transform(points[[13,14,61,291]][None],matrix)[0].mean(axis=0)
            if not (125 < mouth[0] < 387 and 194 < mouth[1] < 395):
                raise ValueError(f"Unstable facial landmarks at frame {i+1}")
            saved.append(image)
            aligned.append(cv2.warpAffine(image,matrix,(SIZE,SIZE),flags=cv2.INTER_CUBIC))
            transforms.append((cv2.invertAffineTransform(matrix),mouth))
        if stream.wait():
            raise RuntimeError("FFmpeg could not extract presenter frames")
    return saved,np.stack(aligned),transforms


def network():
    settings = OmegaConf.load(SOURCE/"configs/unet/stage2_512.yaml")
    with init_empty_weights():
        model = UNet3DConditionModel.from_config(OmegaConf.to_container(settings.model))
    # Stream weights from the mapped checkpoint instead of allocating a second UNet in host RAM.
    state = torch.load(ROOT/"checkpoints/latentsync_unet.pt", map_location="cpu",
                       weights_only=True, mmap=True)["state_dict"]
    tensors = {k:v.to("cuda",dtype=DTYPE) for k,v in state.items()}
    torch.nn.Module.load_state_dict(model,tensors,strict=True,assign=True)
    return model.eval()


def frames_first(data):
    return data[0].permute(1,0,2,3)


def video_latent(data):
    return data.permute(1,0,2,3).unsqueeze(0)


def drive(model,vae,scheduler,images,embeddings,mask,task):
    batch = task["batch"]
    steps = task["steps"]
    scheduler.set_timesteps(steps,device="cuda")
    generator = torch.Generator(device="cuda").manual_seed(task["seed"])
    noise = torch.randn((1,4,1,64,64),generator=generator,device="cuda",dtype=DTYPE)
    count = len(images)
    for start in range(0,count,batch):
        end = min(start+batch,count)
        pixels = torch.from_numpy(images[start:end]).permute(0,3,1,2).to("cuda",dtype=DTYPE)/127.5-1
        def encode(x):
            return video_latent(vae.encode(x).latent_dist.sample(generator=generator) * SCALE)
        binary = video_latent(F.interpolate(mask,size=(64,64)).expand(len(pixels),1,64,64))
        features = torch.cat([binary,encode(pixels*mask),encode(pixels)],dim=1)
        z = noise.repeat(1,1,len(pixels),1,1) * scheduler.init_noise_sigma
        positive = embeddings[start:end].to(device="cuda",dtype=DTYPE)
        silent = torch.zeros_like(positive)
        for t in scheduler.timesteps:
            x = torch.cat([scheduler.scale_model_input(z,t),features],dim=1)
            predicted = model(x,t,encoder_hidden_states=positive).sample
            if task["guidance"]>1:
                baseline = model(x,t,encoder_hidden_states=silent).sample
                predicted = baseline + task["guidance"]*(predicted-baseline)
            z = scheduler.step(predicted,t,z).prev_sample
        decoded = vae.decode(frames_first(z)/SCALE).sample
        if not torch.isfinite(decoded).all():
            raise RuntimeError("Nonfinite face reconstruction")
        yield ((decoded*.5+.5).clamp(0,1)*255).round().byte().permute(0,2,3,1).cpu().numpy()
        print(f"[lip] {task['id']} {end}/{count} peak {torch.cuda.max_memory_allocated()/2**20:.0f} MiB",flush=True)


def restore(original,generated,warp):
    affine,mouth = warp
    alpha = np.zeros((SIZE,SIZE),np.float32)
    cv2.ellipse(alpha,tuple(np.rint(mouth).astype(int)),(121,76),0,0,360,1,-1)
    alpha = cv2.GaussianBlur(alpha,(0,0),16)
    size = original.shape[1],original.shape[0]
    blend = cv2.warpAffine(alpha,affine,size)[:,:,None]
    lower = cv2.warpAffine(generated,affine,size,flags=cv2.INTER_CUBIC)
    return (original*(1-blend)+lower*blend+.5).clip(0,255).astype(np.uint8)


def render(task,model,vae,scheduler,encoder,mask):
    started = time.perf_counter()
    audio = Path(task["audio"])
    duration = task["frames"]/30
    count = math.ceil(duration*FPS)
    tmp = Path(task["output"]).with_suffix(".part.mp4")
    frames,crops,warps = faces(task,count)
    feats = encoder.audio2feat(str(audio))
    embeddings = torch.stack([encoder.get_sliced_feature(feats,i,fps=FPS)[0] for i in range(count)])
    width,height = task["size"]
    args = ["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{width}x{height}",
            "-r","25","-i","-","-an","-vf","scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,fps=30,tpad=stop_mode=clone:stop=1",
            "-frames:v",str(task["frames"]),"-c:v","libx264","-g","30","-pix_fmt","yuv420p",
            "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-crf","14","-threads","4",str(tmp)]
    with subprocess.Popen(args,stdin=subprocess.PIPE) as writer:
        i = 0
        try:
            for group in drive(model,vae,scheduler,crops,embeddings,mask,task):
                for patch in group:
                    writer.stdin.write(restore(frames[i],patch,warps[i]).tobytes())
                    i += 1
        finally:
            writer.stdin.close()
        if writer.wait()!=0 or i!=count:
            raise RuntimeError("Incomplete 30fps transcode")
    tmp.replace(task["output"])
    print(f"[lip] {task['id']} {duration:.2f}s in {time.perf_counter()-started:.1f}s",flush=True)


@torch.inference_mode()
def run(tasks):
    torch.set_num_threads(4)
    cv2.setNumThreads(2)
    scheduler = DDIMScheduler.from_pretrained(str(SOURCE/"configs"),local_files_only=True)
    encoder = Audio2Feature(model_path=str(ROOT/"checkpoints/whisper/tiny.pt"),device="cpu")
    vae = AutoencoderKL.from_pretrained(str(ROOT/"vae"),torch_dtype=DTYPE,local_files_only=True).to("cuda").eval()
    vae.enable_slicing()
    model = network()
    gc.collect()
    torch.cuda.empty_cache()
    raw = cv2.imread(str(SOURCE/"latentsync/utils/mask.png"),cv2.IMREAD_GRAYSCALE)
    keep = cv2.resize(raw,(SIZE,SIZE),interpolation=cv2.INTER_LANCZOS4)
    mask = torch.from_numpy(keep).to("cuda",dtype=DTYPE)[None,None]/255
    for task in tasks:
        render(task,model,vae,scheduler,encoder,mask)


if __name__ == "__main__":
    run(json.loads(Path(sys.argv[1]).read_bytes()))
