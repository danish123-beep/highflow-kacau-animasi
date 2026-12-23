// ======================================================================================================
// figure.js: 3D toy-figure characters (the house look of this kit). Chunky rounded-box head with a painted 2D face,
// molded "plastic" hair block or hijab shell, boxy torso, capsule limbs, mitten hands. Every joint is a number, so the
// same pose objects as motion.js (M.act / M.alive / M.walk) drive these figures: arms {sh, el, fwd}, legs {hip, knee,
// lift, fwd}, lean, headTilt, facing, look, blink, talk, expr, sit, crouch, bob, breathe, sweat, handL/handR, propL/propR.
// Units are metres. The figure stands on its origin and faces +z (rotate the actor with ry, or leave ry out to face
// the camera). Deterministic: a figure's look depends only on its definition and the pose of the frame.
// ======================================================================================================
import * as THREE from './lib/three.module.js';

const dg = (d) => (d * Math.PI) / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- definition ----------
/** makeFig({ id, seed, build, skin, hair:{style,color}, top:{kind,color,color2,sleeve}, bottom:{kind,color}, shoes, hat:{kind,color},
 *            glasses, moustache, beard, blush, nametag, eye, brow })
 *  build: adult | slim | stout | kid | teen | old
 *  hair.style: short | swoop | spiky | curly | long | bob | bun | ponytail | bald | hijab (hair.color = hijab colour)
 *  top.kind: tee | shirt | uniform | hoodie | jacket | dress | kebaya | koko | sweater | apron   (sleeve: short | long)
 *  bottom.kind: pants | shorts | skirt | sarong     hat.kind: peci | cap | helmet | none */
export const makeFig = (o = {}) => ({
  id: o.id || 'fig' + (o.seed ?? 1), seed: o.seed ?? 1, build: o.build || 'adult', skin: o.skin || '#cf8f58',
  hair: { style: 'short', color: '#2b2427', ...(o.hair || {}) },
  top: { kind: 'tee', color: '#e9e6df', color2: '#f6f4ef', ...(o.top || {}) },
  bottom: { kind: 'pants', color: '#4a4f5c', ...(o.bottom || {}) },
  shoes: o.shoes || '#2b2a2e', hat: o.hat || null, glasses: o.glasses || null, moustache: o.moustache || null, beard: o.beard || null,
  blush: o.blush ?? true, nametag: o.nametag || null, eye: o.eye || '#0f0c0c', brow: o.brow || null,
});

// body proportions (metres). head is big on purpose: that is the toy look
const BUILD = {
  adult: { s: 1.0, head: 1.0, tw: 1.0, td: 1.0, leg: 1.0 },
  slim: { s: 1.0, head: 0.98, tw: 0.9, td: 0.92, leg: 1.04 },
  stout: { s: 1.0, head: 1.02, tw: 1.18, td: 1.2, leg: 0.96 },
  teen: { s: 0.94, head: 0.98, tw: 0.94, td: 0.95, leg: 0.98 },
  kid: { s: 0.76, head: 0.9, tw: 0.92, td: 0.95, leg: 0.9 },
  old: { s: 0.97, head: 1.0, tw: 1.02, td: 1.04, leg: 0.97 },
};
export const dims = (ch) => {
  const b = BUILD[ch.build] || BUILD.adult, s = b.s, hs = b.head * (s < 1 ? lerp(1, s, 0.45) / s : 1);
  const D = {
    s, headW: 0.5 * hs * s, headH: 0.57 * hs * s, headD: 0.45 * hs * s,
    torsoH: 0.43 * s, torsoW: 0.54 * b.tw * s, torsoD: 0.36 * b.td * s, hipH: 0.11 * s,
    thigh: 0.22 * b.leg * s, shin: 0.2 * b.leg * s, legR: 0.1 * s * Math.max(1, b.tw * 0.95), footH: 0.08 * s,
    upper: 0.2 * s, fore: 0.18 * s, armR: 0.085 * s * Math.max(1, b.tw * 0.95), hand: 0.098 * s, neck: 0.02 * s,
  };
  D.legLen = D.thigh + D.shin + D.footH; D.shX = D.torsoW / 2 + D.armR * 0.55; D.height = D.legLen + D.hipH + D.torsoH + D.neck + D.headH;
  return D;
};

// ---------- geometry helpers ----------
/** squircle cross-section point (n = roundness: 2 = ellipse, 4 = rounded square) */
const sq = (t, a, b, n) => { const c = Math.cos(t), s = Math.sin(t); return [a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]; };
/** rounded squircle "pill box": half widths a (x), b (z), height h (y from 0), edge radius r, bottom scale taper.
 *  yLo(theta)/yHi let a shell start at a different height around the head (hairlines). theta 0 = +x, PI/2 = +z (front) */
export function pillGeo({ a, b, h, r = 0.06, n = 3.6, taper = 1, seg = 72, rings = 28, yLo = null, top = true, bottom = true, uvFront = null } = {}) {
  const pos = [], idx = [], uv = [];
  const ring = (k, t) => {
    const u = k / rings, y0 = yLo ? yLo(t) : 0, y = lerp(y0, h, u);
    const de = Math.min(y, h - y); let inset = 0;
    if (de < r) { const q = r - de; inset = r - Math.sqrt(Math.max(0, r * r - q * q)); }
    if (yLo && y - y0 < r && y < h - r) inset = 0; // a shell keeps its full width down to its hairline
    const tp = lerp(taper, 1, clamp(y / h)), [x, z] = sq(t, Math.max(0.001, a * tp - inset), Math.max(0.001, b * tp - inset), n);
    return [x, Math.min(h, Math.max(0, y)), z];
  };
  for (let k = 0; k <= rings; k++) for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2, p = ring(k, t); pos.push(...p);
    if (uvFront) uv.push(...uvFront(p)); else uv.push(i / seg, k / rings);
  }
  for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) { const i2 = (i + 1) % seg, A = k * seg + i, B = k * seg + i2, C = (k + 1) * seg + i, D = (k + 1) * seg + i2; idx.push(A, C, B, B, C, D); }
  const cap = (k, up) => { const c = pos.length / 3; let cx = 0, cy = 0, cz = 0; for (let i = 0; i < seg; i++) { cx += pos[(k * seg + i) * 3]; cy += pos[(k * seg + i) * 3 + 1]; cz += pos[(k * seg + i) * 3 + 2]; }
    pos.push(cx / seg, cy / seg + (up ? 0.0005 : -0.0005), cz / seg); uv.push(...(uvFront ? uvFront([cx / seg, cy / seg, cz / seg]) : [0.5, up ? 1 : 0]));
    for (let i = 0; i < seg; i++) { const i2 = (i + 1) % seg; if (up) idx.push(k * seg + i2, k * seg + i, c); else idx.push(k * seg + i, k * seg + i2, c); } };
  if (top) cap(rings, true); if (bottom && !yLo) cap(0, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** rounded box with optional taper of the top (tw) / bottom (bw) width */
export function rboxGeo(w, h, d, r = 0.04, seg = 3, tw = 1, bw = 1) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd)); const n = v.clone().sub(c); if (n.lengthSq() > 0) n.normalize().multiplyScalar(r);
    const y = c.y + n.y, k = lerp(bw, tw, clamp(y / h + 0.5)); p.setXYZ(i, (c.x + n.x) * k, y, c.z + n.z); }
  g.computeVertexNormals(); return g;
}
const rev = (pts) => pts.slice().reverse(); // lathe profiles listed top->bottom face inward otherwise
/** low-poly "sculpted cloth": push vertices along their normals with a few seeded sine folds (use with flatShading) */
export function wrinkle(geo, amp = 0.008, seed = 1, freq = 22) {
  const p = geo.attributes.position; geo.computeVertexNormals(); const nr = geo.attributes.normal;
  const k = [1.3 + (seed % 5) * 0.17, 2.1 + (seed % 7) * 0.11, 0.7 + (seed % 3) * 0.23];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const w = Math.sin(y * freq * k[0] + x * 9 + seed) * 0.6 + Math.sin(y * freq * 0.6 * k[1] - z * 11 + seed * 2) * 0.4 + Math.sin((x + z) * freq * 0.5 * k[2] + seed * 3) * 0.35;
    p.setXYZ(i, x + nr.getX(i) * w * amp, y + nr.getY(i) * w * amp * 0.5, z + nr.getZ(i) * w * amp); }
  geo.computeVertexNormals(); return geo; }
