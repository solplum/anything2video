import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileDigest, writeJson} from '../files.mjs';
import {cropBox, home, id, local, presenter, sourceKey, studioWorker, worker} from './library.mjs';
import {pickups} from './cache.mjs';

export function driveTakes({root,plan,run,shelf},cuts,timeline,assets) {
  const requests = new Map();
  const active = cuts.filter(c=>c.kind==='host' || c.hostPip);
  if (!active.length) return;
  const audio = path.join(run,'audio_narration.wav');
  const work = local(root,'work/presenter');
  fs.mkdirSync(work,{recursive:true});
  let cast;
  for (const cut of active) {
    const ref = cut.kind==='host'?cut.take:cut.hostPip;
    if (typeof ref==='object' && ref?.assetId) {
      if (!assets.has(id(ref.assetId))) throw new Error('Missing external presenter '+ref.assetId);
      cut.crop = cropBox(ref.crop);
      continue;
    }
    const takeId = id(typeof ref==='string'?ref:ref?.id,'take');
    cast ??= presenter(plan.presenter);
    const take = cast.takes.find(t=>t.id===takeId);
    if (!take) throw new Error('Unknown presenter take ' + takeId);
    const offset = ref?.offset??0;
    const beat = timeline.beats.find(b=>b.id===cut.beat);
    const frames = beat.to-beat.from+1;
    if (!Number.isFinite(offset) || offset<0 || offset+Math.ceil(frames*25/30)/25 > take.durationSec+.001)
      throw new Error('Short presenter plate for '+cut.beat+'. Split the beat or choose a longer take.');
    const k = sourceKey(beat.id,take.id,offset);
    if (!requests.has(k)) {
      const wav = path.join(work,k+'.wav');
      execFileSync('ffmpeg',['-v','error','-y','-ss',String((beat.from-1)/30),'-t',String(frames/30),'-i',audio,
        '-ar','16000','-ac','1',wav],{windowsHide:true});
      const video = local(cast.dir,take.video);
      const matrix = execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=color_space',
        '-of','csv=p=0',video],{encoding:'utf8',windowsHide:true}).trim();
      const spec = {size:[take.width,take.height],offset,frames,matrix,batch:12,steps:20,guidance:1.5,seed:124};
      const key = sourceKey(spec,cast.hashes[take.video],fileDigest(wav),fileDigest(studioWorker('latent')));
      const output = path.join(work,key+'.mp4');
      shelf?.request(cut.beat,output);
      const assetId = 'take-'+key.slice(0,16);
      requests.set(k,{id:assetId,video,audio:wav,output,...spec});
      assets.set(assetId,{id:assetId,file:output,license:cast.license});
    }
    cut[cut.kind==='host'?'take':'hostPip']={assetId:requests.get(k).id,sourceFrame:cut.from-beat.from+1};
    cut.crop = cropBox(take.crop);
  }
  pickups(work,[...requests.values()],(tasks,ticket)=>{
    writeJson(ticket,tasks);
    verifyDriver();
    worker('drive','latent',[ticket],work);
  });
}

function verifyDriver() {
  const expected = {
    'checkpoints/latentsync_unet.pt':'0a478e89eb660f82da4c35dbdde8a5adfb27f99d1b4e50edd03729e1e98316d3',
    'checkpoints/whisper/tiny.pt':'65147644a518d12f04e32d6f3b26facc3f8dd46e5390956a9424a650c0ce22b9',
    'vae/diffusion_pytorch_model.safetensors':'a1d993488569e928462932c8c38a0760b874d166399b14414135bd9c42df5815',
  };
  for (const [name,digest] of Object.entries(expected))
    if (fileDigest(local(home,'engines/latent/'+name))!==digest) throw new Error('Invalid LatentSync model: '+name);
}
