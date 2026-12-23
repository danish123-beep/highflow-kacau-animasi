// Motion helpers: everything is a pure function of the frame number f (30 fps), so any frame renders the same
// on any machine, in any order, in parallel.
import { pose as mkPose, blend, POSES } from './toon.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const ramp = (f, a, b) => clamp((f - a) / (b - a));
export const E = {
  smooth: (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },
  easeOut: (t) => 1 - Math.pow(1 - clamp(t), 3),
  easeIn: (t) => Math.pow(clamp(t), 3),
  inOut: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  back: (t, s = 1.4) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; },
  linear: (t) => clamp(t),
};
export const M = E; // old name
/** Centripetal-ish Catmull-Rom through 3D points; u in [0,1] */
export const spline = (pts, u) => {
  const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
};
/** generic keyed value: keys [{f, v, ease}] -> number or array, eased between keys, held outside */
export const keys = (K, f) => {
  if (f <= K[0].f) return K[0].v; if (f >= K[K.length - 1].f) return K[K.length - 1].v;
  const i = K.findIndex((k, j) => f >= k.f && f < K[j + 1].f), a = K[i], b = K[i + 1], t = E[b.ease || 'smooth']((f - a.f) / (b.f - a.f));
  return Array.isArray(a.v) ? lerp3(a.v, b.v, t) : lerp(a.v, b.v, t);
};
/** Camera from keys {f, pos, look, fov, roll?, ease?, path?}. Holds keep a slow creep (push-in) that restarts at every key,
 *  so it never accumulates. Handheld drift and impact kicks are optional. */
export const camFromKeys = (K, f, { creep = 0.035, drift = 0.6, kicks = [], seed = 1 } = {}) => {
  let c, holdFrom = null;
  const same = (a, b) => a.pos.every((v, k) => v === b.pos[k]) && a.look.every((v, k) => v === b.look[k]);
  if (f <= K[0].f) { c = { ...K[0] }; holdFrom = K[0].f; }
  else if (f >= K[K.length - 1].f) { c = { ...K[K.length - 1] }; holdFrom = K[K.length - 1].f; }
  else {
    const i = K.findIndex((k, j) => f >= k.f && f < K[j + 1].f), a = K[i], b = K[i + 1];
    const t = E[b.ease || 'smooth']((f - a.f) / (b.f - a.f));
    const pos = b.path ? spline([a.pos, ...b.path, b.pos], t) : lerp3(a.pos, b.pos, t);
    c = { pos, look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
    if (same(a, b)) holdFrom = a.f;
    else if (i > 0 && same(K[i - 1], a)) c.fov *= 1 - creep * E.smooth((a.f - K[i - 1].f) / 120) * (1 - t); // hand the creep back smoothly
  }
  // creep only while the camera holds still: 3.5 % fov over ~4 s from the start of that hold (never accumulates)
  if (holdFrom !== null) c.fov *= 1 - creep * E.smooth((f - holdFrom) / 120);
  // handheld drift (deterministic, tiny)
  if (drift) { const s = seed * 13.7; c.look = [c.look[0] + drift * 0.02 * Math.sin(f * 0.031 + s), c.look[1] + drift * 0.015 * Math.sin(f * 0.043 + s * 2), c.look[2]]; c.roll = (c.roll || 0) + drift * 0.25 * Math.sin(f * 0.021 + s); }
  for (const k of kicks) { const d = f - k.f; if (d >= 0 && d < 10) { const a = (k.a || 1) * Math.exp(-d * 0.45) * Math.sin(d * 2.4); c.look = [c.look[0] + a * 0.04, c.look[1] + a * 0.05, c.look[2]]; c.roll = (c.roll || 0) + a * 2.2; } }
  return c;
};
/** blink: 3-frame lid every 2.5-4.5 s, offset by seed */
export const blinkAt = (f, seed = 1) => { const per = 75 + (seed * 37) % 60, ph = (f + seed * 23) % per; return ph < 1 ? 0.5 : ph < 3 ? 1 : ph < 4 ? 0.5 : 0; };
/** walk/run: distance travelled + leg/arm pose layer. speed m/s, stride m */
export const walk = (f, f0, { speed = 1.2, stride = 0.75, run = false } = {}) => {
  const t = Math.max(0, f - f0) / 30, ph = (t * speed / (2 * stride)) * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph), amp = run ? 1.6 : 1;
  return { dist: t * speed, phase: ph,
    legL: { hip: 2, knee: Math.max(0, s) * 38 * amp, lift: Math.max(0, s) * 26 * amp, fwd: s * 0.6 }, legR: { hip: 2, knee: Math.max(0, -s) * 38 * amp, lift: Math.max(0, -s) * 26 * amp, fwd: -s * 0.6 },
    armL: { sh: 10 + 14 * amp * -s, el: -10 - 20 * Math.max(0, -s) * amp }, armR: { sh: 10 + 14 * amp * s, el: -10 - 20 * Math.max(0, s) * amp }, bob: 0.012 * Math.abs(c) * amp, lean: run ? 8 : 2 };
};
/** mouth openness from word timings: words [{w,s,e}] (seconds). Flaps on syllables, closes between words. */
export const talkAt = (f, words, from = 0, to = 1e9) => {
  const t = f / 30; if (t < from || t > to) return 0;
  for (const w of words) if (t >= w.s - 0.02 && t <= w.e) { const ph = (t - w.s) / Math.max(0.08, (w.e - w.s)); const syl = Math.max(1, Math.round((w.e - w.s) / 0.17));
    return clamp(0.35 + 0.65 * Math.abs(Math.sin(ph * syl * Math.PI)), 0, 1); }
  return 0;
};
/** Action timeline for one character: list of {f, p: poseName | poseObject, ...overrides, d: transition frames}.
 *  Transitions ease with smootherstep; arms trail the body by 2 frames and settle with a small overshoot (follow-through). */
