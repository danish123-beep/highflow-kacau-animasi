// Preview (10 s): "Kardus Misterius". Original cast + set in the toy-figure house style.
// Timing (work/phrases.json): narr 0.20-3.00 | LARAS 3.30-4.60 | DIMAS 4.90-7.20 | narr 7.60-9.70
export const TOTAL = 300;
const SHOTS = [
  { id: 'masuk', a: 0, b: 96 },      // Dimas walks in with the box (wide, low, slow push)
  { id: 'laras', a: 96, b: 150 },    // close-up Laras on the sofa: "Itu apaan, Dim?"
  { id: 'dimas', a: 150, b: 222 },   // medium close Dimas: "Rahasia... pokoknya jangan dibuka!"
  { id: 'kardus', a: 222, b: 300 },  // five minutes later: insert on the box, it moves
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[SHOTS.length - 1];
export const lightAt = () => 'rumah';

const WORDS = [{ w: 'Itu', s: 3.3, e: 3.55 }, { w: 'apaan,', s: 3.55, e: 4.0 }, { w: 'Dim?', s: 4.1, e: 4.6 }];
const WORDS_D = [{ w: 'Rahasia...', s: 4.9, e: 5.6 }, { w: 'pokoknya', s: 5.9, e: 6.35 }, { w: 'jangan', s: 6.4, e: 6.75 }, { w: 'dibuka!', s: 6.75, e: 7.2 }];
const SOFA = [1.75, -0.45], TABLE = [0.55, -0.45], DOOR = [-1.0, -3.35], STOP = [-0.45, -0.75];
let R = {}, M_, F_;

export function buildWorld(C) {
  const { K, F, THREE } = C; M_ = C.M; F_ = F;
  // living room 6 x 7 m, camera side (south) open; tegel floor, warm plaster, wainscot, window east for the low sun
  K.room({ w: 6, d: 7, h: 3.0, floor: { kind: 'tegel', color: '#b5473c', color2: '#efe3cc', color3: '#2f5b4b', n: 1, tile: 0.6 },
    wall: { kind: 'plaster', color: '#f0e6d2' }, ceiling: { kind: 'plaster', color: '#f2e8d8' }, cut: ['s'],
    wainscot: { kind: 'plaster', color: '#b98a5e', repeat: [4, 1] },
    openings: [{ wall: 'n', at: DOOR[0], w: 1.0, h: 2.15, door: true }, { wall: 'e', at: 0.6, w: 1.5, h: 1.4, sill: 0.95, frame: '#7a5232' }, { wall: 'w', at: -1.2, w: 1.3, h: 1.4, sill: 0.95, frame: '#7a5232' }] });
  K.ground({ kind: 'grass', size: 200, y: -0.03 }); K.horizon({ radius: 120, count: 14, mountains: false });
  for (const [x, z] of [[9, 2], [10, -5], [-9, -6], [-10, 3]]) K.tree({ x, z, h: 6, kind: x > 0 ? 'palm' : 'broad', seed: Math.abs(x * z) });
  // door leaf (open, swung into the room) + frame
  const wood = K.mat('wood', { color: '#7a4a2c', rough: 0.5 });
  K.add(K.rbox(0.95, 2.1, 0.05, 0.01), wood, DOOR[0] - 0.45, 1.05, DOOR[1] + 0.45, { rot: [0, Math.PI / 2 - 0.25, 0] });
  // sofa + coffee table + furniture
  K.sofa({ x: SOFA[0] + 0.15, z: SOFA[1], w: 1.9, ry: -Math.PI / 2, color: '#6d8a72' });
  R.table = K.table({ x: TABLE[0], z: TABLE[1], w: 0.95, d: 0.55, h: 0.42, wood: '#8a5a36' });
  K.shelf({ x: 1.0, z: -3.3, w: 1.4, h: 1.9, color: '#6a4228', seed: 4 });
  K.plant({ x: -2.55, z: -3.0, s: 1.2, pot: '#a85a3a' }); K.plant({ x: 2.6, z: -3.0, s: 1.0, pot: '#c8b08a', seed: 5 });
  K.picture({ x: -2.0, y: 1.75, z: -3.39, seed: 4 }); K.picture({ x: 2.88, y: 1.8, z: -1.9, ry: -Math.PI / 2, w: 0.7, h: 0.5, seed: 9 });
  K.curtain({ x: 2.86, y: 0.85, z: 1.55, ry: -Math.PI / 2, w: 0.5, h: 1.8, color: '#c8a050' }); K.curtain({ x: 2.86, y: 0.85, z: -0.35, ry: -Math.PI / 2, w: 0.5, h: 1.8, color: '#c8a050' });
  // wall clock
  { const g = K.group(-0.1, 2.2, -3.38); K.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 32), K.flat('#f4efe4', { rough: 0.4 }), 0, 0, 0, { parent: g, rot: [Math.PI / 2, 0, 0] });
    K.add(new THREE.TorusGeometry(0.2, 0.02, 8, 32), K.flat('#5a3a22'), 0, 0, 0.01, { parent: g }); R.hand = K.add(new THREE.BoxGeometry(0.01, 0.14, 0.005), K.flat('#222'), 0, 0, 0.03, { parent: g }); R.hand.geometry.translate(0, 0.06, 0); }
  // the box on the table (shot 4) - same box design as the prop in Dimas' hands
  R.box = K.group(TABLE[0] - 0.05, 0.46, TABLE[1]); const bx = F.PROPS.box.make(); bx.position.set(0, 0.07, 0); bx.scale.setScalar(1.15); R.box.add(bx);
  bx.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // cast (original characters)
  R.dimas = F.makeFig({ id: 'dimas', seed: 3, build: 'teen', skin: '#d4935f', hair: { style: 'short', color: '#2b2427' }, top: { kind: 'uniform', color: '#f1efe9' }, nametag: 'Dimas', bottom: { kind: 'pants', color: '#3b4a6b' }, shoes: '#e8e8e8' });
  R.laras = F.makeFig({ id: 'laras', seed: 7, skin: '#dc9e72', hair: { style: 'hijab', color: '#c98fb0' }, top: { kind: 'sweater', color: '#e6e0d6' }, bottom: { kind: 'skirt', color: '#5a6178', len: 1.7 } });
}
export const groundAt = () => 0;

