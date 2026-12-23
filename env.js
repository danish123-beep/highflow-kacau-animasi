// World kit: light presets + parametric builders for ANY setting (city, home, restaurant, school, forest, beach, village,
// desert, office, space...). A story composes its own world from these in buildWorld(); nothing here is tied to one story.
// All builders are deterministic (seeded), use PBR materials with procedural textures, and cast/receive shadows.
import * as THREE from './lib/three.module.js';
import { tex, rng } from './textures.js';

let C = null, scene = null;
export const init = (ctx) => { C = ctx; scene = ctx.scene; };

// ---------- light presets (a story may add its own in export const LIGHTS) ----------
// az/el: sun direction in degrees; practicals: multiplier for lamp/candle lights added with lamp()
export const LIGHTS = {
  day: { skyTop: '#2f6fd0', skyHor: '#bcd9f2', sunDisc: '#fff6e0', sunSize: 0.0006, sun: '#fff3df', sunI: 3.2, az: 35, el: 52, hemiSky: '#cfe3ff', hemiGround: '#6b6350', hemiI: 0.9, fillI: 0.35,
    fog: '#c3d8ec', fogD: 0.0016, env: 1, exposure: 1.0, sat: 1.08, contrast: 1.05, bloom: 0.35, bloomThr: 1.4, shadowTint: '#55628c', practicals: 0.2 },
  golden: { skyTop: '#3d64b0', skyHor: '#ffc58a', sunDisc: '#ffd28a', sunSize: 0.0012, sun: '#ffc27a', sunI: 3.0, az: 70, el: 12, hemiSky: '#ffd6b0', hemiGround: '#5e4a3a', hemiI: 0.7, fillI: 0.25, fillCol: '#8fa8ff',
    fog: '#f2c39a', fogD: 0.0022, env: 1, exposure: 1.05, sat: 1.12, contrast: 1.06, bloom: 0.55, bloomThr: 1.2, shadowTint: '#6b4f7a', practicals: 0.6 },
  dusk: { skyTop: '#232a66', skyHor: '#e0789a', sunDisc: '#ff9a6a', sunSize: 0.0008, sun: '#ff9a72', sunI: 1.4, az: 80, el: 4, hemiSky: '#8a7ac9', hemiGround: '#3a2f3f', hemiI: 0.8, fillI: 0.3, fillCol: '#6f86ff',
    fog: '#a0708e', fogD: 0.0026, env: 0.9, exposure: 1.1, sat: 1.1, contrast: 1.06, bloom: 0.7, bloomThr: 1.0, shadowTint: '#4a3f7a', practicals: 1 },
  night: { skyTop: '#060b24', skyHor: '#1d2c5c', sunDisc: '#dfe8ff', sunSize: 0.0004, stars: 1, sun: '#9fb6ff', sunI: 0.9, az: -40, el: 38, hemiSky: '#4a62b0', hemiGround: '#1a1a2a', hemiI: 0.6, fillI: 0.2, fillCol: '#ffb070',
    fog: '#16224a', fogD: 0.003, env: 0.6, exposure: 1.15, sat: 1.06, contrast: 1.08, bloom: 0.9, bloomThr: 0.9, shadowTint: '#2c3466', practicals: 1, cardGlow: 0.12 },
  overcast: { skyTop: '#8c98a8', skyHor: '#c9d0d8', sun: '#e6ecf2', sunI: 1.2, az: 30, el: 60, hemiSky: '#dfe6ee', hemiGround: '#5f6066', hemiI: 1.4, fillI: 0.3, shadowSoft: 8,
    fog: '#b9c1ca', fogD: 0.0035, env: 1.1, exposure: 1.05, sat: 0.98, contrast: 1.02, bloom: 0.2, bloomThr: 1.6, shadowTint: '#5c6274', practicals: 0.4 },
  /** warm interior at night: key from ceiling fixtures (the "sun" is the overhead key light), practicals carry the mood */
  indoor_warm: { skyTop: '#0b1030', skyHor: '#22305e', stars: 0.6, sun: '#ffd9a8', sunI: 1.6, az: 20, el: 70, hemiSky: '#ffd7a8', hemiGround: '#3a2618', hemiI: 0.9, fillI: 0.25, fillCol: '#ffcf9a',
    fog: '#2a1d16', fogD: 0.004, env: 0.45, exposure: 1.1, sat: 1.1, contrast: 1.07, bloom: 0.3, bloomThr: 1.4, shadowTint: '#5a3a3a', practicals: 1, shadowSoft: 4, cardGlow: 0.16 },
  indoor_day: { skyTop: '#5c8fd8', skyHor: '#d9e8f5', sunDisc: '#fff6e0', sunSize: 0.0006, sun: '#fff1da', sunI: 2.6, az: 60, el: 35, hemiSky: '#f2ecdf', hemiGround: '#6b5a48', hemiI: 0.9, fillI: 0.35,
    fog: '#e8e2d6', fogD: 0.002, env: 0.8, exposure: 1.05, sat: 1.06, contrast: 1.04, bloom: 0.35, bloomThr: 1.4, shadowTint: '#5a5a7a', practicals: 0.4 },
  // ---- toy-figure house presets (soft, warm, no ink lines; use these by default) ----
  /** interior by day: warm golden sun through the windows, soft bounce, gentle bloom */
  rumah: { skyTop: '#8fb4e0', skyHor: '#f4ead8', sunDisc: '#fff6e6', sunSize: 0.0008, sun: '#fff3e2', sunI: 2.5, az: 55, el: 34, hemiSky: '#fffaf2', hemiGround: '#b4a48e', hemiI: 2.1, fillI: 0.5, fillCol: '#f2f0ff',
    fog: '#f2ece2', fogD: 0.0015, env: 0.7, exposure: 1.12, sat: 0.9, contrast: 1.0, bloom: 0.22, bloomThr: 1.25, shadowTint: '#8a7f8c', practicals: 0.4, shadowSoft: 9, ao: 0.45, ink: 1.0, inkCol: '#33241f', inkW: 3.0, grain: 0, vig: 0.08, gain: '#fffbf5' },
  /** interior at night: warm ceiling lamp key, practicals carry the mood */
  rumah_malam: { skyTop: '#0b1030', skyHor: '#1c2a55', stars: 0.6, sun: '#ffcf95', sunI: 1.9, az: 25, el: 72, hemiSky: '#ffd6a8', hemiGround: '#3a2a20', hemiI: 0.95, fillI: 0.3, fillCol: '#ffcf9a',
    fog: '#2a1d16', fogD: 0.003, env: 0.4, exposure: 1.12, sat: 1.04, contrast: 1.04, bloom: 0.55, bloomThr: 1.0, shadowTint: '#5a3a3a', practicals: 1, shadowSoft: 5, ao: 0.6, ink: 1.0, inkCol: '#33241f', inkW: 3.0, grain: 0, vig: 0.14 },
  /** school / office by day: brighter, cooler fill, soft window light */
  sekolah: { skyTop: '#6f9ee0', skyHor: '#e8f0f8', sunDisc: '#fff6e0', sunSize: 0.0006, sun: '#fff0d8', sunI: 2.8, az: 40, el: 40, hemiSky: '#fbf8f2', hemiGround: '#a8a294', hemiI: 2.0, fillI: 0.5,
    fog: '#eeece6', fogD: 0.0015, env: 0.8, exposure: 1.12, sat: 0.92, contrast: 1.0, bloom: 0.22, bloomThr: 1.25, shadowTint: '#80808f', practicals: 0.4, shadowSoft: 9, ao: 0.6, ink: 1.0, inkCol: '#33241f', inkW: 3.0, grain: 0, vig: 0.01, gain: '#fffaf2' },
  /** outdoors late afternoon: long golden light, the signature warm look */
  sore: { skyTop: '#5a86c8', skyHor: '#ffd29a', sunDisc: '#ffe0a0', sunSize: 0.0012, sun: '#ffcf8a', sunI: 3.4, az: 65, el: 16, hemiSky: '#ffe0c0', hemiGround: '#6a5040', hemiI: 1.0, fillI: 0.35, fillCol: '#a8c0ff',
    fog: '#f2d2a8', fogD: 0.002, env: 0.9, exposure: 1.06, sat: 1.04, contrast: 1.03, bloom: 0.6, bloomThr: 1.0, shadowTint: '#6b4f6a', practicals: 0.6, shadowSoft: 5, ao: 0.55, ink: 1.0, inkCol: '#33241f', inkW: 3.0, grain: 0, vig: 0.12 },
  /** outdoors midday */
  siang: { skyTop: '#3f7fd6', skyHor: '#cfe4f6', sunDisc: '#fff6e0', sunSize: 0.0006, sun: '#fff3df', sunI: 3.0, az: 35, el: 55, hemiSky: '#dbe9ff', hemiGround: '#7a6a55', hemiI: 1.15, fillI: 0.4,
    fog: '#cfe0f0', fogD: 0.0015, env: 1, exposure: 1.02, sat: 1.02, contrast: 1.03, bloom: 0.3, bloomThr: 1.3, shadowTint: '#5a6290', practicals: 0.2, shadowSoft: 5, ao: 0.5, ink: 1.0, inkCol: '#33241f', inkW: 3.0, grain: 0, vig: 0.01 },
  /** outdoors at night: blue moonlight + warm practicals (street lamps, porch lights) */
  malam: { skyTop: '#0a1440', skyHor: '#2a3a70', sunDisc: '#dfe8ff', sunSize: 0.0004, stars: 1, sun: '#a8bcff', sunI: 1.1, az: -40, el: 40, hemiSky: '#5a70c0', hemiGround: '#2a2430', hemiI: 0.85, fillI: 0.25, fillCol: '#ffb070',
    fog: '#1a2650', fogD: 0.0025, env: 0.55, exposure: 1.18, sat: 1.05, contrast: 1.04, bloom: 0.8, bloomThr: 0.9, shadowTint: '#2c3466', practicals: 1.2, shadowSoft: 4, ao: 0.55, ink: 1.0, inkCol: '#33241f', inkW: 3.0, grain: 0, vig: 0.01 },
  /** rain / grey evening: flat blue light, wet ground reads darker */
  hujan: { skyTop: '#46506a', skyHor: '#7a86a0', sun: '#c8d2e6', sunI: 1.0, az: 30, el: 60, hemiSky: '#9aa6c0', hemiGround: '#3a3c48', hemiI: 1.3, fillI: 0.3, shadowSoft: 10,
    fog: '#5a6480', fogD: 0.006, env: 0.9, exposure: 1.1, sat: 0.92, contrast: 1.02, bloom: 0.5, bloomThr: 1.0, shadowTint: '#3a4258', practicals: 1, ao: 0.55, ink: 1.0, inkCol: '#33241f', inkW: 3.0, grain: 0, vig: 0.01 },
  studio: { skyTop: '#22252d', skyHor: '#3a3e48', sun: '#ffffff', sunI: 2.4, az: 45, el: 50, hemiSky: '#ffffff', hemiGround: '#30323a', hemiI: 0.8, fillI: 0.6,
    fog: '#2a2d35', fogD: 0.001, env: 0.8, exposure: 1.0, sat: 1.05, contrast: 1.05, bloom: 0.4, bloomThr: 1.3, shadowTint: '#4a4e66', practicals: 1 },
};

