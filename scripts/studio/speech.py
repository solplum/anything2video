"""Create independent dry pickups using the enrolled speaker's reference."""
from pathlib import Path
import json
import os
import random
import sys

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel


def render(spec):
    weights = Path(os.environ["A2V_STUDIO_HOME"]) / "engines/speech/Qwen"
    model = Qwen3TTSModel.from_pretrained(
        str(weights), device_map="cuda:0", dtype=torch.bfloat16,
        attn_implementation="sdpa", local_files_only=True,
    )
    prompt = model.create_voice_clone_prompt(
        ref_audio=spec["anchor"], ref_text=spec["anchorText"], x_vector_only_mode=False
    )
    with torch.inference_mode():
        for task in spec["lines"]:
            seed = task["seed"]
            random.seed(seed)
            torch.manual_seed(seed)
            np.random.seed(seed)
            wavs, sr = model.generate_voice_clone(
                text=task["text"], language="English", voice_clone_prompt=prompt,
                non_streaming_mode=True, temperature=.78, top_p=.92, top_k=42,
                subtalker_temperature=.82, repetition_penalty=1.045, max_new_tokens=520,
            )
            samples = wavs[0].reshape(-1)
            peak = np.max(np.abs(samples))
            if not np.isfinite(peak) or peak < .003 or len(samples) >= 40 * sr:
                raise ValueError("Check recording for " + task["id"])
            dest = Path(task["output"])
            tmp = dest.with_suffix(".part.wav")
            sf.write(tmp, samples * (.9 / max(.1, peak)), sr, subtype="PCM_24")
            tmp.replace(dest)
            print(f"[voice] {task['id']} {len(samples)/sr:.2f}s at {sr} Hz", flush=True)


if __name__ == "__main__":
    render(json.loads(Path(sys.argv[1]).read_bytes()))
