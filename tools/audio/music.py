"""The score: one loop per region, one for stations, and a danger layer that fits over all of them."""
import numpy as np
from synth import *

N = {n: i for i, n in enumerate(["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"])}


def note(name):
    return N[name[:-1]] + 12 * (int(name[-1]) + 1)


def chord(text):
    return [note(x) for x in text.split()]


def melody(loop, make, phrase, start, gain, pan=0.0, send=0.5, echo=None, shift=0):
    """phrase: 'E5:2 D5:1 -:1' as note:beats, '-' for a rest"""
    at = start
    for item in phrase.split():
        name, length = item.split(":")
        length = float(length)
        if name != "-":
            loop.add(make(hz(note(name) + shift), length * loop.beat), at, gain * rng.uniform(0.88, 1.0), pan, send, echo)
        at += length
    return at


def coral():  # sunlit, playful, D lydian
    m = Loop(84, 96, (3.5, 1.0, 0.35))
    chords = ["D3 A3 D4 Gb4 A4 E5", "E3 B3 E4 Ab4 B4 Gb5", "B2 Gb3 B3 D4 A4 Db5", "G2 D3 B3 D4 Gb4 A4"]
    for bar in range(24):
        tones = chord(chords[bar // 2 % 4])
        at = bar * 4
        if bar % 2 == 0:
            for t in tones[1:5]:
                m.wide(lambda: pad(hz(t), 8.6 * m.beat, 1.2, 2.0, 1.9), at, 0.075)
        m.add(bass(hz(tones[0]), 2.4 * m.beat), at, 0.30, 0, 0.1)
        m.add(bass(hz(tones[0]), 0.9 * m.beat), at + 2.5, 0.2, 0, 0.1)
        ladder = tones[2:] + [tones[2] + 12]
        for i, step in enumerate([0, 2, 1, 3, 2, 4, 3, 1]):
            if bar >= 2 or i % 2 == 0:
                m.add(kalimba(hz(ladder[step] + 12)), at + i * 0.5, 0.17 * rng.uniform(0.7, 1), 0.45 * np.sin(bar + i * 1.3), 0.4, (0.75, 2, 0.4))
        if bar >= 8:
            for i in range(8):
                m.add(shaker(), at + i * 0.5, 0.05 if i % 2 else 0.028, 0.3, 0.2)
        if bar >= 8 and bar % 2 == 0:
            m.add(marimba(hz(tones[3])), at + 3.5, 0.14, -0.4, 0.4)
    for start in (32, 64):
        melody(m, flute, "Gb5:1.5 E5:0.5 D5:1 A5:3 -:2 Ab5:1.5 Gb5:0.5 E5:1 B5:3 -:2 Db6:1 B5:1 A5:1.5 Gb5:0.5 E5:2 D5:4 -:2 E5:1 Gb5:3 -:2", start, 0.16, 0.12, 0.55)
    return m.render()


def expanse():  # open, slow, G major with suspended fourths
    m = Loop(66, 80, (6.0, 1.9, 0.4))
    chords = ["G2 D3 G3 C4 D4 A4", "E2 B2 G3 B3 D4 Gb4", "C2 G2 E3 G3 D4 B4", "D2 A2 E3 A3 D4 Gb4", "B1 Gb2 D3 A3 D4 Gb4", "C2 G2 E3 B3 D4 G4", "A1 E2 C3 G3 B3 E4", "D2 A2 D3 G3 C4 E4"]
    for i in range(10):
        tones = chord(chords[i % 8])
        at = i * 8
        for t in tones[1:]:
            m.wide(lambda: pad(hz(t), 9.6 * m.beat, 2.4, 3.2, 1.5, 9), at, 0.085)
        m.add(bass(hz(tones[0] + 12), 7.5 * m.beat, 0.6, 1.5), at, 0.26, 0, 0.2)
        for j, step in enumerate((2, 4, 3, 5)):
            m.add(harp(hz(tones[step] + 12)), at + j * 1.0 + (2 if i % 2 else 0), 0.11, 0.6 - j * 0.35, 0.6, (1.5, 2, 0.45))
        m.add(swell(9, 250, 1400), at, 0.035, 0.7 * (-1) ** i, 0.6)
    melody(m, horn, "D4:3 G4:3 A4:2 B4:5 A4:1 G4:2 E4:4 G4:2 D4:2 A4:7 -:1", 16, 0.17, -0.15, 0.6)
    melody(m, horn, "D5:3 B4:3 A4:2 G4:4 E4:2 Gb4:2 G4:6 A4:2 D4:8", 48, 0.17, -0.15, 0.6)
    return m.render()


def forest():  # wooden and watchful, A dorian
    m = Loop(72, 96, (4.0, 1.2, 0.5))
    chords = ["A2 E3 A3 C4 E4 G4", "D3 A3 C4 Gb4 A4 E5", "F2 C3 A3 C4 E4 G4", "E2 B2 G3 B3 D4 A4"]
    for bar in range(24):
        tones = chord(chords[bar // 2 % 4])
        at = bar * 4
        if bar % 2 == 0:
            for t in tones[1:5]:
                m.wide(lambda: pad(hz(t), 8.8 * m.beat, 1.8, 2.4, 2.2, 6), at, 0.085)
            m.add(bass(hz(tones[0]), 5 * m.beat, 0.1, 1.0), at, 0.27, 0, 0.15)
        pattern = [(0, 2), (0.75, 3), (1.5, 4), (2.5, 3), (3.25, 5)] if bar % 4 < 3 else [(0, 4), (1.5, 2)]
        for t, step in pattern:
            m.add(marimba(hz(tones[step])), at + t, 0.23 * rng.uniform(0.7, 1), -0.35 + step * 0.16, 0.45)
        if bar % 2:
            m.add(drum(150, 95, 0.4, 0.15), at + 2, 0.12, 0.5, 0.5)
            m.add(drum(190, 130, 0.3, 0.2), at + 3.5, 0.08, -0.5, 0.5)
    melody(m, flute, "E5:3 D5:1 C5:2 A4:4 -:2 C5:1 D5:1 E5:2 G5:1 Gb5:3 D5:4 -:2", 24, 0.14, 0.3, 0.7)
    melody(m, flute, "A5:3 G5:1 E5:4 -:2 D5:1 E5:1 C5:4 B4:2 G4:2 A4:6 -:2", 60, 0.14, -0.25, 0.7)
    return m.render()


def caverns():  # crystal echoes, E major against C
    m = Loop(60, 72, (7.0, 2.3, 0.2))
    chords = ["E2 B2 Ab3 B3 Eb4 Gb4", "C2 G2 E3 B3 D4 Gb4", "A1 E2 Db3 Ab3 B3 E4", "F2 C3 A3 C4 E4 B4"]
    for i in range(9):
        tones = chord(chords[i % 4] if i < 8 else chords[0])
        at = i * 8
        for t in tones[1:]:
            m.wide(lambda: pad(hz(t), 9.8 * m.beat, 3, 3.4, 2.4, 5), at, 0.07)
        m.add(bass(hz(tones[0] + 12), 7 * m.beat, 1.0, 2.0), at, 0.17, 0, 0.3)
        for j in range(5):
            t = tones[2 + (j * 2 + i) % 4] + (24 if j % 2 else 12)
            m.add(glass(hz(t)), at + [0, 1.5, 2.25, 4.5, 6][j], 0.13 * rng.uniform(0.6, 1), rng.uniform(-0.8, 0.8), 0.7, (0.75, 4, 0.55))
        if i % 2 == 0:
            m.add(bell(hz(tones[3] + 12)), at + 3, 0.09, 0.4, 0.8)
    for _ in range(14):
        m.add(glass(hz(rng.choice([88, 90, 95, 99])), 1.0), rng.uniform(0, 72), 0.03, rng.uniform(-1, 1), 0.9, (0.4, 2, 0.4))
    return m.render()


def city():  # solemn procession, D harmonic minor
    m = Loop(58, 64, (6.0, 2.0, 0.4))
    chords = ["D2 A2 D3 F3 A3 D4", "Bb1 F2 D3 F3 Bb3 D4", "G1 D2 Bb2 D3 G3 Bb3", "A1 E2 Db3 E3 G3 A3"]
    for i in range(16):
        tones = chord(chords[i % 4])
        at = i * 4
        for t in tones[2:]:
            m.wide(lambda: choir(hz(t), 5.0 * m.beat, 1.1, 1.8), at, 0.07, 0.6, 0.6)
        m.wide(lambda: pad(hz(tones[1]), 5 * m.beat, 1.0, 1.6, 1.4), at, 0.10)
        m.add(bass(hz(tones[0] + 12), 3.6 * m.beat, 0.05, 0.8), at, 0.24, 0, 0.2)
        m.add(drum(95, 48, 1.4, 0.05), at, 0.34, 0, 0.45)
        if i % 2:
            m.add(drum(95, 52, 1.0, 0.05), at + 2.5, 0.16, 0.2, 0.5)
            m.add(drum(95, 52, 1.0, 0.05), at + 3, 0.22, -0.2, 0.5)
        for j, step in enumerate((2, 3, 4, 5, 4, 3)):
            m.add(harp(hz(tones[step] + 12)), at + 0.5 + j * 0.5, 0.10, 0.5 - j * 0.2, 0.5)
    melody(m, choir, "A4:2 D5:2 F5:3 E5:1 D5:2 Bb4:2 Bb4:1 A4:1 G4:2 A4:2 Db5:2 E5:4", 16, 0.13, 0.0, 0.7)
    melody(m, choir, "D5:3 E5:1 F5:2 G5:2 G5:1 F5:1 D5:2 E5:2 Db5:2 D5:8", 40, 0.13, 0.0, 0.7)
    m.add(bell(hz(note("D4")), 7), 0, 0.14, -0.3, 0.8)
    m.add(bell(hz(note("A3")), 7), 32, 0.14, 0.3, 0.8)
    return m.render()


def vents():  # driving, volcanic, C minor
    m = Loop(92, 96, (3.5, 1.1, 0.5))
    roots = ["C2", "C2", "Ab1", "Bb1"]
    for bar in range(24):
        root, at = note(roots[bar // 2 % 4]), bar * 4
        for i in range(8):
            accent = 1.0 if i in (0, 3, 6) else 0.5
            m.add(bass(hz(root + 12 + (12 if i == 6 and bar % 2 else 0)), 0.45 * m.beat, 0.008, 0.08), at + i * 0.5, 0.23 * accent, 0, 0.12)
        for t in (0, 1.5, 3):
            m.add(drum(110, 46, 0.7, 0.1), at + t, 0.36 if t == 0 else 0.24, 0, 0.25)
        if bar >= 4:
            m.add(drum(230, 150, 0.35, 0.5), at + 2, 0.13, 0.35, 0.4)
            if bar % 4 == 3:
                for i in range(4):
                    m.add(drum(150 + i * 18, 90 + i * 12, 0.35, 0.2), at + 3 + i * 0.25, 0.10 + 0.03 * i, -0.5 + i * 0.3, 0.4)
            for i in range(16):
                m.add(shaker(0.08, 5000, 12000, 0.018), at + i * 0.25, 0.03 if i % 4 == 2 else 0.014, -0.3, 0.15)
        if bar % 2 == 0:
            for t in (12, 19, 24, 27):
                m.wide(lambda: pad(hz(root + t), 8.4 * m.beat, 1.0, 1.4, 1.25, 11), at, 0.07)
            m.add(swell(5.5, 60, 260), at + 4, 0.10, 0, 0.3)
    for start in (32, 64):
        melody(m, lambda f, d: horn(f, d, 0.12, 0.4), "C4:3 Eb4:1 G4:3 F4:1 Eb4:4 C4:4 Ab3:3 C4:1 Eb4:4 D4:4 F4:2 D4:2", start, 0.20, 0, 0.45)
    return m.render()


def trench():  # vast dark, B flat minor
    m = Loop(50, 56, (8.0, 2.8, 0.65))
    chords = ["Bb1 F2 Db3 F3", "Gb1 Db2 Bb2 F3", "Eb2 Bb2 Gb3 Db4", "F2 C3 Gb3 Bb3"]
    for i in range(7):
        tones = chord(chords[i % 4])
        at = i * 8
        for t in tones[1:]:
            m.wide(lambda: pad(hz(t), 10 * m.beat, 3.2, 4, 2.0, 12), at, 0.11)
        m.add(bass(hz(tones[0] + 12), 8.5 * m.beat, 2, 3), at, 0.22, 0, 0.3)
        m.add(drum(70, 40, 2.6), at, 0.30, 0, 0.6)
        m.add(drum(70, 40, 2.2), at + 0.7, 0.16, 0, 0.6)
        m.add(swell(8, 120, 600), at + 3, 0.05, 0.8 * (-1) ** i, 0.7)
    melody(m, lambda f, d: piano(f, 6), "F4:3 Db5:5 -:2 C5:1 Bb4:5 Gb4:3 F4:5 -:4", 8, 0.16, -0.2, 0.75, (1.5, 2, 0.35))
    melody(m, lambda f, d: piano(f, 6), "Bb4:3 F5:5 -:1 Eb5:1 Db5:6 -:4", 36, 0.15, 0.25, 0.75, (1.5, 2, 0.35))
    return m.render()


def hadal():  # beyond the map: whole tones, reversed bells
    m = Loop(45, 48, (9.0, 3.2, 0.35))
    clusters = ["C2 Gb2 D3 E3 Ab3 Bb3", "D2 Ab2 E3 Gb3 Bb3 C4", "Bb1 E2 C3 D3 Gb3 Ab3"]
    for i in range(6):
        tones = chord(clusters[i % 3])
        at = i * 8
        for t in tones[2:]:
            m.wide(lambda: choir(hz(t), 10 * m.beat, 4, 4.5, ((430, 110), (900, 150), (2400, 250))), at, 0.055, 0.8, 0.8)
        m.wide(lambda: pad(hz(tones[1]), 10 * m.beat, 3, 4, 2.2, 14), at, 0.13)
        m.add(bass(hz(tones[0] + 12), 9 * m.beat, 3, 3.5), at, 0.2, 0, 0.3)
        for j in range(3):
            tone = bell(hz(tones[2 + (i + j * 2) % 4] + 24), 4.5)[::-1].copy()
            m.add(fade(tone, 30), at + 0.7 + j * 2.6, 0.085, rng.uniform(-0.8, 0.8), 0.8)
            m.add(glass(hz(tones[2 + (i + j) % 4] + 12)), at + 4 + j * 1.5, 0.07, rng.uniform(-0.8, 0.8), 0.9, (1.0, 3, 0.5))
    m.add(drum(60, 38, 3.5), 0, 0.28, 0, 0.7)
    m.add(drum(60, 38, 3.5), 24, 0.28, 0, 0.7)
    return m.render()


def station():  # warm, safe, F major sevenths
    m = Loop(76, 96, (2.4, 0.7, 0.4))
    chords = ["F2 A3 C4 E4 G4", "D2 F3 A3 C4 E4", "Bb1 F3 A3 D4 A4", "C2 G3 Bb3 D4 E4"]
    for bar in range(24):
        tones = chord(chords[bar % 4])
        at = bar * 4
        for t, level in ((0, 1.0), (1.5, 0.6), (2.75, 0.75)):
            for k, tone in enumerate(tones[1:]):
                m.add(keys(hz(tone)), at + t + k * 0.015, 0.085 * level * rng.uniform(0.85, 1), -0.3 + k * 0.2, 0.3)
        m.add(bass(hz(tones[0] + 12), 1.4 * m.beat), at, 0.26, 0, 0.08)
        m.add(bass(hz(tones[0] + 19), 0.8 * m.beat), at + 2.5, 0.18, 0, 0.08)
        for t in tones[2:]:
            m.wide(lambda: pad(hz(t), 4.8 * m.beat, 0.9, 1.4, 2.3, 6), at, 0.045)
        if bar >= 4:
            m.add(drum(105, 50, 0.45, 0.04), at, 0.22, 0, 0.05)
            m.add(drum(105, 50, 0.45, 0.04), at + 2.5, 0.15, 0, 0.05)
            for t in (1, 3):
                m.add(shaker(0.16, 1500, 7000, 0.04), at + t, 0.075, 0.1, 0.3)
            for i in range(8):
                m.add(shaker(0.07, 6000, 12000, 0.015), at + i * 0.5 + (0.08 if i % 2 else 0), 0.03, -0.35, 0.1)
    melody(m, lambda f, d: keys(f, 2.6), "C5:1.5 A4:0.5 G4:2 E5:1.5 D5:0.5 C5:2 D5:1 F5:1 E5:2 G4:2 -:2", 32, 0.17, 0.2, 0.45, (0.75, 2, 0.35))
    melody(m, lambda f, d: keys(f, 2.6), "A5:1.5 G5:0.5 E5:2 F5:1.5 E5:0.5 C5:2 D5:1 A4:1 C5:2 Bb4:2 -:2", 64, 0.17, 0.2, 0.45, (0.75, 2, 0.35))
    return m.render()


def harbour():  # a morning shanty in three, D major
    m = Loop(132, 144, (2.6, 0.8, 0.45))
    chords = ["D3 A3 D4 Gb4 A4", "G2 D3 B3 D4 G4", "B2 Gb3 B3 D4 Gb4", "A2 E3 Db4 E4 A4", "D3 A3 D4 Gb4 A4", "G2 D3 B3 D4 G4", "A2 E3 Db4 E4 G4", "D3 A3 D4 Gb4 A4"]
    for bar in range(48):
        tones = chord(chords[bar % 8])
        at = bar * 3
        m.add(bass(hz(tones[0] + 12 if tones[0] < 45 else tones[0]), 1.3 * m.beat), at, 0.26, 0, 0.1)
        for beat in (1, 2):
            for k, tone in enumerate(tones[2:]):
                m.add(marimba(hz(tone)), at + beat + k * 0.02, 0.10, -0.35 + k * 0.2, 0.3)
        for i in range(3):
            m.add(kalimba(hz(tones[2 + i] + 12)), at + i + 0.5, 0.07 * rng.uniform(0.7, 1), 0.4, 0.35)
        if bar % 4 == 0:
            for t in tones[1:4]:
                m.wide(lambda: pad(hz(t), 12.4 * m.beat, 1.2, 1.8, 2.0, 7), at, 0.05)
        if bar >= 8:
            m.add(drum(110, 55, 0.35, 0.05), at, 0.18, 0, 0.1)
            for beat in (1, 2):
                m.add(shaker(0.1, 4000, 10000, 0.03), at + beat, 0.05, 0.3, 0.2)
    tune = "D5:2 Gb5:1 A5:2 Gb5:1 G5:2 B5:1 A5:3 Gb5:2 D5:1 B4:2 D5:1 E5:2 Db5:1 A4:3 D5:2 Gb5:1 A5:2 D6:1 B5:2 G5:1 D5:3 E5:1 Gb5:1 G5:1 Db5:2 E5:1 D5:5 -:1"
    melody(m, flute, tune, 24, 0.15, 0.15, 0.4)
    melody(m, lambda f, d: harp(f, 2.4), tune, 72, 0.20, -0.2, 0.45, (0.75, 2, 0.3))
    melody(m, flute, tune, 96, 0.14, 0.15, 0.4)
    melody(m, horn, "D4:6 G4:6 Gb4:6 E4:6 D4:6 B3:6 Db4:6 D4:6", 96, 0.10, -0.2, 0.5)
    return m.render()


def danger():  # unpitched pulse, so it sits over any region's key
    m = Loop(100, 32, (2.0, 0.5, 0.6))
    for beat in range(0, 32, 2):
        m.add(drum(85, 44, 0.6), beat, 0.5, 0, 0.2)
        m.add(drum(80, 44, 0.5), beat + 0.45, 0.32, 0, 0.2)
        m.add(shaker(0.1, 2500, 7000, 0.02), beat + 1, 0.05, 0.4, 0.4)
        m.add(shaker(0.1, 2500, 7000, 0.02), beat + 1.5, 0.03, -0.4, 0.4)
    for start in range(0, 32, 8):
        m.add(swell(4.8, 300, 1500), start, 0.10, 0.5 * (-1) ** (start // 8), 0.5)
    return m.render(-21)


TRACKS = {f.__name__: f for f in (coral, expanse, forest, caverns, city, vents, trench, hadal, station, harbour, danger)}
