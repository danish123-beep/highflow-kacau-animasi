
// ======================================================================================================
// rig.js — appended to toonbase.js (same module scope) to make toon.js. Bean-head characters for ANY story
// (any era, job, clothes) with a continuous 2-bone rig: shoulder/elbow, hip/knee. Every limb angle is a number,
// so poses blend smoothly frame by frame instead of snapping between drawings.
// Design canvas 600x1000, soles at y=975, card = 2.25 m tall.
// ======================================================================================================
const dg = (d) => (d * Math.PI) / 180;
const lerpN = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const tintShadow = (c, tint, k = 0.3) => mix(mul(c, [0.66, 0.68, 0.76]), tint, k);

// ---------- character definition ----------
/** makeChar({ seed, build, skin, hair:{style,color}, top:{kind,color,color2}, bottom:{kind,color}, shoes, hat:{kind,color}, glasses, beard, moustache, apron, tie })
 *  build: adult | slim | stout | kid | old     hair.style: short | long | bun | ponytail | curly | spiky | bald | bob | hijab
 *  top.kind: tee | shirt | jacket | suit | dress | chef | coat | uniform | hoodie | kebaya     bottom.kind: pants | shorts | skirt | sarong
 *  hat.kind: chef | cap | beanie | fedora | peci | helmet | crown | none */
export const makeChar = (o = {}) => ({ id: o.id || 'c' + (o.seed ?? 1), seed: o.seed ?? 1, build: o.build || 'adult', skin: o.skin || SKIN,
  hair: { style: 'short', color: '#3a2618', ...(o.hair || {}) }, top: { kind: 'tee', color: '#3b6fd1', color2: '#f2efe6', ...(o.top || {}) },
  bottom: { kind: 'pants', color: '#2e3a52', ...(o.bottom || {}) }, shoes: o.shoes || '#2a2420', hat: o.hat || null, glasses: o.glasses || null,
  beard: o.beard || null, moustache: o.moustache || null, apron: o.apron || null, tie: o.tie || null, blush: o.blush ?? false });

const BODY = {
  adult: { a: 118, torso: 1.08, legs: 1.3, tw: 1.0, arm: 1.0 }, slim: { a: 112, torso: 1.1, legs: 1.45, tw: 0.86, arm: 1.0 },
  stout: { a: 120, torso: 1.12, legs: 1.28, tw: 1.18, arm: 0.98 }, kid: { a: 116, torso: 0.82, legs: 0.98, tw: 0.86, arm: 0.82 },
  old: { a: 116, torso: 1.06, legs: 1.3, tw: 1.02, arm: 0.95 },
};

// ---------- poses ----------
// arm: sh = shoulder angle (0 = hanging, 90 = straight out, 170 = up), el = forearm angle relative to the upper arm
//      (negative = folds toward the body), fwd 0..1 = reaches toward the camera (shorter + drawn in front of the torso)
// leg: hip = outward angle, knee = bend (deg), lift = foot raised (design px)
const A = (sh, el = 0, fwd = 0) => ({ sh, el, fwd });
export const POSES = {
  rest: { armL: A(8, -6), armR: A(8, -6) },
  relaxed: { armL: A(12, -18), armR: A(10, -12) },
  hips: { armL: A(48, -96), armR: A(48, -96) },
  hipR: { armL: A(8, -6), armR: A(48, -96) },
  wave: { armL: A(10, -8), armR: A(128, 32), handR: 'open' },
  waveBoth: { armL: A(128, 32), armR: A(128, 32), handL: 'open', handR: 'open' },
  point: { armL: A(10, -8), armR: A(84, 6), handR: 'point' },
  pointUp: { armL: A(10, -8), armR: A(150, 10), handR: 'point' },
  shrug: { armL: A(48, 78), armR: A(48, 78), handL: 'open', handR: 'open', lean: 0, headTilt: 6 },
  cheer: { armL: A(150, 14), armR: A(150, 14), handL: 'fist', handR: 'fist' },
  think: { armL: A(28, -112, 0.4), armR: A(18, -165, 0.3), handR: 'fist', headTilt: -6 },
  cross: { armL: A(30, -128, 0.6), armR: A(30, -128, 0.6), front: true },
  hold: { armL: A(14, -70, 0.55), armR: A(14, -70, 0.55), front: true },
  holdR: { armL: A(8, -6), armR: A(16, -80, 0.55), front: true },
  present: { armL: A(40, 40), armR: A(40, 40), handL: 'open', handR: 'open' },
  presentR: { armL: A(8, -6), armR: A(62, 30), handR: 'open' },
  facepalm: { armL: A(8, -6), armR: A(22, -168, 0.5), handR: 'open', headTilt: 8, front: true },
  shock: { armL: A(52, 96), armR: A(52, 96), handL: 'open', handR: 'open', lean: -3 },
  cover: { armL: A(24, -162, 0.5), armR: A(24, -162, 0.5), handL: 'open', handR: 'open', front: true },
  sprinkle: { armL: A(14, -40, 0.3), armR: A(96, 46, 0.2), handR: 'pinch' },
  reach: { armL: A(10, -8), armR: A(70, 4, 0.7), handR: 'open' },
  reachBoth: { armL: A(66, 4, 0.7), armR: A(66, 4, 0.7), handL: 'open', handR: 'open', lean: 4 },
  talkA: { armL: A(14, -40, 0.3), armR: A(30, 38), handR: 'open' },
  talkB: { armL: A(34, 40), armR: A(14, -40, 0.3), handL: 'open' },
  clap: { armL: A(26, -108, 0.6), armR: A(26, -108, 0.6), handL: 'open', handR: 'open', front: true },
  phone: { armL: A(8, -6), armR: A(18, -150, 0.45), handR: 'hold', front: true },
  write: { armL: A(14, -76, 0.6), armR: A(18, -70, 0.6), front: true },
  run: { armL: A(22, -70), armR: A(22, -70), lean: 6 },
  sit: { legL: { hip: 16, knee: 80 }, legR: { hip: 16, knee: 80 }, sit: 1 },
};
const ARM0 = A(8, -6), LEG0 = { hip: 0, knee: 0, lift: 0, fwd: 0 };
export const POSE0 = { expr: 'neutral', talk: 0, blink: 0, look: 0, facing: 0, lean: 0, headTilt: 0, bob: 0, breathe: 0, crouch: 0, sit: 0,
  armL: ARM0, armR: ARM0, legL: LEG0, legR: LEG0, handL: 'fist', handR: 'fist', propL: null, propR: null, front: false, sweat: 0 };
