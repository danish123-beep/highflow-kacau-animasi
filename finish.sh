#!/usr/bin/env bash
# Final encode: frames + mix -> mp4 at -14 LUFS, captions burned in.
#   bash tools/finish.sh <frames_dir> <mix_raw.wav> <out.mp4> [captions.ass]
# Video: H.264 CRF 20, maxrate 7M at 1440x2560 (scaled by pixel count), 30 fps, yuv420p, faststart.
# Audio: measure integrated loudness once, apply ONE linear gain to hit -14 LUFS, then a true-peak limiter at -1 dBTP
#        (no loudnorm dynamic mode, no compression: the voice keeps its natural dynamics). AAC 192k 48 kHz stereo.
set -euo pipefail
FR=${1:?frames dir}; MIX=${2:?mix wav}; OUT=${3:?out mp4}; ASS=${4:-}
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; FONTS="${FONTS:-$HERE/../engine/fonts}"
TARGET=${LUFS:--14}; FPS=30   # LIMIT=0.6 lowers the limiter ceiling if the AAC encode reports true peaks above -1 dBTP (bright synthetic SFX)
N=$(ls "$FR" | grep -cE '^f[0-9]{5}\.(jpg|png)$' || true); [ "$N" -gt 0 ] || { echo "finish: no frames in $FR"; exit 1; }
EXT=$(ls "$FR" | grep -m1 -oE '\.(jpg|png)$')
# every frame must exist: a gap would freeze/jump the picture
python3 - "$FR" "$N" "$EXT" <<'PY'
import os, sys
fr, n, ext = sys.argv[1], int(sys.argv[2]), sys.argv[3]
miss = [i for i in range(n) if not os.path.exists(f'{fr}/f{i:05d}{ext}')]
if miss: sys.exit(f'finish: missing frames {miss[:10]} ... re-run render.mjs (it resumes)')
PY
read W H < <(python3 -c "from PIL import Image; im=Image.open('$FR/f00000$EXT'); w,h=im.size; u=int('${UPSCALE:-0}'); k=u/min(w,h) if u else 1; print(2*round(w*k/2), 2*round(h*k/2))")
DUR=$(python3 -c "print(f'{$N/$FPS:.4f}')")
RATE=$(python3 -c "print(max(2, round(7*$W*$H/(1440*2560), 1)))")
echo "finish: $N frames ${W}x${H} = ${DUR}s, maxrate ${RATE}M"
I=$(ffmpeg -hide_banner -nostats -i "$MIX" -af loudnorm=print_format=json -f null - 2>&1 | python3 -c "import sys,json,re; t=sys.stdin.read(); print(json.loads(t[t.rindex('{'):])['input_i'])")
G=$(python3 -c "print(f'{$TARGET-($I):.2f}')")
echo "finish: mix ${I} LUFS -> gain ${G} dB -> ${TARGET} LUFS, limiter -1 dBTP"
SC="scale=${W}:${H}:flags=lanczos,"   # UPSCALE=1080: render fast at 720, upscale here (captions burn in at full res)
VF="${SC}format=yuv420p"
if [ -n "$ASS" ]; then cp "$ASS" /tmp/_cap.ass; VF="${SC}subtitles=/tmp/_cap.ass:fontsdir=$FONTS,format=yuv420p"; fi
ffmpeg -hide_banner -v error -y -framerate $FPS -i "$FR/f%05d$EXT" -i "$MIX" \
  -filter_complex "[0:v]$VF[v];[1:a]volume=${G}dB,aresample=192000,alimiter=limit=${LIMIT:-0.83}:attack=5:release=60:level=false,aresample=48000,apad,atrim=0:$DUR[a]" \
  -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 20 -maxrate ${RATE}M -bufsize $(python3 -c "print(round($RATE*2,1))")M -profile:v high -r $FPS \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -t $DUR "$OUT"
# report
ffmpeg -hide_banner -nostats -i "$OUT" -af loudnorm=print_format=json -f null - 2>&1 | python3 -c "
import sys,json; t=sys.stdin.read(); d=json.loads(t[t.rindex('{'):]); print(f\"finish: final {d['input_i']} LUFS, true peak {d['input_tp']} dBTP\")"
ffprobe -v error -show_entries format=duration,size -of default=nw=1 "$OUT" | tr '\n' ' '; echo; echo "-> $OUT"
