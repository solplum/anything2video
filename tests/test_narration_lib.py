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


if __name__ == '__main__':
    unittest.main()