/** full pose from a preset name (or object) + overrides */
export const pose = (name = 'rest', extra = {}) => {
  const base = typeof name === 'string' ? (POSES[name] || (console.warn('unknown pose ' + name), POSES.rest)) : name;
  const p = { ...POSE0, ...base, ...extra };
  for (const k of ['armL', 'armR']) p[k] = { ...ARM0, ...(base[k] || {}), ...(extra[k] || {}) };
  for (const k of ['legL', 'legR']) p[k] = { ...LEG0, ...(base[k] || {}), ...(extra[k] || {}) };
  return p;
};
const NUM = ['talk', 'blink', 'look', 'lean', 'headTilt', 'bob', 'crouch', 'sit', 'sweat', 'breathe'];
/** smooth blend of two poses (angles interpolate; discrete things like expression/hand shape switch at the middle) */
export const blend = (a, b, t) => {
  const o = { ...(t < 0.5 ? a : b) };
  for (const k of NUM) o[k] = lerpN(a[k] ?? 0, b[k] ?? 0, t);
  o.facing = lerpN(a.facing ?? 0, b.facing ?? 0, t);
  for (const k of ['armL', 'armR']) o[k] = { sh: lerpN(a[k].sh, b[k].sh, t), el: lerpN(a[k].el, b[k].el, t), fwd: lerpN(a[k].fwd || 0, b[k].fwd || 0, t) };
  for (const k of ['legL', 'legR']) o[k] = { hip: lerpN(a[k].hip, b[k].hip, t), knee: lerpN(a[k].knee, b[k].knee, t), lift: lerpN(a[k].lift || 0, b[k].lift || 0, t), fwd: lerpN(a[k].fwd || 0, b[k].fwd || 0, t) };
  o.front = t < 0.5 ? a.front : b.front;
  return o;
};

// ---------- drawing ----------
const handShape = (p, kind, x, y, dir, u, skin, ink = true) => {
  const r = 5.6 * u;
  if (ink) p.dot(x, y, r + 2.2 * u, INK);
  p.dot(x, y, r, skin);
  const dx = Math.cos(dir), dy = Math.sin(dir);
  if (kind === 'open') for (let i = -1; i <= 1; i++) { const a = dir + i * 0.42; p.stroke([[x, y], [x + Math.cos(a) * 9 * u, y + Math.sin(a) * 9 * u]], 3.2 * u, INK); p.stroke([[x, y], [x + Math.cos(a) * 8.6 * u, y + Math.sin(a) * 8.6 * u]], 1.6 * u, skin); }
  if (kind === 'point') { p.stroke([[x, y], [x + dx * 13 * u, y + dy * 13 * u]], 4 * u, INK); p.stroke([[x, y], [x + dx * 12.4 * u, y + dy * 12.4 * u]], 2 * u, skin); }
  if (kind === 'pinch') { // thumb + index finger meeting at a tip (reads as "a pinch of something")
    const px = -dy, py = dx, tx = x + dx * 10.5 * u, ty = y + dy * 10.5 * u;
    for (const sd of [1, -1]) { const bx = x + dx * 3 * u + px * sd * 3.4 * u, by = y + dy * 3 * u + py * sd * 3.4 * u, mx = (bx + tx) / 2 + px * sd * 1.6 * u, my = (by + ty) / 2 + py * sd * 1.6 * u;
      p.stroke([[bx, by], [mx, my], [tx + px * sd * 0.7 * u, ty + py * sd * 0.7 * u]], 4.6 * u, INK); p.stroke([[bx, by], [mx, my], [tx + px * sd * 0.7 * u, ty + py * sd * 0.7 * u]], 2.4 * u, skin); }
    p.dot(x, y, r, skin); }
};
const limb = (p, pts, w, col, ink = true) => { const c = curve(pts[0], pts[1], pts[2], 12); if (ink) p.stroke(c, w + 3.2, INK); p.stroke(c, w, col); };

