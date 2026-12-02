"""Music bed and SFX for the Bathom demo, synthesized from scratch (no samples, no models).

Usage: python video/audio/synth.py   -> video/assets/audio/{bed,sfx-*}.wav (48 kHz)
Timing follows docs/video/VIDEO-BRIEF.md sections 9-10 (96 BPM, beat 0.625 s).
"""
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48_000
BEAT = 60 / 96
LEN = 130.0
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
rng = np.random.default_rng(7)  # fixed seed: the same file every run


def t_axis(sec):
    return np.arange(int(sec * SR)) / SR


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def lowpass(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)


def reverb(x, sec=2.6, wet=0.35):
    # Exponentially decaying noise as the room; one IR per channel for width.
    t = t_axis(sec)
    out = []
    for ch in range(2):
        ir = rng.standard_normal(t.size) * np.exp(-t * 6.9 / sec)
        ir = lowpass(ir, 5000)
        ir /= np.abs(ir).sum() ** 0.5 * 12
        out.append((1 - wet) * x + wet * fftconvolve(x, ir)[: x.size])
    return np.stack(out, 1)


def place(buf, sig, at):
    i = int(at * SR)
    n = min(sig.shape[0], buf.shape[0] - i)
    buf[i:i + n] += sig[:n]


def ping(f=1568, dur=1.6, level=0.5):
    """A sonar ping: a sine with a fast attack, a long exponential tail and a slight downward glide."""
    t = t_axis(dur)
    freq = f * (1 - 0.015 * t / dur)
    s = np.sin(2 * np.pi * np.cumsum(freq) / SR) + 0.18 * np.sin(4 * np.pi * np.cumsum(freq) / SR)
    env = np.minimum(t / 0.004, 1) * np.exp(-t * 4.2)
    return level * s * env


def tick(level=0.35):
    t = t_axis(0.09)
    return level * np.sin(2 * np.pi * 880 * t) * np.exp(-t * 70) * np.minimum(t / 0.001, 1)


def thud(level=0.9):
    t = t_axis(1.4)
    f = 62 * (1 + 0.6 * np.exp(-t * 18))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
    knock = lowpass(rng.standard_normal(t.size), 400) * np.exp(-t * 40) * 0.6
    return level * (body + knock) * np.minimum(t / 0.003, 1)


def descend(dur=0.6, level=0.35):
    """Reveal B, f0-18: a low tone falling an octave as the echogram collapses into the mark."""
    t = t_axis(dur)
    f = 196 * 2 ** (-t / dur)
    env = np.minimum(t / 0.05, 1) * np.minimum((dur - t) / 0.08, 1)
    return level * (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * env


def rise(dur=0.8, level=0.12):
    """Strip fill (scene 8): very quiet granular rise, short noise grains climbing in pitch."""
    t = t_axis(dur)
    out = np.zeros(t.size)
    for k in range(60):
        at = k / 60 * dur
        g = t_axis(0.03)
        grain = np.sin(2 * np.pi * (300 + 1500 * at / dur) * g) * np.hanning(g.size)
        i = int(at * SR)
        out[i:i + g.size] += grain[: out.size - i]
    return level * out * np.minimum(t / dur * 1.5, 1)


def bed():
    """Dm - Bb - F - C, four bars each, as soft additive pads, with a low pulse on beats 1 and 3
    and a quiet sonar ping every two bars. Gaps follow the sound map."""
    t = t_axis(LEN)
    chords = [(50, 57, 62, 65), (46, 53, 58, 62), (41, 48, 53, 57), (48, 55, 60, 64)]  # MIDI
    bar = 4 * BEAT
    pad = np.zeros(t.size)
    seg = 4 * bar
    for i in range(int(LEN / seg) + 1):
        start = i * seg
        notes = chords[i % 4]
        tt = t_axis(seg + 1.0)
        env = np.minimum(tt / 1.2, 1) * np.minimum(np.maximum(seg + 1.0 - tt, 0) / 1.2, 1)
        s = np.zeros(tt.size)
        for j, m in enumerate(notes):
            for det in (-0.06, 0.06):
                f = hz(m + det)
                s += (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)) * (0.5 if j == 0 else 0.3)
        s *= env * (1 + 0.15 * np.sin(2 * np.pi * tt / (2 * bar)))
        a = int(start * SR)
        n = min(s.size, t.size - a)
        if n > 0:
            pad[a:a + n] += s[:n]
    pad = lowpass(pad, 1400) * 0.06

    pulse = np.zeros(t.size)
    k = t_axis(0.5)
    kick = np.sin(2 * np.pi * np.cumsum(55 * (1 + np.exp(-k * 30))) / SR) * np.exp(-k * 9)
    for b in np.arange(0, LEN, 2 * BEAT):
        place(pulse, kick * 0.16, b)
    pings = np.zeros(t.size)
    for b in np.arange(0, LEN, 2 * bar):
        place(pings, ping(1175, 2.4, 0.05), b + BEAT)

    mono = pad + pulse + pings
    # Gain automation from the sound map (seconds): in at scene 3, out after "refused",
    # out for the zero hour, falls away at scene 13.
    g = np.zeros(t.size)
    keys = [(0, 0), (6.5, 0), (7.7, 1), (42.6, 1), (42.85, 0), (45.3, 0), (46.25, 1),
            (81.6, 1), (82.0, 0), (94.0, 0), (94.6, 1), (117.0, 1), (121.0, 0), (LEN, 0)]
    g = np.interp(t, [k[0] for k in keys], [k[1] for k in keys])
    return reverb(mono * g, 3.0, 0.3)


def stereo(x):
    return reverb(x, 1.8, 0.25)


def write(name, x):
    x = np.asarray(x, float)
    peak = np.abs(x).max()
    if peak > 0.98:
        x = x * 0.98 / peak
    wavfile.write(OUT / f'{name}.wav', SR, (x * 32767).astype(np.int16))


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    write('bed', bed())
    write('sfx-ping', stereo(ping()))
    write('sfx-tick', stereo(tick()))
    write('sfx-thud', stereo(thud()))
    write('sfx-descend', stereo(descend()))
    write('sfx-rise', stereo(rise()))
    print('wrote', sorted(p.name for p in OUT.glob('*.wav')))
