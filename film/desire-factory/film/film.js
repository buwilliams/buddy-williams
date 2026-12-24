// Scene registry + frame renderer. window.renderFrame(t) draws one frame; pure function of t.
'use strict';
const Film = { scenes: [], images: {}, pending: [], ready: false, T: null };
Film.add = s => Film.scenes.push(s);            // {id, a, b, draw(ctx, t, env)}
Film.img = (name, src) => { const im = new Image(); im.src = src; Film.images[name] = im; return im; };
Film.boot = async () => {
  const q = new URLSearchParams(location.search);
  const W = +(q.get('w') || 1920), H = +(q.get('h') || 1080);
  const cv = document.getElementById('cv'); cv.width = W; cv.height = H;
  Film.ctx = cv.getContext('2d'); Film.W = W; Film.H = H;
  Film.tl = await (await fetch('timeline.json')).json(); Film.T = Film.tl.marks;
  await Promise.all(Object.values(Film.images).map(im => im.decode().catch(() => console.warn('image failed', im.src))));
  await Promise.all(['16px Serif', 'italic 16px Serif', '600 16px Serif', '16px Sans', '600 16px Sans'].map(f => document.fonts.load(f)));
  await Promise.all(Film.pending);
  Film.captions = q.get('cap') !== '0'; Film.raw = q.get('raw') === '1';
  if (q.get('cam')) { const [x, y, z] = q.get('cam').split(',').map(Number); Film.cam = { x, y, z }; }
  Film.ready = true;
  if (q.get('t')) renderFrame(+q.get('t'));
};
window.renderFrame = t => {
  const { ctx, W, H } = Film, env = { W, H, tall: H > W * 1.2, T: Film.T, tl: Film.tl };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = E.P.night; ctx.fillRect(0, 0, W, H);
  // The picture follows the voice: real time -> story time through the warp knots in timeline.json.
  const K = Film.raw ? null : Film.tl.warp; let ts = t;
  if (Film.cam) env.cam = Film.cam;
  if (K) for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const a = K[i - 1], b = K[i]; ts = a[1] + (t - a[0]) * (b[1] - a[1]) / Math.max(1e-9, b[0] - a[0]); break; }
  const time = s => (s.id === 'captions' ? t : ts);
  const live = Film.scenes.filter(s => time(s) >= s.a && time(s) < s.b);
  for (const s of live) { ctx.save(); s.draw(ctx, time(s), env); ctx.restore(); }
  return live.map(s => s.id).join(',');
};
