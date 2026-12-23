#!/usr/bin/env python3
"""Fetch CC0 sound effects from Openverse (api.openverse.org) into sfx/, with a credits file.

  python3 tools/sfx.py whoosh="fast whoosh":0.2-1.5 gasp="crowd gasp":0.5-4 ambience="restaurant ambience":8-120

name="search words":minSec-maxSec. Existing files are kept (delete one to fetch another). Only CC0 clips are taken.
Openverse throttles anonymous use: on a throttle the script waits 65 s and retries (up to 6 times).
"""
import json, os, re, subprocess, sys, time, urllib.parse
UA = 'sfx-fetch/1.0'
def get(url):
    return subprocess.run(['curl', '-s', '-m', '40', '-A', UA, url], capture_output=True, text=True, check=True).stdout
def main():
    specs = sys.argv[1:]
    if not specs: sys.exit(__doc__)
    os.makedirs('sfx', exist_ok=True); cred = []
    for sp in specs:
        m = re.match(r'(\w+)="?([^":]+)"?:([\d.]+)-([\d.]+)$', sp)
        if not m: sys.exit(f'bad spec {sp}')
        name, q, dmin, dmax = m.group(1), m.group(2), float(m.group(3)) * 1000, float(m.group(4)) * 1000
        if any(os.path.exists(f'sfx/{name}.{e}') for e in ('mp3', 'wav', 'ogg', 'flac')): print('have', name); continue
        d = None
        for _ in range(6):
            try:
                d = json.loads(get('https://api.openverse.org/v1/audio/?' + urllib.parse.urlencode({'q': q, 'license': 'cc0', 'page_size': 30})))
                if 'results' in d: break
                print('throttled, waiting 65 s', str(d)[:100]); time.sleep(65)
            except Exception as e: print('retry', name, e); time.sleep(65)
        if not d or 'results' not in d: print('FAILED', name); continue
        ok = [r for r in d['results'] if r.get('duration') and dmin <= r['duration'] <= dmax and r.get('license') == 'cc0' and r.get('url')]
        if not ok: print('none found for', name, '- try other words'); continue
        r = ok[0]; ext = (r.get('filetype') or 'mp3').lower()
        subprocess.run(['curl', '-s', '-L', '-m', '90', '-A', UA, '-o', f'sfx/{name}.{ext}', r['url']], check=True)
        cred.append(f"{name}: \"{r['title']}\" by {r.get('creator')} (CC0) {r.get('foreign_landing_url')}")
        print('ok', name, '-', r['title'], f"{r['duration'] / 1000:.1f}s"); time.sleep(3)
    if cred: open('sfx/CREDITS.txt', 'a').write('\n'.join(cred) + '\n')
if __name__ == '__main__': main()
