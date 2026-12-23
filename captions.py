#!/usr/bin/env python3
"""Dialogue captions (ASS) from work/words.json, in the toy-figure house style.

  python3 tools/captions.py [--words work/words.json] [--fmt 9x16] [--res 1440] [--mode page|word] [--font Oswald]
                            [--colors "LARAS=#c28bff,DIMAS=#ffa94d"] [--watermark "@akunmu"] [--out work/captions.ass]

- Condensed bold capitals (Oswald, bundled, OFL) centred at ~70% height with a thin dark outline and a soft drop shadow.
- --mode page (default): short chunks of max 3 words / ~18 letters, the whole chunk pops in when its first word is spoken
  and stays until the next chunk starts. --mode word: one word at a time.
- Dialogue: words with "spk" (from timing.py, script lines "NAME: ...") get a small name tag above the caption, in the
  speaker's colour, and the caption text is tinted in that colour. Narrator words have no tag and stay white.
  Colours come from --colors, otherwise from a fixed palette in order of first appearance.
- Narrator chunks with ! or ?, or *starred* words, are yellow.
- --watermark puts a small channel handle at the top left for the whole video (your own handle; leave it out if not wanted).
- Everything stays inside the TikTok/Reels/Shorts safe area of the chosen format.
"""
import argparse, json, os, re, subprocess, tempfile

FORMATS = {'9x16': (9, 16), '16x9': (16, 9), '1x1': (1, 1), '4x5': (4, 5)}
SAFE = {'9x16': (.06, .16, .12, .22), '4x5': (.06, .12, .08, .14), '1x1': (.06, .10, .08, .12), '16x9': (.06, .06, .08, .12)}
FONT_FILES = {'Oswald': 'Oswald-Bold.ttf', 'Luckiest Guy': 'LuckiestGuy-Regular.ttf', 'Bangers': 'Bangers-Regular.ttf', 'Fredoka': 'Fredoka-700.ttf'}
PALETTE = ['#ffa94d', '#b98bff', '#6cc6ff', '#ff7a9a', '#7be08a', '#ffd84d', '#ff8a5c']

def ass_col(hexc, alpha=0):
    h = hexc.lstrip('#'); r, g, b = h[0:2], h[2:4], h[4:6]; return f'&H{alpha:02X}{b}{g}{r}'.upper()

def size(fmt, res):
    a, b = FORMATS[fmt]; w, h = (res, res * b / a) if a <= b else (res * a / b, res)
    return int(round(w / 2) * 2), int(round(h / 2) * 2)

def ts(t):
    t = max(0, t); cs = int(round(t * 100)); return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"

