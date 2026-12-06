#!/usr/bin/env python3
"""Deterministic procedural foley synthesizer driven by Remotion manifest events."""
import argparse
import hashlib
import json
import math
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, lfilter

SR = 48000


def _bp(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    lo_n = max(1e-4, min(0.95, lo / nyq))
    hi_n = max(lo_n + 1e-4, min(0.99, hi / nyq))
    b, a = butter(order, [lo_n, hi_n], btype="band")
    return lfilter(b, a, x)


def _lp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    wn = max(1e-4, min(0.99, cutoff / nyq))
    b, a = butter(order, wn, btype="low")
    return lfilter(b, a, x)


def _hp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    nyq = SR * 0.5
    wn = max(1e-4, min(0.99, cutoff / nyq))
    b, a = butter(order, wn, btype="high")
    return lfilter(b, a, x)


def _fade(x: np.ndarray, fi_s: float = 0.005, fo_s: float = 0.015) -> np.ndarray:
    y = x.copy()
    fi = min(len(y) // 3, int(fi_s * SR))
    fo = min(len(y) // 2, int(fo_s * SR))
    if fi > 1:
        y[:fi] *= np.linspace(0.0, 1.0, fi)
    if fo > 1:
        y[-fo:] *= np.linspace(1.0, 0.0, fo)
    return y


_STYLE_DURATIONS = {
    'gong_hit': 2.0, 'wood_clack': 0.13, 'drum_roll': 0.64, 'screen_rustle': 0.52,
    'wood_carve': 0.48, 'press_stamp': 0.33, 'ink_roll': 0.58,
    'manga_slam': 0.55, 'speed_whoosh': 0.26, 'freeze_sting': 0.74, 'menacing_rumble': 1.2,
    'chip_blip': 0.085, 'chip_confirm': 0.18, 'chip_levelup': 0.55, 'chip_damage': 0.24, 'chip_step': 0.075,
    'boing': 0.47, 'pop_stretch': 0.31, 'zip_pan': 0.32,
    'plotter_servo': 0.55, 'highlighter_sweep': 0.48,
    'metal_click': 0.12, 'servo_slide': 0.48, 'caliper_lock': 0.18, 'xray_hum': 0.88,
    'harmonic_ping': 0.68, 'grid_morph': 0.59, 'pulse_tone': 0.35,
    'clay_settle': 0.24, 'camera_shutter': 0.30, 'mini_pop': 0.14, 'turntable_whir': 0.95,
    'folder_open': 0.55, 'pin_tack': 0.16, 'yarn_pull': 0.36, 'marker_sweep': 0.47, 'typewriter_clack': 0.27,
    'glass_tap': 0.56, 'ui_whoosh': 0.37, 'cursor_click': 0.08, 'code_type': 0.34,
    'projector_reel': 1.05, 'shutter_snap': 0.17, 'noir_sting': 0.90, 'rain_ambience': 2.2,
    'war_drum': 0.55, 'horn_call': 0.95, 'hoof_beats': 0.68, 'map_unroll': 0.52,
    'parchment_turn': 0.58, 'wax_seal': 0.34, 'archival_swell': 1.35, 'camera_focus': 0.42,
    'ember_whoosh': 0.65, 'blade_unsheathe': 0.54, 'heartbeat_pulse': 0.72,
    'radar_ping': 0.62, 'warp_hum': 0.96, 'shield_impact': 0.46,
    'lamp_click': 0.14, 'page_flip': 0.28, 'phone_chime': 0.48,
    'stat_tick': 0.09, 'stat_breakthrough': 0.64,
    'paper_pop': 0.22, 'sword_chime': 0.58, 'blade_ink_slash': 0.44,
    'footstep_gravel': 0.14, 'puddle_step': 0.22, 'chain_snap': 0.48, 'blade_clash': 0.62,
}


def _style_sound(kind, duration, pitch, rng):
    d = float(np.clip(duration if duration > 0 else _STYLE_DURATIONS[kind], 0.025, 8.0))
    pitch = float(np.clip(pitch, 0.25, 4.0))
    t = np.arange(round(d * SR)) / SR
    u = t / d
    swell = np.sin(np.pi * u)
    noise = rng.standard_normal(len(t))

    def tone(hz, shape='sine'):
        hz = np.clip(np.broadcast_to(hz, t.shape) * pitch, 1, 18000)
        cycles = np.cumsum(hz) / SR
        frac = cycles % 1.0
        if shape in ('pulse', 'square'):
            duty = 0.5 if shape == 'square' else 0.32
            return _lp((np.asarray(frac < duty, dtype=float) - duty) * 1.5, 7800)
        if shape == 'triangle':
            return 1 - 4 * np.abs(frac - 0.5)
        return np.sin(2 * np.pi * cycles)

    def grain(lo, hi):
        return _bp(noise, lo * pitch, hi * pitch)

    def decay(rate, at=0):
        elapsed = t - at
        return np.exp(-rate * np.maximum(0, elapsed)) * (elapsed >= 0)

    def modes(partials, at=0):
        elapsed = t - at
        return sum(amp * np.sin(2 * np.pi * min(hz * pitch, 18000) * elapsed) * decay(rate, at)
                   for hz, amp, rate in partials)

    if kind == 'gong_hit':
        sig = modes(((146, .23, 1.9), (218, .16, 2.3), (219.8, .13, 2.3), (391, .11, 3.4),
                     (537, .09, 4), (981, .06, 6), (1529, .035, 9))) + .18 * grain(300, 3300) * decay(42)
    elif kind == 'wood_clack':
        sig = modes(((730, .33, 84), (1589, .15, 132), (2740, .09, 170))) + .24 * grain(900, 5700) * decay(160)
    elif kind == 'drum_roll':
        sig = np.zeros_like(t)
        for i, fraction in enumerate((0, .12, .23, .33, .42, .50, .57, .64, .71, .78, .88)):
            at = fraction * d
            strength = (1.15 if i in (0, 10) else .65) * rng.uniform(.82, 1.0)
            sig += strength * (modes(((137, .29, 53), (221, .16, 74)), at) + .22 * grain(450, 2600) * decay(130, at))
    elif kind == 'screen_rustle':
        flecks = grain(960, 5400) * (.38 + .62 * np.sin(2 * np.pi * 17 * t) ** 4)
        sig = (.20 * flecks + .13 * grain(250, 960)) * swell + .13 * grain(1600, 7000) * decay(46, d * .67)
    elif kind == 'wood_carve':
        chatter = .24 + .76 * np.sin(2 * np.pi * (33 * t + 2 * u**2)) ** 4
        sig = (grain(480, 3500) * .27 + .08 * tone(325 + 90 * swell)) * chatter * swell + .15 * grain(850, 2400) * decay(62)
    elif kind == 'press_stamp':
        sig = modes(((76, .41, 17), (181, .22, 37), (413, .12, 49))) + .22 * grain(960, 5900) * decay(94, .13 * d)
    elif kind == 'ink_roll':
        tack = .34 + .66 * np.sin(2 * np.pi * (11 * t + u**2)) ** 6
        sig = (.30 * grain(100, 590) + .12 * grain(1400, 4800) * tack + .06 * tone(90 + 29 * swell)) * swell
    elif kind == 'manga_slam':
        brass = np.tanh(2.8 * (tone(104 + 100 * decay(12)) + .28 * tone(167)))
        sig = .45 * tone(44 + 81 * decay(18)) * decay(11) + .24 * brass * decay(15) + .19 * grain(550, 5200) * decay(35)
    elif kind == 'speed_whoosh':
        sig = (.44 * ((1-u) * grain(450, 1700) + u * grain(2200, 8900)) + .14 * tone(360 + 2400 * u**3)) * swell**3
    elif kind == 'freeze_sting':
        drop = 240 + 2350 * np.exp(-5.0 * u)
        sig = (.24 * tone(drop) + .13 * tone(1.417 * drop) + .08 * tone(2.03 * drop)) * decay(5) * (.76 + .24 * tone(26))
        sig += .14 * grain(1700, 6500) * decay(69)
    elif kind == 'menacing_rumble':
        sig = (.23 * tone(49) + .13 * tone(52.4) + .10 * grain(35, 180)) * swell * (.55 + .45 * tone(6))
    elif kind in ('chip_blip', 'chip_confirm', 'chip_levelup'):
        notes = {'chip_blip': (710,), 'chip_confirm': (659.25, 987.77),
                 'chip_levelup': (523.25, 659.25, 783.99, 1046.50)}[kind]
        step = np.minimum((u * len(notes)).astype(int), len(notes) - 1)
        gate = 1 - .65 * (u * len(notes) - step)**2
        shape = 'square' if kind == 'chip_blip' else 'pulse'
        sig = .23 * tone(np.array(notes)[step], shape) * gate
        if kind == 'chip_confirm':
            sig += .10 * tone(1318.51, 'triangle') * (step == 1) * gate
    elif kind == 'chip_damage':
        # Advance a 15-bit feedback register at the chip clock, then hold each bit.
        clock = 4050 * pitch
        indices = (t * clock).astype(int)
        bits = np.empty(indices[-1] + 1)
        register = int(rng.integers(1, 1 << 15))
        for i in range(len(bits)):
            bits[i] = 2 * (register & 1) - 1
            register = (register >> 1) | (((register ^ (register >> 1)) & 1) << 14)
        sig = .28 * _bp(bits[indices], 550, 6600) * decay(16) * (.75 + .25 * tone(45, 'pulse'))
    elif kind == 'chip_step':
        sig = .28 * tone(np.where(u < .32, 224, 138), 'triangle') * decay(43)
    elif kind == 'boing':
        bend = 270 + 125 * decay(8) * np.sin(2 * np.pi * 18 * t) + 95 * decay(22)
        sig = (.31 * tone(bend) + .13 * tone(bend * 2.03) + .05 * tone(bend * 3.12)) * decay(7)
    elif kind == 'pop_stretch':
        sig = .14 * tone(260 + 730 * u**2) * swell * (u < .73) + modes(((375, .36, 53), (690, .13, 72)), .72 * d)
        sig += .14 * grain(1100, 4300) * decay(100, .72 * d)
    elif kind == 'zip_pan':
        bend = 660 + 1600 * u + 660 * swell
        sig = (.29 * tone(bend) + .065 * tone(2 * bend) + .10 * grain(2000, 5800)) * swell**1.8
    elif kind == 'plotter_servo':
        speed = 500 + 1100 * swell + 22 * np.floor(18 * u)
        sig = (.17 * tone(speed, 'pulse') + .09 * tone(speed * 2.09) + .10 * grain(280, 2700)) * swell
    elif kind == 'highlighter_sweep':
        sig = (.25 * grain(520, 2800) + .08 * grain(2800, 6600)) * swell**.65 * (.65 + .35 * tone(34)**2)
    elif kind == 'metal_click':
        sig = modes(((1720, .23, 117), (2867, .17, 144), (4968, .10, 190))) + .17 * grain(1800, 7200) * decay(215)
    elif kind == 'servo_slide':
        sig = (.16 * tone(192 + 78 * swell) + .10 * tone(409 + 154 * swell) + .20 * grain(170, 1050)) * swell**2
        sig += modes(((300, .17, 110), (935, .08, 130)), .82 * d)
    elif kind == 'caliper_lock':
        sig = .12 * grain(790, 3400) * decay(57) + modes(((540, .27, 76), (2320, .16, 93), (4180, .10, 140)), .29 * d)
    elif kind == 'xray_hum':
        sig = (.15 * tone(120) + .08 * tone(480) + .046 * tone(960) + .022 * tone(1917)) * swell**.42 * (.85 + .15 * tone(3.4))
    elif kind == 'harmonic_ping':
        sig = modes(((784, .28, 4.4), (1568, .12, 7), (2352, .06, 10), (3136, .035, 15)))
    elif kind == 'grid_morph':
        a = .5 + .5 * tone(7 + 12 * u)
        sig = (.24 * ((1-a) * grain(320, 1040) + a * grain(1250, 3200)) + .12 * tone(300 + 1460 * u**2)) * swell
    elif kind == 'pulse_tone':
        step = np.minimum((u * 4).astype(int), 3)
        gate = np.sin(np.pi * (u * 4 - step))**2
        sig = .24 * tone(np.array((392, 392, 523.25, 392))[step]) * gate
    elif kind == 'clay_settle':
        sig = modes(((73, .26, 34), (141, .12, 49))) + .26 * grain(105, 630) * decay(37)
    elif kind == 'camera_shutter':
        sig = modes(((176, .29, 73), (517, .17, 92))) + .26 * grain(520, 5600) * decay(141)
        sig += .27 * grain(1300, 6900) * decay(192, .23 * d) + modes(((312, .24, 93),), .55 * d)
    elif kind == 'mini_pop':
        sig = .32 * tone(235 + 140 * decay(58)) * decay(54) + .16 * grain(510, 2600) * decay(125)
    elif kind == 'turntable_whir':
        wobble = .88 + .12 * tone(4.8)
        sig = (.09 * tone(48.5) + .052 * tone(97.4) + .032 * tone(287) + .13 * grain(70, 420)) * wobble * swell
    elif kind == 'folder_open':
        sig = (.27 * grain(220, 1950) + .22 * grain(1400, 4600) * (u < .55)) * swell
        sig += modes(((163, .22, 41),), .58 * d) + .14 * grain(700, 2500) * decay(69, .58 * d)
    elif kind == 'pin_tack':
        sig = .20 * grain(600, 3400) * decay(55) + modes(((316, .25, 92), (1870, .13, 160)), .26 * d)
    elif kind == 'yarn_pull':
        stretch = 160 + 240 * (1 - np.exp(-t * 14))
        sig = (.22 * tone(stretch) + .10 * tone(2.01 * stretch) + .13 * grain(650, 2600)) * decay(11)
    elif kind == 'marker_sweep':
        sig = (.25 * grain(325, 1400) + .14 * grain(1450, 4800) * (.56 + .44 * tone(21))) * swell**.85
        sig += .08 * tone(198 + 85 * u) * swell**2
    elif kind == 'typewriter_clack':
        sig = modes(((450, .24, 78), (951, .14, 116))) + .30 * grain(900, 6400) * decay(120)
        sig += modes(((2180, .17, 31), (3315, .085, 53)), .18 * d) + .15 * grain(480, 2400) * decay(110, .48 * d)
    elif kind == 'glass_tap':
        sig = modes(((1164, .24, 9.2), (1946, .17, 13), (3093, .12, 16), (4525, .08, 23))) + .10 * grain(2100, 7600) * decay(145)
    elif kind == 'ui_whoosh':
        sig = (.27 * grain(295, 1500) + .17 * grain(1100, 3650) * (1 - u) + .075 * tone(615 - 295 * u)) * swell**1.4
    elif kind == 'cursor_click':
        sig = .26 * grain(1850, 7700) * decay(205) + modes(((1175, .25, 155), (2655, .12, 210)))
        sig += .11 * grain(1700, 5200) * decay(150, .48 * d)
    elif kind == 'code_type':
        sig = np.zeros_like(t)
        for fraction in (0, .18, .39, .55, .83):
            at = fraction * d
            hz = rng.uniform(480, 770)
            sig += modes(((hz, .19, 110), (hz * 2.72, .07, 147)), at) + .24 * grain(950, 5300) * decay(155, at)
    elif kind == 'projector_reel':
        teeth = np.maximum(0, tone(24))**10
        sig = (.12 * tone(48) + .09 * grain(160, 1300) + teeth * (.24 * grain(620, 5300) + .10 * tone(365))) * swell**.4
    elif kind == 'shutter_snap':
        sig = modes(((335, .28, 97), (790, .11, 115))) + .28 * grain(750, 4300) * decay(140)
        sig += .21 * grain(1600, 5700) * decay(174, .34 * d)
    elif kind == 'noir_sting':
        chord = sum(tone(hz * (1 + .003 * tone(5))) for hz in (65.41, 77.78, 92.5, 122.4))
        sig = (.33 * np.tanh(.72 * chord) + .08 * grain(110, 590)) * swell**1.5 * (1 - .45 * u)
    elif kind == 'rain_ambience':
        drops = _bp(np.where(noise > 2.35, noise, 0), 870, 3450)
        sig = (.22 * grain(390, 3800) + .30 * drops + .09 * grain(95, 375)) * (.91 + .09 * tone(1.9))
    elif kind == 'war_drum':
        leather = grain(480, 2900)
        sig = np.zeros_like(t)
        for at, strength in ((0, .78), (.32 * d, 1.0)):
            elapsed = np.maximum(0, t - at)
            # Integrate the 96-to-58 Hz drop so the membrane starts in phase at each strike.
            cycles = pitch * (58 * elapsed - (38 / 30) * np.expm1(-30 * elapsed))
            membrane = .46 * np.sin(2 * np.pi * cycles) * decay(12, at)
            shell = modes(((116, .13, 20), (184, .047, 31)), at)
            sig += strength * (membrane + shell + .20 * leather * decay(105, at))
    elif kind == 'horn_call':
        bend = np.clip((u - .36) / .18, 0, 1)
        hz = 220 + 110 * bend**2 * (3 - 2 * bend) + 2 * swell * np.sin(2 * np.pi * 5 * t)
        harmonics = .72 * tone(hz) + .32 * tone(2 * hz) + .18 * tone(3 * hz) + .08 * tone(4 * hz)
        articulation = 1 - .31 * np.exp(-((u - .45) / .055)**2)
        sig = (.42 * np.tanh(1.6 * harmonics) + .08 * grain(420, 2800)) * swell**.68 * articulation
    elif kind == 'hoof_beats':
        dirt = grain(130, 950)
        gravel = _bp(np.where(np.abs(noise) > 1.6, noise, 0), 1800 * pitch, 6400 * pitch)
        sig = np.zeros_like(t)
        for fraction, accent in ((.04, 1), (.15, .70), (.26, .83), (.48, .95), (.59, .65), (.71, .87)):
            at = fraction * d
            cup = modes(((340, .28, 49), (720, .15, 71), (1450, .08, 96)), at)
            scatter = .16 * dirt * decay(82, at) + .14 * gravel * decay(57, at + .02 * d)
            sig += accent * rng.uniform(.87, 1.0) * (cup + scatter)
    elif kind == 'map_unroll':
        weave = .74 + .26 * np.sin(2 * np.pi * (12 * t + 2 * u**2))**2
        linen = .32 * grain(140, 1100) + .21 * (.48 + .52 * u) * grain(720, 4200)
        sig = linen * weave * swell**1.2 * (1 - .68 * u)
        at = .76 * d
        sig += modes(((365, .20, 65), (890, .12, 108), (1710, .055, 145)), at)
        sig += .13 * grain(1300, 4900) * decay(150, at)
    elif kind == 'parchment_turn':
        lift = .24 * grain(1550, 7800) * np.exp(-((u - .16) / .11)**2)
        arc = .27 * grain(290, 2800) * swell**3
        settle = .16 * grain(800, 6800) * np.exp(-((u - .77) / .10)**2)
        sig = lift + arc + settle
    elif kind == 'wax_seal':
        pressure = np.exp(-((u - .24) / .19)**2)
        squish = .31 * grain(115, 750) + .065 * tone(170 + 110 * np.exp(-9 * u))
        sig = squish * pressure + modes(((94, .32, 37), (206, .14, 58), (368, .07, 83)), .34 * d)
        at = .66 * d
        sig += modes(((1520, .09, 51), (2680, .047, 74), (4030, .024, 102)), at)
        sig += .09 * grain(750, 3300) * decay(118, at)
    elif kind == 'archival_swell':
        vibrato = 1 + .003 * swell * np.sin(2 * np.pi * 4.6 * t)
        strings = .30 * tone(82.41 * vibrato) + .17 * tone(123.47 * vibrato)
        upper = .07 * tone(246.94 * vibrato) * swell
        rosin = .10 * grain(450, 2600) * (.60 + .40 * u)
        sig = (strings + upper + rosin) * swell**2.2 * (.64 + .36 * u)
    elif kind == 'camera_focus':
        glide = np.sin(np.pi * np.minimum(u / .72, 1))**1.4
        barrel = .20 * grain(200, 1500) + .09 * grain(1150, 3700) + .072 * tone(145 + 125 * glide)
        at = .72 * d
        sig = barrel * glide + modes(((1260, .22, 149), (3190, .13, 206), (4950, .06, 267)), at)
        sig += .19 * grain(1800, 6900) * decay(240, at)
    elif kind == 'ember_whoosh':
        sig = (.28 * grain(160, 720) + .16 * grain(1400, 4600) * u + .08 * tone(140 + 280 * swell)) * swell**1.6
    elif kind == 'blade_unsheathe':
        ring = modes(((1940, .24, 14), (3480, .16, 22), (5120, .09, 34)), .08 * d)
        scrape = .22 * grain(2600, 7800) * np.exp(-((u - .22) / .14)**2)
        sig = ring + scrape
    elif kind == 'heartbeat_pulse':
        lub = .44 * tone(52 + 28 * decay(22)) * decay(18)
        dub = .36 * tone(46 + 24 * decay(26, .26 * d)) * decay(22, .26 * d)
        sig = lub + dub + .06 * grain(40, 140) * swell
    elif kind == 'radar_ping':
        sig = modes(((1320, .32, 7.5), (2640, .09, 14), (3960, .04, 24))) + .07 * grain(1100, 1900) * decay(85)
    elif kind == 'warp_hum':
        sweep = 74 + 195 * u**1.4
        sig = (.22 * tone(sweep) + .14 * tone(sweep * 1.498) + .09 * grain(180, 900)) * swell**0.8
    elif kind == 'shield_impact':
        shatter = modes(((185, .30, 16), (420, .18, 28), (1180, .12, 42)))
        sig = shatter + .24 * grain(620, 4800) * decay(38)
    elif kind == 'lamp_click':
        sig = modes(((1480, .34, 125), (3110, .18, 175))) + .22 * grain(2100, 7200) * decay(190)
    elif kind == 'page_flip':
        snap = .26 * grain(950, 5200) * np.exp(-((u - .35) / .18)**2)
        flutter = .14 * grain(340, 1650) * swell**1.4
        sig = snap + flutter
    elif kind == 'phone_chime':
        sig = modes(((880, .24, 9), (1318.5, .20, 11)), 0) + modes(((1760, .18, 10), (2637, .07, 15)), .32 * d)
    elif kind == 'stat_tick':
        sig = .26 * tone(np.where(u < .45, 920, 1380), 'square') * decay(36)
    elif kind == 'stat_breakthrough':
        arp = (587.33, 739.99, 880.0, 1174.66, 1479.98)
        idx = np.minimum((u * len(arp)).astype(int), len(arp) - 1)
        sig = (.24 * tone(np.array(arp)[idx], 'pulse') + .12 * tone(np.array(arp)[idx] * 0.5, 'triangle')) * (1 - .45 * u)
    elif kind == 'paper_pop':
        sig = .24 * tone(280 + 360 * decay(32)) * decay(28) + .18 * grain(1200, 4200) * decay(72)
    elif kind == 'sword_chime':
        sig = modes(((1174.66, .26, 6.2), (2349.32, .14, 9.5), (3520, .08, 14))) + .09 * grain(2800, 7500) * decay(65)
    elif kind == 'blade_ink_slash':
        cut = (.32 * grain(1500, 6800) + .14 * tone(540 * np.exp(-3.2 * u) + 120)) * decay(16)
        ink = .18 * grain(220, 920) * np.exp(-((u - .42) / .18)**2)
        sig = cut + ink
    elif kind == 'footstep_gravel':
        heel = modes(((92, .34, 48), (185, .18, 65)), 0)
        grit = .26 * grain(950, 4200) * decay(38) + .16 * grain(2800, 7400) * decay(54, .18 * d)
        sig = heel + grit
    elif kind == 'puddle_step':
        splash = .28 * grain(720, 3200) * decay(18) + .22 * grain(2600, 8400) * decay(24, .12 * d)
        droplets = .14 * tone(620 + 880 * u) * np.exp(-((u - .42) / .16)**2)
        thud = modes(((118, .22, 42),), 0)
        sig = splash + droplets + thud
    elif kind == 'chain_snap':
        twang = modes(((460, .24, 18), (1180, .18, 28), (2420, .11, 42)), 0)
        fracture = .30 * grain(1800, 7800) * decay(46)
        clatter = (
            modes(((1540, .15, 36), (2980, .09, 52)), .28 * d)
            + modes(((1390, .13, 38), (2710, .08, 56)), .52 * d)
            + .16 * grain(1400, 6200) * decay(28, .26 * d)
        )
        sig = twang + fracture + clatter
    elif kind == 'blade_clash':
        ring = modes(((1640, .28, 8.2), (2410, .22, 9.8), (3890, .14, 14.5), (5420, .08, 22)), 0)
        punch = .32 * tone(140 * np.exp(-16 * t) + 52) * decay(22)
        scrape = .22 * grain(2200, 7600) * decay(26)
        sig = ring + punch + scrape
    else:
        raise ValueError(f'Unsupported style sound {kind!r}')
    return _fade(sig, 0.0015, 0.018)


def _synth_event(ev: dict, style: str, rng: np.random.Generator) -> np.ndarray:
    etype = str(ev.get("type", "")).strip()
    dur = float(ev.get("duration") or 0.0)
    pitch = float(ev.get("pitch") or 1.0)

    if etype in _STYLE_DURATIONS:
        return _style_sound(etype, dur, pitch, rng)
    etype = {'crt_degauss': 'degauss', 'power_on': 'beep', 'seal_thud': 'stamp', 'impact': 'slam'}.get(etype, etype)

    if etype in ("chalk_stroke", "pen_stroke", "brush_stroke", "sand_trace"):
        d = max(0.06, min(1.5, dur if dur > 0 else 0.16))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        noise = rng.standard_normal(n)
        if etype == "chalk_stroke":
            grain = _bp(noise, 1400 * pitch, 5200 * pitch)
            grit = _bp(np.maximum(0.0, rng.standard_normal(n)), 2400, 7200) * 0.35
            squeak = np.sin(2 * np.pi * (2350 * pitch) * t) * np.exp(-t * 18) * 0.06
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.75
            sig = (grain * 0.75 + grit + squeak) * env * 0.28
        elif etype == "pen_stroke":
            grain = _bp(noise, 2200 * pitch, 7000 * pitch)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.6
            sig = grain * env * 0.16
        elif etype == "brush_stroke":
            grain = _bp(noise, 380 * pitch, 1900 * pitch)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.9
            sig = grain * env * 0.22
        else:  # sand_trace
            grain = _bp(noise, 900 * pitch, 4800 * pitch)
            sig = grain * (np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7) * 0.24
        return _fade(sig, 0.004, 0.012)

    if etype in ("chalk_tap", "chalk_tick", "click", "tick", "key_tap", "stamp"):
        d = max(0.04, min(0.45, dur if dur > 0 else (0.14 if etype == "stamp" else 0.07)))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        if etype == "chalk_tap" or etype == "chalk_tick":
            body = np.sin(2 * np.pi * (620 * pitch) * t) * np.exp(-t * 55)
            snap = _bp(rng.standard_normal(n), 1800, 6200) * np.exp(-t * 75)
            sig = (body * 0.55 + snap * 0.45) * 0.35
        elif etype in ("click", "tick", "key_tap"):
            f0 = 1650 * pitch if etype == "click" else 1100 * pitch
            body = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 95)
            snap = _hp(rng.standard_normal(n), 2800) * np.exp(-t * 120)
            sig = (body * 0.5 + snap * 0.5) * 0.34
        else:  # stamp
            thud = np.sin(2 * np.pi * (115 * np.exp(-t * 14)) * t) * np.exp(-t * 20)
            paper = _bp(rng.standard_normal(n), 500, 2400) * np.exp(-t * 42)
            sig = (thud * 0.8 + paper * 0.35) * 0.48
        return _fade(sig, 0.001, 0.008)

    if etype in ("chalk_wipe", "sand_sweep", "sand_pour", "sand_sift", "sand_blow", "scroll_unroll", "paper_tear", "paper_flip", "band_wipe", "whoosh", "page_turn", "tape_pull"):
        d = max(0.12, min(2.0, dur if dur > 0 else 0.42))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        noise = rng.standard_normal(n)
        if etype == "chalk_wipe":
            filt = _bp(noise, 320, 1700)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.8
            sig = filt * env * 0.38
        elif etype in ("sand_sweep", "sand_pour"):
            filt = _bp(noise, 1100, 6200)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
            sig = filt * env * 0.34
        elif etype == "sand_sift":
            grain_env = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 11 * t))
            filt = _bp(noise, 2600, 7800)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.65
            sig = filt * grain_env * env * 0.26
        elif etype == "sand_blow":
            air = _bp(noise, 450, 2100) * 0.65
            grains = _bp(rng.standard_normal(n), 2800, 7400) * 0.45 * np.clip(t / d, 0.1, 1.0)
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.9
            sig = (air + grains) * env * 0.36
        elif etype == "scroll_unroll":
            silk = _bp(noise, 700, 3200) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.75
            dowel = np.sin(2 * np.pi * 145 * t) * np.exp(-np.maximum(0.0, t - d * 0.75) * 32) * (t >= d * 0.75) * 0.3
            sig = (silk * 0.72 + dowel) * 0.32
        elif etype == "tape_pull":
            rip = _bp(noise, 1800, 6800) * (0.55 + 0.45 * (np.sin(2 * np.pi * 38 * t) > 0))
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.55
            sig = rip * env * 0.34
        elif etype in ("paper_tear", "paper_flip", "page_turn"):
            hi = _bp(noise, 1200, 5600)
            crackle = (np.abs(rng.standard_normal(n)) > 2.3).astype(np.float64) * 0.5
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.75
            sig = (hi * 0.7 + _bp(crackle, 1500, 6500)) * env * 0.32
        else:  # band_wipe / whoosh
            env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.1
            low = _bp(noise, 220, 1200)
            air = _bp(noise, 900, 3400) * np.clip(t / d, 0, 1)
            sig = (low * 0.65 + air * 0.45) * env * 0.42
        return _fade(sig, 0.008, 0.02)

    if etype in ("panel_slide", "roll"):
        d = max(0.18, min(2.0, dur if dur > 0 else 0.55))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        rumble = _bp(rng.standard_normal(n), 95, 420) * np.sin(np.pi * np.clip(t / d, 0, 1))
        stop_t = np.maximum(0.0, t - (d - 0.06))
        stop_hit = np.where(t >= d - 0.06, np.sin(2 * np.pi * 130 * stop_t) * np.exp(-stop_t * 40), 0.0)
        sig = (rumble * 0.55 + stop_hit * 0.45) * 0.42
        return _fade(sig, 0.01, 0.02)

    if etype in ("slam", "thud", "hit"):
        d = max(0.12, min(0.8, dur if dur > 0 else 0.24))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        freq = 145 * np.exp(-t * 16) + 42
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sub = np.sin(phase) * np.exp(-t * 13)
        transient = _bp(rng.standard_normal(n), 450, 2800) * np.exp(-t * 48)
        sig = (sub * 0.85 + transient * 0.45) * 0.55
        return _fade(sig, 0.001, 0.02)

    if etype in ("bell", "chime", "ding"):
        d = max(0.4, min(2.5, dur if dur > 0 else 1.2))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        base = 880 * pitch
        sig = (
            np.sin(2 * np.pi * base * t) * np.exp(-t * 3.2) * 0.5
            + np.sin(2 * np.pi * base * 2.01 * t) * np.exp(-t * 5.0) * 0.25
            + np.sin(2 * np.pi * base * 2.98 * t) * np.exp(-t * 7.5) * 0.12
        ) * 0.28
        return _fade(sig, 0.002, 0.05)

    if etype in ("crt_hum", "glitch", "beep", "power_off", "pop", "swipe", "ink_bloom", "degauss", "data_pulse"):
        d = max(0.08, min(1.0, dur if dur > 0 else 0.2))
        n = int(d * SR)
        t = np.arange(n, dtype=np.float64) / SR
        if etype == "beep":
            sig = np.sin(2 * np.pi * (1046 * pitch) * t) * np.exp(-t * 12) * 0.24
        elif etype == "data_pulse":
            sig = (np.sin(2 * np.pi * (920 * pitch) * t) * 0.65 + np.sin(2 * np.pi * (1840 * pitch) * t) * 0.3) * np.exp(-t * 18) * 0.24
        elif etype == "degauss":
            coil = np.sin(2 * np.pi * 60 * t) * np.exp(-t * 4.5) * 0.55
            spring = np.sin(2 * np.pi * (240 * np.exp(-t * 6) + 95) * t) * np.exp(-t * 7.5) * 0.35
            sig = (coil + spring) * 0.48
        elif etype == "power_off":
            f = 1800 * np.exp(-t * 8) + 90
            sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) * 0.3
        elif etype == "glitch":
            noise = _bp(rng.standard_normal(n), 600, 6800)
            chop = (np.sin(2 * np.pi * 45 * t) > 0).astype(np.float64)
            sig = noise * chop * np.sin(np.pi * np.clip(t / d, 0, 1)) * 0.3
        elif etype == "ink_bloom":
            sig = _lp(rng.standard_normal(n), 750) * np.sin(np.pi * np.clip(t / d, 0, 1)) * 0.25
        elif etype == "crt_hum":
            phase = 2 * np.pi * 60 * pitch * t
            sig = 0.16 * (np.sin(phase) + 0.32 * np.sin(2 * phase) + 0.13 * np.sin(3 * phase))
        elif etype == "pop":
            # A falling resonant pitch as the initial pressure pulse dissipates.
            phase = 2 * np.pi * pitch * (230 * t + 4 * (1 - np.exp(-70 * t)))
            sig = 0.46 * np.sin(phase) * np.exp(-48 * t)
        else:  # swipe
            noise = rng.standard_normal(n)
            progress = t / d
            low = _bp(noise, 300 * pitch, 1500 * pitch)
            high = _bp(noise, 1800 * pitch, 6500 * pitch)
            sig = 0.36 * ((1 - progress) * low + progress * high) * np.sin(np.pi * progress)
        return _fade(sig, 0.002, 0.015)

    raise ValueError(f"Unsupported foley event type '{etype}' for style '{style}'")


