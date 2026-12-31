"""Sound effects and background ambience. Effects are mono; ambience beds are stereo loops."""
import numpy as np
from synth import *
from music import note


def room(x, length=1.6, decay=0.45, mix=0.3):
    ir = reverb_ir(length, decay)[0]
    n = len(x) + len(ir)
    wet = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
    out = np.concatenate([x, np.zeros(len(ir))]) + wet * mix * 2
    return fade(out, 25) if len(out) > SR else out


def layer(dur, *parts):
    out = np.zeros(int(dur * SR))
    for at, sound in parts:
        i = int(at * SR)
        sound = sound[: max(0, len(out) - i)]
        out[i:i + len(sound)] += sound
    return out


def bubble(f, dur=0.09, rise=1.8):
    t = seconds(dur)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + rise * t / dur * 0.5)) / SR) * np.sin(np.pi * t / dur) ** 1.5


def bubbles(dur, count, low=350, high=1300):
    return layer(dur, *[(rng.uniform(0, dur - 0.12) ** 1.0, bubble(rng.uniform(low, high), rng.uniform(0.04, 0.12)) * rng.uniform(0.2, 0.7)) for _ in range(count)])


def sweep(f0, f1, dur, shape=1.0):
    t = seconds(dur)
    f = f0 * (f1 / f0) ** ((t / dur) ** shape)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def notes(instrument, names, gap, dur=3.0, level=0.6):
    return layer(dur, *[(i * gap, instrument(hz(note(n))) * level) for i, n in enumerate(names.split())])


def fanfare(names, gap, dur, chord_names, at):
    lead = notes(bell, names, gap, dur, 0.4)
    body = layer(dur, *[(at, choir(hz(note(n)), dur - at - 0.1, 0.25, 1.6) * 0.17) for n in chord_names.split()])
    warm = layer(dur, *[(at, pad(hz(note(n) - 12), dur - at - 0.1, 0.2, 1.6) * 0.2) for n in chord_names.split()])
    return lead + body + warm


def click():
    return layer(0.12, (0, struck(1250, 0.1, [(1, 0.5, 0.012), (2.3, 0.2, 0.006)])), (0.004, bubble(900, 0.05) * 0.3))
def open_():
    return room(layer(0.45, (0, bubble(420, 0.12) * 0.5), (0.06, bubble(640, 0.12) * 0.5), (0.0, swell(0.35, 900, 4000) * 0.06)), 0.8, 0.2, 0.2)
def close():
    return room(layer(0.4, (0, bubble(640, 0.1, -0.6) * 0.5), (0.06, bubble(420, 0.12, -0.6) * 0.45)), 0.8, 0.2, 0.2)
def error():
    return room(layer(0.5, (0, keys(hz(52), 0.22) * 0.5), (0.13, keys(hz(46), 0.35) * 0.5)), 0.8, 0.2, 0.2)
def scan():
    x = sweep(500, 1500, 0.35) * envelope(int(0.35 * SR), 0.02, 0.15) * 0.35
    return room(layer(0.6, (0, x), (0.18, glass(1500, 0.4) * 0.3)), 1.0, 0.3, 0.3)