const hairCap = (p, ch, cx, hc, H, light, thick, ow, tint) => {
  const s = ch.hair.style, col = ch.hair.color; if (s === 'bald' || s === 'hijab') return;
  const a = H.a * 1.05, b = H.b * 1.06, fy = hc - H.b * (s === 'bob' || s === 'long' ? 0.34 : 0.4);
  const top = ellPts(cx, hc - H.b * 0.02, a, b, 180, 360, 0, 40), pts = [...top];
  const n = 7; for (let i = 0; i <= n; i++) { const x = cx + a * (1 - 2 * i / n) * 0.97, wob = (i % 2 ? 1 : -1) * (s === 'spiky' ? 14 : 4) * (H.a / 100); pts.push([x, fy + wob + (Math.abs(i - n / 2) / (n / 2)) * H.b * 0.28]); }
  if (s === 'curly') { for (let i = 0; i < 11; i++) { const t = Math.PI + (i / 10) * Math.PI; p.dot(cx + Math.cos(t) * a * 1.02, hc + Math.sin(t) * b * 1.02, H.a * 0.2 + 2.4, INK); } }
  p.shadedFill(pts, col, tintShadow(col, tint, 0.2), light, H.a * 1.1); p.inkRing(pts, ow * 0.9, thick);
  if (s === 'curly') for (let i = 0; i < 11; i++) { const t = Math.PI + (i / 10) * Math.PI; p.dot(cx + Math.cos(t) * a * 1.02, hc + Math.sin(t) * b * 1.02, H.a * 0.2, col); }
  if (s === 'spiky') for (let i = 0; i < 6; i++) { const x0 = cx - a * 0.8 + i * a * 0.32, y0 = hc - b * 0.82 + Math.abs(i - 2.5) * 8; p.poly([[x0 - 14, y0 + 10], [x0 + 4, y0 - 34], [x0 + 18, y0 + 8]], col, ow * 0.7); }
  if (s === 'bun') { p.ell(cx, hc - b * 1.05, H.a * 0.34, H.a * 0.28, col, ow * 0.8); }
  // sheen
  p.arc(cx - a * 0.25, hc - b * 0.6, a * 0.35, b * 0.2, 200, 280, 3.2, mix(col, '#ffffff', 0.35));
};
const hairBack = (p, ch, cx, hc, H, chin, ow, thick, tint, light) => {
  const s = ch.hair.style, col = ch.hair.color;
  if (s === 'long' || s === 'bob') { const bot = s === 'long' ? chin + H.b * 1.25 : chin + H.b * 0.1; const pts = [...ellPts(cx, hc, H.a * 1.12, H.b * 1.08, 180, 360, 0, 30), [cx + H.a * 1.14, bot], [cx - H.a * 1.14, bot]];
    p.shadedFill(pts, mul(col, [0.85, 0.85, 0.88]), tintShadow(col, tint, 0.25), light, H.a * 1.3); p.inkRing(pts, ow * 0.9, thick); }
  if (s === 'ponytail') { const pts = blobPts(cx + H.a * 1.0, hc + H.b * 0.3, { a: H.a * 0.32, b: H.b * 0.75, nTop: 2, nBot: 2, egg: 0.3, asym: 0, rot: 0.4, noise: 0, seed: 3 }); p.poly(pts, col, ow * 0.9); }
  if (s === 'hijab') { const c2 = ch.hair.color; const pts = [...ellPts(cx, hc - H.b * 0.04, H.a * 1.2, H.b * 1.18, 160, 380, 0, 36), [cx + H.a * 1.45, chin + H.b * 0.95], [cx, chin + H.b * 1.15], [cx - H.a * 1.45, chin + H.b * 0.95]];
    p.shadedFill(pts, c2, tintShadow(c2, tint, 0.25), light, H.a * 1.5); p.inkRing(pts, ow, thick); }
};
const hat = (p, ch, cx, hc, H, light, thick, ow, tint) => {
  const h = ch.hat; if (!h || h.kind === 'none') return; const col = h.color || '#f6f4ef', top = hc - H.b * (h.kind === 'chef' ? 0.62 : 1);
  if (h.kind === 'chef') { const band = rrect(cx - H.a * 0.82, top - H.b * 0.28, cx + H.a * 0.82, top + H.b * 0.12, 10);
    const puff = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = cx - H.a * 0.95 + t * H.a * 1.9, y = top - H.b * 0.3 - Math.sin(t * Math.PI) * H.b * 0.95 - Math.abs(Math.sin(t * Math.PI * 3)) * H.b * 0.14; puff.push([x, y]); }
    const body = [[cx - H.a * 0.8, top - H.b * 0.2], ...puff, [cx + H.a * 0.8, top - H.b * 0.2]];
    p.shadedFill(body, col, tintShadow(col, tint, 0.15), light, H.a * 1.2); p.inkRing(body, ow * 0.9, thick); p.shadedFill(band, col, tintShadow(col, tint, 0.2), light, H.a); p.inkRing(band, ow * 0.9, thick);
    for (const k of [-0.35, 0, 0.35]) p.arc(cx + k * H.a * 1.6, top - H.b * 0.55, H.a * 0.12, H.b * 0.28, 200, 340, 2.2, mul(col, [0.8, 0.8, 0.85])); return; }
  if (h.kind === 'cap') { const dome = ellPts(cx, top + H.b * 0.32, H.a * 1.02, H.b * 0.62, 180, 360, 0, 30); p.shadedFill(dome, col, tintShadow(col, tint), light, H.a); p.inkRing(dome, ow * 0.9, thick);
    p.poly([[cx - H.a * 0.2, top + H.b * 0.3], [cx + H.a * 1.25, top + H.b * 0.36], [cx + H.a * 1.2, top + H.b * 0.48], [cx - H.a * 0.2, top + H.b * 0.42]], mul(col, [0.8, 0.8, 0.8]), ow * 0.8); return; }
  if (h.kind === 'beanie') { const dome = [...ellPts(cx, top + H.b * 0.36, H.a * 1.04, H.b * 0.72, 180, 360, 0, 30)]; p.shadedFill(dome, col, tintShadow(col, tint), light, H.a); p.inkRing(dome, ow * 0.9, thick);
    p.poly(rrect(cx - H.a * 1.06, top + H.b * 0.24, cx + H.a * 1.06, top + H.b * 0.46, 8), mul(col, [0.85, 0.85, 0.85]), ow * 0.8); return; }
  if (h.kind === 'peci') { const pts = rrect(cx - H.a * 0.78, top - H.b * 0.32, cx + H.a * 0.78, top + H.b * 0.2, 12); p.shadedFill(pts, col || '#151515', '#000', light, H.a); p.inkRing(pts, ow * 0.8, thick); return; }
  if (h.kind === 'fedora') { p.poly(ellPts(cx, top + H.b * 0.3, H.a * 1.45, H.b * 0.16), mul(col, [0.85, 0.85, 0.85]), ow * 0.8); const c = rrect(cx - H.a * 0.75, top - H.b * 0.42, cx + H.a * 0.75, top + H.b * 0.3, 18); p.shadedFill(c, col, tintShadow(col, tint), light, H.a); p.inkRing(c, ow * 0.8, thick);
    p.poly(rrect(cx - H.a * 0.76, top + H.b * 0.08, cx + H.a * 0.76, top + H.b * 0.24, 4), h.band || '#1a1a1a', 0); return; }
  if (h.kind === 'helmet') { const d = ellPts(cx, top + H.b * 0.45, H.a * 1.15, H.b * 0.85, 180, 360, 0, 30); p.shadedFill(d, col, tintShadow(col, tint), light, H.a); p.inkRing(d, ow, thick); return; }
  if (h.kind === 'crown') { const pts = [[cx - H.a * 0.7, top + H.b * 0.15], [cx - H.a * 0.75, top - H.b * 0.45], [cx - H.a * 0.35, top - H.b * 0.12], [cx, top - H.b * 0.55], [cx + H.a * 0.35, top - H.b * 0.12], [cx + H.a * 0.75, top - H.b * 0.45], [cx + H.a * 0.7, top + H.b * 0.15]];
    p.shadedFill(pts, '#f2c43a', '#b07a1a', light, H.a); p.inkRing(pts, ow * 0.8, thick); }
};