// ---------- materials ----------
const matCache = new Map();
/** PBR material from a procedural texture. tile = metres per texture tile (only used by builders that set world UVs) */
export const mat = (kind, o = {}) => {
  const key = kind + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  const { color, rough, metal, bump, size, emissive, emissiveI, side, transparent, opacity, env, tile, ...p } = o;
  const t = kind === 'flat' ? {} : tex(kind, { size: size || 512, bump: bump ?? 0.5, ...p, ...(color ? { color } : {}) });
  // grainy normal maps + low roughness sparkle and crawl in motion (specular aliasing): keep textured surfaces >= 0.5 rough
  const r0 = rough ?? 1, rr = (kind === 'flat' || kind === 'metal' || kind === 'water' || kind === 'marble' || kind === 'tiles') ? r0 : Math.max(r0, 0.55);
  const m = new THREE.MeshStandardMaterial({ ...t, roughness: rr, metalness: metal ?? 0, side: side ?? THREE.FrontSide });
  if (kind === 'flat') m.color.set(color || '#888888');
  if (emissive) { m.emissive.set(emissive); m.emissiveIntensity = emissiveI ?? 1; }
  if (transparent) { m.transparent = true; m.opacity = opacity ?? 0.5; m.depthWrite = false; }
  matCache.set(key, m); return m;
};
export const flat = (color, o = {}) => mat('flat', { color, rough: 0.7, ...o });
export const glow = (color, i = 3) => { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(i); m.toneMapped = false; return m; };
export const glass = (tint = '#bfd6e6', o = {}) => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: o.opacity ?? 0.22, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });

