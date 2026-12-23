// Render engine. Story-independent: never edit this file for a video. A video lives in story.js (+ optional files it imports).
// Passes: colour (HDR, MSAA 4x, PBR + shadows + env light) -> normal/depth -> ink + AO -> lens blur -> bloom -> composite
// (tone map, grade, camera motion blur, god rays, vignette, chromatic aberration, grain) -> screen.
import * as THREE from './lib/three.module.js';
import { W, H, PX, FMT, ASPECT, FPS } from './config.js';
import * as T from './toon.js';
import * as TX from './textures.js';
import * as K from './env.js';
import * as M from './motion.js';
import * as F from './figure.js';
import * as STORY from './story.js';

const fail = (e) => { window.err = String(e && e.stack || e); console.log('ERR ' + window.err); };
try {
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, ASPECT, 0.1, 4000);
const rx = (a) => a * Math.PI / 180;

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color() }, sunSize: { value: 0 }, stars: { value: 0 } };
const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, gnd, sunDir, sunCol; uniform float sunSize, stars; varying vec3 vP;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5453); }
    void main(){ vec3 d = normalize(vP); float h = clamp(d.y,0.,1.); vec3 c = mix(hor, top, pow(h, .5));
      if (d.y < 0.) c = mix(hor, gnd, clamp(-d.y*6.,0.,1.));
      float s = dot(d, normalize(sunDir));
      c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.5, s)*4. + .25*pow(max(s,0.), 32.) + .08*pow(max(s,0.),4.)) * step(.0001,sunSize);
      if (stars > 0. && d.y > 0.) { vec2 g = floor(vec2(atan(d.z,d.x)*300., d.y*300.)); float r = h21(g); c += vec3(step(.9965, r)) * stars * (0.5+0.5*h21(g+3.)) * smoothstep(0.,.25,d.y); }
      gl_FragColor = vec4(c,1.); }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), skyMat); sky.userData.sky = true; sky.frustumCulled = false; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 3); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#ffffff', 0.5); scene.add(fill); scene.add(fill.target);
scene.fog = new THREE.FogExp2('#ffffff', 0.002);
const pmrem = new THREE.PMREMGenerator(renderer); const envCache = new Map();
const skyScene = new THREE.Scene(); const skyClone = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat); skyScene.add(skyClone);