def chunks(words, max_words=3, max_chars=18):
    out, cur = [], []
    for w in words:
        txt = w['w'].replace('*', '')
        if cur and (len(cur) >= max_words or sum(len(x['w'].replace('*', '')) + 1 for x in cur) + len(txt) > max_chars
                    or w['s'] - cur[-1]['e'] > 0.45 or w.get('spk') != cur[-1].get('spk')):
            out.append(cur); cur = []
        cur.append(w)
        if re.search(r'[.,!?;:…]$|\.\.\.$', txt): out.append(cur); cur = []
    if cur: out.append(cur)
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--words', default='work/words.json'); ap.add_argument('--fmt', default='9x16', choices=FORMATS)
    ap.add_argument('--res', type=int, default=1440); ap.add_argument('--font', default='Oswald')
    ap.add_argument('--y', type=float, default=0.70); ap.add_argument('--out', default='work/captions.ass'); ap.add_argument('--fonts', default=None)
    ap.add_argument('--mode', default='page', choices=['word', 'page']); ap.add_argument('--colors', default='')
    ap.add_argument('--watermark', default=''); ap.add_argument('--no-tags', action='store_true')
    a = ap.parse_args()
    words = json.load(open(a.words, encoding='utf-8'))
    if not words: raise SystemExit('captions: words.json is empty - run timing.py first')
    W, H = size(a.fmt, a.res); L, R, T, B = SAFE[a.fmt]; safe_w = W * (1 - L - R); cx = W * L + safe_w / 2
    base = min(W, H) * (0.08 if a.fmt == '9x16' else 0.08 if a.fmt in ('4x5', '1x1') else 0.07)
    y = min(max(a.y, T + 0.1), 1 - B - 0.06) * H
    fdir = a.fonts or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', 'fonts')
    ffile = os.path.join(fdir, FONT_FILES.get(a.font, a.font))
    if not os.path.exists(ffile): raise SystemExit(f'captions: font file not found: {ffile}')
    from PIL import ImageFont, Image
    import numpy as np
    # measure how wide libass really draws this font (so long chunks are shrunk to fit, never guessed)
    probe = 'HAMBURGEFONSTIV'
    with tempfile.TemporaryDirectory() as td:
        open(f'{td}/c.ass', 'w').write(f"[Script Info]\nScriptType: v4.00+\nPlayResX: 3000\nPlayResY: 400\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: C,{a.font},100,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: 0,0:00:00.00,0:00:01.00,C,,0,0,0,,{{\\an5\\pos(1500,200)}}{probe}\n")
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=black:s=3000x400:d=0.1', '-vf', f'subtitles={td}/c.ass:fontsdir={fdir}', '-frames:v', '1', f'{td}/c.png'], check=True)
        g = np.asarray(Image.open(f'{td}/c.png').convert('L')) > 128; cols = np.where(g.any(0))[0]
        real = (cols[-1] - cols[0] + 1) if len(cols) else None
    f200 = ImageFont.truetype(ffile, 200); est = f200.getbbox(probe); est = (est[2] - est[0]) / 2
    kcal = min(max(real / est if real else 1.0, 0.5), 1.5)
    width = lambda txt, fs: f200.getlength(txt) / 2 * kcal * fs / 100
    # speaker colours
    cmap = {}
    for kv in filter(None, a.colors.split(',')):
        k, v = kv.split('='); cmap[k.strip().upper()] = v.strip()
    for w in words:
        k = w.get('spk')
        if k and k not in cmap: cmap[k] = PALETTE[len(cmap) % len(PALETTE)]
    ev = []
    pgs = [[w] for w in words] if a.mode == 'word' else chunks(words)
    for k, pg in enumerate(pgs):
        raw = ' '.join(w['w'] for w in pg)
        txt = re.sub(r'[.,;:…]+(?=\s|$)', '', raw.replace('*', '')).upper().strip() or raw.upper()
        fs = base
        while width(txt, fs) > safe_w * 0.92 and fs > base * 0.5: fs *= 0.94
        t0 = pg[0]['s'] - 0.03; end = pg[-1]['e'] + 0.35
        if k + 1 < len(pgs): end = min(end, pgs[k + 1][0]['s'] - 0.03)
        end = max(end, t0 + 0.25)
        spk = pg[0].get('spk')
        hot = any(('!' in w['w'] or '?' in w['w'] or w['w'].startswith('*')) for w in pg)
        col = cmap[spk] if spk else ('#ffd84d' if hot else '#ffffff')
        pop = r'\fscx82\fscy82\t(0,80,\fscx106\fscy106)\t(80,150,\fscx100\fscy100)'
        ev.append((t0, end, 'Cap', f"{{\\an5\\pos({cx:.0f},{y:.0f})\\fs{fs:.0f}\\1c{ass_col(col)}{pop}}}{txt}"))
        if spk and not a.no_tags:
            tag_fs = base * 0.42
            ev.append((t0, end, 'Tag', f"{{\\an2\\pos({cx:.0f},{y - fs * 0.62:.0f})\\fs{tag_fs:.0f}\\3c{ass_col(cmap[spk])}\\4c{ass_col(cmap[spk])}{pop}}}{spk.upper()}"))
    if a.watermark:
        total = max(w['e'] for w in words) + 2
        ev.append((0, total, 'Mark', f"{{\\an7\\pos({W * L:.0f},{H * 0.035:.0f})}}{a.watermark}"))
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{a.font},{int(base)},&H00FFFFFF,&H00FFFFFF,&H00181818,&H90000000,0,0,0,0,100,100,1,0,1,{base * 0.045:.1f},{base * 0.07:.1f},5,0,0,0,1
Style: Tag,{a.font},{int(base * 0.42)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,2,0,3,{base * 0.06:.1f},0,2,0,0,0,1
Style: Mark,{a.font},{int(base * 0.32)},&H40FFFFFF,&H40FFFFFF,&H80000000,&H80000000,0,0,0,0,100,100,1,0,1,{base * 0.02:.1f},{base * 0.02:.1f},7,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    with open(a.out, 'w', encoding='utf-8') as f:
        f.write(hdr)
        for t0, t1, st, txt in ev: f.write(f"Dialogue: {1 if st == 'Tag' else 0},{ts(t0)},{ts(t1)},{st},,0,0,0,,{txt}\n")
    print(f"captions: {len(ev)} events, {W}x{H} {a.fmt}, font {a.font} (scale {kcal:.3f}), speakers {cmap or '-'} -> {a.out}")

if __name__ == '__main__': main()
