import sys
from pathlib import Path
import tempfile
import unittest

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "studio"))
from pixel_meter import match_frame, matte


class PixelMeterTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.file = Path(tmp.name) / "glyphs.png"
        self.layout = {
            "overlay": dict(x=10, y=80, width=180, height=40),
            "face": dict(x=50, y=12, width=90, height=60),
        }
        self.image = np.zeros((130, 200, 3), dtype=np.uint8)
        self.image[85:92, 38:78] = (255, 255, 252)
        self.image[85:92, 88:128] = (251, 191, 36)
        self.image[93:96, 88:128] = (251, 191, 36)
        self.image[105:112, 48:118] = (227, 235, 243)

    def reference(self):
        Image.fromarray(self.image).save(self.file)
        return matte(self.file, self.layout, {"gold": "#fbbf24", "translation": "#e3ebf3"})

    def test_detects_moved_highlight_and_missing_translation(self):
        expected = self.reference()
        frame = self.image[80:120, 10:190]
        self.assertEqual(match_frame(frame, expected), [1.] * 4)
        frame[25:32] = 0
        frame[5:16] = np.roll(frame[5:16], 50, axis=1)
        self.assertEqual(match_frame(frame, expected)[1:], [0., 0., 0.])

    def test_detects_ink_outside_safe_area_and_intrusion_into_face(self):
        self.image[62, 100] = 245
        with self.assertRaisesRegex(ValueError, "safe area"):
            self.reference()
        self.image[62, 100] = 18
        with self.assertRaisesRegex(ValueError, "face"):
            self.reference()

    def test_subpixel_fringe_in_a_pause_is_not_a_word(self):
        self.image[85:92, 88:128] = 245
        self.image[93:96, 88:128] = 0
        self.image[90, 113] = (231, 175, 73)
        expected = self.reference()
        self.assertIsNone(expected[-1])
        self.assertEqual(match_frame(self.image[80:120, 10:190], expected), [1.] * 4)

    def test_missing_first_translation_line_is_detected(self):
        self.image[99:104, 48:118] = (227, 235, 243)
        expected = self.reference()
        self.image[99:104] = 0
        self.assertLess(match_frame(self.image[80:120, 10:190], expected)[1], .82)

    def test_pause_disallows_leftover_gold(self):
        self.image[85:92, 88:128] = 245
        self.image[93:96, 88:128] = 0
        expected = self.reference()
        frame = self.image[80:120, 10:190]
        self.assertEqual(match_frame(frame, expected), [1.] * 4)
        frame[13:16, 78:118] = (251, 191, 36)
        self.assertEqual(match_frame(frame, expected)[2], 0.0)