// ---------- geometry helpers ----------
/** box with UVs scaled so the texture repeats every `tile` metres on every face (no stretching) */
export const tbox = (w, h, d, tile = 2) => {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
};
export const tplane = (w, h, tile = 2) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile); return g; };
/** rounded box (furniture, cars, cushions) */
export const rbox = (w, h, d, r = 0.05, seg = 3) => {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3();
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new THREE.Vector3(THREE.MathUtils.clamp(v.x, -hw, hw), THREE.MathUtils.clamp(v.y, -hh, hh), THREE.MathUtils.clamp(v.z, -hd, hd));
    const n = v.clone().sub(c); if (n.lengthSq() > 0) n.normalize().multiplyScalar(r); p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z); }
  g.computeVertexNormals(); return g;
};
/** add a mesh: add(geo, mat, x, y, z, {parent, rot:[x,y,z], s, cast, receive, noink, name}) */
export const add = (geo, m, x = 0, y = 0, z = 0, o = {}) => {
  const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); if (o.rot) me.rotation.set(...o.rot); if (o.s) (typeof o.s === 'number' ? me.scale.setScalar(o.s) : me.scale.set(...o.s));
  me.castShadow = o.cast ?? true; me.receiveShadow = o.receive ?? true; if (o.noink) me.userData.noink = true; if (o.name) me.name = o.name;
  (o.parent || scene).add(me); return me;
};
export const group = (x = 0, y = 0, z = 0, ry = 0, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (parent || scene).add(g); return g; };
/** a real light; its base intensity is scaled by the active preset's `practicals` */
export const light = (kind, color, intensity, x, y, z, o = {}) => lightFn(kind, color, intensity, x, y, z, o);
const lightFn = (kind, color, intensity, x, y, z, o = {}) => {
  const l = kind === 'spot' ? new THREE.SpotLight(color, intensity, o.dist ?? 20, o.angle ?? 0.7, o.pen ?? 0.6, 2) : new THREE.PointLight(color, intensity, o.dist ?? 14, 2);
  l.position.set(x, y, z); l.userData.base = intensity; if (o.shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; }
  if (kind === 'spot') { l.target.position.set(...(o.target || [x, 0, z])); scene.add(l.target); }
  (o.parent || scene).add(l); C.lights.push(l); return l;
};

// ---------- ground & landscape ----------
/** big ground plane. kind: grass | dirt | sand | concrete | asphalt | tiles | planks | rock ... */
export const ground = ({ kind = 'grass', size = 600, tile = 4, y = 0, color, x = 0, z = 0 } = {}) =>
  add(tplane(size, size, tile), mat(kind, { repeat: [1, 1], ...(color ? { color } : {}), size: 1024 }), x, y, z, { rot: [-Math.PI / 2, 0, 0], cast: false });
/** rolling hills / mountains on the horizon (never in the play area) */
export const horizon = ({ radius = 260, count = 18, color = '#5f8a3c', mountains = true, snow = false, seed = 3 } = {}) => {
  const r = rng(seed), g = group(); const hm = mat('grass', { color, size: 256, repeat: [8, 8] }), mm = mat('rock', { color: '#7d8796', size: 256, repeat: [4, 4] });
  for (let i = 0; i < count; i++) { const a = r() * Math.PI * 2, d = radius + r() * radius * 0.6, s = 30 + r() * 40; add(new THREE.SphereGeometry(s, 24, 12), hm, Math.cos(a) * d, -s * 0.55, Math.sin(a) * d, { parent: g, s: [1.4, 0.55 + r() * 0.3, 1.2], cast: false }); }
  if (mountains) for (let i = 0; i < 12; i++) { const a = r() * Math.PI * 2, d = radius * 2.4 + r() * 200, h = 120 + r() * 160, rr = 120 + r() * 90;
    add(new THREE.ConeGeometry(rr, h, 9), mm, Math.cos(a) * d, h / 2 - 10, Math.sin(a) * d, { parent: g, cast: false });
    if (snow) add(new THREE.ConeGeometry(rr * 0.32, h * 0.3, 9), flat('#f2f5fa'), Math.cos(a) * d, h * 0.86 - 10, Math.sin(a) * d, { parent: g, cast: false }); }
  return g;
};
/** road along z (or x with dir:'x') with sidewalks + curbs; lane paint is inside the asphalt texture */
export const road = ({ x = 0, z = 0, len = 200, width = 8, walk = 3, dir = 'z', lines = 'center' } = {}) => {
  const g = group(x, 0, z, dir === 'x' ? Math.PI / 2 : 0);
  add(new THREE.PlaneGeometry(width, len), mat('asphalt', { lines, size: 1024, repeat: [1, len / width / 2] }), 0, 0.005, 0, { parent: g, rot: [-Math.PI / 2, 0, 0], cast: false });
  for (const s of [-1, 1]) { add(tbox(walk, 0.16, len, 2), mat('tiles', { color: '#b9b4aa', grout: '#8d887f', n: 4, size: 512 }), s * (width / 2 + walk / 2), 0.08, 0, { parent: g, cast: false });
    add(tbox(0.18, 0.18, len, 1), mat('concrete', { color: '#a6a39c' }), s * (width / 2 + 0.09), 0.09, 0, { parent: g }); }
  return g;
};

