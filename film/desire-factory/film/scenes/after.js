// What abundance changes: a ward with enough medicine, a birthday no custom
// planned for, two people on a hill becoming something new, and the question.
'use strict';
(() => {
  const { P, tw, remap, clamp, lerp, ease, TAU, rng, pulse } = E;
  const { kf, kfp, mixP, win, qb } = C;
  const GF = 900;
  const mixPose = (a, b, u) => { const o = { ...a }; for (const k in b) o[k] = Array.isArray(b[k]) ? mixP(a[k] || b[k], b[k], u) : (typeof b[k] === 'number' ? lerp(a[k] === undefined ? b[k] : a[k], b[k], u) : b[k]); return o; };
  // feet that plant and step as the hip slides along x
  const foot = (x, off, S = 84) => { const f = x / S + off, k = Math.floor(f + 0.5), fr = f + 0.5 - k, u = clamp(fr / 0.45); return [S * (k - 1 + ease.io(u) - off) + S * 0.5, Math.sin(Math.PI * u) * 22]; };
  const standing = (x, gy, o = {}) => {
    const s = o.scale || 1, sb = s * (o.build || 1), h = 206 * sb, a = foot(x, 0, 84 * sb), b = foot(x, 0.5, 84 * sb);
    return { hip: [x, gy - h + (o.bob || 0)], lean: o.lean || 0.03, nod: o.nod || 0, hunch: o.hunch === undefined ? 0.15 : o.hunch, handN: o.handN || [x + 26 * (o.flip ? -1 : 1), gy - h - 6], handF: o.handF || [x - 8 * (o.flip ? -1 : 1), gy - h - 2], footN: o.still ? [x + 16 * sb, gy] : [a[0], gy - a[1] * sb], footF: o.still ? [x - 14 * sb, gy] : [b[0], gy - b[1] * sb], flip: o.flip, scale: s };
  };
  // A small bottle of medicine, lit from inside. (x, y) = centre.
  const vial = (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); E.rr(c, -12, -18, 24, 38, 6); E.cut(c, '#fff4d6', 3, 0.3); c.fillStyle = P.amber; E.rr(c, -12, 4, 24, 16, 5); c.fill(); c.fillStyle = P.alert; c.fillRect(-2.5, -13, 5, 15); c.fillRect(-7.5, -8, 15, 5); c.fillStyle = '#31466f'; E.rr(c, -8, -27, 16, 10, 3); c.fill(); c.restore(); };
  const vialGlow = (c, x, y, s = 1, a = 1) => { c.fillStyle = E.rg(c, x, y, 0, 120 * s, [[0, E.rgba(P.lampHot, 0.7 * a)], [0.25, E.rgba(P.lamp, 0.3 * a)], [1, E.rgba(P.amber, 0)]]); E.circle(c, x, y, 120 * s); c.fill(); };

  /* =================== the ward =================== */
  const BEDS = [300, 1040, 1780], BEDY = 770, SICK = [K.looks.kid, K.looks.elder, K.looks.patient], LEN = [150, 206, 204];
  const lanternAt = (i, t, T) => { const a = T.enough + 0.2 + i * 0.7, u = ease.out(remap(t, a, a + 2.6)), home = i < 2 ? [BEDS[i] + 250, 400] : [1560, 330]; const p = qb([2900 + i * 120, -260 - i * 90], [home[0] + 500, home[1] - 260], home, u); return [p[0], p[1] + Math.sin(t * 1.4 + i * 2) * 10, u, a]; };
  const wellAt = (i, t, T) => { const a = i < 2 ? T.enough + 0.2 + i * 0.7 + 3.5 : T.enough + 4.2; return tw(t, a, a + 1.5); };
  // One bottle, three wants. She offers it to the middle bed, then the first, then the last, and cannot choose.
  function carer(t, T) {
    const s = t - T.clinic, e = T.enough - T.clinic;
    const x = kf(s, [[0, 880], [4.4, 880], [6.5, 1620], [e + 2.4, 1620], [e + 3.5, 1700]]);
    const left = s > 2.4 && s < 4.5, dir = left ? -1 : 1;
    const ext = Math.max(win(s, 0.8, 1.5, 1.9, 2.3), win(s, 2.9, 3.5, 3.9, 4.3), win(s, 6.7, 7.3, 7.7, 8.2)), which = s < 2.4 ? 1 : s < 4.5 ? 0 : s < 6.5 ? -1 : s < 8.3 ? 2 : -1;
    const give = tw(s, e + 2.8, e + 3.8), up = win(s, e, e + 0.8, e + 2.4, e + 3), glad = tw(s, e + 5.4, e + 6.4);
    const hand = mixP(mixP([x + dir * 46, 650], [x + dir * 128, 640], ext), [BEDS[2] + 96, 700], give);
    const droop = tw(s, 7.9, 8.6) * (1 - tw(s, e, e + 0.8));
    const pose = standing(x, GF, { flip: left, lean: 0.05 + 0.1 * ext + 0.14 * give, nod: 0.12 + 0.24 * droop - 0.34 * up + 0.06 * glad, hunch: 0.25 + 0.5 * droop - 0.15 * glad, handN: hand, handF: mixP([x - dir * 12, 690], [x + 26, 612], Math.max(droop, glad)), still: s > e + 3.6 });
    return { pose, hand, given: give >= 1, ext, which };
  }
  function wardSet(c, t, T) {
    c.fillStyle = '#566c9e'; c.fillRect(-700, -500, 4000, 1400);
    c.fillStyle = '#4a5f90'; c.fillRect(-700, 560, 4000, 340); c.fillStyle = 'rgba(220,232,255,0.16)'; c.fillRect(-700, 552, 4000, 8);
    const out = (c2, x, y, w, h) => { const n = tw(t, T.enough - 1, T.enough + 3); for (let i = 0; i < 7; i++) { const u = ((t * 0.05 + i / 7) % 1); c2.fillStyle = E.rgba(P.mint, 0.85 * n); E.circle(c2, x + w * (0.1 + 0.8 * ((i * 0.37) % 1)), y + h * (1 - u), 5); c2.fill(); } };
    for (const x of [760, 1500]) K.window(c, x, 150, 220, 330, { top: '#0a1a44', bottom: '#1d4186', stars: 1, sun: 0, draw: out }, t);
    K.clock(c, 1250, 120, 46, 3.2 + t * 0.002);
    // a shelf that was nearly bare
    E.rr(c, 2290, 330, 330, 14, 4); E.cut(c, '#2b3f6c', 5);
    const more = Math.floor(clamp(remap(t, T.enough + 5, T.enough + 9)) * 7);
    for (let i = 0; i < more; i++) vial(c, 2320 + i * 42, 306, 0.9);
    for (const bx of BEDS) { E.rr(c, bx - 26, 580, 40, 16, 6); E.cut(c, '#ffe2b0', 3); c.fillStyle = '#2c406e'; c.fillRect(bx - 10, 596, 8, 14); }   // a small lamp over each bed
    c.fillStyle = '#263a66'; c.fillRect(-700, GF, 4000, 500);
    c.fillStyle = 'rgba(160,190,250,0.08)'; c.fillRect(-700, GF, 4000, 10);
  }
  function bed(c, i, t, T) {
    const bx = BEDS[i], well = wellAt(i, t, T), sit = ease.io(remap(well, 0.25, 1));
    E.rr(c, bx - 18, BEDY - 150, 20, 280, 8); E.cut(c, '#2c406e', 5);
    E.rr(c, bx + 418, BEDY - 40, 16, 170, 6); E.cut(c, '#2c406e', 5);
    E.rr(c, bx - 4, BEDY, 440, 40, 10); E.cut(c, '#e4ebf7', 6);
    c.fillStyle = '#22335e'; c.fillRect(bx + 10, BEDY + 40, 14, 90); c.fillRect(bx + 400, BEDY + 40, 14, 90);
    c.save(); c.translate(bx + 62, BEDY - 12); c.rotate(-0.08 - 0.22 * sit); c.translate(-8 * sit, -16 * sit); E.rr(c, -56, -22, 112, 40, 18); E.cut(c, '#f8f4ea', 4); c.restore();
    const look = C.tint(SICK[i], { skin: E.mixHex('#a9b3bf', SICK[i].skin, 0.35 + 0.65 * well), top: i === 0 ? '#e9c46a' : SICK[i].top });
    const hx = bx + 180, L = LEN[i];
    const breath = Math.sin(t * 1.5 + i * 2), reachUp = Math.max(0, Math.sin(t * 0.9 + i * 2.2)) * (1 - well);
    const lie = { hip: [hx, BEDY - 18], lean: -1.3, nod: -0.5, hunch: 0, handN: [hx + 40 + 16 * reachUp, BEDY - 40 - 4 * breath - 70 * reachUp], handF: [hx + 50, BEDY - 20], footN: [hx + L, BEDY - 10], footF: [hx + L - 6, BEDY - 6], footNA: -1.35, footFA: -1.35 };
    const up = { hip: [hx, BEDY - 18], lean: -0.1, nod: -0.04, hunch: 0.2, handN: [hx + 54, BEDY - 74], handF: [hx + 30, BEDY - 30], footN: [hx + L, BEDY - 10], footF: [hx + L - 6, BEDY - 6], footNA: -1.35, footFA: -1.35 };
    const pose = mixPose(lie, up, sit); if (i === 2 && sit > 0.5) pose.flip = false;
    const head = K.figure(c, pose, look, t).head;
    E.curve(c, [[hx - 6, BEDY + 2], [hx + 8, BEDY - 46 - 3 * breath], [hx + L * 0.6, BEDY - 44 - 2 * breath], [hx + L + 30, BEDY - 30], [bx + 430, BEDY + 2]], true, 0.4); E.cut(c, ['#8fb0e6', '#9fb8e6', '#86a6dc'][i], 4);
    return { hand: pose.handN, head, sit, well };
  }
  function drawWard(c, t, env) {
    const { W, H, T } = env, s = t - T.clinic, e = T.enough - T.clinic;
    const cam = env.cam || E.drift(E.camKeys(t, [[T.clinic, { x: 1290, y: 510, z: 0.82 }], [T.clinic + 3, { x: 1160, y: 540, z: 0.96 }], [T.clinic + 7.6, { x: 1400, y: 540, z: 0.98 }], [T.enough + 2.6, { x: 1300, y: 480, z: 0.8 }], [T.table, { x: 1300, y: 500, z: 0.88 }]]), t, 0.6, 21);
    C.sky(c, W, H, t, [1400, 700], 1, 1);
    c.save(); E.camApply(c, cam, W, H);
    wardSet(c, t, T);
    const B = [0, 1, 2].map(i => bed(c, i, t, T));
    const cr = carer(t, T);
    K.figure(c, cr.pose, K.looks.carer, t);
    // the medicine: one bottle, then enough
    const vials = [];
    const mine = cr.given ? mixP(cr.hand, B[2].hand, 1) : cr.hand; vials.push([mine[0], mine[1] - 8, 1]);
    for (let i = 0; i < 2; i++) {
      const L = lanternAt(i, t, T); if (L[2] <= 0) continue;
      const drop = ease.io(remap(t, L[3] + 2.5, L[3] + 3.5)), tgt = B[i].hand, p = mixP([L[0], L[1] + 86], [tgt[0], tgt[1] - 8], drop), held = B[i].sit > 0 ? [tgt[0], tgt[1] - 8] : p;
      if (drop < 1) { c.strokeStyle = 'rgba(220,240,255,0.6)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(L[0], L[1] + 40); c.lineTo(p[0], p[1] - 20); c.stroke(); }
      vials.push([held[0], held[1], 1]);
    }
    for (const v of vials) vial(c, v[0], v[1], 1.3);
    // each bed's want
    const wishes = [];
    for (let i = 0; i < 3; i++) { const a = (i < 2 ? T.enough + 0.2 + i * 0.7 + 3.4 : T.enough + 4.0), u = ease.io(remap(t, a, a + 0.9)); if (u >= 1) continue; const p = mixP([BEDS[i] + 210, 560 + Math.sin(t * 1.6 + i * 2) * 10], [BEDS[i] + 150, BEDY - 60], u); const dim = (cr.which >= 0 && cr.which !== i ? cr.ext : 0) * (t < T.enough ? 1 : 0); wishes.push([p[0], p[1], 28 * (1 - 0.6 * u) * (1 - 0.35 * dim), i, 1 - 0.7 * dim]); }
    for (const w of wishes) { // each want belongs to someone: thought-dots lead up from the pillow
      c.save(); c.globalAlpha = w[4]; c.fillStyle = '#f8f4ea'; for (let k = 0; k < 3; k++) { const q = mixP([BEDS[w[3]] + 70, BEDY - 96], [w[0], w[1] + 34], (k + 0.4) / 3.2); E.circle(c, q[0], q[1], 4 + k * 2.2); c.fill(); }
      C.wish(c, w[0], w[1], w[2], 0.39 + Math.sin(t + w[3]) * 0.1); c.restore(); }
    for (let i = 0; i < 3; i++) { const L = lanternAt(i, t, T); if (L[2] > 0) C.lantern(c, L[0], L[1], 1.1, 1, t + i); }
    c.restore();

    const lights = [{ x: 1300, y: 260, r: 2700, i: 0.66, bloom: 0, sx: 1.3 }];
    for (let i = 0; i < 3; i++) { lights.push({ x: BEDS[i] + 200, y: 560, r: 520, i: 0.5 + 0.3 * B[i].well, bloom: 0.08, color: P.bluePale }); lights.push({ x: BEDS[i] - 6, y: 600, r: 300, i: 0.7, bloom: 0.45 }); }
    for (const v of vials) lights.push({ x: v[0], y: v[1], r: 280, i: 0.85, bloom: 0.35 });
    for (let i = 0; i < 3; i++) { const L = lanternAt(i, t, T); if (L[2] > 0) lights.push({ x: L[0], y: L[1], r: 520, i: 0.8 * Math.min(1, L[2] * 3), bloom: 0.3, color: P.mint }); }
    lights.push({ x: 1300, y: 400, r: 2600, i: 0.3 * tw(t, T.enough + 2, T.enough + 6), bloom: 0.05, color: P.mint, sx: 1.3 });
    E.lightPass(c, W, H, cam, { ambient: 0.88, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen';
    for (const w of wishes) C.wishGlow(c, w[0], w[1], 22, 0.9 * w[4]);
    for (const v of vials) vialGlow(c, v[0], v[1], 0.8, 0.8);
    for (let i = 0; i < 3; i++) { const L = lanternAt(i, t, T); if (L[2] > 0) C.lanternGlow(c, L[0], L[1], 1.2, Math.min(1, L[2] * 3)); }
    // the hard question: one bottle, three wants. It doesn't get answered; it goes away.
    const q = tw(s, 0.6, 1.4) * (1 - tw(s, e + 3.2, e + 4.2));
    if (q > 0 && wishes.length === 3) {
      const which = cr.which;
      wishes.forEach((w, i) => { const a = q * (i === which ? 0.9 : 0.28), v = vials[0], m = [(v[0] + w[0]) / 2, Math.min(v[1], w[1]) - 150];
        c.strokeStyle = E.rgba(P.lamp, a); c.lineWidth = i === which ? 6 : 4; c.setLineDash([4, 18]); c.lineCap = 'round'; c.lineDashOffset = -t * 30; c.beginPath(); c.moveTo(v[0], v[1] - 30); c.quadraticCurveTo(m[0], m[1], w[0], w[1]); c.stroke(); });
      c.setLineDash([]);
    }
    // well again
    for (let i = 0; i < 3; i++) { const a = (i < 2 ? T.enough + 0.2 + i * 0.7 + 4.2 : T.enough + 4.8), u = remap(t, a, a + 1.3); if (u > 0 && u < 1) { const k = Math.sin(Math.PI * u); c.fillStyle = E.rg(c, BEDS[i] + 170, BEDY - 70, 0, 300, [[0, E.rgba(P.lampHot, 0.55 * k)], [0.5, E.rgba(P.lamp, 0.2 * k)], [1, E.rgba(P.lamp, 0)]]); E.circle(c, BEDS[i] + 170, BEDY - 70, 300); c.fill(); } }
    c.restore();
    E.finish(c, W, H, t, { vignette: 0.45, grain: 0.3 });
    C.dip(c, W, H, Math.max(pulse(t, T.clinic - 0.4, T.clinic + 0.4, 0.35), pulse(t, T.table - 0.4, T.table + 0.4, 0.35)));
  }

  /* =================== the long table =================== */
  const TBL = { x0: 520, x1: 2080, y: 690 }, CAKE = [1300, 690], NCAN = 46;
  const strand = x => 190 + 170 * Math.pow((x - 1300) / 1150, 2) * -1 + 170;                     // string lights, sagging between two poles
  const GUESTS = [
    { x: 660, look: 'kid', up: 64, s: 0.9 }, { x: 850, look: 'youDay' }, { x: 1040, look: 'maker' },
    { x: 1520, look: 'elder', star: true }, { x: 1700, look: 'carer', flip: true }, { x: 1880, look: 'worker', flip: true }, { x: 2040, look: 'well', flip: true, s: 0.95 },
  ];
  K.looks.well = C.tint(K.looks.patient, { top: '#d98b7a', topShade: '#b76c5d', sleeve: '#d98b7a' });
  function drawTable(c, t, env) {
    const { W, H, T } = env, s = t - T.table, blow = T.table + 4.6;
    const cam = env.cam || E.drift(E.camKeys(t, [[T.table, { x: 1300, y: 500, z: 0.96 }], [T.table + 5, { x: 1310, y: 530, z: 1.14 }], [T.change, { x: 1320, y: 520, z: 1.2 }]]), t, 0.6, 31);
    const out = i => clamp((t - blow - 0.25 - (1 - i / NCAN) * 1.5 - (i < 9 ? 1.5 : 0)) * 6);    // the elder blows from the right; the child finishes the rest
    const lit = 1 - [...Array(NCAN)].reduce((a, _, i) => a + out(i), 0) / NCAN, cheer = tw(t, blow + 3.0, blow + 3.6);
    C.sky(c, W, H, t, [1400, 620], 1, 1);
    c.save(); E.camApply(c, cam, W, H);
    C.hill(c, [[-800, 700], [0, 640], [700, 720], [1500, 660], [2300, 720], [3400, 650]], 1000, '#0f2146', 6);
    // a far town, full of both kinds of light
    { const R = rng(88); for (let i = 0; i < 16; i++) { const x = 2180 + i * 54, h = 70 + R() * 190; c.fillStyle = '#14295a'; c.fillRect(x, 690 - h, 44, h); } }
    c.fillStyle = '#132a50'; c.fillRect(-800, GF - 4, 4400, 500);
    { const Rn = rng(13); c.fillStyle = '#18315c'; for (let x = -700; x < 3400; x += 30) { const h = 8 + Rn() * 18; E.path(c, [[x, GF], [x + 7, GF - h], [x + 14, GF]]); c.fill(); } }
    // poles and the strand of lights
    c.strokeStyle = '#22335e'; c.lineWidth = 16; c.lineCap = 'round'; for (const x of [150, 2450]) { c.beginPath(); c.moveTo(x, GF); c.lineTo(x, 170); c.stroke(); }
    c.strokeStyle = 'rgba(220,230,255,0.55)'; c.lineWidth = 3; c.beginPath(); for (let x = 150; x <= 2450; x += 50) (x === 150 ? c.moveTo(x, strand(x)) : c.lineTo(x, strand(x))); c.stroke();
    // the banner: a birthday no custom was built for
    [['1', 1170], ['3', 1300], ['0', 1430]].forEach(([d, x], i) => { c.save(); c.translate(x, strand(x) + 6); c.rotate(Math.sin(t * 1.2 + i) * 0.04); E.path(c, [[-52, 0], [52, 0], [52, 104], [0, 132], [-52, 104]]); E.cut(c, ['#f8f4ea', '#ffd08a', '#f8f4ea'][i], 5); C.text(c, d, 0, 92, `600 92px Serif`, '#1c2f5c'); c.restore(); });
    // guests behind the table
    for (const g of GUESTS) {
      const dir = g.flip || g.star ? -1 : 1, clap = Math.abs(Math.sin(t * 6 + g.x)) * (s < 3.8 ? 0.6 : 0) + 0, sc = g.s || 1;
      const hy = 720 - (g.up || 0), leanIn = g.star ? win(t, blow - 0.9, blow - 0.1, blow + 1.8, blow + 2.6) : (g.look === 'kid' ? win(t, blow + 1.3, blow + 1.8, blow + 3.2, blow + 3.8) : 0);
      const ch = cheer * (0.75 + 0.25 * Math.sin(t * 7 + g.x));
      const rest = [g.x + dir * (70 + 10 * clap), 668 - 30 * clap], rest2 = [g.x + dir * (58 - 10 * clap), 672 - 26 * clap];
      K.figure(c, { hip: [g.x, hy], lean: 0.1 + 0.34 * leanIn, nod: 0.04 + 0.12 * leanIn - 0.16 * ch, hunch: 0.2, flip: dir < 0, scale: sc, handN: qb(rest, [g.x + dir * 220, hy - 170], [g.x + dir * 64, hy - 330 * sc], ch), handF: qb(rest2, [g.x + dir * 200, hy - 150], [g.x + dir * 6, hy - 322 * sc], ch * (g.x % 3 ? 1 : 0.2)), footN: [g.x + dir * (g.look === 'kid' ? 12 : 30), g.look === 'kid' ? hy + 106 : 900], footF: [g.x + dir * (g.look === 'kid' ? -4 : 6), g.look === 'kid' ? hy + 106 : 900] }, K.looks[g.look], t);
    }
    // the table, its cloth, and the cake
    E.rr(c, TBL.x0, TBL.y, TBL.x1 - TBL.x0, 30, 8); E.cut(c, '#f1ece0', 8);
    E.path(c, [[TBL.x0 + 14, TBL.y + 26], [TBL.x1 - 14, TBL.y + 26], [TBL.x1 - 30, TBL.y + 150], [TBL.x0 + 30, TBL.y + 150]]); c.fillStyle = '#cfd9ee'; c.fill();
    c.fillStyle = 'rgba(10,20,50,0.14)'; for (let x = TBL.x0 + 80; x < TBL.x1 - 40; x += 120) c.fillRect(x, TBL.y + 30, 10, 118);
    c.fillStyle = '#22335e'; c.fillRect(TBL.x0 + 60, TBL.y + 150, 18, 62); c.fillRect(TBL.x1 - 78, TBL.y + 150, 18, 62);
    for (const [x, k] of [[700, 0], [930, 1], [1090, 0], [1660, 1], [1840, 0], [1990, 1]]) (k ? C.glass(c, x, TBL.y, 1.1, 0.6) : (E.rr(c, x - 34, TBL.y - 8, 68, 9, 4), c.fillStyle = '#f8f4ea', c.fill()));
    E.rr(c, CAKE[0] - 190, CAKE[1] - 14, 380, 16, 6); E.cut(c, '#f8f4ea', 4);
    E.rr(c, CAKE[0] - 160, CAKE[1] - 96, 320, 84, 14); E.cut(c, '#e7b0a2', 5);
    c.fillStyle = '#f8f4ea'; E.curve(c, [[-160, -96], [160, -96], [160, -64], [120, -50], [80, -68], [40, -48], [0, -66], [-40, -50], [-80, -68], [-120, -48], [-160, -64]].map(p => [CAKE[0] + p[0], CAKE[1] + p[1]]), true, 0.35); c.fill();
    const flames = [];
    for (let i = 0; i < NCAN; i++) { const row = i % 2, x = CAKE[0] - 148 + (i / (NCAN - 1)) * 296, y = CAKE[1] - 96 - row * 5, h = 34 + row * 10; c.fillStyle = ['#ffd08a', '#b9d2ff', '#8ff0d0', '#f8f4ea'][i % 4]; c.fillRect(x - 2.2, y - h, 4.4, h); const o = out(i); if (o < 1) flames.push([x, y - h, 1 - o, i]); }
    const bend = win(t, blow, blow + 0.3, blow + 1.9, blow + 2.3) * -1 + win(t, blow + 1.7, blow + 2, blow + 3, blow + 3.3) * 1;
    for (const f of flames) { c.save(); c.translate(f[0], f[1]); c.rotate(bend * 0.9 * (0.6 + 0.4 * Math.sin(t * 30 + f[3])) + Math.sin(t * 9 + f[3]) * 0.12); c.scale(f[2], f[2]); c.fillStyle = P.lamp; E.curve(c, [[0, -24], [6, -8], [0, 0], [-6, -8]], true, 0.6); c.fill(); c.fillStyle = '#fffbe8'; E.curve(c, [[0, -14], [3, -5], [0, 0], [-3, -5]], true, 0.6); c.fill(); c.restore(); }
    // smoke, once they are out
    for (let i = 0; i < NCAN; i += 3) { const o = out(i), a = t - blow - 0.4 - (1 - i / NCAN) * 1.5 - (i < 9 ? 1.5 : 0); if (o >= 1 && a < 2.4) { const x = CAKE[0] - 148 + (i / (NCAN - 1)) * 296; c.strokeStyle = `rgba(220,230,255,${0.3 * (1 - a / 2.4)})`; c.lineWidth = 3; c.beginPath(); c.moveTo(x, CAKE[1] - 140); c.quadraticCurveTo(x + 14 * Math.sin(a * 3 + i), CAKE[1] - 170 - a * 26, x + 8 * Math.sin(a * 2 + i), CAKE[1] - 200 - a * 50); c.stroke(); } }
    // new minds among the lights
    const LN = [[420, 330, 0.9], [980, 250, 0.7], [1760, 300, 0.8], [2260, 380, 1.0], [1420, 120, 0.6]];
    for (const l of LN) C.lantern(c, l[0] + Math.sin(t * 0.6 + l[0]) * 30, l[1] + Math.cos(t * 0.8 + l[0]) * 16, l[2], 1, t);
    c.restore();

    const lights = [{ x: 1300, y: -900, r: 3400, i: 0.8, bloom: 0, sx: 1.6 }, { x: 1300, y: 500, r: 2400, i: 0.34, bloom: 0, sx: 1.3 }];
    for (let x = 250; x < 2450; x += 150) lights.push({ x, y: strand(x) + 14, r: 380, i: 0.6, bloom: 0.22 });
    lights.push({ x: CAKE[0], y: CAKE[1] - 150, r: 900, i: 0.95 * lit, bloom: 0.16 * lit });
    for (const l of LN) lights.push({ x: l[0], y: l[1], r: 420, i: 0.6, bloom: 0.25, color: P.mint });
    E.lightPass(c, W, H, cam, { ambient: 0.88, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen';
    for (let x = 250; x < 2450; x += 150) { const y = strand(x) + 14; c.fillStyle = E.rg(c, x, y, 0, 60, [[0, E.rgba(P.lampHot, 0.95)], [0.2, E.rgba(P.lamp, 0.5)], [1, E.rgba(P.amber, 0)]]); E.circle(c, x, y, 60); c.fill(); }
    for (const f of flames) { c.fillStyle = E.rg(c, f[0], f[1] - 10, 0, 24, [[0, E.rgba(P.lampHot, 0.32 * f[2])], [1, E.rgba(P.amber, 0)]]); E.circle(c, f[0], f[1] - 10, 24); c.fill(); }
    for (const l of LN) C.lanternGlow(c, l[0] + Math.sin(t * 0.6 + l[0]) * 30, l[1] + Math.cos(t * 0.8 + l[0]) * 16, l[2], 0.9);
    { const R = rng(88), list = []; for (let i = 0; i < 16; i++) { const x = 2180 + i * 54, h = 70 + R() * 190; for (let y = 690 - h + 10; y < 680; y += 24) for (const dx of [8, 26]) { const r = R(); if (r < 0.75) list.push([x + dx, y, 9, 12, 0.8, r < 0.5 ? P.mint : P.lamp]); } } for (const p of list) { c.fillStyle = E.rgba(p[5], 0.75); c.fillRect(p[0], p[1], p[2], p[3]); } }
    c.restore();
    E.finish(c, W, H, t, { vignette: 0.45, grain: 0.3 });
    C.dip(c, W, H, Math.max(pulse(t, T.table - 0.4, T.table + 0.4, 0.35), 0.6 * pulse(t, T.change - 0.4, T.change + 0.4, 0.35)));
  }

  /* =================== the hill =================== */
  const HILL = [[-1200, 1010], [-200, 930], [500, 790], [900, 728], [1150, 730], [1600, 830], [2300, 950], [3400, 1010]];
  let lay = null;
  function hillFolk(c, t, T) {
    const s = t - T.change, look = tw(s, 2.2, 3.4) * (1 - tw(s, 5.6, 6.6)), joy = tw(s, 5.6, 6.4), again = tw(s, 8.6, 9.6);
    const kidLook = win(s, 4.4, 5.2, 6.2, 7.0), skip = tw(s, 6.4, 7.2) * (1 - again);
    const kx = 830 - 170 * ease.io(remap(s, 6.4, 7.6)) + 170 * ease.io(remap(s, 7.9, 9.2));       // the child skips off and comes back
    const hold = [925, 525], apart = tw(s, 4.2, 4.8) * (1 - again);
    const bounce = -Math.abs(Math.sin((s - 5.6) * 3.4)) * 8 * joy * (1 - again);
    const you = standing(985, 730, { still: true, nod: -0.2 + 0.3 * look + 0.14 * skip, lean: 0.02 - 0.05 * joy * (1 - again), bob: -bounce * 0.5,
      handN: mixP(mixP(mixP([1010, 560], [1068, 404], look), [1090, 470], joy * (1 - again)), [1060, 330], again), handF: mixP(hold, [930, 560], apart) });
    const gk = 739 + (830 - kx) * 0.16, kid = standing(kx, gk, { still: skip < 0.05, scale: 1.2, build: 0.62, bob: -bounce, nod: -0.26 + 0.42 * kidLook, lean: 0.03,
      handN: mixP(mixP(hold, [kx + 24, gk - 150], apart), [kx + 62, gk - 222 - 10 * Math.sin(s * 7)], kidLook), handF: mixP(mixP([kx - 12, gk - 148], [kx + 40, gk - 210], kidLook), [kx - 44, gk - 326], skip) });
    if (again > 0) kid.handF = mixP(kid.handF, [kx + 50, gk - 334], again);
    const ex = 1215, eg = 744, eLook = win(s, 4.9, 5.6, 6.6, 7.4), eh = eg - 206 * 0.95 * 0.94;
    const elder = standing(ex, eg, { still: true, scale: 0.95, build: 0.94, nod: -0.24 + 0.4 * eLook - 0.06 * again, lean: 0.04, hunch: 0.3 - 0.15 * again, bob: -bounce * 0.3,
      handN: mixP(mixP([ex + 24, eh - 4], [ex + 78, eh - 96], eLook), [ex + 70, eh - 214], again), handF: mixP([ex - 6, eh], [ex + 46, eh - 80], eLook) });
    K.figure(c, elder, K.looks.elder, t);
    K.figure(c, kid, K.looks.kid, t);
    return { you: K.figure(c, you, K.looks.youDay, t), hand: you.handN };
  }
  function drawHill(c, t, env) {
    const { W, H, T } = env, s = t - T.change;
    const cam = env.cam || E.drift(E.camKeys(t, [[T.change, { x: 950, y: 500, z: 1.16 }], [T.change + 4, { x: 990, y: 470, z: 1.3 }], [T.change + 6, { x: 980, y: 470, z: 1.24 }], [T.change + 9, { x: 970, y: 440, z: 1.1 }], [T.close, { x: 960, y: 200, z: 0.7 }]]), t, 0.6, 41);
    C.sky(c, W, H, t, [1400 + cam.x * 0.04, 620 + cam.y * 0.1], 1, 1.2);
    c.save(); E.camApply(c, cam, W, H);
    C.hill(c, [[-1400, 900], [-300, 860], [600, 930], [1700, 880], [2600, 940], [3600, 880]], 1500, '#0d1d40', 4);
    { const R = rng(52); for (let i = 0; i < 12; i++) { const x = 1720 + i * 84, h = 150 + R() * 260; c.fillStyle = '#1b3468'; c.fillRect(x, 930 - h, 70, h); if (i % 3 === 1) { E.path(c, [[x, 930 - h], [x + 35, 930 - h - 46], [x + 70, 930 - h]]); c.fill(); } } }
    C.hill(c, HILL, 1700, '#14294f', 8);
    { const Rn = rng(17); c.fillStyle = '#1b3662'; for (let x = 300; x < 1700; x += 22) { const y = kf(x, HILL.map(p => [p[0], p[1]])), h = 8 + Rn() * 16; E.path(c, [[x, y + 6], [x + 5 + Math.sin(t + x) * 2, y - h], [x + 11, y + 6]]); c.fill(); } }
    const F = hillFolk(c, t, T);
    const LN = [[560, 330, 0.8], [1380, 250, 0.9], [1500, 610, 0.55], [300, 520, 0.6], [1700, 430, 0.7], [760, 110, 0.5]];
    for (const l of LN) C.lantern(c, l[0] + Math.sin(t * 0.5 + l[0]) * 34, l[1] + Math.cos(t * 0.7 + l[0]) * 18, l[2], 1, t);
    c.restore();

    const lights = [{ x: 950, y: -900, r: 3200, i: 0.85, bloom: 0, sx: 1.6 }, { x: 950, y: 540, r: 900, i: 0.72, bloom: 0.06, color: P.bluePale }];
    for (const l of LN) lights.push({ x: l[0], y: l[1], r: 480, i: 0.6, bloom: 0.25, color: P.mint });
    const turn = ease.io(remap(s, 3.2, 6.6));
    lights.push({ x: 950, y: 520, r: 1000, i: 0.7 * turn, bloom: 0.2, color: P.bluePale });
    lights.push({ x: 2220, y: 760, r: 800, i: 0.6, bloom: 0, sx: 1.4 });                              // the far town
    E.lightPass(c, W, H, cam, { ambient: 0.88, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen';
    for (const l of LN) C.lanternGlow(c, l[0] + Math.sin(t * 0.5 + l[0]) * 34, l[1] + Math.cos(t * 0.7 + l[0]) * 18, l[2], 0.9);
    { const R = rng(52); for (let i = 0; i < 12; i++) { const x = 1720 + i * 84, h = 150 + R() * 260; for (let y = 930 - h + 16; y < 900; y += 40) for (const dx of [12, 42]) { const r = R(); if (r < 0.8) { c.fillStyle = E.rgba(r < 0.4 ? P.mint : P.lamp, 0.75); c.fillRect(x + dx, y, 16, 22); } } } }
    c.restore();
    // what we are, changing: starlight spreads from the raised hand through both of them
    if (turn > 0) {
      if (!lay || lay.width !== W || lay.height !== H) lay = E.makeLayer(W, H);
      const l = lay.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H);
      const sh = E._shadowScale; l.save(); E.camApply(l, cam, W, H); hillFolk(l, t, T); l.restore();
      l.globalCompositeOperation = 'source-in';
      l.fillStyle = E.lg(l, 0, 0, W, H, [[0, '#0d2260'], [1, '#0b4650']]); l.fillRect(0, 0, W, H);
      l.globalCompositeOperation = 'source-atop';
      const R = rng(606), u = W / 1920;
      for (let i = 0; i < 3000; i++) { const x = R() * W, y = R() * H, r = (1.4 + Math.pow(R(), 3) * 4.2) * u, a = 0.5 + 0.5 * Math.sin(t * (1 + R() * 3) + i); l.fillStyle = `rgba(255,255,255,${0.25 + 0.75 * a})`; E.circle(l, x, y, r); l.fill(); }
      // reveal outward from the hand
      const hx = (F.hand[0] - cam.x) * cam.z * (W / 1920) + W / 2, hy = (F.hand[1] - cam.y) * cam.z * (W / 1920) + H / 2, rad = (40 + 760 * turn) * cam.z * u;
      l.globalCompositeOperation = 'destination-in';
      l.fillStyle = E.rg(l, hx, hy, rad * 0.72, rad, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); l.fillRect(0, 0, W, H);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.6; c.filter = `blur(${14 * u}px) brightness(2.4)`; c.drawImage(lay, 0, 0); c.filter = 'none'; c.globalAlpha = 1; c.drawImage(lay, 0, 0);
      // the edge of the change
      c.restore();
    }
    E.finish(c, W, H, t, { vignette: 0.42, grain: 0.3 });
    C.dip(c, W, H, Math.max(0.6 * pulse(t, T.change - 0.4, T.change + 0.4, 0.35), pulse(t, T.close - 0.4, T.close + 0.4, 0.35)));
  }

  /* =================== the glass, and the question =================== */
  const GL = [1000, 900, 4.6];
  function drawClose(c, t, env) {
    const { W, H, T } = env, u = W / 1920;
    const cam = env.cam || E.drift(E.camKeys(t, [[T.close, { x: 1010, y: 690, z: 1.2 }], [T.ask, { x: 1000, y: 650, z: 1.36 }], [T.ask + 4.6, { x: 1000, y: -760, z: 1 }], [T.end + 9, { x: 1000, y: -800, z: 1 }]]), t, 0.5, 51);
    C.sky(c, W, H, t, [1400, 900 + cam.y * 0.26], 1, 1.25);
    const rise = ease.io(remap(t, T.ask - 0.7, T.ask + 4.4)), star = [1000 + Math.sin(rise * 5) * 30 * (1 - rise), lerp(778, -850, rise)], sr = lerp(10, 30, rise);
    c.save(); E.camApply(c, cam, W, H);
    // a windowsill at night
    C.hill(c, [[-1200, 860], [0, 800], [900, 850], [1900, 790], [3200, 850]], 1000, '#0d1d40', 4);
    E.curve(c, [[-700, -1500], [-250, -1500], [-290, -700], [-240, 100], [-300, 900], [-700, 900]], true, 0.4); E.cut(c, '#2c4278', 10);
    c.strokeStyle = 'rgba(10,20,50,0.25)'; c.lineWidth = 10; for (const x of [-620, -520, -420]) { c.beginPath(); c.moveTo(x, -1500); c.quadraticCurveTo(x + 40, -300, x - 10, 900); c.stroke(); }
    E.rr(c, -900, 900, 3800, 70, 10); E.cut(c, '#3a5088', 10);
    c.fillStyle = 'rgba(200,220,255,0.16)'; c.fillRect(-900, 900, 3800, 8);
    c.fillStyle = '#1c2f5c'; c.fillRect(-900, 970, 3800, 700);
    K.plant(c, 1640, 900, 1.5, t, 7);
    if (rise > 0 && rise < 0.16) C.wish(c, star[0], star[1], sr, t);
    C.glass(c, GL[0], GL[1], GL[2], 0.56, 0);
    if (rise >= 0.16) C.wish(c, star[0], star[1], sr, 0.39 + Math.sin(t * 0.7) * 0.2 * (1 - rise));
    c.restore();
    const lights = [{ x: 1000, y: -1400, r: 3600, i: 0.9, bloom: 0, sx: 1.6 }, { x: 1000, y: 760, r: 700, i: 0.75, bloom: 0.12, color: P.bluePale }, { x: 1000, y: 700, r: 2000, i: 0.3, bloom: 0, sx: 1.5 }];
    if (rise > 0) lights.push({ x: star[0], y: star[1], r: 500, i: 0.8, bloom: 0.3 });
    E.lightPass(c, W, H, cam, { ambient: 0.86, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen';
    // starlight caught in the water
    c.save(); E.path(c, [[GL[0] - 17.5 * GL[2], GL[1] - 32 * GL[2]], [GL[0] + 17.5 * GL[2], GL[1] - 32 * GL[2]], [GL[0] + 15 * GL[2], GL[1] - 2 * GL[2]], [GL[0] - 15 * GL[2], GL[1] - 2 * GL[2]]]); c.clip();
    c.fillStyle = E.lg(c, 0, GL[1] - 150, 0, GL[1], [[0, 'rgba(140,190,255,0.5)'], [1, 'rgba(60,110,220,0.15)']]); c.fillRect(GL[0] - 100, GL[1] - 160, 200, 160);
    { const R = rng(71); for (let i = 0; i < 26; i++) { const x = GL[0] - 70 + R() * 140, y = GL[1] - 140 + R() * 126, a = 0.5 + 0.5 * Math.sin(t * (1.2 + R() * 2.4) + i * 2); c.fillStyle = `rgba(244,250,255,${0.25 + 0.75 * a})`; if (i % 5 === 0) { C.star4(c, x, y, 7 + 4 * a, 0.39); c.fill(); } else { E.circle(c, x, y, 1.6 + 1.8 * a); c.fill(); } } }
    c.restore();
    c.fillStyle = E.rg(c, GL[0], GL[1] - 80, 0, 300, [[0, E.rgba(P.bluePale, 0.22)], [1, E.rgba(P.blue, 0)]]); E.circle(c, GL[0], GL[1] - 80, 300); c.fill();
    if (rise > 0) { C.wishGlow(c, star[0], star[1], sr * 1.4, 1); const tw2 = 0.6 + 0.4 * Math.sin(t * 2.6); c.strokeStyle = E.rgba(P.lampHot, 0.55 * tw2 * rise); c.lineWidth = 3; c.lineCap = 'round'; for (const a of [0, Math.PI / 2]) { c.beginPath(); c.moveTo(star[0] - Math.cos(a) * sr * 3.4, star[1] - Math.sin(a) * sr * 3.4); c.lineTo(star[0] + Math.cos(a) * sr * 3.4, star[1] + Math.sin(a) * sr * 3.4); c.stroke(); } }
    c.restore();
    E.finish(c, W, H, t, { vignette: 0.42, grain: 0.3 });
    // the question, then the title
    const q = win(t, T.ask + 4.1, T.ask + 5.0, T.end - 1.6, T.end - 0.4);
    if (q > 0) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = q; c.shadowColor = 'rgba(2,5,16,0.75)'; c.shadowBlur = 22 * u; C.text(c, 'What do you want?', W / 2, H * 0.69 + (1 - q) * 14 * u, `italic ${132 * u}px Serif`, P.card); c.restore(); }
    const e = win(t, T.end, T.end + 1.2, T.end + 7.4, T.end + 9);
    if (e > 0) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = e; c.shadowColor = 'rgba(2,5,16,0.75)'; c.shadowBlur = 22 * u; C.text(c, 'Desire Factory', W / 2, H * 0.68, `${124 * u}px Serif`, P.card); C.text(c, 'BUDDY-WILLIAMS.COM', W / 2, H * 0.77, `600 ${40 * u}px Sans`, '#ffc98f', 'center', 7 * u); c.restore(); }
    C.dip(c, W, H, Math.max(pulse(t, T.close - 0.4, T.close + 0.4, 0.35), tw(t, T.end + 7.6, T.end + 9.4)));
  }

  Film.add({ id: 'after', a: 0, b: 1e9, draw(c, t, env) { const T = env.T; if (t >= T.clinic && t < T.table) drawWard(c, t, env); else if (t >= T.table && t < T.change) drawTable(c, t, env); else if (t >= T.change && t < T.close) drawHill(c, t, env); else if (t >= T.close) drawClose(c, t, env); } });
})();
