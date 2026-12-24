// Art kit: paper-cut props and the figure rig. All side-on, like a lamplit diorama.
'use strict';
(() => {
  const { P, TAU, clamp, lerp, hash, noise, rng } = E;
  const K = {};

  /* ================= FIGURE =================
     Side view, facing +x. Mirror with look.flip. Standing height about 420 units.
     pose = { hip:[x,y], lean, head (tilt), nod (head forward offset),
              handN:[x,y], handF:[x,y]  (near / far hand targets, world coords),
              footN:[x,y], footF:[x,y], footNA, footFA (foot angles),
              elbowN, elbowF, kneeN, kneeF (bend side, +1/-1), holdN/holdF: fn drawn in hand }      */
  const D = { torso: 128, neck: 16, headR: 31, upper: 70, fore: 64, thigh: 104, shin: 104 };
  K.DIM = D;

  K.looks = {
    dev: { skin: P.skin, skinShade: P.skinShade, hair: P.hair, hairStyle: 'curls', top: '#514843', topShade: '#3d3531', sleeve: '#514843', legs: '#3a302a', legsShade: '#2b2420', shoe: '#1f1612', build: 1.0, headScale: 1.12 },
    devOut: { skin: P.skin, skinShade: P.skinShade, hair: P.hair, hairStyle: 'curls', top: '#b9853a', topShade: '#96682a', sleeve: '#b9853a', legs: '#4a4038', legsShade: '#3a322c', shoe: P.paperDim, build: 1.0, skates: true, tee: P.paper, headScale: 1.12 },
    partner: { skin: P.skin2, skinShade: P.skin2Shade, hair: P.hair2, hairStyle: 'long', top: P.sweater, topShade: P.sweaterShade, sleeve: P.sweater, legs: P.denim, legsShade: P.denimShade, shoe: '#2a1a14', build: 0.93, headScale: 1.12 },
    partnerOut: { skin: P.skin2, skinShade: P.skin2Shade, hair: P.hair2, hairStyle: 'long', top: P.sweater, topShade: P.sweaterShade, sleeve: P.sweater, legs: P.denim, legsShade: P.denimShade, shoe: P.paper, build: 0.93, skates: true, headScale: 1.12 },
  };

  function limb(c, ax, ay, jx, jy, bx, by, w1, w2, col, depth = 3) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col;
    c.shadowColor = 'rgba(2,5,16,0.3)'; c.shadowBlur = depth * 1.6; c.shadowOffsetY = depth * 0.7 * E._shadowScale; c.shadowOffsetX = depth * 0.3 * E._shadowScale;
    c.lineWidth = w1; c.beginPath(); c.moveTo(ax, ay); c.lineTo(jx, jy); c.stroke();
    c.shadowColor = 'transparent';
    c.lineWidth = w2; c.beginPath(); c.moveTo(jx, jy); c.lineTo(bx, by); c.stroke();
    // blend the joint
    c.lineWidth = (w1 + w2) / 2; c.beginPath(); c.moveTo(lerp(ax, jx, 0.8), lerp(ay, jy, 0.8)); c.lineTo(lerp(jx, bx, 0.25), lerp(jy, by, 0.25)); c.stroke();
    c.restore();
  }
  function hand(c, x, y, ang, col, s) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = col;
    c.beginPath(); c.ellipse(7 * s, 0, 13 * s, 9.5 * s, 0, 0, TAU); c.fill(); c.restore();
  }
  function shoe(c, x, y, ang, look, s, far) {
    c.save(); c.translate(x, y); c.rotate(ang || 0);
    const col = far ? E.shade(look.shoe, -0.25) : look.shoe;
    if (look.skates) {
      // quad roller skate: boot, plate, two wheels visible side-on
      E.curve(c, [[-20 * s, -30 * s], [-22 * s, -4 * s], [-18 * s, 6 * s], [34 * s, 6 * s], [40 * s, -2 * s], [30 * s, -10 * s], [10 * s, -14 * s], [6 * s, -32 * s]], true, 0.45); E.cut(c, col, 3);
      c.fillStyle = E.shade(col, -0.35); c.fillRect(-20 * s, 5 * s, 56 * s, 5 * s);
      const spin = look.spin || 0;
      for (const wx of [-10, 26]) {
        E.circle(c, wx * s, 18 * s, 11 * s); E.cut(c, far ? '#a96a22' : P.amber, 2);
        E.circle(c, wx * s, 18 * s, 4 * s); c.fillStyle = P.walnutDeep; c.fill();
        c.strokeStyle = 'rgba(60,30,10,0.55)'; c.lineWidth = 2 * s; c.beginPath();
        for (let k = 0; k < 3; k++) { const a = spin + k * TAU / 3; c.moveTo(wx * s + Math.cos(a) * 4 * s, 18 * s + Math.sin(a) * 4 * s); c.lineTo(wx * s + Math.cos(a) * 10 * s, 18 * s + Math.sin(a) * 10 * s); } c.stroke();
      }
      c.fillStyle = P.alert; E.circle(c, 40 * s, 12 * s, 5 * s); c.fill(); // toe stop
    } else {
      E.curve(c, [[-16 * s, -12 * s], [-18 * s, 4 * s], [-10 * s, 8 * s], [34 * s, 8 * s], [40 * s, 2 * s], [30 * s, -6 * s], [8 * s, -12 * s]], true, 0.45); E.cut(c, col, 3);
    }
    c.restore();
  }
  function hair(c, look, r, t, sway) {
    c.save();
    const col = look.hair;
    if (look.hairStyle === 'curls') {
      // a cap of overlapping curls: top and back of the head, short at the nape
      const R = rng(7);
      const pts = [];
      for (let i = 0; i < 15; i++) { const a = lerp(-0.25 * Math.PI, -1.28 * Math.PI, i / 14); pts.push([Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.93, r * (0.31 + R() * 0.12)]); }
      for (let i = 0; i < 9; i++) { const a = lerp(-0.35 * Math.PI, -1.15 * Math.PI, i / 8); pts.push([Math.cos(a) * r * 0.5 - r * 0.12, Math.sin(a) * r * 0.55 - r * 0.1, r * 0.4]); }
      c.beginPath(); for (const p of pts) { c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, TAU); }
      E.cut(c, col, 3);
      // forelock
      c.beginPath(); c.arc(r * 0.62, -r * 0.62, r * 0.3, 0, TAU); c.fillStyle = col; c.fill();
    } else {
      // long hair: crown, then a soft mass falling behind the shoulder, swaying
      const s = sway || 0;
      E.curve(c, [[r * 0.78, -r * 0.42], [r * 0.3, -r * 1.08], [-r * 0.55, -r * 1.02], [-r * 1.12, -r * 0.3], [-r * 1.2 - s * 10, r * 0.75], [-r * 1.38 - s * 26, r * 1.75], [-r * 0.82 - s * 22, r * 2.05], [-r * 0.3 - s * 8, r * 1.2], [-r * 0.28, r * 0.25], [r * 0.12, -r * 0.42], [r * 0.52, -r * 0.5]], true, 0.5);
      E.cut(c, col, 3);
    }
    c.restore();
  }
  K.hairBack = (c, look, hx, hy, ang, r, sway) => { }; // reserved

  K.figure = (c, pose, look, t = 0) => {
    const s = (pose.scale || 1), b = look.build || 1;
    c.save(); c.translate(pose.hip[0], pose.hip[1]); if (look.flip || pose.flip) c.scale(-1, 1);
    const fx = (look.flip || pose.flip) ? -1 : 1;
    const loc = p => [(p[0] - pose.hip[0]) * fx, p[1] - pose.hip[1]];
    c.scale(s, s);
    const U = p => { const q = loc(p); return [q[0] / s, q[1] / s]; };
    const lean = pose.lean || 0;
    const tl = D.torso * b;
    // spine: hip (0,0) to shoulder, with a little curve for a hunch
    const sh = [Math.sin(lean) * tl, -Math.cos(lean) * tl];
    const hunch = pose.hunch || 0;
    const mid = [sh[0] * 0.5 - Math.cos(lean) * hunch * 16, sh[1] * 0.5 - Math.sin(lean) * hunch * 16];
    const neckA = lean * 0.6 + (pose.nod || 0);
    const nk = [sh[0] + Math.sin(neckA) * D.neck * 0.6, sh[1] - Math.cos(neckA) * D.neck * 0.6 - 6];
    const hr = D.headR * b * (look.headScale || 1);
    const hc = [nk[0] + Math.sin(neckA) * hr * 0.95 + 4, nk[1] - Math.cos(neckA) * hr * 0.95];
    const shoulder = [sh[0] - Math.sin(lean) * 14, sh[1] + Math.cos(lean) * 14];

    const arm = (target, bend, far, hold) => {
      if (!target) return;
      const tg = U(target), k = E.ik(shoulder[0], shoulder[1], tg[0], tg[1], D.upper * b, D.fore * b, bend);
      const col = far ? look.topShade : look.sleeve;
      limb(c, shoulder[0], shoulder[1], k.jx, k.jy, k.ex, k.ey, 25 * b, 20 * b, col, far ? 0 : 3);
      const ang = Math.atan2(k.ey - k.jy, k.ex - k.jx);
      if (hold && hold.behind) { c.save(); c.translate(k.ex, k.ey); hold.draw(c, ang); c.restore(); }
      hand(c, k.ex, k.ey, ang, far ? look.skinShade : look.skin, b);
      if (hold && !hold.behind) { c.save(); c.translate(k.ex, k.ey); hold.draw(c, ang); c.restore(); }
    };
    const leg = (target, bend, far, footA) => {
      if (!target) return;
      const tg = U(target), ankle = [tg[0], tg[1] - (look.skates ? 34 : 10)];
      const k = E.ik(0, 0, ankle[0], ankle[1], D.thigh * b, D.shin * b, bend);
      const col = far ? look.legsShade : look.legs;
      limb(c, 0, 0, k.jx, k.jy, k.ex, k.ey, 38 * b, 29 * b, col, far ? 0 : 3);
      shoe(c, tg[0], tg[1] - (look.skates ? 29 : 8), footA || 0, look, b, far);
    };

    // far side first
    leg(pose.footF, pose.kneeF === undefined ? -1 : pose.kneeF, true, pose.footFA);
    arm(pose.handF, pose.elbowF === undefined ? 1 : pose.elbowF, true, pose.holdF);
    leg(pose.footN, pose.kneeN === undefined ? -1 : pose.kneeN, false, pose.footNA);

    // torso: a soft bean from hip to shoulders
    const nx = Math.cos(lean), ny = Math.sin(lean); // across-body normal (pointing forward)
    const W1 = 30 * b, W2 = 34 * b, back = 1 + hunch * 0.25;
    const T = [
      [-nx * W1 * 0.95, -ny * W1 * 0.95 + 8], [nx * W1 * 0.2, ny * W1 + 16], [nx * W1, ny * W1 + 2],
      [mid[0] + nx * W2 * 0.92, mid[1] + ny * W2], [sh[0] + nx * W2 * 0.78, sh[1] + ny * W2 * 0.8 + 6],
      [sh[0] + nx * 8, sh[1] - 12], [sh[0] - nx * W2 * 0.75, sh[1] - ny * W2 * 0.8 + 2],
      [mid[0] - nx * W2 * 1.02 * back, mid[1] - ny * W2 * back],
    ];
    E.curve(c, T, true, 0.5); E.cut(c, look.top, 4);
    if (look.tee) { // open overshirt showing a tee
      c.save(); E.curve(c, T, true, 0.5); c.clip();
      c.fillStyle = look.tee; c.beginPath(); c.moveTo(sh[0] + nx * 40, sh[1] - 30); c.lineTo(sh[0] + nx * 6, sh[1] - 10); c.lineTo(nx * 14, 30); c.lineTo(nx * 60, 30); c.closePath(); c.fill(); c.restore();
    }
    // neck
    c.save(); c.lineCap = 'round'; c.strokeStyle = look.skinShade; c.lineWidth = 19 * b; c.beginPath(); c.moveTo(sh[0] + nx * 2, sh[1] - 4); c.lineTo(nk[0] + 2, nk[1] - 6); c.stroke(); c.restore();
    // head
    const ha = neckA + (pose.head || 0);
    c.save(); c.translate(hc[0], hc[1]); c.rotate(ha);
    if (look.hairStyle === 'long') hair(c, look, hr, t, pose.sway);
    // skull + face: a slightly egg-shaped profile with brow, nose and chin, no features
    E.curve(c, [[-hr * 0.9, -hr * 0.1], [-hr * 0.6, -hr * 0.88], [hr * 0.25, -hr * 1.0], [hr * 0.86, -hr * 0.52], [hr * 0.9, -hr * 0.1], [hr * 1.1, hr * 0.2], [hr * 0.88, hr * 0.34], [hr * 0.86, hr * 0.62], [hr * 0.56, hr * 0.98], [-hr * 0.1, hr * 0.92], [-hr * 0.72, hr * 0.55]], true, 0.5);
    E.cut(c, look.skin, 3);
    // cheek shade + ear
    c.fillStyle = E.rgba(look.skinShade, 0.55); c.beginPath(); c.ellipse(-hr * 0.12, hr * 0.12, hr * 0.17, hr * 0.24, 0.2, 0, TAU); c.fill();
    if (look.hairStyle === 'curls') hair(c, look, hr, t, 0);
    else { c.fillStyle = look.hair; E.curve(c, [[hr * 0.8, -hr * 0.45], [hr * 0.3, -hr * 1.08], [-hr * 0.55, -hr * 1.02], [-hr * 1.0, -hr * 0.2], [-hr * 0.5, hr * 0.5], [-hr * 0.2, -hr * 0.1], [hr * 0.3, -hr * 0.5]], true, 0.5); c.fill(); }
    c.restore();
    // near arm on top
    arm(pose.handN, pose.elbowN === undefined ? 1 : pose.elbowN, false, pose.holdN);
    c.restore();
    return { head: [pose.hip[0] + hc[0] * s * fx, pose.hip[1] + hc[1] * s], shoulder: [pose.hip[0] + shoulder[0] * s * fx, pose.hip[1] + shoulder[1] * s] };
  };

  /* ================= PROPS ================= */
  K.mug = (c, x, y, s = 1, col = P.paperWarm) => { // y = base
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.arc(17, -20, 11, -1.2, 1.2); c.stroke();
    E.rr(c, -15, -40, 30, 40, 5); E.cut(c, col, 3);
    c.fillStyle = 'rgba(80,40,10,0.18)'; c.fillRect(-15, -40, 8, 40);
    c.restore();
  };
  K.steam = (c, x, y, t, amount = 1, s = 1) => {
    if (amount <= 0.01) return;
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = t * 0.55 + i * 0.37, life = ph % 1, ox = (i - 1) * 20 * s;
      c.strokeStyle = E.rgba(P.paper, 0.5 * amount * Math.sin(life * Math.PI));
      c.lineWidth = 7 * s; c.beginPath();
      for (let k = 0; k <= 12; k++) { const u = k / 12, yy = y - (life * 70 + u * 70) * s, xx = x + ox + Math.sin(u * 5 + t * 1.6 + i * 2) * 11 * s * (0.4 + u); k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
      c.stroke();
    }
    c.restore();
  };
  K.bowl = (c, x, y, s = 1, full = 1) => { // y = table surface
    c.save(); c.translate(x, y); c.scale(s, s);
    if (full > 0) { // pasta heap
      c.beginPath(); c.ellipse(0, -30, 44, 15 * full + 3, 0, Math.PI, TAU); E.cut(c, '#e0a04a', 0);
      c.fillStyle = P.ember; for (let i = 0; i < 5; i++) { E.circle(c, -26 + i * 13, -36 - (i % 2) * 6 * full, 5); c.fill(); }
      c.fillStyle = P.sage; E.circle(c, 4, -44 * full - 2, 4); c.fill();
    }
    c.beginPath(); c.moveTo(-54, -32); c.quadraticCurveTo(-46, 0, -20, 0); c.lineTo(20, 0); c.quadraticCurveTo(46, 0, 54, -32); c.closePath(); E.cut(c, P.paper, 4);
    c.fillStyle = 'rgba(120,70,30,0.16)'; c.beginPath(); c.moveTo(-54, -32); c.quadraticCurveTo(-46, 0, -20, 0); c.lineTo(-4, 0); c.quadraticCurveTo(-32, -4, -40, -32); c.closePath(); c.fill();
    c.restore();
  };
  K.table = (c, x, y, w, col = P.walnutMid) => { // y = top surface, x = centre
    c.save();
    c.fillStyle = E.shade(col, -0.35);
    for (const lx of [x - w / 2 + 34, x + w / 2 - 34]) { E.path(c, [[lx - 13, y + 10], [lx + 13, y + 10], [lx + 8, 900], [lx - 8, 900]]); E.cut(c, E.shade(col, -0.35), 4); }
    E.rr(c, x - w / 2 + 16, y + 16, w - 32, 22, 4); c.fillStyle = E.shade(col, -0.22); c.fill();
    E.rr(c, x - w / 2, y, w, 20, 6); E.cut(c, col, 6);
    c.fillStyle = 'rgba(255,220,160,0.16)'; c.fillRect(x - w / 2 + 6, y + 1, w - 12, 4);
    c.restore();
  };
  K.chair = (c, x, seatY, dir = 1, col = P.walnutLight) => { // side view; dir=1 faces +x (back rest on -x side)
    c.save(); c.translate(x, seatY); c.scale(dir, 1);
    const d = E.shade(col, -0.3);
    E.path(c, [[-40, 6], [-28, 6], [-34, 900 - seatY], [-44, 900 - seatY]]); E.cut(c, d, 3);
    E.path(c, [[28, 6], [40, 6], [46, 900 - seatY], [36, 900 - seatY]]); E.cut(c, d, 3);
    E.path(c, [[-46, 4], [-34, 4], [-44, -178], [-56, -176]]); E.cut(c, col, 4);
    E.rr(c, -62, -182, 26, 60, 8); E.cut(c, col, 4);
    E.rr(c, -48, -6, 100, 16, 6); E.cut(c, col, 5);
    c.restore();
  };
  K.desk = (c, x, y, w, col = P.walnut) => { // x = left edge, y = top
    c.save();
    E.path(c, [[x + 26, y + 14], [x + 48, y + 14], [x + 42, 900], [x + 30, 900]]); E.cut(c, E.shade(col, -0.3), 4);
    E.path(c, [[x + w - 48, y + 14], [x + w - 26, y + 14], [x + w - 30, 900], [x + w - 42, 900]]); E.cut(c, E.shade(col, -0.3), 4);
    E.rr(c, x + w - 210, y + 16, 180, 78, 5); E.cut(c, E.shade(col, -0.12), 4); // drawer
    E.circle(c, x + w - 120, y + 56, 7); c.fillStyle = P.brass; c.fill();
    E.rr(c, x, y, w, 22, 6); E.cut(c, E.shade(col, 0.1), 7);
    c.fillStyle = 'rgba(255,220,160,0.18)'; c.fillRect(x + 6, y + 1, w - 12, 4);
    c.restore();
  };
  // Side-on laptop. (x,y) = hinge on the desk; faces -x (screen looks toward the sitter on the left).
  K.laptop = (c, x, y, open = 1, glow = 1, col = '#b9b0a2') => {
    c.save(); c.translate(x, y);
    E.rr(c, -150, -9, 152, 9, 4); E.cut(c, col, 4);
    const a = lerp(Math.PI, Math.PI * 0.39, open); // lid angle from +x axis, pivoting up
    c.rotate(-a + Math.PI); // closed: lid lies along -x
    E.rr(c, -146, -8, 146, 7, 3.5); E.cut(c, E.shade(col, -0.18), 3);
    if (glow > 0 && open > 0.25) { c.fillStyle = E.rgba(P.lampHot, 0.9 * glow); c.fillRect(-138, -1.5, 130, 3); }
    c.restore();
    const lidA = a, tip = [x + Math.cos(lidA) * -146 * -1, y];
    return { screen: [x - Math.cos(Math.PI - a) * 73 * -1, y - Math.sin(Math.PI - a) * 73] };
  };
  // Desk lamp: base at (x,y) on the desk, shade reaching toward dir. Returns bulb position + aim.
  K.lamp = (c, x, y, on = 1, dir = -1, reach = 1) => {
    const TILT = 1.02; // shade points down and forward
    c.save(); c.translate(x, y); c.scale(dir, 1);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = P.brass; c.lineWidth = 7;
    const j = [-14, -150], h = [84 * reach, -216];
    c.beginPath(); c.moveTo(0, -10); c.lineTo(j[0], j[1]); c.lineTo(h[0], h[1]); c.stroke();
    E.circle(c, j[0], j[1], 8); c.fillStyle = E.shade(P.brass, -0.2); c.fill();
    E.rr(c, -38, -14, 76, 14, 7); E.cut(c, E.shade(P.brass, -0.15), 4);
    c.translate(h[0], h[1]); c.rotate(TILT);
    if (on > 0) { c.fillStyle = E.rgba(P.lampHot, on); c.beginPath(); c.ellipse(50, 0, 9, 30, 0, 0, TAU); c.fill(); }
    E.path(c, [[-8, -13], [-8, 13], [52, 40], [52, -40]]); E.cut(c, P.brass, 5);
    c.fillStyle = 'rgba(255,240,200,0.22)'; E.path(c, [[-8, -13], [-8, -5], [52, -22], [52, -40]]); c.fill();
    E.circle(c, -8, 0, 9); c.fillStyle = E.shade(P.brass, -0.2); c.fill();
    c.restore();
    const bx = x + dir * (h[0] + Math.cos(TILT) * 52), by = y + h[1] + Math.sin(TILT) * 52;
    return { x: bx, y: by, a: dir > 0 ? TILT : Math.PI - TILT };
  };
  // Paper globe pendant. (x, y) = centre of globe.
  K.pendant = (c, x, y, r, on = 1, top = 200) => {
    c.save(); c.strokeStyle = P.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(x, top); c.lineTo(x, y - r); c.stroke();
    c.beginPath(); c.ellipse(x, y, r, r * 0.82, 0, 0, TAU); E.cut(c, E.mixHex(P.kraft, P.lampHot, on), 6);
    c.save(); c.beginPath(); c.ellipse(x, y, r, r * 0.82, 0, 0, TAU); c.clip();
    c.strokeStyle = E.rgba(P.walnutMid, 0.28); c.lineWidth = 2; for (let i = -4; i <= 4; i++) { c.beginPath(); c.ellipse(x, y + i * r * 0.19, r * 1.05, r * 0.12, 0, 0, Math.PI); c.stroke(); }
    c.restore(); c.restore();
  };
  K.clock = (c, x, y, r, hours) => { // hours as decimal, 0..12
    c.save(); E.circle(c, x, y, r); E.cut(c, P.walnutLight, 5); E.circle(c, x, y, r * 0.84); c.fillStyle = P.paper; c.fill();
    c.fillStyle = P.walnutDeep; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; E.circle(c, x + Math.sin(a) * r * 0.68, y - Math.cos(a) * r * 0.68, i % 3 ? 1.6 : 3); c.fill(); }
    c.strokeStyle = P.ink; c.lineCap = 'round';
    const ha = hours / 12 * TAU, ma = (hours % 1) * TAU;
    c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ha) * r * 0.42, y - Math.cos(ha) * r * 0.42); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ma) * r * 0.64, y - Math.cos(ma) * r * 0.64); c.stroke();
    E.circle(c, x, y, 4); c.fillStyle = P.brass; c.fill(); c.restore();
  };
  K.bookshelf = (c, x, y, w, h, seed = 1, rows = 4) => {
    c.save(); E.rr(c, x, y, w, h, 4); E.cut(c, P.walnutDeep, 8);
    const R = rng(seed), rh = (h - 12) / rows, cols = [P.oxblood, P.kraft, P.sageDark, P.paperDim, P.walnutLight, P.rose, P.slate, P.brass, P.paperWarm];
    for (let r = 0; r < rows; r++) {
      const by = y + 8 + rh * (r + 1) - 8; let bx = x + 12;
      c.fillStyle = E.shade(P.walnutDeep, -0.3); c.fillRect(x + 8, y + 8 + rh * r, w - 16, rh - 8);
      while (bx < x + w - 34) {
        const bw = 10 + R() * 16, bh = (rh - 18) * (0.62 + R() * 0.36), col = cols[(R() * cols.length) | 0];
        if (R() < 0.12) { bx += bw + 8; continue; }
        c.fillStyle = col; c.fillRect(bx, by - bh, bw, bh);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(bx + bw - 2.5, by - bh, 2.5, bh);
        if (R() < 0.4) { c.fillStyle = E.rgba(P.paper, 0.55); c.fillRect(bx + 2, by - bh * 0.78, bw - 5, 3); }
        bx += bw + 1.5;
      }
      c.fillStyle = P.walnut; c.fillRect(x + 4, by, w - 8, 8);
    }
    c.restore();
  };
  // Window with a paper sky. sky: {top, bottom, stars 0..1, sun 0..1}
  K.window = (c, x, y, w, h, sky, t = 0) => {
    c.save(); E.rr(c, x - 12, y - 12, w + 24, h + 24, 6); E.cut(c, P.walnutLight, 6);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = E.lg(c, 0, y, 0, y + h, [[0, sky.top], [1, sky.bottom]]); c.fillRect(x, y, w, h);
    if (sky.stars > 0) { const R = rng(31); for (let i = 0; i < 26; i++) { const sx = x + R() * w, sy = y + R() * h * 0.8, tw = 0.6 + 0.4 * Math.sin(t * 2 + i); c.fillStyle = E.rgba(P.paper, sky.stars * tw * 0.9); E.circle(c, sx, sy, 1.2 + R() * 1.8); c.fill(); } }
    if (sky.sun > 0) { c.fillStyle = E.rgba(P.lampHot, sky.sun); E.circle(c, x + w * 0.7, y + h * (1.15 - sky.sun * 0.5), w * 0.22); c.fill(); }
    if (sky.draw) sky.draw(c, x, y, w, h);
    c.restore();
    c.fillStyle = P.walnutLight; c.fillRect(x + w / 2 - 4, y, 8, h); c.fillRect(x, y + h * 0.48, w, 7);
    E.rr(c, x - 22, y + h + 8, w + 44, 12, 4); E.cut(c, P.walnutLight, 5);
    c.restore();
  };
  K.frame = (c, x, y, w, h, seed = 1) => {
    c.save(); E.rr(c, x, y, w, h, 3); E.cut(c, P.walnutDeep, 5); c.fillStyle = P.paperWarm; c.fillRect(x + 7, y + 7, w - 14, h - 14);
    const R = rng(seed); c.save(); c.beginPath(); c.rect(x + 7, y + 7, w - 14, h - 14); c.clip();
    c.fillStyle = E.rgba(P.kraft, 0.8); c.beginPath(); c.ellipse(x + w * (0.3 + R() * 0.4), y + h * 0.95, w * 0.6, h * (0.3 + R() * 0.2), 0, 0, TAU); c.fill();
    c.fillStyle = E.rgba(P.sage, 0.8); c.beginPath(); c.ellipse(x + w * (0.2 + R() * 0.6), y + h * 1.0, w * 0.5, h * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = E.rgba(P.ember, 0.7); E.circle(c, x + w * (0.3 + R() * 0.4), y + h * 0.36, w * 0.08); c.fill();
    c.restore(); c.restore();
  };
  K.plant = (c, x, y, s = 1, t = 0, seed = 3) => { // y = base of pot
    c.save(); c.translate(x, y); c.scale(s, s);
    const R = rng(seed);
    for (let i = 0; i < 9; i++) {
      const a = lerp(-2.6, -0.55, i / 8) + (R() - 0.5) * 0.2, len = 70 + R() * 60, sw = Math.sin(t * 0.8 + i) * 0.03;
      c.save(); c.translate(0, -52); c.rotate(a + sw + Math.PI / 2);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(18, -len * 0.5, 0, -len); c.quadraticCurveTo(-18, -len * 0.5, 0, 0); E.cut(c, i % 2 ? P.sage : P.sageDark, 3); c.restore();
    }
    E.path(c, [[-32, -56], [32, -56], [24, 0], [-24, 0]]); E.cut(c, P.ember, 5);
    c.fillStyle = 'rgba(0,0,0,0.14)'; E.path(c, [[-32, -56], [-20, -56], [-16, 0], [-24, 0]]); c.fill();
    c.restore();
  };
  // Hanging vine from a shelf/ceiling at (x,y)
  K.vine = (c, x, y, len, t = 0, seed = 5) => {
    c.save(); const R = rng(seed); c.strokeStyle = P.sageDark; c.lineWidth = 3; c.beginPath(); const pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([x + Math.sin(u * 4 + seed) * 14 * u + Math.sin(t * 0.7 + u * 3) * 6 * u, y + u * len]); }
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    pts.forEach((p, i) => { if (!i) return; const side = i % 2 ? 1 : -1; c.save(); c.translate(p[0], p[1]); c.rotate(side * (0.9 + R() * 0.4)); c.beginPath(); c.ellipse(13, 0, 15, 8, 0, 0, TAU); E.cut(c, i % 3 ? P.sage : P.sageDark, 2); c.restore(); });
    c.restore();
  };
  K.rug = (c, x, y, w) => { c.save(); E.rr(c, x, y - 9, w, 12, 5); E.cut(c, P.oxblood, 3); c.fillStyle = P.kraft; for (let i = 0; i < w / 46; i++) c.fillRect(x + 14 + i * 46, y - 6, 20, 5); c.restore(); };

  /* ---- paper things: the agents and their mess ---- */
  // Paper dart = an agent. (x,y) nose, heading a. glow 0..1, col paper colour.
  K.dart = (c, x, y, a, s = 1, col = P.paper, glow = 0, flap = 0) => {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
    if (glow > 0) { c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = E.rg(c, -14, 0, 0, 46, [[0, E.rgba(P.lamp, 0.55 * glow)], [1, E.rgba(P.lamp, 0)]]); E.circle(c, -14, 0, 46); c.fill(); c.restore(); }
    const f = 1 - Math.abs(flap) * 0.5;
    E.path(c, [[0, 0], [-40, -15 * f], [-31, 0]]); E.cut(c, col, 3, 0.3);
    E.path(c, [[0, 0], [-31, 0], [-40, 15 * f]]); E.cut(c, E.shade(col, -0.2), 0);
    E.path(c, [[0, 0], [-31, 0], [-34, 7 * f]]); c.fillStyle = E.shade(col, -0.38); c.fill();
    c.restore();
  };
  K.ball = (c, x, y, r, seed = 1, col = P.paper) => { // crumpled paper
    c.save(); const R = rng(seed * 13 + 1), pts = []; const n = 9;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (0.78 + R() * 0.36); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    E.path(c, pts); E.cut(c, col, 3);
    c.strokeStyle = 'rgba(90,55,25,0.3)'; c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i < 4; i++) { const p = pts[(R() * n) | 0], q = pts[(R() * n) | 0]; c.moveTo(p[0], p[1]); c.lineTo(lerp(p[0], q[0], 0.6), lerp(p[1], q[1], 0.6)); } c.stroke();
    c.fillStyle = 'rgba(90,55,25,0.14)'; E.path(c, [pts[0], pts[1], pts[2], [x, y]]); c.fill();
    c.restore();
  };
  K.note = (c, x, y, w, h, rot = 0, col = P.lamp, lines = 3) => { // sticky note / card centred at x,y
    c.save(); c.translate(x, y); c.rotate(rot); E.rr(c, -w / 2, -h / 2, w, h, 2); E.cut(c, col, 3);
    c.fillStyle = 'rgba(70,40,15,0.42)'; for (let i = 0; i < lines; i++) c.fillRect(-w / 2 + w * 0.14, -h / 2 + h * (0.22 + i * 0.22), w * (i === lines - 1 ? 0.42 : 0.72), Math.max(1.5, h * 0.06));
    c.restore();
  };
  K.stack = (c, x, y, n, w = 110, seed = 1) => { // paper stack sitting on y
    c.save(); const R = rng(seed);
    for (let i = 0; i < n; i++) { const ox = (R() - 0.5) * 12, col = i % 4 === 3 ? P.kraft : (i % 2 ? P.paper : P.paperWarm); E.rr(c, x - w / 2 + ox, y - (i + 1) * 9, w, 8, 1.5); E.cut(c, col, i === n - 1 ? 3 : 1); }
    c.restore();
  };
  // Little paper model the agents build: a tower of blocks. progress 0..1, variant 'A' | 'B'
  K.model = (c, x, y, progress, variant = 'A', s = 1, lit = 0) => {
    c.save(); c.translate(x, y); c.scale(s, s);
    const blocks = variant === 'A'
      ? [[-46, 0, 92, 34, P.paperWarm], [-36, -34, 72, 30, P.kraft], [-36, -64, 34, 30, P.paper], [2, -64, 34, 30, P.paperDim], [-24, -94, 48, 28, P.paperWarm], [-12, -122, 24, 26, P.kraft]]
      : [[-50, 0, 100, 26, P.kraft], [-50, -26, 46, 40, P.paper], [4, -26, 46, 40, P.paperWarm], [-30, -66, 60, 26, P.paperDim], [-40, -92, 80, 16, P.kraft], [-8, -132, 16, 40, P.paper]];
    const n = blocks.length * clamp(progress);
    blocks.forEach((b, i) => {
      const k = clamp(n - i); if (k <= 0) return;
      const drop = (1 - E.ease.out(k)) * -70;
      c.save(); c.globalAlpha = clamp(k * 3);
      E.rr(c, b[0], b[1] - b[3] + drop, b[2], b[3], 2); E.cut(c, b[4], 4);
      c.fillStyle = 'rgba(90,55,25,0.16)'; c.fillRect(b[0] + b[2] - 8, b[1] - b[3] + drop, 8, b[3]);
      if (lit > 0 && i > 0) { c.fillStyle = E.rgba(P.amber, 0.85 * lit); const wn = Math.max(1, Math.floor(b[2] / 26)); for (let q = 0; q < wn; q++) c.fillRect(b[0] + 9 + q * 24, b[1] - b[3] + drop + 9, 9, Math.min(13, b[3] - 16)); }
      c.restore();
    });
    c.restore();
  };

  window.K = K;
})();