// ---------- architecture ----------
/** city building block. facade lit = fraction of lit windows (night), floors*storey tall */
export const building = ({ x = 0, z = 0, w = 12, d = 12, floors = 6, storey = 3.2, color = '#8d8f94', lit = 0.45, ry = 0, seed = 1, roof = true, cast = true } = {}) => {
  const h = floors * storey, g = group(x, 0, z, ry);
  const fm = mat('facade', { color, lit, cols: 4, rows: 4, seed, size: 512 }); fm.emissiveMap = fm.map; fm.emissive = new THREE.Color('#ffffff'); fm.emissiveIntensity = 0;
  fm.userData.nightGlow = true;
  const geo = tbox(w, h, d, storey * 4); add(geo, fm, 0, h / 2, 0, { parent: g, cast });
  if (roof) add(tbox(w + 0.4, 0.5, d + 0.4, 2), mat('concrete', { color: '#77777a' }), 0, h + 0.25, 0, { parent: g, cast });
  g.userData.h = h; return g;
};
/** skyline of buildings around a centre (backgrounds, views through windows) */
export const skyline = ({ cx = 0, cz = 0, r0 = 60, r1 = 180, count = 40, lit = 0.5, seed = 5, palette = ['#8d8f94', '#a39a8c', '#6f7a86', '#9c8e80', '#5f6670'] } = {}) => {
  const r = rng(seed), g = group();
  for (let i = 0; i < count; i++) { const a = r() * Math.PI * 2, d = r0 + r() * (r1 - r0), w = 10 + r() * 14;
    const b = building({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, w, d: w * (0.7 + r() * 0.6), floors: 4 + Math.floor(r() * 18), color: palette[i % palette.length], lit, seed: i + 1, ry: r() * 0.4, cast: false }); g.add(b); } // background: never shadows the set
  return g;
};
/** gable-roof house */
export const house = ({ x = 0, z = 0, w = 8, d = 7, h = 5.5, ry = 0, wall = '#e8dcc8', roof = '#a8553a', seed = 2 } = {}) => {
  const g = group(x, 0, z, ry);
  add(tbox(w, h, d, 2), mat('plaster', { color: wall, seed }), 0, h / 2, 0, { parent: g });
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.4, 0); sh.lineTo(w / 2 + 0.4, 0); sh.lineTo(0, w * 0.38); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.8, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.8) / 2);
  add(rg, [mat('plaster', { color: wall, seed }), mat('rooftiles', { color: roof, repeat: [0.25, 0.25] })], 0, h, 0, { parent: g });
  for (const s of [-1, 1]) window_({ parent: g, x: s * w * 0.25, y: h * 0.55, z: d / 2 + 0.02, w: 1.2, h: 1.3 });
  add(rbox(1.1, 2.1, 0.1, 0.03), flat('#5a3a24'), 0, 1.05, d / 2 + 0.05, { parent: g });
  return g;
};
/** framed window with glass; lit:true glows warm from inside */
export const window_ = ({ parent, x = 0, y = 1.5, z = 0, w = 1.2, h = 1.4, ry = 0, lit = false, frame = '#f2efe8' } = {}) => {
  const g = group(x, y, z, ry, parent);
  const fm = flat(frame, { rough: 0.5 });
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.08, h + 0.16, 0.1), fm, s * w / 2, 0, 0, { parent: g }); add(new THREE.BoxGeometry(w + 0.16, 0.08, 0.1), fm, 0, s * h / 2, 0, { parent: g }); }
  add(new THREE.BoxGeometry(0.05, h, 0.06), fm, 0, 0, 0, { parent: g });
  add(new THREE.PlaneGeometry(w, h), lit ? glow('#ffcf87', 1.6) : glass(), 0, 0, -0.01, { parent: g, cast: false, noink: true });
  return g;
};
/** interior room. openings: [{wall:'n'|'s'|'e'|'w', at: centre along wall (m), w, h, sill, glass:true, door:false}]
 *  cut: walls left out so the camera can see in (e.g. ['s']). floor/wall/ceiling = {kind, ...texture opts} */
export const room = ({ x = 0, z = 0, w = 10, d = 8, h = 3.2, floor = { kind: 'planks' }, wall = { kind: 'plaster', color: '#efe6d6' }, ceiling = { kind: 'plaster', color: '#f4efe6' },
  openings = [], cut = [], wainscot = null, t = 0.2 } = {}) => {
  const g = group(x, 0, z);
  const fk = floor.kind, wk = wall.kind; const { kind: _a, ...fo } = floor, { kind: _b, ...wo } = wall, { kind: _c, ...co } = ceiling;
  add(tplane(w, d, fo.tile || 2), mat(fk, { size: 1024, ...fo }), 0, 0.002, 0, { parent: g, rot: [-Math.PI / 2, 0, 0], cast: false });
  add(tplane(w, d, 3), mat(ceiling.kind, co), 0, h, 0, { parent: g, rot: [Math.PI / 2, 0, 0], cast: false });
  const wm = mat(wk, { size: 512, ...wo }), wsm = wainscot ? mat(wainscot.kind || 'wood', wainscot) : null;
  const walls = { n: [0, -d / 2, w, 0], s: [0, d / 2, w, Math.PI], e: [w / 2, 0, d, -Math.PI / 2], w: [-w / 2, 0, d, Math.PI / 2] };
  for (const [k, [cx, cz, len, ry]] of Object.entries(walls)) {
    if (cut.includes(k)) continue;
    const wg = group(cx, 0, cz, ry, g), ops = openings.filter((o) => o.wall === k).sort((a, b) => a.at - b.at);
    // split the wall into solid pieces around the openings
    let u = -len / 2; const piece = (u0, u1, y0, y1) => { if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return; add(tbox(u1 - u0, y1 - y0, t, 2), wm, (u0 + u1) / 2, (y0 + y1) / 2, -t / 2 * 0 + t / 2, { parent: wg }); };
    for (const o of ops) { const a = o.at - o.w / 2, b = o.at + o.w / 2, sill = o.door ? 0 : (o.sill ?? 0.9), top = sill + o.h;
      piece(u, a, 0, h); piece(a, b, 0, sill); piece(a, b, top, h);
      if (!o.door && o.glass !== false) window_({ parent: wg, x: o.at, y: sill + o.h / 2, z: t / 2, w: o.w, h: o.h, frame: o.frame || '#f4f1ea' });
      u = b; }
    piece(u, len / 2, 0, h);
    if (wsm) { add(tbox(len, 1.0, 0.04, 1), wsm, 0, 0.5, -0.02 + t + 0.02, { parent: wg }); add(tbox(len, 0.05, 0.07, 1), wsm, 0, 1.0, t + 0.025, { parent: wg }); } // + chair-rail cap: a clean solid line instead of a 2 cm ledge that inks as dashes
    add(tbox(len, 0.12, 0.03, 1), flat('#f6f2ea', { rough: 0.5 }), 0, 0.06, t + 0.015, { parent: wg }); // skirting board
  }
  g.userData = { w, d, h }; return g;
};

