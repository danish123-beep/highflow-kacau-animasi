#!/usr/bin/env python3
"""Glitch check on rendered frames + contact sheet.

  python3 tools/qa.py frames [--cuts 240,512] [--sheet work/sheet.jpg] [--cols 6]

Flags (exit code 1 if any HARD issue):
  HARD  missing frame numbers, unreadable/empty frames, black frames
  HARD  flash/flicker: one frame whose brightness or picture jumps away and comes straight back (A-B-A)
  WARN  big picture jump that is not a planned cut (pass planned hard cuts with --cuts)
  WARN  frozen picture for > 1 s (camera and everything stopped: usually a story bug)
Thresholds are on 96 px thumbnails, so grain/noise never triggers them.
"""
import argparse, os, re, sys
import numpy as np
from PIL import Image

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('frames'); ap.add_argument('--cuts', default=''); ap.add_argument('--sheet', default=None)
    ap.add_argument('--cols', type=int, default=6); ap.add_argument('--fps', type=int, default=30); a = ap.parse_args()
    fs = sorted(f for f in os.listdir(a.frames) if re.match(r'f\d{5}\.(jpg|png)$', f))
    if not fs: sys.exit('qa: no frames')
    nums = [int(f[1:6]) for f in fs]; hard = []; warn = []
    miss = sorted(set(range(nums[-1] + 1)) - set(nums))
    if miss: hard.append(f'missing frames: {miss[:12]}')
    cuts = {int(c) for c in a.cuts.split(',') if c.strip()}
    th, lum = [], []
    for f in fs:
        try: im = Image.open(os.path.join(a.frames, f)).convert('RGB')
        except Exception as e: hard.append(f'{f} unreadable: {e}'); th.append(None); lum.append(0); continue
        w, h = im.size; t = np.asarray(im.resize((96, max(1, round(96 * h / w))), Image.BILINEAR), np.float32) / 255
        th.append(t); lum.append(float(t.mean()))
    for i, l in enumerate(lum):
        if th[i] is not None and l < 0.02: hard.append(f'frame {nums[i]} is black (mean {l:.3f})')
    d = [0.0] + [float(np.abs(th[i] - th[i - 1]).mean()) if th[i] is not None and th[i - 1] is not None else 0 for i in range(1, len(th))]
    med = float(np.median(d[1:])) if len(d) > 2 else 0
    for i in range(1, len(th) - 1):
        if th[i] is None or th[i - 1] is None or th[i + 1] is None: continue
        back = float(np.abs(th[i + 1] - th[i - 1]).mean())
        if d[i] > max(0.05, 6 * med) and back < d[i] * 0.35 and nums[i] not in cuts and nums[i + 1] not in cuts:
            hard.append(f'flash/flicker at frame {nums[i]} (jump {d[i]:.3f}, back to normal next frame)')
        elif d[i] > max(0.09, 10 * med) and nums[i] not in cuts:
            warn.append(f'picture jump at frame {nums[i]} ({d[i]:.3f}); fine only if it is a planned cut')
    run = 0
    for i in range(1, len(d)):
        run = run + 1 if d[i] < 0.0008 else 0
        if run == a.fps: warn.append(f'frozen picture from frame {nums[i] - run} (> 1 s without any change)')
    print(f'qa: {len(fs)} frames, median frame change {med:.4f}, brightness {min(lum):.2f}..{max(lum):.2f}')
    for m in hard: print('HARD', m)
    for m in warn: print('WARN', m)
    if not hard and not warn: print('qa: clean')
    if a.sheet:
        k = max(1, len(fs) // (a.cols * 4)); pick = list(range(0, len(fs), k))[: a.cols * 4]
        ims = [Image.open(os.path.join(a.frames, fs[i])).convert('RGB') for i in pick]
        w, h = ims[0].size; tw = 240; tht = round(tw * h / w); rows = (len(ims) + a.cols - 1) // a.cols
        sh = Image.new('RGB', (tw * a.cols, (tht + 22) * rows), (20, 20, 24))
        from PIL import ImageDraw; dr = ImageDraw.Draw(sh)
        for j, (i, im) in enumerate(zip(pick, ims)):
            x, y = (j % a.cols) * tw, (j // a.cols) * (tht + 22); sh.paste(im.resize((tw, tht)), (x, y)); dr.text((x + 4, y + tht + 4), f'f{nums[i]}  {nums[i] / a.fps:.1f}s', fill=(230, 230, 230))
        sh.save(a.sheet, quality=88); print('sheet ->', a.sheet)
    sys.exit(1 if hard else 0)

if __name__ == '__main__': main()
