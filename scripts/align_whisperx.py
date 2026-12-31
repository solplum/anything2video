#!/usr/bin/env python3
"""Align dry narration to the authored beats[].narration lines in script.json."""
import argparse
from difflib import SequenceMatcher
import json
import math
import os
import re
from pathlib import Path
import subprocess
import unicodedata

import numpy as np
from scipy.signal import resample_poly

from audio_project import atomic_target, validate_signal
from narration_lib import SR, _strip_sentence_anchors, build_anchor_frames, fix_subtitles, write_wav


def read_script(path):
    script = json.loads(path.read_text(encoding='utf-8'))
    beats = script.get('beats') if isinstance(script, dict) else None
    if not isinstance(beats, list) or not beats:
        raise ValueError('script.json must contain a nonempty beats array')
    ids, anchors = set(), set()
    sentences = []
    for beat in beats:
        beat_id = beat.get('id') if isinstance(beat, dict) else None
        if not isinstance(beat_id, str) or not beat_id.strip() or beat_id in ids:
            raise ValueError('Each beat requires a unique nonempty id')
        ids.add(beat_id)
        lines = beat.get('narration')
        if not isinstance(lines, list) or not lines or not all(isinstance(line, str) for line in lines):
            raise ValueError(f'Beat {beat_id} requires narration lines')
        if 'translation' in beat:
            translations = beat['translation']
            if not isinstance(translations, list) or len(translations) != len(lines):
                raise ValueError(f'Beat {beat_id} requires one translation per line')
        for line_index, line in enumerate(lines):
            raw, refs = _strip_sentence_anchors(line, anchors)
            chunks = [part.strip() for part in raw.split('|') if part.strip()]
            if not chunks or not all(any(ch.isalnum() for ch in part) for part in chunks):
                raise ValueError(f'Beat {beat_id} has a subtitle without spoken text: {line!r}')
            if 'translation' in beat:
                target = beat['translation'][line_index]
                if (not isinstance(target, str) or len(target.splitlines()) != 1 or
                        len(target.split('|')) != len(chunks) or len(raw.split('|')) != len(chunks) or
                        any(not part.strip() for part in target.split('|'))):
                    raise ValueError(f'Beat {beat_id} has mismatched translation segments')
            sentences.append((beat_id, chunks, refs))
    return beats, sentences


def spoken_chars(text):
    return [(i, unicodedata.normalize('NFKC', ch).casefold()) for i, ch in enumerate(text) if ch.isalnum()]


def script_windows(text, segments):
    """Keep Whisper's speech windows and align the original script inside them."""
    expected = spoken_chars(text)
    observed = []
    windows = []
    for segment in segments:
        chars = [ch for _, ch in spoken_chars(segment['text'])]
        if chars:
            observed.extend(chars)
            windows.append((len(observed), segment))
    matcher = SequenceMatcher(None, observed, [ch for _, ch in expected], autojunk=False)
    if not windows or matcher.ratio() < .60:
        raise ValueError('The recognized recording does not sufficiently match the script')

    opcodes = iter(matcher.get_opcodes())
    _, a, b, c, d = next(opcodes)
    start = 0
    for i, (count, segment) in enumerate(windows):
        if i == len(windows) - 1:
            end = len(text)
        else:
            while b < count:
                _, a, b, c, d = next(opcodes)
            offset = round(c + (count - a) * (d - c) / (b - a))
            end = expected[offset][0] if offset < len(expected) else len(text)
        part = text[start:end].strip()
        if spoken_chars(part):
            yield {'start': segment['start'], 'end': segment['end'], 'text': part}
        start = end


def measured_chars(text, aligned, duration):
    expected = iter(spoken_chars(text))
    times = {}
    prev = 0.0
    for segment in aligned['segments']:
        for record in segment.get('chars') or []:
            char = record['char']
            if not char.isalnum():
                continue
            target = next(expected, None)
            if target is None or target[1] != unicodedata.normalize('NFKC', char).casefold():
                raise ValueError(f'Unexpected character in WhisperX alignment: {char!r}')
            start, end = record.get('start'), record.get('end')
            # WhisperX rounds timestamps to milliseconds independently of the source duration.
            if start is None or end is None or not prev <= start < end <= duration + .001:
                raise ValueError(f'WhisperX could not time script character {char!r} at offset {target[0]}')
            times[target[0]] = (start, min(end, duration))
            prev = start
    remaining = next(expected, None)
    if remaining is not None:
        raise ValueError(f'WhisperX did not align script text at offset {remaining[0]}')
    return times