export const act = (f, list) => {
  const at = (ff) => {
    let i = 0; while (i + 1 < list.length && ff >= list[i + 1].f) i++;
    const cur = list[i], prev = list[i - 1], P = (k) => mkPose(k.p || 'rest', k);
    if (!prev) return P(cur);
    const d = cur.d ?? 9, t = clamp((ff - cur.f) / d);
    return t >= 1 ? P(cur) : blend(P(prev), P(cur), cur.ease === 'back' ? clamp(E.back(t, 1.2), 0, 1.15) : E.smooth(t));
  };
  const body = at(f), arms = at(f - 2), late = at(f - 4);
  // follow-through: forearms lag the upper arms a little more
  for (const k of ['armL', 'armR']) body[k] = { sh: arms[k].sh, el: lerp(arms[k].el, late[k].el, 0.35), fwd: arms[k].fwd };
  return body;
};
/** Life layer, applied on top of any pose every frame: breathing, weight shift, head drift, micro arm sway, blinks,
 *  eye darts, and talking gestures (beats). seed makes every character move differently. */
export const alive = (f, seed, P, { talk = 0, energy = 1, walking = false } = {}) => {
  const s = seed * 1.37, o = { ...P, armL: { ...P.armL }, armR: { ...P.armR }, legL: { ...P.legL }, legR: { ...P.legR } };
  o.breathe = f * 0.11 + s;
  o.lean = (P.lean || 0) + energy * 1.4 * Math.sin(f * 0.035 + s) + talk * 1.6 * Math.sin(f * 0.21 + s);
  o.headTilt = (P.headTilt || 0) + energy * 2.2 * Math.sin(f * 0.027 + s * 2) + talk * 3 * Math.sin(f * 0.17 + s);
  o.bob = (P.bob || 0) + 0.004 * Math.sin(f * 0.11 + s);
  const sw = energy * (walking ? 0.3 : 1);
  o.armL.sh += sw * 2.5 * Math.sin(f * 0.05 + s); o.armL.el += sw * 4 * Math.sin(f * 0.043 + s * 3);
  o.armR.sh += sw * 2.5 * Math.sin(f * 0.047 + s * 2); o.armR.el += sw * 4 * Math.sin(f * 0.039 + s * 5);
  if (talk > 0) { const beat = Math.max(0, Math.sin(f * 0.19 + s)); o.armR.sh += talk * 9 * beat; o.armR.el += talk * 14 * beat; }
  if (!walking) { const shift = Math.sin(f * 0.018 + s); o.legL.hip = (P.legL.hip || 0) + 1.5 * shift; o.legR.hip = (P.legR.hip || 0) - 1.5 * shift; }
  if (P.wave) { const w = Math.sin(f * 0.45 + s); o.armR.sh += P.wave * 10 * w; o.armR.el += P.wave * 18 * w; }
  if (P.clapF) { const c = Math.abs(Math.sin(f * 0.55)); o.armL.el -= 18 * c; o.armR.el -= 18 * c; }
  o.blink = Math.max(P.blink || 0, blinkAt(f, seed));
  const dart = Math.floor((f + seed * 31) / 70); o.look = (P.look || 0) + 0.25 * Math.sin(dart * 2.3 + s);
  o.talk = Math.max(P.talk || 0, talk);
  return o;
};
/** camera shake for impacts: returns [dx, dy, droll] */
export const shake = (f, f0, a = 1, len = 12) => { const d = f - f0; if (d < 0 || d >= len) return [0, 0, 0]; const k = a * Math.exp(-d * 0.35); return [k * 0.05 * Math.sin(d * 2.7), k * 0.05 * Math.cos(d * 3.3), k * 2 * Math.sin(d * 2.1)]; };
export { POSES };
