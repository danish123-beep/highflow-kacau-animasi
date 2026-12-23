#!/usr/bin/env python3
"""Synthesised SFX (numpy only): a fallback when Openverse is throttled, and for sounds that are easier to make than find.

  python3 tools/synth.py <kind> <out.wav> [--dur S] [--seed N]
kinds: whoosh, whip, pop, click, ding, sparkle, clink, grains (salt/sand pouring), impact, babble (room of people talking),
       ooh (crowd "ooh/gasp"), laugh_crowd, wind, rain, heartbeat, tick
All are deterministic (seeded), 48 kHz stereo, peak -3 dBFS. mix.py sets their level relative to the voice.
"""
import argparse, subprocess
import numpy as np
SR = 48000

def band(x, lo, hi):
    """zero-phase FFT band-pass"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def env(n, a, d, curve=3.0):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / max(d, 1e-4)); return e
def norm(x, db=-3): return x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20)
def tone(f, n, ph=0): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, (n,))) / SR + ph)

def gen(kind, dur, r):
    n = int(dur * SR); t = np.arange(n) / SR; nz = r.standard_normal(n)
    if kind in ('whoosh', 'whip'):
        sp = 0.18 if kind == 'whip' else 0.5; c = np.exp(-((t - dur * 0.45) / (dur * sp)) ** 2)
        out = np.zeros(n)
        for lo, hi, k in ((200, 900, 0.6), (900, 3000, 1), (3000, 8000, 0.5)): out += band(nz, lo, hi) * k * c ** (1 + lo / 3000)
        return out
    if kind == 'pop': return tone(np.linspace(900, 300, n), n) * env(n, 0.002, 0.05, 6)
    if kind == 'click': return band(nz, 2000, 9000) * env(n, 0.0005, 0.01, 8)
    if kind == 'ding': return sum(tone(f, n) * a * env(n, 0.002, dur, 4 + i) for i, (f, a) in enumerate(((1320, 1), (2640, .4), (3960, .2))))
    if kind == 'clink':
        return sum(tone(f * (1 + 0.003 * r.standard_normal()), n) * a * env(n, 0.001, 0.4, 7 + i * 2) for i, (f, a) in enumerate(((2793, 1), (4180, .6), (6250, .35), (8100, .2))))
    if kind == 'sparkle':
        out = np.zeros(n)
        for _ in range(int(dur * 14)):
            s = int(r.uniform(0, dur * 0.8) * SR); f = r.choice([1568, 2093, 2637, 3136, 4186, 5274]); m = n - s
            out[s:] += tone(f, m) * env(m, 0.002, 0.25, 9) * r.uniform(0.3, 1)
        return out * np.linspace(1, 0.4, n)
    if kind == 'grains':
        out = np.zeros(n)
        for _ in range(int(dur * 260)):
            s = int(r.uniform(0, dur - 0.01) * SR); m = 300; out[s:s + m] += band(r.standard_normal(m), 3000, 12000)[:min(m, n - s)] * r.uniform(0.1, 1) * np.exp(-np.arange(min(m, n - s)) / 40)
        return out * np.sin(np.pi * t / dur) ** 0.5
    if kind == 'impact': return (band(nz, 30, 180) * 2 + band(nz, 180, 2000) * 0.4) * env(n, 0.003, 0.5, 5) + tone(np.linspace(80, 40, n), n) * env(n, 0.002, 0.6, 4)
    if kind in ('babble', 'ooh', 'laugh_crowd'):
        out = np.zeros(n); voices = 18 if kind == 'babble' else 14
        for v in range(voices):
            f0 = r.uniform(95, 140) if v % 2 else r.uniform(170, 260)
            if kind == 'babble':  # syllables: random on/off envelope at 4-6 Hz, pitch wandering
                syl = np.repeat(r.random(int(dur * 5) + 2) > 0.45, SR // 5)[:n].astype(float)
                k = np.ones(2400) / 2400; syl = np.convolve(syl, k, 'same'); pitch = f0 * (1 + 0.08 * np.sin(2 * np.pi * r.uniform(0.3, 1) * t + r.uniform(0, 6)))
                amp = syl * r.uniform(0.3, 1)
            elif kind == 'ooh':  # everybody gasps then "ooh" glides down
                st = r.uniform(0, 0.12); a = np.clip((t - st) / 0.12, 0, 1) * np.exp(-np.maximum(0, t - st - 0.25) * 1.6); pitch = f0 * (1.15 - 0.25 * np.clip((t - st) / dur, 0, 1)); amp = a
            else:  # laughter: "ha" pulses
                rate = r.uniform(4, 6); amp = np.maximum(0, np.sin(2 * np.pi * rate * t + r.uniform(0, 6))) ** 3 * np.exp(-t / dur * 1.5); pitch = f0 * 1.2
            saw = 2 * ((np.cumsum(pitch) / SR) % 1) - 1
            vow = band(saw, 250, 3500); form = band(vow, 400, 1100) * 1.4 + band(vow, 1100, 2600) * (0.25 if kind == 'ooh' else 0.7)
            out += form * amp * (0.6 + 0.4 * r.random())
        breath = band(nz, 600, 5000) * (0.25 if kind == 'ooh' else 0.08) * (env(n, 0.03, 0.4, 4) if kind == 'ooh' else 1)
        out += breath
        if kind == 'babble':  # far room: soften + occasional cutlery
            out = band(out, 120, 4000)
            for _ in range(int(dur * 0.8)):
                s = int(r.uniform(0, dur - 0.5) * SR); m = n - s; f = r.uniform(2500, 5000); out[s:] += tone(f, m) * env(m, 0.001, 0.2, 9) * 0.15
        return out
    if kind == 'wind': return band(nz, 80, 1200) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t)) + band(nz, 1200, 4000) * 0.15
    if kind == 'rain':
        out = band(nz, 800, 9000) * 0.3
        for _ in range(int(dur * 120)): s = int(r.uniform(0, dur - 0.01) * SR); out[s:s + 120] += band(r.standard_normal(120), 2000, 10000)[:len(out[s:s + 120])] * r.uniform(0.2, 1)
        return out
    if kind == 'heartbeat':
        out = np.zeros(n)
        for b in np.arange(0, dur, 0.85):
            for o, a in ((0, 1), (0.22, 0.7)): s = int((b + o) * SR); m = min(n - s, int(0.2 * SR)); out[s:s + m] += tone(np.linspace(70, 45, m), m) * env(m, 0.005, 0.12, 6) * a if m > 0 else 0
        return out
    if kind in ('bed_ceria', 'bed_tegang'):
        # light comedic music bed (original, generated): plucked chords + bass + soft shaker, loops cleanly every 4 bars
        bpm = 104 if kind == 'bed_ceria' else 88; beat = 60 / bpm; out = np.zeros(n)
        prog = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]] if kind == 'bed_ceria' else [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]
        def pluck(midi, length, amp):
            f = 440 * 2 ** ((midi - 69) / 12); L = max(2, int(SR / f)); m = int(length * SR); buf = r.uniform(-1, 1, L); y = np.zeros(m)
            for i in range(m): y[i] = buf[i % L]; buf[i % L] = 0.5 * (buf[i % L] + buf[(i + 1) % L]) * 0.996
            return y * amp
        k, t0 = 0, 0.0
        while t0 < dur:
            ch = prog[(k // 4) % 4]; pat = [0, 2, 1, 2] if kind == 'bed_ceria' else [0, 1, 2, 1]
            for j, idx in enumerate(pat):
                ts = t0 + j * beat / 2; i0 = int(ts * SR)
                if i0 >= n: break
                y = pluck(ch[idx] + 12, beat * 1.2, 0.35); e = min(n, i0 + len(y)); out[i0:e] += y[:e - i0]
            if k % 2 == 0:
                i0 = int(t0 * SR); y = tone(440 * 2 ** ((ch[0] - 24 - 69) / 12), int(beat * 2 * SR)) * env(int(beat * 2 * SR), 0.01, beat * 1.6, 3) * 0.5; e = min(n, i0 + len(y)); out[i0:e] += y[:e - i0]
            i0 = int((t0 + beat / 2) * SR); y = band(r.standard_normal(int(0.08 * SR)), 5000, 12000) * env(int(0.08 * SR), 0.002, 0.06, 4) * 0.12; e = min(n, i0 + len(y)); out[i0:e] += y[:max(0, e - i0)]
            t0 += beat * 2; k += 1
        return out
    if kind == 'tick':
        out = np.zeros(n)
        for b in np.arange(0, dur, 0.5): s = int(b * SR); m = min(n - s, 2400); out[s:s + m] += band(r.standard_normal(m), 2500, 8000) * env(m, 0.0005, 0.02, 8)
        return out
    raise SystemExit(f'unknown kind {kind}')

DEF = {'whoosh': 1.0, 'whip': 0.5, 'pop': 0.15, 'click': 0.06, 'ding': 1.5, 'clink': 1.0, 'sparkle': 1.6, 'grains': 1.8, 'impact': 1.5, 'babble': 12,
       'ooh': 1.8, 'laugh_crowd': 2.5, 'wind': 10, 'rain': 10, 'heartbeat': 4, 'tick': 4, 'bed_ceria': 30, 'bed_tegang': 30}
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('kind', choices=DEF); ap.add_argument('out'); ap.add_argument('--dur', type=float); ap.add_argument('--seed', type=int, default=1)
    a = ap.parse_args(); r = np.random.default_rng(a.seed); d = a.dur or DEF[a.kind]
    m = norm(gen(a.kind, d, r)); r2 = np.random.default_rng(a.seed + 99)
    # gentle stereo: tiny decorrelation between channels
    st = np.stack([m, np.roll(m, int(SR * 0.0007))], 1).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', a.out], input=st.tobytes(), check=True)
    print(f'synth {a.kind} {d:.2f}s -> {a.out}')
if __name__ == '__main__': main()
