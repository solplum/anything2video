import asyncio
import base64
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / 'scripts'
sys.path.insert(0, str(SCRIPTS_DIR))

import narration_lib  # noqa: E402


class NarrationLibTest(unittest.TestCase):
    def test_parse_chapters_and_subtitle_splits(self):
        text = "# CHAPTER 1 开场\n第一句话先说重点|第二块紧跟其后。\n# CHAPTER 2 收尾\n最后总结要点。\n"
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'narration.txt'
            p.write_text(text, encoding='utf-8')
            items = narration_lib.parse(p)
        chapters = [x for x in items if x['type'] == 'chapter']
        sents = [x for x in items if x['type'] == 'sent']
        self.assertEqual(len(chapters), 2)
        self.assertEqual(chapters[0]['title'], '开场')
        self.assertEqual(len(sents), 2)
        self.assertEqual(sents[0]['raw'], '第一句话先说重点|第二块紧跟其后。')

    def test_overlap_repair_updates_canonical_cues_and_anchors(self):
        first = {'from': 1, 'to': 15, 'text': '甲乙', 'chars': [1, 15]}
        second = {'from': 10, 'to': 10, 'text': '丙', 'chars': [10]}
        sentences = [{'id': 'S', 'from': 1, 'to': 15, 'subs': [first, second]}]
        flat = narration_lib.fix_subtitles(sentences, clamp_chars=False)
        self.assertIs(flat[0], sentences[0]['subs'][0])
        self.assertEqual((first['to'], first['chars']), (9, [1, 9]))
        self.assertEqual(flat[1]['to'], 10)
        self.assertEqual(narration_lib.build_anchor_frames([], sentences, [('end', 0, 0, 1)])['end'], 9)

    def test_unrepresentable_subtitle_split_fails(self):
        for subs in [[{'from': 5, 'to': 5}, {'from': 5, 'to': 6}], [{'from': 6, 'to': 5}]]:
            with self.subTest(subs=subs), self.assertRaisesRegex(ValueError, 'one frame'):
                narration_lib.fix_subtitles([{'subs': [dict(sub, text='甲') for sub in subs]}])

    def test_text_em_accounts_for_cjk_and_ascii(self):
        cjk = narration_lib.text_em('中文')
        ascii_w = narration_lib.text_em('Kindle')
        self.assertAlmostEqual(cjk, 2.0, places=2)
        self.assertTrue(2.5 < ascii_w < 5.0)

    def test_compress_internal_pauses_trims_long_gap_and_shifts_words(self):
        import numpy as np
        sr = narration_lib.SR
        t1 = np.ones(int(0.5 * sr), dtype=np.float32) * 0.2
        gap = np.zeros(int(1.0 * sr), dtype=np.float32)
        t2 = np.ones(int(0.5 * sr), dtype=np.float32) * 0.2
        wav = np.concatenate([t1, gap, t2])
        words = [{'t': 10.1, 'd': 0.2}, {'t': 11.6, 'd': 0.2}]
        out, shifted = narration_lib.compress_internal_pauses(wav, words, sr=sr, base_offset=10.0)
        self.assertAlmostEqual(len(out) / sr, 1.22, delta=0.04)
        self.assertAlmostEqual(shifted[0]['t'], 10.1, delta=0.01)
        self.assertAlmostEqual(shifted[1]['t'], 10.82, delta=0.04)


