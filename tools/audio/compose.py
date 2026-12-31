#!/usr/bin/env python3
"""Renders the score and effects into audio/. Needs numpy and ffmpeg.
   python3 tools/audio/compose.py            everything
   python3 tools/audio/compose.py coral sell only these"""
import subprocess, sys, zlib
from multiprocessing import Pool
from pathlib import Path
import numpy as np
import synth, music, effects

OUT = Path(__file__).resolve().parents[2] / "audio"


def write(name, data, quality):
    data = np.atleast_2d(data)
    path = OUT / f"{name}.ogg"
    raw = data.T.astype("<f4").tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(synth.SR), "-ac", str(data.shape[0]), "-i", "-", "-map_metadata", "-1",
                    "-fflags", "+bitexact", "-c:a", "libvorbis", "-q:a", str(quality), str(path)], input=raw, check=True)
    return f"{path.name:24} {data.shape[1] / synth.SR:6.1f} s  {path.stat().st_size // 1024:5d} KB"


def job(name):
    synth.rng = music.rng = effects.rng = np.random.default_rng(zlib.crc32(name.encode()))  # same result every run
    if name in music.TRACKS:
        return write("music_" + name, music.TRACKS[name](), 4)
    if name in effects.BEDS:
        return write(name, effects.BEDS[name](), 3)
    sound = effects.EFFECTS[name]()
    sound = sound * 0.85 / np.max(np.abs(sound))
    if name not in effects.LOOPS:
        # Trim the silent end of the tail.
        loud = np.nonzero(np.abs(sound) > 0.0015)[0]
        sound = synth.fade(sound[: loud[-1] + 1], 6)
    return write(name, sound, 4)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    names = sys.argv[1:] or [*music.TRACKS, *effects.BEDS, *effects.EFFECTS]
    with Pool(4) as pool:
        for line in pool.imap_unordered(job, names):
            print(line, flush=True)
