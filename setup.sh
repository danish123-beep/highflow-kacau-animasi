#!/usr/bin/env bash
# New video project from the kit. Never writes into the kit itself.
#   bash <kit>/setup.sh <project_dir>
# Creates <project_dir>/{web,work,sfx,frames}: web/ = a copy of the engine (so the project keeps working even if the kit
# changes later) + story.js placeholder. Checks every tool the pipeline needs and stops loudly if one is missing.
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; P=${1:?usage: setup.sh <project_dir>}
fail=0; need() { if ! command -v "$1" >/dev/null 2>&1; then echo "MISSING: $1 ($2)"; fail=1; fi; }
need node "Node.js 18+ (https://nodejs.org)"; need ffmpeg "ffmpeg with libass (captions)"; need ffprobe "comes with ffmpeg"; need python3 "Python 3.9+"
python3 -c "import numpy, PIL" 2>/dev/null || { echo "MISSING: python packages -> pip install numpy pillow"; fail=1; }
if command -v ffmpeg >/dev/null && ! (ffmpeg -hide_banner -filters 2>/dev/null | grep -wc subtitles >/dev/null); then echo "MISSING: ffmpeg built without libass (subtitles filter)"; fail=1; fi
if command -v node >/dev/null; then
  node -e "import('playwright').then(()=>process.exit(0)).catch(()=>{const g=require('child_process').execSync('npm root -g').toString().trim();import(require('url').pathToFileURL(g+'/playwright/index.mjs').href).then(()=>process.exit(0)).catch(()=>process.exit(1))})" \
    || { echo "MISSING: playwright -> npm i -g playwright && npx playwright install chromium"; fail=1; }
fi
[ $fail = 0 ] || { echo "setup: install the missing tools above, then run setup.sh again"; exit 1; }
mkdir -p "$P"/{web,work,sfx,frames}
cp -r "$KIT/engine/." "$P/web/"; rm -f "$P/web/story.js"
[ -f "$P/web/story.js" ] || cat > "$P/web/story.js" <<'JS'
// placeholder: run tools/scaffold.py (after timing.py) to generate the real story.js
export const TOTAL = 30;
export const shotAt = () => ({ id: 'a', a: 0, b: 30 });
export const camAt = () => ({ pos: [0, 1.6, 6], look: [0, 1.2, 0], fov: 40 });
export function buildWorld(C) { C.K.ground({ kind: 'grass' }); C.K.horizon({}); }  // characters: C.F.makeFig (see SKILL.md)
export const actorsAt = () => [];
JS
echo "setup: project ready in $P"
echo "next: put voice.mp3 + script.txt in $P, then (from $P):"
echo "  python3 $KIT/tools/timing.py voice.mp3 script.txt"
echo "  python3 $KIT/tools/scaffold.py --world <street|room|park|restaurant|office|studio>"
echo "  node $KIT/tools/render.mjs frames 0,60,120 --res 540      # test stills"