// ---------- nature ----------
const leafMat = (color) => mat('leaves', { color, size: 256, repeat: [2, 2], rough: 0.85 });
/** displaced blob mesh (tree crowns, bushes, rocks) */
const lumpy = (r, detail, amp, seed) => { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3(), R = rng(seed);
  const ph = [R() * 10, R() * 10, R() * 10]; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 2.1 + ph[0]) * Math.sin(v.y * 2.7 + ph[1]) * Math.sin(v.z * 2.3 + ph[2]);
    v.multiplyScalar(1 + amp * n); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
export const tree = ({ x = 0, z = 0, h = 7, kind = 'broad', color = '#4c7a2c', seed = 1, y = 0 } = {}) => {
  const r = rng(seed), g = group(x, y, z, r() * 6.28), bark = mat('bark', { repeat: [1, 2] });
  if (kind === 'pine') { add(new THREE.CylinderGeometry(0.15, 0.3, h * 0.35, 8), bark, 0, h * 0.17, 0, { parent: g });
    for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(h * (0.3 - i * 0.055), h * 0.32, 9), leafMat(color), 0, h * (0.32 + i * 0.17), 0, { parent: g }); return g; }
  if (kind === 'palm') { const segs = 8; let px = 0, py = 0; for (let i = 0; i < segs; i++) { const nx = px + 0.12 * i * 0.15, ny = py + h / segs; add(new THREE.CylinderGeometry(0.17, 0.2, h / segs + 0.05, 8), bark, (px + nx) / 2, (py + ny) / 2, 0, { parent: g, rot: [0, 0, -0.05 * i] }); px = nx; py = ny; }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const f = add(new THREE.ConeGeometry(0.5, 3.6, 4), leafMat('#4f8a2a'), px + Math.cos(a) * 1.4, py - 0.3, Math.sin(a) * 1.4, { parent: g }); f.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); f.scale.set(1, 1, 0.2); } return g; }
  add(new THREE.CylinderGeometry(0.16 * h / 7, 0.32 * h / 7, h * 0.55, 10), bark, 0, h * 0.27, 0, { parent: g });
  for (let i = 0; i < 3; i++) { const a = r() * 6.28; add(new THREE.CylinderGeometry(0.06, 0.12, h * 0.3, 6), bark, Math.cos(a) * 0.4, h * 0.55, Math.sin(a) * 0.4, { parent: g, rot: [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7] }); }
  const n = 5 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), rr = h * (0.12 + r() * 0.1);
    add(lumpy(h * (0.16 + r() * 0.08), 3, 0.18, seed * 10 + i), leafMat(color), Math.cos(a) * rr, h * (0.66 + r() * 0.2), Math.sin(a) * rr, { parent: g }); }
  add(lumpy(h * 0.22, 3, 0.15, seed * 7), leafMat(color), 0, h * 0.86, 0, { parent: g });
  return g;
};
export const bush = ({ x = 0, z = 0, s = 1, color = '#4f7d2c', seed = 1, y = 0 } = {}) => { const g = group(x, y, z); const r = rng(seed);
  for (let i = 0; i < 3; i++) add(lumpy(0.6 * s * (0.8 + r() * 0.4), 2, 0.2, seed * 5 + i), leafMat(color), (r() - 0.5) * s, 0.4 * s, (r() - 0.5) * s * 0.8, { parent: g, s: [1, 0.75, 1] }); return g; };
export const rock = ({ x = 0, z = 0, s = 1, color = '#8a8580', seed = 1, y = 0 } = {}) => add(lumpy(s, 2, 0.25, seed), mat('rock', { color, repeat: [1, 1] }), x, y + s * 0.3, z, { s: [1.2, 0.7, 1] });
/** instanced grass tufts (crossed alpha cards) over a rectangle; never inked (no shimmer) */
export const grassField = ({ x = 0, z = 0, w = 40, d = 40, count = 3000, h = 0.35, color = '#5c8a34', seed = 4, avoid = null } = {}) => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const gg = c.getContext('2d'); const R = rng(seed);
  for (let i = 0; i < 26; i++) { const bx = 10 + R() * 108, lean = (R() - 0.5) * 30; gg.strokeStyle = `hsl(${95 + R() * 20},${45 + R() * 20}%,${25 + R() * 22}%)`; gg.lineWidth = 2 + R() * 2; gg.beginPath(); gg.moveTo(bx, 128); gg.quadraticCurveTo(bx + lean * 0.3, 70, bx + lean, 20 + R() * 40); gg.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, color }); const geo = new THREE.PlaneGeometry(0.6, h); geo.translate(0, h / 2, 0);
  const im = new THREE.InstancedMesh(geo, m, count * 2); const o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < count; i++) { const px = x + (R() - 0.5) * w, pz = z + (R() - 0.5) * d; if (avoid && avoid(px, pz)) { R(); R(); continue; } const s = 0.7 + R() * 0.6, a = R() * 3.14;
    for (const da of [0, Math.PI / 2]) { o.position.set(px, 0, pz); o.rotation.set(0, a + da, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } }
  im.count = k; im.castShadow = false; im.receiveShadow = true; im.userData.noink = true; scene.add(im); return im;
};
/** water surface (sea, lake, pool). call water.update(f) from worldAt for moving ripples */
export const water = ({ x = 0, z = 0, w = 200, d = 200, y = 0, color = '#1f5a78' } = {}) => {
  const t = tex('water', { size: 512, repeat: [w / 8, d / 8] });
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.1, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 1.6 });
  const me = add(new THREE.PlaneGeometry(w, d), m, x, y, z, { rot: [-Math.PI / 2, 0, 0], cast: false }); me.userData.noink = true; me.userData.env = 1.6;
  me.update = (f) => { t.normalMap.offset.set(f * 0.0008, f * 0.0013); }; return me;
};

