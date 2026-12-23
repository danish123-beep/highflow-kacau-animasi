#!/usr/bin/env python3
"""Shot skeleton from the voice timing: writes PLAN.md + web/story.js (3D toy figures) that renders straight away.

  python3 tools/scaffold.py [--phrases work/phrases.json] [--words work/words.json] [--world rumah|sekolah|warung|street|room|park|restaurant|office|studio]
                            [--light rumah|rumah_malam|sekolah|sore|siang|malam|hujan|...] [--force]

House style = cut-based: one shot per phrase (merged up to ~3.5 s, never shorter than 1.2 s). A dialogue phrase
(words with "spk") gets a medium close-up of that speaker with a slow push-in; narrator phrases alternate wide / medium
on the group. One toy figure per speaker (+ a lead for narration-only scripts), placed in a loose semicircle, each
lip-syncing only to its own words. Hard cuts between shots (motion blur off across cuts).
The world block is only a STARTING set for --world: the real set must follow the story (edit buildWorld, add places,
move the camera between them). PLAN.md lists every shot with its time, frames, text and a TODO for action/props/SFX.
Never overwrites an existing story.js unless --force.
"""
import argparse, json, os, sys

WORLDS = {
 'rumah': """  K.room({ w: 7, d: 7, h: 3, floor: { kind: 'tegel', n: 1, tile: 0.4 }, wall: { kind: 'plaster', color: '#e9d6b4' }, wainscot: { kind: 'plaster', color: '#c9b08a' }, cut: ['s'],
    openings: [{ wall: 'n', at: -1.2, w: 1.0, h: 2.15, door: true }, { wall: 'e', at: 0.5, w: 1.5, h: 1.4, sill: 0.95, frame: '#7a5232' }] });
  K.sofa({ x: 2.2, z: -1.6, w: 1.9, ry: -Math.PI / 2, color: '#6d8a72' }); K.table({ x: 1.0, z: -1.6, w: 0.9, d: 0.55, h: 0.42, wood: '#8a5a36' });
  K.shelf({ x: 1.0, z: -3.3, w: 1.4, h: 1.9 }); K.plant({ x: -3.0, z: -3.0, s: 1.2 }); K.picture({ x: -2.0, y: 1.75, z: -3.39 });
  K.ground({ kind: 'grass', size: 200, y: -0.03 }); K.horizon({ radius: 120, mountains: false });""",
 'sekolah': """  K.room({ w: 9, d: 8, h: 3.2, floor: { kind: 'tiles', color: '#d9d2c4', grout: '#a89f90', n: 2 }, wall: { kind: 'plaster', color: '#efe6cf' }, wainscot: { kind: 'plaster', color: '#3f7a5a' }, cut: ['s'],
    openings: [-2.5, 0.5, 3].map((z) => ({ wall: 'e', at: z, w: 1.6, h: 1.4, sill: 1.0, frame: '#3f6a4a' })) });
  for (const x of [-2.2, 0, 2.2]) for (const z of [-0.5, 1.2]) { K.table({ x, z, w: 1.1, d: 0.55, h: 0.72, wood: '#9a6a3e' }); K.chair({ x, z: z + 0.55, ry: Math.PI, color: '#7a4a2a', seat: '#7a4a2a' }); }
  K.sign({ x: 0, y: 1.7, z: -3.88, w: 3.6, h: 1.2, text: '', bg: '#2f4a3a', border: '#8a6a3a' }); K.table({ x: 2.6, z: -2.6, w: 1.4, d: 0.7 });
  K.ground({ kind: 'grass', size: 200, y: -0.03 }); K.horizon({ radius: 140, mountains: false });""",
 'warung': """  K.ground({ kind: 'concrete', size: 300 }); K.road({ len: 200, width: 6, walk: 2, x: 0, z: 6, dir: 'x' });
  K.counter({ x: 0, z: -1.6, w: 3.2, d: 0.6, h: 1.0, top: 'tiles', body: '#c8a070' }); K.shelf({ x: -0.8, z: -2.6, w: 1.4, h: 1.8 }); K.shelf({ x: 0.8, z: -2.6, w: 1.4, h: 1.8 });
  K.sign({ x: 0, y: 2.6, z: -1.6, w: 3.0, h: 0.6, text: 'WARUNG', bg: '#c23b3b', fg: '#ffffff', font: 'Oswald', size: 90 });
  for (const x of [-1.6, 1.6]) K.add(new C.THREE.CylinderGeometry(0.05, 0.05, 2.6, 10), K.flat('#7a5232'), x, 1.3, -1.2);
  K.table({ x: 1.8, z: 0.8, w: 1.2, d: 0.6 }); K.house({ x: 0, z: -6, w: 8, d: 6, wall: '#e6c9a0' }); K.horizon({});""",

 'street': """  K.ground({ kind: 'grass', size: 600 }); K.road({ len: 300, width: 8, walk: 3 });
  for (let i = 0; i < 8; i++) { K.house({ x: -11, z: -40 + i * 11, ry: Math.PI / 2, seed: i + 1, wall: ['#e8dcc8', '#d9c2a0', '#c9d6dc', '#e6c9c0'][i % 4] }); K.house({ x: 11, z: -36 + i * 11, ry: -Math.PI / 2, seed: i + 11 }); }
  for (let i = 0; i < 10; i++) { K.tree({ x: (i % 2 ? 7.4 : -7.4), z: -45 + i * 9, h: 6 + (i % 3), seed: i }); K.lamp({ kind: 'street', x: (i % 2 ? -6.8 : 6.8), z: -42 + i * 9, power: 0 }); }
  K.car({ x: 2, z: -6, color: '#2f6fb0' }); K.horizon({}); K.skyline({ r0: 120, r1: 220, count: 30 });""",
 'room': """  K.room({ w: 8, d: 7, h: 3, floor: { kind: 'planks', color: '#8a5a3a' }, wall: { kind: 'plaster', color: '#e9dcc4' }, openings: [{ wall: 'n', at: 1.8, w: 1.4, h: 1.5, sill: 0.9 }, { wall: 'e', at: 0, w: 1.0, h: 2.1, door: true }] });
  K.sofa({ x: -1.6, z: -2.9, w: 2.2 }); K.table({ x: -1.6, z: -1.8, w: 1.1, d: 0.6, h: 0.45 }); K.shelf({ x: 2.6, z: -3.3, w: 1.6 }); K.plant({ x: 3.5, z: -3 }); K.lamp({ kind: 'floor', x: -3.4, z: -3.1, power: 6 });
  K.picture({ x: -1.6, y: 1.9, z: -3.38 }); K.ground({ kind: 'grass', size: 300, y: -0.02 }); K.horizon({});""",
 'park': """  K.ground({ kind: 'grass', size: 600 }); K.grassField({ w: 40, d: 40, count: 2500, h: 0.22, avoid: (x, z) => Math.abs(x) < 2.5 });
  K.ground({ kind: 'dirt', size: 3, x: 0, z: 0, y: 0.004 });
  for (let i = 0; i < 18; i++) K.tree({ x: (i % 2 ? 1 : -1) * (6 + (i * 7) % 12), z: -50 + i * 6, h: 6 + (i % 4), seed: i, kind: i % 5 ? 'broad' : 'pine' });
  for (let i = 0; i < 10; i++) K.bush({ x: (i % 2 ? 3.5 : -3.5), z: -20 + i * 4, seed: i }); K.water({ x: 0, z: -70, w: 80, d: 30, y: 0.02 }); K.horizon({});""",
 'restaurant': """  K.room({ w: 9, d: 14, h: 3.6, floor: { kind: 'planks', color: '#7a5236', tile: 2.6 }, wall: { kind: 'wallpaper', color: '#3f6e5e', color2: '#4a7a69' }, wainscot: { kind: 'wood', color: '#5a3a24' },
    openings: [-4, 0, 4].map((z) => ({ wall: 'e', at: z, w: 2, h: 2.4, sill: 0.7 })) });
  K.counter({ x: 0, z: -5.6, w: 4 }); K.shelf({ x: -1.5, z: -6.7, w: 2.2 }); K.shelf({ x: 1.5, z: -6.7, w: 2.2 });
  for (const [x, z] of [[-2.8, -2], [2.8, -2], [-2.8, 2], [2.8, 2]]) { K.table({ x, z, w: 1.2, round: true, cloth: '#f3efe6' }); K.wineglass({ x: x + 0.2, y: 0.79, z }); }
  for (const z of [-3, 1.5]) K.lamp({ kind: 'chandelier', x: 0, y: 3.0, z, power: 30 }); K.ground({ kind: 'asphalt', size: 400, y: -0.05 }); K.skyline({ r0: 20, r1: 120 });""",
 'office': """  K.room({ w: 10, d: 8, h: 3, floor: { kind: 'carpet', color: '#5a6170' }, wall: { kind: 'plaster', color: '#dfe3e6' }, openings: [{ wall: 'n', at: -2, w: 3, h: 1.8, sill: 0.8 }, { wall: 'n', at: 2.2, w: 3, h: 1.8, sill: 0.8 }] });
  for (const x of [-2.5, 0, 2.5]) { K.table({ x, z: -1.5, w: 1.6, d: 0.8 }); K.chair({ x, z: -0.8, ry: Math.PI }); }
  K.shelf({ x: 4.3, z: -3.6, w: 1.4, ry: 0 }); K.plant({ x: -4.4, z: -3.5 }); for (const x of [-3, 0, 3]) K.lamp({ kind: 'pendant', x, y: 2.6, z: -1.2, power: 8 });
  K.ground({ kind: 'concrete', size: 300, y: -0.02 }); K.skyline({ r0: 40, r1: 160 });""",
 'studio': """  K.ground({ kind: 'concrete', size: 200, color: '#3a3e48' }); K.room({ w: 12, d: 9, h: 4, floor: { kind: 'planks', color: '#6a4a32' }, wall: { kind: 'plaster', color: '#2f6f72' }, cut: ['s'] });
  K.sign({ x: 0, y: 3.1, z: -4.35, w: 3, h: 0.7, text: 'JUDUL', bg: '#f2d43c' }); K.plant({ x: -5, z: -4 }); K.plant({ x: 5, z: -4 }); K.lamp({ kind: 'floor', x: -4.6, z: -3.6, power: 8 });""",
}
FRAMES = [  # (distance, height, fov, lateral) per framing: wide, medium, close
    (7.5, 2.4, 44, 1.2), (4.2, 1.7, 38, 0.6), (2.4, 1.6, 32, 0.3)]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--phrases', default='work/phrases.json'); ap.add_argument('--words', default='work/words.json')
    ap.add_argument('--world', default='rumah', choices=WORLDS); ap.add_argument('--light', default=None); ap.add_argument('--out', default='web/story.js')
    ap.add_argument('--plan', default='PLAN.md'); ap.add_argument('--force', action='store_true'); a = ap.parse_args()
    P = json.load(open(a.phrases)); W = json.load(open(a.words)); fps = P.get('fps', 30); total = P['frames']
    light = a.light or {'rumah': 'rumah', 'room': 'rumah', 'sekolah': 'sekolah', 'office': 'sekolah', 'restaurant': 'rumah_malam', 'studio': 'studio', 'warung': 'sore'}.get(a.world, 'sore')
    ph = P['phrases']
    # one shot per phrase; short phrases of the same speaker merge up to ~3.5 s
    shots, cur = [], []
    for p in ph:
        if cur and (p.get('spk') != cur[-1].get('spk') or p['e'] - cur[0]['s'] > 3.5): shots.append(cur); cur = []
        cur.append(p)
    if cur: shots.append(cur)
    merged = []
    for g in shots:
        if merged and g[-1]['e'] - g[0]['s'] < 1.2 and g[0].get('spk') == merged[-1][0].get('spk'): merged[-1] += g
        else: merged.append(g)
    S = []
    for i, g in enumerate(merged):
        a0 = 0 if i == 0 else round(g[0]['s'] * fps) - 4
        S.append({'id': f's{i + 1}', 'a': max(0, a0), 'spk': g[0].get('spk'), 'text': ' '.join(p['text'] for p in g), 't0': g[0]['s'], 't1': g[-1]['e']})
    for i in range(len(S)): S[i]['b'] = S[i + 1]['a'] if i + 1 < len(S) else total
    speakers = []
    for w in W:
        k = w.get('spk')
        if k and k not in speakers: speakers.append(k)
    if not speakers: speakers = ['TOKOH']
    if os.path.exists(a.out) and not a.force: sys.exit(f'scaffold: {a.out} exists (use --force to overwrite)')
    os.makedirs(os.path.dirname(a.out) or '.', exist_ok=True)
    looks = [
        "hair: { style: 'short', color: '#2b2427' }, top: { kind: 'hoodie', color: '#8e959e', color2: '#d9dbde' }, bottom: { kind: 'pants', color: '#3a4152' }",
        "hair: { style: 'hijab', color: '#c98fb0' }, top: { kind: 'sweater', color: '#e6e0d6' }, bottom: { kind: 'skirt', color: '#5a6178', len: 1.7 }",
        "build: 'old', hair: { style: 'short', color: '#cfcac2' }, glasses: true, moustache: '#cfcac2', top: { kind: 'koko', color: '#7a8a6a' }, bottom: { kind: 'sarong', color: '#5a3a2a' }, hat: { kind: 'peci' }",
        "hair: { style: 'long', color: '#2a1a14' }, top: { kind: 'shirt', color: '#e48a5a', color2: '#ffffff' }, bottom: { kind: 'pants', color: '#2f3a5a' }",
        "build: 'kid', hair: { style: 'spiky', color: '#2b2427' }, top: { kind: 'uniform', color: '#f4f2ec', color2: '#ffffff' }, bottom: { kind: 'shorts', color: '#8a2a2a' }",
        "build: 'stout', hair: { style: 'bald' }, moustache: '#2a1e14', top: { kind: 'shirt', color: '#3f6fa8' }, bottom: { kind: 'pants', color: '#3a3a40' }"]
    skins = ['#d4935f', '#dc9e72', '#c48a5a', '#dca878', '#cf9462', '#b47c50']
    n = len(speakers); spots = [(round((i - (n - 1) / 2) * 1.1, 2), round(-0.25 * abs(i - (n - 1) / 2), 2)) for i in range(n)]
    cast = ",\n  ".join(f"'{k}': F.makeFig({{ id: '{k.lower()}', seed: {3 + i * 4}, skin: '{skins[i % 6]}', {looks[i % 6]} }})" for i, k in enumerate(speakers))
    js = f"""// story.js generated by scaffold.py from the voice timing ({len(S)} shots, {total} frames, {total / fps:.2f} s). EDIT FREELY:
// the world below is only a starting set ('{a.world}'): build the places this story needs (rumah, sekolah, warung, jalan...).
// Contract (engine reads these exports): TOTAL, shotAt, camAt, actorsAt, buildWorld, [lightAt, worldAt, dofAt, postAt, groundAt, LIGHTS, afterFonts]
// Characters are 3D toy figures (C.F.makeFig); actors use {{ id, x, z, ry, fig, pose }}. Shots are hard cuts (house style).
export const TOTAL = {total};
const WORDS = {json.dumps([{'w': w['w'], 's': round(w['s'], 3), 'e': round(w['e'], 3), **({'spk': w['spk']} if w.get('spk') else {})} for w in W], ensure_ascii=False)};
const SHOTS = {json.dumps([{'id': s['id'], 'a': s['a'], 'b': s['b'], 'spk': s['spk']} for s in S])};
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[SHOTS.length - 1];
export const lightAt = () => '{light}';
const SPOTS = {json.dumps(dict(zip(speakers, spots)))};
let M_, F_; const R = {{}};
const wordsOf = (k) => WORDS.filter((w) => w.spk === k);
const headOf = (k) => {{ const [x, z] = SPOTS[k]; return [x, F_.eyeY(R.cast[k]), z]; }};
export function camAt(f) {{
  const S = shotAt(f), i = SHOTS.indexOf(S), side = i % 2 ? -1 : 1, t = (f - S.a) / Math.max(1, S.b - S.a);
  let c;
  if (S.spk) {{ const h = headOf(S.spk); const d = 3.1 - 0.15 * t; c = {{ pos: [h[0] + side * 0.55, h[1] + 0.35, h[2] + d], look: [h[0], h[1] - 0.22, h[2]], fov: 38 }}; }}
  else if (i % 2 === 0) c = {{ pos: [side * 0.6, 1.7, 4.6 - 0.3 * t], look: [0, 0.95, 0], fov: 45 }};
  else c = {{ pos: [side * 0.9, 1.45, 3.0 - 0.2 * t], look: [0, 1.25, 0], fov: 38 }};
  return M_.camFromKeys([{{ f: S.a, ...c }}], f, {{ drift: 0.5, seed: i + 1 }});
}}
export const dofAt = (f) => {{ const S = shotAt(f); return S.spk ? {{ focus: 3.1, cinf: 6 }} : {{ focus: 4.6, cinf: 4 }}; }};

export function buildWorld(C) {{
  const {{ K, F, M }} = C; M_ = M; F_ = F;
{WORLDS[a.world]}
  R.cast = {{
  {cast} }};
}}
export function worldAt(f, C) {{ }}
export function actorsAt(f, C) {{
  const {{ M }} = C, out = [];
  // TODO per shot (see PLAN.md): poses with M.act([{{ f, p: 'talkA', expr: 'flat' }}, ...]), props (F.PROPS.phone...), walk cycles, reactions
  for (const [k, ch] of Object.entries(R.cast)) {{
    const [x, z] = SPOTS[k], talk = M.talkAt(f, wordsOf(k).length ? wordsOf(k) : WORDS.filter((w) => !w.spk));
    const keys = [{{ f: 0, p: 'relaxed', expr: 'neutral' }}, ...SHOTS.filter((s) => s.spk === k).map((s) => ({{ f: s.a, p: 'talkA', expr: 'smile' }}))];
    out.push({{ id: ch.id, x, z, ry: Math.atan2(-x * 0.5, 3), fig: ch, pose: M.alive(f, ch.seed, M.act(f, keys), {{ talk }}) }});
  }}
  return out;
}}
"""
    open(a.out, 'w').write(js)
    with open(a.plan, 'w') as f:
        f.write(f'# PLAN\n\nWorld: start from `{a.world}`, light `{light}`. {len(S)} shots, {total} frames ({total / fps:.1f} s at {fps} fps).\n'
                'Camera: hard cuts between shots (house style); inside a shot a slow push, a pan or a follow. Check every shot has: place, framing, action, props, reaction, SFX.\n\n'
                '| shot | time | frames | speaker | line | TODO: place / framing / action / props / SFX |\n|---|---|---|---|---|---|\n')
        for s in S: f.write(f"| {s['id']} | {s['t0']:.1f}-{s['t1']:.1f}s | {s['a']}-{s['b'] - 1} | {s['spk'] or 'narator'} | {s['text']} | |\n")
    print(f'scaffold: {len(S)} shots -> {a.out}, {a.plan}')

if __name__ == '__main__': main()
