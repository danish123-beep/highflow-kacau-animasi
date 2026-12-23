#!/usr/bin/env python3
"""Audio mix: voice + ambience beds + SFX hits (+ optional music), levels locked to the voice.

  python3 tools/mix.py work/cues.json [--out work/mix_raw.wav]

cues.json:
{ "voice": "voice.mp3",
  "tail": 0.6,                                   # seconds kept after the voice ends
  "beds":  [ {"file": "sfx/ambience.mp3", "db": -20, "from": 0, "to": null, "fade": 1.0, "loop": true} ],
  "music": [ {"file": "music.mp3", "db": -18, "from": 0, "to": null, "fade": 1.5, "loop": true} ],
  "sfx":   [ {"file": "sfx/whoosh.mp3", "t": 7.9, "db": -6, "pan": 0.0, "trim": [0, 1.2]} ] }

"db" is relative to the voice: every clip is measured (gated RMS, silence ignored) and scaled so that 0 dB = as loud as
the voice. House rule: SFX/music around -6 dB, ambience beds -16..-22 dB. The voice itself is never touched (no ducking,
no saturation, no compression): finish.sh only applies one linear gain + a true-peak limiter to the whole mix.
Output: 48 kHz stereo float WAV. Prints a level report.
"""
import argparse, json, os, subprocess, sys
import numpy as np
SR = 48000

def load(path):
    if not os.path.exists(path): sys.exit(f'mix: missing file {path}')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def grms(x):
    """gated RMS: mean power of 50 ms blocks louder than -50 dBFS and within 20 dB of the loudest block"""
    m = x.mean(1); n = len(m) // 2400
    if n == 0: return float(np.sqrt(np.mean(m ** 2)) + 1e-9)
    p = (m[:n * 2400].reshape(n, 2400) ** 2).mean(1); top = p.max()
    keep = p[(p > 1e-5) & (p > top * 0.01)]
    return float(np.sqrt(keep.mean())) if len(keep) else float(np.sqrt(p.mean()) + 1e-9)

def fade(x, fi, fo):
    n = len(x); a = np.ones(n, np.float32)
    k = min(int(fi * SR), n // 2); a[:k] = np.linspace(0, 1, k) if k else a[:k]
    k = min(int(fo * SR), n // 2); a[n - k:] = np.linspace(1, 0, k) if k else a[n - k:]
    return x * a[:, None]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cues'); ap.add_argument('--out', default='work/mix_raw.wav'); a = ap.parse_args()
    C = json.load(open(a.cues)); base = os.path.dirname(os.path.abspath(a.cues)); here = lambda p: p if os.path.isabs(p) else os.path.join(os.getcwd(), p)
    v = load(here(C['voice'])); vr = grms(v); dur = len(v) / SR + C.get('tail', 0.6); N = int(dur * SR)
    out = np.zeros((N, 2), np.float32); out[:len(v)] += v
    print(f'voice {len(v) / SR:.2f}s  gated rms {20 * np.log10(vr):.1f} dBFS  -> mix {dur:.2f}s')
    for kind in ('beds', 'music'):
        for b in C.get(kind, []):
            x = load(here(b['file'])); g = vr * 10 ** (b.get('db', -18) / 20) / grms(x)
            t0 = int(b.get('from', 0) * SR); t1 = int((b['to'] if b.get('to') is not None else dur) * SR); L = max(0, min(N, t1) - t0)
            if b.get('loop', True) and len(x) < L: x = np.concatenate([x] * (L // len(x) + 1))
            x = fade(x[:L] * g, b.get('fade', 1.0), b.get('fade', 1.0)); out[t0:t0 + len(x)] += x
            print(f'{kind[:-1] if kind == "beds" else "music"} {b["file"]}  {b.get("db", -18):+.0f} dB vs voice  {b.get("from", 0):.2f}-{t1 / SR:.2f}s')
    for s in C.get('sfx', []):
        x = load(here(s['file']))
        if s.get('trim'): x = x[int(s['trim'][0] * SR):int(s['trim'][1] * SR)]
        x = fade(x, 0.005, min(0.25, len(x) / SR / 4))
        g = vr * 10 ** (s.get('db', -6) / 20) / grms(x)
        pk = np.abs(x).max() * g
        if pk > 0.95: g *= 0.95 / pk  # a single hit never clips on its own
        pan = s.get('pan', 0.0); x = x * g * np.array([min(1, 1 - pan), min(1, 1 + pan)], np.float32)
        t0 = int(s['t'] * SR)
        if t0 >= N: print(f'  WARNING sfx {s["file"]} at {s["t"]}s is after the end, skipped'); continue
        x = x[:N - t0]; out[t0:t0 + len(x)] += x
        print(f'sfx  {s["file"]}  t={s["t"]:.2f}s  {s.get("db", -6):+.0f} dB vs voice')
    pk = np.abs(out).max(); print(f'mix peak {20 * np.log10(pk + 1e-9):.1f} dBFS (finish.sh normalises + limits)')
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', a.out], input=out.tobytes(), check=True)
    print('->', a.out)

if __name__ == '__main__': main()