def scanning():  # loop, exactly 1 s
    out = np.zeros(SR)
    for i in range(4):
        tick = struck(1180 if i % 2 == 0 else 1480, 0.16, [(1, 0.5, 0.03), (2, 0.15, 0.02)])
        out[i * SR // 4:i * SR // 4 + len(tick)] += tick
    return out + 0.05 * np.sin(2 * np.pi * 220 * np.arange(SR) / SR) * (1 + np.sin(2 * np.pi * 4 * np.arange(SR) / SR))
def success():
    return room(notes(glass, "A5 E6", 0.09, 1.0, 0.5), 1.4, 0.4, 0.35)
def discovery():
    return room(notes(kalimba, "D5 Gb5 A5 D6", 0.09, 1.6, 0.5) + notes(bell, "D6", 0, 1.6, 0.0), 2.0, 0.6, 0.4)
def rare():
    return room(fanfare("D5 A5 D6 Gb6", 0.12, 3.2, "D4 A4 D5 Gb5", 0.42), 2.6, 0.8, 0.35)
def legendary():
    boom = layer(6.2, (0, drum(90, 38, 2.4) * 0.8), (1.05, drum(100, 40, 2.6, 0.05) * 0.9), (0, swell(1.2, 400, 5000) * 0.18))
    return room(boom + fanfare("D4 A4 D5 Gb5 A5 D6 Gb6 A6", 0.13, 6.2, "D3 A3 D4 Gb4 A4 E5", 1.05), 4, 1.4, 0.4)
def prismatic():
    names = "Gb5 Bb5 Db6 F6 Ab6 C7 Eb7"
    return room(notes(glass, names, 0.07, 2.4, 0.35) + layer(2.4, (0, swell(1.6, 5000, 12000) * 0.07)), 3, 1.0, 0.5)
def rank_up():
    drums = layer(4.4, (0, drum(110, 48, 1.2, 0.1) * 0.7), (0.72, drum(110, 48, 1.8, 0.1) * 0.9))
    brass = layer(4.4, *[(at, horn(hz(note(n)), d, 0.05, 0.4) * 0.35) for at, n, d in ((0, "A3", 0.3), (0.24, "A3", 0.2), (0.48, "D4", 0.3), (0.72, "Gb4", 2.8), (0.72, "A4", 2.8), (0.72, "D4", 2.8), (0.72, "D3", 2.8))])
    return room(drums + brass + notes(bell, "D6 A6", 0.72, 4.4, 0.18), 2.6, 0.8, 0.3)
def expedition():
    return room(fanfare("A4 D5 E5 Gb5 A5 D6", 0.16, 5.0, "D4 Gb4 A4 D5", 0.96), 3.2, 1.1, 0.35)
def achievement():
    return room(notes(bell, "A5 Db6 E6 A6", 0.1, 2.2, 0.35), 2, 0.6, 0.35)
def relic():
    tones = layer(4, *[(i * 0.3, harp(hz(note(n))) * 0.45) for i, n in enumerate("D4 F4 A4 Db5 E5".split())])
    return room(tones + layer(4, (0.9, choir(hz(62), 2.9, 0.9, 1.4) * 0.22)), 3.5, 1.3, 0.45)
def landmark():
    return room(layer(5, (0, drum(80, 42, 2.2) * 0.6), (0.1, horn(hz(50), 3.8, 1.0, 1.6) * 0.35), (0.1, horn(hz(57), 3.8, 1.0, 1.6) * 0.3), (0.9, choir(hz(66), 3.4, 1.0, 1.6) * 0.2), (0.9, bell(hz(78), 3.8) * 0.25)), 4, 1.6, 0.5)
def sell():
    coins = layer(0.9, *[(i * 0.055, struck(rng.uniform(2600, 4200), 0.3, [(1, 0.4, 0.07), (1.52, 0.25, 0.05), (2.61, 0.15, 0.03)]) * (0.9 - i * 0.08)) for i in range(8)])
    return room(coins + layer(0.9, (0.1, notes(kalimba, "A5 D6", 0.12, 0.8, 0.35))), 0.9, 0.25, 0.2)
def purchase():
    latch = layer(1.2, (0, drum(260, 140, 0.18, 0.6) * 0.35), (0.12, notes(keys, "D5 A5 D6", 0.08, 1.0, 0.28)))
    return room(latch, 1.4, 0.4, 0.3)
def equip():
    return room(layer(0.4, (0, drum(330, 180, 0.12, 0.8) * 0.4), (0.09, drum(480, 260, 0.1, 0.8) * 0.35)), 0.6, 0.15, 0.2)
def shutter():
    a, b = shaker(0.05, 1500, 9000, 0.008), shaker(0.07, 900, 7000, 0.014)
    return layer(0.3, (0, a * 1.2), (0.002, struck(900, 0.05, [(1, 0.3, 0.008)])), (0.075, b * 1.2), (0.077, struck(620, 0.06, [(1, 0.35, 0.01)])))
def sonar():
    t = seconds(1.6)
    ping = np.sin(2 * np.pi * 1020 * t) * np.exp(-t / 0.35) * np.minimum(1, t / 0.004) * 0.6
    return room(layer(3.6, (0, ping), (0.85, ping * 0.25), (1.7, ping * 0.1)), 3, 1.1, 0.5)
def tool():
    return room(layer(0.7, (0, drum(300, 160, 0.14, 0.5) * 0.35), (0.08, sweep(300, 900, 0.3) * envelope(int(0.3 * SR), 0.03, 0.12) * 0.25)), 1, 0.3, 0.3)
def light():
    return layer(0.2, (0, struck(2100, 0.06, [(1, 0.4, 0.006), (1.7, 0.3, 0.004)])), (0.012, struck(780, 0.1, [(1, 0.35, 0.015)])))
def sample():
    suck = swell(0.45, 500, 2600) * 0.3
    return room(layer(0.9, (0, suck), (0.36, bubble(500, 0.14) * 0.6), (0.48, struck(1900, 0.3, [(1, 0.4, 0.06), (2.4, 0.15, 0.03)]))), 0.8, 0.25, 0.25)
def mineral():
    hits = [(0, 0.8), (0.16, 0.6), (0.34, 1.0)]
    rock = layer(1.0, *[(at, (shaker(0.12, 700, 6000, 0.02) * 1.3 + drum(240, 130, 0.12, 0.2) * 0.4) * v) for at, v in hits])
    return room(rock + layer(1.0, (0.38, glass(hz(88), 0.6) * 0.35), (0.44, glass(hz(95), 0.55) * 0.25)), 1.4, 0.4, 0.3)
def splash():
    n = int(1.3 * SR)
    t = np.arange(n) / SR
    body = shaped_noise(n, band(250, 3800, 1.2)) * np.minimum(1, t / 0.012) * np.exp(-t / 0.22) * 0.35
    return room(body + bubbles(1.3, 34) * 0.4 + layer(1.3, (0, drum(130, 55, 0.5) * 0.5)), 1.2, 0.35, 0.25)
def oxygen():
    beep = keys(hz(81), 0.16) * 0.5
    return room(layer(0.8, (0, beep), (0.2, beep), (0.4, beep)), 0.6, 0.15, 0.15)
def launch():
    n = int(2.6 * SR)
    t = np.arange(n) / SR
    motor = play_table(table(harmonics(60, 16, 0.9)), 55, 2.6) * np.minimum(1, t / 1.2) * 0.3 * envelope(n, 0.1, 0.9)
    air = shaped_noise(n, band(600, 5000)) * np.exp(-t / 0.5) * 0.16
    return room(motor + air + bubbles(2.6, 46, 200, 900) * 0.35 + layer(2.6, (0, drum(140, 60, 0.6, 0.3) * 0.6)), 1.4, 0.45, 0.25)
def surface():
    return room(bubbles(1.0, 26, 400, 1500) * 0.5 + layer(1.0, (0, swell(0.8, 400, 3000) * 0.14)), 0.9, 0.3, 0.2)


def whale(high=False):
    n = int(5.5 * SR)
    t = np.linspace(0, 1, n)
    base = 190 if high else 95
    f = base * (1 + 0.55 * np.sin(np.pi * t) ** 2 + 0.25 * np.sin(2 * np.pi * t * 1.5) + 0.02 * np.sin(2 * np.pi * t * 28))
    phase = np.cumsum(f) / SR
    out = sum(np.sin(2 * np.pi * phase * h) * h ** -1.3 for h in range(1, 7)) * np.sin(np.pi * t) ** 1.2 * 0.4
    return room(out, 6, 2.4, 0.9)
def call_whale():
    return whale()
def call_whale_high():
    return whale(True)
def call_deep():  # something large, far below
    n = int(6 * SR)
    t = np.linspace(0, 1, n)
    f = 62 * (1 - 0.35 * t + 0.03 * np.sin(2 * np.pi * 9 * t))
    phase = np.cumsum(f) / SR
    growl = 1 + 0.5 * np.sin(2 * np.pi * np.cumsum(17 + 8 * t) / SR)
    out = sum(np.sin(2 * np.pi * phase * h) * h ** -0.8 for h in range(1, 12)) * growl * np.sin(np.pi * t ** 0.7) ** 1.5 * 0.25
    return room(out, 7, 3.0, 1.0)
def call_crystal():
    return room(layer(3, *[(rng.uniform(0, 1.2), glass(hz(rng.choice([83, 87, 88, 92, 95])), 1.6) * 0.3) for _ in range(5)]), 5, 2.0, 0.8)
def call_creak():  # old wood and stone settling
    n = int(2.4 * SR)
    t = np.arange(n) / SR
    pulses = np.zeros(n)
    at = 0.05
    while at < 2.2:
        pulses[int(at * SR)] = rng.uniform(0.5, 1) * np.sin(np.pi * at / 2.3)
        at += 0.012 + 0.03 * abs(np.sin(at * 2.1))
    body = struck(210, 0.2, [(1, 1, 0.03), (1.9, 0.7, 0.02), (3.1, 0.5, 0.015), (4.7, 0.3, 0.01)])
    size = n + len(body)
    return room(np.fft.irfft(np.fft.rfft(pulses, size) * np.fft.rfft(body, size), size) * 0.5, 4, 1.4, 0.6)


def call_gull():
    def cry(high, dur):
        n = int(dur * SR)
        t = np.linspace(0, 1, n)
        f = high * (0.78 + 0.3 * np.sin(np.pi * t ** 0.6) - 0.2 * t + 0.012 * np.sin(2 * np.pi * 34 * t * dur))
        phase = np.cumsum(f) / SR
        return sum(np.sin(2 * np.pi * phase * h) * a for h, a in ((1, 0.5), (2, 1), (3, 0.6), (4, 0.3))) * np.sin(np.pi * t) ** 0.7 * 0.2
    return room(layer(3, (0, cry(900, 0.5)), (0.62, cry(960, 0.42)), (1.12, cry(940, 0.36)), (1.55, cry(880, 0.3))), 2.5, 0.9, 0.7)
def offer_up():
    return room(layer(0.6, (0, keys(hz(74), 0.4) * 0.6), (0.09, keys(hz(79), 0.5) * 0.7)), 0.8, 0.3, 0.2)
def offer_down():
    return room(layer(0.6, (0, keys(hz(67), 0.4) * 0.6), (0.11, keys(hz(63), 0.5) * 0.6)), 0.8, 0.3, 0.2)


def engine():  # loop, 2 s, every partial completes whole cycles
    t = np.arange(2 * SR) / SR
    hum = sum(np.sin(2 * np.pi * 48 * h * t + h) * h ** -1.0 for h in range(1, 14))
    return hum * (1 + 0.25 * np.sin(2 * np.pi * 8 * t)) * 0.3 + shaped_noise(len(t), band(120, 900)) * 0.12
def breathing():  # loop, 5 s: demand valve in, bubbles out
    n = 5 * SR
    out = np.zeros(n)
    inhale = shaped_noise(int(1.3 * SR), band(900, 4200)) * envelope(int(1.3 * SR), 0.25, 0.35) * 0.14
    exhale = shaped_noise(int(1.6 * SR), band(250, 1500)) * envelope(int(1.6 * SR), 0.1, 0.9) * 0.10 + bubbles(1.6, 44, 220, 1000) * 0.30
    out[int(0.2 * SR):int(0.2 * SR) + len(inhale)] += inhale
    out[int(2.2 * SR):int(2.2 * SR) + len(exhale)] += exhale
    return out


def bed(seconds_long, low, high, slow, extra=None):
    n = int(seconds_long * SR)
    t = np.arange(n) / n
    sides = []
    for side in range(2):
        drift = 1 + 0.3 * np.sin(2 * np.pi * (slow * t + side * 0.3)) + 0.15 * np.sin(2 * np.pi * ((slow + 2) * t + 0.4))
        sides.append(shaped_noise(n, band(low, high, 1.0)) * drift)
    out = np.array(sides) * 0.1
    return master(out + extra(n) if extra else out, -27, 25)
def bed_shallow():
    def extra(n):
        loop = Loop(60, n / SR)
        for _ in range(40):
            loop.add(bubble(rng.uniform(300, 1100), rng.uniform(0.05, 0.13)), rng.uniform(0, n / SR), rng.uniform(0.02, 0.1), rng.uniform(-0.9, 0.9), 0.2)
        for _ in range(130):  # snapping shrimp
            loop.add(shaker(0.02, 2500, 9000, 0.002), rng.uniform(0, n / SR), rng.uniform(0.02, 0.08), rng.uniform(-1, 1), 0.1)
        return loop.dry
    return bed(24, 90, 700, 3, extra)
def bed_deep():
    def extra(n):
        t = np.arange(n) / n
        return np.array([np.sin(2 * np.pi * 936 * t) * 0.05 * (1 + np.sin(2 * np.pi * 2 * t)), np.sin(2 * np.pi * 952 * t) * 0.05 * (1 + np.cos(2 * np.pi * 3 * t))])
    return bed(24, 35, 190, 2, extra)
def bed_shore():  # waves arriving on a beach, wind above
    n = 24 * SR
    t = np.arange(n) / SR
    sides = []
    for side in range(2):
        waves = np.zeros(n)
        for k, start in enumerate((0, 5.3, 11.1, 17.6)):
            local = (t - start - side * 0.35) % 24
            waves += np.where(local < 7, (local / 2.4) ** 2 * np.exp(-np.maximum(local - 2.4, 0) / 1.3) * (local < 2.4) + np.exp(-(local - 2.4) / 1.3) * (local >= 2.4), 0) * (0.8 + 0.1 * k)
        sides.append(shaped_noise(n, band(350, 3800, 0.9)) * waves * 0.16 + shaped_noise(n, band(120, 600, 1.0)) * 0.035)
    return master(np.array(sides), -26, 25)
def bed_vents():
    def extra(n):
        loop = Loop(60, n / SR)
        for _ in range(26):
            loop.add(drum(rng.uniform(70, 120), 38, 0.9), rng.uniform(0, n / SR), rng.uniform(0.03, 0.14), rng.uniform(-0.8, 0.8), 0.3)
        for _ in range(200):
            loop.add(bubble(rng.uniform(140, 600), rng.uniform(0.05, 0.14)), rng.uniform(0, n / SR), rng.uniform(0.02, 0.07), rng.uniform(-0.9, 0.9), 0.2)
        return loop.dry
    return bed(24, 40, 420, 5, extra)
def bed_station():
    def extra(n):
        t = np.arange(n) / SR
        hum = sum(np.sin(2 * np.pi * 60 * h * t) * a for h, a in ((1, 0.05), (2, 0.035), (3, 0.012), (5, 0.006)))
        return np.array([hum, hum])
    return bed(20, 120, 1600, 2, extra)


EFFECTS = {f.__name__.rstrip("_"): f for f in (
    click, open_, close, error, scan, scanning, success, discovery, rare, legendary, prismatic, rank_up, expedition, achievement, relic, landmark,
    sell, purchase, equip, shutter, sonar, tool, light, sample, mineral, splash, oxygen, launch, surface,
    call_whale, call_whale_high, call_deep, call_crystal, call_creak, call_gull, offer_up, offer_down, engine, breathing)}
BEDS = {f.__name__: f for f in (bed_shallow, bed_deep, bed_vents, bed_station, bed_shore)}
LOOPS = {"scanning", "engine", "breathing"}
