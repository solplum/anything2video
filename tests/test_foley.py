import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from foley import _synth_event, SR


def synth(name, pitch=1, seed=470):
    return _synth_event(dict(type=name, duration=0.4, pitch=pitch), "flat", np.random.default_rng(seed))


def spectrum(samples):
    return abs(np.fft.rfft(samples * np.hanning(len(samples)))) ** 2


class FoleyTest(unittest.TestCase):
    def test_repeatability_duration_pitch_and_distinctness(self):
        waves = []
        for name in ("crt_hum", "pop", "swipe"):
            signal = synth(name)
            self.assertEqual(len(signal), 19200)
            np.testing.assert_array_equal(signal, synth(name))
            self.assertFalse(np.array_equal(signal, synth(name, pitch=1.5)))
            for other in waves:
                self.assertFalse(np.array_equal(signal, other))
            waves.append(signal)

    def test_hum_is_sustained_and_harmonic(self):
        for pitch in (1, 1.5):
            hum = synth("crt_hum", pitch=pitch)
            power = spectrum(hum)
            fundamental = int(60 * pitch * len(hum) / SR)
            self.assertEqual(power.argmax(), fundamental)
            self.assertGreater(power[2 * fundamental], 0.04 * power[fundamental])
            self.assertGreater(power[3 * fundamental], 0.01 * power[fundamental])
            self.assertGreater(power[:120].sum(), 0.98 * power.sum())
            self.assertGreater(np.std(hum[14000:16000]), np.std(hum[2000:4000]) * 0.9)

    def test_pop_has_a_short_decaying_resonance(self):
        pop = synth("pop")
        self.assertGreater(np.std(pop[:2400]), 30 * np.std(pop[4800:7200]))
        frequencies = np.fft.rfftfreq(2400, 1 / SR)
        early = spectrum(pop[:2400])
        self.assertGreater(early[(frequencies > 180) & (frequencies < 600)].sum(), 0.9 * early.sum())

    def test_swipe_has_a_seeded_broadband_attack_sweep_and_release(self):
        swipe = synth("swipe")
        self.assertFalse(np.array_equal(swipe, synth("swipe", seed=471)))
        chunks = np.array_split(swipe, 8)
        self.assertGreater(np.std(chunks[4]), 2 * max(np.std(chunks[0]), np.std(chunks[-1])))
        def centroid(chunk):
            power = spectrum(chunk)
            return np.average(np.fft.rfftfreq(len(chunk), 1 / SR), weights=power)
        self.assertGreater(centroid(chunks[-2]), 1.5 * centroid(chunks[1]))
        self.assertLess(spectrum(swipe).max(), 0.02 * spectrum(swipe).sum())
