import sys
import tempfile
import unittest
from pathlib import Path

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