const capsule = (r, len, cap = 3, rad = 9) => { const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len), cap, rad); g.translate(0, -len / 2, 0); return g; }; // hangs down from y=0

// ---------- materials (cached per colour) ----------
const MATS = new Map();
const plastic = (color, rough = 0.5, o = {}) => { const k = color + rough + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: 0.8, ...o })); return MATS.get(k); };
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };

// ---------- the face (painted on a canvas, wrapped on the front of the head) ----------
export const EXPRS = ['neutral', 'smile', 'smile_closed', 'grin', 'laugh', 'shock', 'nervous', 'sad', 'stern', 'angry', 'flat', 'smug', 'think', 'cry', 'dazed', 'relief', 'relief_open', 'whistle', 'pained', 'lick', 'blush', 'sleepy', 'cheeky'];
const ALIAS = { pout: 'sad', worried: 'nervous', happy: 'smile', bored: 'flat', unimpressed: 'flat', surprised: 'shock', mad: 'angry', proud: 'smug', shy: 'blush' };
const FACE_PX = 1024;
/** draws the face in metres: origin = centre between the eyes, +x = figure's left (screen right when facing camera), +y up */
function paintFace(g, ch, D, P) {
  let ex = ALIAS[P.expr] || P.expr || 'neutral'; if (!EXPRS.includes(ex)) ex = 'neutral';
  const ink = ch.eye, talk = clamp(P.talk || 0), blink = clamp(P.blink || 0), look = clamp(P.look || 0, -1, 1) * 0.014;
  const S = D.headW / 0.5, ES = 0.1 * S, EW = 0.031 * S, EH = 0.045 * S, BY = 0.088 * S, MY = -0.112 * S;
  const brow = ch.brow || shade(ch.hair.style === 'hijab' || ch.hair.style === 'bald' ? '#3a2a20' : ch.hair.color, -0.05);
  const L = (pts, w, col = ink) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.lineWidth = w; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  const Q = (a, c, b, w, col = ink) => { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...c, ...b); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); };
  const oval = (x, y, rx, ry, col) => { g.beginPath(); g.ellipse(x, y, Math.max(1e-4, rx), Math.max(1e-4, ry), 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); };
  // blush
  if (ch.blush || ex === 'blush') { const k = ex === 'blush' ? 0.85 : 0.6; for (const s of [-1, 1]) { oval(s * 0.132 * S, -0.068 * S, 0.056 * S, 0.033 * S, `rgba(240,138,122,${k + 0.1})`); } }
  if (false) { const k = 0; for (const s of [-1, 1]) { const gr = g.createRadialGradient(s * 0.125 * S, -0.06 * S, 0, s * 0.125 * S, -0.06 * S, 0.055 * S);
    gr.addColorStop(0, `rgba(238,120,120,${k})`); gr.addColorStop(0.6, `rgba(238,120,120,${k * 0.8})`); gr.addColorStop(1, 'rgba(238,120,120,0)'); g.fillStyle = gr; g.fillRect(s * 0.125 * S - 0.06 * S, -0.12 * S, 0.12 * S, 0.12 * S); } }
  // eyes
  const closedSmile = ['smile_closed', 'laugh', 'relief', 'cheeky'].includes(ex), lw = 0.0075 * S;
  for (const s of [-1, 1]) {
    const x = s * ES + look, y = 0;
    if (closedSmile || blink > 0.85) { if (blink > 0.85 && !closedSmile) Q([x - EW, y - 0.004 * S], [x, y - 0.012 * S], [x + EW, y - 0.004 * S], lw); else Q([x - EW, y - 0.006 * S], [x, y + 0.02 * S], [x + EW, y - 0.006 * S], lw); continue; }
    if (ex === 'pained') { L([[x - s * EW, y + 0.016 * S], [x + s * EW * 0.6, y], [x - s * EW, y - 0.016 * S]], lw); continue; }
    if (ex === 'cry') { Q([x - EW, y], [x, y - 0.014 * S], [x + EW, y], lw); g.fillStyle = 'rgba(120,190,255,.8)'; g.fillRect(x - 0.008 * S, -0.06 * S, 0.016 * S, 0.055 * S); continue; }
    if (ex === 'dazed') { g.beginPath(); for (let k = 0; k < 40; k++) { const a = k * 0.5, r = 0.0012 * S * k; g.lineTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.75); } g.lineWidth = 0.005 * S; g.strokeStyle = ink; g.stroke(); continue; }
    let ew = EW, eh = EH * (1 - blink * 0.9); if (ex === 'shock') { ew *= 1.08; eh *= 1.12; } if (ex === 'sleepy') eh *= 0.6;
    oval(x, y, ew, eh, ink);
    if (ex === 'shock') { oval(x, y, ew * 0.42, eh * 0.42, ink); }
    // highlights (glossy toy eyes)
    if (eh > EH * 0.35) { oval(x + ew * 0.22, y + eh * 0.3, ew * 0.4, ew * 0.46, '#ffffff'); oval(x - ew * 0.34, y - eh * 0.42, ew * 0.17, ew * 0.17, '#ffffff'); }
    // eyelids: flat / smug / sleepy / stern = upper lid covers the top of the eye
    const lid = { flat: 0.5, smug: 0.42, sleepy: 0.55, stern: 0.3, angry: 0.35, think: 0.15 }[ex] || 0;
    if (lid > 0) { g.save(); g.beginPath(); g.ellipse(x, y, ew * 1.25, eh * 1.25, 0, 0, Math.PI * 2); g.clip(); g.fillStyle = ch.skin; const ly = y + eh - lid * 2 * eh;
      const tilt = ex === 'angry' || ex === 'stern' ? -s * 0.012 * S : 0; g.beginPath(); g.moveTo(x - ew * 1.4, ly - tilt); g.lineTo(x + ew * 1.4, ly + tilt); g.lineTo(x + ew * 1.4, y + eh * 2); g.lineTo(x - ew * 1.4, y + eh * 2); g.fill(); g.restore();
      L([[x - ew * 1.15, ly - tilt * 1.1], [x + ew * 1.15, ly + tilt * 1.1]], 0.006 * S); }
  }
  // brows
  const bw = 0.012 * S, by = BY;
  for (const s of [-1, 1]) { const x = s * ES; let inner = 0, outer = 0, lift = 0;
    if (ex === 'sad' || ex === 'nervous' || ex === 'cry' || ex === 'pained' || ex === 'relief') { inner = 0.016; outer = -0.006; }
    if (ex === 'stern' || ex === 'angry') { inner = -0.016; outer = 0.008; } if (ex === 'shock') lift = 0.014; if (ex === 'think') { lift = s > 0 ? 0.012 : -0.002; }
    if (ex === 'smug' || ex === 'cheeky') { lift = s > 0 ? 0.012 : 0; } if (ex === 'flat' || ex === 'sleepy') lift = -0.006;
    const xi = x - s * 0.026 * S, xo = x + s * 0.032 * S;
    { const a0 = [xi, by + (inner + lift) * S], c0 = [x, by + (0.011 + lift) * S], b0 = [xo, by + (outer + lift) * S];
      g.beginPath(); g.moveTo(...a0); g.quadraticCurveTo(c0[0], c0[1] + bw * 0.55, ...b0); g.quadraticCurveTo(c0[0], c0[1] - bw * 0.55, ...a0); g.lineWidth = bw * 0.35; g.strokeStyle = brow; g.fillStyle = brow; g.fill(); g.stroke(); } }
  // moustache / beard
  if (ch.beard) { g.fillStyle = ch.beard; g.beginPath(); g.ellipse(0, MY - 0.03 * S, 0.12 * S, 0.06 * S, 0, 0, Math.PI); g.fill(); }
  // mouth
  const mx = ex === 'smug' || ex === 'think' ? 0.012 * S : 0, my = MY, mw = 0.022 * S, mlw = 0.0055 * S;
  const openM = (w, h, tongue = true) => { g.beginPath(); g.ellipse(mx, my - h * 0.35, w, h, 0, 0, Math.PI * 2); g.fillStyle = '#5a1f22'; g.fill(); if (tongue && h > 0.01 * S) { g.save(); g.clip(); oval(mx, my - h * 1.05, w * 0.7, h * 0.6, '#e06a6a'); g.restore(); } };
  if (talk > 0.08 && !['whistle'].includes(ex)) {
    const wide = ['grin', 'laugh', 'smile', 'shock', 'relief_open', 'cheeky'].includes(ex) ? 1.35 : 1;
    openM(mw * wide * (0.75 + talk * 0.35), (0.006 + 0.02 * talk) * S * (ex === 'shock' ? 1.3 : 1));
  } else if (ex === 'shock' || ex === 'whistle' || ex === 'dazed') openM(ex === 'whistle' ? 0.008 * S : 0.012 * S, ex === 'whistle' ? 0.008 * S : 0.016 * S, false);
  else if (ex === 'grin' || ex === 'laugh' || ex === 'relief_open') { g.beginPath(); g.moveTo(mx - mw * 1.5, my + 0.004 * S); g.quadraticCurveTo(mx, my - 0.05 * S, mx + mw * 1.5, my + 0.004 * S); g.closePath(); g.fillStyle = '#5a1f22'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(mx - mw * 2, my - 0.004 * S, mw * 4, 0.012 * S); oval(mx, my - 0.04 * S, mw * 0.9, 0.018 * S, '#e06a6a'); g.restore(); }
  else if (ex === 'smile' || ex === 'smile_closed' || ex === 'relief' || ex === 'blush') Q([mx - mw, my + 0.006 * S], [mx, my - 0.016 * S], [mx + mw, my + 0.006 * S], mlw);
  else if (ex === 'sad' || ex === 'cry' || ex === 'pained') Q([mx - mw * 0.8, my - 0.008 * S], [mx, my + 0.01 * S], [mx + mw * 0.8, my - 0.008 * S], mlw);
  else if (ex === 'nervous') { g.beginPath(); for (let k = 0; k <= 16; k++) { const u = k / 16; g.lineTo(mx - mw + u * mw * 2, my + Math.sin(u * Math.PI * 3) * 0.005 * S); } g.lineWidth = mlw; g.strokeStyle = ink; g.stroke(); }
  else if (ex === 'smug' || ex === 'cheeky') Q([mx - mw * 0.8, my], [mx + mw * 0.2, my - 0.006 * S], [mx + mw, my + 0.01 * S], mlw);
  else if (ex === 'lick') { Q([mx - mw, my + 0.004 * S], [mx, my - 0.014 * S], [mx + mw, my + 0.004 * S], mlw); oval(mx + mw * 0.4, my - 0.012 * S, 0.01 * S, 0.012 * S, '#e06a6a'); }
  else if (ex === 'stern' || ex === 'angry' || ex === 'flat' || ex === 'think' || ex === 'sleepy') L([[mx - mw * 0.6, my], [mx + mw * 0.6, my + (ex === 'angry' ? -0.003 * S : 0)]], mlw);
  else Q([mx - mw * 0.55, my + 0.002 * S], [mx, my - 0.006 * S], [mx + mw * 0.55, my + 0.002 * S], mlw); // neutral: tiny soft smile
  if (ch.moustache) { g.fillStyle = ch.moustache; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(mx + s * 0.022 * S, my + 0.024 * S, 0.026 * S, 0.01 * S, s * 0.25, 0, Math.PI * 2); g.fill(); } }
  // sweat drop
  if ((P.sweat || 0) > 0.05 || ex === 'nervous') { const a = Math.max(P.sweat || 0, ex === 'nervous' ? 0.8 : 0); g.fillStyle = `rgba(150,210,255,${0.9 * a})`; g.beginPath(); const x = 0.16 * S, y = 0.06 * S;
    g.moveTo(x, y + 0.03 * S); g.quadraticCurveTo(x + 0.018 * S, y - 0.002 * S, x, y - 0.008 * S); g.quadraticCurveTo(x - 0.018 * S, y - 0.002 * S, x, y + 0.03 * S); g.fill(); }
}

