import importlib.util
import json
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).parents[1] / "scripts" / "studio" / "lip_meter.py"
SPEC = importlib.util.spec_from_file_location("lip_meter", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class LipMeterInputTests(unittest.TestCase):
    def test_validates_inclusive_30fps_windows(self):
        value = MODULE.validate_windows([{"id": "host", "from": 1, "to": 90, "crop": [540, 120, 840, 620]}])
        self.assertEqual(value[0]["durationSec"], 3.0)

    def test_rejects_duplicate_ids_and_bad_crop(self):
        with self.assertRaises(ValueError):
            MODULE.validate_windows([
                {"id": "host", "from": 1, "to": 60, "crop": [0, 0, 200, 200]},
                {"id": "host", "from": 61, "to": 120, "crop": [0, 0, 200, 200]},
            ])
        with self.assertRaises(ValueError):
            MODULE.validate_windows([{"id": "bad", "from": 0, "to": 60, "crop": [0, 0, 200, 200]}])

    def test_marks_short_window_below_runtime_floor(self):
        value = MODULE.validate_windows([{"id": "short", "from": 1, "to": 30, "crop": [0, 0, 200, 200]}])
        self.assertLess(value[0]["durationSec"], MODULE.MIN_DURATION_SEC)

    def test_hashes_are_pinned(self):
        self.assertEqual(len(MODULE.MODEL_SOURCE_SHA256), 64)
        self.assertEqual(len(MODULE.MODEL_CHECKPOINT_SHA256), 64)
        self.assertEqual(MODULE.FPS, 30)

    def test_output_schema_is_serializable(self):
        output = {"version": 1, "fps": 30, "offsetMeaning": "positive means audio lags video and should move earlier", "windows": [], "passed": False}
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "lip.json"
            path.write_text(json.dumps(output), "utf-8")
            self.assertEqual(json.loads(path.read_text("utf-8"))["version"], 1)


if __name__ == "__main__":
    unittest.main()
