// Engine: deterministic helpers, camera, paper + light compositing.
// Everything is a pure function of time so frames can be rendered in any order.
'use strict';

const E = {};

/* ---------- maths ---------- */
E.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
E.lerp = (a, b, t) => a + (b - a) * t;
E.remap = (t, a, b) => E.clamp((t - a) / (b - a));           // 0..1 between a and b
E.ease = {
  io: x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: x => 1 - Math.pow(1 - x, 3),
  in: x => x * x * x,
  outBack: x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  sine: x => 0.5 - 0.5 * Math.cos(Math.PI * x),
  outQuint: x => 1 - Math.pow(1 - x, 5),
};
// tween(t, a, b, fn): eased 0..1
E.tw = (t, a, b, fn = E.ease.io) => fn(E.remap(t, a, b));
E.pulse = (t, a, b, edge = 0.3) => Math.min(E.remap(t, a, a + edge), 1 - E.remap(t, b - edge, b));
E.rng = seed => { let s = seed >>> 0; return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
E.hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// smooth 1-D value noise, deterministic
E.noise = (x, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return E.lerp(E.hash(i + seed * 57.3), E.hash(i + 1 + seed * 57.3), u) * 2 - 1; };
E.TAU = Math.PI * 2;

/* ---------- colour ---------- */
E.hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
E.mix = (a, b, t) => { const A = E.hex(a), B = E.hex(b); return `rgb(${A.map((v, i) => Math.round(E.lerp(v, B[i], t))).join(',')})`; };
E.mixHex = (a, b, t) => { const A = E.hex(a), B = E.hex(b); return '#' + A.map((v, i) => Math.round(E.lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
E.rgba = (h, a) => { const c = E.hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
E.shade = (h, k) => (k >= 0 ? E.mixHex(h, '#f3f1ea', k) : E.mixHex(h, '#060a18', -k));

/* ---------- palette: night blues, pale paper, lamplight ---------- */
E.P = {
  ink: '#0b1226', night: '#050a1c', walnutDeep: '#2a2733', walnut: '#3f3a48', walnutMid: '#5a5260', walnutLight: '#7d7480', oak: '#a3957f',
  wall: '#566a94', wallDark: '#3b4a70', wallWarm: '#6f83ab',
  paper: '#f1ece0', paperWarm: '#e6dcc4', paperDim: '#c7c2b4', kraft: '#b89b6c', card: '#f8f4ea',
  lamp: '#ffd08a', lampHot: '#fff1cf', amber: '#f6b46e', ember: '#e08a45', alert: '#e0604a',
  brass: '#c9a25a', sage: '#5f8a78', sageDark: '#3d5f55', oxblood: '#5b2f43', rose: '#b0596a', plum: '#2c2242',
  skin: '#dca679', skinShade: '#b97f55', skin2: '#e8bd98', skin2Shade: '#c4916c', skin3: '#9c6a48', skin3Shade: '#7c5036',
  hair: '#231a18', hair2: '#5a3320', hairGrey: '#b9bcc6', shirt: '#3a4560', shirtLight: '#54607e', trousers: '#232b44',
  sweater: '#a2483f', sweaterShade: '#7d342f', denim: '#4f6384', denimShade: '#3a4b68',
  slate: '#3a4a66', dawn: '#f0b890', dawnSky: '#e9c7a0', nightSky: '#0a1634', nightSky2: '#1c3566',
  navy: '#0d1a3c', navyMid: '#16285a', blue: '#4f8ff7', bluePale: '#b9d2ff', sky1: '#07102a', sky2: '#12306a', star: '#eaf2ff', mint: '#8ff0d0', mintHot: '#e6fff6', teal: '#3fb89a',
};

/* ---------- drawing helpers ---------- */
E.path = (c, pts, close = true) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close) c.closePath(); };
E.rr = (c, x, y, w, h, r) => { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
E.circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, E.TAU); };
// smooth closed/open curve through points
E.curve = (c, pts, close = false, tension = 0.5) => {
  const n = pts.length; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  const P = i => close ? pts[(i + n) % n] : pts[E.clamp(i, 0, n - 1)];
  const lim = close ? n : n - 1;
  for (let i = 0; i < lim; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * tension / 3, p1[1] + (p2[1] - p0[1]) * tension / 3, p2[0] - (p3[0] - p1[0]) * tension / 3, p2[1] - (p3[1] - p1[1]) * tension / 3, p2[0], p2[1]);
  }
  if (close) c.closePath();
};
// Fill the current path as a piece of cut paper: soft contact shadow underneath.
E.cut = (c, fill, depth = 6, alpha = 0.35) => {
  c.save();
  if (depth > 0) { c.shadowColor = `rgba(2,5,16,${alpha})`; c.shadowBlur = depth * 1.6; c.shadowOffsetX = depth * 0.35 * E._shadowScale; c.shadowOffsetY = depth * 0.8 * E._shadowScale; }
  c.fillStyle = fill; c.fill(); c.restore();
};
E._shadowScale = 1;
E.lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
E.rg = (c, x, y, r0, r1, stops) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };

/* ---------- camera ---------- */
// cam = {x, y, z, r}: world point at screen centre, zoom (screen px per world unit at 1080 ref), rotation.
E.camApply = (c, cam, W, H) => {
  const k = (cam.z || 1) * (Math.min(W, H) / 1080);
  c.translate(W / 2, H / 2); if (cam.r) c.rotate(cam.r); c.scale(k, k); c.translate(-cam.x, -cam.y);
  E._shadowScale = k; // canvas shadows ignore transforms, so scale them by hand
  return k;
};
E.camMix = (a, b, t) => ({ x: E.lerp(a.x, b.x, t), y: E.lerp(a.y, b.y, t), z: Math.exp(E.lerp(Math.log(a.z), Math.log(b.z), t)), r: E.lerp(a.r || 0, b.r || 0, t) });
// keyframed camera: keys = [[time, cam, easeFn?], ...]
E.camKeys = (t, keys) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const fn = keys[i][2] || E.ease.io; return E.camMix(keys[i - 1][1], keys[i][1], fn(E.remap(t, keys[i - 1][0], keys[i][0]))); }
  return keys[keys.length - 1][1];
};
// handheld drift so locked-off shots stay alive
E.drift = (cam, t, amt = 1, seed = 1) => ({ ...cam, x: cam.x + E.noise(t * 0.35, seed) * 5 * amt / cam.z, y: cam.y + E.noise(t * 0.3, seed + 9) * 4 * amt / cam.z, r: (cam.r || 0) + E.noise(t * 0.22, seed + 5) * 0.0025 * amt });

/* ---------- light pass ----------
   Scene draws flat paper colours; then darkness is multiplied over it with holes
   punched where lamps are, and warm bloom is screened on top. */