class VoiceEngineTest(unittest.TestCase):
    def test_requested_engine_and_auto_routing(self):
        import tts_build
        for key, expected in (('', 'edge'), ('fixture', 'minimax')):
            with patch.object(tts_build, 'MINIMAX_API_KEY', key):
                self.assertEqual(tts_build.select_engine('auto'), expected)
                for engine in ('edge', 'minimax', 'kokoro'):
                    self.assertEqual(tts_build.select_engine(engine), engine)
        for engine in ('openai', 'elevenlabs'):
            name = f'{engine.upper()}_API_KEY'
            with (self.subTest(engine=engine), patch.dict(os.environ, {name: '  '}, clear=True),
                  patch.object(tts_build, 'REQUESTED_ENGINE', engine)):
                with self.assertRaisesRegex(ValueError, name):
                    asyncio.run(tts_build.build())
                with patch.dict(os.environ, {name: 'fixture'}):
                    self.assertEqual(tts_build.select_engine(engine), engine)

    def test_edge_voice_overrides(self):
        from tts_build import edge_voice_settings
        with patch.dict(os.environ, {'EDGE_EN_VOICE': 'en-fixture'}, clear=True):
            self.assertEqual(edge_voice_settings('en'), ('en-fixture', '+0%'))
            self.assertEqual(edge_voice_settings('zh'), ('zh-CN-YunyangNeural', '+2%'))
            with patch.dict(os.environ, {'VOICE': 'generic', 'RATE': '+4%'}):
                self.assertEqual(edge_voice_settings('en'), ('generic', '+4%'))
                with patch.dict(os.environ, {'EDGE_VOICE': 'explicit'}):
                    self.assertEqual(edge_voice_settings('zh'), ('explicit', '+4%'))

    def test_sentence_engines_cache_audio_and_publish_timing_provenance(self):
        import tts_build

        audio = subprocess.check_output(
            ['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=duration=1', '-f', 'mp3', '-'])
        text = 'Hello there!'
        starts = [0.035 + i * .061 for i in range(len(text))]
        alignment = {'characters': list(text), 'character_start_times_seconds': starts,
                     'character_end_times_seconds': [t + .06 for t in starts]}
        eleven_response = json.dumps({'audio_base64': base64.b64encode(audio).decode(),
                                      'alignment': alignment}).encode()

        async def edge_stream():
            yield {'type': 'audio', 'data': audio}
            yield {'type': 'WordBoundary', 'offset': 350000, 'duration': 2800000, 'text': 'Hello'}
            yield {'type': 'WordBoundary', 'offset': 4200000, 'duration': 3200000, 'text': 'there'}

        env = {'OPENAI_API_KEY': 'fixture', 'ELEVENLABS_API_KEY': 'fixture',
               'OPENAI_API_BASE': 'https://fixture.invalid/v1', 'PATH': os.environ['PATH'],
               **{k: os.environ[k] for k in ('SYSTEMROOT', 'TEMP', 'TMP') if k in os.environ}}
        for engine, response in [('edge', b''), ('openai', audio), ('elevenlabs', eleven_response)]:
            with self.subTest(engine=engine), tempfile.TemporaryDirectory() as d:
                root = Path(d)
                (root / 'project.json').write_text('{"slug":"demo","fps":30}')
                (root / 'script').mkdir()
                (root / 'script/narration.txt').write_text('# CHAPTER 1 voice\nHello|there!\n')
                with (patch.dict(os.environ, env, clear=True),
                      patch.multiple(tts_build, ROOT=d, REQUESTED_ENGINE=engine, VOICE_FX='off', EDGE_DELAY=0),
                      patch('edge_tts.Communicate') as communicate,
                      patch('urllib.request.urlopen', side_effect=lambda *a, **k: io.BytesIO(response)) as request):
                    communicate.return_value.stream.side_effect = edge_stream
                    for force in (False, True):
                        asyncio.run(tts_build.main(force=force))
                    timeline = json.loads((root / 'script/timeline.json').read_text())
                    done = json.loads((root / 'script/voice.complete.json').read_text())
                    master = root / 'public/assets/demo/audio_narration.wav'
                    self.assertEqual(done['wav'], tts_build.digest(master))
                    self.assertEqual(timeline['anchor_source'], 'estimated' if engine == 'openai' else 'measured')
                    sub = timeline['sentences'][0]['subs'][0]
                    self.assertEqual(len(sub['chars']), len(sub['text']))
                    if engine == 'edge':
                        communicate.assert_called_once_with(text, 'en-US-ChristopherNeural', rate='+0%',
                                                            boundary='WordBoundary')
                        request.assert_not_called()
                    else:
                        request.assert_called_once()
                        req = request.call_args.args[0]
                        payload = json.loads(req.data)
                        if engine == 'openai':
                            self.assertEqual(req.full_url, 'https://fixture.invalid/v1/audio/speech')
                            self.assertEqual(payload, {'input': text, 'response_format': 'mp3',
                                                       'model': 'gpt-4o-mini-tts', 'voice': 'alloy'})
                        else:
                            self.assertEqual(req.full_url, 'https://api.elevenlabs.io/v1/text-to-speech/'
                                                           '21m00Tcm4TlvDq8ikWAM/with-timestamps')
                            self.assertEqual(payload, {'text': text, 'model_id': 'eleven_multilingual_v2'})
                        self.assertGreater(len(set(sub['chars'])), 1)

    def test_single_and_multi_track_beat_grids(self):
        from tts_build import read_beat_grid
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'grid.json'
            single = {'beats_s': [0, .5, 1], 'downbeats_s': [0], 'reliable': True}
            path.write_text(json.dumps(single))
            self.assertEqual(read_beat_grid(path), single)
            other = {**single, 'beats_s': [.1, .6, 1.1], 'downbeats_s': [.1], 'reliable': False}
            path.write_text(json.dumps({'version': 1, 'tracks': {'a.mp3': other, 'b.mp3': single}}))
            self.assertEqual(read_beat_grid(path), single)
            self.assertEqual(read_beat_grid(path, 'a.mp3'), other)
            with self.assertRaisesRegex(ValueError, 'missing'):
                read_beat_grid(path, 'unknown.mp3')

    def test_beat_grid_patch_shifts_downstream_cues_and_pcm_by_whole_frames(self):
        import numpy as np
        import tts_build
        import wave

        async def synth(chunks, sep):
            count = sum(len(chunk) for chunk in chunks) * 1733
            samples = (0.1 * np.cos(np.arange(count) * .04)).astype(np.float32)
            starts = [i * count / len(chunks) / narration_lib.SR for i in range(len(chunks))]
            chars = [[a + i * .01 for i in range(len(chunk))] for a, chunk in zip(starts, chunks)]
            return samples, starts, chars, count / narration_lib.SR, True

        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root / 'project.json').write_text('{"fps":30,"slug":"demo"}')
            (root / 'script').mkdir()
            narration = root / 'script/narration.txt'
            cues = root / 'script/timeline.json'
            wav = root / 'public/assets/demo/audio_narration.wav'
            old_wav = root / 'previous.wav'
            script = ''.join(f'# CHAPTER {i} chapter\n第一句话|解说！\n第二句话。\n' for i in range(1, 5))
            narration.write_text(script, encoding='utf-8')
            grid = root / 'grid.json'
            grid.write_text(json.dumps({'reliable': True, 'beats_s': [i / 2 for i in range(40)],
                                        'downbeats_s': [i * 2 for i in range(10)]}))

            with patch.multiple(tts_build, ROOT=d, REQUESTED_ENGINE='edge', VOICE_FX='off', EDGE_DELAY=0,
                                LEAD=10, CHAPTER_GAP=16, GAP=8, TAIL=45, PROSODY_MODE='natural',
                                synth_sentence=synth):
                asyncio.run(tts_build.main(beat_grid=grid))
                old = json.loads(cues.read_text())
                self.assertTrue(old['beat_aligned'])
                old_wav.write_bytes(wav.read_bytes())
                bounds = [1, *(s['from'] - 12 for s in old['sentences'][2::2]), old['total_frames'] + 1]
                previous = {'fps': 30, 'totalFrames': old['total_frames'],
                            'beats': [{'id': f'B{i+1}', 'from': a, 'to': b - 1, 'sentenceStartIdx': i * 2}
                                      for i, (a, b) in enumerate(zip(bounds, bounds[1:]))],
                            'sentences': [{**s, 'beatId': f'B{s["chapter"]}'} for s in old['sentences']]}
                baseline = root / 'patch.json'
                baseline.write_text(json.dumps({'timeline': previous, 'chapter': 2}))
                narration.write_text(script.replace('# CHAPTER 2 chapter\n第一句话',
                                                    '# CHAPTER 2 chapter\n这里是一段更长的新解说'), encoding='utf-8')
                asyncio.run(tts_build.main(force=True, beat_grid=grid, patch=(baseline, old_wav)))

            updated = json.loads(cues.read_text())
            self.assertTrue(updated['beat_aligned'])
            delta = updated['total_frames'] - old['total_frames']
            self.assertGreater(delta, 0)
            with wave.open(str(wav)) as new, wave.open(str(old_wav)) as old_pcm:
                self.assertEqual(new.getnframes(), updated['total_frames'] * 1600)
                for i in [0, 2, 3]:
                    shift = delta if i else 0
                    a, b = bounds[i], bounds[i + 1]
                    self.assertEqual(updated['beat_ranges'][i], {'from': a + shift, 'to': b + shift - 1})
                    old_pcm.setpos((a - 1) * 1600)
                    new.setpos((a + shift - 1) * 1600)
                    self.assertEqual(new.readframes((b - a) * 1600), old_pcm.readframes((b - a) * 1600))
                    for before, after in zip(old['sentences'][i*2:i*2+2], updated['sentences'][i*2:i*2+2]):
                        expected = {**before, 'beatId': f'B{i+1}', 'from': before['from'] + shift,
                                    'to': before['to'] + shift,
                                    'subs': [{**s, 'from': s['from'] + shift, 'to': s['to'] + shift,
                                              'chars': [f + shift for f in s['chars']]} for s in before['subs']]}
                        self.assertEqual(after, expected)
                first = updated['sentences'][2]['from']
                new.setpos((first - 1) * 1600 - 1)
                self.assertEqual(new.readframes(1), b'\0' * 4)
                self.assertNotEqual(new.readframes(1), b'\0' * 4)


