import ast
import json
import tempfile
import unittest
from pathlib import Path

BOOK = Path(__file__).resolve().parents[1] / 'styles/studio-host/colab/studio_host_pipeline.ipynb'


class StudioNotebook(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.book = json.loads(BOOK.read_text(encoding='utf-8'))
        cls.cells = {c['id']: ''.join(c['source']) for c in cls.book['cells'] if c['cell_type'] == 'code'}

    def test_python_cells_and_disabled_audition(self):
        self.assertEqual(self.book['nbformat'], 4)
        for name, source in self.cells.items():
            with self.subTest(name=name):
                ast.parse(source, filename=name)
        isolated = {}
        exec(self.cells['audition'], isolated)
        self.assertFalse(isolated['RUN_BLIND_TEST'])
        self.assertNotIn('audition', isolated)

    def test_spelled_cli_names_are_one_visible_word(self):
        module = {}
        for name in ('helpers', 'timeline-builder'):
            exec(self.cells[name], module)
        lesson = {'version': 3, 'beats': [
            {'id': 'intro', 'intent': 'Explain',
             'narration': ['🌐 Try dsh.|Choose tui.'], 'translation': ['试试 dsh。|选择 tui。']},
            {'id': 'end', 'intent': 'Close', 'narration': ['Done.'], 'translation': ['完成。']},
        ]}
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / 'script.json'
            source.write_text(json.dumps(lesson), encoding='utf-8')
            _, lines, keys = module['read_lesson'](source)
        self.assertEqual(keys, ['try', 'dee', 'ess', 'aitch', 'choose', 'tee', 'you', 'eye', 'done'])
        timestamps = [{'word': word, 'start': i / 4, 'end': i / 4 + .18} for i, word in enumerate(keys)]
        timeline = module['make_timeline'](lesson, lines, keys, timestamps, 72)
        first, second = timeline['sentences'][0]['subs']
        self.assertEqual(first['words'][1], {'startChar': 6, 'endChar': 9, 'from': 9, 'to': 28})
        self.assertEqual(first['chars'][6:9], [9, 16, 23])
        self.assertEqual(second['secondaryText'], '选择 tui。')
        self.assertEqual(timeline['beats'][0]['to'] + 1, timeline['beats'][1]['from'])
        self.assertEqual(timeline['beats'][-1]['to'], 72)
        with self.assertRaises(ValueError):
            module['make_timeline'](lesson, lines, keys, timestamps[:-1], 72)

    def test_driver_schedule_recovers_all_frames_across_take_boundaries(self):
        module = {}
        for name in ('helpers', 'drive-helpers'):
            exec(self.cells[name], module)
        clips = [('one', 376), ('two', 511)]
        for frames in (1, 30, 241, 1531):
            with self.subTest(frames=frames):
                cursor = 0
                for take, start, offset, before, keep, after in module['schedule'](clips, frames):
                    self.assertEqual(cursor, offset + before)
                    self.assertGreater(keep, 0)
                    self.assertGreaterEqual(start, 0)
                    self.assertLessEqual(start + before + keep + after, dict(clips)[take])
                    cursor += keep
                self.assertEqual(cursor, (frames*25 + 29) // 30)
