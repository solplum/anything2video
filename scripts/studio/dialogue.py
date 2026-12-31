"""Assemble or ingest dry speech, then map measured English words to the shared timeline."""
from pathlib import Path
import json
import os
import re
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from align_whisperx import build_timeline, read_script, script_windows
from audio_project import validate_signal
from narration_lib import SR

FRAME = SR // 30
TOKEN = re.compile(r"[^\W_]+(?:['_’-][^\W_]+)*")


def signal(file):
    data, sr = sf.read(file, dtype="float32", always_2d=True)
    mono = resample_poly(data.mean(axis=1), SR, sr) if sr != SR else data.mean(axis=1)
    validate_signal(mono, SR, "Studio narration")
    return mono


def assemble(lines):
    import pyloudnorm as pyln
    meter = pyln.Meter(SR)
    parts, ranges = [], []
    start = 0
    for line in lines:
        audio = signal(line["output"])
        active = np.flatnonzero(abs(audio) > max(.0008, np.max(abs(audio)) * .003))
        a = max(0, active[0] - int(.07 * SR))
        b = min(len(audio), active[-1] + int(.12 * SR))
        audio = sosfilt(butter(2, 65, "highpass", fs=SR, output="sos"), audio[a:b])
        audio *= min(10 ** ((-19 - meter.integrated_loudness(audio)) / 20), .94 / max(abs(audio)))
        n = min(240, len(audio)//2)
        audio[:n] *= np.linspace(0, 1, n)
        audio[-n:] *= np.linspace(1, 0, n)
        pre = line["lead"] * FRAME
        tail = (-len(audio)) % FRAME + line["hold"] * FRAME
        samples = np.pad(audio, (pre, tail))
        stop = start + len(samples)
        ranges.append({"id":line["id"], "start":start // FRAME, "end":stop // FRAME})
        parts.append(samples)
        start = stop
    return np.concatenate(parts).astype(np.float32), ranges


def timed_words(script, ranges, lexicon):
    beats, authored = read_script(Path(script))
    lines = {}
    spans, units = [], []
    cursor = 0
    for beat, chunks, _ in authored:
        line = " ".join(chunks)
        for word in TOKEN.finditer(line):
            token = word.group()
            spoken = lexicon.get(token, token.replace("’", "'").replace("-", " ")).lower().split()
            if not spoken or any(not re.fullmatch(r"[a-z]+(?:'[a-z]+)*", s) for s in spoken):
                raise ValueError(f"Specify an English pronunciation in lexicon for {token!r}")
            spans.append((cursor+word.start(), cursor+word.end(), len(units), len(units)+len(spoken), token))
            units.extend(spoken)
            lines.setdefault(beat, []).extend(spoken)
        cursor += len(line) + 1
    windows = [{"start":r["start"]/30, "end":r["end"]/30, "text":" ".join(lines[r["id"]])} for r in ranges]
    return beats, authored, spans, units, windows


def phrase_edge(waveform, estimate, earliest):
    """Resolve an ambiguous expansion onset only after an isolated, sustained attack."""
    center = round(estimate * 100)
    lo = max(5, center - 10, int(np.ceil(earliest * 100)))
    hi = min(len(waveform) // 160 - 3, center + 10)
    hits = []
    for i in range(lo, hi + 1):
        chunks = waveform[160*(i-5):160*(i+3)].reshape(8, 160)
        power = np.sqrt(np.mean(chunks**2, axis=1))
        if power[:5].max() < .005 and power[5:].min() > .015:
            hits.append(i/100)
    return hits[0] if len(hits) == 1 else estimate


def timestamps(spans, units, raw, waveform):
    if [r["word"].lower() for r in raw] != units:
        raise ValueError("Aligned words differ from the pronunciation script")
    times, words = {}, []
    for first, stop, begin, end, word in spans:
        records = raw[begin:end]
        a, b = records[0]["start"], records[-1]["end"]
        original = a
        if end - begin > 1:
            edge = phrase_edge(waveform, a, words[-1]["end"] if words else 0)
            if edge < records[0]["end"]:
                a = edge
        if b<=a:
            raise ValueError("WhisperX could not time " + word)
        words.append({"word":word, "start":a, "end":b,
                      "score":round(float(np.mean([r["score"] for r in records])),3)})
        if abs(a-original) >= .01:
            words[-1]["modelStart"] = original
        for i in range(first, stop):
            times[i] = (a + (i-first) * (b-a) / (stop-first), b)
    return times, words


def align(job):
    import torch
    import whisperx
    torch.set_num_threads(4)
    cache = Path(os.environ["A2V_STUDIO_HOME"]) / "engines/align/cache"
    out = Path(job["out"])
    if "wav" in job:
        audio, cuts = signal(job["wav"]), []
        audio = np.pad(audio,(0,-len(audio)%FRAME))
    else:
        audio, cuts = assemble(job["lines"])
    beats, authored, spans, units, windows = timed_words(job["script"], cuts, job["lexicon"])
    waveform = resample_poly(audio, 1, 3).astype(np.float32)
    from faster_whisper import WhisperModel
    recognizer = WhisperModel(str(cache/"asr"), device="cpu", compute_type="int8", local_files_only=True)
    segments, _ = recognizer.transcribe(waveform, language="en")
    observed = [vars_for_asr(s) for s in segments]
    del recognizer
    matched = list(script_windows(" ".join(units), observed))
    if not windows:
        windows = matched
    model, metadata = whisperx.load_align_model(language_code="en", device="cpu", model_dir=str(cache/"torch/align"))
    with torch.inference_mode():
        raw = whisperx.align(windows, model, metadata, waveform, "cpu", return_char_alignments=True)
    times, words = timestamps(spans, units, raw["word_segments"], waveform)
    timeline = build_timeline(beats, authored, times, 30, len(audio)//FRAME, "en", None)
    for beat, cut in zip(timeline["beats"], cuts):
        beat.update({"from":cut["start"]+1, "to":cut["end"]})
    for name, payload in [("timeline", timeline), ("alignment", {"words":words, "windows":windows, "recognized":observed})]:
        (out/(name+".json")).write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n","utf8")
    sf.write(out/"audio_narration.wav",np.column_stack([audio,audio]),SR,subtype="PCM_24")
    print(f"[alignment] {len(words)} words, {timeline['totalFrames']} frames")


def vars_for_asr(segment):
    return {"text":segment.text, "start":segment.start, "end":segment.end}


if __name__ == "__main__":
    align(json.loads(Path(sys.argv[1]).read_bytes()))