class WhisperTimelineTest(unittest.TestCase):
    def test_alignment_uses_authored_text_and_preserves_cues_and_anchors(self):
        from align_whisperx import build_timeline, measured_chars, read_script, script_windows

        beats = [{'id': 'first', 'narration': ['新{#point}年|快乐！']},
                 {'id': 'second', 'narration': ['一路顺风。']}]
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'script.json'
            path.write_text(json.dumps({'beats': beats}))
            _, authored = read_script(path)
        source = '新年快乐！ 一路顺风。'
        segments = [{'start': .1, 'end': .7, 'text': '新年快樂'},
                    {'start': .9, 'end': 1.6, 'text': '一路顺风'}]
        windows = list(script_windows(source, segments))
        self.assertEqual([w['text'] for w in windows], ['新年快乐！', '一路顺风。'])
        aligned = {'segments': [{'chars': [{'char': ch, **({'start': w['start'] + i * .1,
                                                            'end': w['start'] + (i + 1) * .1} if ch.isalnum() else {})}
                                           for i, ch in enumerate(w['text'])]} for w in windows]}
        times = measured_chars(source, aligned, 2)
        tl = build_timeline(beats, authored, times, 30, 60, 'zh', None)
        first, second = tl['sentences']
        self.assertEqual(first['subs'][0]['chars'], [4, 7])
        self.assertEqual(first['subs'][1]['chars'], [10, 13, 13])
        self.assertEqual(first['subs'][0]['to'], first['subs'][1]['from'] - 1)
        self.assertEqual(tl['anchors']['point'], 7)
        self.assertEqual(tl['beats'][0]['to'], second['from'] - 1)
        self.assertEqual(tl['beats'][1]['to'], 60)


