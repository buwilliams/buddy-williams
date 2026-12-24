// The town the water came through, the workshop that is short of minds, the
// machine that learns to guess, and the night the new minds fill the sky.
'use strict';
(() => {
  const { P, tw, remap, clamp, lerp, ease, noise, hash, TAU, rng, pulse } = E;
  const { kf, kfp, mixP, win, qb } = C;
  const GF = 900, MOON = [8250, -1280];

  /* ---------- layout ---------- */
  const PIPE = [[3100, 700], [3100, 1010], [3800, 1010], [3800, 800], [3880, 800], [3880, 1010], [4490, 1010], [4490, 330], [4610, 330], [4610, 1010], [8760, 1010], [8760, 912]];
  const PL = [0]; for (let i = 1; i < PIPE.length; i++) PL.push(PL[i - 1] + Math.hypot(PIPE[i][0] - PIPE[i - 1][0], PIPE[i][1] - PIPE[i - 1][1]));
  const pipeAt = u => { const d = clamp(u) * PL[PL.length - 1]; let i = 1; while (i < PL.length - 1 && PL[i] < d) i++; return mixP(PIPE[i - 1], PIPE[i], (d - PL[i - 1]) / (PL[i] - PL[i - 1] || 1)); };
  const R0 = rng(77);
  const cottages = [4860, 5120, 5370, 5640, 5900, 6160, 7040, 7300].map((x, i) => ({ x, w: 190 + R0() * 50, h: 150 + R0() * 50, roof: 90 + R0() * 40, col: ['#40588c', '#4a5f96', '#3a507f', '#51669c'][i % 4], on: 0.25 + R0() * 0.6 }));
  const towers = [[5010, 250, 900], [5330, 300, 1380], [5700, 270, 1100], [6020, 320, 1720], [6420, 260, 1260], [6760, 300, 1560], [7120, 280, 1040], [7440, 330, 1420], [7800, 250, 880]].map((b, i) => {
    const [x, w, h] = b, cols = Math.max(2, Math.round(w / 78)), rows = Math.floor((h - 70) / 96), wins = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) wins.push({ x: x - w / 2 + (q + 0.5) * w / cols - 17, y: GF - h + 54 + r * 96, human: R0() < 0.4, ph: R0(), born: R0() });
    return { x, w, h, wins, order: [4, 1, 6, 0, 8, 3, 5, 2, 7][i], col: ['#1c2f5c', '#20356a', '#192a54'][i % 3] };
  });
  const allWins = []; towers.forEach(tw_ => tw_.wins.forEach(w => allWins.push(w)));
  // sixteen windows wait for a want to reach them (the name card): wanted, then real
  { let k = 0; allWins.forEach((w, i) => { if (!w.human && i % 11 === 5 && k < 16) { w.human = true; w.late = k++; } }); }
  const lateWins = allWins.filter(w => w.late !== undefined).sort((a, b) => a.late - b.late);
  const darkWins = allWins.filter(w => !w.human);
  const LABWIN = [6020, GF - 1720 + 54 + 96 * 9];                  // the workshop's window, in the tallest tower
  darkWins.sort((a, b) => Math.hypot(a.x - LABWIN[0], a.y - LABWIN[1]) - Math.hypot(b.x - LABWIN[0], b.y - LABWIN[1]));
  darkWins.forEach((w, i) => { w.rank = i / darkWins.length; });
  const CLINIC = { x: 6530, w: 420, h: 330 };
  const PAD = [8080, GF];

  const SC = 0.68;                                                     // people and rooms in the street, against the houses
  const scaled = (c, x, k, f) => { c.save(); c.translate(x, GF); c.scale(k, k); c.translate(-x, -GF); f(); c.restore(); };
  const stride = (x, off, S = 84) => { const f = x / S + off, k = Math.floor(f + 0.5), u = clamp((f + 0.5 - k) / 0.45); return [S * (k - 1 + ease.io(u) - off) + S * 0.5, Math.sin(Math.PI * u) * 22]; };
  const towerUp = (tw_, t, T) => ease.out(remap(t, T.cities + tw_.order * 0.2, T.cities + tw_.order * 0.2 + 1.5));

  /* ---------- streets: everything outside the house ---------- */
  function streets(c, t, T, cam) {
    // the lake, far right, and the Moon above it
    C.moon(c, MOON[0], MOON[1], 150, 1);
    c.fillStyle = '#16356e'; c.fillRect(8560, GF - 6, 2400, 30);
    c.fillStyle = 'rgba(190,214,255,0.3)'; for (let k = 0; k < 9; k++) { const y = GF + 2 + k * 2.4, x = 8700 + k * 30 + Math.sin(t * 0.8 + k) * 20; c.fillRect(x, y, 300 - k * 22, 2); }
    // soil, and the pipe the water came through
    c.fillStyle = '#0d1a36'; c.fillRect(3160, GF + 6, 7600, 70);
    c.fillStyle = '#0a1530'; c.fillRect(3160, GF + 76, 7600, 700);
    { const Rn = rng(5); c.fillStyle = 'rgba(120,150,210,0.1)'; for (let i = 0; i < 90; i++) { c.beginPath(); c.ellipse(3200 + Rn() * 5600, GF + 60 + Rn() * 260, 10 + Rn() * 26, 6 + Rn() * 10, Rn(), 0, TAU); c.fill(); } }
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = '#3d5a8a'; c.lineWidth = 30; c.beginPath(); PIPE.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    c.strokeStyle = '#6f93c8'; c.lineWidth = 9; c.beginPath(); PIPE.forEach((p, i) => (i ? c.lineTo(p[0] - 6, p[1] - 6) : c.moveTo(p[0] - 6, p[1] - 6))); c.stroke();
    c.restore();
    // towers rise behind the street
    for (const b of towers) {
      const u = towerUp(b, t, T); if (u <= 0) continue;
      const h = b.h * u;
      E.path(c, [[b.x - b.w / 2, GF], [b.x - b.w / 2, GF - h], [b.x + b.w / 2, GF - h], [b.x + b.w / 2, GF]]); E.cut(c, b.col, 10, 0.4);
      c.fillStyle = 'rgba(130,160,230,0.08)'; c.fillRect(b.x - b.w / 2, GF - h, 10, h);
      c.fillStyle = 'rgba(6,12,32,0.55)';
      for (const w of b.wins) { const y = w.y + b.h * (1 - u); if (y < GF - 40) c.fillRect(w.x, y, 34, 50); }
    }
    // garden fence and path
    c.strokeStyle = '#2a3d6c'; c.lineWidth = 8; c.lineCap = 'round';
    for (let x = 3230; x < 3660; x += 46) { c.beginPath(); c.moveTo(x, GF); c.lineTo(x, GF - 70); c.stroke(); }
    c.lineWidth = 7; c.beginPath(); c.moveTo(3220, GF - 48); c.lineTo(3670, GF - 48); c.stroke();
    // pump house
    E.path(c, [[3700, GF], [3700, GF - 190], [3960, GF - 190], [3960, GF]]); E.cut(c, '#4a5f96', 7);
    E.path(c, [[3676, GF - 184], [3830, GF - 286], [3984, GF - 184]]); E.cut(c, '#263860', 7);
    c.fillStyle = '#1a2850'; E.rr(c, 3760, GF - 130, 84, 130, 4); c.fill();
    // water tower
    c.strokeStyle = '#2c406e'; c.lineWidth = 16;
    for (const [a, b] of [[4420, 4470], [4680, 4630], [4490, 4490], [4610, 4610]]) { c.beginPath(); c.moveTo(a, GF); c.lineTo(b, 400); c.stroke(); }
    c.lineWidth = 8; c.beginPath(); c.moveTo(4440, 720); c.lineTo(4660, 560); c.moveTo(4660, 720); c.lineTo(4440, 560); c.stroke();
    E.rr(c, 4390, 170, 320, 240, 16); E.cut(c, '#3a5088', 9);
    E.path(c, [[4374, 176], [4550, 70], [4726, 176]]); E.cut(c, '#263860', 8);
    c.fillStyle = 'rgba(150,180,240,0.14)'; c.fillRect(4390, 170, 34, 240); c.fillStyle = 'rgba(8,14,36,0.3)'; for (const y of [240, 320]) c.fillRect(4390, y, 320, 7);
    // street lamps
    for (const x of [4180, 4760, 5500, 6260, 7180, 7700]) { c.strokeStyle = '#22335e'; c.lineWidth = 8; c.beginPath(); c.moveTo(x, GF); c.lineTo(x, GF - 250); c.quadraticCurveTo(x, GF - 290, x + 38, GF - 290); c.stroke(); E.rr(c, x + 26, GF - 296, 40, 16, 6); c.fillStyle = '#31466f'; c.fill(); }
    // cottages
    for (const k of cottages) C.cottage(c, k.x, GF, k.w, k.h, k.roof, { col: k.col, chimney: true });
    // clinic: one room, seen in section
    scaled(c, CLINIC.x, 0.72, () => { const k = CLINIC, x0 = k.x - k.w / 2;
      E.path(c, [[x0 - 20, GF], [x0 - 20, GF - k.h - 20], [x0 + k.w + 20, GF - k.h - 20], [x0 + k.w + 20, GF]]); E.cut(c, '#22386a', 8);
      c.fillStyle = '#7f93bd'; c.fillRect(x0, GF - k.h, k.w, k.h);
      E.rr(c, k.x - 34, GF - k.h - 96, 68, 68, 10); E.cut(c, '#f1ece0', 5); c.fillStyle = P.alert; c.fillRect(k.x - 7, GF - k.h - 84, 14, 44); c.fillRect(k.x - 22, GF - k.h - 69, 44, 14);
      clinicRoom(c, t, T); });
    // launch pad and rocket
    rocket(c, t, T);
    // grass along the front
    { const Rn = rng(3); c.fillStyle = '#14294f'; for (let x = 3200; x < 8600; x += 34) { const h = 10 + Rn() * 18; E.path(c, [[x, GF + 2], [x + 8, GF - h], [x + 16, GF + 2]]); c.fill(); } }
    // the worker at the pump
    workers(c, t, T);
  }
  const carrierX = (t, T) => 6840 + 44 * Math.min(30, Math.max(0, t - T.pipe - 6));
  function workers(c, t, T) {
    scaled(c, 4000, SC, () => {
      c.strokeStyle = '#8fa3cc'; c.lineWidth = 9; c.beginPath(); c.moveTo(4040, GF - 120); c.lineTo(4040, GF); c.stroke();
      c.save(); c.translate(4040, GF - 150); c.rotate(t * 1.1); c.strokeStyle = P.alert; c.lineWidth = 9; E.circle(c, 0, 0, 30); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.moveTo(0, -30); c.lineTo(0, 30); c.stroke(); c.restore();
      K.figure(c, { hip: [3962, GF - 205], lean: 0.2, nod: 0.08, hunch: 0.3, handN: [4026 + Math.cos(t * 1.1) * 26, GF - 150 + Math.sin(t * 1.1) * 26], handF: [4030 - Math.cos(t * 1.1) * 26, GF - 150 - Math.sin(t * 1.1) * 26], footN: [3980, GF], footF: [3936, GF] }, K.looks.worker, t);
    });
    // the lamplighter, reaching up with a taper
    scaled(c, 5486, SC, () => {
      const up = 0.5 + 0.5 * Math.sin(t * 1.4), h = [5560, GF - 372 - 14 * up];
      c.strokeStyle = '#c7c2b4'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(h[0] - 12, h[1] + 40); c.lineTo(h[0] + 22, h[1] - 44); c.stroke();
      K.figure(c, { hip: [5486, GF - 206], lean: 0.05, nod: -0.24, hunch: 0.1, handN: h, handF: [5500, GF - 220], footN: [5504, GF], footF: [5470, GF] }, K.looks.elder, t);
    });
    // someone carrying a parcel home
    { const x = carrierX(t, T);
      scaled(c, x, SC, () => {
        const a = stride(x / SC, 0), b = stride(x / SC, 0.5), o = x - x / SC;       // feet plant in street space
        K.figure(c, { hip: [x, GF - 204 - Math.abs(Math.sin(x / SC / 84 * Math.PI)) * 5], lean: 0.08, nod: 0.02, hunch: 0.2, handN: [x + 44, GF - 232], handF: [x + 40, GF - 226], footN: [a[0] + o, GF - a[1]], footF: [b[0] + o, GF - b[1]] }, K.looks.maker, t);
        E.rr(c, x + 22, GF - 286, 66, 54, 6); E.cut(c, '#b89b6c', 4); c.fillStyle = 'rgba(40,30,20,0.3)'; c.fillRect(x + 51, GF - 286, 8, 54);
      }); }
  }
  function clinicRoom(c, t, T) {
    const k = CLINIC, x0 = k.x - k.w / 2, well = tw(t, T.medicine + 1.0, T.medicine + 2.0);
    // bed
    E.rr(c, x0 + 40, GF - 110, 250, 26, 8); E.cut(c, '#dfe6f4', 4); c.fillStyle = '#2b3960'; c.fillRect(x0 + 44, GF - 84, 12, 84); c.fillRect(x0 + 272, GF - 84, 12, 84);
    E.rr(c, x0 + 30, GF - 190, 16, 190, 6); E.cut(c, '#33426a', 4);
    const kid = C.tint(K.looks.kid, { skin: E.mixHex('#f0a58a', P.skin2, well), build: 0.62 });
    const lie = { hip: [x0 + 150, GF - 128], lean: -1.5, nod: -0.56, handN: [x0 + 190, GF - 130], handF: [x0 + 184, GF - 126], footN: [x0 + 260, GF - 122], footF: [x0 + 256, GF - 120], footNA: -1.3, footFA: -1.3 };
    const sit = { hip: [x0 + 150, GF - 128], lean: -0.1, nod: 0, handN: [x0 + 200, GF - 150], handF: [x0 + 190, GF - 124], footN: [x0 + 260, GF - 122], footF: [x0 + 256, GF - 120], footNA: -1.3, footFA: -1.3 };
    const u = tw(t, T.medicine + 1.5, T.medicine + 2.7), pose = {}; for (const q in lie) pose[q] = Array.isArray(lie[q]) ? mixP(lie[q], sit[q], u) : lerp(lie[q], sit[q], u);
    K.figure(c, pose, kid, t);
    E.curve(c, [[x0 + 150, GF - 108], [x0 + 160, GF - 146], [x0 + 250, GF - 142], [x0 + 292, GF - 120], [x0 + 292, GF - 88], [x0 + 150, GF - 88]], true, 0.45); E.cut(c, '#9fb8e6', 3);
    // the carer: tries, and tries again
    const reach = 0.5 + 0.5 * Math.sin(t * 2.4);
    K.figure(c, { hip: [x0 + 330, GF - 196], lean: 0.2, nod: 0.1, hunch: 0.3, flip: true, handN: [x0 + 240 - 30 * reach * (1 - well), GF - 176 - 16 * reach], handF: [x0 + 300, GF - 150], footN: [x0 + 316, GF], footF: [x0 + 350, GF], scale: 0.94 }, K.looks.carer, t);
  }
  function rocket(c, t, T) {
    const fly = remap(t, T.moon + 0.5, T.moon + 5.2), u = Math.pow(fly, 1.7);
    // gantry
    c.strokeStyle = '#2c406e'; c.lineWidth = 12; c.beginPath(); c.moveTo(PAD[0] + 90, GF); c.lineTo(PAD[0] + 90, GF - 420); c.stroke(); c.lineWidth = 7; for (let y = GF - 60; y > GF - 420; y -= 70) { c.beginPath(); c.moveTo(PAD[0] + 90, y); c.lineTo(PAD[0] + 40, y - 20); c.stroke(); }
    E.rr(c, PAD[0] - 110, GF - 14, 240, 18, 4); E.cut(c, '#31466f', 5);
    if (fly >= 1) return;
    const p = qb([PAD[0], GF - 20], [PAD[0] - 260, -700], [MOON[0] - 20, MOON[1] + 30], u), q = qb([PAD[0], GF - 20], [PAD[0] - 260, -700], [MOON[0] - 20, MOON[1] + 30], u + 0.01);
    const s = lerp(1.5, 0.34, u), a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
    c.save(); c.translate(p[0], p[1]); c.rotate(a); c.scale(s, s); c.globalAlpha = 1 - tw(fly, 0.92, 1);
    if (fly > 0) { const f = 70 + 40 * Math.sin(t * 40); E.path(c, [[-22, 4], [0, f + 60], [22, 4]]); c.fillStyle = P.amber; c.fill(); E.path(c, [[-12, 4], [0, f], [12, 4]]); c.fillStyle = P.lampHot; c.fill(); }
    E.path(c, [[-40, -20], [-74, 18], [-40, 6]]); E.cut(c, P.alert, 3); E.path(c, [[40, -20], [74, 18], [40, 6]]); E.cut(c, P.alert, 3);
    E.curve(c, [[0, -330], [38, -230], [42, -40], [34, 6], [-34, 6], [-42, -40], [-38, -230]], true, 0.5); E.cut(c, '#f1ece0', 6);
    c.fillStyle = P.alert; E.curve(c, [[0, -330], [30, -262], [-30, -262]], true, 0.5); c.fill();
    E.circle(c, 0, -170, 22); c.fillStyle = '#4f8ff7'; c.fill(); c.strokeStyle = '#c7c2b4'; c.lineWidth = 6; c.stroke();
    c.restore();
  }

  /* ---------- wishes: what each mind wants, rising from the roofs ---------- */
  const wishers = cottages.map((k, i) => ({ x: k.x, y: GF - k.h - k.roof - 20, ph: i * 0.37, per: 3.6 + (i % 3) * 0.7 }))
    .concat([{ x: 3975, y: GF - 300, ph: 0.2, per: 3.2 }, { x: CLINIC.x + 40, y: GF - 330, ph: 0.6, per: 4 }, { x: 5490, y: GF - 310, ph: 0.8, per: 3.6 }, { x: 4550, y: 40, ph: 0.45, per: 4.4 }]);
  function wishes(c, t, T, glowPass) {
    const on = tw(t, T.pipe + 5, T.pipe + 8);
    if (on <= 0) return;
    for (const w of wishers) {
      const u = ((t / w.per + w.ph) % 1), y = w.y - u * 300, a = on * Math.sin(Math.PI * clamp(u * 1.25)), r = 22 + 10 * Math.sin(u * 5);
      if (a <= 0.02) continue;
      const x = w.x + Math.sin(u * 7 + w.ph * 9) * 26;
      if (glowPass) C.wishGlow(c, x, y, r, a); else { c.save(); c.globalAlpha = a; C.wish(c, x, y, r, u * 2 + w.ph); c.restore(); }
    }
  }

  // "Minds, turning what is wanted into what is": a want leaves a roof, reaches a dark window, and the window is lit.
  const lateT = (w, T) => T.name + 0.5 + w.late * 0.27;
  function granted(c, t, T, glowPass) {
    for (const w of lateWins) {
      const a = lateT(w, T), u = remap(t, a, a + 1.25); if (u <= 0) continue;
      const from = wishers[w.late % 8], to = [w.x + 17, w.y + 25];
      if (u < 1) { const p = qb([from.x, from.y - 120], [(from.x + to[0]) / 2, Math.min(from.y, to[1]) - 420], to, ease.io(u)); if (glowPass) { C.wishGlow(c, p[0], p[1], 52, 1); for (let k = 1; k < 6; k++) { const q = qb([from.x, from.y - 120], [(from.x + to[0]) / 2, Math.min(from.y, to[1]) - 420], to, ease.io(Math.max(0, u - k * 0.035))); c.fillStyle = E.rgba(P.lamp, 0.5 - k * 0.08); E.circle(c, q[0], q[1], 16 - k * 2); c.fill(); } } else C.wish(c, p[0], p[1], 46, u * 5); }
      else if (glowPass) { const r = remap(t, a + 1.25, a + 2.1); if (r < 1) { c.fillStyle = E.rg(c, to[0], to[1], 0, 240, [[0, E.rgba(P.lampHot, 0.9 * (1 - r))], [0.4, E.rgba(P.lamp, 0.45 * (1 - r))], [1, E.rgba(P.lamp, 0)]]); E.circle(c, to[0], to[1], 240); c.fill(); } }
    }
  }

  /* ---------- lights and glow ---------- */
  const humanOn = (w, t, T) => w.late !== undefined ? tw(t, lateT(w, T) + 1.2, lateT(w, T) + 1.45) : tw(t, T.cities + 1.7 + w.born * 4.5, T.cities + 2.5 + w.born * 4.5);
  const mintOn = (w, t, T) => (w.human ? 0 : tw(t, T.abund + 1.2 + w.rank * 7.5, T.abund + 2 + w.rank * 7.5));
  function townLights(lights, t, T, cam) {
    lights.push({ x: 6200, y: -1900, r: 5200, i: 0.82, bloom: 0, sx: 1.5 });                       // sky
    lights.push({ x: MOON[0], y: MOON[1], r: 900, i: 0.9, bloom: 0.1, color: P.bluePale });
    lights.push({ x: 6000, y: 500, r: 3600, i: 0.36, bloom: 0, sx: 1.4 });                         // the town, readable
    lights.push({ x: 3830, y: GF - 120, r: 420, i: 0.8, bloom: 0.5 });
    for (const x of [4180, 4760, 5500, 6260, 7180, 7700]) lights.push({ x: x + 46, y: GF - 250, r: 330, i: 0.7, bloom: 0.22 });
    for (const k of cottages) lights.push({ x: k.x, y: GF - k.h * 0.5, r: 260, i: 0.55 * k.on, bloom: 0.2 });
    lights.push({ x: CLINIC.x, y: GF - 150, r: 380, i: 0.95, bloom: 0.4 });
    lights.push({ x: 4550, y: 200, r: 500, i: 0.4, bloom: 0, color: P.bluePale });
    const fly = remap(t, T.moon + 0.5, T.moon + 5.2); if (fly > 0 && fly < 1) { const p = qb([PAD[0], GF - 20], [PAD[0] - 260, -700], [MOON[0] - 20, MOON[1] + 30], Math.pow(fly, 1.7)); lights.push({ x: p[0], y: p[1] + 60, r: 700 * (1 - fly * 0.6), i: 0.9, bloom: 0.8, color: P.amber }); }
    const ab = tw(t, T.abund, T.abund + 9); if (ab > 0) lights.push({ x: 6300, y: 0, r: 4200, i: 0.16 * ab, bloom: 0.04, color: P.mint, sx: 1.3 });
  }
  function townGlow(c, t, T, cam) {
    // cottage windows
    const panes = [], warm = [], GOLD = '#ffc468';
    for (const k of cottages) { panes.push([k.x - k.w * 0.08, GF - k.h * 0.72, k.w * 0.3, k.h * 0.34, k.on]); }
    panes.push([3770, GF - 120, 64, 110, 0.8]);
    for (const b of towers) { const u = towerUp(b, t, T); if (u < 0.98) continue; for (const w of b.wins) { if (w.x > 6350 && w.x < 6690 && w.y > GF - 300) continue; const h = w.human ? humanOn(w, t, T) * (0.75 + 0.25 * Math.sin(t * 0.9 + w.ph * 9)) : 0, m = mintOn(w, t, T); if (h > 0) warm.push([w.x - 2, w.y - 2, 38, 54, h * 1.1, GOLD]); else if (m > 0) panes.push([w.x, w.y, 34, 50, m * 0.5, P.teal]); } }
    C.panes(c, panes); C.panes(c, warm);
    wishes(c, t, T, true); granted(c, t, T, true);
    // lamp heads
    for (const x of [4180, 4760, 5500, 6260, 7180, 7700]) { c.fillStyle = E.rg(c, x + 46, GF - 284, 0, 90, [[0, E.rgba(P.lampHot, 0.85)], [0.25, E.rgba(P.lamp, 0.3)], [1, E.rgba(P.lamp, 0)]]); E.circle(c, x + 46, GF - 284, 62); c.fill(); }
    // the water's way, lighting up as the camera follows it back
    const u = Math.pow(remap(t, T.pipe + 1.6, T.pipe + 9.4), 1.25);
    if (u > 0 && t < T.short) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = E.rgba(P.bluePale, 0.5); c.lineWidth = 12; c.beginPath();
      const n = Math.ceil(u * 300); for (let i = 0; i <= n; i++) { const p = pipeAt(i / 300 * (u / (n / 300 || 1)) * (n / 300)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke();
      const h = pipeAt(u); c.fillStyle = E.rg(c, h[0], h[1], 0, 150, [[0, E.rgba('#ffffff', 0.9)], [0.3, E.rgba(P.bluePale, 0.5)], [1, E.rgba(P.blue, 0)]]); E.circle(c, h[0], h[1], 150); c.fill();
      for (let k = 0; k < 12; k++) { const f = (1 - ((t * 0.07 + k / 12) % 1)) * u, p = pipeAt(f); c.fillStyle = E.rgba('#e8f2ff', 0.8); E.circle(c, p[0], p[1], 7); c.fill(); }
      c.restore();
    }
    // the Moon reached
    const land = remap(t, T.moon + 5.2, T.moon + 6.6);
    if (t > T.moon + 5.2) { c.fillStyle = E.rg(c, MOON[0] - 20, MOON[1] + 30, 0, 80, [[0, E.rgba(P.lampHot, 0.95)], [1, E.rgba(P.lamp, 0)]]); E.circle(c, MOON[0] - 20, MOON[1] + 30, 80); c.fill(); if (land < 1) { c.strokeStyle = E.rgba(P.lampHot, 1 - land); c.lineWidth = 8; E.circle(c, MOON[0] - 20, MOON[1] + 30, 30 + 360 * land); c.stroke(); } }
    lanterns(c, t, T, true);
  }

  /* ---------- the new minds, leaving the workshop for every dark window ---------- */
  const LN = darkWins.length, FREE = 70, R1 = rng(909);
  const freeL = [...Array(FREE)].map((_, i) => ({ to: [2600 + R1() * 6800, -1500 + R1() * 2000], ph: R1(), s: 0.55 + R1() * 0.5, t0: R1() }));
  function lanterns(c, t, T, glowPass) {
    if (t < T.abund) return;
    const draw = (x, y, s, a) => { if (glowPass) C.lanternGlow(c, x, y, s, a); else { c.save(); c.globalAlpha = a; C.lantern(c, x, y, s, 1, t); c.restore(); } };
    for (const w of darkWins) {
      const t0 = T.abund + 0.2 + w.rank * 7.5, u = remap(t, t0, t0 + 1.9); if (u <= 0 || u >= 1) continue;
      const tgt = [w.x + 17, w.y + 25], p = qb(LABWIN, [(LABWIN[0] + tgt[0]) / 2 + (w.ph - 0.5) * 500, Math.min(LABWIN[1], tgt[1]) - 260 - w.born * 300], tgt, ease.io(u));
      draw(p[0], p[1], 0.62, Math.min(1, u * 5) * (1 - tw(u, 0.86, 1)));
    }
    for (const f of freeL) {
      const t0 = T.abund + 1 + f.t0 * 7, u = remap(t, t0, t0 + 4.5); if (u <= 0) continue;
      const p = qb(LABWIN, [(LABWIN[0] + f.to[0]) / 2, LABWIN[1] - 500], f.to, ease.out(u));
      draw(p[0] + Math.sin(t * 0.5 + f.ph * 9) * 40, p[1] - (t - t0) * 9 + Math.cos(t * 0.4 + f.ph * 7) * 24, f.s, Math.min(1, u * 4));
    }
  }

  /* ---------- the town scenes ---------- */
  const TOWN = { x: 6350, y: -350, z: 0.42 };
  function camTown(t, T, env) {
    if (env.cam) return env.cam;
    let cam;
    if (t < T.short) cam = E.camKeys(t, [[T.pipe, Home.WIDE], [T.pipe + 2.4, { x: 3050, y: 700, z: 1.3 }], [T.pipe + 4.2, { x: 3300, y: 800, z: 0.95 }], [T.pipe + 6.4, { x: 3980, y: 660, z: 0.82 }], [T.pipe + 8.4, { x: 4600, y: 440, z: 0.6 }], [T.cities + 1.4, { x: 5700, y: -200, z: 0.38 }], [T.medicine - 0.5, { x: 6300, y: -360, z: 0.4 }], [T.medicine + 0.8, { x: 6520, y: 760, z: 1.42 }], [T.moon - 0.02, { x: 6530, y: 760, z: 1.5 }], [T.moon, { x: 8040, y: 560, z: 0.92 }], [T.moon + 0.9, { x: 8030, y: 520, z: 0.9 }], [T.moon + 3.4, { x: 7500, y: -480, z: 0.4 }], [T.moon + 5.6, { x: 7100, y: -520, z: 0.38 }], [T.name + 0.6, TOWN], [T.short, { x: 6400, y: -360, z: 0.44 }]]);
    else cam = E.camKeys(t, [[T.abund, { x: 6020, y: LABWIN[1] + 40, z: 0.9 }], [T.abund + 3.4, { x: 6100, y: -420, z: 0.5 }], [T.card3 + 1, TOWN], [T.clinic, { x: 6300, y: -400, z: 0.38 }]]);
    return E.drift(cam, t, 0.7, 5);
  }
  function drawTown(c, t, env) {
    const { W, H, T } = env, cam = camTown(t, T, env);
    C.sky(c, W, H, t, [1400 + cam.x * 0.03, 760 + cam.y * 0.07], 1, 1);
    c.save(); E.camApply(c, cam, W, H);
    Home.world(c, t, T, cam);
    wishes(c, t, T, false); granted(c, t, T, false);
    lanterns(c, t, T, false);
    c.restore();
    const lights = [{ x: 1680, y: -2600, r: 3600, i: 0.82, bloom: 0, sy: 0.8 }];
    Home.addLights(lights, t, T); townLights(lights, t, T, cam);
    E.lightPass(c, W, H, cam, { ambient: 0.9, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen';
    Home.routeOverlay(c, t, T); townGlow(c, t, T, cam);
    c.restore();
    E.finish(c, W, H, t, { vignette: 0.42, grain: 0.3 });
    C.card(c, W, H, win(t, T.name, T.name + 0.9, T.name + 5.6, T.name + 6.4), 'Idea 3', 'The desire factory');
    C.card(c, W, H, win(t, T.card3, T.card3 + 0.8, T.card3 + 6.4, T.card3 + 7.2), 'Idea 3 · The desire factory', 'Abundant intelligence');
    C.dip(c, W, H, Math.max(pulse(t, T.short - 0.4, T.short + 0.4, 0.35), pulse(t, T.abund - 0.4, T.abund + 0.4, 0.35), pulse(t, T.clinic - 0.4, T.clinic + 0.4, 0.35), pulse(t, T.moon - 0.25, T.moon + 0.25, 0.22) * 0.7));
  }

  /* ---------- the workshop ---------- */
  const BENCH = 725, ST = [430, 850, 1270, 1690, 2110], LANT = [1340, BENCH - 62];
  const LINE = x => 250 + 60 * Math.sin((x - 100) / 2500 * Math.PI);                              // a sagging line of pegged wishes
  // while the trait is shown at work inside the machine, the line of wishes steps back
  const focusDim = (t, T, phase) => phase === 'lab' ? 1 - 0.85 * win(t, T.trait + 1.8, T.trait + 2.4, T.learn - 0.3, T.learn + 0.3) : 1;
  function labSet(c, t, T, phase) {
    // back wall, tall windows on the night
    c.fillStyle = '#44588a'; c.fillRect(-400, -200, 3600, 1100);
    c.fillStyle = 'rgba(12,22,52,0.3)'; c.fillRect(-400, 760, 3600, 140);
    for (const x of [140, 1000, 1860]) K.window(c, x, 150, 300, 330, { top: '#0a1a44', bottom: '#1d4186', stars: 1, sun: 0 }, t);
    K.bookshelf(c, 2440, 380, 300, 520, 11, 4);
    K.frame(c, 640, 190, 150, 110, 31); K.frame(c, 1480, 200, 120, 150, 32);
    c.fillStyle = '#263a66'; c.fillRect(-400, 900, 3600, 300);
    // wishes keep arriving along the line, and drop onto a heap nobody has time for
    c.strokeStyle = 'rgba(220,230,255,0.6)'; c.lineWidth = 3; c.beginPath(); for (let x = -100; x <= 2900; x += 50) (x === -100 ? c.moveTo(x, LINE(x)) : c.lineTo(x, LINE(x))); c.stroke();
    const dim = focusDim(t, T, phase);
    for (const w of waiting(t, T, phase)) {
      c.save(); c.translate(w[0], w[1]); c.globalAlpha = w[2] * (w[3] ? dim : 1);
      if (w[3]) { c.rotate(Math.sin(t * 1.3 + w[0] * 0.01) * 0.1); c.fillStyle = '#c7c2b4'; c.fillRect(-3, -6, 6, 16); C.wish(c, 0, 36, 25, 0.39); } else C.wish(c, 0, 0, 22, w[4]);
      c.restore();
    }
    // the bench, five places
    K.desk(c, 200, BENCH, 2200, '#394a74');
    ST.forEach((x, i) => {
      const manned = i === 0, on = manned ? 1 : 0;
      K.chair(c, x - 60, 792, 1, '#55689a');
      if (!(phase === 'lab' && i === 2)) K.lamp(c, x + 150, BENCH, on, -1, 1);
      if (!manned && phase === 'short') { // the tray fills, and no one comes
        const n = Math.floor(clamp(tw(t, T.short + 0.5, T.short + 5) * 1.4 - i * 0.12) * 7); for (let k = 0; k < n; k++) { c.save(); c.translate(x + 30 + (k % 2) * 14, BENCH - 10 - k * 9); c.rotate(k * 0.7); C.wish(c, 0, 0, 16, 0); c.restore(); }
      }
    });
  }
  // [x, y, alpha, onLine, rot] for every wish in the room: riding the line, falling, or lying in the heap
  function waiting(t, T, phase) {
    const s = t - T.short, out = [], SP = 58, NL = 52, span = SP * NL, reach = phase === 'short' ? s * 900 : 1e9;
    const Rh = rng(47), nh = phase === 'short' ? Math.floor(clamp((s - 2.4) / 9) * 70) : 70;
    for (let k = 0; k < nh; k++) { const x = 70 + (Rh() + Rh() - 1) * 105, top = Math.min(300, 20 + k * 5); out.push([x, 900 - 14 - Rh() * top * (1 - Math.abs(x - 70) / 112), 1, 0, Rh() * 6]); }
    for (let i = 0; i < NL; i++) {
      const x = 2900 - ((i * SP + t * 50) % span); if (2900 - x > reach) continue;
      if (x > 96) out.push([x, LINE(x), 1, 1, 0]);
      else { const f = (96 - x) / 50; if (f < 4) out.push([96 - f * 6, LINE(96) + 36 + f * f * 34, clamp(4 - f * 1.2), 0, f * 2]); }
    }
    return out;
  }
  function lineGlow(c, t, T, phase) {
    const dim = focusDim(t, T, phase);
    for (const w of waiting(t, T, phase)) C.wishGlow(c, w[0], w[1] + (w[3] ? 36 : 0), w[3] ? 17 : 11, w[2] * (w[3] ? 0.6 * dim : 0.3));
    for (let k = 0; k < 6; k++) C.wishGlow(c, ST[0] + 110 + (k % 2) * 12, BENCH - 10 - k * 9, 12, 0.5);
    making(c, t, T, true);
  }
  // One want at a time: it leaves the stack, is worked on, and goes out as a small lit house.
  function making(c, t, T, glowPass) {
    const p = ((t - T.short + 30) % 2.8) / 2.8, x0 = ST[0] + 112, wx = ST[0] + 40, y = BENCH - 40;
    const sx = lerp(x0, wx, ease.io(remap(p, 0, 0.2))), morph = ease.io(remap(p, 0.34, 0.6)), out = ease.io(remap(p, 0.64, 1)), a = 1 - tw(p, 0.88, 1);
    const h = qb([wx, BENCH], [wx + 40, BENCH - 300], [wx + 420, BENCH - 430], out);
    if (glowPass) { if (morph < 1) C.wishGlow(c, sx, y, 24, 0.9 * (1 - morph)); if (morph > 0) { c.fillStyle = E.rg(c, h[0], h[1] - 34, 0, 130, [[0, E.rgba(P.lampHot, 0.75 * morph * a)], [1, E.rgba(P.lamp, 0)]]); E.circle(c, h[0], h[1] - 34, 130); c.fill(); c.fillStyle = E.rgba(P.lampHot, 0.95 * morph * a); c.fillRect(h[0] - 11, h[1] - 44, 22, 26); } return; }
    if (morph < 1) { c.save(); c.globalAlpha = 1 - morph; C.wish(c, sx, y, 30 * (1 - 0.3 * morph), p * 9); c.restore(); }
    if (morph > 0) { c.save(); c.globalAlpha = morph * a; c.translate(h[0], h[1]); c.rotate(Math.sin(out * 6) * 0.06 * out); c.scale(0.5 + 0.5 * morph, 0.5 + 0.5 * morph); C.cottage(c, 0, 0, 96, 62, 46, { col: '#6a82bc', roof: '#30467a' }); c.restore(); }
  }
  const workerPose = (t, x) => ({ hip: [x - 52, 780], lean: 0.3 + 0.03 * Math.sin(t * 2), nod: 0.14, hunch: 0.6, handN: [x + 64 + Math.sin(t * 7) * 10, BENCH - 16 - Math.abs(Math.sin(t * 5)) * 8], handF: [x + 30 + Math.sin(t * 6 + 1) * 8, BENCH - 12], footN: [x + 20, 900], footF: [x - 8, 900] });
  function labLights(lights, t, T, phase) {
    lights.push({ x: 1300, y: 300, r: 2600, i: phase === 'short' ? 0.38 : 0.42, bloom: 0, sx: 1.3 });
    if (phase === 'short') ST.slice(1).forEach((x, i) => { const e = win(t, T.minds - 0.2 + i * 0.16, T.minds + 0.3 + i * 0.16, T.machine - 0.9, T.machine); if (e > 0) lights.push({ x: x - 30, y: 800, r: 300, i: 0.85 * e, bloom: 0.18, color: P.lampHot, sy: 1.25 }); });   // 'Minds.': each empty place, lit
    for (const x of [290, 1150, 2010]) lights.push({ x, y: 320, r: 520, i: 0.5, color: P.bluePale, bloom: 0.2 });
    lights.push({ x: ST[0] + 60, y: BENCH - 90, r: 520, i: 1, bloom: 0.6 });
    lights.push({ x: 70, y: 800, r: 420, i: 0.75, bloom: 0.25 });                                // the heap glows by its own light
    lights.push({ x: ST[0] + 70, y: BENCH - 180, r: 120, i: 1, bloom: 1 });
  }
  function drawShort(c, t, env) {
    const { W, H, T } = env, s = t - T.short;
    const cam = env.cam || E.drift(E.camKeys(t, [[T.short, { x: 520, y: 590, z: 1.28 }], [T.short + 2.4, { x: 560, y: 590, z: 1.24 }], [T.minds + 1.4, { x: 1300, y: 520, z: 0.72 }], [T.machine, { x: 1330, y: 520, z: 0.7 }]]), t, 0.6, 9);
    C.sky(c, W, H, t, [1400, 700], 1, 1);
    c.save(); E.camApply(c, cam, W, H);
    labSet(c, t, T, 'short');
    // more keep arriving
    for (let k = 0; k < 3; k++) { const u = ((s * 0.42 + k / 3) % 1), x = lerp(2900, ST[0] + 120, ease.io(u)), y = LINE(x) + 120 + Math.sin(u * 9) * 30; c.save(); c.globalAlpha = Math.sin(Math.PI * u); C.wish(c, x, y, 20, u * 6); c.restore(); }
    K.figure(c, workerPose(t, ST[0]), K.looks.worker, t); making(c, t, T, false);
    // their own stack of wishes
    for (let k = 0; k < 6; k++) { c.save(); c.translate(ST[0] + 110 + (k % 2) * 12, BENCH - 10 - k * 9); c.rotate(k * 0.9); C.wish(c, 0, 0, 16, 0); c.restore(); }
    c.restore();
    const lights = []; labLights(lights, t, T, 'short');
    E.lightPass(c, W, H, cam, { ambient: 0.88, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen'; lineGlow(c, t, T, 'short'); c.restore();
    E.finish(c, W, H, t, { vignette: 0.45, grain: 0.3 });
    C.dip(c, W, H, Math.max(pulse(t, T.short - 0.4, T.short + 0.4, 0.35)));
  }

  // The machine, taught: a paper lantern on the bench, and the cards it guesses with.
  const WORDS = ['sand', 'milk', 'water'];
  const QUICK = [['once upon a', 'time', 'day 1'], ['the square root of 144 is', 'twelve', 'week 2'], ['this X-ray shows a', 'fracture', 'week 6']];
  const QT = [0, 1.25, 2.5];
  function board(c, t, T) {
    const g = T.guess, x = 1340, y = 250;
    const show = tw(t, g - 1.2, g - 0.4) * (1 - tw(t, T.copy + 0.5, T.copy + 1.3)) * (1 - win(t, T.trait - 0.5, T.trait + 0.1, T.learn - 0.7, T.learn - 0.1)); if (show <= 0) return null;
    let phrase = 'a glass of', word = '', state = 0, flip = 0, qi = -1;
    for (let i = 0; i < 3; i++) { const a = g + i * 2.1; if (t >= a) { word = WORDS[i]; flip = remap(t, a, a + 0.28); state = i < 2 ? (t > a + 0.9 ? -1 : 0) : (t > a + 0.9 ? 1 : 0); if (i < 2 && t > a + 1.75) word = ''; } }
    for (let i = 0; i < QT.length; i++) if (t >= T.learn + QT[i]) qi = i;
    if (qi >= 0) { const q = QUICK[qi], a = T.learn + QT[qi]; phrase = q[0]; word = t > a + 0.4 ? q[1] : ''; state = word ? 1 : 0; flip = remap(t, a + 0.4, a + 0.56); }
    c.save(); c.translate(x, y); c.scale(show, show);
    // strings to the ceiling
    c.strokeStyle = 'rgba(220,230,255,0.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-430, -80); c.lineTo(-430, -420); c.moveTo(430, -80); c.lineTo(430, -420); c.stroke();
    E.rr(c, -470, -84, 940, 168, 14); E.cut(c, '#20335f', 10);
    E.rr(c, -446, -62, 560, 124, 8); E.cut(c, P.card, 4);
    C.text(c, phrase, -166, 22, `italic ${phrase.length > 20 ? 47 : 66}px Serif`, P.ink);
    const shake = state < 0 ? Math.sin(t * 60) * 6 * Math.exp(-(t - (g + (word === 'milk' ? 2.1 : 0) + 0.9)) * 5) : 0;
    c.save(); c.translate(294 + shake, 0); c.scale(1, word ? Math.max(0.06, ease.out(flip)) : 1);
    E.rr(c, -152, -62, 304, 124, 8); E.cut(c, state > 0 ? '#d9fff2' : state < 0 ? '#ffd9cf' : P.card, 4);
    if (word) C.text(c, word, 0, 22, `italic 66px Serif`, state < 0 ? '#b5432e' : state > 0 ? '#12664f' : P.ink);
    else { c.strokeStyle = 'rgba(11,18,38,0.35)'; c.lineWidth = 4; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(-90, 26); c.lineTo(90, 26); c.stroke(); c.setLineDash([]); }
    c.restore();
    // right or wrong
    if (state !== 0) { c.save(); c.translate(294, -92); c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = state > 0 ? '#3fd0a4' : '#ff7a5c'; c.beginPath(); if (state > 0) { c.moveTo(-22, 0); c.lineTo(-6, 16); c.lineTo(24, -18); } else { c.moveTo(-18, -18); c.lineTo(18, 18); c.moveTo(18, -18); c.lineTo(-18, 18); } c.stroke(); c.restore(); }
    c.restore();
    return { state, qi, label: qi >= 0 ? QUICK[qi][2] : '' };
  }
  const stand = (x, t, o = {}) => ({ hip: [x, 900 - 206], lean: o.lean || 0.04, nod: o.nod || 0, hunch: 0.15, handN: o.handN || [x + 30, 900 - 206 - 10], handF: o.handF || [x - 6, 900 - 206 - 6], footN: [x + 16, 900], footF: [x - 14, 900], flip: o.flip, scale: o.scale });
  function drawLab(c, t, env) {
    const { W, H, T } = env;
    const cam = env.cam || E.drift(E.camKeys(t, [[T.machine, { x: 1330, y: 520, z: 0.7 }], [T.machine + 2.6, { x: 1340, y: 500, z: 0.98 }], [T.guess - 0.6, { x: 1340, y: 470, z: 1.06 }], [T.trait - 0.4, { x: 1340, y: 470, z: 1.06 }], [T.trait + 1, { x: 1300, y: 560, z: 1.5 }], [T.learn - 0.3, { x: 1300, y: 560, z: 1.5 }], [T.learn + 1.2, { x: 1340, y: 470, z: 1.06 }], [T.copy, { x: 1340, y: 470, z: 1.02 }], [T.copy + 3, { x: 1500, y: 430, z: 0.7 }], [T.abund, { x: 1700, y: 380, z: 0.62 }]]), t, 0.6, 9);
    const lit = tw(t, T.machine + 3.4, T.machine + 4.6), copies = remap(t, T.copy, T.abund);
    const learnU = remap(t, T.learn, T.learn + 4.2);
    const glow = lit * (0.55 + 0.45 * tw(t, T.guess + 5.1, T.guess + 5.6) + 0.5 * learnU);
    C.sky(c, W, H, t, [1400, 700], 1, 1);
    c.save(); E.camApply(c, cam, W, H);
    labSet(c, t, T, 'lab');
    K.figure(c, workerPose(t, ST[0]), K.looks.worker, t); making(c, t, T, false);
    for (let k = 0; k < 6; k++) { c.save(); c.translate(ST[0] + 110 + (k % 2) * 12, BENCH - 10 - k * 9); c.rotate(k * 0.9); C.wish(c, 0, 0, 16, 0); c.restore(); }
    const b = board(c, t, T);
    // the three who build it
    const arrive = (x0, x1, a) => lerp(x0, x1, ease.out(remap(t, T.machine + a, T.machine + a + 2)));
    const tr = win(t, T.trait, T.trait + 0.8, T.trait + 3.2, T.trait + 4), cheer = win(t, T.guess + 5.2, T.guess + 5.8, T.guess + 6.8, T.guess + 7.4);
    const xa = arrive(700, 1130, 0), xb = arrive(2300, 1560, 0.3), xc = arrive(2600, 1760, 0.6);
    const tend = Math.sin(t * 3) * 8 * (1 - lit);
    const wrong = i => win(t, T.guess + i * 2.1 + 0.95, T.guess + i * 2.1 + 1.25, T.guess + i * 2.1 + 1.75, T.guess + i * 2.1 + 2.05);
    const fixA = wrong(0), fixB = wrong(1), lookUp = Math.max(...[0, 1, 2].map(i => win(t, T.guess + i * 2.1 - 0.1, T.guess + i * 2.1 + 0.2, T.guess + i * 2.1 + 0.8, T.guess + i * 2.1 + 1.0)), win(t, T.learn, T.learn + 0.4, T.copy - 0.4, T.copy));
    const sway = (k) => Math.sin(t * 0.9 + k) * 6;
    const chest = [xa + 50, 900 - 206 - 176];   // a hand to the temple: it comes from the mind
    const you = stand(xa, t, { lean: 0.1 + sway(1) * 0.004 + 0.06 * tr + 0.1 * fixA, nod: -0.2 * lookUp * (1 - fixA), handN: mixP(mixP(mixP([xa + 150, BENCH - 40 + tend], [LANT[0] - 30, LANT[1] - 40], fixA), [xa + 120, 900 - 206 - 240], cheer), [xa + 150, BENCH - 76], tr), handF: mixP([xa + 110, BENCH - 20], chest, tr * (1 - tw(t, T.trait + 0.6, T.trait + 1.4))) });
    K.figure(c, stand(xc, t, { flip: true, nod: -0.2 * lookUp, lean: 0.04 + sway(3) * 0.004 + 0.05 * lookUp, handN: mixP([xc - 40, 680], [xc - 70, 420], cheer), handF: mixP([xc - 20, 700], [xc - 50, 560], lookUp * 0.7), scale: 0.97 }), K.looks.elder, t);
    K.figure(c, stand(xb, t, { flip: true, lean: 0.1 + sway(2) * 0.004 + 0.12 * fixB, nod: -0.2 * lookUp * (1 - fixB), handN: mixP(mixP([xb - 150, BENCH - 46 - tend], [LANT[0] + 30, LANT[1] - 44], fixB), [xb - 110, 440], cheer), handF: [xb - 120, BENCH - 20] }), K.looks.maker, t);
    const head = K.figure(c, you, K.looks.youDay, t).head;
    // the lantern on its stand
    c.fillStyle = '#20335f'; E.rr(c, LANT[0] - 46, BENCH - 14, 92, 14, 5); c.fill(); c.fillRect(LANT[0] - 5, BENCH - 30, 10, 20);
    const bob = Math.sin(t * 2) * 3 * lit;
    { const mk = ease.out(remap(t, T.machine + 1.5, T.machine + 3.2)); if (mk > 0) { c.save(); c.translate(LANT[0], BENCH - 24); c.scale(0.55 + 0.45 * mk, 0.08 + 0.92 * mk); c.translate(-LANT[0], -(BENCH - 24)); C.lantern(c, LANT[0], LANT[1] - 28 + bob, 1.5, glow, t); c.restore(); } }
    // copies bud off and drift to the window
    const NC = 26; for (let i = 0; i < NC; i++) { const u = remap(copies * (NC + 8), i, i + 9); if (u <= 0) continue; const tgt = [3300 + (i % 5) * 90, -200 + (i % 7) * 110], p = qb([LANT[0], LANT[1] - 28], [LANT[0] + 300 + (i % 4) * 90, -120 - (i % 3) * 110], tgt, ease.io(u)); c.save(); c.globalAlpha = Math.min(1, u * 6); C.lantern(c, p[0], p[1] + Math.sin(t * 2 + i) * 8, lerp(0.5, 0.9, Math.min(1, u * 3)), 1, t + i); c.restore(); }
    c.restore();

    const lights = []; labLights(lights, t, T, 'lab');
    lights.push({ x: LANT[0], y: LANT[1] - 28, r: 620 + 260 * learnU, i: 0.95 * glow, bloom: 0.5, color: P.mint });
    lights.push({ x: 1340, y: 250, r: 620, i: 0.75 * tw(t, T.guess - 1.2, T.guess - 0.4) * (1 - tw(t, T.copy + 0.5, T.copy + 1.3)), bloom: 0.05 });
    if (copies > 0) lights.push({ x: 2000, y: 250, r: 1500, i: 0.6 * tw(copies, 0, 0.6), bloom: 0.12, color: P.mint });
    E.lightPass(c, W, H, cam, { ambient: 0.88, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen';
    lineGlow(c, t, T, 'lab');
    C.lanternGlow(c, LANT[0], LANT[1] - 28 + bob, 1.6, glow);
    // the trait, handed over: the pale light that ran a step ahead of your feet
    if (t > T.trait && t < T.learn + 0.4) {
      const u = ease.io(remap(t, T.trait + 0.5, T.trait + 2.2)), from = [head[0] + 16, head[1] - 6], to = [LANT[0], LANT[1] - 28], p = qb(from, [(from[0] + to[0]) / 2, from[1] - 150], to, u), a = win(t, T.trait + 0.1, T.trait + 0.6, T.trait + 2.2, T.trait + 2.6);
      if (a > 0) { for (let k = 1; k < 7; k++) { const q = qb(from, [(from[0] + to[0]) / 2, from[1] - 150], to, Math.max(0, u - k * 0.03)); c.fillStyle = E.rgba(P.bluePale, a * (0.4 - k * 0.05)); E.circle(c, q[0], q[1], 14 - k * 1.5); c.fill(); }
        c.fillStyle = E.rg(c, p[0], p[1], 0, 90, [[0, E.rgba('#ffffff', 0.95 * a)], [0.2, E.rgba(P.bluePale, 0.7 * a)], [1, E.rgba(P.blue, 0)]]); E.circle(c, p[0], p[1], 90); c.fill(); }
      // ...and inside the machine it does what it did on the stairs: a step ahead, a wrong guess, a correction
      const m = t - (T.trait + 2.3), ma = win(t, T.trait + 2.3, T.trait + 2.6, T.learn - 0.2, T.learn + 0.4);
      if (ma > 0) { const sx = LANT[0] - 190, sy = 350, miss = clamp(remap(m, 1.0, 1.15)) * (1 - ease.io(remap(m, 1.45, 1.75))), drop = ease.io(remap(m, 1.45, 1.8));
        for (let i = 0; i < 4; i++) { const on = tw(m, i * 0.2, i * 0.2 + 0.18); c.fillStyle = E.rgba(P.bluePale, 0.9 * on * ma); E.rr(c, sx + i * 74, sy + i * 34, 74, 17, 6); c.fill(); }
        const on = tw(m, 0.8, 0.98); c.fillStyle = E.rgba(E.mixHex(P.bluePale, '#ff7a5c', miss), 0.95 * on * ma); E.rr(c, sx + 296, sy + 102 + 40 * drop, 112, 17, 6); c.fill(); }
    }
    // each right guess, a ring
    if (b && b.state > 0) for (let k = 0; k < 2; k++) { const u = ((t * 1.6 + k / 2) % 1); c.strokeStyle = E.rgba(P.mint, 0.5 * (1 - u)); c.lineWidth = 5; E.circle(c, LANT[0], LANT[1] - 28 + bob, 70 + 160 * u); c.stroke(); }
    const NC2 = 26; for (let i = 0; i < NC2; i++) { const u = remap(copies * (NC2 + 8), i, i + 9); if (u <= 0) continue; const tgt = [3300 + (i % 5) * 90, -200 + (i % 7) * 110], p = qb([LANT[0], LANT[1] - 28], [LANT[0] + 300 + (i % 4) * 90, -120 - (i % 3) * 110], tgt, ease.io(u)); C.lanternGlow(c, p[0], p[1] + Math.sin(t * 2 + i) * 8, 0.8, Math.min(1, u * 6)); }
    c.restore();
    E.finish(c, W, H, t, { vignette: 0.45, grain: 0.3 });
    // weeks, not decades: the days fall away as it learns
    if (learnU > 0 && t < T.copy + 1.3) {
      const u = W / 1920, a = win(t, T.learn, T.learn + 0.5, T.copy + 0.5, T.copy + 1.3);
      c.save(); c.globalAlpha = a; c.shadowColor = 'rgba(2,5,16,0.7)'; c.shadowBlur = 14 * u;
      C.text(c, (b && b.label) || 'week 6', W * 0.5, H * 0.91, `600 ${64 * u}px Sans`, P.mint, 'center', 7 * u); c.restore();
    }
    C.dip(c, W, H, Math.max(pulse(t, T.abund - 0.4, T.abund + 0.4, 0.35)));
  }

  Film.add({ id: 'town', a: 0, b: 1e9, draw(c, t, env) { const T = env.T; if (t >= T.pipe && t < T.short) drawTown(c, t, env); else if (t >= T.short && t < T.machine) drawShort(c, t, env); else if (t >= T.machine && t < T.abund) drawLab(c, t, env); else if (t >= T.abund && t < T.clinic) drawTown(c, t, env); } });
  window.Town = { streets, MOON, towers, lanterns, TOWN, townLights, townGlow, GF };
})();