/** draw a character on a card. light = canvas angle the key light comes FROM; tint = colour of the shadow side (scene ambient) */
export const drawChar = (p, ch, P, light = dg(-120), tint = '#5a5f86') => {
  const B = BODY[ch.build] || BODY.adult, seed = ch.seed, skin = ch.skin, facing = Math.max(-1, Math.min(1, P.facing || 0));
  const H = headBlob(seed, B.a, Math.round(facing)), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, cx = 300;
  const thick = thickAngle(light), ow = 5 * u, sitK = P.sit || 0, crouch = P.crouch || 0;
  const legLen = B.legs * HH * (1 - 0.12 * crouch), breathe = Math.sin(P.breathe || 0) * 0.012 * HH;
  const hipY = sole - legLen * (1 - sitK * 0.42) - (P.bob || 0) * HH + crouch * 0.18 * HH, torsoBot = hipY + 0.1 * HH;
  const chin = torsoBot - B.torso * HH - breathe, hc0 = chin - H.b;
  const topC = ch.top.color, legCol = ch.bottom.kind === 'pants' || ch.bottom.kind === 'sarong' ? mix(ch.bottom.color, INK, 0.25) : skin;
  const lean = dg(P.lean || 0);
  // ---- legs (hip -> knee -> ankle), knees bend outward in front view, toward `facing` in 3/4 ----
  p.rot = null;
  const legs = [];
  for (const [side, L] of [[-1, P.legL], [1, P.legR]]) {
    const hip = [cx + side * 15 * u * B.tw, hipY], up = legLen * 0.5, lo = legLen * 0.5;
    const outA = dg(L.hip || 0) * side, kneeA = dg(L.knee || 0), fx = (L.fwd || 0) * facing * 26 * u;
    const kneeDir = facing ? facing : side;
    const knee = [hip[0] + Math.sin(outA) * up + kneeDir * Math.sin(kneeA) * up * 0.55 + fx * 0.5, hip[1] + Math.cos(outA) * up * Math.cos(kneeA * 0.55) - (L.lift || 0) * 0.5];
    let ank = [knee[0] + Math.sin(outA) * lo * 0.6 + fx * 0.5 - kneeDir * Math.sin(kneeA) * lo * 0.25, knee[1] + lo * Math.cos(kneeA * 0.45) - (L.lift || 0) * 0.5];
    if (sitK > 0.5) { ank = [knee[0] + side * 4 * u, sole - 6 * u]; }
    legs.push({ side, hip, knee, ank });
  }
  const skirt = ch.bottom.kind === 'skirt' || ch.top.kind === 'dress' || ch.bottom.kind === 'sarong';
  for (const g of legs) {
    const lc = ch.bottom.kind === 'shorts' ? skin : (skirt ? skin : legCol);
    limb(p, [g.hip, g.knee, g.ank], 7 * u, ch.bottom.kind === 'shorts' ? mix(skin, INK, 0.05) : lc);
    if (ch.bottom.kind === 'shorts') limb(p, [g.hip, [lerpN(g.hip[0], g.knee[0], 0.5), lerpN(g.hip[1], g.knee[1], 0.5)], g.knee], 9 * u, mix(ch.bottom.color, INK, 0.1));
    const fd = facing ? facing : g.side, f0 = [g.ank[0] - fd * 3 * u, g.ank[1] + 2 * u], f1 = [g.ank[0] + fd * 13 * u, g.ank[1] + 3 * u];
    p.stroke([f0, f1], 8.4 * u + 3.2, INK); p.stroke([f0, f1], 8.4 * u, ch.shoes);
  }
  // ---- torso frame ----
  p.rot = lean ? [lean, cx, hipY] : null;
  const T = { a: 0.4 * W / 1.06 * B.tw, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: ch.build === 'stout' ? 0.18 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const shoulder = (side) => [tcx + side * 0.8 * T.a, chin + 0.14 * HH];
  // arms: shoulder -> elbow -> wrist
  const arms = [];
  for (const [side, Aa, hand] of [[-1, P.armL, P.handL], [1, P.armR, P.handR]]) {
    const S = shoulder(side), Lu = 0.46 * HH * B.arm * (1 - 0.4 * (Aa.fwd || 0)), Lf = 0.44 * HH * B.arm * (1 - 0.45 * (Aa.fwd || 0));
    const a1 = dg(Aa.sh), a2 = dg(Aa.sh + Aa.el);
    const E = [S[0] + side * Math.sin(a1) * Lu, S[1] + Math.cos(a1) * Lu], Hh = [E[0] + side * Math.sin(a2) * Lf, E[1] + Math.cos(a2) * Lf];
    const dir = Math.atan2(Hh[1] - E[1], Hh[0] - E[0]);
    const inside = Math.abs(Hh[0] - tcx) < T.a * 0.9 && Hh[1] > chin && Hh[1] < torsoBot;
    arms.push({ side, S, E, Hh, dir, hand: hand || 'fist', front: P.front || (Aa.fwd || 0) > 0.35 || inside, prop: side < 0 ? P.propL : P.propR });
  }
  const sleeve = ch.top.kind === 'tee' || ch.top.kind === 'dress' ? 'short' : 'long';
  const sleeveCol = ch.top.kind === 'chef' ? ch.top.color : (ch.top.kind === 'suit' || ch.top.kind === 'jacket' || ch.top.kind === 'coat' || ch.top.kind === 'hoodie' ? ch.top.color : ch.top.color);
  const drawArm = (a) => {
    const col = mix(sleeveCol, INK, 0.12);
    if (sleeve === 'long') limb(p, [a.S, a.E, a.Hh], 8 * u, col);
    else { limb(p, [a.S, a.E, a.Hh], 5.4 * u, skin); limb(p, [a.S, [lerpN(a.S[0], a.E[0], 0.5), lerpN(a.S[1], a.E[1], 0.5)], [lerpN(a.S[0], a.E[0], 0.85), lerpN(a.S[1], a.E[1], 0.85)]], 9.5 * u, col); }
    handShape(p, a.hand, a.Hh[0], a.Hh[1], a.dir, u, skin);
    if (a.prop) a.prop(p, a.Hh[0], a.Hh[1], a.dir, u);
    const tip = a.hand === 'pinch' || a.hand === 'point' ? (a.hand === 'pinch' ? 10.5 : 12.4) * u : 0; // report the fingertip for pinch/point
    out[a.side < 0 ? 'L' : 'R'] = p.P(a.Hh[0] + Math.cos(a.dir) * tip, a.Hh[1] + Math.sin(a.dir) * tip);
  };
  const out = {};
  for (const a of arms) if (!a.front) drawArm(a);
  // ---- torso / clothes ----
  const shTop = tintShadow(topC, tint);
  if (skirt) { const sc = ch.top.kind === 'dress' ? topC : ch.bottom.color, hemY = ch.top.kind === 'dress' ? hipY + legLen * 0.55 : hipY + legLen * 0.42;
    const sk = [[tcx - T.a * 0.85, hipY - 0.12 * HH], [tcx + T.a * 0.85, hipY - 0.12 * HH], [tcx + T.a * 1.25, hemY], [tcx - T.a * 1.25, hemY]];
    p.gradFill(sk, sc, tintShadow(sc, tint), light); p.inkRing(sk, ow * 0.85, thick); }
  p.gradFill(tp, topC, shTop, light); p.inkRing(tp, ow, thick);
  const neckY = chin + 0.06 * HH;
  const k = ch.top.kind, c2 = ch.top.color2 || '#f2efe6';
  if (k === 'tee' || k === 'dress') p.arc(tcx, neckY - 2 * u, 12 * u, 6 * u, 10, 170, 2.6 * u, mul(topC, [0.7, 0.7, 0.7]));
  if (k === 'shirt' || k === 'uniform') { p.poly([[tcx - 13 * u, neckY - 4 * u], [tcx, neckY + 9 * u], [tcx - 3 * u, neckY - 6 * u]], c2, 2.2 * u); p.poly([[tcx + 13 * u, neckY - 4 * u], [tcx, neckY + 9 * u], [tcx + 3 * u, neckY - 6 * u]], c2, 2.2 * u);
    for (let i = 0; i < 4; i++) p.dot(tcx, neckY + 16 * u + i * 0.17 * HH, 1.8 * u, mul(topC, [0.55, 0.55, 0.55])); }
  if (k === 'suit' || k === 'jacket' || k === 'coat') { const v = [[tcx - 9 * u, neckY - 4 * u], [tcx + 9 * u, neckY - 4 * u], [tcx, neckY + 0.42 * HH]]; p.poly(v, c2, 2 * u);
    if (ch.tie || k === 'suit') { const tc = ch.tie || '#a3242b'; p.poly([[tcx - 3 * u, neckY], [tcx + 3 * u, neckY], [tcx + 4 * u, neckY + 0.34 * HH], [tcx, neckY + 0.4 * HH], [tcx - 4 * u, neckY + 0.34 * HH]], tc, 1.6 * u); }
    p.stroke([[tcx - 9 * u, neckY - 4 * u], [tcx - 3 * u, neckY + 0.44 * HH]], 2.4 * u, mul(topC, [0.6, 0.6, 0.6])); p.stroke([[tcx + 9 * u, neckY - 4 * u], [tcx + 3 * u, neckY + 0.44 * HH]], 2.4 * u, mul(topC, [0.6, 0.6, 0.6])); }
  if (k === 'chef') { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.dot(tcx + s * 9 * u, neckY + 14 * u + i * 0.18 * HH, 2.4 * u, '#c9c4b8');
    p.poly(rrect(tcx - 16 * u, neckY - 6 * u, tcx + 16 * u, neckY + 3 * u, 3), mul(topC, [0.92, 0.92, 0.95]), 2 * u); if (ch.top.color2) p.poly(rrect(tcx - 15 * u, neckY - 4 * u, tcx + 15 * u, neckY + 1 * u, 2), ch.top.color2, 0); }
  if (k === 'hoodie') { p.arc(tcx, neckY, 20 * u, 10 * u, 0, 180, 4 * u, mul(topC, [0.75, 0.75, 0.75])); p.stroke([[tcx - 5 * u, neckY + 6 * u], [tcx - 6 * u, neckY + 26 * u]], 1.6 * u, '#f2efe6'); p.stroke([[tcx + 5 * u, neckY + 6 * u], [tcx + 6 * u, neckY + 26 * u]], 1.6 * u, '#f2efe6'); }
  if (k === 'kebaya') { for (let i = 0; i < 4; i++) p.dot(tcx, neckY + 14 * u + i * 0.15 * HH, 2 * u, '#e8c45a'); p.arc(tcx, neckY + 4 * u, 14 * u, 22 * u, 20, 160, 2.2 * u, mul(topC, [0.7, 0.7, 0.7])); }
  if (ch.apron) { const ac = ch.apron.color || '#f4f1ea'; const ap = [[tcx - T.a * 0.6, chin + 0.42 * HH], [tcx + T.a * 0.6, chin + 0.42 * HH], [tcx + T.a * 0.75, torsoBot + 0.25 * HH], [tcx - T.a * 0.75, torsoBot + 0.25 * HH]];
    p.gradFill(ap, ac, tintShadow(ac, tint, 0.15), light); p.inkRing(ap, ow * 0.7, thick); p.stroke([[tcx - T.a * 0.55, chin + 0.42 * HH], [tcx - 10 * u, neckY]], 2.4 * u, mul(ac, [0.8, 0.8, 0.8])); p.stroke([[tcx + T.a * 0.55, chin + 0.42 * HH], [tcx + 10 * u, neckY]], 2.4 * u, mul(ac, [0.8, 0.8, 0.8])); }
  if (P.sweat > 0.05) for (let i = 0; i < 2; i++) p.ell(tcx + (i ? 1 : -1) * T.a * 0.7, chin + 0.3 * HH, 3 * u, 4.5 * u, '#9fd4ff', 1.5 * u);
  // ---- head ----
  const ht = dg(P.headTilt || 0), hc = hc0;
  const prevRot = lean ? [lean, cx, hipY] : null;
  { p.rot = prevRot; const piv = p.P(cx, chin); p.rot = (lean || ht) ? [lean + ht, cx, chin, piv[0] - cx, piv[1] - chin] : null; }
  hairBack(p, ch, cx, hc, H, chin, ow, thick, tint, light);
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, skin, tintShadow(skin, tint, 0.18), light, H.a); p.inkRing(hp, ow, thick);
  if (ch.hair.style === 'hijab') { const face = blobPts(cx + facing * 4 * u, hc + H.b * 0.08, { ...H, a: H.a * 0.86, b: H.b * 0.86, seed: seed + 2 }); const c2h = ch.hair.color;
    const outer = ellPts(cx, hc - H.b * 0.04, H.a * 1.2, H.b * 1.18, 0, 360, 0, 48), g = p.g; g.save(); g.beginPath();
    for (const ring of [outer, face]) ring.forEach((q, i) => { const [x, y] = p.P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }), g.closePath();
    g.fillStyle = c2h; g.fill('evenodd'); g.restore(); p.inkRing(face, ow * 0.6, thick); }
  if (ch.blush) for (const s of [-1, 1]) p.ell(cx + s * 26 * u + facing * 7 * u, hc + 10 * u, 7 * u, 4 * u, 'rgba(240,120,120,.35)', 0);
  // face (mouth flaps while talking)
  let expr = FACE[P.expr] ? P.expr : 'neutral';
  if ((P.talk || 0) > 0.08) { const happy = ['grin', 'laugh', 'relief', 'relief_open', 'smile', 'smile_closed'].includes(expr); const lv = P.talk < 0.4 ? 0 : P.talk < 0.75 ? 1 : 2;
    const mk = (happy ? ['smile', 'grin', 'laugh'] : ['dash', 'o', 'O'])[lv], key = '_t_' + expr + '_' + mk; if (!FACE[key]) FACE[key] = { ...FACE[expr], mouth: lv === 0 && !happy ? 'smirk' : mk }; expr = key; }
  faceFront(p, cx, hc, W, expr, Math.round(facing), P.look || 0, P.blink || 0, !!(ch.hat && ['cap', 'fedora'].includes(ch.hat.kind)), skin, ch.moustache, ch.build === 'stout');
  if (ch.beard) { const bp = [...ellPts(cx + facing * 6 * u, hc + H.b * 0.2, H.a * 0.92, H.b * 0.86, 0, 180, 0, 24), [cx + facing * 6 * u + H.a * 0.5, hc + H.b * 0.35]]; p.g.globalAlpha = 0.92; p.poly(bp.slice(2, 23), ch.beard, ow * 0.6); p.g.globalAlpha = 1; faceFront(p, cx, hc, W, expr, Math.round(facing), P.look || 0, P.blink || 0, false, skin, ch.moustache, false); }
  if (ch.glasses) { const gx = cx + 7 * u * Math.round(facing); for (const s of [-1, 1]) p.poly(rrect(gx + s * 13 * u - 10 * u, hc - 8 * u, gx + s * 13 * u + 10 * u, hc + 8 * u, 5 * u), 'rgba(200,230,255,.18)', 2.6 * u); p.stroke([[gx - 3 * u, hc - 2 * u], [gx + 3 * u, hc - 2 * u]], 2.4 * u); }
  hairCap(p, ch, cx, hc, H, light, thick, ow, tint);
  hat(p, ch, cx, hc, H, light, thick, ow, tint);
  p.rot = prevRot;
  for (const a of arms) if (a.front) drawArm(a);
  p.rot = null;
  out.head = [cx, hc]; return out;
};
// a do-nothing canvas, so the same drawing code can report where the hands are without painting
const NULLG = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => NULLG), set: (t, k, v) => { t[k] = v; return true; } });
/** design-canvas positions (600x1000, soles y=975) of the hands {L:[x,y], R:[x,y], head:[x,y]} for a pose */
export const handsOf = (ch, P) => drawChar(new Pen(NULLG), ch, P);
const qd = (x, n = 1) => Math.round((x || 0) * n) / n;
/** redraw key: the card canvas is repainted only when something visible changed */
export const charKey = (ch, P, light, tint) => [ch.id, P.expr, qd(P.talk, 4), qd(P.blink, 2), qd(P.look, 10), qd(P.facing, 10), qd(P.lean, 2), qd(P.headTilt, 2), qd(P.bob, 200), qd(Math.sin(P.breathe || 0), 20),
  qd(P.crouch, 20), qd(P.sit, 10), P.handL, P.handR, P.front ? 1 : 0, qd(P.sweat, 4), P.propL ? P.propL.key || 1 : 0, P.propR ? P.propR.key || 1 : 0,
  ...[P.armL, P.armR].flatMap((a) => [qd(a.sh, 2), qd(a.el, 2), qd(a.fwd, 20)]), ...[P.legL, P.legR].flatMap((l) => [qd(l.hip, 2), qd(l.knee, 2), qd(l.lift, 1), qd(l.fwd, 20)]),
  qd(light, 8), tint].join('|');