class VoicePublicationTest(unittest.TestCase):
    def test_reject_reserved_or_unspoken_line(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'narration.txt'
            for line in ['# note', '@EN: text', '@bad', '| |', '{#anchor}']:
                with self.subTest(line=line):
                    p.write_text('# CHAPTER 1 title\n' + line)
                    with self.assertRaises((ValueError, SystemExit)):
                        narration_lib.parse(p)

    def test_signal_and_processed_sentence_intervals(self):
        import numpy as np
        from audio_project import AudioProject, validate_signal
        from voice_fx import process
        sr = 48000
        quiet = 0.001 * np.sin(np.arange(sr) * 2 * np.pi * 330 / sr)
        validate_signal(quiet, sr, 'quiet')
        for bad in [np.zeros(sr), np.full(sr, np.nan), np.full(sr, np.inf)]:
            with self.assertRaises(ValueError):
                validate_signal(bad, sr, 'bad')
        with self.assertRaises(ValueError):
            process(np.zeros(sr), sr)
        stem = np.concatenate([np.zeros(sr), quiet, np.zeros(sr), quiet, np.zeros(sr)])
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / 'project.json').write_text('{"fps":30,"slug":"demo"}')
            project = AudioProject(d)
            tl = {'total_frames': 150, 'sentences': [{'id':'A','from':31,'to':60}, {'id':'B','from':91,'to':120}]}
            project.validate_audio(stem, sr, tl)
            stem[3*sr:4*sr] = 0
            with self.assertRaisesRegex(ValueError, 'stem B'):
                project.validate_audio(stem, sr, tl)

    def test_fx_on_propagates_errors_and_off_is_explicit(self):
        from unittest.mock import patch
        import numpy as np
        import tts_build
        wave = np.ones(4800) * 0.1
        with patch.dict(sys.modules, {'voice_fx': None}):
            with self.assertRaises(ImportError):
                tts_build.apply_voice_fx(wave, 48000, 'on')
            audio, report = tts_build.apply_voice_fx(wave, 48000, 'off')
            self.assertIsNone(report)
            self.assertAlmostEqual(audio.max(), 0.89, places=5)
        with patch('voice_fx.process', side_effect=RuntimeError('DSP failed')):
            with self.assertRaisesRegex(RuntimeError, 'DSP failed'):
                tts_build.apply_voice_fx(wave, 48000, 'on')

    def test_cache_completion_last_and_each_digest_required(self):
        from unittest.mock import patch
        import subprocess
        import tts_build
        from audio_project import AudioProject
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root/'project.json').write_text('{"fps":30,"slug":"demo"}')
            audio, timing = root/'sentence.mp3', root/'sentence.json'
            with patch.object(tts_build, 'PROJECT', AudioProject(root)):
                data = subprocess.check_output(['ffmpeg','-v','error','-f','lavfi','-i','sine=duration=0.5','-f','mp3','-'])
                words = [{'t':0.1,'d':0.2,'text':'word'}]
                for broken in [audio, timing, audio.with_suffix('.complete.json')]:
                    tts_build.publish_pair(audio,timing,data,words,'word')
                    self.assertEqual(tts_build.cached_pair(audio,timing), words)
                    broken.write_bytes(b'corrupt')
                    self.assertIsNone(tts_build.cached_pair(audio,timing))
                with self.assertRaisesRegex(ValueError,'Cannot decode'):
                    tts_build.publish_pair(audio,timing,b'bad',words,'word')
                with self.assertRaisesRegex(ValueError,'timestamps'):
                    tts_build.publish_pair(audio,timing,data,[{'t':10,'d':1}],'word')
                self.assertIsNone(tts_build.cached_pair(audio,timing))

    def test_direct_python_cli_excludes_competing_builder_and_recovers_after_kill(self):
        import subprocess
        import shutil
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            scripts = root/'scripts'
            scripts.mkdir()
            for name in ('tts_build.py','audio_project.py','narration_lib.py','voice_fx.py'):
                shutil.copyfile(SCRIPTS_DIR/name, scripts/name)
            proc = subprocess.Popen([sys.executable,'-c',
                "import sys,time;sys.path.insert(0,sys.argv[1]);from tts_build import project_lock\n"
                "with project_lock(sys.argv[2]):\n print('locked',flush=True);time.sleep(60)",str(scripts),d],
                stdout=subprocess.PIPE, text=True)
            try:
                self.assertEqual(proc.stdout.readline().strip(), 'locked')
                args = [sys.executable,str(scripts/'tts_build.py')]
                self.assertIn('busy', subprocess.run(args,capture_output=True,text=True).stderr)
            finally:
                proc.kill()
                proc.wait()
                proc.stdout.close()
            self.assertIn('project.json is required', subprocess.run(args,capture_output=True,text=True).stderr)

    def test_missing_sentence_or_required_fx_cannot_publish_a_master(self):
        import os
        import shutil
        import subprocess
        with tempfile.TemporaryDirectory() as d:
            root = Path(d).resolve()
            project = root / 'scripts'
            project.mkdir()
            for name in ('tts_build.py', 'audio_project.py', 'voice_fx.py', 'narration_lib.py'):
                shutil.copyfile(SCRIPTS_DIR / name, project / name)
            (root / 'script').mkdir()
            (root / 'project.json').write_text('{"slug":"test","fps":30}')
            (root / 'script/narration.txt').write_text('# CHAPTER 1 voice\n第一句话。\n第二句话。\n')
            env = {**os.environ, 'TTS_ENGINE': 'minimax', 'MINIMAX_API_KEY': 'fixture',
                   'MINIMAX_API_HOST': 'https://fixture.invalid', 'MINIMAX_GROUP_ID': '', 'EDGE_RETRIES': '1',
                   'FIXTURE_CALLS': str(root / 'calls'), 'PYTHONPATH': str(SCRIPTS_DIR.parent / 'tests/fixtures/offline-tts')}
            args = [sys.executable, str(project / 'tts_build.py'), '--force']
            master = root / 'public/assets/test/audio_narration.wav'
            for flag, diagnostic in [('FIXTURE_MUTED_SECOND', 'speech'), ('FIXTURE_MISSING_FX', 'pyloudnorm')]:
                with self.subTest(flag=flag):
                    result = subprocess.run(args, env={**env, flag: '1', 'VOICE_FX': 'on'}, capture_output=True, text=True)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn(diagnostic, result.stderr)
                    self.assertFalse(master.exists())
                    self.assertFalse((root / 'script/voice.complete.json').exists())
                    if flag == 'FIXTURE_MUTED_SECOND':
                        self.assertEqual(list((root / 'audio/cache').glob('*.complete.json')), [])
            subprocess.run(args, env={**env, 'VOICE_FX': 'off'}, capture_output=True, check=True)
            self.assertTrue(master.is_file())


if __name__ == '__main__':
    unittest.main()