def build_timeline(beats, authored, times, fps, total, lang, fx_report):
    sep = ' ' if lang == 'en' else ''
    position = 0
    sentences, anchor_refs = [], []
    for beat_id, chunks, refs in authored:
        subs = []
        for chunk in chunks:
            stamps = [times.get(position + i) for i in range(len(chunk))]
            voiced = [stamp for stamp in stamps if stamp is not None]
            start = min(total, round(voiced[0][0] * fps) + 1)
            end = min(total, max(start, round(voiced[-1][1] * fps)))
            chars = []
            frame = start
            for stamp in stamps:
                if stamp is not None:
                    frame = min(end, round(stamp[0] * fps) + 1)
                chars.append(frame)
            words = []
            for match in re.finditer(r"[^\W_]+(?:['_’-][^\W_]+)*", chunk):
                first, stop = match.span()
                last = stamps[stop - 1]
                words.append({'startChar': first, 'endChar': stop, 'from': chars[first],
                              'to': max(chars[first], round(last[1] * fps))})
            subs.append({'from': start, 'to': end, 'text': chunk, 'chars': chars, 'words': words})
            position += len(chunk) + len(sep)
        for sub, following in zip(subs, subs[1:]):
            sub['to'] = following['from'] - 1
        position += 1 - len(sep)  # the space between sentences in the alignment transcript
        anchor_refs.extend((anchor, len(sentences), cue, offset) for anchor, cue, offset in refs)
        sentences.append({'id': f'S{len(sentences) + 1:02d}', 'beatId': beat_id,
                          'text': sep.join(chunks), 'subs': subs})

    fix_subtitles(sentences, clamp_chars=True)
    for sentence in sentences:
        for sub in sentence['subs']:
            limit = sub['to']
            for word in reversed(sub['words']):
                word['to'] = min(word['to'], limit)
                word['from'] = min(word['from'], word['to'])
                if word['from'] < sub['from']:
                    raise ValueError(f"Not enough frames for words in {sub['text']!r}")
                limit = word['from'] - 1
        sentence['from'] = sentence['subs'][0]['from']
        sentence['to'] = sentence['subs'][-1]['to']

    projected = []
    cursor = 0
    for beat in beats:
        count = len(beat['narration'])
        for index, translation in enumerate(beat.get('translation', [])):
            for sub, text in zip(sentences[cursor + index]['subs'], translation.split('|'), strict=True):
                sub['secondaryText'] = text.strip()
        projected.append({'id': beat['id'], 'intent': beat.get('intent', ''),
                          'from': sentences[cursor]['from'] if cursor else 1, 'to': total,
                          'sentenceStartIdx': cursor, 'sentenceCount': count})
        cursor += count
    for beat, following in zip(projected, projected[1:]):
        beat['to'] = following['from'] - 1
    return {'fps': fps, 'totalFrames': total, 'engine': 'whisperx', 'lang': lang,
            'anchor_source': 'measured', 'voice_fx': fx_report, 'sentences': sentences,
            'beats': projected, 'anchors': build_anchor_frames([], sentences, anchor_refs)}


def align_recording(args, whisperx):
    beats, authored = read_script(args.script)
    result = subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', str(args.audio), '-map', '0:a:0',
                             '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    if result.returncode:
        raise ValueError(f'Cannot decode {args.audio}: {result.stderr.decode(errors="replace").strip()}')
    audio = np.frombuffer(result.stdout, dtype='<f4').reshape(-1, 2)
    validate_signal(audio, SR, 'Recording')
    fx_report = None
    if args.voice_fx == 'on':
        from voice_fx import process
        audio, fx_report = process(audio, SR)

    mono = resample_poly(audio.mean(axis=1), 1, 3)  # WhisperX consumes mono 16 kHz float samples.
    validate_signal(mono, 16000, 'Recording downmix')
    language = None if args.lang == 'auto' else args.lang
    model = whisperx.load_model(args.model, 'cpu', compute_type='int8', language=language, vad_method='silero')
    result = model.transcribe(mono, batch_size=4)
    del model
    lang = language or result['language']
    if lang not in ('zh', 'en'):
        raise ValueError(f'WhisperX detected {lang!r}; this CLI supports zh and en')
    sep = ' ' if lang == 'en' else ''
    text = ' '.join(sep.join(chunks) for _, chunks, _ in authored)
    windows = list(script_windows(text, result['segments']))
    aligner, metadata = whisperx.load_align_model(language_code=lang, device='cpu')
    aligned = whisperx.align(windows, aligner, metadata, mono, 'cpu', return_char_alignments=True)
    times = measured_chars(text, aligned, len(audio) / SR)
    total = math.ceil(len(audio) * args.fps / SR)
    timeline = build_timeline(beats, authored, times, args.fps, total, lang, fx_report)
    padding = round(total * SR / args.fps) - len(audio)
    return np.pad(audio, ((0, padding), (0, 0))), timeline


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--audio', required=True, type=Path)
    parser.add_argument('--script', required=True, type=Path)
    parser.add_argument('--out-wav', required=True, type=Path)
    parser.add_argument('--out-timeline', required=True, type=Path)
    parser.add_argument('--lang', choices=('auto', 'zh', 'en'), default='auto')
    parser.add_argument('--fps', type=int, default=30)
    parser.add_argument('--voice-fx', choices=('on', 'off'), default='on')
    parser.add_argument('--model', default='small')
    args = parser.parse_args()
    try:
        import whisperx
    except ModuleNotFoundError as exc:
        if exc.name != 'whisperx':
            raise
        venv_py = 'template/.venv/Scripts/python.exe' if os.name == 'nt' else 'template/.venv/bin/python'
        raise SystemExit('WhisperX is not installed in template/.venv. Install on-demand with: '
                         f'uv pip install --python {venv_py} whisperx') from None

    try:
        if not 0 < args.fps <= SR:
            raise ValueError(f'fps must be in 1..{SR}')
        inputs = {args.audio.resolve(), args.script.resolve()}
        outputs = {args.out_wav.resolve(), args.out_timeline.resolve()}
        if len(outputs) != 2 or inputs & outputs:
            raise ValueError('Output WAV and timeline must be distinct paths outside the input files')
        audio, timeline = align_recording(args, whisperx)
        args.out_timeline.parent.mkdir(parents=True, exist_ok=True)
        with atomic_target(args.out_timeline) as tmp:
            tmp.write_text(json.dumps(timeline, ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf-8')
            write_wav(args.out_wav, audio, SR)
    except (OSError, ValueError, RuntimeError) as exc:
        raise SystemExit(f'[align_whisperx] {exc}') from None


if __name__ == '__main__':
    main()