// ---------- camera ----------
// medium / over-the-shoulder coverage like the reference look: waist-up framing, eye-level-plus, room visible behind
const CAM = {
  masuk: [{ f: 0, pos: [0.2, 1.75, 3.2], look: [-0.7, 0.95, -1.6], fov: 46 }, { f: 96, pos: [0.1, 1.68, 2.75], look: [-0.6, 0.95, -1.3], fov: 44 }],
  laras: [{ f: 96, pos: [-1.35, 1.6, 0.05], look: [1.75, 0.95, -0.45], fov: 38 }, { f: 150, pos: [-1.2, 1.58, 0.0], look: [1.75, 0.95, -0.45], fov: 37 }],
  dimas: [{ f: 150, pos: [2.45, 1.5, 0.35], look: [-0.45, 1.15, -0.75], fov: 38 }, { f: 222, pos: [2.35, 1.48, 0.3], look: [-0.45, 1.16, -0.75], fov: 37 }],
  kardus: [{ f: 222, pos: [-0.9, 1.3, 0.75], look: [0.9, 0.75, -0.5], fov: 44 }, { f: 300, pos: [-0.7, 1.25, 0.6], look: [0.9, 0.75, -0.5], fov: 41, ease: 'easeOut' }],
};
export function camAt(f) {
  const S = shotAt(f), c = M_.camFromKeys(CAM[S.id], f, { drift: 0.5, seed: S.a + 1, kicks: S.id === 'kardus' ? [{ f: 262, a: 0.35 }, { f: 281, a: 0.5 }] : [] });
  return c;
}
export const dofAt = (f) => { const S = shotAt(f);
  if (S.id === 'laras') return { focus: 3.15, cinf: 6 }; if (S.id === 'dimas') return { focus: 2.95, cinf: 6 }; if (S.id === 'kardus') return { focus: Math.hypot(...camAt(f).pos.map((v, i) => v - [0.5, 0.55, -0.45][i])), cinf: 14 };
  return { focus: 3.2, cinf: 4 }; };
export const postAt = () => ({});