// ---------- furniture & props (sizes in metres, origin on the floor) ----------
export const table = ({ x = 0, z = 0, w = 1.2, d = 0.8, h = 0.75, round = false, cloth = null, wood = '#6a4228', ry = 0, parent } = {}) => {
  const g = group(x, 0, z, ry, parent), wm = mat('wood', { color: wood, repeat: [1, 1], rough: 0.45 });
  if (round) { if (cloth) { add(new THREE.CylinderGeometry(w / 2 + 0.05, w / 2 + 0.22, h - 0.05, 40, 1, true), mat('fabric', { color: cloth, repeat: [3, 1] , side: THREE.DoubleSide }), 0, h / 2 + 0.02, 0, { parent: g }); add(new THREE.CylinderGeometry(w / 2 + 0.05, w / 2 + 0.05, 0.02, 40), mat('fabric', { color: cloth, repeat: [2, 2] }), 0, h, 0, { parent: g }); }
    else { add(new THREE.CylinderGeometry(w / 2, w / 2, 0.04, 40), wm, 0, h, 0, { parent: g }); add(new THREE.CylinderGeometry(0.05, 0.05, h, 12), wm, 0, h / 2, 0, { parent: g }); add(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 24), wm, 0, 0.015, 0, { parent: g }); } }
  else { add(rbox(w, 0.05, d, 0.015), wm, 0, h, 0, { parent: g }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.06, h, 0.06), wm, sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06), { parent: g });
    if (cloth) add(tbox(w + 0.06, 0.012, d + 0.06, 1), mat('fabric', { color: cloth }), 0, h + 0.03, 0, { parent: g }); }
  g.userData.top = h + 0.04; return g;
};
export const chair = ({ x = 0, z = 0, ry = 0, color = '#5a3524', seat = '#7a2630', parent } = {}) => {
  const g = group(x, 0, z, ry, parent), wm = mat('wood', { color, rough: 0.5 });
  add(rbox(0.45, 0.06, 0.45, 0.02), mat('fabric', { color: seat }), 0, 0.46, 0, { parent: g });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.04, 0.46, 0.04), wm, sx * 0.19, 0.23, sz * 0.19, { parent: g });
  add(rbox(0.42, 0.5, 0.04, 0.015), wm, 0, 0.76, -0.2, { parent: g }); return g;
};
export const sofa = ({ x = 0, z = 0, w = 2, ry = 0, color = '#4a5a7a', parent } = {}) => { const g = group(x, 0, z, ry, parent), m = mat('fabric', { color, weave: 64 });
  add(rbox(w, 0.42, 0.9, 0.08), m, 0, 0.21, 0, { parent: g }); add(rbox(w, 0.5, 0.22, 0.08), m, 0, 0.62, -0.34, { parent: g });
  for (const s of [-1, 1]) add(rbox(0.22, 0.62, 0.9, 0.08), m, s * (w / 2 - 0.11), 0.31, 0, { parent: g });
  for (let i = 0; i < 2; i++) add(rbox(w / 2 - 0.25, 0.16, 0.66, 0.06), m, (i - 0.5) * (w / 2 - 0.2), 0.5, 0.08, { parent: g }); return g; };
export const counter = ({ x = 0, z = 0, w = 4, d = 0.7, h = 1.05, ry = 0, top = 'marble', body = '#3a2a22', parent } = {}) => { const g = group(x, 0, z, ry, parent);
  add(tbox(w, h - 0.05, d, 1), mat('wood', { color: body, rough: 0.5 }), 0, (h - 0.05) / 2, 0, { parent: g }); add(tbox(w + 0.1, 0.05, d + 0.1, 1.5), mat(top, { rough: 0.2 }), 0, h - 0.025, 0, { parent: g });
  g.userData.top = h; return g; };
export const shelf = ({ x = 0, z = 0, w = 1.6, h = 2, ry = 0, color = '#6a4228', items = true, seed = 3, parent } = {}) => { const g = group(x, 0, z, ry, parent), wm = mat('wood', { color }); const r = rng(seed);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, h, 0.35), wm, s * w / 2, h / 2, 0, { parent: g });
  for (let k = 0; k <= 4; k++) { const y = 0.05 + k * (h - 0.1) / 4; add(new THREE.BoxGeometry(w, 0.03, 0.35), wm, 0, y, 0, { parent: g });
    if (items && k < 4) { let u = -w / 2 + 0.06; while (u < w / 2 - 0.12) { const bw = 0.03 + r() * 0.05, bh = 0.2 + r() * 0.15; if (r() < 0.8) add(new THREE.BoxGeometry(bw, bh, 0.22), flat(['#8a2a2a', '#2a4a7a', '#c9a24a', '#3a6a3a', '#ddd2bb'][Math.floor(r() * 5)]), u + bw / 2, y + bh / 2 + 0.015, 0, { parent: g }); u += bw + 0.005; } } }
  return g; };