// ---------- hand props (pass as pose.propR / propL) ----------
export const PROPS = {
  cup: Object.assign((p, x, y, d, u) => { p.poly(rrect(x - 8 * u, y - 14 * u, x + 8 * u, y + 2 * u, 3 * u), '#f4f1ea', 2.2 * u); p.arc(x + 9 * u, y - 7 * u, 4 * u, 4 * u, -90, 90, 2 * u); p.poly(rrect(x - 7 * u, y - 14 * u, x + 7 * u, y - 11 * u, 1), '#3a1f12', 0); }, { key: 'cup' }),
  phone: Object.assign((p, x, y, d, u) => { p.poly(rrect(x - 6 * u, y - 18 * u, x + 6 * u, y + 4 * u, 2 * u), '#1c1f26', 2 * u); p.poly(rrect(x - 4.5 * u, y - 16 * u, x + 4.5 * u, y + 2 * u, 1 * u), '#7fb8ff', 0); }, { key: 'phone' }),
  paper: Object.assign((p, x, y, d, u) => { p.poly([[x - 12 * u, y - 22 * u], [x + 10 * u, y - 24 * u], [x + 12 * u, y + 6 * u], [x - 10 * u, y + 8 * u]], '#fbfaf5', 2 * u); for (let i = 0; i < 4; i++) p.stroke([[x - 7 * u, y - 16 * u + i * 6 * u], [x + 7 * u, y - 17 * u + i * 6 * u]], 1.2 * u, '#9aa'); }, { key: 'paper' }),
  spoon: Object.assign((p, x, y, d, u) => { p.stroke([[x, y], [x + Math.cos(d) * 26 * u, y + Math.sin(d) * 26 * u]], 2.6 * u, '#c9ccd2'); p.ell(x + Math.cos(d) * 30 * u, y + Math.sin(d) * 30 * u, 5 * u, 3.5 * u, '#d8dbe0', 1.6 * u); }, { key: 'spoon' }),
  wine: Object.assign((p, x, y, d, u) => { p.poly([[x - 7 * u, y - 30 * u], [x + 7 * u, y - 30 * u], [x + 5 * u, y - 16 * u], [x - 5 * u, y - 16 * u]], 'rgba(220,235,245,.55)', 1.6 * u); p.poly([[x - 6 * u, y - 25 * u], [x + 6 * u, y - 25 * u], [x + 5 * u, y - 17 * u], [x - 5 * u, y - 17 * u]], '#7a1424', 0); p.stroke([[x, y - 16 * u], [x, y - 2 * u]], 1.6 * u, '#9ab'); }, { key: 'wine' }),
  tray: Object.assign((p, x, y, d, u) => { p.poly(rrect(x - 34 * u, y - 4 * u, x + 34 * u, y + 2 * u, 2 * u), '#c9ccd2', 2 * u); p.poly(rrect(x - 20 * u, y - 18 * u, x - 8 * u, y - 4 * u, 2 * u), '#f4f1ea', 1.6 * u); p.poly(rrect(x + 6 * u, y - 22 * u, x + 16 * u, y - 4 * u, 2 * u), 'rgba(220,235,245,.6)', 1.6 * u); }, { key: 'tray' }),
  mic: Object.assign((p, x, y, d, u) => { p.stroke([[x, y + 4 * u], [x, y - 16 * u]], 5 * u, '#222'); p.ell(x, y - 20 * u, 6 * u, 7 * u, '#666', 2 * u); }, { key: 'mic' }),
};
