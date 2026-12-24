// The house at night, in cross-section. A want (a glass of water), a walk in the
// dark, a missed step, the same walk again with the mind's guesses showing, and
// the drink. Runs from the opening sky to the moment the camera follows the pipe out.
'use strict';
(() => {
  const { P, tw, remap, clamp, lerp, ease, noise, hash, TAU, rng, pulse } = E;
  const { kf, kfp, mixP, win } = C;

  /* ---------- the set ---------- */
  const GF = 900, UF = 340, CEIL = -190, L = 200, R = 3160, SLAB = 34;
  const ST0 = 1500, RUN = 84, RISE = 56, NST = 10;           // ten drops; the mind remembers nine
  const tread = k => [ST0 + RUN * (k - 0.5), UF + RISE * k];  // centre of tread k (k = 10 is the floor)
  const MISS = [ST0 + RUN * 9.5, UF + RISE * 9];              // where the mind put the floor
  const BEDY = 262, COUNTER = 690, TAP = [3028, 600], SINKX = 3028;
  const G = { GF, UF, L, R, TAP, tread, MISS, kidBed: [2700, 262], window: [2540, 300, 250, 250] };

  /* ---------- the walk: footfalls on the walker's own clock ---------- */
  const feet0 = [[872, UF], [848, UF]];
  const steps = [[1004, UF], [1146, UF], [1288, UF], [1424, UF]];
  for (let k = 1; k <= 9; k++) steps.push(tread(k));
  const lands = [0.62, 1.24, 1.86, 2.48]; for (let k = 0; k < 9; k++) lands.push(3.2 + k * 0.72);
  const REACH0 = lands[12] + 0.06, REACH1 = REACH0 + 0.56, JOLT = REACH1 + 0.34, SETTLE = JOLT + 0.9;
  const KW = 20;                                             // walker time when the walk to the sink begins
  const moves = [[], []];
  (() => {
    const prev = [feet0[0], feet0[1]]; let last = -0.06;
    steps.forEach((p, i) => { const f = i % 2; moves[f].push({ t0: last + 0.06, t1: lands[i], a: prev[f], b: p, lift: p[1] !== prev[f][1] ? 46 : 22 }); prev[f] = p; last = lands[i]; });
    // step 14 is foot 1: the foot reaches for a floor that is one step further down
    moves[1].push({ t0: REACH0, t1: REACH1, a: prev[1], b: MISS, lift: 30 });
    moves[1].push({ t0: REACH1, t1: JOLT, a: MISS, b: [MISS[0], GF], lift: 0, fall: true });
    moves[0].push({ t0: JOLT + 0.12, t1: SETTLE, a: prev[0], b: [2372, GF], lift: 16 });
    // on to the sink
    const on = [[1, 2500], [0, 2640], [1, 2772], [0, 2896], [1, 2872]]; let p = [[2372, GF], [MISS[0], GF]], tt = KW;
    on.forEach(([f, x], i) => { moves[f].push({ t0: tt, t1: tt + 0.6, a: p[f], b: [x, GF], lift: 22 }); p[f] = [x, GF]; tt += 0.6; });
  })();
  const footAt = (f, w) => {
    const m = moves[f]; let k = null; for (const q of m) if (w >= q.t0) k = q;
    if (!k) return { x: feet0[f][0], y: feet0[f][1], by: feet0[f][1], air: 0 };
    if (w >= k.t1) return { x: k.b[0], y: k.b[1], by: k.b[1], air: 0 };
    const s = (w - k.t0) / (k.t1 - k.t0), e = k.fall ? s * s : ease.sine(s), by = lerp(k.a[1], k.b[1], e);
    return { x: lerp(k.a[0], k.b[0], e), y: by - k.lift * Math.sin(Math.PI * s), by, air: Math.sin(Math.PI * s) };
  };
  const railY = x => UF - 208 + clamp((x - ST0) / (RUN * 10)) * RISE * 10;

  // Film time -> walker time. First walk, the rewind, the replay (slowing for the last step), then on.
  const wt = (t, T) => {
    if (t < T.rew) return t - T.walk;
    if (t < T.replay) { const u = remap(t, T.rew, T.replay - 0.35); return lerp(13, 2.3, 0.4 * u + 0.6 * ease.io(u)); }
    const fast = lands[11] - 2.3;                             // up to the eighth tread at full speed
    if (t < T.replay + fast) return 2.3 + (t - T.replay);
    const slow = lands[11] + (t - T.replay - fast) * 0.46;
    if (slow < SETTLE + 0.4) return slow;
    return t < T.sink ? SETTLE + 0.4 : KW + (t - T.sink);
  };
  const joltReplay = T => T.replay + (lands[11] - 2.3) + (JOLT - lands[11]) / 0.46;
  const reachReplay = T => T.replay + (lands[11] - 2.3) + (REACH0 - lands[11]) / 0.46;

  /* ---------- the person ---------- */
  function walkPose(w, t, hold) {
    const a = footAt(0, w), b = footAt(1, w);
    const need = f => f.by - 10 - Math.sqrt(Math.max(0, 203 * 203 - Math.pow(f.x - hx, 2)));
    const hx = (a.x + b.x) / 2 + 12;
    const stumble = kf(w, [[REACH1, 0], [JOLT + 0.06, 1], [JOLT + 0.9, 0.7], [JOLT + 2.3, 0]]);
    let hy = Math.max(need(a), need(b)) + 9 + stumble * 38;
    const onStairs = clamp((hx - (ST0 - 60)) / 120) * (1 - clamp((hx - 2290) / 80));
    const lean = 0.07 + 0.05 * onStairs + 0.31 * stumble + 0.02 * Math.sin(w * 5);
    const sw = (a.x - b.x) / 150;                              // + when the near foot leads
    const sh = [hx + Math.sin(lean) * 128 - 12, hy - Math.cos(lean) * 128 + 14];
    // in the dark the leading hand feels ahead; on the stairs the far hand takes the rail
    let hN = [sh[0] + 34 - sw * 46, sh[1] + 122], hF = [sh[0] + 92 + sw * 20, sh[1] + 58 + 8 * Math.sin(w * 3)];
    if (onStairs > 0) hF = mixP(hF, [hx + 70, railY(hx + 70)], onStairs);
    if (stumble > 0) hN = mixP(hN, [sh[0] + 128, sh[1] + 34], stumble);
    const pose = { hip: [hx, hy], lean, nod: 0.05 + 0.1 * stumble, hunch: 0.2 + 0.3 * stumble, handN: hN, handF: hF, footN: [a.x, a.y], footF: [b.x, b.y],
      footNA: -0.5 * a.air * (a.by === a.y ? 0 : 1) * 0.4, footFA: 0 };
    if (hold) { if (hold.N) pose.handN = mixP(pose.handN, hold.N, hold.uN); if (hold.F) pose.handF = mixP(pose.handF, hold.F, hold.uF); if (hold.holdN) pose.holdN = hold.holdN; if (hold.lean !== undefined) pose.lean = lerp(pose.lean, hold.lean, hold.uN); if (hold.nod !== undefined) pose.nod = hold.nod; }
    return pose;
  }
  const LIE = { hip: [566, 240], lean: -1.5, nod: -0.56, hunch: 0, handN: [640, 236], handF: [628, 240], footN: [776, 252], footF: [770, 256], footNA: -1.35, footFA: -1.35 };
  const SIT = { hip: [566, 240], lean: -0.1, nod: 0.02, hunch: 0.3, handN: [640, 250], handF: [600, 252], footN: [776, 252], footF: [770, 256], footNA: -1.35, footFA: -1.35 };
  const EDGE = { hip: [786, 236], lean: 0.14, nod: 0.06, hunch: 0.35, handN: [800, 250], handF: [770, 250], footN: [872, UF], footF: [848, UF], footNA: 0, footFA: 0 };
  const mixPose = (a, b, u) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? mixP(a[k], b[k], u) : lerp(a[k], b[k], u); return o; };
  function bedPose(t, T) {
    const b = T.bed;
    if (t < b + 1.6) { const p = { ...LIE }; p.handN = [640, 236 - 2 * Math.sin(t * 1.1)]; return p; }
    if (t < b + 3.2) return mixPose(LIE, SIT, ease.io(remap(t, b + 1.6, b + 3.2)));
    if (t < b + 6.6) { const p = { ...SIT }; p.nod = 0.02 - 0.16 * win(t, b + 3.6, b + 4.4, b + 6, b + 6.6); return p; }
    if (t < b + 8.3) return mixPose(SIT, EDGE, ease.io(remap(t, b + 6.6, b + 8.3)));
    const stand = walkPose(0, t);
    return mixPose({ ...EDGE, hunch: 0.35 }, { hip: stand.hip, lean: stand.lean, nod: stand.nod, hunch: stand.hunch, handN: stand.handN, handF: stand.handF, footN: stand.footN, footF: stand.footF, footNA: 0, footFA: 0 }, ease.io(remap(t, b + 8.5, T.walk - 0.2)));
  }
  // The glass in hand, and what the hands do at the sink.
  function sinkAct(t, T) {
    const s = t - T.sink - 3.1;                                // 0 = arrived at the counter
    if (s < 0) return null;
    const grab = tw(s, 0, 0.8), toTap = tw(s, 0.9, 1.6), lift = tw(s, 3.8, 4.6) - tw(s, 6.8, 7.8), down = tw(s, 6.8, 8.0);
    let g = mixP([2990, COUNTER], [TAP[0], COUNTER - 14], toTap);
    const mouth = [2948, 496];
    g = mixP(g, [mouth[0] + 30, mouth[1] + 96], lift);
    if (down > 0) g = mixP(g, [2980, 640], down * (1 - lift));
    const level = clamp(remap(s, 1.9, 3.4)) * (1 - 0.86 * tw(s, 4.5, 6.6));
    const tilt = -0.95 * lift * tw(s, 4.3, 5.0);
    const turn = win(s, 1.3, 1.8, 3.4, 3.9);                   // the other hand works the tap
    return { s, g, level, tilt, grab, lift, running: s > 1.85 && s < 3.45, turn,
      hold: { N: [g[0] - 6, g[1] - 26], uN: grab, F: [3092, 566], uF: turn, lean: 0.06 - 0.16 * lift, nod: -0.22 * lift * tw(s, 4.3, 5.2) } };
  }
  function personPose(t, T) {
    if (t < T.walk) return bedPose(t, T);
    const act = t >= T.sink ? sinkAct(t, T) : null;
    return walkPose(wt(t, T), t, act && act.hold);
  }

  /* ---------- camera ---------- */
  const WIDE = { x: 1680, y: 215, z: 0.5 };
  function camAt(t, T, env) {
    if (env.cam) return env.cam;
    let cam;
    if (t < T.bed) cam = E.camKeys(t, [[0, { x: 1680, y: -2250, z: 0.72 }], [3.5, { x: 1680, y: -2250, z: 0.72 }], [T.bed, { x: 1500, y: 60, z: 0.62 }, ease.io]]);
    else if (t < T.rew) {
      const p = personPose(t - 0.3, T).hip;
      const follow = tw(t, T.walk - 1.2, T.walk + 1.2);
      const base = E.camKeys(t, [[T.bed, { x: 720, y: 80, z: 1.22 }], [T.bed + 3, { x: 700, y: 66, z: 1.34 }], [T.walk - 1.2, { x: 760, y: 70, z: 1.2 }]]);
      cam = { x: lerp(base.x, p[0] + 150, follow), y: lerp(base.y, p[1] - 40, follow), z: lerp(base.z, 1.16, follow) };
      // close on the feet for the step that isn't there
      const near = tw(t, T.walk + JOLT - 2.4, T.walk + JOLT - 0.7) * (1 - tw(t, T.walk + JOLT + 1.7, T.walk + JOLT + 2.8));
      cam.z += 0.5 * near; cam.y += 120 * near; cam.x += 30 * near;
      const j = t - (T.walk + JOLT); if (j > 0 && j < 1) cam.y += 20 * Math.exp(-j * 6) * Math.sin(j * 40);
    } else if (t < T.sink) {
      const jr = joltReplay(T);
      cam = E.camKeys(t, [[T.rew, { x: 2280, y: 760, z: 1.66 }], [T.replay - 0.25, { x: 1640, y: 300, z: 1.0 }], [T.replay + 0.8, { x: 1650, y: 300, z: 1.12 }], [jr - 3.9, { x: 2190, y: 600, z: 1.26 }], [jr - 2.2, { x: 2290, y: 760, z: 1.72 }], [T.card1 - 0.6, { x: 2290, y: 760, z: 1.72 }], [T.card1 + 1.6, { x: 2000, y: 560, z: 0.86 }], [T.sink, { x: 2500, y: 640, z: 1.08 }]]);
      const j = t - jr; if (j > 0 && j < 1) cam.y += 8 * Math.exp(-j * 6) * Math.sin(j * 40);
    } else {
      const s = t - T.sink;
      cam = E.camKeys(t, [[T.sink, { x: 2500, y: 640, z: 1.08 }], [T.sink + 3.2, { x: 2900, y: 600, z: 1.36 }], [T.sink + 6.0, { x: 2930, y: 560, z: 1.5 }], [T.sink + 7.3, { x: 2900, y: 596, z: 1.9 }], [T.wide - 0.8, { x: 2900, y: 596, z: 1.9 }], [T.wide + 1.7, WIDE], [T.pipe, WIDE]]);
    }
    return E.drift(cam, t, 0.7, 5);
  }
  const DRIFT = [0.7, 5];

  /* ---------- drawing the house ---------- */
  const stripe = (c, x, y, w, h, col, gap = 46, lw = 6) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = col; c.lineWidth = lw; for (let k = x + gap / 2; k < x + w; k += gap) { c.beginPath(); c.moveTo(k, y); c.lineTo(k, y + h); c.stroke(); } c.restore(); };
  function backWalls(c, t) {
    // upstairs: bedroom, stairwell, the child's room
    c.fillStyle = '#5a6e9a'; c.fillRect(L, CEIL, 1200, UF - CEIL); stripe(c, L, CEIL, 1200, UF - CEIL, 'rgba(255,255,255,0.045)', 58, 18);
    c.fillStyle = '#4c5f8a'; c.fillRect(1400, CEIL, 940, GF - CEIL);
    c.fillStyle = '#6a79aa'; c.fillRect(2340, CEIL, R - 2340, UF - CEIL);
    // little stars on the child's wallpaper
    { const Rn = rng(9); c.fillStyle = 'rgba(255,240,200,0.2)'; for (let i = 0; i < 26; i++) { C.star4(c, 2380 + Rn() * 740, CEIL + 30 + Rn() * 380, 6 + Rn() * 6, Rn()); c.fill(); } }
    // downstairs: living room, kitchen
    c.fillStyle = '#4a5c86'; c.fillRect(L, UF + SLAB, 1300, GF - UF - SLAB);
    c.fillStyle = '#5c7099'; c.fillRect(2340, UF + SLAB, R - 2340, GF - UF - SLAB);
    // kitchen tiles, lower half
    c.save(); c.beginPath(); c.rect(2340, 560, R - 2340, GF - 560); c.clip(); c.fillStyle = '#6d83ab'; c.fillRect(2340, 560, R - 2340, GF - 560);
    c.strokeStyle = 'rgba(20,34,70,0.25)'; c.lineWidth = 2; for (let x = 2340; x < R; x += 62) { c.beginPath(); c.moveTo(x, 560); c.lineTo(x, GF); c.stroke(); } for (let y = 560; y < GF; y += 62) { c.beginPath(); c.moveTo(2340, y); c.lineTo(R, y); c.stroke(); } c.restore();
    // skirting
    c.fillStyle = 'rgba(12,22,52,0.35)'; c.fillRect(L, UF - 22, 1200, 22); c.fillRect(L, GF - 22, 1300, 22); c.fillRect(2340, UF - 22, R - 2340, 22);
  }
  const nightSky = { top: '#0a1a44', bottom: '#1d4186', stars: 1, sun: 0 };
  function bedroom(c, t) {
    K.window(c, 440, -70, 230, 220, nightSky, t);
    K.frame(c, 980, -40, 110, 140, 4); K.frame(c, 1120, 20, 84, 84, 8);
    K.clock(c, 250, 0, 44, 3.17);
    // wardrobe
    E.rr(c, 1060, 150 - 250 + 80, 250, UF - (150 - 250 + 80) - 4, 6); E.cut(c, '#3d4d76', 8);
    c.strokeStyle = 'rgba(10,18,44,0.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(1185, -6); c.lineTo(1185, UF - 10); c.stroke();
    c.fillStyle = P.brass; E.circle(c, 1170, 170, 6); c.fill(); E.circle(c, 1200, 170, 6); c.fill();
    K.rug(c, 760, UF, 330);
  }
  function bed(c, t, T) {
    // headboard, frame, mattress, pillow
    E.rr(c, 296, 118, 30, UF - 118, 8); E.cut(c, '#33426a', 6);
    E.rr(c, 800, 250, 22, UF - 250, 6); E.cut(c, '#33426a', 5);
    E.rr(c, 318, 286, 492, 34, 6); E.cut(c, '#2b3960', 5);
    E.rr(c, 322, BEDY, 484, 32, 12); E.cut(c, '#dfe6f4', 5);
    E.curve(c, [[336, 262], [344, 226], [408, 216], [470, 226], [478, 262]], true, 0.5); E.cut(c, '#f4f6fb', 4);
  }
  function blanket(c, t, T) {
    const b = T.bed, up = tw(t, b + 1.6, b + 3.2), off = tw(t, b + 6.6, b + 8.2);
    const xl = lerp(lerp(486, 590, up), 664, off), top = lerp(lerp(206, 212, up), 232, off), xr = 812;
    E.curve(c, [[xl, BEDY + 6], [xl + 8, top + 18], [xl + 44, top], [lerp(700, 730, off), top + 4 + 10 * off], [xr - 20, lerp(222, 238, off)], [xr + 6, BEDY + 2], [xr + 8, 304], [xl + 6, 304]], true, 0.45);
    E.cut(c, '#6f8fd0', 6);
    c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 9; for (let x = xl - 40; x < xr + 60; x += 50) { c.beginPath(); c.moveTo(x, top - 30); c.lineTo(x + 46, 320); c.stroke(); } c.restore();
  }
  function kidsRoom(c, t) {
    // a mobile: paper stars and a small rocket
    c.strokeStyle = 'rgba(220,230,255,0.5)'; c.lineWidth = 2;
    const sway = Math.sin(t * 0.7) * 6;
    [[2470, 60, 0], [2530, 120, 1], [2595, 76, 2], [2660, 130, 3]].forEach(([x, len, k]) => {
      const px = x + sway * (0.6 + k * 0.2); c.beginPath(); c.moveTo(x, CEIL); c.lineTo(px, CEIL + len); c.stroke();
      if (k === 1) { c.save(); c.translate(px, CEIL + len + 22); c.rotate(-0.5 + sway * 0.01); E.curve(c, [[0, -26], [11, -6], [11, 16], [-11, 16], [-11, -6]], true, 0.5); E.cut(c, P.paper, 3); c.fillStyle = P.alert; E.path(c, [[-11, 8], [-20, 22], [-11, 18]]); c.fill(); E.path(c, [[11, 8], [20, 22], [11, 18]]); c.fill(); c.fillStyle = P.blue; E.circle(c, 0, -4, 5); c.fill(); c.restore(); }
      else { C.star4(c, px, CEIL + len + 14, 16, 0.4 + k); E.cut(c, P.lamp, 3); }
    });
    K.frame(c, 2850, -20, 120, 100, 12);
    // bed with a sleeping child
    E.rr(c, 3104, 130, 26, UF - 130, 8); E.cut(c, '#33426a', 6);
    E.rr(c, 2640, 290, 480, 30, 6); E.cut(c, '#2b3960', 5);
    E.rr(c, 2644, BEDY + 4, 472, 30, 12); E.cut(c, '#dfe6f4', 5);
    E.curve(c, [[2974, 268], [2982, 236], [3040, 228], [3092, 238], [3098, 268]], true, 0.5); E.cut(c, '#f4f6fb', 4);
    // the child, head on the pillow, facing up
    c.save(); c.translate(3046, 0); c.scale(-1, 1); c.translate(-3046, 0);
    K.figure(c, { hip: [3190, 246], lean: -1.5, nod: -0.56, handN: [3230, 244], handF: [3220, 248], footN: [3330, 256], footF: [3326, 258], footNA: -1.3, footFA: -1.3, scale: 1 }, K.looks.kid, t);
    c.restore();
    E.curve(c, [[2650, 270], [2664, 232], [2760, 222 + 2 * Math.sin(t * 1.2)], [2900, 226 + 2 * Math.sin(t * 1.2)], [2944, 250], [2946, 306], [2650, 306]], true, 0.45); E.cut(c, '#e0b458', 5);
    // night-light on a small table
    E.rr(c, 2520, 250, 90, 12, 4); E.cut(c, '#3d4d76', 4); c.fillStyle = '#2f3d62'; c.fillRect(2556, 262, 14, UF - 262);
    E.curve(c, [[2546, 250], [2540, 214], [2565, 192], [2590, 214], [2584, 250]], true, 0.5); E.cut(c, P.lampHot, 3);
    K.rug(c, 2400, UF, 200);
  }
  function living(c, t) {
    K.window(c, 260, 470, 170, 220, nightSky, t);
    K.bookshelf(c, 1030, 500, 300, GF - 500 - 4, 5, 4);
    // sofa
    E.rr(c, 470, 640, 470, 150, 34); E.cut(c, '#34446e', 7);
    E.rr(c, 440, 720, 530, 130, 30); E.cut(c, '#3d4f7e', 7);
    E.rr(c, 430, 700, 60, 170, 24); E.cut(c, '#465a8c', 5); E.rr(c, 920, 700, 60, 170, 24); E.cut(c, '#465a8c', 5);
    c.fillStyle = '#222e50'; c.fillRect(456, 868, 20, 32); c.fillRect(934, 868, 20, 32);
    // a cat asleep on it
    const br = Math.sin(t * 1.4) * 2;
    E.curve(c, [[600, 722], [612, 690 - br], [660, 676 - br], [716, 688 - br], [730, 722]], true, 0.5); E.cut(c, '#d9d3c6', 4);
    E.circle(c, 612, 706, 19); E.cut(c, '#d9d3c6', 2); E.path(c, [[598, 694], [602, 678], [611, 690]]); c.fillStyle = '#d9d3c6'; c.fill(); E.path(c, [[614, 689], [623, 676], [627, 693]]); c.fill();
    c.strokeStyle = '#d9d3c6'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(726, 716); c.quadraticCurveTo(770, 716 + 6 * Math.sin(t * 0.9), 772, 692 + 10 * Math.sin(t * 0.9)); c.stroke();
    K.plant(c, 350, GF, 1.25, t, 3);
    K.frame(c, 620, 470, 150, 110, 21);
    K.rug(c, 520, GF, 520);
    // floor lamp, off
    c.strokeStyle = '#2a3558'; c.lineWidth = 7; c.beginPath(); c.moveTo(1010, GF); c.lineTo(1010, 560); c.stroke(); E.path(c, [[972, 560], [1048, 560], [1034, 496], [986, 496]]); E.cut(c, '#8f9cc0', 4);
  }
  function kitchen(c, t, T) {
    K.window(c, G.window[0], G.window[1], G.window[2], G.window[3], nightSky, t);
    // shelf with cups and a plant
    E.rr(c, 2390, 470, 130, 12, 3); E.cut(c, '#3d4d76', 4); K.mug(c, 2420, 470, 0.8, '#dfe6f4'); K.mug(c, 2468, 470, 0.8, '#b9c8e6'); K.vine(c, 2508, 480, 120, t, 5);
  }
  function counter(c, t, T, act) {
    // wall cabinet and counter, seen from the side, against the right wall
    E.rr(c, 3030, 350, R - 3030, 150, 6); E.cut(c, '#3d4d76', 7);
    E.rr(c, 2970, COUNTER + 14, R - 2970, GF - COUNTER - 14, 4); E.cut(c, '#3a4a72', 7);
    c.fillStyle = 'rgba(10,18,44,0.35)'; c.fillRect(2970, GF - 26, R - 2970, 26);
    E.rr(c, 2956, COUNTER, R - 2956, 18, 5); E.cut(c, '#cfd8ea', 6);
    // tap
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#c3cbdc'; c.lineWidth = 13;
    c.shadowColor = 'rgba(2,5,16,0.35)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
    c.beginPath(); c.moveTo(3100, COUNTER); c.lineTo(3100, 590); c.quadraticCurveTo(3100, 556, 3066, 556); c.lineTo(3046, 556); c.quadraticCurveTo(TAP[0], 556, TAP[0], 586); c.stroke();
    c.restore();
    c.save(); c.translate(3100, 572); c.rotate(-0.5 * (act ? act.turn : 0)); E.rr(c, -6, -34, 34, 12, 6); c.fillStyle = '#e4e9f2'; c.fill(); c.restore();
    if (act && act.running) {
      const top = 592, bot = act.g[1] - 8 - 46 * act.level;
      c.fillStyle = 'rgba(160,204,255,0.85)'; c.fillRect(TAP[0] - 3.5, top, 7, Math.max(0, bot - top));
      c.fillStyle = 'rgba(240,248,255,0.9)'; c.fillRect(TAP[0] - 1.2 + Math.sin(t * 30) * 1.2, top, 2.2, Math.max(0, bot - top));
    }
  }
  function stairs(c, far) {
    if (far) { // rail and balusters on the far side
      c.save(); c.strokeStyle = '#2c3a60'; c.lineWidth = 6; c.lineCap = 'round';
      for (let k = 0; k <= 9; k++) { const x = ST0 + RUN * k + 20; c.beginPath(); c.moveTo(x, UF + RISE * k); c.lineTo(x, railY(x)); c.stroke(); }
      c.lineWidth = 13; c.strokeStyle = '#3a4a76'; c.beginPath(); c.moveTo(ST0 - 16, UF - 208); c.lineTo(ST0 + RUN * 9 + 60, railY(ST0 + RUN * 9 + 60)); c.stroke();
      c.lineWidth = 16; c.strokeStyle = '#2c3a60'; c.beginPath(); c.moveTo(ST0 + RUN * 9 + 60, railY(ST0 + RUN * 9 + 60) - 6); c.lineTo(ST0 + RUN * 9 + 60, GF); c.stroke();
      c.restore(); return;
    }
    const pts = [[ST0, UF]]; for (let k = 1; k <= NST; k++) { pts.push([ST0 + RUN * (k - 1), UF + RISE * k]); pts.push([ST0 + RUN * k, UF + RISE * k]); }
    pts.push([ST0, GF]); pts.splice(pts.length - 2, 1);
    E.path(c, pts); E.cut(c, '#33426c', 8);
    // treads catch a little light
    c.fillStyle = '#5b6c9a'; for (let k = 1; k <= 9; k++) c.fillRect(ST0 + RUN * (k - 1), UF + RISE * k, RUN + 6, 9);
    // cupboard under the stairs
    E.rr(c, 1560, 640, 150, GF - 640, 4); c.fillStyle = 'rgba(10,18,44,0.3)'; c.fill(); c.fillStyle = P.brass; E.circle(c, 1690, 770, 6); c.fill();
  }
  function shell(c, t) {
    const wall = '#1a2a52', edge = '#23366a';
    // floors
    E.rr(c, L - 30, UF, ST0 - L + 30, SLAB, 3); E.cut(c, edge, 6); E.rr(c, 2340, UF, R - 2340 + 30, SLAB, 3); E.cut(c, edge, 6);
    c.fillStyle = 'rgba(190,210,255,0.12)'; c.fillRect(L, UF, ST0 - L, 4); c.fillRect(2340, UF, R - 2340, 4);
    // partitions (headers only, so people can pass)
    c.fillStyle = edge; c.fillRect(1386, CEIL, 26, 80); c.fillRect(2340, CEIL, 26, 80); c.fillRect(2340, UF + SLAB, 26, 70); c.fillRect(1480, UF + SLAB, 26, 70);
    // outer walls and ceiling
    E.rr(c, L - 34, CEIL - 30, 34, GF - CEIL + 30, 3); E.cut(c, wall, 8); E.rr(c, R, CEIL - 30, 34, GF - CEIL + 30, 3); E.cut(c, wall, 8);
    E.rr(c, L - 34, CEIL - 34, R - L + 68, 34, 3); E.cut(c, wall, 8);
    // roof and chimney
    c.fillStyle = '#152445'; c.fillRect(2520, CEIL - 470, 120, 300);
    E.path(c, [[L - 130, CEIL - 30], [1680, CEIL - 470], [R + 130, CEIL - 30]]); E.cut(c, '#1c2d58', 10);
    c.save(); E.path(c, [[L - 130, CEIL - 30], [1680, CEIL - 470], [R + 130, CEIL - 30]]); c.clip(); c.strokeStyle = 'rgba(120,150,220,0.1)'; c.lineWidth = 3;
    for (let y = CEIL - 440; y < CEIL - 30; y += 44) { c.beginPath(); c.moveTo(L - 140, y); c.lineTo(R + 140, y); c.stroke(); } c.restore();
    c.fillStyle = '#1c2d58'; c.fillRect(2506, CEIL - 486, 148, 22);
  }
  function ground(c, t) {
    C.hill(c, [[-3200, 780], [-1800, 640], [-600, 760], [400, 700], [1600, 790], [2800, 720], [4200, 800], [6000, 700], [8000, 790], [10400, 720]], 1300, '#0f2148', 0);
    C.hill(c, [[-3200, GF + 6], [-800, GF - 26], [L - 300, GF + 2], [R + 300, GF + 2], [5200, GF + 4], [10400, GF + 4]], 2400, '#10203f', 10);
    c.fillStyle = '#0b1832'; c.fillRect(L - 60, GF, R - L + 120, 60);
    // the tree by the house
    c.fillStyle = '#16284e'; c.fillRect(-260, 520, 44, 390); E.circle(c, -238, 420, 220); E.cut(c, '#13254c', 10); E.circle(c, -120, 520, 150); E.cut(c, '#16294f', 8); E.circle(c, -370, 530, 150); E.cut(c, '#11224a', 8);
  }

  /* ---------- what the mind sees ---------- */
  // Each tread lights a step before the foot arrives. The last one lights a floor that is not there.
  function mindOverlay(c, t, T) {
    if (t < T.replay - 0.3 || t > T.card1 + 5) return;
    const on = win(t, T.replay - 0.3, T.replay + 0.5, T.card1 + 3.4, T.card1 + 5), jr = joltReplay(T), rr = reachReplay(T);
    const filmAt = w => (w <= lands[11] ? T.replay + (w - 2.3) : T.replay + (lands[11] - 2.3) + (w - lands[11]) / 0.46);
    c.save(); c.globalAlpha = on;
    // the mind's drawing of the stairs: a thin pale line, nine drops
    c.strokeStyle = E.rgba(P.bluePale, 0.6); c.lineWidth = 4; c.setLineDash([10, 9]); c.beginPath(); c.moveTo(1380, UF - 4);
    c.lineTo(ST0, UF - 4); for (let k = 1; k <= 9; k++) { c.lineTo(ST0 + RUN * (k - 1), UF + RISE * k - 4); c.lineTo(ST0 + RUN * k, UF + RISE * k - 4); }
    const fix = ease.io(remap(t, T.fix, T.fix + 1.3)), fy = lerp(MISS[1], GF, fix) - 4;
    c.stroke(); c.setLineDash([]);
    for (let i = 4; i < 13; i++) {
      const p = steps[i], ft = filmAt(lands[i]), u = tw(t, ft - 0.8, ft - 0.25), done = remap(t, ft, ft + 0.5);
      if (u <= 0) continue;
      const a = u * (1 - 0.72 * done);
      c.fillStyle = E.rgba(P.bluePale, 0.9 * a); E.rr(c, p[0] - RUN / 2, p[1] - 11, RUN, 15, 5); c.fill();
      c.fillStyle = E.rg(c, p[0], p[1], 0, 110, [[0, E.rgba(P.blue, 0.6 * a)], [1, E.rgba(P.blue, 0)]]); c.save(); c.translate(p[0], p[1]); c.scale(1, 0.4); E.circle(c, 0, 0, 110); c.fill(); c.restore();
    }
    // the tenth guess: a floor, one step too high
    const u = tw(t, rr - 0.7, rr + 0.1); if (u > 0) {
      const wrong = clamp(remap(t, jr - 0.12, jr + 0.1)) * (1 - fix), col = E.mixHex(P.bluePale, '#ff7a5c', wrong), a = u * (0.8 + 0.2 * Math.sin(t * 9) * wrong);
      const shake = wrong * (1 - fix) * Math.sin(t * 46) * 3 * Math.exp(-(t - jr) * 2.2);
      c.fillStyle = E.rgba(col, 0.9 * a); E.rr(c, ST0 + RUN * 9 + shake, fy - 7, 2372 + 150 - ST0 - RUN * 9, 15, 5); c.fill();
      c.fillStyle = E.rg(c, MISS[0] + 60, fy, 0, 230, [[0, E.rgba(E.mixHex(P.blue, '#ff5a3c', wrong), 0.42 * a)], [1, E.rgba(P.blue, 0)]]); c.save(); c.translate(MISS[0] + 60, fy); c.scale(1, 0.3); E.circle(c, 0, 0, 230); c.fill(); c.restore();
      // the gap between the guess and the world
      if (wrong > 0.05) { c.strokeStyle = E.rgba('#ff9a80', 0.8 * wrong); c.lineWidth = 3; c.setLineDash([5, 7]); c.beginPath(); c.moveTo(MISS[0] - 62, fy + 8); c.lineTo(MISS[0] - 62, GF - 6); c.stroke(); c.setLineDash([]); }
      const ok = remap(t, T.fix + 1.2, T.fix + 2.2); if (ok > 0 && ok < 1) { c.strokeStyle = E.rgba(P.bluePale, 0.8 * (1 - ok)); c.lineWidth = 5; E.circle(c, MISS[0], GF, 20 + 120 * ok); c.save(); c.translate(MISS[0], GF); c.scale(1, 0.4); c.translate(-MISS[0], -GF); c.stroke(); c.restore(); }
    }
    c.restore();
  }

  /* ---------- the way across, from what was to what was wanted ---------- */
  const ROUTE = [[590, 150], [700, 200], [872, UF - 14]].concat(steps.map(p => [p[0], p[1] - 14]), [[MISS[0], GF - 14], [2500, GF - 14], [2772, GF - 14], [2880, GF - 14], [2950, 660]]);
  const RL = [0]; for (let i = 1; i < ROUTE.length; i++) RL.push(RL[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
  const routeAt = u => { const d = clamp(u) * RL[RL.length - 1]; let i = 1; while (i < RL.length - 1 && RL[i] < d) i++; return mixP(ROUTE[i - 1], ROUTE[i], (d - RL[i - 1]) / (RL[i] - RL[i - 1] || 1)); };
  function routeOverlay(c, t, T) {
    const out = 1 - tw(t, T.pipe - 0.8, T.pipe + 0.6), la = tw(t, T.wide + 0.7, T.wide + 1.5) * out, lb = tw(t, T.wide + 2.3, T.wide + 3.1) * out;
    if (la <= 0) return;
    const u = ease.io(remap(t, T.path, T.path + 3.4));
    c.save(); c.globalAlpha = out;
    if (u > 0) {
      const n = Math.floor(u * 150);
      for (let i = 0; i <= n; i++) { const p = routeAt(i / 150), k = i / 150; c.fillStyle = E.mixHex('#9cc0ff', '#ffd08a', k); E.circle(c, p[0], p[1], 6.5); c.fill(); }
      const h = routeAt(u); C.wishGlow(c, h[0], h[1], 26, 1); c.fillStyle = P.lampHot; C.star4(c, h[0], h[1], 34, 0.39 + t); c.fill();
    }
    c.shadowColor = 'rgba(2,5,16,0.95)'; c.shadowBlur = 22;
    c.globalAlpha = la; C.text(c, 'as it was', 600, -96, 'italic 150px Serif', '#dbe7ff');
    c.globalAlpha = lb; C.text(c, 'as you wanted it', 2700, 1066, 'italic 150px Serif', '#ffe2b0');
    c.restore();
  }

  /* ---------- the want: a thought, a glass ---------- */
  function thought(c, t, T) {
    const b = T.bed, k = ease.outBack(remap(t, b + 3.5, b + 4.1)) * (1 - tw(t, b + 6.9, b + 7.5));
    if (k <= 0) return;
    const x = 760, y = -20;
    c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y);
    c.fillStyle = P.card; [[650, 110, 9], [676, 82, 14]].forEach(q => { E.circle(c, q[0], q[1], q[2]); E.cut(c, P.card, 3); });
    c.beginPath(); for (const q of [[700, 0, 62], [770, -24, 74], [836, 4, 60], [780, 30, 66], [716, 28, 56]]) { c.moveTo(q[0] + q[2], q[1]); c.arc(q[0], q[1], q[2], 0, TAU); }
    E.cut(c, P.card, 7);
    C.glass(c, 768, 44, 1.25, 0.72 + 0.04 * Math.sin(t * 2));
    c.restore();
  }

  // Where the want is: born from the thought, a little ahead of you all the way, and into the glass when it is full.
  function wantAt(t, T) {
    const b = T.bed; if (t < b + 6.7) return null;
    const born = tw(t, b + 6.7, b + 7.5), q = personPose(t - 0.3, T).hip, bob = Math.sin(t * 2.1) * 9;
    let x = lerp(770, q[0] + 96, tw(t, b + 7.4, b + 9.2)), y = lerp(8, q[1] - 300, tw(t, b + 7.4, b + 9.2)) + bob, r = 24 * born, a = 1;
    const act = t >= T.sink ? sinkAct(t, T) : null;
    if (act) { const u = ease.io(remap(act.s, 3.1, 3.9)); if (u >= 1) return null; x = lerp(x, act.g[0], u); y = lerp(y, act.g[1] - 30, u); r *= 1 - 0.6 * u; }
    return { x, y, r, a };
  }
  function wantGlow(c, t, T) {
    const w = wantAt(t, T); if (w) C.wishGlow(c, w.x, w.y, w.r * 1.1, 0.9 * w.a);
    const act = t >= T.sink ? sinkAct(t, T) : null;
    if (act) { // what was wanted, now is: the water takes the star's light
      const u = remap(act.s, 3.6, 5.2); if (u > 0 && u < 1) { c.fillStyle = E.rg(c, act.g[0], act.g[1] - 30, 0, 130, [[0, E.rgba(P.lampHot, 0.8 * (1 - u))], [1, E.rgba(P.amber, 0)]]); E.circle(c, act.g[0], act.g[1] - 30, 130); c.fill(); }
    }
  }

  /* ---------- the world (camera already applied), its lights, and one frame ---------- */
  function world(c, t, T, cam) {
    const act = t >= T.sink ? sinkAct(t, T) : null;
    ground(c, t);
    if (window.Town) Town.streets(c, t, T, cam);
    if (cam.z <= 0.2) { shell(c, t); return; }
    backWalls(c, t); bedroom(c, t); kidsRoom(c, t); living(c, t); kitchen(c, t, T);
    stairs(c, true); stairs(c, false);
    bed(c, t, T);
    // the self you were a moment ago: thirsty, on the edge of the bed
    const ghost = win(t, T.wide + 0.6, T.wide + 1.5, T.pipe - 0.8, T.pipe + 0.4);
    if (ghost > 0) { c.save(); c.globalAlpha = 0.68 * ghost; K.figure(c, SIT, C.tint(K.looks.you, { top: '#b9d2ff', topShade: '#9cb9ee', sleeve: '#b9d2ff', legs: '#9cb9ee', legsShade: '#86a5de', skin: '#cfe0ff', skinShade: '#b4cbf4', hair: '#8fa9dc', shoe: '#b4cbf4' }), t); c.restore(); }
    const pose = personPose(t, T), inBed = t < T.bed + 8.3;
    if (inBed) { K.figure(c, pose, K.looks.you, t); blanket(c, t, T); counter(c, t, T, null); C.glass(c, 2990, COUNTER, 1, 0); }
    else {
      blanket(c, t, T); counter(c, t, T, act);
      if (!act || act.grab < 0.5) C.glass(c, 2990, COUNTER, 1, 0);
      K.figure(c, pose, K.looks.you, t);
      if (act && act.grab >= 0.5) C.glass(c, act.g[0], act.g[1], 1, act.level, act.tilt);
    }
    thought(c, t, T);
    { const w = wantAt(t, T); if (w) { c.save(); c.globalAlpha = w.a; C.wish(c, w.x, w.y, w.r, 0.39 + Math.sin(t * 1.1) * 0.25); c.restore(); } }
    shell(c, t);
  }
  function addLights(lights, t, T) {
    const p = personPose(t, T).hip, act = t >= T.sink ? sinkAct(t, T) : null;
    lights.push({ x: 560, y: 120, r: 520, i: 0.5, color: P.bluePale, bloom: 0.25 });                 // bedroom window
    lights.push({ x: 2660, y: 520, r: 560, i: 0.62, color: P.bluePale, bloom: 0.28 });               // kitchen window
    lights.push({ x: 350, y: 640, r: 420, i: 0.4, color: P.bluePale, bloom: 0.2 });                  // living room window
    lights.push({ x: 2565, y: 215, r: 330, i: 0.85, bloom: 0.75 });                                  // night-light
    lights.push({ x: p[0] + 30, y: p[1] - 70, r: 560, i: 0.78, bloom: 0, sy: 1.2 });
    lights.push({ x: 1680, y: 360, r: 2500, i: 0.24, bloom: 0, sx: 1.2 });                           // enough to read every room
    lights.push({ x: 2300, y: 820, r: 420, i: 0.45, bloom: 0, color: P.bluePale });                 // the foot of the stairs                 // a little light that stays with you
    const reveal = Math.max(win(t, T.replay - 0.2, T.replay + 0.8, T.card1 + 3, T.card1 + 5) * 0.4, win(t, T.wide, T.wide + 2.4, T.pipe + 6, T.pipe + 9) * 0.5);
    if (reveal > 0) lights.push({ x: 1680, y: 300, r: 2600, i: reveal, bloom: 0 });
    if (t < T.bed + 1) lights.push({ x: 1680, y: 300, r: 2600, i: 0.32 * (1 - tw(t, T.bed - 0.4, T.bed + 1)), bloom: 0 });
    if (act) lights.push({ x: 2960, y: 560, r: 330, i: 0.45 * tw(act.s, 0, 1.5), bloom: 0.1, color: P.bluePale });
  }
  function draw(c, t, env) {
    const { W, H, T } = env, cam = camAt(t, T, env);
    C.sky(c, W, H, t, [1400 + cam.x * 0.03, 760 + cam.y * 0.07], 1, 1);
    c.save(); E.camApply(c, cam, W, H);
    world(c, t, T, cam);
    c.restore();
    const lights = [{ x: 1680, y: -2600, r: 3600, i: 0.82, bloom: 0, sy: 0.8 }];                     // the sky itself is never dimmed
    addLights(lights, t, T);
    E.lightPass(c, W, H, cam, { ambient: 0.86, tint: '#06102c', lights });
    c.save(); E.camApply(c, cam, W, H); c.globalCompositeOperation = 'screen';
    mindOverlay(c, t, T); routeOverlay(c, t, T); wantGlow(c, t, T);
    c.restore();
    E.finish(c, W, H, t, { vignette: 0.42, grain: 0.3 });

    // the film's name, in the sky, while the opening line is spoken
    const ti = win(t, 6.6, 7.8, 10.0, 11.0);
    if (ti > 0) { const u = W / 1920; c.save(); c.globalAlpha = ti; c.shadowColor = 'rgba(2,5,16,0.7)'; c.shadowBlur = 22 * u; C.text(c, 'Desire Factory', W / 2, H * 0.46, `italic ${150 * u}px Serif`, P.card); c.restore(); }
    // rewind mark
    const rw = win(t, T.rew, T.rew + 0.25, T.replay - 0.45, T.replay - 0.1);
    if (rw > 0) { const u = W / 1920, k = 2.1 * u, cx = W / 2 - 54 * k, cy = H * 0.2; c.save(); c.globalAlpha = 0.9 * rw; c.shadowColor = 'rgba(2,5,16,0.8)'; c.shadowBlur = 20 * u; c.fillStyle = P.card; for (const dx of [0, 62]) { E.path(c, [[cx + (dx + 46) * k, cy - 36 * k], [cx + dx * k, cy], [cx + (dx + 46) * k, cy + 36 * k]]); c.fill(); } c.restore(); }
    C.card(c, W, H, win(t, T.card1, T.card1 + 0.8, T.card1 + 3.9, T.card1 + 4.7), 'Idea 1 · What intelligence is', 'Prediction');
    C.card(c, W, H, win(t, T.card2, T.card2 + 0.8, T.card2 + 4.6, T.card2 + 5.4), 'Idea 2 · What intelligence is for', 'Shaping reality');
    C.dip(c, W, H, Math.max(1 - tw(t, 0, 1.6), pulse(t, T.bed - 0.35, T.bed + 0.35, 0.3)));
  }

  Film.add({ id: 'home', a: 0, b: 1e9, draw(c, t, env) { if (t < env.T.pipe) draw(c, t, env); } });
  window.Home = { G, camAt, personPose, WIDE, world, addLights, routeOverlay, sinkAct };
})();
