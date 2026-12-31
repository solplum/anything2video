import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from align_whisperx import build_timeline, read_script


class StudioAlignment(unittest.TestCase):
    def script(self, translation):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'script.json'
            path.write_text(json.dumps({'beats': [
                {'id': 'intro', 'narration': ['🌐 Go, go!|It’s ready.'], 'translation': translation}
            ]}), encoding='utf-8')
            return read_script(path)

    def test_measured_words_keep_code_points_and_silence(self):
        beats, lines = self.script(['开始吧！|准备好了。'])
        text = '🌐 Go, go! It’s ready.'
        times = {i: (i / 10, i / 10 + .07) for i, ch in enumerate(text) if ch.isalnum()}
        timeline = build_timeline(beats, lines, times, 30, 70, 'en', None)
        a, b = timeline['sentences'][0]['subs']
        self.assertEqual([a['secondaryText'], b['secondaryText']], ['开始吧！', '准备好了。'])
        self.assertEqual(a['words'], [
            {'startChar': 2, 'endChar': 4, 'from': 7, 'to': 11},
            {'startChar': 6, 'endChar': 8, 'from': 19, 'to': 23},
        ])
        self.assertEqual(b['words'][0], {'startChar': 0, 'endChar': 4, 'from': 31, 'to': 41})
        self.assertLess(a['words'][-1]['to'], a['to'])

    def test_mismatched_translation_fails_before_model_loading(self):
        for value in ([], None, ['开始'], ['前| '], ['|后'], ['前|中|后']):
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, 'translation'):
                self.script(value)
