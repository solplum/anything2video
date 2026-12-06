import sys
import tempfile
import unittest
import wave
from pathlib import Path

import numpy as np
from scipy.signal import find_peaks

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from foley import _synth_event, synthesize_foley, SR


V8_SOUNDS = {
    'shadow-puppet': 'gong_hit wood_clack drum_roll screen_rustle',
    'paper-collage': 'wood_carve press_stamp ink_roll',
    'jojo': 'manga_slam speed_whoosh freeze_sting menacing_rumble',
    'pixel-rpg': 'chip_blip chip_confirm chip_levelup chip_damage chip_step',
    'cel-cartoon': 'boing pop_stretch zip_pan',
    'sketch-plotter': 'plotter_servo highlighter_sweep',
    'anatomy': 'metal_click servo_slide caliper_lock xray_hum',
    'math-field': 'harmonic_ping grid_morph pulse_tone',
    'diorama': 'clay_settle camera_shutter mini_pop turntable_whir',
    'glass-product': 'glass_tap ui_whoosh cursor_click code_type',
    'noir-cinema': 'projector_reel shutter_snap noir_sting rain_ambience',
    'war-chronicle': 'war_drum horn_call hoof_beats map_unroll',
    'archival-parallax': 'parchment_turn wax_seal archival_swell camera_focus',
    'archival-parallax-evidence': 'folder_open pin_tack yarn_pull marker_sweep typewriter_clack',
    'silhouette-cinema': 'ember_whoosh blade_unsheathe heartbeat_pulse footstep_gravel chain_snap blade_clash',
    'sci-fi-chronicle': 'radar_ping warp_hum shield_impact',
    'storybook-life': 'lamp_click page_flip phone_chime puddle_step',
    'pixel-rpg-lifesim': 'stat_tick stat_breakthrough',
    'diorama-papercut': 'paper_pop sword_chime',
    'ink-pv': 'blade_ink_slash',
}


def synth(name, pitch=1, seed=470, *, duration=0.4):
    return _synth_event(dict(type=name, duration=duration, pitch=pitch), "cel-cartoon", np.random.default_rng(seed))


def spectrum(samples):
    return abs(np.fft.rfft(samples * np.hanning(len(samples)))) ** 2


class FoleyTest(unittest.TestCase):
    def test_v8_sounds_render_distinct_deterministic_stereo_wavs(self):
        signals = {}
        with tempfile.TemporaryDirectory() as directory:
            first, second = (Path(directory) / name for name in ('first.wav', 'second.wav'))
            for style, sounds in V8_SOUNDS.items():
                for sound in sounds.split():
                    with self.subTest(style=style, sound=sound):
                        mono = synth(sound)
                        self.assertTrue(np.isfinite(mono).all())
                        self.assertGreater(np.max(np.abs(mono)), .025)
                        event = {'type': sound, 'frame': 1, 'duration': .4, 'pan': .25}
                        for target in (first, second):
                            synthesize_foley([event], None, style, target, total_frames=12)
                        self.assertEqual(first.read_bytes(), second.read_bytes())
                        with wave.open(str(first)) as wav:
                            self.assertEqual((wav.getframerate(), wav.getnchannels(), wav.getsampwidth()), (SR, 2, 2))
                            samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype='<i2').reshape(-1, 2)
                        self.assertTrue((np.max(np.abs(samples), axis=0) > 0).all())
                        self.assertGreater(np.max(np.abs(samples[:, 1])), np.max(np.abs(samples[:, 0])))
                        signal = samples[:, 1].astype(np.float64)
                        signals[sound] = signal / np.linalg.norm(signal)
        names = list(signals)
        matrix = np.stack(list(signals.values()))
        for i, j in zip(*np.where(np.triu(np.abs(matrix @ matrix.T) >= .98, k=1))):
            self.fail(f'{names[i]} and {names[j]} produced near-identical waveforms')

    def test_history_foley_default_durations_and_levels(self):
        durations = {
            'war-chronicle': (.55, .95, .68, .52),
            'archival-parallax': (.58, .34, 1.35, .42),
        }
        for style, defaults in durations.items():
            for sound, duration in zip(V8_SOUNDS[style].split(), defaults, strict=True):
                with self.subTest(sound=sound):
                    signal = synth(sound, duration=0)
                    self.assertEqual(len(signal), round(duration * SR))
                    self.assertTrue(np.isfinite(signal).all())
                    self.assertGreater(np.max(np.abs(signal)), .05)
                    np.testing.assert_array_equal(signal, synth(sound, duration=0))
                    self.assertFalse(np.array_equal(signal, synth(sound, seed=471, duration=0)))

    def test_history_foley_timbre_profiles(self):
        drum = synth('war_drum', duration=0)
        power = spectrum(drum)
        frequencies = np.fft.rfftfreq(len(drum), 1 / SR)
        self.assertGreater(power[frequencies < 150].sum(), .85 * power.sum())

        horn = synth('horn_call', duration=0)
        for start, end, fundamental in ((.11, .34, 220), (.62, .89, 330)):
            with self.subTest(horn_note=fundamental):
                note = horn[round(start * len(horn)):round(end * len(horn))]
                power = spectrum(note)
                frequencies = np.fft.rfftfreq(len(note), 1 / SR)
                for harmonic, share in ((1, .70), (2, .05), (3, .02)):
                    band = np.abs(frequencies - harmonic * fundamental) < 18
                    self.assertGreater(power[band].sum(), share * power.sum())

        hooves = synth('hoof_beats', duration=0)
        windows = hooves.reshape(-1, SR // 100)
        rms = np.sqrt(np.mean(windows**2, axis=1))
        peaks, _ = find_peaks(rms, distance=4, prominence=.18 * rms.max())
        self.assertEqual(len(peaks), 6)

        paper = synth('parchment_turn', duration=0)
        power = spectrum(paper)
        frequencies = np.fft.rfftfreq(len(paper), 1 / SR)
        self.assertLess(power.max(), .015 * power.sum())
        self.assertGreater(power[frequencies < 1500].sum(), .20 * power.sum())
        self.assertGreater(power[frequencies > 3000].sum(), .15 * power.sum())

    def test_unknown_event_fails_fast(self):
        with self.assertRaisesRegex(ValueError, "Unsupported foley event type 'unlisted'"):
            synth('unlisted')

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
