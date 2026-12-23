// Procedural PBR textures (albedo + normal + roughness), painted on canvases at start-up.
// Every texture is seamless (tileable noise) and deterministic (seeded). No network, no image files.
import * as THREE from './lib/three.module.js';

export const rng = (seed = 1) => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
/** tileable value noise, period p cells */
const vnoise = (x, y, p, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const m = (a) => ((a % p) + p) % p;
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s), c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};
/** fbm in 0..1 on unit square (u,v in 0..1), base period p */
export const fbm = (u, v, p = 4, oct = 5, s = 1) => { let t = 0, amp = 0.5, n = 0; for (let o = 0; o < oct; o++) { const q = p << o; t += amp * vnoise(u * q, v * q, q, s + o * 13); n += amp; amp *= 0.5; } return t / n; };

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// canvas pixels are sRGB: read the colour back as sRGB (THREE.Color stores linear values, using .r/.g/.b here made every texture ~3x too dark)
const hex = (c) => { const h = new THREE.Color(c).getHex(); return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; };
const cache = new Map();

/** fill(u, v, x, y) -> [r,g,b, height 0..1, rough 0..1, alpha?] ; builds 3 canvases */
function build(N, fill) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
  const ca = mk(), cn = mk(), cr = mk();
  const A = ca.getContext('2d').createImageData(N, N), R = cr.getContext('2d').createImageData(N, N), hgt = new Float32Array(N * N);
  let alpha = false;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = fill(x / N, y / N, x, y), i = (y * N + x) * 4;
    A.data[i] = clamp(o[0], 0, 255); A.data[i + 1] = clamp(o[1], 0, 255); A.data[i + 2] = clamp(o[2], 0, 255); A.data[i + 3] = o[5] === undefined ? 255 : (alpha = true, clamp(o[5]) * 255);
    hgt[y * N + x] = o[3]; const r = clamp(o[4]) * 255; R.data[i] = R.data[i + 1] = R.data[i + 2] = r; R.data[i + 3] = 255;
  }
  ca.getContext('2d').putImageData(A, 0, 0); cr.getContext('2d').putImageData(R, 0, 0);
  const Nm = cn.getContext('2d').createImageData(N, N), H = (x, y) => hgt[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * N * 0.06, dy = (H(x, y + 1) - H(x, y - 1)) * N * 0.06, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    Nm.data[i] = (-dx / l * 0.5 + 0.5) * 255; Nm.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; Nm.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; Nm.data[i + 3] = 255;
  }
  cn.getContext('2d').putImageData(Nm, 0, 0);
  return { ca, cn, cr, alpha };
}
const toTex = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep[0], rep[1]); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

/** returns material params {map, normalMap, roughnessMap, normalScale}; textures are cached by key, repeat per call */
export function tex(kind, opts = {}) {
  const N = opts.size || 512, key = kind + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, build(N, PAINT[kind](opts)));
  const b = cache.get(key), rep = opts.repeat || [1, 1];
  const out = { map: toTex(b.ca, true, rep), normalMap: toTex(b.cn, false, rep), roughnessMap: toTex(b.cr, false, rep), normalScale: new THREE.Vector2(opts.bump ?? 1, opts.bump ?? 1) };
  if (b.alpha) out.alphaTest = 0.5;
  return out;
}