E.makeLayer = (W, H) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; };
E.lightPass = (ctx, W, H, cam, opts) => {
  // opts: {ambient: 0..1 darkness, tint: hex, lights: [{x,y,r,i, sx?, sy?, color?, bloom?}], cones:[...]}
  const L = E._lightLayer && E._lightLayer.width === W && E._lightLayer.height === H ? E._lightLayer : (E._lightLayer = E.makeLayer(W, H));
  const c = L.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  c.fillStyle = E.rgba(opts.tint || '#081230', opts.ambient); c.fillRect(0, 0, W, H);
  c.save(); E.camApply(c, cam, W, H);
  c.globalCompositeOperation = 'destination-out';
  for (const l of opts.lights || []) {
    if (l.i <= 0) continue;
    c.save(); c.translate(l.x, l.y); c.scale(l.sx || 1, l.sy || 1);
    c.fillStyle = E.rg(c, 0, 0, 0, l.r, [[0, `rgba(0,0,0,${l.i})`], [0.25, `rgba(0,0,0,${l.i * 0.82})`], [0.6, `rgba(0,0,0,${l.i * 0.36})`], [1, 'rgba(0,0,0,0)']]);
    c.beginPath(); c.arc(0, 0, l.r, 0, E.TAU); c.fill(); c.restore();
  }
  for (const k of opts.cones || []) { // lamp cone: apex (x,y), direction angle a, half-spread s, length len
    if (k.i <= 0) continue;
    c.save(); c.translate(k.x, k.y); c.rotate(k.a);
    const g = c.createLinearGradient(0, 0, k.len, 0); g.addColorStop(0, `rgba(0,0,0,${k.i})`); g.addColorStop(0.5, `rgba(0,0,0,${k.i * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.filter = `blur(${Math.max(1, 14 * E._shadowScale)}px)`; c.beginPath(); c.moveTo(0, -k.w0 || 0); c.lineTo(k.len, -Math.tan(k.s) * k.len); c.lineTo(k.len, Math.tan(k.s) * k.len); c.lineTo(0, k.w0 || 0); c.closePath(); c.fill(); c.restore();
  }
  c.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(L, 0, 0);
  // bloom
  ctx.globalCompositeOperation = 'screen'; E.camApply(ctx, cam, W, H);
  for (const l of opts.lights || []) {
    const b = (l.bloom === undefined ? 0.5 : l.bloom) * l.i; if (b <= 0) continue;
    const col = l.color || E.P.lamp;
    ctx.save(); ctx.translate(l.x, l.y); ctx.scale(l.sx || 1, l.sy || 1);
    ctx.fillStyle = E.rg(ctx, 0, 0, 0, l.r * 0.8, [[0, E.rgba(col, 0.55 * b)], [0.3, E.rgba(col, 0.2 * b)], [1, E.rgba(col, 0)]]);
    ctx.beginPath(); ctx.arc(0, 0, l.r * 0.8, 0, E.TAU); ctx.fill(); ctx.restore();
  }
  ctx.restore();
};

/* ---------- paper grain + vignette (screen space, applied last) ---------- */
E._grain = null;
E.buildGrain = () => {
  const S = 512, cv = E.makeLayer(S, S), c = cv.getContext('2d'), id = c.createImageData(S, S), r = E.rng(20261208);
  // fibre noise: fine grain plus a few soft blotches, mid-grey centred for overlay blending
  const blot = new Float32Array(S * S);
  for (let k = 0; k < 260; k++) { const cx = r() * S, cy = r() * S, rad = 6 + r() * 30, amp = (r() - 0.5) * 16; for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const d = Math.hypot(x, y) / rad; if (d < 1) { const px = ((cx + x) | 0 + S * 4) % S, py = ((cy + y) | 0 + S * 4) % S; blot[((py + S) % S) * S + ((px + S) % S)] += amp * (1 - d) * (1 - d); } } }
  for (let i = 0; i < S * S; i++) { const v = 128 + (r() - 0.5) * 46 + blot[i]; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  c.putImageData(id, 0, 0);
  // long fibres
  c.globalAlpha = 0.10; c.lineWidth = 0.7;
  for (let k = 0; k < 220; k++) { c.strokeStyle = r() > 0.5 ? '#fff' : '#000'; const x = r() * S, y = r() * S, a = r() * E.TAU, l = 6 + r() * 26; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 6, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  E._grain = cv;
};
E.finish = (ctx, W, H, t, o = {}) => {
  if (!E._grain) E.buildGrain();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // vignette
  const v = o.vignette === undefined ? 0.55 : o.vignette;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = E.rg(ctx, W / 2, H / 2, Math.min(W, H) * 0.32, Math.hypot(W, H) * 0.58, [[0, 'rgba(255,255,255,1)'], [1, `rgb(${Math.round(255 * (1 - v * 1.05))},${Math.round(255 * (1 - v))},${Math.round(255 * (1 - v * 0.78))})`]]);
  ctx.fillRect(0, 0, W, H);
  // grain, re-seated 12 times a second so it breathes like stop motion
  const f = Math.floor(t * 12), ox = Math.floor(E.hash(f) * 512), oy = Math.floor(E.hash(f + 91) * 512);
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = o.grain === undefined ? 0.5 : o.grain;
  const s = 1.6 * Math.min(W, H) / 1080; ctx.scale(s, s);
  ctx.fillStyle = ctx.createPattern(E._grain, 'repeat'); ctx.translate(-ox, -oy); ctx.fillRect(ox, oy, W / s + 1, H / s + 1);
  ctx.restore();
};

/* ---------- 2-bone IK ---------- */
// returns the joint position between a (root) and b (target); bend = +1/-1 picks the side
E.ik = (ax, ay, bx, by, l1, l2, bend = 1) => {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.5; if (d > max) { dx *= max / d; dy *= max / d; d = max; bx = ax + dx; by = ay + dy; }
  const a = Math.acos(E.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const base = Math.atan2(dy, dx) + a * bend;
  return { jx: ax + Math.cos(base) * l1, jy: ay + Math.sin(base) * l1, ex: bx, ey: by };
};

if (typeof window !== 'undefined') window.E = E;