// ---------- 3D props for the hands (cached per figure) ----------
const PM = (c, r = 0.45) => plastic(c, r);
export const PROPS = {
  phone: { key: 'phone', make: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(rboxGeo(0.08, 0.15, 0.012, 0.008, 2), PM('#202226', 0.3)));
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.13), new THREE.MeshBasicMaterial({ color: '#9fc8ff' })); sc.position.z = 0.0065; g.add(sc); g.position.set(0, 0.02, 0.05); g.rotation.x = -0.3; return g; } },
  cup: { key: 'cup', make: () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.1, 20), PM('#f2efe8', 0.3)); c.position.y = 0.03; g.add(c);
    const t = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), PM('#5a3218', 0.2)); t.rotation.x = -Math.PI / 2; t.position.y = 0.075; g.add(t); g.position.set(0, -0.01, 0.06); return g; } },
  glass: { key: 'glass', make: () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.12, 20), new THREE.MeshStandardMaterial({ color: '#e9a23a', roughness: 0.15, transparent: true, opacity: 0.85 })); c.position.y = 0.03; g.add(c); g.position.set(0, -0.01, 0.06); return g; } },
  paper: { key: 'paper', make: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.28, 0.003), PM('#f6f3ea', 0.8)); m.position.set(0, 0.06, 0.06); m.rotation.x = -0.5; return m; } },
  book: { key: 'book', make: () => { const m = new THREE.Mesh(rboxGeo(0.17, 0.23, 0.035, 0.006, 2), PM('#2f5d8a', 0.6)); m.position.set(0, 0.05, 0.06); m.rotation.x = -0.4; return m; } },
  box: { key: 'box', make: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(rboxGeo(0.3, 0.12, 0.22, 0.01, 2), PM('#f1ece2', 0.7)));
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.125, 0.02), PM('#d23a3a', 0.6)); g.add(r1); const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.125, 0.225), PM('#d23a3a', 0.6)); g.add(r2); g.position.set(0, 0.02, 0.12); return g; } },
  bag: { key: 'bag', make: () => { const m = new THREE.Mesh(rboxGeo(0.2, 0.24, 0.1, 0.03, 2), PM('#e8e2d2', 0.85)); m.position.set(0, -0.14, 0); return m; } },
  plate: { key: 'plate', make: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.015, 28), PM('#f7f5f0', 0.25)));
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), PM('#f3d9a0', 0.6)); f.scale.y = 0.5; f.position.y = 0.02; g.add(f); g.position.set(0, 0.0, 0.1); return g; } },
  spoon: { key: 'spoon', make: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 8), PM('#cfd2d6', 0.25)); m.rotation.x = Math.PI / 2; m.position.z = 0.08; return m; } },
  mic: { key: 'mic', make: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.16, 12), PM('#1d1d20', 0.4))); const h = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), PM('#8a8d92', 0.35)); h.position.y = 0.1; g.add(h); g.position.set(0, 0.03, 0.03); return g; } },
  umbrella: { key: 'umbrella', make: () => { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8), PM('#333')); st.position.y = 0.4; g.add(st);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.22, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#2d5fa8', roughness: 0.6, side: THREE.DoubleSide })); c.position.y = 0.85; g.add(c); return g; } },
  money: { key: 'money', make: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.004), PM('#d24a4a', 0.7)); m.position.set(0, 0.03, 0.05); m.rotation.x = -0.4; return m; } },
  envelope: { key: 'envelope', make: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.008), PM('#d8322f', 0.6)); m.position.set(0, 0.04, 0.06); m.rotation.x = -0.3; return m; } },
};
/** your own prop: F.prop('kunci', () => mesh) -> pass as propR */
export const prop = (key, make) => ({ key, make });

