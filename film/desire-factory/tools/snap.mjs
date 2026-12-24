// Snapshot frames: node snap.mjs <out.jpg> <w>x<h> t1 t2 ...   (tiles them into one contact image)
// or with --dir <folder> writes one PNG per time.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf' };
export function serve() { return new Promise(res => { const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1', () => res(s)); }); }
export function exe() { if(process.env.CHROME) return process.env.CHROME; const d = path.join(process.env.HOME, '.cache/ms-playwright'); const c = fs.readdirSync(d).filter(x => /^chromium-\d+$/.test(x)).sort().reverse(); for (const x of c) for (const sub of ['chrome-linux/chrome', 'chrome-linux64/chrome']) { const p = path.join(d, x, sub); if (fs.existsSync(p)) return p; } throw new Error('no chromium'); }
if (import.meta.filename === process.argv[1]) {
  const [out, size, ...ts] = process.argv.slice(2); const [w, h] = size.split('x').map(Number);
  const srv = await serve(), port = srv.address().port;
  const br = await chromium.launch({ executablePath: exe(), args: ['--disable-gpu-vsync', '--font-render-hinting=none'] });
  const pg = await br.newPage({ viewport: { width: w, height: h } });
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); }); pg.on('pageerror', e => console.log('[pageerror]', e.message));
  await pg.goto(`http://127.0.0.1:${port}/film/${process.env.PAGE || "index.html?"}&w=${w}&h=${h}`); await pg.waitForFunction('Film.ready', null, { timeout: 20000 });
  const tmp = fs.mkdtempSync('/tmp/snap-'); const files = [];
  for (const t of ts) { const id = await pg.evaluate(t => renderFrame(t), +t); const f = path.join(tmp, `f${String(files.length).padStart(3, '0')}.png`); await pg.locator('#cv').screenshot({ path: f }); files.push(f); console.log(t, id); }
  await br.close(); srv.close();
  const cols = Math.min(files.length, files.length <= 4 ? 2 : 3), cell = Math.round(1500 / cols / (w / Math.min(w, h)) * (w / Math.min(w, h)));
  if (files.length === 1) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', files[0], '-q:v', '3', out]);
  else execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(tmp, 'f*.png'), '-vf', `scale=${cell}:-1,tile=${cols}x${Math.ceil(files.length / cols)}`, '-frames:v', '1', '-q:v', '3', out]);
  fs.rmSync(tmp, { recursive: true });
}