// ---------- context handed to the story ----------
const CTX = { THREE, scene, camera, renderer, K, T, TX, M, F, W, H, PX, FMT, ASPECT, FPS, refs: {}, lights: [] };
K.init(CTX);
// ---------- toon look (house style): every PBR material becomes a cel-shaded MeshToonMaterial (3 light bands) ----------
const gradTex = (() => { const v = [118, 150, 190, 225, 245, 255], d = new Uint8Array(v.flatMap((x) => [x, x, x, 255])); const t = new THREE.DataTexture(d, v.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
const toonCache = new Map();
const toonOf = (m) => {
  if (!m || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.userData.keepPBR) return m;
  if (toonCache.has(m.uuid)) return toonCache.get(m.uuid);
  const t = new THREE.MeshToonMaterial({ color: m.color, map: m.map, gradientMap: gradTex, normalMap: m.normalMap, normalScale: m.normalScale, emissive: m.emissive, emissiveMap: m.emissiveMap,
    emissiveIntensity: m.emissiveIntensity, alphaMap: m.alphaMap, alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity, side: m.side, depthWrite: m.depthWrite,
    polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, fog: m.fog }); // MeshToonMaterial has no flatShading (smooth normals also keep the ink from striping every facet)
  t.normalMap = null; // clean painted surfaces like the reference look (no PBR grain)
  t.userData = { ...m.userData, toon: true }; toonCache.set(m.uuid, t); return t;
};
const TOON = STORY.TOON ?? true;
CTX.toonify = (root) => { if (!TOON) return; root.traverse((o) => { if (!o.isMesh || !o.material || o.userData.sky) return;
  o.material = Array.isArray(o.material) ? o.material.map(toonOf) : toonOf(o.material); }); };
STORY.buildWorld?.(CTX);
CTX.toonify(scene);
const LIGHTS = { ...K.LIGHTS, ...(STORY.LIGHTS || {}) };
/** world position of a point on a character card (design px, e.g. from T.handsOf) for the current camera */
CTX.cardPoint = (a, pt) => { const s = a.s || 1, k = 2.25 / 1000 * s, th = Math.atan2(camera.position.x - a.x, camera.position.z - a.z) + (a.yaw || 0);
  const dx = (pt[0] - 300) * k * (a.flip ? -1 : 1), y0 = a.y ?? ground(a.x, a.z); return [a.x + Math.cos(th) * dx, y0 + (975 - pt[1]) * k, a.z - Math.sin(th) * dx]; };
CTX.handWorld = (a, side = 'R') => a.fig ? figFor(a).handWorld(side) : CTX.cardPoint(a, T.handsOf(a.char, a.pose)[side]);
CTX.headWorld = (a) => figFor(a).headWorld();
// 3D toy figures (figure.js): one per actor id, posed every frame. figFor also poses it, so worldAt can ask for hand points
const figs = new Map();
function figFor(a) {
  const id = a.id; if (!figs.has(id)) { figs.set(id, new F.Figure(a.fig, scene)); CTX.toonify(figs.get(id).root); }
  const g = figs.get(id); if (g.ch !== a.fig) throw new Error('actor ' + id + ' changed its figure: give every figure its own actor id');
  g.apply({ ...a, y: a.y ?? ground(a.x, a.z) }, a.pose || {}, camera); return g;
}
const ground = (x, z) => (STORY.groundAt ? STORY.groundAt(x, z) : 0);

// ---------- normal/depth contract ----------
// nd.rgb = view normal*0.5+0.5 (cards: rgb = 0), nd.a = view depth; NEGATIVE depth = "has depth but never inked" (foliage, fx)
const ndVert = `#include <common>
  varying vec3 vN; varying float vD; varying vec2 vUv;
  void main(){ vec3 p = position; vec3 n = normal; vUv = uv;
  #ifdef USE_INSTANCING
    p = (instanceMatrix*vec4(p,1.)).xyz; n = mat3(instanceMatrix)*n;
  #endif
  vN = normalize(normalMatrix*n); vec4 mv = modelViewMatrix*vec4(p,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`;
const ndCache = new Map();
const ndFor = (mat, noink) => {
  const map = mat.alphaTest > 0 && mat.map ? mat.map : null, k = (map ? map.uuid : '-') + (noink ? 'n' : 'i') + (mat.side === THREE.DoubleSide ? 'd' : 's');
  if (!ndCache.has(k)) ndCache.set(k, new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide, vertexShader: ndVert,
    defines: { ALPHA: map ? 1 : 0, NOINK: noink ? 1 : 0 },
    fragmentShader: `uniform sampler2D map; varying vec3 vN; varying float vD; varying vec2 vUv;
      void main(){
      #if ALPHA
        if (texture2D(map, vUv).a < .5) discard;
      #endif
      vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, NOINK==1 ? -vD : vD); }` }));
  return ndCache.get(k);
};
const cardNd = (map) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, sgn: { value: 1 } }, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; uniform float sgn; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD*sgn); }` }); // sgn -1 = fx card, never inked

// ---------- cards (2D characters and effects in the 3D world) ----------
const CW = 1200, CHt = 2000, CM = 2.25; // canvas px; card height in metres (design canvas 600x1000, soles at y=975)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
{ const n = cardGeo.attributes.normal; const v = new THREE.Vector3(0, 0.3, 1).normalize(); for (let i = 0; i < n.count; i++) n.setXYZ(i, v.x, v.y, v.z); }
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(10,8,14,.62)'); gr.addColorStop(0.55, 'rgba(10,8,14,.3)'); gr.addColorStop(1, 'rgba(10,8,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
class Card {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = CW; this.c.height = CHt; this.g = this.c.getContext('2d');
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8;
    this.mat = new THREE.MeshStandardMaterial({ map: this.t, emissiveMap: this.t, emissive: '#ffffff', emissiveIntensity: 0.2, roughness: 0.85, metalness: 0,
      alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, envMapIntensity: 0.6 });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = null; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CHt); g.setTransform(CW / 600, 0, 0, CHt / 1000, 0, 0);
    fn(new T.Pen(g)); this.t.needsUpdate = true;
  }
}
const cards = new Map(); // keyed by actor id, so an actor never swaps its card with another one
const tmpV = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
let lightAngle = rx(-120), shadowTint = '#5a5f86';
function drawActors(list) {
  const seen = new Set();
  list.forEach((a, i) => {
    const id = a.id ?? ('#' + i); if (seen.has(id)) throw new Error('duplicate actor id ' + id); seen.add(id);
    if (a.fig) { figFor(a); if (cards.has(id)) { const c0 = cards.get(id); c0.mesh.visible = c0.blob.visible = false; } return; }
    if (!cards.has(id)) cards.set(id, new Card());
    const c = cards.get(id);
    if (a.char) { const la = a.light ?? lightAngle, pose = a.pose || {}; c.draw(T.charKey(a.char, pose, la, shadowTint), (p) => T.drawChar(p, a.char, pose, la, shadowTint)); }
    else c.draw(a.key ?? id, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y ?? ground(a.x, a.z), a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(camera.position.x - a.x, camera.position.z - a.z) + (a.yaw || 0), a.roll || 0, 'YXZ');
    const alpha = a.alpha ?? 1; c.mat.opacity = alpha; c.mat.transparent = alpha < 0.999; c.mat.alphaToCoverage = alpha >= 0.999;
    c.mat.color.set(a.tint || '#ffffff'); c.mat.emissiveIntensity = (a.glow ?? CUR.cardGlow ?? 0.2);
    c.mesh.castShadow = a.shadow !== false; c.mesh.renderOrder = a.order || 2;
    c.mesh.userData.noink = !!a.fx; c.mesh.userData.nd.uniforms.sgn.value = a.fx ? -1 : 1;
    const gy = a.ground ?? ground(a.x, a.z), lift = (a.y ?? gy) - gy;
    c.blob.visible = a.blob !== false && lift < 0.8 && alpha > 0.3;
    if (c.blob.visible) { c.blob.position.set(a.x, gy + 0.015, a.z); const k = s * (1 - lift * 0.6); c.blob.scale.set(0.95 * k, 0.55 * k, 1); c.blob.material.opacity = 1 - lift; }
  });
  for (const [id, c] of cards) if (!seen.has(id)) c.mesh.visible = c.blob.visible = false;
  for (const [id, g] of figs) if (!seen.has(id)) g.hide();
}

// ---------- render targets & post ----------
const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
const rtColor = RT(W, H, { samples: 4 });
const rtNd = RT(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = RT(W, H), rtDof = RT(W, H);
const bw = Math.round(W / 4), bh = Math.round(H / 4), rtB1 = RT(bw, bh), rtB2 = RT(bw, bh), rtB3 = RT(Math.round(bw / 2), Math.round(bh / 2)), rtB4 = RT(Math.round(bw / 2), Math.round(bh / 2));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const fsPass = (uniforms, frag) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: frag, depthTest: false, depthWrite: false }))); return s; };
const run = (s, target) => { renderer.setRenderTarget(target); renderer.render(s, fsCam); };

// ink + ambient occlusion
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 2.5 * PX }, ink: { value: 1 },
  ao: { value: 0.6 }, aoR: { value: 0.55 }, tanH: { value: new THREE.Vector2(1, 1) }, seed: { value: 0 }, inkCol: { value: new THREE.Color('#0b0910') }, inkFar: { value: new THREE.Vector2(140, 520) } };
const inkPass = fsPass(inkU, `uniform sampler2D col, nd; uniform vec2 res, tanH, inkFar; uniform float px, ink, ao, aoR, seed; uniform vec3 inkCol; varying vec2 vUv;
  vec3 vpos(vec2 uv, float d){ return vec3((uv*2.-1.)*tanH*d, -d); }
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01 || c.a <= 0.) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = abs(s.a); bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue; if (ds == 0.) ds = 1e4;
      e = max(e, smoothstep(.014, .035, (ds - d)/d));
      if (!card && s.a > 0. && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, s.rgb*2.-1.)) * .9); }
    return e * (1. - smoothstep(inkFar.x, inkFar.y, d)*.85); }
  float aoAt(vec2 uv){
    vec4 c = texture2D(nd, uv); float d = abs(c.a); if (d == 0. || dot(c.rgb,c.rgb) < .01) return 0.;
    vec3 n = normalize(c.rgb*2.-1.), p = vpos(uv, d); float occ = 0.;
    float rp = aoR / (d*tanH.y*2.) ; float ign = fract(52.9829189*fract(dot(gl_FragCoord.xy + seed, vec2(.06711056,.00583715))));
    for (int i=0;i<12;i++){ float fi = float(i); float r = sqrt((fi+ign)/12.)*rp; float a = fi*2.39996 + ign*6.2831;
      vec2 su = uv + vec2(cos(a), sin(a))*r*vec2(res.y/res.x,1.); vec4 s = texture2D(nd, su); float sd = abs(s.a); if (sd == 0.) continue;
      vec3 q = vpos(su, sd) - p; float l = length(q); occ += max(0., dot(n, q/l) - .1) * smoothstep(aoR*2.5, 0., l); }
    return clamp(occ/12.*1.6, 0., 1.); }
  void main(){ vec3 c = texture2D(col, vUv).rgb;
    c *= 1. - ao*aoAt(vUv);
    float e = edgeAt(vUv, px) * ink; c = mix(c, inkCol, e);
    gl_FragColor = vec4(c,1.); }`);

// lens blur (depth of field), per-sample CoC test so sharp foreground never bleeds
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofPass = fsPass(dofU, `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = abs(texture2D(nd, uv).a); if (d <= 0.) d = 3000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){ float c0 = coc(vUv); vec3 base = texture2D(src, vUv).rgb;
    if (cinf < .5 || c0 < .6) { gl_FragColor = vec4(base,1.); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o); float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = vec4(acc/max(wsum,1e-3), 1.); }`);

// bloom: bright pass + 2-level separable blur
const brightU = { src: { value: rtDof.texture }, thr: { value: 1 } };
const brightPass = fsPass(brightU, `uniform sampler2D src; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(src, vUv).rgb; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(thr, thr*1.8, l), 1.); }`);
const blurU = { src: { value: null }, dir: { value: new THREE.Vector2() } };
const blurPass = fsPass(blurU, `uniform sampler2D src; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = vec3(0.); float ws = 0.;
  for (int i=-6;i<=6;i++){ float w = exp(-float(i*i)/18.); c += texture2D(src, vUv + dir*float(i)).rgb*w; ws += w; } gl_FragColor = vec4(c/ws,1.); }`);
const blur = (src, tmp, dst, w, h, k) => { blurU.src.value = src.texture; blurU.dir.value.set(k / w, 0); run(blurPass, tmp); blurU.src.value = tmp.texture; blurU.dir.value.set(0, k / h); run(blurPass, dst); };

// composite: motion blur, bloom, rays, tone map, grade, vignette, CA, grain -> sRGB screen
const compU = { src: { value: rtDof.texture }, b1: { value: rtB1.texture }, b2: { value: rtB3.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) },
  tanH: { value: new THREE.Vector2(1, 1) }, camW: { value: new THREE.Matrix4() }, prevVP: { value: new THREE.Matrix4() }, mb: { value: 1 },
  bloom: { value: 0.5 }, exposure: { value: 1 }, sat: { value: 1.05 }, contrast: { value: 1.05 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) },
  vig: { value: 0.3 }, flash: { value: 0 }, fade: { value: 0 }, fadeCol: { value: new THREE.Color(0, 0, 0) }, rays: { value: 0 }, rayPos: { value: new THREE.Vector2(0.5, 0.7) },
  grain: { value: 0.04 }, ca: { value: 1 }, seed: { value: 0 }, px: { value: PX } };
const compPass = fsPass(compU, `uniform sampler2D src, b1, b2, nd; uniform vec2 res, tanH, rayPos; uniform mat4 camW, prevVP; uniform float mb, bloom, exposure, sat, contrast, vig, flash, fade, rays, grain, ca, seed, px;
  uniform vec3 lift, gain, fadeCol; varying vec2 vUv;
  float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
  vec3 fetch(vec2 uv){ vec2 q = uv - .5; float k = ca*.0012*dot(q,q)*4.; return vec3(texture2D(src, uv + q*k).r, texture2D(src, uv).g, texture2D(src, uv - q*k).b); }
  void main(){
    float d = abs(texture2D(nd, vUv).a); if (d == 0.) d = 2500.;
    vec4 wp = camW * vec4((vUv*2.-1.)*tanH*d, -d, 1.); vec4 pc = prevVP * wp; vec2 puv = pc.xy/pc.w*.5+.5;
    vec2 vel = (vUv - puv) * mb; float vl = length(vel); if (vl > .04) vel *= .04/vl;
    vec3 c = vec3(0.); for (int i=0;i<10;i++){ float t = (float(i)+h12(gl_FragCoord.xy+seed))/10. - .5; c += fetch(vUv - vel*t); } c /= 10.;
    c += (texture2D(b1, vUv).rgb*.6 + texture2D(b2, vUv).rgb*.8)*bloom;
    if (rays > 0.) { vec3 r = vec3(0.); vec2 dd = (vUv - rayPos)/32.; vec2 uv = vUv; float w = 1.; for(int i=0;i<32;i++){ uv -= dd; r += texture2D(b1, uv).rgb*w; w *= .95; } c += r/32.*rays*2.5; }
    c = aces(c*exposure);
    float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, sat); c = (c-.5)*contrast+.5; c = clamp(c*gain + lift, 0., 1.);
    vec2 q = vUv-.5; q.x *= res.x/res.y; float v = 1. - vig*smoothstep(.25, 1.05, length(q)*1.25); c *= v;
    c = mix(c, vec3(1.), flash); c = mix(c, fadeCol, fade);
    c = srgb(clamp(c,0.,1.));
    c += (h12(floor(gl_FragCoord.xy/max(1.,px*1.1)) + seed*7.13) - .5)*grain;
    c += (h12(gl_FragCoord.xy*1.7 + seed) - .5)/255.;
    gl_FragColor = vec4(c,1.); }`);

// ---------- light presets ----------
let CUR = {};
function applyLight(L) {
  CUR = L;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.gnd.value.set(L.skyGnd || L.fog); skyU.sunCol.value.set(L.sunDisc || '#000000'); skyU.sunSize.value = L.sunSize ?? 0; skyU.stars.value = L.stars || 0;
  hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = L.hemiI;
  sun.color.set(L.sun); sun.intensity = L.sunI; fill.color.set(L.fillCol || L.hemiSky); fill.intensity = L.fillI ?? 0.3;
  sun.shadow.radius = (L.shadowSoft ?? 3) * PX;
  scene.fog.color.set(L.fog); scene.fog.density = L.fogD ?? 0.002;
  shadowTint = L.shadowTint || '#5a5f86';
  const key = L.name || JSON.stringify([L.skyTop, L.skyHor, L.sunDisc, L.az, L.el, L.stars]);
  if (!envCache.has(key)) { skyClone.visible = true; envCache.set(key, pmrem.fromScene(skyScene, 0.02).texture); }
  scene.environment = envCache.get(key);
  scene.traverse((o) => { if (o.isMesh && o.material && o.material.envMapIntensity !== undefined && !o.userData.keepEnv) o.material.envMapIntensity = (o.userData.env ?? 1) * (L.env ?? 1); });
  for (const l of CTX.lights) l.intensity = l.userData.base * (L.practicals ?? 1);
  Object.assign(compU.exposure, { value: L.exposure ?? 1 }); compU.sat.value = L.sat ?? 1.05; compU.contrast.value = L.contrast ?? 1.05;
  compU.lift.value.set(L.lift || '#000000'); compU.gain.value.set(L.gain || '#ffffff'); compU.vig.value = L.vig ?? 0.3;
  compU.bloom.value = L.bloom ?? 0.5; brightU.thr.value = L.bloomThr ?? 1.0; compU.grain.value = L.grain ?? 0.035;
  inkU.ao.value = L.ao ?? 0.55; inkU.ink.value = L.ink ?? 0; inkU.inkCol.value.set(L.inkCol || '#3b2a24'); inkU.px.value = (L.inkW ?? 2.5) * PX;
}
const sunDirOf = (L) => { const az = rx(L.az ?? 40), el = rx(L.el ?? 45); return tmpA.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize(); };
function placeSun(L, focus, dist) {
  const dir = sunDirOf(L); skyU.sunDir.value.copy(dir);
  fill.position.copy(focus).addScaledVector(tmpB.set(-dir.x, 0.4, -dir.z).normalize(), 50); fill.target.position.copy(focus);
  const ext = L.shadowExt || THREE.MathUtils.clamp(dist * 0.9 + 6, 8, 90), sc = sun.shadow.camera;
  // snap the shadow camera to whole shadow texels so shadows never shimmer while the camera moves
  const texel = (2 * ext) / sun.shadow.mapSize.x; const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), dir.clone().negate(), new THREE.Vector3(0, 1, 0));
  const inv = m.clone().invert(); const f = focus.clone().applyMatrix4(inv); f.x = Math.round(f.x / texel) * texel; f.y = Math.round(f.y / texel) * texel; f.applyMatrix4(m);
  sun.position.copy(f).addScaledVector(dir, 150); sun.target.position.copy(f);
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix();
  sun.shadow.normalBias = Math.max(0.02, ext * 0.0012);
  // painted light direction for the character cards: where the key light comes from, on screen
  camera.updateMatrixWorld(); const s0 = focus.clone().project(camera), s1 = focus.clone().addScaledVector(dir, 2).project(camera);
  lightAngle = Math.atan2(-(s1.y - s0.y) / ASPECT, s1.x - s0.x);
  if (L.lightAngle !== undefined) lightAngle = rx(L.lightAngle);
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!(o.isMesh || o.isInstancedMesh || o.isPoints)) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip || o.userData.sky || o.isPoints || (o.material && o.material.transparent && !o.userData.nd)) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndFor(o.material, o.userData.noink);
    } else { o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; } }
  });
};

const camSet = (cam, C) => {
  cam.position.set(...C.pos); cam.up.set(0, 1, 0); cam.lookAt(...C.look); cam.rotateZ(rx(C.roll || 0));
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  cam.fov = C.fov; cam.near = C.near ?? THREE.MathUtils.clamp(d * 0.04, 0.03, 2); cam.far = C.far ?? 4000; cam.aspect = ASPECT;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return d;
};
const prevCam = new THREE.PerspectiveCamera();

window.renderFrame = (f) => {
  const S = STORY.shotAt(f), Lname = STORY.lightAt ? STORY.lightAt(f, S) : (S.light || 'day');
  const L = typeof Lname === 'string' ? { name: Lname, ...LIGHTS[Lname] } : Lname;
  if (!L || !L.skyTop) throw new Error('unknown light preset ' + Lname);
  const C = STORY.camAt(f), dist = camSet(camera, C);
  applyLight(L);
  const actors = STORY.actorsAt(f, CTX);
  STORY.worldAt?.(f, CTX, actors);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)), dist);
  drawActors(actors);
  sky.position.copy(camera.position);
  // motion blur from the previous frame's camera (pure function of f, so parallel renders agree); none across a cut
  const Sp = f > 0 ? STORY.shotAt(f - 1) : S, Cp = f > 0 ? STORY.camAt(f - 1) : C;
  const cut = Sp.id !== S.id && !(S.flow || Sp.flow) || C.cut;
  camSet(prevCam, cut ? C : Cp);
  compU.prevVP.value.multiplyMatrices(prevCam.projectionMatrix, prevCam.matrixWorldInverse); compU.camW.value.copy(camera.matrixWorld);
  const th = Math.tan(rx(camera.fov) / 2); inkU.tanH.value.set(th * ASPECT, th); compU.tanH.value.copy(inkU.tanH.value);
  // A colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // B normal + depth (no fog, no shadows)
  const fog = scene.fog; scene.fog = null; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { compU.src.value = rtNd.texture; }
  // C ink + AO, D lens
  const P = { ...(L.post || {}), ...(STORY.postAt ? STORY.postAt(f, S) : {}) };
  inkU.seed.value = 0; run(inkPass, rtInk); // fixed AO noise: no per-frame shimmer
  const D = STORY.dofAt ? STORY.dofAt(f) : { cinf: 0 };
  dofU.focus.value = D.focus ?? dist; dofU.cinf.value = (D.cinf || 0) * PX; dofU.near.value = D.near ?? 1; run(dofPass, rtDof);
  // E bloom
  run(brightPass, rtB1); blur(rtB1, rtB2, rtB1, bw, bh, 1.5);
  copyTo(rtB1, rtB3); blur(rtB3, rtB4, rtB3, rtB3.width, rtB3.height, 2.5);
  // F composite
  compU.mb.value = cut ? 0 : (P.mb ?? 1); compU.seed.value = (f * 17.13) % 1000; compU.flash.value = (C.flash || 0) + (P.flash || 0);
  compU.fade.value = P.fade || 0; compU.fadeCol.value.set(P.fadeCol || '#000000'); compU.rays.value = P.rays || 0; compU.ca.value = P.ca ?? (STORY.TOON === false ? 1 : 0.2);
  if (P.exposure) compU.exposure.value *= P.exposure; if (P.bloom !== undefined) compU.bloom.value = P.bloom; if (P.grain !== undefined) compU.grain.value = P.grain;
  if (P.rayAt) { tmpV.set(...P.rayAt).project(camera); compU.rayPos.value.set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5); }
  run(compPass, null);
  if (window.DEBUG_ND) compU.src.value = rtDof.texture;
  return true;
};
// small copy helpers for the bloom chain
const copyU = { src: { value: null } }; const copyScene = fsPass(copyU, `uniform sampler2D src; varying vec2 vUv; void main(){ gl_FragColor = texture2D(src, vUv); }`);
function copyTo(src, dst) { copyU.src.value = src.texture; run(copyScene, dst); }

window.CTX = CTX; window.TOTAL = STORY.TOTAL; window.FMT = FMT; window.SIZE = [W, H];
// wait for bundled fonts (signs, diegetic text) and warm up every light preset the story uses, then report ready
(async () => {
  const fonts = [['Oswald', 'fonts/Oswald-Bold.ttf', '700'], ['Fredoka', 'fonts/Fredoka-700.ttf', '700'], ['Fredoka', 'fonts/Fredoka-500.ttf', '500'], ['Luckiest Guy', 'fonts/LuckiestGuy-Regular.ttf', '400'], ['Bangers', 'fonts/Bangers-Regular.ttf', '400']];
  for (const [fam, url, wt] of fonts) { const ff = new FontFace(fam, `url(${url})`, { weight: wt }); document.fonts.add(await ff.load()); }
  await document.fonts.ready;
  STORY.afterFonts?.(CTX);
  window.ready = true;
})().catch(fail);
} catch (e) { fail(e); }
