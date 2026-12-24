// Shared pieces: keyframes, the night sky, title cards, looks, and the paper props
// that more than one scene uses.
'use strict';
(() => {
  const { P, tw, remap, clamp, lerp, ease, noise, hash, TAU, rng } = E;
  const C = {};

  /* ---------- keyframes ---------- */
  C.kf = (t, ks, fn = ease.io) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], (ks[i][2] || fn)(remap(t, ks[i - 1][0], ks[i][0])));
    return ks[ks.length - 1][1];
  };
  C.mixP = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w)];
  C.kfp = (t, ks, fn = ease.io) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return C.mixP(ks[i - 1][1], ks[i][1], (ks[i][2] || fn)(remap(t, ks[i - 1][0], ks[i][0])));
    return ks[ks.length - 1][1];
  };
  C.win = (t, a, b, c, d) => tw(t, a, b) * (1 - tw(t, c, d));
  C.qb = (a, k, b, u) => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * k[0] + u * u * b[0], v * v * a[1] + 2 * v * u * k[1] + u * u * b[1]]; };

  /* ---------- the night sky ----------
     Painted once onto a large sheet: deep blue paper, a pale river of stars, and
     pin-prick stars. A few larger stars twinkle live on top. */
  const SKYW = 2800, SKYH = 1800;
  let skyCv = null, twinkles = [];
  function buildSky() {
    skyCv = E.makeLayer(SKYW, SKYH); const c = skyCv.getContext('2d'), R = rng(404);
    c.fillStyle = E.lg(c, 0, 0, 0, SKYH, [[0, '#040a20'], [0.45, '#0a1a44'], [0.8, '#16377a'], [1, '#2a5aa6']]); c.fillRect(0, 0, SKYW, SKYH);
    // the river of stars: a diagonal band of soft light with darker lanes in it
    c.save(); c.translate(SKYW * 0.5, SKYH * 0.42); c.rotate(-0.72);
    c.globalCompositeOperation = 'screen';
    for (let k = 0; k < 520; k++) {
      const u = (R() - 0.5) * 3000, v = (R() + R() + R() - 1.5) * 190, r = 60 + R() * 190, warm = R() < 0.22;
      c.fillStyle = E.rg(c, u, v, 0, r, [[0, warm ? 'rgba(236,190,160,0.05)' : 'rgba(140,180,255,0.055)'], [1, 'rgba(120,160,255,0)']]);
      E.circle(c, u, v, r); c.fill();
    }
    c.globalCompositeOperation = 'multiply';
    for (let k = 0; k < 30; k++) {
      const u = (R() - 0.5) * 2800, v = (R() - 0.5) * 150, r = 50 + R() * 140;
      c.fillStyle = E.rg(c, u, v, 0, r, [[0, 'rgba(10,18,48,0.3)'], [1, 'rgba(10,18,48,0)']]); c.save(); c.translate(u, v); c.scale(2.4, 0.7); c.translate(-u, -v); E.circle(c, u, v, r); c.fill(); c.restore();
    }
    c.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 2600; k++) {
      const u = (R() - 0.5) * 3200, v = (R() + R() + R() - 1.5) * 230, s = 0.5 + Math.pow(R(), 4) * 2.2;
      c.fillStyle = `rgba(${226 + R() * 29 | 0},${232 + R() * 23 | 0},255,${0.25 + R() * 0.6})`; E.circle(c, u, v, s); c.fill();
    }
    c.restore();
    for (let k = 0; k < 1500; k++) {
      const x = R() * SKYW, y = R() * SKYH, s = 0.6 + Math.pow(R(), 5) * 3;
      c.fillStyle = `rgba(234,242,255,${(0.3 + R() * 0.6) * (1 - 0.6 * y / SKYH)})`; E.circle(c, x, y, s); c.fill();
    }
    for (let k = 0; k < 90; k++) twinkles.push({ x: R() * SKYW, y: R() * SKYH * 0.8, r: 2 + R() * 2.6, sp: 0.7 + R() * 2, ph: R() * TAU, four: R() < 0.4 });
  }
  // A four-pointed paper star.
  C.star4 = (c, x, y, r, rot = 0) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * TAU / 8, rr = i % 2 ? r * 0.34 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); };
  // Draw the sky in screen space. look = [x, y] in sheet pixels at the screen centre; k = scale.
  C.sky = (c, W, H, t, look = [1400, 700], k = 1, bright = 1) => {
    if (!skyCv) buildSky();
    c.save(); c.translate(W / 2, H / 2); c.scale(k * W / 1920, k * W / 1920); c.translate(-look[0], -look[1]);
    c.drawImage(skyCv, 0, 0);
    for (const s of twinkles) {
      const a = (0.45 + 0.55 * Math.sin(t * s.sp + s.ph)) * bright;
      c.fillStyle = E.rgba(P.star, 0.9 * a);
      if (s.four) { C.star4(c, s.x, s.y, s.r * 2.6, 0.39); c.fill(); } else { E.circle(c, s.x, s.y, s.r); c.fill(); }
      c.fillStyle = E.rg(c, s.x, s.y, 0, s.r * 7, [[0, E.rgba(P.bluePale, 0.22 * a)], [1, E.rgba(P.bluePale, 0)]]); E.circle(c, s.x, s.y, s.r * 7); c.fill();
    }
    c.restore();
  };
  // A paper Moon: pale disc, a darker limb, a few seas, and its glow.
  C.moon = (c, x, y, r, glow = 1) => {
    c.save();
    c.globalCompositeOperation = 'screen';
    c.fillStyle = E.rg(c, x, y, r * 0.8, r * 4.2, [[0, E.rgba(P.bluePale, 0.3 * glow)], [1, E.rgba(P.bluePale, 0)]]); E.circle(c, x, y, r * 4.2); c.fill();
    c.globalCompositeOperation = 'source-over';
    E.circle(c, x, y, r); E.cut(c, '#f2efe2', 5, 0.3);
    c.save(); E.circle(c, x, y, r); c.clip();
    c.fillStyle = 'rgba(150,165,200,0.38)';
    for (const m of [[0.28, -0.3, 0.2], [0.42, 0.18, 0.13], [-0.05, 0.36, 0.16], [-0.3, -0.1, 0.1]]) { E.circle(c, x + m[0] * r, y + m[1] * r, m[2] * r); c.fill(); }
    c.fillStyle = 'rgba(16,30,70,0.5)'; E.circle(c, x - r * 0.62, y - r * 0.12, r * 1.02); c.fill();
    c.restore(); c.restore();
  };

  /* ---------- words on screen ---------- */
  C.text = (c, str, x, y, font, color = P.paper, align = 'center', spacing = 0) => {
    c.save(); c.fillStyle = color; c.font = font; c.textAlign = align; c.textBaseline = 'alphabetic';
    if (spacing) c.letterSpacing = spacing + 'px';
    c.fillText(str, x, y); c.restore();
  };
  // An idea card: a small label, a large serif line, drawn straight onto the picture.
  C.card = (c, W, H, k, eyebrow, title, o = {}) => {
    if (k <= 0) return;
    const u = W / 1920, y = (o.y || 0.2) * H - (1 - k) * 18 * u;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = clamp(k);
    c.fillStyle = E.rg(c, W / 2, y + 30 * u, 0, 620 * u, [[0, 'rgba(4,9,26,0.62)'], [1, 'rgba(4,9,26,0)']]);
    c.save(); c.translate(W / 2, y + 30 * u); c.scale(1.5, 0.42); c.translate(-W / 2, -(y + 30 * u)); E.circle(c, W / 2, y + 30 * u, 620 * u); c.fill(); c.restore();
    c.shadowColor = 'rgba(2,5,16,0.7)'; c.shadowBlur = 18 * u; c.shadowOffsetY = 4 * u;
    if (eyebrow) C.text(c, eyebrow.toUpperCase(), W / 2, y - 40 * u, `600 ${42 * u}px Sans`, '#ffc98f', 'center', 6 * u);
    C.text(c, title, W / 2, y + 74 * u, `${o.italic ? 'italic ' : ''}${(o.size || 104) * u}px Serif`, P.card);
    c.restore();
  };

  /* ---------- looks ---------- */
  K.looks.you = { skin: P.skin, skinShade: P.skinShade, hair: '#3a2a26', hairStyle: 'curls', top: '#8fb0e6', topShade: '#6f8fc6', sleeve: '#8fb0e6', legs: '#39508a', legsShade: '#2b3d6c', shoe: P.skinShade, build: 1.0, headScale: 1.12 };
  K.looks.youDay = { ...K.looks.you, top: '#d6a253', topShade: '#b3843e', sleeve: '#d6a253', legs: '#34436e', legsShade: '#28345a', shoe: '#2a2230' };
  K.looks.kid = { skin: P.skin2, skinShade: P.skin2Shade, hair: P.hair2, hairStyle: 'long', top: '#e9c46a', topShade: '#c9a550', sleeve: '#e9c46a', legs: '#5673a8', legsShade: '#41598a', shoe: '#2a2230', build: 0.62, headScale: 1.34 };
  K.looks.carer = { skin: P.skin3, skinShade: P.skin3Shade, hair: P.hair, hairStyle: 'long', top: '#b9d2ee', topShade: '#93b0d2', sleeve: '#b9d2ee', legs: '#5a6c94', legsShade: '#45557a', shoe: '#22283c', build: 0.96, headScale: 1.12 };
  K.looks.elder = { skin: P.skin2, skinShade: P.skin2Shade, hair: P.hairGrey, hairStyle: 'curls', top: '#7c6aa6', topShade: '#5f4f86', sleeve: '#7c6aa6', legs: '#3a3f5c', legsShade: '#2c3048', shoe: '#22283c', build: 0.94, headScale: 1.12 };
  K.looks.worker = { skin: P.skin3, skinShade: P.skin3Shade, hair: P.hair, hairStyle: 'curls', top: '#c96f4a', topShade: '#a35536', sleeve: '#c96f4a', legs: '#3a4560', legsShade: '#2c3550', shoe: '#22283c', build: 1.0, headScale: 1.12 };
  K.looks.maker = { skin: P.skin2, skinShade: P.skin2Shade, hair: '#6a4a2e', hairStyle: 'long', top: '#5f8a78', topShade: '#487062', sleeve: '#5f8a78', legs: '#4f6384', legsShade: '#3a4b68', shoe: '#22283c', build: 0.95, headScale: 1.12 };
  K.looks.patient = { skin: P.skin2, skinShade: P.skin2Shade, hair: P.hair2, hairStyle: 'curls', top: '#dfe6f2', topShade: '#b9c4d8', sleeve: '#dfe6f2', legs: '#dfe6f2', legsShade: '#b9c4d8', shoe: P.skin2Shade, build: 0.95, headScale: 1.12 };
  C.tint = (look, o) => ({ ...look, ...o });

  /* ---------- props ---------- */
  // A drinking glass. (x, y) = centre of its base; level 0..1.
  C.glass = (c, x, y, s = 1, level = 0, tilt = 0) => {
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
    const body = () => E.path(c, [[-19, -62], [19, -62], [15, 0], [-15, 0]]);
    body(); E.cut(c, 'rgba(190,214,255,0.24)', 3, 0.3);
    if (level > 0.02) { const h = 54 * clamp(level), w = 15 + 3.4 * clamp(level); c.fillStyle = 'rgba(132,186,255,0.78)'; E.path(c, [[-w, -h - 2], [w, -h - 2], [15, -2], [-15, -2]]); c.fill(); c.fillStyle = 'rgba(232,244,255,0.8)'; c.fillRect(-w, -h - 3, w * 2, 3); }
    c.strokeStyle = 'rgba(226,238,255,0.8)'; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-19, -62); c.lineTo(-15, 0); c.lineTo(15, 0); c.lineTo(19, -62); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-12, -54, 3.4, 40);
    c.restore();
  };
  // A paper lantern with a light inside: the new minds. glow 0..1.
  C.lantern = (c, x, y, s = 1, glow = 1, t = 0, col = P.mint) => {
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.3 + x * 0.01) * 0.05); c.scale(s, s);
    E.rr(c, -11, -44, 22, 8, 3); c.fillStyle = '#243a5e'; c.fill(); E.rr(c, -11, 36, 22, 8, 3); c.fill();
    E.curve(c, [[-12, -38], [-30, -20], [-32, 8], [-14, 38], [14, 38], [32, 8], [30, -20], [12, -38]], true, 0.5);
    E.cut(c, E.mixHex('#31577a', E.mixHex(col, '#ffffff', 0.25), clamp(glow)), 4, 0.3);
    c.save(); E.curve(c, [[-12, -38], [-30, -20], [-32, 8], [-14, 38], [14, 38], [32, 8], [30, -20], [12, -38]], true, 0.5); c.clip();
    c.strokeStyle = 'rgba(20,60,70,0.22)'; c.lineWidth = 2; for (const k of [-18, -7, 7, 18]) { c.beginPath(); c.moveTo(k * 0.45, -40); c.quadraticCurveTo(k * 1.7, 0, k * 0.45, 40); c.stroke(); }
    c.restore(); c.restore();
  };
  // Its light, for the emissive pass (screen blend).
  C.lanternGlow = (c, x, y, s = 1, glow = 1, col = P.mint) => {
    if (glow <= 0) return;
    c.fillStyle = E.rg(c, x, y, 0, 150 * s, [[0, E.rgba('#f2fffa', 0.6 * glow)], [0.16, E.rgba(col, 0.42 * glow)], [1, E.rgba(col, 0)]]); E.circle(c, x, y, 150 * s); c.fill();
  };
  // A wish: a small folded paper star with a warm light of its own.
  C.wish = (c, x, y, r, rot = 0) => { C.star4(c, x, y, r, rot); E.cut(c, P.lamp, 2, 0.3); C.star4(c, x, y, r * 0.5, rot); c.fillStyle = P.lampHot; c.fill(); };
  C.wishGlow = (c, x, y, r, a = 1) => { c.fillStyle = E.rg(c, x, y, 0, r * 5, [[0, E.rgba(P.lamp, 0.55 * a)], [1, E.rgba(P.amber, 0)]]); E.circle(c, x, y, r * 5); c.fill(); };

  // Rolling paper hills along the ground. pts: [[x, y], ...] top edge, filled down to `base`.
  C.hill = (c, pts, base, fill, depth = 8) => {
    c.beginPath(); c.moveTo(pts[0][0], base); c.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]); c.lineTo(l[0], base); c.closePath(); E.cut(c, fill, depth, 0.4);
  };
  // A small paper house, seen from the front. lit: window light 0..1.
  C.cottage = (c, x, base, w, h, roof, o = {}) => {
    const col = o.col || '#3f5586';
    E.path(c, [[x - w / 2, base], [x - w / 2, base - h], [x + w / 2, base - h], [x + w / 2, base]]); E.cut(c, col, 6);
    E.path(c, [[x - w / 2 - 18, base - h + 4], [x, base - h - roof], [x + w / 2 + 18, base - h + 4]]); E.cut(c, o.roof || '#263860', 6);
    if (o.chimney) { c.fillStyle = E.shade(col, -0.25); c.fillRect(x + w * 0.2, base - h - roof * 0.9, w * 0.12, roof * 0.6); }
    c.fillStyle = E.shade(col, -0.35); E.rr(c, x - w * 0.36, base - h * 0.5, w * 0.2, h * 0.5, 4); c.fill();
  };
  // Window panes for the emissive pass. list: [[x, y, w, h, on 0..1, colour?]]
  C.panes = (c, list) => {
    for (const p of list) {
      if (p[4] <= 0) continue;
      const col = p[5] || P.lamp;
      c.fillStyle = E.rgba(col, 0.9 * p[4]); c.fillRect(p[0], p[1], p[2], p[3]);
      c.fillStyle = E.rg(c, p[0] + p[2] / 2, p[1] + p[3] / 2, 0, Math.max(p[2], p[3]) * 2.6, [[0, E.rgba(col, 0.3 * p[4])], [1, E.rgba(col, 0)]]);
      E.circle(c, p[0] + p[2] / 2, p[1] + p[3] / 2, Math.max(p[2], p[3]) * 2.6); c.fill();
    }
  };

  // Cross-fade helper for hard cuts: a short dip keeps cuts from strobing.
  C.dip = (c, W, H, k) => { if (k <= 0) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = E.rgba(P.night, clamp(k)); c.fillRect(0, 0, W, H); c.restore(); };

  window.C = C;
})();