// ---------- per frame ----------
export function worldAt(f, C) {
  R.hand.rotation.z = -f * 0.002;
  R.box.visible = shotAt(f).id === 'kardus';
  // the box jiggles twice (f262, f281): a little hop + wobble, settling with a damped oscillation
  let rx = 0, rz = 0, y = 0;
  for (const [f0, a] of [[262, 1], [281, 1.5]]) { const d = f - f0; if (d >= 0 && d < 16) { const k = a * Math.exp(-d * 0.28); rz += k * 0.12 * Math.sin(d * 1.9); rx += k * 0.06 * Math.sin(d * 2.6 + 1); y += Math.max(0, k * 0.03 * Math.sin(d * 0.9)); } }
  R.box.rotation.set(rx, 0.2, rz); R.box.position.y = 0.46 + y;
}
const P = (f, seed, keys, o) => M_.alive(f, seed, M_.act(f, keys), o || {});
export function actorsAt(f, C) {
  const out = [], S = shotAt(f);
  // Dimas: walks in from the door (f6-f78), stops on a whole cycle, then turns to Laras and talks
  const W0 = 6, dx = STOP[0] - DOOR[0], dz = STOP[1] - (DOOR[1] + 0.25), len = Math.hypot(dx, dz), wk = M_.walk(Math.max(W0, f), W0, { speed: 1.05 });
  const T1 = W0 + Math.round(len / 1.05 * 30), walking = f < T1, u = Math.min(1, wk.dist / len);
  const settle = walking ? 1 : Math.max(0, 1 - (f - T1) / 8);
  let dPose;
  if (S.id === 'dimas' || f >= 150) {
    dPose = P(f, 3, [{ f: 0, p: 'hold', expr: 'nervous', propR: F_.PROPS.box, armR: { sh: 18, el: -78, fwd: 0.6 }, armL: { sh: 18, el: -78, fwd: 0.6 } },
      { f: 186, p: 'hold', expr: 'cheeky', lean: -4, headTilt: 7, propR: F_.PROPS.box, armR: { sh: 16, el: -88, fwd: 0.5 }, armL: { sh: 16, el: -88, fwd: 0.5 }, d: 8, ease: 'back' }],
      { talk: M_.talkAt(f, WORDS_D), energy: 0.8 });
  } else {
    const base = M_.act(f, [{ f: 0, p: 'hold', expr: 'smile_closed', propR: F_.PROPS.box, armR: { sh: 18, el: -78, fwd: 0.6 }, armL: { sh: 18, el: -78, fwd: 0.6 } }, { f: 120, p: 'hold', expr: 'nervous', propR: F_.PROPS.box, armR: { sh: 18, el: -80, fwd: 0.6 }, armL: { sh: 18, el: -80, fwd: 0.6 } }]);
    const lw = { ...base, legL: { ...base.legL, ...scaleLeg(wk.legL, settle) }, legR: { ...base.legR, ...scaleLeg(wk.legR, settle) }, bob: wk.bob * settle };
    dPose = M_.alive(f, 3, lw, { walking: settle > 0.01, energy: 0.6 });
  }
  const heading = Math.atan2(dx, dz), toLaras = Math.atan2(SOFA[0] - STOP[0], SOFA[1] - STOP[1]);
  const turn = M_.E.smooth((f - T1 - 4) / 14), dRy = f < 150 ? heading + (toLaras - heading) * turn * 0.6 : toLaras - 0.55;
  out.push({ id: 'dimas', x: DOOR[0] + dx * u, z: DOOR[1] + 0.25 + dz * u, ry: S.id === 'kardus' ? toLaras : dRy, fig: R.dimas, pose: S.id === 'kardus' ? P(f, 3, [{ f: 0, p: 'cross', expr: 'nervous' }]) : dPose });
  // in the box insert Dimas stands behind the sofa end, out of the way
  if (S.id === 'kardus') { out[0].x = 1.45; out[0].z = -1.45; out[0].ry = -2.2; }
  // Laras: on the sofa scrolling her phone, looks up flat-faced and asks; in the insert she stares at the box, then jumps
  const lk = [{ f: 0, p: 'sit', expr: 'neutral', propR: F_.PROPS.phone, armR: { sh: 14, el: -92, fwd: 0.7 }, armL: { sh: 10, el: -40, fwd: 0.4 }, headPitch: 10 },
    { f: 100, p: 'sit', expr: 'flat', propR: F_.PROPS.phone, armR: { sh: 14, el: -80, fwd: 0.6 }, armL: { sh: 10, el: -40, fwd: 0.4 }, headPitch: 0, d: 8 },
    { f: 222, p: 'sit', expr: 'flat', headPitch: 6, facing: 0.15, armR: { sh: 10, el: -60, fwd: 0.6 }, armL: { sh: 10, el: -60, fwd: 0.6 } },
    { f: 264, p: 'sit', expr: 'shock', lean: -6, headPitch: -2, armR: { sh: 40, el: -120, fwd: 0.6 }, armL: { sh: 40, el: -120, fwd: 0.6 }, handL: 'open', handR: 'open', d: 5, ease: 'back' }];
  out.push({ id: 'laras', x: SOFA[0], z: SOFA[1], y: 0, ry: -Math.PI / 2, fig: R.laras, pose: P(f, 7, lk, { talk: M_.talkAt(f, WORDS), energy: 0.7 }) });
  return out;
}
const scaleLeg = (L, k) => ({ hip: (L.hip || 0) * k, knee: (L.knee || 0) * k, lift: (L.lift || 0) * k, fwd: (L.fwd || 0) * k });
