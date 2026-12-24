// Render the film: node render.mjs <out.mp4> <w>x<h> [t0 t1] [--scale 0.5] [--nocap]
import { chromium } from 'playwright-core'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { serve, exe } from './snap.mjs';
const args = process.argv.slice(2), flag = n => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const nocap = args.includes('--nocap'); if (nocap) args.splice(args.indexOf('--nocap'), 1);
const extra = flag('--query') || '';
const audio = flag('--audio') || path.resolve(import.meta.dirname, '../audio/build/mix.wav'), workers = +(flag('--workers') || 8), crf = flag('--crf') || '23';
const [out, size, t0s, t1s] = args; const [w, h] = size.split('x').map(Number);
const root = path.resolve(import.meta.dirname, '..'), tl = JSON.parse(fs.readFileSync(path.join(root, 'film/timeline.json'))), fps = tl.fps;
const t0 = +(t0s || 0), t1 = +(t1s || tl.duration), f0 = Math.round(t0 * fps), f1 = Math.round(t1 * fps);
const dir = fs.mkdtempSync('/tmp/render-'); const srv = await serve(), port = srv.address().port;
console.log(dir); const br = await chromium.launch({ executablePath: exe(), args: ['--font-render-hinting=none'] });
let done = 0; const started = Date.now();
await Promise.all([...Array(workers)].map(async (_, k) => {
  const pg = await br.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => console.log('[pageerror]', e.message));
  await pg.goto(`http://127.0.0.1:${port}/film/index.html?w=${w}&h=${h}${nocap ? '&cap=0' : ''}${extra}`); await pg.waitForFunction('Film.ready', null, { timeout: 30000 });
  for (let f = f0 + k; f < f1; f += workers) {
    const b64 = await pg.evaluate(t => { renderFrame(t); return document.getElementById('cv').toDataURL('image/jpeg', 0.98).slice(23); }, f / fps);
    fs.writeFileSync(path.join(dir, `f${String(f - f0).padStart(5, '0')}.jpg`), Buffer.from(b64, 'base64'));
    if (++done % 150 === 0) console.log(`${done}/${f1 - f0} frames, ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  await pg.close();
}));
await br.close(); srv.close();
const a = (audio !== 'none' && fs.existsSync(audio)) ? ['-ss', String(t0), '-t', String(t1 - t0), '-i', audio] : [];
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.jpg'), ...a, '-c:v', 'libx264', '-threads', '8', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,eq=contrast=1.055:saturation=1.12:brightness=0.004', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', ...(a.length ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-metadata', 'title=Desire Factory','-g','60','-movflags', '+faststart', out], { stdio: 'inherit' });
fs.rmSync(dir, { recursive: true }); console.log('wrote', out, `${((Date.now() - started) / 1000).toFixed(0)}s`);
