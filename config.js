// Output format. Chosen per render from the page URL: index.html?fmt=16x9&res=1080
//   fmt: 9x16 (default) | 16x9 | 1x1 | 4x5      res: length of the SHORT side in px (default 1440 = "HD")
// Everything that is measured in pixels (ink width, lens blur, grain) is multiplied by PX so a look tuned at
// 1080 looks identical at 1440 or 2160.
const q = new URLSearchParams(location.search);
export const FORMATS = { '9x16': [9, 16], '16x9': [16, 9], '1x1': [1, 1], '4x5': [4, 5] };
export const FMT = FORMATS[q.get('fmt')] ? q.get('fmt') : '9x16';
export const RES = Math.max(360, +(q.get('res') || 1440));
const [ra, rb] = FORMATS[FMT];
const even = (x) => Math.round(x / 2) * 2;
export const W = ra <= rb ? RES : even(RES * ra / rb);
export const H = ra <= rb ? even(RES * rb / ra) : RES;
export const PX = Math.min(W, H) / 1080;
export const ASPECT = W / H;
export const FPS = 30;
/** caption / UI safe box in 0..1 screen units (TikTok, Reels, Shorts buttons on the right and the caption bar at the bottom) */
export const SAFE = {
  '9x16': { left: 0.06, right: 0.16, top: 0.12, bottom: 0.22 },
  '4x5': { left: 0.06, right: 0.12, top: 0.08, bottom: 0.14 },
  '1x1': { left: 0.06, right: 0.10, top: 0.08, bottom: 0.12 },
  '16x9': { left: 0.06, right: 0.06, top: 0.08, bottom: 0.12 },
}[FMT];
