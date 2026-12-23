// Parallel frame renderer: several headless browsers render interleaved frames at the same time.
// usage: node render.mjs <outdir> <frames: "a-b" | "1,5,9" | "a-b,c-d"> [--jobs N] [--fmt 9x16|16x9|1x1|4x5] [--res 1440] [--png] [--step K] [--gpu]
//   RESUME is always on: frames already on disk are skipped (files are written atomically, so a half-written frame never counts).
//   --jobs default = CPU cores (max 6). --gpu uses the real graphics card (e.g. an RTX PC) instead of the CPU rasterizer.
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { execSync } from 'child_process'; import { pathToFileURL } from 'url';
// playwright: local node_modules first, else the global install (npm i -g playwright)
let chromium; try { ({ chromium } = await import('playwright')); } catch { const g = execSync('npm root -g').toString().trim(); ({ chromium } = await import(pathToFileURL(path.join(g, 'playwright', 'index.mjs')).href)); }
const argv = process.argv.slice(2), flag = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const pos = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !['--png', '--gpu'].includes(argv[i - 1])));
const [outdir, spec] = pos; if (!outdir || !spec) { console.log('usage: node render.mjs <outdir> <frames> [--jobs N] [--fmt 9x16] [--res 1440] [--png] [--gpu]'); process.exit(2); }
const jobs = Math.max(1, Math.min(+(flag('jobs', 0)) || Math.min(6, os.cpus().length), 12)), fmt = flag('fmt', process.env.FMT || '9x16'), res = +flag('res', process.env.RES || 1440);
const png = !!flag('png', false), step = +flag('step', 1), gpu = !!flag('gpu', !!process.env.GPU), qual = +(process.env.QUALITY || 0.97);
fs.mkdirSync(outdir, { recursive: true });
let frames = []; for (const part of spec.split(',')) { if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let f = a; f <= b; f += step) frames.push(f); } else frames.push(+part); }
const ext = png ? 'png' : 'jpg', name = (f) => path.join(outdir, `f${String(f).padStart(5, '0')}.${ext}`);
const todo = frames.filter((f) => !fs.existsSync(name(f)));
console.log(`frames ${frames.length}, to render ${todo.length}, jobs ${jobs}, ${fmt} @ ${res}, ${gpu ? 'GPU' : 'CPU (SwiftShader)'}`);
if (!todo.length) process.exit(0);
const root = process.env.WEB || path.resolve('web');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { console.log('404', q.url); s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on('listening', r));
const url = `http://localhost:${srv.address().port}/index.html?fmt=${fmt}&res=${res}${process.env.HASH || ''}`;
const args = gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=default'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const t0 = Date.now(); let done = 0; const errors = []; let shaderErr = null;
async function openPage(b, w) {
  const pg = await b.newPage({ viewport: { width: 800, height: 800 } });
  pg.on('console', (m) => { const t = m.text(); if (/Shader Error|ERR /.test(t)) { shaderErr = t.slice(0, 600); } if (/ERR|warn|unknown/i.test(t)) console.log(`[w${w}] PAGE`, t.slice(0, 600)); }); pg.on('pageerror', (e) => console.log(`[w${w}] ERR`, e.message));
  await pg.goto(url); await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 300000 });
  const err = await pg.evaluate(() => window.err); if (err) throw new Error('page failed to load: ' + err);
  return pg;
}
async function worker(w) {
  const mine = todo.filter((_, i) => i % jobs === w); if (!mine.length) return;
  const b = await chromium.launch({ args }); let pg = await openPage(b, w);
  for (const f of mine) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const d = await pg.evaluate(([f, png, q]) => { window.renderFrame(f); return document.getElementById('c').toDataURL(png ? 'image/png' : 'image/jpeg', q); }, [f, png, qual]);
        if (shaderErr) { const e = shaderErr; shaderErr = null; throw new Error('WebGL error: ' + e); }
        const tmp = name(f) + '.tmp'; fs.writeFileSync(tmp, Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(tmp, name(f)); break;
      } catch (e) {
        console.log(`[w${w}] frame ${f} failed (attempt ${attempt + 1}): ${e.message.split('\n')[0]}`);
        if (attempt === 1) errors.push(f); else { try { await pg.close(); } catch {} pg = await openPage(b, w); }
      }
    }
    done++; if (done % 10 === 0 || done === todo.length) { const s = (Date.now() - t0) / 1000, rate = s / done; console.log(`${done}/${todo.length}  ${rate.toFixed(2)} s/frame combined  ETA ${Math.round(rate * (todo.length - done) / 60)} min`); }
  }
  await b.close();
}
await Promise.all(Array.from({ length: jobs }, (_, w) => worker(w).catch((e) => { console.log(`[w${w}] worker died: ${e.message}`); errors.push('worker' + w); })));
srv.close();
console.log(`done in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
if (errors.length) { fs.writeFileSync(path.join(outdir, 'ERRORS.txt'), errors.join('\n')); console.log('FAILED frames:', errors.join(',')); process.exit(1); }