/** lamps that really light the scene. kind: pendant | chandelier | floor | table | street | candle */
export const lamp = ({ x = 0, y = 0, z = 0, kind = 'pendant', color = '#ffc98a', power = 30, dist = 12, shadow = false, parent } = {}) => {
  const light = (...a) => (power > 0 ? lightFn(...a) : null); // power 0 = glow only, no real light (cheaper)
  const g = group(x, y, z, 0, parent), metal = mat('metal', { color: '#b08a4a', rough: 0.35, metal: 0.9 });
  if (kind === 'pendant') { add(new THREE.CylinderGeometry(0.01, 0.01, 1, 6), flat('#222'), 0, 0.5, 0, { parent: g }); add(new THREE.ConeGeometry(0.28, 0.25, 24, 1, true), mat('metal', { color: '#1f2a24', rough: 0.4, metal: 0.6, side: THREE.DoubleSide }), 0, 0, 0, { parent: g }); add(new THREE.SphereGeometry(0.08, 12, 8), glow(color, 4), 0, -0.08, 0, { parent: g, cast: false }); light('point', color, power, x, y - 0.25, z, { dist, shadow }); }
  if (kind === 'chandelier') { add(new THREE.TorusGeometry(0.55, 0.03, 8, 32), metal, 0, 0, 0, { parent: g, rot: [Math.PI / 2, 0, 0] }); add(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 6), metal, 0, 0.6, 0, { parent: g });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; add(new THREE.SphereGeometry(0.06, 10, 8), glow(color, 5), Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55, { parent: g, cast: false }); }
    light('point', color, power, x, y - 0.2, z, { dist, shadow }); }
  if (kind === 'floor' || kind === 'table') { const hh = kind === 'floor' ? 1.6 : 0.45; add(new THREE.CylinderGeometry(0.015, 0.02, hh, 8), metal, 0, hh / 2, 0, { parent: g }); add(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 24, 1, true), mat('fabric', { color: '#f2e6cc', side: THREE.DoubleSide }), 0, hh, 0, { parent: g, cast: false }); add(new THREE.SphereGeometry(0.06, 8, 8), glow(color, 3), 0, hh - 0.02, 0, { parent: g, cast: false }); light('point', color, power, x, y + hh, z, { dist }); }
  if (kind === 'street') { add(new THREE.CylinderGeometry(0.07, 0.1, 5, 10), mat('metal', { color: '#2a2d33', rough: 0.5, metal: 0.7 }), 0, 2.5, 0, { parent: g }); add(new THREE.BoxGeometry(0.4, 0.5, 0.4), mat('metal', { color: '#2a2d33', metal: 0.7 }), 0, 5.1, 0, { parent: g }); add(new THREE.BoxGeometry(0.3, 0.35, 0.3), glow(color, 4), 0, 5.05, 0, { parent: g, cast: false }); light('point', color, power, x, y + 4.9, z, { dist }); }
  if (kind === 'candle') { add(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12), flat('#f2ead8'), 0, 0.07, 0, { parent: g }); const fl = add(new THREE.SphereGeometry(0.012, 8, 6), glow('#ffb347', 6), 0, 0.16, 0, { parent: g, cast: false, s: [1, 2, 1] }); fl.userData.flame = true; g.userData.l = light('point', '#ffb050', power, x, y + 0.2, z, { dist }); }
  return g;
};
export const plant = ({ x = 0, z = 0, s = 1, pot = '#b8643a', seed = 2, parent } = {}) => { const g = group(x, 0, z, 0, parent);
  add(new THREE.CylinderGeometry(0.22 * s, 0.16 * s, 0.4 * s, 20), mat('plaster', { color: pot }), 0, 0.2 * s, 0, { parent: g }); const r = rng(seed);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28; const l = add(new THREE.SphereGeometry(0.2 * s, 10, 8), leafMat('#3f7a33'), Math.cos(a) * 0.15 * s, (0.6 + r() * 0.5) * s, Math.sin(a) * 0.15 * s, { parent: g, s: [0.5, 1.4, 0.18] }); l.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6); }
  return g; };
export const car = ({ x = 0, z = 0, ry = 0, color = '#b8282b', parent } = {}) => { const g = group(x, 0, z, ry, parent);
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 });
  add(rbox(1.8, 0.7, 4.3, 0.2), paint, 0, 0.65, 0, { parent: g }); add(rbox(1.6, 0.6, 2.2, 0.2), paint, 0, 1.25, -0.2, { parent: g }); add(rbox(1.62, 0.48, 2.0, 0.15), glass('#25303a', { opacity: 0.7 }), 0, 1.27, -0.2, { parent: g, cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 20), flat('#151515', { rough: 0.8 }), sx * 0.85, 0.34, sz * 1.35, { parent: g, rot: [0, 0, Math.PI / 2] });
  for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(0.35, 0.12, 0.05), glow('#fff4d8', 2), sx * 0.6, 0.72, 2.16, { parent: g, cast: false }); add(new THREE.BoxGeometry(0.35, 0.1, 0.05), glow('#ff2a2a', 1.5), sx * 0.6, 0.75, -2.16, { parent: g, cast: false }); }
  return g; };
// small tabletop props
export const cup = ({ x = 0, y = 0, z = 0, color = '#f4f1ea', coffee = true, s = 1, parent } = {}) => { const g = group(x, y, z, 0, parent); const cer = flat(color, { rough: 0.25 });
  add(new THREE.CylinderGeometry(0.045 * s, 0.035 * s, 0.07 * s, 24, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.25, side: THREE.DoubleSide }), 0, 0.035 * s, 0, { parent: g });
  add(new THREE.CylinderGeometry(0.035 * s, 0.035 * s, 0.004, 24), cer, 0, 0.002, 0, { parent: g });
  add(new THREE.TorusGeometry(0.022 * s, 0.006 * s, 8, 16, Math.PI), cer, 0.05 * s, 0.035 * s, 0, { parent: g, rot: [0, 0, -Math.PI / 2] });
  add(new THREE.CylinderGeometry(0.08 * s, 0.07 * s, 0.008, 28), cer, 0, 0.0, 0, { parent: g });
  if (coffee) { const cm = new THREE.MeshStandardMaterial({ color: '#2a160c', roughness: 0.1 }); add(new THREE.CircleGeometry(0.042 * s, 24), cm, 0, 0.058 * s, 0, { parent: g, rot: [-Math.PI / 2, 0, 0], cast: false }); }
  return g; };