def synthesize_foley(
    events: list, duration_sec: float | None, style: str, out_wav: Path,
    meta_path: Path | None = None, seed: int = 2026, *, total_frames: int | None = None, fps: float = 30,
) -> dict:
    if not math.isfinite(fps) or fps <= 0:
        raise ValueError("fps must be finite and positive")
    if total_frames is None:
        if duration_sec is None or not math.isfinite(duration_sec) or duration_sec <= 0:
            raise ValueError("duration must be finite and positive")
        frames = duration_sec * fps
        total_frames = round(frames)
        if not math.isclose(frames, total_frames, abs_tol=1e-8, rel_tol=0):
            raise ValueError("duration must align to a whole frame")
    elif duration_sec is not None:
        raise ValueError("specify either frames or duration")
    if type(total_frames) is not int or total_frames < 1:
        raise ValueError("frames must be a positive integer")
    total_samples = round(total_frames * SR / fps)
    buf = np.zeros((total_samples, 2), dtype=np.float64)
    rendered = 0

    for idx, ev in enumerate(events):
        frame = ev.get("frame")
        if type(frame) not in (int, float) or not 1 <= frame <= total_frames or frame != int(frame):
            raise ValueError(f"Invalid frame {frame} for event {idx} ({ev.get('type')}), expected 1..{total_frames}")
        frame = int(frame)
        for name in ("gain", "pan", "duration", "pitch"):
            if name in ev and (type(ev[name]) not in (int, float) or not math.isfinite(ev[name])):
                raise ValueError(f"Invalid {name} for event {idx} ({ev.get('type')})")
        gain = ev.get("gain", 0.7)
        pan = max(-1.0, min(1.0, ev.get("pan", 0.0)))
        ev_seed = (seed * 1315423911 + idx * 1009 + frame * 97) & 0xFFFFFFFF
        rng = np.random.default_rng(ev_seed)
        mono = _synth_event(ev, style, rng) * gain

        start = round((frame - 1) * SR / fps)
        end = min(total_samples, start + len(mono))
        seg = mono[: end - start]
        l_gain = math.cos((pan + 1.0) * math.pi * 0.25)
        r_gain = math.sin((pan + 1.0) * math.pi * 0.25)
        buf[start:end, 0] += seg * l_gain
        buf[start:end, 1] += seg * r_gain
        rendered += 1

    # Soft peak safety limit at -1.5 dBFS
    peak = float(np.max(np.abs(buf))) if len(buf) else 0.0
    if peak > 0.84:
        buf *= 0.84 / peak

    pcm = np.clip(np.round(buf * 32767.0), -32768, 32767).astype("<i2")
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    digest = hashlib.sha256(out_wav.read_bytes()).hexdigest()
    meta = {
        "style": style,
        "durationSec": total_frames / fps,
        "frames": total_frames,
        "fps": fps,
        "inputEvents": len(events),
        "renderedEvents": rendered,
        "sha256": digest,
    }
    if meta_path is not None:
        meta_path.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--events", required=True)
    length = ap.add_mutually_exclusive_group(required=True)
    length.add_argument("--frames", type=int)
    length.add_argument("--duration", type=float)
    ap.add_argument("--fps", type=float, default=30)
    ap.add_argument("--style", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--meta", required=False)
    ap.add_argument("--seed", type=int, default=2026)
    args = ap.parse_args()

    events = json.loads(Path(args.events).read_text(encoding="utf-8"))
    if not isinstance(events, list):
        raise SystemExit("events.json must be a JSON array")
    meta = synthesize_foley(
        events,
        args.duration,
        args.style,
        Path(args.out),
        Path(args.meta) if args.meta else None,
        args.seed, total_frames=args.frames, fps=args.fps,
    )
    print(f"[foley.py] rendered={meta['renderedEvents']} sha256={meta['sha256'][:12]} -> {args.out}")


if __name__ == "__main__":
    main()