const lerpC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const vary = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// each painter: (opts) => (u, v) => [r, g, b, height, rough, alpha?]
export const PAINT = {
  /** wooden floor planks along v. opts.color, opts.planks (per tile), opts.dark */
  planks: ({ color = '#9a6a42', planks = 6, seed = 1 } = {}) => { const C = hex(color);
    return (u, v) => { const pi = Math.floor(u * planks), pu = u * planks - pi, off = hash(pi, 0, seed), pv = (v + off) % 1, seg = Math.floor(pv * 2), sv = pv * 2 - seg;
      const tone = 0.78 + 0.35 * hash(pi, seg, seed + 3), grain = fbm(u * 0.25 + pi * 0.37, pv * 0.02 + seg * 0.5, 8, 4, seed) ;
      const ring = 0.5 + 0.5 * Math.sin((pu * 3 + grain * 6) * Math.PI * 2); const g = 0.85 + 0.15 * ring * grain;
      const seam = Math.min(pu, 1 - pu) < 0.025 || Math.min(sv, 1 - sv) < 0.008; const c = vary(C, tone * g);
      return seam ? [...vary(C, 0.25), 0, 0.9] : [...c, 0.6 + 0.1 * ring, 0.45 + 0.25 * grain]; }; },
  /** brick wall, opts.color mortar */
  brick: ({ color = '#9c4a34', mortar = '#cfc6b8', rows = 8, cols = 4, seed = 2 } = {}) => { const C = hex(color), Mo = hex(mortar);
    return (u, v) => { const r = Math.floor(v * rows), sh = r % 2 ? 0.5 / cols : 0, cu = ((u + sh) * cols) % cols, ci = Math.floor(cu), fu = cu - ci, fv = v * rows - r;
      const edge = Math.min(fu * cols * 0.25, (1 - fu) * cols * 0.25, fv, 1 - fv); const n = fbm(u, v, 16, 4, seed);
      if (edge < 0.07) return [...vary(Mo, 0.85 + 0.2 * n), 0.1, 0.95];
      const t = 0.75 + 0.4 * hash(ci, r, seed) + 0.15 * (n - 0.5); return [...vary(C, t), 0.5 + 0.3 * n, 0.85]; }; },
  /** painted plaster / wall paint */
  plaster: ({ color = '#e8dcc8', seed = 3, dirt = 0.08 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u, v, 6, 5, seed), d = fbm(u, v, 3, 3, seed + 9); return [...vary(C, 1 - dirt + dirt * 2 * n - 0.05 * d), n * 0.4, 0.9]; }; },
  concrete: ({ color = '#9a9a96', seed = 4 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u, v, 8, 6, seed), s = hash(Math.floor(u * 512), Math.floor(v * 512), seed) > 0.985 ? 0.7 : 1; return [...vary(C, (0.8 + 0.35 * n) * s), n * 0.6, 0.92]; }; },
  /** road asphalt. opts.lines: 'center' | 'none' — lane paint is IN the texture (never separate meshes: z-fighting) */
  asphalt: ({ color = '#3b3d40', lines = 'center', seed = 5 } = {}) => { const C = hex(color), Y = hex('#e8c33a'), Wt = hex('#e9e9e4');
    return (u, v) => { const n = fbm(u, v, 24, 4, seed), sp = hash(Math.floor(u * 512), Math.floor(v * 512), seed); let c = vary(C, 0.75 + 0.4 * n + (sp > 0.97 ? 0.35 : 0));
      if (lines === 'center' && Math.abs(u - 0.5) < 0.012 && (v * 4) % 1 < 0.55) c = lerpC(c, Y, 0.9);
      if (lines !== 'none' && (u < 0.03 || u > 0.97)) c = lerpC(c, Wt, 0.85); return [...c, n * 0.5, 0.8 + 0.15 * n]; }; },
  /** square ceramic / stone tiles */
  tiles: ({ color = '#d8d2c6', grout = '#8a857c', n: nt = 4, seed = 6, check = null } = {}) => { const C = hex(color), G = hex(grout), K = check ? hex(check) : null;
    return (u, v) => { const tu = u * nt, tv = v * nt, iu = Math.floor(tu), iv = Math.floor(tv), fu = tu - iu, fv = tv - iv, e = Math.min(fu, 1 - fu, fv, 1 - fv);
      if (e < 0.02) return [...G, 0, 0.9]; const base = K && (iu + iv) % 2 ? K : C, n = fbm(u, v, 8, 4, seed); return [...vary(base, 0.92 + 0.12 * hash(iu, iv, seed) + 0.06 * n), 0.6, 0.25 + 0.2 * n]; }; },
  /** Indonesian patterned floor tile ("tegel kunci"): n x n tiles, each with a 4-fold motif (circle + diamond + corner quarter-circles) */
  tegel: ({ color = '#b8433a', color2 = '#efe4cf', color3 = '#2e5a4a', grout = '#7a6a5a', n: nt = 4, seed = 12 } = {}) => { const A = hex(color), B = hex(color2), Cc = hex(color3), G = hex(grout);
    return (u, v) => { const tu = u * nt, tv = v * nt, iu = Math.floor(tu), iv = Math.floor(tv), fu = tu - iu, fv = tv - iv, e = Math.min(fu, 1 - fu, fv, 1 - fv);
      if (e < 0.012) return [...G, 0, 0.9]; const x = fu - 0.5, y = fv - 0.5, r = Math.hypot(x, y), dm = Math.abs(x) + Math.abs(y), cr = Math.min(Math.hypot(fu, fv), Math.hypot(1 - fu, fv), Math.hypot(fu, 1 - fv), Math.hypot(1 - fu, 1 - fv));
      let c = B; if (dm < 0.36) c = A; if (r < 0.16) c = B; if (r < 0.09) c = Cc; if (cr < 0.2) c = A; if (cr < 0.11) c = Cc;
      const n = fbm(u, v, 8, 4, seed); return [...vary(c, 0.9 + 0.1 * hash(iu, iv, seed) + 0.08 * n), 0.6, 0.3 + 0.2 * n]; }; },
  marble: ({ color = '#ece8e1', vein = '#a9a39d', seed = 7 } = {}) => { const C = hex(color), Vn = hex(vein);
    return (u, v) => { const n = fbm(u, v, 3, 6, seed), w = Math.abs(Math.sin((u * 2 + v + n * 3) * Math.PI * 2)); const k = Math.pow(1 - w, 22); return [...lerpC(C, Vn, k * 0.55), 0.5, 0.12 + 0.1 * n]; }; },
  grass: ({ color = '#4f7d2c', seed = 8 } = {}) => { const C = hex(color), D = hex('#6b5a37');
    return (u, v) => { const n = fbm(u, v, 8, 6, seed), b = hash(Math.floor(u * 1024), Math.floor(v * 1024), seed), p = fbm(u, v, 3, 3, seed + 5);
      return [...lerpC(vary(C, 0.7 + 0.5 * n + 0.15 * b), D, clamp((p - 0.62) * 3) * 0.6), n * 0.8 + b * 0.2, 0.95]; }; },
  dirt: ({ color = '#7a5c3e', seed = 9 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u, v, 8, 6, seed), pe = hash(Math.floor(u * 256), Math.floor(v * 256), seed) > 0.96 ? 1.25 : 1; return [...vary(C, (0.7 + 0.5 * n) * pe), n, 0.95]; }; },
  sand: ({ color = '#d9c08f', seed = 10 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u, v, 6, 6, seed), r = 0.5 + 0.5 * Math.sin((v * 18 + fbm(u, v, 2, 3, seed) * 4) * Math.PI * 2); return [...vary(C, 0.85 + 0.2 * n + 0.05 * r), r * 0.4 + n * 0.3, 0.95]; }; },
  /** woven fabric (tablecloth, sofa, clothes) */
  fabric: ({ color = '#f1eee6', seed = 11, weave = 128 } = {}) => { const C = hex(color);
    return (u, v) => { const a = Math.sin(u * weave * Math.PI * 2), b = Math.sin(v * weave * Math.PI * 2), n = fbm(u, v, 4, 4, seed); const w = 0.5 + 0.25 * (a * b);
      return [...vary(C, 0.88 + 0.1 * w + 0.06 * n), w * 0.3 + n * 0.2, 0.95]; }; },
  carpet: ({ color = '#7a2630', pattern = '#c89a4a', seed = 12 } = {}) => { const C = hex(color), P = hex(pattern);
    return (u, v) => { const n = fbm(u, v, 32, 3, seed), d = Math.abs(((u * 4) % 1) - 0.5) + Math.abs(((v * 4) % 1) - 0.5), m = Math.abs(d - 0.35) < 0.025 ? 1 : 0;
      return [...lerpC(vary(C, 0.85 + 0.25 * n), P, m * 0.8), n * 0.5, 1]; }; },
  /** striped / damask wallpaper */
  wallpaper: ({ color = '#5d2e2a', color2 = '#6d3832', stripes = 12, seed = 13 } = {}) => { const C = hex(color), C2 = hex(color2);
    return (u, v) => { const s = (u * stripes) % 1 < 0.5 ? C : C2, n = fbm(u, v, 6, 3, seed); return [...vary(s, 0.92 + 0.12 * n), 0.2, 0.8]; }; },
  metal: ({ color = '#b9bcc0', seed = 14 } = {}) => { const C = hex(color);
    return (u, v) => { const s = fbm(u * 0.05, v, 64, 3, seed); return [...vary(C, 0.85 + 0.2 * s), s * 0.2, 0.3 + 0.2 * s]; }; },
  rock: ({ color = '#8a8580', seed = 15 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u, v, 4, 7, seed), c = Math.abs(fbm(u, v, 6, 4, seed + 3) - 0.5) < 0.02 ? 0.55 : 1; return [...vary(C, (0.65 + 0.55 * n) * c), n, 0.9]; }; },
  bark: ({ color = '#5b4330', seed = 16 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u * 3, v * 0.4, 6, 5, seed), r = Math.abs(Math.sin((u * 14 + n * 2) * Math.PI)); return [...vary(C, 0.55 + 0.6 * r * n), r * n, 0.95]; }; },
  /** clay roof tiles */
  rooftiles: ({ color = '#a8553a', rows = 10, seed = 17 } = {}) => { const C = hex(color);
    return (u, v) => { const r = Math.floor(v * rows), fv = v * rows - r, cu = (u * 8 + (r % 2) * 0.5) % 1, curve = Math.sin(cu * Math.PI); const n = fbm(u, v, 8, 4, seed);
      return [...vary(C, (0.6 + 0.4 * curve) * (0.85 + 0.25 * hash(Math.floor(u * 8 + (r % 2) * 0.5), r, seed)) * (fv > 0.9 ? 0.6 : 1) * (0.9 + 0.2 * n)), curve * (1 - fv * 0.5), 0.8]; }; },
  /** leaf cluster with alpha (for tree crowns and bushes) */
  leaves: ({ color = '#3f6f2a', seed = 18 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u, v, 10, 4, seed), b = hash(Math.floor(u * 64), Math.floor(v * 64), seed); return [...vary(C, 0.6 + 0.6 * n + 0.1 * b), n, 0.85]; }; },
  /** windows of a building facade at night/day (lit fraction opts.lit) */
  facade: ({ color = '#8d8f94', glass = '#2a3442', lit = 0.4, warm = '#ffcf87', cols = 4, rows = 6, seed = 19 } = {}) => { const C = hex(color), G = hex(glass), L = hex(warm);
    return (u, v) => { const cu = u * cols, cv = v * rows, iu = Math.floor(cu), iv = Math.floor(cv), fu = cu - iu, fv = cv - iv, n = fbm(u, v, 8, 4, seed);
      const win = fu > 0.18 && fu < 0.82 && fv > 0.22 && fv < 0.78; if (!win) return [...vary(C, 0.85 + 0.25 * n), 0.6, 0.9];
      const on = hash(iu, iv, seed) < lit; return [...(on ? vary(L, 0.85 + 0.3 * hash(iu, iv, seed + 1)) : vary(G, 0.8 + 0.4 * fu * fv)), 0.2, 0.1]; }; },
  /** leather / wood furniture finish */
  leather: ({ color = '#5a3524', seed = 20 } = {}) => { const C = hex(color);
    return (u, v) => { const n = fbm(u, v, 24, 4, seed); return [...vary(C, 0.8 + 0.3 * n), n * 0.5, 0.55]; }; },
  wood: ({ color = '#7a4f2e', seed = 21 } = {}) => { const C = hex(color);
    // long grain lines with a gentle wobble (tileable; the old version folded the noise 8x and read as speckle)
    return (u, v) => { const g = fbm(u, v, 2, 4, seed), fine = fbm(u, v, 16, 3, seed + 1), r = 0.5 + 0.5 * Math.sin((v * 16 + g * 0.6 + fine * 0.3) * Math.PI * 2); return [...vary(C, 0.88 + 0.08 * r + 0.12 * (fine - 0.5)), r * 0.2 + fine * 0.05, 0.55]; }; },
  /** water normal ripples (use as normalMap only) */
  water: ({ seed = 22 } = {}) => (u, v) => { const n = fbm(u, v, 6, 6, seed); return [40, 90, 120, n, 0.05]; },
};