export const wineglass = ({ x = 0, y = 0, z = 0, wine = '#6a0f1e', parent } = {}) => { const g = group(x, y, z, 0, parent), gm = glass('#e8f0f4', { opacity: 0.25 });
  add(new THREE.CylinderGeometry(0.035, 0.005, 0.09, 16, 1, true), gm, 0, 0.17, 0, { parent: g, cast: false }); add(new THREE.CylinderGeometry(0.004, 0.004, 0.11, 8), gm, 0, 0.07, 0, { parent: g, cast: false }); add(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 16), gm, 0, 0.002, 0, { parent: g, cast: false });
  if (wine) add(new THREE.CylinderGeometry(0.022, 0.006, 0.04, 16), new THREE.MeshStandardMaterial({ color: wine, roughness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.15, 0, { parent: g, cast: false }); return g; };
export const plate = ({ x = 0, y = 0, z = 0, s = 1, parent } = {}) => add(new THREE.CylinderGeometry(0.13 * s, 0.1 * s, 0.015, 32), flat('#f7f5f0', { rough: 0.2 }), x, y + 0.008, z, { parent });
export const jar = ({ x = 0, y = 0, z = 0, label = null, fill = '#f3f3f0', parent } = {}) => { const g = group(x, y, z, 0, parent);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 24), glass('#dfeaf0', { opacity: 0.3 }), 0, 0.08, 0, { parent: g, cast: false }); add(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 24), mat('sand', { color: fill, repeat: [1, 1] }), 0, 0.065, 0, { parent: g });
  add(new THREE.CylinderGeometry(0.063, 0.063, 0.03, 24), mat('metal', { color: '#c9c9c9', metal: 0.9, rough: 0.3 }), 0, 0.175, 0, { parent: g });
  if (label) add(new THREE.CylinderGeometry(0.0615, 0.0615, 0.06, 24, 1, true, -0.8, 1.6), signMat(label, { w: 256, h: 96, bg: '#f4efe2', fg: '#2a1a12', font: 'Fredoka', size: 46 }), 0, 0.08, 0, { parent: g, cast: false });
  return g; };
/** canvas text material (signs, labels, posters). Uses bundled fonts (Fredoka, Luckiest Guy, Bangers) */
export const signMat = (text, { w = 512, h = 160, bg = '#f2d43c', fg = '#151515', font = 'Fredoka', size = 72, border = null } = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = border; g.lineWidth = h * 0.08; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08); }
  const paint = () => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08); g.fillStyle = fg; g.font = `700 ${size}px "${font}"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + size * 0.05); t.needsUpdate = true; };
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; paint(); document.fonts?.ready.then(paint);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
};
export const sign = ({ x = 0, y = 2, z = 0, ry = 0, text = 'TOKO', w = 2, h = 0.6, parent, ...o } = {}) => add(new THREE.BoxGeometry(w, h, 0.06), [flat('#333'), flat('#333'), flat('#333'), flat('#333'), signMat(text, o), flat('#333')], x, y, z, { parent, rot: [0, ry, 0] });
/** framed picture with a painted landscape */
export const picture = ({ x = 0, y = 1.6, z = 0, ry = 0, w = 0.9, h = 0.7, seed = 3, parent } = {}) => { const g = group(x, y, z, ry, parent);
  const c = document.createElement('canvas'); c.width = 256; c.height = 200; const p = c.getContext('2d'); const R = rng(seed); const sky = p.createLinearGradient(0, 0, 0, 200); sky.addColorStop(0, '#6f9ad6'); sky.addColorStop(1, '#f2d6a8'); p.fillStyle = sky; p.fillRect(0, 0, 256, 200);
  for (let k = 0; k < 3; k++) { p.fillStyle = ['#5a7a5a', '#3f6a3f', '#2f4f2f'][k]; p.beginPath(); p.moveTo(0, 200); for (let i = 0; i <= 8; i++) p.lineTo(i * 32, 110 + k * 25 + R() * 30); p.lineTo(256, 200); p.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  add(rbox(w + 0.1, h + 0.1, 0.05, 0.015), mat('wood', { color: '#8a6a2a', rough: 0.4, metal: 0.3 }), 0, 0, 0, { parent: g }); add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), 0, 0, 0.027, { parent: g, cast: false }); return g; };
export const curtain = ({ x = 0, y = 0, z = 0, w = 1.4, h = 2.8, ry = 0, color = '#7a1f2a', parent } = {}) => { const geo = new THREE.PlaneGeometry(w, h, 40, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * Math.PI * 9) * 0.06); geo.computeVertexNormals();
  return add(geo, mat('fabric', { color, weave: 96, side: THREE.DoubleSide }), x, y + h / 2, z, { parent, rot: [0, ry, 0] }); };
/** floating dust motes / particles: returns {update(f)}; deterministic drift */
export const motes = ({ x = 0, y = 1.5, z = 0, w = 10, h = 3, d = 10, count = 300, color = '#fff2cc', size = 0.02, seed = 9 } = {}) => {
  const R = rng(seed), pos = new Float32Array(count * 3), base = []; for (let i = 0; i < count; i++) base.push([x + (R() - 0.5) * w, y + (R() - 0.5) * h, z + (R() - 0.5) * d, R() * 6.28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true })); scene.add(pts);
  pts.update = (f) => { base.forEach((b, i) => { pos[i * 3] = b[0] + Math.sin(f * 0.01 + b[3]) * 0.3; pos[i * 3 + 1] = b[1] + Math.sin(f * 0.013 + b[3] * 2) * 0.2; pos[i * 3 + 2] = b[2] + Math.cos(f * 0.009 + b[3]) * 0.3; }); geo.attributes.position.needsUpdate = true; };
  pts.update(0); return pts; };
/** night glow switch for building windows: call K.nightWindows(1) in worldAt for night shots */
export const nightWindows = (k) => scene.traverse((o) => { if (o.material && o.material.userData && o.material.userData.nightGlow) o.material.emissiveIntensity = k * 1.4; });
