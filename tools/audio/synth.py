"""Small additive synthesiser. Everything is mixed into circular buffers, so music loops have no seam."""
import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def seconds(n):
    return np.arange(int(n * SR)) / SR


def envelope(n, attack, release):
    e = np.ones(n)
    a, r = min(int(attack * SR), n // 2), min(int(release * SR), n // 2)
    if a:
        e[:a] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
    if r:
        e[-r:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, r))
    return e


def fade(x, ms=4):
    n = min(int(ms / 1000 * SR), len(x) // 2)
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    return x


def table(weights):
    phase = np.arange(2049) / 2048 * 2 * np.pi
    wave = sum(w * np.sin(phase * (h + 1) + h * 1.7) for h, w in enumerate(weights))
    return wave / np.sqrt(np.sum(np.square(weights)))


def play_table(wave, f, dur, cents=0.0, vibrato=0.0, rate=5.0, start=None):
    t = seconds(dur)
    pitch = f * 2 ** ((cents + vibrato * np.sin(2 * np.pi * rate * t + rng.uniform(0, 6))) / 1200)
    phase = (np.cumsum(pitch) / SR + (rng.uniform() if start is None else start)) % 1.0
    return np.interp(phase * 2048, np.arange(2049), wave)


def shaped_noise(n, gain):
    """Noise whose spectrum follows gain(frequency). Periodic, so it loops."""
    spectrum = np.fft.rfft(rng.standard_normal(n)) * gain(np.fft.rfftfreq(n, 1 / SR))
    out = np.fft.irfft(spectrum, n)
    return out / (np.sqrt(np.mean(out ** 2)) + 1e-9)


def band(low, high, slope=2.0):
    def gain(f):
        f = np.maximum(f, 1.0)
        return 1 / (1 + (low / f) ** (slope * 2)) / (1 + (f / high) ** (slope * 2))
    return gain


# Instruments: each returns a mono note ---------------------------------------------------------

def harmonics(f, count, power, limit=9000):
    return [(h ** -power if f * h < limit else 0.0) for h in range(1, count + 1)]


def pad(f, dur, attack=1.6, release=2.4, dark=1.6, spread=8, count=14):
    wave = table(harmonics(f, count, dark))
    out = sum(play_table(wave, f, dur, c + rng.uniform(-2, 2), 3, rng.uniform(0.15, 0.4)) for c in (-spread, 0, spread))
    return out / 2.2 * envelope(len(out), attack, release)


def choir(f, dur, attack=1.4, release=2.2, vowel=((700, 130), (1150, 180), (2700, 300))):
    weights = []
    for h in range(1, 26):
        x = f * h
        weights.append((0.04 + sum(np.exp(-((x - c) / w) ** 2) for c, w in vowel)) * h ** -0.55 if x < 7000 else 0.0)
    wave = table(weights)
    out = sum(play_table(wave, f, dur, c, 14, r) for c, r in ((-9, 4.6), (4, 5.1), (11, 5.6)))
    breath = shaped_noise(len(out), band(1500, 5000)) * 0.05
    return (out / 2.0 + breath) * envelope(len(out), attack, release)


def struck(f, dur, partials, attack=0.002):
    """partials: (ratio, level, decay seconds)"""
    t = seconds(dur)
    out = np.zeros(len(t))
    for ratio, level, decay in partials:
        if f * ratio < 14000:
            out += level * np.sin(2 * np.pi * f * ratio * t + rng.uniform(0, 0.4)) * np.exp(-t / decay)
    return fade(out * np.minimum(1, t / attack), 3)


def bell(f, dur=5.0):
    return struck(f, dur, [(1, 0.7, 2.2), (2.0, 0.35, 1.5), (2.76, 0.28, 1.0), (5.4, 0.13, 0.5), (8.93, 0.05, 0.2)])


def glass(f, dur=4.0):
    return struck(f, dur, [(1, 0.8, 1.6), (2.01, 0.25, 0.9), (3.02, 0.12, 0.6), (4.1, 0.1, 0.35)], 0.006)


def kalimba(f, dur=2.2):
    return struck(f, dur, [(1, 0.9, 0.7), (2, 0.16, 0.4), (5.4, 0.16, 0.08), (6.3, 0.08, 0.05)])


def marimba(f, dur=1.6):
    return struck(f, dur, [(1, 1.0, 0.42), (3.93, 0.25, 0.12), (9.2, 0.1, 0.04)])


def harp(f, dur=3.2):
    return struck(f, dur, [(h, h ** -1.25, 1.7 / h ** 0.7) for h in range(1, 13)])


def piano(f, dur=5.0):
    stretch = lambda h: h * np.sqrt(1 + 0.0004 * h * h)
    a = struck(f, dur, [(stretch(h), h ** -1.45, 2.8 / h ** 0.65) for h in range(1, 14)], 0.004)
    b = struck(f * 1.0009, dur, [(stretch(h), h ** -1.6, 2.2 / h ** 0.65) for h in range(1, 10)], 0.004)
    return (a + b) * 0.55


def keys(f, dur=2.6):
    t = seconds(dur)
    index = 1.5 * np.exp(-t / 0.35) + 0.25
    body = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tine = 0.14 * np.sin(2 * np.pi * f * 7.01 * t) * np.exp(-t / 0.12)
    return fade((body + tine) * np.exp(-t / 1.1) * np.minimum(1, t / 0.004) * (1 + 0.12 * np.sin(2 * np.pi * 4.6 * t)), 8)


def flute(f, dur, attack=0.12, release=0.3):
    n = len(seconds(dur))
    out = play_table(table([1, 0.32, 0.12, 0.05]), f, dur, 0, 11, 4.9)
    air = shaped_noise(n, band(f * 1.5, f * 4)) * 0.045
    return (out + air) * envelope(n, attack, release)


def horn(f, dur, attack=0.35, release=0.7):
    n = len(seconds(dur))
    soft, bright = table(harmonics(f, 5, 1.8)), table(harmonics(f, 12, 1.0))
    e = envelope(n, attack, release)
    start = rng.uniform()
    return (play_table(soft, f, dur, 0, 7, 4.4, start) * e + play_table(bright, f, dur, 3, 7, 4.4, start) * e ** 3 * 0.35) * 0.8


def bass(f, dur, attack=0.03, release=0.25):
    out = play_table(table([1, 0.45, 0.16, 0.06]), f, dur)
    return out * envelope(len(out), attack, release)


def drum(start, end, dur, click=0.0):
    t = seconds(dur)
    out = np.sin(2 * np.pi * np.cumsum(end + (start - end) * np.exp(-t / 0.045)) / SR) * np.exp(-t / (dur * 0.24))
    if click:
        out += click * shaped_noise(len(t), band(900, 5000)) * np.exp(-t / 0.008)
    return fade(out, 3)


def shaker(dur=0.12, low=4500, high=11000, decay=0.03):
    t = seconds(dur)
    return fade(shaped_noise(len(t), band(low, high)) * np.exp(-t / decay) * np.minimum(1, t / 0.006) * 0.5, 2)


def swell(dur, low, high):
    n = len(seconds(dur))
    return shaped_noise(n, band(low, high)) * np.sin(np.linspace(0, np.pi, n)) ** 2


def reverb_ir(length, decay, damping=0.55, predelay=0.018):
    """Stereo noise tail in three bands; the high bands die sooner, as in water or a large hall."""
    n = int(length * SR)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for side in range(2):
        for low, high, scale in ((60, 500, 1.0), (500, 2500, 0.8), (2500, 9000, 0.8 - damping)):
            out[side] += shaped_noise(n, band(low, high)) * np.exp(-t / (decay * max(scale, 0.12))) * max(scale, 0.12)
    out *= np.minimum(1, t / 0.03)
    out = np.concatenate([np.zeros((2, int(predelay * SR))), out], axis=1)
    return out / np.sqrt(np.sum(out ** 2, axis=1, keepdims=True))


class Loop:
    def __init__(self, bpm, beats, reverb=(5.0, 1.5, 0.45)):
        self.beat = 60 / bpm
        self.beats = beats
        self.n = int(round(beats * self.beat * SR))
        self.dry, self.wet = np.zeros((2, self.n)), np.zeros((2, self.n))
        self.reverb = reverb

    def add(self, sound, beat, gain=1.0, pan=0.0, send=0.35, echo=None):
        """echo = (beats, repeats, feedback)"""
        if echo:
            for i in range(1, echo[1] + 1):
                self.add(sound, beat + echo[0] * i, gain * echo[2] ** i, -pan if i % 2 else pan, min(1, send * 1.3))
        angle = (pan + 1) * np.pi / 4
        position, offset = int(round((beat % self.beats) * self.beat * SR)) % self.n, 0
        while offset < len(sound):
            count = min(len(sound) - offset, self.n - position)
            piece = sound[offset:offset + count] * gain
            for bus, level in ((self.dry, 1 - send * 0.4), (self.wet, send)):
                bus[0, position:position + count] += piece * np.cos(angle) * level
                bus[1, position:position + count] += piece * np.sin(angle) * level
            offset, position = offset + count, 0

    def wide(self, make, beat, gain=1.0, width=0.75, send=0.45):
        self.add(make(), beat, gain * 0.75, -width, send)
        self.add(make(), beat, gain * 0.75, width, send)

    def render(self, target=-19.0):
        ir = reverb_ir(*self.reverb)
        wrapped = np.zeros((2, self.n))
        for start in range(0, ir.shape[1], self.n):
            piece = ir[:, start:start + self.n]
            wrapped[:, :piece.shape[1]] += piece
        wet = np.fft.irfft(np.fft.rfft(self.wet) * np.fft.rfft(wrapped), self.n)
        return master(self.dry + wet, target)


def master(mix, target, low=32):
    f = np.fft.rfftfreq(mix.shape[-1], 1 / SR)
    mix = np.fft.irfft(np.fft.rfft(mix) * (1 / (1 + (low / np.maximum(f, 0.1)) ** 4)), mix.shape[-1])
    mix *= 10 ** (target / 20) / np.sqrt(np.mean(mix ** 2))
    return np.tanh(mix * 1.15) / 1.15 * 0.97 if np.max(np.abs(mix)) > 0.8 else mix
