// Debug helper: load the story page and run a JS expression against window (CTX is exposed as window.CTX).
// node probe.mjs <web dir> "<js expression>" [frame]
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { execSync } from 'child_process'; import { pathToFileURL } from 'url';
// playwright: local node_modules first, else the global install (npm i -g playwright)
let chromium; try { ({ chromium } = await import('playwright')); } catch { const g = execSync('npm root -g').toString().trim(); ({ chromium } = await import(pathToFileURL(path.join(g, 'playwright', 'index.mjs')).href)); }
const [web, expr, frame] = process.argv.slice(2);
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(web, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage(); pg.on('console', (m) => console.log('[page]', m.text().slice(0, 300)));
await pg.goto(`http://localhost:${srv.address().port}/index.html?res=360`); await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 300000 });
console.log(await pg.evaluate(([e, f]) => { if (window.err) return 'ERR ' + window.err; if (f) window.renderFrame(+f); return JSON.stringify(eval(e), null, 1); }, [expr, frame]));
await b.close(); srv.close();
