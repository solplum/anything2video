from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'studio'))
from dialogue import phrase_edge, timestamps


class StudioSpeechTests(unittest.TestCase):
    def test_expansion_starts_at_isolated_speech_after_pause(self):
        samples = np.zeros(16000, dtype=np.float32)
        samples[8000:] = .12
        for estimate in (.44, .57):
            self.assertEqual(phrase_edge(samples, estimate, .4), .50)
        self.assertEqual(phrase_edge(samples, .57, .53), .57)
        self.assertEqual(phrase_edge(samples, .8, .4), .8)
        samples[:] = .12
        self.assertEqual(phrase_edge(samples, .48, .4), .48)

    def test_one_subtitle_token_can_cover_three_spoken_letters(self):
        samples = np.zeros(16000, dtype=np.float32)
        samples[8000:] = .12
        units = ['see', 'el', 'eye']
        raw = [dict(word=u, start=a, end=b, score=.93) for u, a, b in
               zip(units, (.56, .7, .85), (.69, .84, .98))]
        times, words = timestamps([(0, 3, 0, 3, 'CLI')], units, raw, samples)
        self.assertEqual(times[0], (.5, .98))
        self.assertEqual(words[0]['modelStart'], .56)
        self.assertEqual(len(words), 1)
        with self.assertRaisesRegex(ValueError, 'differ'):
            timestamps([], ['different'], raw, samples)