// ---------- the Figure (one per actor id) ----------
const DOWN = new THREE.Vector3(0, -1, 0);
export class Figure {
  constructor(ch, scene) {
    this.ch = ch; this.D = dims(ch); this.root = new THREE.Group(); this.root.name = 'fig:' + ch.id; scene.add(this.root);
    this.props = { L: new Map(), R: new Map() }; this.faceKey = null; this.build(); this.forEachMesh((m) => { m.castShadow = true; m.receiveShadow = true; });
  }
  forEachMesh(fn) { this.root.traverse((o) => { if (o.isMesh) fn(o); }); }
  build() {
    const { ch, D } = this, add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    const F = { flatShading: true }, skin = plastic(ch.skin, 0.6, F), top = plastic(ch.top.color, 0.72, F), top2 = plastic(ch.top.color2 || '#f6f4ef', 0.7, F), bot = plastic(ch.bottom.color, 0.75, F), shoe = plastic(ch.shoes, 0.5, F);
    const tk = ch.top.kind, long = (ch.top.sleeve || (['tee', 'uniform', 'dress'].includes(tk) ? 'short' : 'long')) === 'long';
    // pelvis + hips
    this.pelvis = new THREE.Group(); this.pelvis.position.y = D.legLen; this.root.add(this.pelvis);
    const skirtLike = ch.bottom.kind === 'skirt' || ch.bottom.kind === 'sarong' || tk === 'dress';
    add(rboxGeo(D.torsoW * 0.82, D.hipH, D.torsoD * 0.8, 0.035, 3), tk === 'dress' ? top : bot, this.pelvis, 0, D.hipH / 2 - 0.02);
    // legs
    this.leg = {};
    for (const [side, sx] of [['L', 1], ['R', -1]]) {
      const hip = new THREE.Group(); hip.position.set(sx * D.torsoW * 0.22, 0, 0); this.pelvis.add(hip);
      const longSkirt = ch.bottom.kind === 'sarong' || (skirtLike && tk !== 'dress' && (ch.bottom.len || 1.5) >= 1.4);
      const thighMat = bot; const shinMat = ch.bottom.kind === 'pants' || longSkirt ? (tk === 'dress' ? skin : bot) : skin;
      add(wrinkle(capsule(D.legR, D.thigh - D.legR * 0.6), 0.008 * D.s, ch.seed + 3, 28), tk === 'dress' ? top : thighMat, hip);
      const knee = new THREE.Group(); knee.position.y = -D.thigh; hip.add(knee);
      add(capsule(D.legR * 0.94, D.shin - D.legR * 0.4), shinMat, knee);
      const foot = add(rboxGeo(D.legR * 2.15, D.footH, D.legR * 3.3, 0.03, 2), shoe, knee, 0, -D.shin - D.footH * 0.35, D.legR * 0.6);
      this.leg[side] = { hip, knee, foot };
    }
    // skirt / sarong / dress cone (follows the hips, widened by the legs' spread in update)
    if (skirtLike) { const len = ch.bottom.kind === 'sarong' ? D.thigh + D.shin * 0.85 : tk === 'dress' ? D.thigh * 1.05 : (ch.bottom.len || 1.5) * D.thigh, m = tk === 'dress' ? top : bot;
      const lath = new THREE.LatheGeometry(rev([new THREE.Vector2(D.torsoW * 0.43, 0.02), new THREE.Vector2(D.torsoW * 0.47, -len * 0.5), new THREE.Vector2(D.torsoW * 0.5, -len), new THREE.Vector2(D.torsoW * 0.3, -len)]), 40);
      this.skirt = add(lath, m, this.pelvis, 0, 0.02); this.skirt.scale.z = D.torsoD / D.torsoW * 1.25; }
    // spine + torso
    this.spine = new THREE.Group(); this.spine.position.y = D.hipH - 0.03; this.pelvis.add(this.spine);
    this.chest = new THREE.Group(); this.spine.add(this.chest);
    add(wrinkle(rboxGeo(D.torsoW, D.torsoH + 0.06 * D.s, D.torsoD, 0.09, 4, 0.86, 1.04), 0.012 * D.s, ch.seed, 18), top, this.chest, 0, D.torsoH / 2 - 0.03 * D.s);
    const front = D.torsoD / 2;
    if (tk === 'shirt' || tk === 'uniform' || tk === 'koko' || tk === 'jacket') { // collar wings
      for (const s of [-1, 1]) { const c = add(rboxGeo(D.torsoW * 0.2, 0.05, 0.02, 0.008, 2), tk === 'jacket' ? top : top2, this.chest, s * D.torsoW * 0.11, D.torsoH - 0.03, front - 0.005); c.rotation.z = s * 0.5; c.rotation.x = -0.2; } }
    if (tk === 'uniform' || tk === 'shirt') { add(new THREE.BoxGeometry(0.012, D.torsoH * 0.85, 0.006), plastic(shade(ch.top.color, -0.08), 0.7), this.chest, 0, D.torsoH * 0.5, front + 0.002); }
    if (tk === 'uniform') { add(rboxGeo(0.09, 0.08, 0.012, 0.006, 2), plastic(shade(ch.top.color, -0.04), 0.7), this.chest, D.torsoW * 0.22, D.torsoH * 0.62, front + 0.004);
      { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#23407a'; g.beginPath(); g.moveTo(32, 2); g.lineTo(60, 14); g.lineTo(56, 46); g.lineTo(32, 62); g.lineTo(8, 46); g.lineTo(4, 14); g.closePath(); g.fill();
        g.fillStyle = '#f2c230'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 : 18, t = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(32 + Math.cos(t) * r, 33 + Math.sin(t) * r); } g.fill();
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; add(new THREE.PlaneGeometry(0.045, 0.045), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.5, roughness: 0.5 }), this.chest, D.torsoW * 0.22, D.torsoH * 0.63, front + 0.012); }
      if (ch.nametag) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#1d1e22'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#ffffff';
        g.font = '700 40px "Oswald", "Fredoka", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(ch.nametag).toUpperCase(), 128, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        document.fonts?.ready.then(() => { g.fillStyle = '#1d1e22'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.fillText(String(ch.nametag).toUpperCase(), 128, 34); t.needsUpdate = true; });
        add(new THREE.PlaneGeometry(0.15, 0.038), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), this.chest, -D.torsoW * 0.22, D.torsoH * 0.66, front + 0.004); } }
    if (tk === 'jacket') add(new THREE.BoxGeometry(D.torsoW * 0.26, D.torsoH * 0.92, 0.01), top2, this.chest, 0, D.torsoH * 0.48, front + 0.001);
    if (tk === 'hoodie' || tk === 'sweater') { const ring = add(new THREE.TorusGeometry(D.headW * 0.36, tk === 'hoodie' ? 0.075 * D.s : 0.035 * D.s, 12, 28), tk === 'hoodie' ? plastic(ch.top.color2 || shade(ch.top.color, 0.08), 0.75) : top, this.chest, 0, D.torsoH + 0.005, 0);
      ring.rotation.x = Math.PI / 2; ring.scale.y = D.torsoD / D.torsoW * 1.3;
      if (tk === 'hoodie') add(rboxGeo(D.torsoW * 0.55, D.torsoH * 0.26, 0.02, 0.01, 2), plastic(shade(ch.top.color, -0.05), 0.75), this.chest, 0, D.torsoH * 0.2, front); }
    if (tk === 'koko') for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.008, 8, 6), top2, this.chest, 0, D.torsoH * (0.78 - i * 0.12), front + 0.004);
    if (tk === 'apron') add(rboxGeo(D.torsoW * 0.7, D.torsoH * 1.25, 0.015, 0.01, 2), top2, this.chest, 0, D.torsoH * 0.38, front + 0.003);
    if (tk === 'kebaya') { for (const s of [-1, 1]) { const b = add(new THREE.BoxGeometry(0.02, D.torsoH * 0.9, 0.008), top2, this.chest, s * 0.03, D.torsoH * 0.5, front + 0.002); b.rotation.z = s * 0.12; } }
    // arms
    this.arm = {};
    for (const [side, sx] of [['L', 1], ['R', -1]]) {
      const sh = new THREE.Group(); sh.position.set(sx * D.shX, D.torsoH - D.armR * 1.1, 0); this.chest.add(sh);
      add(new THREE.SphereGeometry(D.armR * 1.12, 16, 12), top, sh); // shoulder ball
      add(wrinkle(capsule(D.armR, D.upper - D.armR * 0.5), 0.008 * D.s, ch.seed + 1, 30), top, sh);
      const el = new THREE.Group(); el.position.y = -D.upper; sh.add(el);
      add(long ? wrinkle(capsule(D.armR * 0.92, D.fore - D.armR * 0.3), 0.007 * D.s, ch.seed + 2, 30) : capsule(D.armR * 0.92, D.fore - D.armR * 0.3), long ? top : skin, el);
      if (long && tk !== 'dress') { const cuff = add(new THREE.CylinderGeometry(D.armR * 1.02, D.armR * 1.02, 0.025, 14), plastic(shade(ch.top.color, -0.06), 0.7), el, 0, -D.fore + 0.03); }
      const hand = new THREE.Group(); hand.position.y = -D.fore - D.hand * 0.55; el.add(hand);
      const palm = add(rboxGeo(D.hand * 1.7, D.hand * 2.0, D.hand * 1.35, D.hand * 0.42, 2), skin, hand);
      const thumb = add(capsule(D.hand * 0.3, D.hand * 0.5), skin, hand, sx * -D.hand * 0.55, D.hand * 0.25, D.hand * 0.45); thumb.rotation.z = sx * 0.6; thumb.rotation.x = -0.6;
      const finger = add(capsule(D.hand * 0.26, D.hand * 0.75), skin, hand, 0, -D.hand * 0.6, D.hand * 0.35); finger.visible = false;
      this.arm[side] = { sh, el, hand, palm, thumb, finger };
    }
    // neck + head
    this.neck = new THREE.Group(); this.neck.position.y = D.torsoH; this.chest.add(this.neck);
    add(new THREE.CylinderGeometry(D.headW * 0.2, D.headW * 0.22, D.neck * 2 + 0.03, 16), skin, this.neck, 0, D.neck * 0.5);
    this.head = new THREE.Group(); this.head.position.y = D.neck; this.neck.add(this.head);
    const a = D.headW / 2, b = D.headD / 2, h = D.headH;
    this.headMesh = add(pillGeo({ a, b, h, r: 0.15 * h / 0.5, n: 2.9, taper: 1.04, seg: 28, rings: 8 }), plastic(ch.skin, 0.6, { flatShading: true }), this.head);
    if (ch.hair.style !== 'hijab') for (const s of [-1, 1]) { const ear = add(new THREE.SphereGeometry(0.05 * h / 0.5, 10, 8, 0, Math.PI), plastic(ch.skin, 0.6, { flatShading: true }), this.head, s * a * 0.97, h * 0.44, -b * 0.05); ear.rotation.y = s * Math.PI / 2; ear.scale.set(0.9, 1.25, 0.55); }
    // face decal: the front part of the same surface, 1.5 mm proud, painted canvas (planar projection from the front)
    this.faceC = document.createElement('canvas'); this.faceC.width = this.faceC.height = FACE_PX; this.faceG = this.faceC.getContext('2d');
    this.faceT = new THREE.CanvasTexture(this.faceC); this.faceT.colorSpace = THREE.SRGBColorSpace; this.faceT.anisotropy = 8;
    const fy0 = 0.08 * h, fy1 = 0.92 * h; this.faceBox = { a, fy0, fy1, eyeY: 0.47 * h };
    const fg = pillGeo({ a: a + 0.0025, b: b + 0.0025, h, r: 0.15 * h / 0.5, n: 2.9, taper: 1.04, seg: 28, rings: 8, top: false, bottom: false,
      uvFront: (p) => [p[0] / (2 * (a + 0.01)) + 0.5, (p[1] - fy0) / (fy1 - fy0)] });
    { // keep only the front-facing band of triangles
      const ix = fg.index.array, pp = fg.attributes.position.array, keep = [];
      for (let i = 0; i < ix.length; i += 3) { const zc = (pp[ix[i] * 3 + 2] + pp[ix[i + 1] * 3 + 2] + pp[ix[i + 2] * 3 + 2]) / 3, yc = (pp[ix[i] * 3 + 1] + pp[ix[i + 1] * 3 + 1] + pp[ix[i + 2] * 3 + 1]) / 3;
        if (zc > b * 0.25 && yc > fy0 && yc < fy1) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
      fg.setIndex(keep); }
    this.faceMat = new THREE.MeshStandardMaterial({ map: this.faceT, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.face = add(fg, this.faceMat, this.head); this.face.renderOrder = 3; this.face.castShadow = false; this.face.userData.ndSkip = true;
    this.buildHair(a, b, h);
    if (ch.glasses) { const gm = plastic(typeof ch.glasses === 'string' ? ch.glasses : '#2a2220', 0.35), S = D.headW / 0.43;
      for (const s of [-1, 1]) { const r = add(new THREE.TorusGeometry(0.038 * S, 0.0045 * S, 8, 28), gm, this.head, s * 0.088 * S, this.faceBox.eyeY, b + 0.012); }
      add(new THREE.BoxGeometry(0.06 * S, 0.006 * S, 0.006 * S), gm, this.head, 0, this.faceBox.eyeY + 0.008, b + 0.012); }
  }
  buildHair(a, b, h) {
    const { ch, D } = this, st = ch.hair.style, hm = plastic(ch.hair.color, 0.5, { side: THREE.DoubleSide, flatShading: true }), add = (geo, m, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); this.head.add(me); return me; };
    const notch = (t) => { const k = (t * 7 / Math.PI + (ch.seed % 3) * 0.33) % 2; return (k < 1 ? k : 2 - k) - 0.5; };
    const front = (t) => Math.max(0, Math.sin(t)), back = (t) => Math.max(0, -Math.sin(t)), fz = (t) => Math.pow(front(t), 3) * notch(t) * 0.16;
    const shell = (lo, grow = 1.07, lift = 0.05, n = 3.0) => add(pillGeo({ a: a * grow, b: b * grow, h: h * (1 + lift), r: 0.06 * h / 0.5, n: n + 1.2, taper: 1, yLo: lo, bottom: false, seg: 36, rings: 10 }), hm, 0, 0, 0);
    if (st === 'hijab') {
      // hood shell with an oval face opening (alpha mask, planar projection from the front) + a bell drape over the shoulders
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#000';
      const HH = 1.22, vC = (0.47 + 0.11) / HH, vR = 0.39 / HH; g.beginPath(); g.ellipse(64, 256 * (1 - vC), 64 * 0.74, 256 * vR, 0, 0, Math.PI * 2); g.fill(); // left half of the mask = front view
      const t = new THREE.CanvasTexture(c); const A = a * 1.24, B = b * 1.3;
      const hood = pillGeo({ a: A, b: B, h: h * HH, r: 0.26 * h / 0.5, n: 2.3, taper: 1.0, seg: 96, rings: 44, bottom: false, uvFront: (p) => p[2] > 0 ? [p[0] / (2 * A) * 0.5 + 0.25, p[1] / (h * HH)] : [0.9, 0.5] });
      hood.translate(0, -0.11 * h, 0);
      const m = new THREE.MeshStandardMaterial({ color: ch.hair.color, roughness: 0.75, alphaMap: t, alphaTest: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.7 });
      const hm2 = add(hood, m); hm2.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: t, alphaTest: 0.5 });
      const drape = new THREE.LatheGeometry(rev([new THREE.Vector2(A * 0.93, 0.12 * h), new THREE.Vector2(A * 0.985, -0.1 * h), new THREE.Vector2(A * 1.06, -0.19 * h), new THREE.Vector2(Math.max(A * 1.08, D.torsoW * 0.6), -0.34 * h), new THREE.Vector2(Math.max(A * 1.1, D.torsoW * 0.63), -0.46 * h), new THREE.Vector2(D.torsoW * 0.5, -0.475 * h)]), 48);
      const dr = add(drape, plastic(ch.hair.color, 0.75), 0, 0, 0); dr.scale.z = B / A * 0.98; dr.position.z = -0.01; this.drape = dr; return;
    }
    if (st === 'bald') return;
    const lo = {
      short: (t) => h * (0.6 + 0.2 * front(t) - 0.1 * back(t) + fz(t)), swoop: (t) => h * (0.64 + 0.2 * front(t) - 0.3 * back(t)), spiky: (t) => h * (0.7 + 0.12 * front(t) - 0.3 * back(t)),
      curly: (t) => h * (0.62 + 0.16 * front(t) - 0.34 * back(t) + fz(t)), bun: (t) => h * (0.62 + 0.2 * front(t) - 0.3 * back(t) + fz(t) * 0.6), ponytail: (t) => h * (0.62 + 0.2 * front(t) - 0.3 * back(t) + fz(t) * 0.6),
      long: (t) => h * (0.6 + 0.24 * front(t) - 0.62 * back(t)) - (1 - front(t)) * h * 0.1, bob: (t) => h * (0.22 + 0.62 * Math.pow(front(t), 3) - 0.1 * back(t)),
    }[st] || ((t) => h * (0.66 + 0.16 * front(t) - 0.3 * back(t)));
    if (st === 'short' || st === 'swoop') {
      // molded hair SLAB (the signature toy look): a thick block sitting on the head, overhanging the forehead,
      // a row of angular spikes hanging from its front edge, temple blocks over the ears, a back block
      const sl = add(rboxGeo(a * 2.26, h * 0.36, b * 2.38, 0.03 * h / 0.5, 2, 1, 1.03), hm, st === 'swoop' ? -a * 0.05 : 0, h * 0.95, b * 0.08); sl.rotation.x = -0.05; if (st === 'swoop') sl.rotation.z = 0.06;
      add(rboxGeo(a * 2.18, h * 0.5, b * 0.5, 0.03 * h / 0.5, 2), hm, 0, h * 0.68, -b * 0.82);
      for (const sx of [-1, 1]) { const t = add(rboxGeo(a * 0.22, h * 0.36, b * 1.5, 0.025 * h / 0.5, 2, 1, 0.75), hm, sx * a * 1.0, h * 0.74, -b * 0.12); t.rotation.z = sx * 0.04; }
      const n = 5, rnd = (i) => Math.abs(Math.sin(i * 12.9898 + ch.seed * 78.233) * 43758.5453) % 1;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, len = h * (0.1 + 0.09 * rnd(i)) * (st === 'swoop' ? 1 + u * 0.8 : 1);
        const sp = add(new THREE.ConeGeometry(a * 2.2 / n * 0.7, len, 4, 1), hm, u * a * 2.1, h * 0.8 - len * 0.32, b * 1.13);
        sp.rotation.set(-0.18, Math.PI / 4, Math.PI + (rnd(i + 7) - 0.5) * 0.5 + u * 0.4); sp.scale.set(1, 1, 0.45); }
    } else if (st === 'bob' || st === 'long') {
      // these hang beside the face: keep the shell narrow enough that it never covers the face front
      shell(lo, 1.08, 0.06, 3.2);
    } else shell(lo, st === 'curly' ? 1.12 : 1.1, 0.1, 3.0);
    // molded fringe chunks along the front hairline (the chunky toy look)
    const fr = (n, len, tilt, spread = 1) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, x = u * a * 1.9 * spread;
      const m = add(rboxGeo(a * 1.9 / n * 1.2, len, 0.07 * h, 0.02, 2, 1, 0.6), hm, x, h * 0.88 - len * 0.2 + Math.abs(u) * 0.05 * h, b * 0.98);
      m.rotation.z = tilt * (u < 0 ? -1 : 1) * 0.5 + (Math.sin(i * 2.7 + ch.seed) * 0.12); m.rotation.x = -0.12; } };
    if (st === 'spiky') for (let i = 0; i < 7; i++) { const t = i / 6, m = add(new THREE.ConeGeometry(0.05 * h, 0.2 * h, 6), hm, (t - 0.5) * a * 1.6, h * 1.08, (Math.sin(i * 1.9) * 0.4) * b); m.rotation.z = (0.5 - t) * 0.9; }
    if (st === 'curly') for (let i = 0; i < 22; i++) { const th = i / 22 * Math.PI * 2, r = 0.08 * h; const m = add(new THREE.SphereGeometry(r, 10, 8), hm, Math.cos(th) * a * 0.95, h * (1.0 + 0.05 * Math.sin(i * 3.1)), Math.sin(th) * b * 0.95 - (Math.sin(th) > 0.6 ? 0.03 : 0)); }
    if (st === 'bun') add(new THREE.SphereGeometry(0.14 * h, 18, 14), hm, 0, h * 1.08, -b * 0.55);
    if (st === 'ponytail') { const p = add(capsule(0.07 * h, 0.4 * h), hm, 0, h * 0.75, -b * 1.08); p.rotation.x = 0.35; }
    if (st === 'long' || st === 'bob') { // side curtains framing the face + back slab
      const len = st === 'long' ? h * 1.15 : h * 0.72;
      for (const s of [-1, 1]) { const m = add(rboxGeo(0.07 * h, len, b * 1.5, 0.03, 3, 1, st === 'long' ? 1.2 : 1), hm, s * a * 1.03, h * 0.95 - len / 2, -b * 0.15); m.rotation.z = s * 0.04; }
      if (st === 'long') { const m = add(rboxGeo(a * 2.1, len, 0.08 * h, 0.04, 3, 1, 1.1), hm, 0, h * 0.95 - len / 2, -b * 1.0); }
      fr(5, 0.12 * h, 0.05, 0.92);
    }
    // hats
    const hat = ch.hat && ch.hat.kind;
    if (hat === 'peci') add(pillGeo({ a: a * 1.06, b: b * 1.08, h: 0.2 * h, r: 0.02, n: 2.6, rings: 8 }), plastic(ch.hat.color || '#1b1b1f', 0.7), 0, h * 0.86, 0);
    if (hat === 'cap') { const c = plastic(ch.hat.color || '#c23b3b', 0.65); add(pillGeo({ a: a * 1.1, b: b * 1.12, h: 0.22 * h, r: 0.08, n: 2.6, rings: 10 }), c, 0, h * 0.86, 0); add(rboxGeo(a * 1.4, 0.02, b * 0.9, 0.01, 2), c, 0, h * 0.88, b * 1.25); }
    if (hat === 'helmet') { const m = add(new THREE.SphereGeometry(a * 1.28, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), plastic(ch.hat.color || '#2b3d7a', 0.3), 0, h * 0.55, 0); m.scale.z = b / a * 1.1; }
  }
  /** pose -> joints. actor: {x, y, z, ry, s}. camera: used when ry is omitted (figure turns to the camera) */
  apply(a, P, camera) {
    const { D, ch } = this, r = this.root, s = a.s || 1;
    r.visible = true; r.position.set(a.x, a.y ?? 0, a.z); r.scale.setScalar(s);
    const ry = a.ry ?? (Math.atan2(camera.position.x - a.x, camera.position.z - a.z) + (a.yaw || 0));
    r.rotation.set(0, ry, a.roll || 0, 'YXZ');
    const sit = clamp(P.sit || 0), crouch = clamp(P.crouch || 0);
    const seat = P.seatH ?? 0.47 * D.s;
    this.pelvis.position.y = lerp(D.legLen * (1 - crouch * 0.28), seat + 0.02, sit) + (P.bob || 0) * D.height * 0.6;
    const face = clamp(P.facing || 0, -1.5, 1.5);
    this.pelvis.rotation.y = dg(face * 38);
    this.spine.rotation.set(dg((P.lean || 0) * 1.1 + crouch * 14), dg(face * 8), 0, 'YXZ');
    this.chest.scale.y = 1 + 0.012 * Math.sin(P.breathe || 0);
    this.head.rotation.set(dg(-(P.headPitch || 0) - crouch * 6), dg(face * 12 + (P.look || 0) * 6), dg(-(P.headTilt || 0)), 'YXZ');
    // legs
    for (const [side, sx] of [['L', 1], ['R', -1]]) {
      const L = P['leg' + side] || {}, j = this.leg[side];
      const lift = (L.lift || 0) * 0.9, fwd = L.fwd || 0;
      j.hip.rotation.set(-dg(sit * 88 + fwd * 32 + lift * 0.9 + crouch * 40), 0, dg(sx * (L.hip || 0) * 0.7), 'XYZ');
      j.knee.rotation.x = dg(Math.max(0, L.knee || 0) + sit * 2 + crouch * 75);
    }
    if (this.skirt) { const spread = Math.abs((P.legL?.fwd || 0) - (P.legR?.fwd || 0)); this.skirt.scale.x = 1 + spread * 0.15 + sit * 0.1; }
    // arms: sh = raise from hanging (0) to sideways (90) to up (170); fwd 0..1 swings that plane from the side to the front;
    // el = elbow bend, negative folds the forearm forward/in (hold, cross, phone), positive continues the raise (wave)
    for (const [side, sx] of [['L', 1], ['R', -1]]) {
      const A = P['arm' + side] || { sh: 8, el: -6, fwd: 0 }, j = this.arm[side];
      const shA = dg(A.sh || 0), f = clamp(A.fwd || 0), out = new THREE.Vector3(sx, 0, 0), fr = new THREE.Vector3(0, 0, 1);
      const u = out.clone().multiplyScalar(1 - f).add(fr.clone().multiplyScalar(f)).normalize();
      const d = DOWN.clone().multiplyScalar(Math.cos(shA)).add(u.clone().multiplyScalar(Math.sin(shA))).normalize();
      j.sh.quaternion.setFromUnitVectors(DOWN, d);
      const el = dg(A.el || 0), tang = DOWN.clone().multiplyScalar(-Math.sin(shA)).add(u.clone().multiplyScalar(Math.cos(shA))).normalize();
      let bdir = el >= 0 ? tang : fr.clone().multiplyScalar(1).add(new THREE.Vector3(-sx * 0.45, 0, 0)).add(tang.clone().multiplyScalar(-0.25));
      bdir = bdir.sub(d.clone().multiplyScalar(bdir.dot(d))); if (bdir.lengthSq() < 1e-6) bdir = fr.clone(); bdir.normalize();
      const fd = d.clone().multiplyScalar(Math.cos(Math.abs(el))).add(bdir.multiplyScalar(Math.sin(Math.abs(el))));
      const inv = j.sh.quaternion.clone().invert(); j.el.quaternion.setFromUnitVectors(DOWN, fd.applyQuaternion(inv).normalize());
      // hand shape
      const hs = P['hand' + side] || 'fist';
      j.palm.scale.set(hs === 'open' ? 1.05 : 0.95, hs === 'open' ? 1.15 : 1.0, hs === 'open' ? 0.62 : 0.86);
      j.finger.visible = hs === 'point'; j.thumb.visible = hs !== 'point' || true;
      j.hand.rotation.set(hs === 'open' ? -0.25 : 0, 0, 0);
      // props
      const pr = P['prop' + side]; const want = pr && pr.key; for (const [k, m] of this.props[side]) m.visible = k === want;
      if (pr && pr.make && !this.props[side].has(want)) { const m = pr.make(); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); j.hand.add(m); this.props[side].set(want, m); }
    }
    // face texture (redrawn only when something visible changed)
    const key = [ALIAS[P.expr] || P.expr, Math.round((P.talk || 0) * 5), Math.round((P.blink || 0) * 4), Math.round((P.look || 0) * 8), Math.round((P.sweat || 0) * 4)].join('|');
    if (key !== this.faceKey) { this.faceKey = key; const g = this.faceG, fb = this.faceBox; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, FACE_PX, FACE_PX);
      const sx = FACE_PX / (2 * (fb.a + 0.01)), sy = FACE_PX / (fb.fy1 - fb.fy0); g.setTransform(sx, 0, 0, -sy, FACE_PX / 2, FACE_PX - (fb.eyeY - fb.fy0) * sy);
      paintFace(g, ch, D, P); this.faceT.needsUpdate = true; }
  }
  hide() { this.root.visible = false; }
  handWorld(side = 'R') { this.root.updateMatrixWorld(true); return this.arm[side].hand.getWorldPosition(new THREE.Vector3()).toArray(); }
  headWorld() { this.root.updateMatrixWorld(true); return this.head.localToWorld(new THREE.Vector3(0, this.D.headH * 0.5, 0)).toArray(); }
}
/** eye-line height of a figure (for camera framing): F.eyeY(ch, sit) */
export const eyeY = (ch, sit = 0) => { const D = dims(ch); return lerp(D.legLen, 0.49 * D.s, sit) + D.hipH - 0.03 + D.torsoH + D.neck + D.headH * 0.47; };
export const heightOf = (ch) => dims(ch).height;
