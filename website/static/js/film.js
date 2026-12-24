// Desire Factory, the film. One SVG stage, drawn from the time alone:
// render(t) sets every picture for second t, so play, pause, scrub and replay
// all go through the same path. Words and cue times come from
// content/desire-factory-film.toml by way of the template.
//
// Colour carries meaning throughout: blue is a human mind, mint is a new
// (machine) mind, amber is a want, red is a wrong guess or a sickness.
(function () {
  'use strict';
  var root = document.querySelector('[data-film]');
  if (!root) return;
  document.documentElement.classList.add('fm-js');

  var svg = root.querySelector('[data-film-stage]');
  var NS = 'http://www.w3.org/2000/svg';
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;

  // ---------- timeline, in seconds ----------
  // If a scene moves, move its narration lines in the TOML to match;
  // window.__film.cues lists where each scene expects its lines.
  var SH = 3;                          // the walker's own clock runs 3 s ahead of the film on the first walk
  var TJ = 35.78 - SH;                 // the jolt on the stairs
  var REW0 = 38.6, REW1 = 41.4;        // the walk rewinds
  var RP0 = 42.6, RPK = 0.75;          // and replays, slower, with the mind's guesses showing
  var RPE = RP0 + (38.3 - 27) / RPK;   // replay over
  function replayTime(tw) { return RP0 + (tw - 27) / RPK; }
  var RM = replayTime(35.5), TJR = replayTime(35.78);
  var FIX0 = 57.7, FIX1 = 59.4;        // the mind's picture of the stairs is corrected
  var T4 = 68.2;                       // the glass
  var T5 = 94.8;                       // everything was wanted: the water, the town
  var T6 = T5 + 36.5;                  // the limit
  var T7 = T6 + 11;                    // the new minds
  var T8A = T7 + 40.5;                 // ethics and morality
  var T8B = T8A + 20;                  // longevity
  var T8C = T8B + 11;                  // substrate
  var T9 = T8C + 16;                   // close
  var END = T9 + 18.5;

  // ---------- helpers ----------
  function S(name, attrs, parent) {
    var n = document.createElementNS(NS, name), k;
    for (k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function A(n, k, v) { if (n['$' + k] !== v) { n['$' + k] = v; n.setAttribute(k, v); } }
  function op(n, v) {
    v = v <= 0.004 ? 0 : v >= 1 ? 1 : Math.round(v * 400) / 400;
    if (n.$o === v) return;
    if (v === 0) n.setAttribute('display', 'none');
    else { if (!n.$o) n.removeAttribute('display'); n.setAttribute('opacity', v); }
    n.$o = v;
  }
  function f1(x) { return Math.round(x * 10) / 10; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function ss(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function lin(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function ramp(t, a, b) { return ss((t - a) / (b - a)); }
  function win(t, a, b, c, d) { return ramp(t, a, b) * (1 - ramp(t, c, d)); }
  function mix(a, b, u) {
    if (typeof a === 'number') return lerp(a, b, u);
    var o = [], i;
    for (i = 0; i < a.length; i++) o.push(lerp(a[i], b[i], u));
    return o;
  }
  // Keyframes: [[time, value], ...], eased between; values are numbers or arrays.
  function kf(t, pts) {
    if (t <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      if (t <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], ss((t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])));
    }
    return pts[pts.length - 1][1];
  }
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function qb(a, c, b, u) {
    var v = 1 - u;
    return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]];
  }
  // A polyline that can be drawn part of the way.
  function Poly(pts) {
    var L = [0], i;
    for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { p: pts, L: L, len: L[L.length - 1] };
  }
  function polyAt(P, u) {
    var d = clamp(u, 0, 1) * P.len, i = 1;
    while (i < P.L.length - 1 && P.L[i] < d) i++;
    var s = (d - P.L[i - 1]) / ((P.L[i] - P.L[i - 1]) || 1);
    return [lerp(P.p[i - 1][0], P.p[i][0], s), lerp(P.p[i - 1][1], P.p[i][1], s), i];
  }
  function polyD(P, u) {
    var e = polyAt(P, u), s = 'M' + f1(P.p[0][0]) + ' ' + f1(P.p[0][1]), i;
    for (i = 1; i < e[2]; i++) s += 'L' + f1(P.p[i][0]) + ' ' + f1(P.p[i][1]);
    return s + 'L' + f1(e[0]) + ' ' + f1(e[1]);
  }

  // ---------- paint ----------
  var defs = S('defs', {}, svg);
  function glow(id, core, mid) {
    var g = S('radialGradient', { id: 'fm-g-' + id }, defs);
    S('stop', { offset: '0', 'stop-color': core }, g);
    S('stop', { offset: '0.2', 'stop-color': core, 'stop-opacity': '0.95' }, g);
    S('stop', { offset: '0.42', 'stop-color': mid, 'stop-opacity': '0.38' }, g);
    S('stop', { offset: '1', 'stop-color': mid, 'stop-opacity': '0' }, g);
  }
  glow('white', '#ffffff', '#a9c4ff');
  glow('blue', '#eaf2ff', '#4f8ff7');
  glow('amber', '#fff3df', '#f6b46e');
  glow('mint', '#effff6', '#3fe3a4');
  glow('red', '#ffe3da', '#ff6b4a');
  (function () {
    var g = S('linearGradient', { id: 'fm-route', gradientUnits: 'userSpaceOnUse', x1: 650, y1: 0, x2: 1120, y2: 0 }, defs);
    S('stop', { offset: '0', 'stop-color': '#6fa4ff' }, g);
    S('stop', { offset: '1', 'stop-color': '#f6b46e' }, g);
  })();
  // A star is one circle: bright core, soft halo. `r` is the core size.
  function star(parent, x, y, r, kind) {
    var n = S('circle', { cx: x, cy: y, r: r * 4, fill: 'url(#fm-g-' + (kind || 'white') + ')' }, parent);
    n.$base = r;
    return n;
  }
  function size(n, r) { A(n, 'r', f1(Math.max(0.01, r) * 4)); }
  function at(n, x, y) { A(n, 'cx', f1(x)); A(n, 'cy', f1(y)); }
  function line(parent, d, cls) { return S('path', { d: d, class: cls || 'fm-l' }, parent); }

  // ---------- people: small constellations ----------
  // Joints: head neck hip elbowL handL elbowR handR kneeL footL kneeR footR.
  // Poses are written facing right, 150 tall, with the feet at the origin.
  var SEG = [0, 1, 1, 2, 1, 3, 3, 4, 1, 5, 5, 6, 2, 7, 7, 8, 2, 9, 9, 10];
  var POSE = {
    stand: [0, -150, 0, -128, 0, -72, -11, -102, -13, -74, 11, -102, 13, -74, -6, -36, -8, 0, 6, -36, 8, 0],
    tend: [2, -150, 1, -128, 0, -72, -8, -102, -10, -74, 16, -108, 38, -112, -6, -36, -8, 0, 6, -36, 8, 0],
    lookup: [-7, -149, 0, -128, 0, -72, -14, -104, -20, -78, 14, -104, 20, -78, -6, -36, -8, 0, 6, -36, 8, 0],
    reach: [-5, -150, 0, -128, 0, -72, -15, -104, -24, -80, 22, -124, 46, -152, -8, -36, -12, 0, 8, -36, 12, 0],
    old: [16, -134, 9, -116, 0, -68, 2, -92, 10, -66, 16, -92, 26, -68, 2, -34, -6, 0, 12, -34, 10, 0],
    cheer: [0, -150, 0, -128, 0, -72, -18, -128, -24, -156, 18, -128, 24, -156, -6, -36, -8, 0, 6, -36, 8, 0],
    point: [-3, -150, 0, -128, 0, -72, -11, -102, -13, -74, 16, -124, 40, -146, -6, -36, -8, 0, 6, -36, 8, 0],
    walkA: [4, -149, 3, -127, 0, -71, 8, -102, 20, -82, -8, -102, -16, -80, 12, -38, 20, 0, -8, -36, -20, -3],
    walkB: [4, -149, 3, -127, 0, -71, -8, -102, -16, -80, 8, -102, 20, -82, -8, -36, -20, -3, 12, -38, 20, 0],
    // These sit on furniture: the origin is the hip's seat.
    lie: [-78, -9, -58, -8, 0, -6, -34, -5, -8, -5, -32, -12, -6, -13, 36, -9, 72, -5, 36, -15, 72, -8],
    situp: [-6, -84, -6, -62, 0, -6, -16, -36, 4, -20, 4, -36, 22, -22, 36, -10, 72, -5, 36, -16, 72, -8],
    sitedge: [4, -80, 3, -58, 0, -2, -8, -30, 8, -10, 10, -30, 24, -12, 30, -2, 32, 40, 36, -2, 40, 40],
    sitlean: [18, -74, 12, -54, 0, -2, 10, -30, 30, -22, 20, -30, 42, -26, 30, -2, 32, 40, 36, -2, 40, 40]
  };
  function place(pose, x, y, s, flip) {
    var o = [], i, k = flip ? -1 : 1;
    s = s || 1;
    for (i = 0; i < 22; i += 2) { o.push(x + k * pose[i] * s); o.push(y + pose[i + 1] * s); }
    return o;
  }
  function gait(x, y, s, flip, phase) {
    return place(mix(POSE.walkA, POSE.walkB, 0.5 - 0.5 * cos(phase)), x, y - Math.abs(sin(phase)) * 2 * s, s, flip);
  }
  function Figure(parent, kind, headR, small, altKind) {
    var g = S('g', { class: 'fm-fig' + (small ? ' fm-fig-s' : '') }, parent);
    var f = { g: g, l: S('path', { class: 'fm-fig-l' }, g), d: S('path', { class: 'fm-fig-d' }, g), h: star(g, 0, 0, headR, kind), w: null };
    f.w = altKind ? star(g, 0, 0, headR * 1.1, altKind) : null;
    if (f.w) op(f.w, 0);
    f.draw = function (p) {
      var s = '', q = '', i;
      for (i = 0; i < SEG.length; i += 2) {
        s += 'M' + f1(p[SEG[i] * 2]) + ' ' + f1(p[SEG[i] * 2 + 1]) + 'L' + f1(p[SEG[i + 1] * 2]) + ' ' + f1(p[SEG[i + 1] * 2 + 1]);
      }
      for (i = 1; i < 11; i++) q += 'M' + f1(p[i * 2]) + ' ' + f1(p[i * 2 + 1]) + 'h0.01';
      f.l.setAttribute('d', s); f.d.setAttribute('d', q);
      at(f.h, p[0], p[1]);
      if (f.w) at(f.w, p[0], p[1]);
    };
    f.alt = function (u) { if (f.w) { op(f.w, u); op(f.h, 1 - 0.85 * u); } };
    return f;
  }

  // ---------- layers, back to front ----------
  var gSky = S('g', {}, svg);
  var veil = S('rect', { x: 0, y: 0, width: 1600, height: 900, fill: '#050b1f' }, svg);
  var gIntro = S('g', {}, svg);
  var gMoon = S('g', {}, svg);
  var gWorld = S('g', {}, svg);       // the house and the town, seen through the camera
  var gRocket = S('g', {}, svg);
  var gLens = S('g', {}, svg);
  var gSpark = S('g', {}, svg);
  var gLab = S('g', {}, svg);
  var gHosp = S('g', {}, svg);
  var gFore = S('g', {}, svg);
  var gIdeas = S('g', {}, svg);
  var flash = S('rect', { x: 0, y: 0, width: 1600, height: 900, fill: '#dbe8ff' }, svg);
  op(flash, 0);

  // ---------- sky ----------
  // The site's own night sky, veiled while the house is dark and let through
  // as the story opens up. Drawn stars twinkle over it.
  var skyStars = [], bloomStars = [], lastBloom = -1;
  (function () {
    var r = rng(11), i, n, o;
    S('image', { href: '/static/img/background.png', x: -230, y: -90, width: 2060, height: 1373, preserveAspectRatio: 'xMidYMin slice' }, gSky);
    for (i = 0; i < 520; i++) {
      o = { o: 0.3 + r() * 0.65, sp: 0.6 + r() * 1.8, ph: r() * 6.28, thr: r() * 0.85 };
      n = S('circle', { cx: f1(-130 + r() * 1960), cy: f1(-60 + r() * 1020), r: f1(0.6 + Math.pow(r(), 3) * 2), fill: '#dbe6ff', opacity: f1(o.o) }, gSky);
      o.n = n;
      if (i >= 300) { bloomStars.push(o); op(n, 0); }
      else if (i % 4 === 0) skyStars.push(o);
    }
  })();
  var shoot = S('line', { class: 'fm-shoot' }, gSky);
  function drawSky(t, cam) {
    A(gSky, 'transform', 'translate(' + f1(-(cam.x - 800) * 0.02 - t * 0.22) + ' ' + f1(-(cam.y - 450) * 0.02) + ')');
    var i, s, b;
    op(veil, kf(t, [[0, 0.6], [5, 0.6], [12, 0.7], [T5, 0.7], [T5 + 11, 0.6], [T7 + 28, 0.6], [T7 + 39, 0.46], [T8C + 5, 0.46], [T8C + 14, 0.34], [T9, 0.34], [T9 + 11, 0.16]]));
    for (i = 0; i < skyStars.length; i++) {
      s = skyStars[i];
      A(s.n, 'opacity', f1(s.o * (0.62 + 0.38 * sin(t * s.sp + s.ph)) * 10) / 10);
    }
    b = 0.25 * ramp(t, T7 + 33, T7 + 39) + 0.75 * ramp(t, T9, T9 + 11);
    b = Math.round(b * 200) / 200;
    if (b !== lastBloom) {
      lastBloom = b;
      for (i = 0; i < bloomStars.length; i++) { s = bloomStars[i]; op(s.n, s.o * ramp(b, s.thr, s.thr + 0.12)); }
    }
    var u = lin(t, 6.2, 7.1);
    if (u > 0 && u < 1) {
      A(shoot, 'x1', f1(lerp(1040, 1300, u))); A(shoot, 'y1', f1(lerp(110, 230, u)));
      A(shoot, 'x2', f1(lerp(1040, 1300, Math.max(0, u - 0.3)))); A(shoot, 'y2', f1(lerp(110, 230, Math.max(0, u - 0.3))));
      op(shoot, sin(u * PI));
    } else op(shoot, 0);
  }

  // The opening sentence names three things. Each gets its star, in the colour
  // it keeps for the rest of the film: a human mind, a new mind, a want.
  var introL = line(gIntro, '', 'fm-l fm-l-soft');
  var iBlue = star(gIntro, 640, 330, 6.5, 'blue'), iMint = star(gIntro, 960, 300, 6.5, 'mint'), iAmber = star(gIntro, 800, 480, 7, 'amber');
  function drawIntro(t) {
    op(gIntro, t < 13 ? 1 - ramp(t, 9.9, 11.1) : 0);
    if (t >= 13) return;
    op(iBlue, ramp(t, 2.3, 3.3)); op(iMint, ramp(t, 3.7, 4.7)); op(iAmber, ramp(t, 7.3, 8.3));
    size(iBlue, 6.5 * (1 + 0.1 * sin(t * 2.1))); size(iMint, 6.5 * (1 + 0.1 * sin(t * 2.4 + 1))); size(iAmber, 7 * (1 + 0.1 * sin(t * 1.9 + 2)));
    var u = ramp(t, 8.1, 9.3);
    A(introL, 'd', 'M640 330L' + f1(lerp(640, 800, u)) + ' ' + f1(lerp(330, 480, u)) + 'M960 300L' + f1(lerp(960, 800, u)) + ' ' + f1(lerp(300, 480, u)));
    op(introL, u > 0 ? 0.8 : 0);
  }

  // The Moon slides into frame as the camera pulls back over the town.
  star(gMoon, 0, 0, 30, 'white').setAttribute('opacity', 0.2);   // its glow
  S('circle', { r: 44, class: 'fm-moon' }, gMoon);
  // The dark edge and a few seas, so it reads as the Moon at a glance.
  S('path', { d: 'M10 -42.8A44 44 0 1 0 10 42.8A46.7 46.7 0 0 1 10 -42.8Z', class: 'fm-moon-shade' }, gMoon);
  [[16, -14, 7], [24, 12, 4.5], [4, 20, 5.5]].forEach(function (c) { S('circle', { cx: c[0], cy: c[1], r: c[2], class: 'fm-moon-sea' }, gMoon); });
  var MOON = [1400, 132];
  function drawMoon(t) {
    var u = ramp(t, T5 + 1.5, T5 + 10.5);
    op(gMoon, u * (1 - 0.35 * ramp(t, T9, T9 + 5)));
    if (u > 0) A(gMoon, 'transform', 'translate(' + f1(MOON[0] + 420 * (1 - u)) + ' ' + f1(MOON[1] - 260 * (1 - u)) + ')');
  }

  // ---------- camera ----------
  // [time, centre x, centre y, zoom] in world units.
  var TOWN = { x: 3300, y: -467, z: 0.22 };
  var FAR = { x: 3300, y: 760 - 270 / 0.16, z: 0.16 };
  var CAM = [
    [0, 800, -520, 1.12], [5, 800, -520, 1.12], [13, 800, 440, 1.12], [19.6, 800, 440, 1.12],
    [23, 610, 372, 1.9], [REW0 - 0.2, 610, 372, 1.9], [REW0 + 2.3, 800, 505, 1.3], [51.4, 800, 505, 1.3], [53.3, 1046, 668, 2.3], [60.6, 1046, 668, 2.3], [62, 800, 505, 1.3], [T4 + 0.2, 800, 505, 1.3],
    [T4 + 2, 1100, 628, 1.7], [76.8, 1100, 628, 1.7], [79.3, 800, 490, 1.2], [T5 + 0.5, 800, 490, 1.2],
    [T5 + 11, TOWN.x, TOWN.y, TOWN.z], [T7 + 33.5, TOWN.x, TOWN.y, TOWN.z], [T7 + 39.5, FAR.x, FAR.y, FAR.z]
  ];
  function camAt(t) {
    var i, a, b, u, z, w, c;
    for (i = 1; i < CAM.length; i++) if (t <= CAM[i][0]) break;
    if (i >= CAM.length) { a = CAM[CAM.length - 1]; c = { x: a[1], y: a[2], z: a[3] }; }
    else {
      a = CAM[i - 1]; b = CAM[i]; u = ss((t - a[0]) / (b[0] - a[0]));
      if (Math.abs(a[3] - b[3]) < 1e-6) c = { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), z: a[3] };
      else {
        // Zoom evenly by ratio, and move the centre with the width of the view.
        z = a[3] * Math.pow(b[3] / a[3], u); w = (1 / z - 1 / a[3]) / (1 / b[3] - 1 / a[3]);
        c = { x: lerp(a[1], b[1], w), y: lerp(a[2], b[2], w), z: z };
      }
    }
    // On the walk, stay with the person (a beat behind, so a drop reads as a drop).
    var f = win(t, 21.6, 23.8, REW0 - 0.2, REW0 + 1.2);
    if (f > 0) {
      var p = personPose(t - 0.35);
      c.x = lerp(c.x, p[4] + 34, f); c.y = lerp(c.y, p[5] - 26, f);
    }
    var j = t - TJ;
    if (j > 0 && j < 0.9) c.y += 10 * Math.exp(-j * 6) * sin(j * 42) / c.z;
    j = t - TJR;
    if (j > 0 && j < 0.7) c.y += 4 * Math.exp(-j * 7) * sin(j * 42) / c.z;
    return c;
  }
  function toScreen(x, y) { return [800 + (x - TOWN.x) * TOWN.z, 450 + (y - TOWN.y) * TOWN.z]; }

  // ---------- the house ----------
  var UF = 470, GF = 760, RISE = 36.25, MISSX = 1040, MISSY = UF + RISE * 7;
  line(gWorld, 'M-3200 760H9800', 'fm-l fm-ground');
  var gTown = S('g', {}, gWorld);
  var gPipe = S('g', {}, gWorld);
  var gShell = S('g', {}, gWorld);
  var gInside = S('g', {}, gWorld);
  var gMind = S('g', {}, gWorld);
  var gFoot = S('g', {}, gWorld);
  var gKitchen = S('g', {}, gWorld);
  var gMe = S('g', {}, gWorld);

  var stairsD = (function () {
    var s = 'M760 470', k;
    for (k = 1; k <= 7; k++) s += 'V' + (UF + RISE * k) + 'H' + (760 + RISE * k);
    return s;
  })();
  var FLOORS = 'M380 470H760M1050 470H1220';
  var BED = 'M420 470V404M420 430H640V470M430 421H474';
  var COUNTER = 'M1130 700H1220M1130 700V760';
  line(gShell, 'M380 760V190M1220 760V190M340 206L800 60L1260 206', 'fm-l');
  [[380, 190], [1220, 190], [800, 60], [380, 760], [1220, 760]].forEach(function (p) { star(gShell, p[0], p[1], 2.2); });
  line(gInside, FLOORS + stairsD + 'V760' + BED + COUNTER, 'fm-l');
  line(gInside, 'M470 250H590V350H470ZM530 250V350M470 300H590M1110 520H1200V600H1110ZM1155 520V600', 'fm-l fm-l-soft');
  line(gInside, 'M1200 700V648Q1200 638 1190 638H1168Q1160 638 1160 648M1174 638V630M1168 630H1180', 'fm-l');
  // What the mind believes the house to be. It has the stairs one step short.
  line(gMind, FLOORS + stairsD + BED + COUNTER, 'fm-l fm-l-mind');
  var mindFloor = line(gMind, '', 'fm-l fm-l-mind');
  var mindFloorRed = line(gMind, '', 'fm-l fm-l-mind fm-l-red');
  var mindFloorFix = line(gMind, '', 'fm-l fm-l-fix');

  // ---------- the walk ----------
  // Footfalls: [x, y] and the time each lands on the walker's clock. Feet alternate.
  var feet0 = [[644, UF], [660, UF]];
  var steps = [[692, UF], [726, UF], [752, UF]];
  (function () { for (var k = 1; k <= 7; k++) steps.push([760 + RISE * (k - 0.5), UF + RISE * k]); })();
  var lands = [27.7, 28.4, 29.1, 29.9, 30.7, 31.5, 32.3, 33.1, 33.9, 34.7];
  var moves = [[], []];
  var KW = 38.3 + (T4 + 0.6 - RPE);   // walker time when the walk to the tap begins
  (function () {
    var prev = [feet0[0], feet0[1]], last = 27 - 0.06;
    steps.forEach(function (p, i) {
      var f = i % 2;
      moves[f].push({ t0: last + 0.06, t1: lands[i], a: prev[f], b: p, lift: p[1] !== prev[f][1] ? 24 : 9 });
      prev[f] = p; last = lands[i];
    });
    // The foot reaches for a floor that is one step further down.
    moves[0].push({ t0: 34.76, t1: 35.5, a: prev[0], b: [MISSX, MISSY], lift: 14 });
    moves[0].push({ t0: 35.5, t1: 35.78, a: [MISSX, MISSY], b: [MISSX, GF], lift: 0, fall: true });
    moves[1].push({ t0: 35.86, t1: 36.5, a: prev[1], b: [1078, GF], lift: 6 });
    moves[0].push({ t0: KW, t1: KW + 0.7, a: [MISSX, GF], b: [1104, GF], lift: 9 });
    moves[1].push({ t0: KW + 0.7, t1: KW + 1.35, a: [1078, GF], b: [1118, GF], lift: 9 });
  })();
  function footAt(f, tw) {
    var m = moves[f], i, k = null;
    for (i = 0; i < m.length; i++) if (tw >= m[i].t0) k = m[i];
    if (!k) return { x: feet0[f][0], y: feet0[f][1], by: feet0[f][1] };
    if (tw >= k.t1) return { x: k.b[0], y: k.b[1], by: k.b[1] };
    var s = (tw - k.t0) / (k.t1 - k.t0), e = k.fall ? s * s : ss(s), by = lerp(k.a[1], k.b[1], e);
    return { x: lerp(k.a[0], k.b[0], e), y: by - k.lift * sin(PI * s), by: by };
  }
  function knee(hx, hy, fx, fy) {
    var dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1, L = 37;
    if (d >= 2 * L - 0.01) return [hx + dx / 2, hy + dy / 2];
    var h = Math.sqrt(L * L - d * d / 4), nx = -dy / d, ny = dx / d;
    if (nx < 0) { nx = -nx; ny = -ny; }
    return [hx + dx / 2 + nx * h, hy + dy / 2 + ny * h];
  }
  function walkPose(tw, o) {
    var a = footAt(0, tw), b = footAt(1, tw);
    // The stumble: pitched forward, arms out, knees giving, then a slow recovery
    // and a look back up the stairs.
    var lean = 3 + kf(tw, [[35.5, 0], [35.8, 26], [36.7, 16], [38.3, 0]]);
    var fl = kf(tw, [[35.45, 0], [35.8, 1], [36.9, 0.75], [38.2, 0]]);
    var back = kf(tw, [[39.6, 0], [40.3, 1], [41.1, 1], [41.6, 0]]);
    var hx = (a.x + b.x) / 2 + 2;
    var hy = Math.max((a.by + b.by) / 2 - 70, Math.max(a.y, b.y) - 73) + kf(tw, [[35.5, 0], [35.85, 18], [36.8, 8], [38.3, 0]]);
    var nx = hx + lean - 3 * back, ny = hy - 56 + lean * 0.2, sw = (a.x - b.x) * 0.22;
    var elL = mix([nx - 11 - sw * 0.5, ny + 26], [nx - 24, ny + 2], fl), haL = mix([nx - 17 - sw, ny + 50], [nx - 46, ny - 12], fl);
    // The leading hand feels ahead in the dark.
    var elR = mix([nx + 13, ny + 22], [nx + 28, ny + 4], fl), haR = mix([nx + 30 + sw * 0.3, ny + 34], [nx + 50, ny - 6], fl);
    if (o) {
      elR = mix(elR, [(nx + o.hand[0]) / 2 + 4, (ny + o.hand[1]) / 2 + 8], o.u);
      haR = mix(haR, o.hand, o.u);
    }
    var kA = knee(hx, hy, a.x, a.y), kB = knee(hx, hy, b.x, b.y);
    return [nx + lean * 0.45 + 1 - 9 * back, ny - 22 + lean * 0.12, nx, ny, hx, hy, elL[0], elL[1], haL[0], haL[1],
      elR[0], elR[1], haR[0], haR[1], kA[0], kA[1], a.x, a.y, kB[0], kB[1], b.x, b.y];
  }
  // Film time to walker time: the walk, a rewind, the slower replay, then on.
  function wt(t) {
    if (t < REW0) return t + SH;
    if (t < REW1) { var u = (t - REW0) / (REW1 - REW0); return lerp(38.3, 26.5, 0.5 * u + 0.5 * ss(u)); }
    if (t < RP0) return 26.5;
    var e = 27 + (t - RP0) * RPK;
    return e < 38.3 ? e : 38.3 + (t - RPE);
  }
  function glassAt(t) {
    var l = win(t, 74.4, 75, 76.6, 77.3);
    return { x: lerp(1160, 1136, l), y: lerp(700, 640, l), l: l };
  }
  function handAt(t) {
    var tap = win(t, 70.5, 71.3, 73.3, 73.7), grab = win(t, 73.7, 74.3, 77.4, 78), g = glassAt(t);
    if (grab > 0) return { hand: [g.x - 4, g.y - 16], u: grab };
    if (tap > 0) return { hand: [1174, 632], u: tap };
    return null;
  }
  var bedPoses = null;
  function personPose(t) {
    if (t >= 23.5) return walkPose(wt(t), handAt(t));
    if (!bedPoses) {
      bedPoses = [[12, place(POSE.lie, 530, 430)], [14.5, place(POSE.situp, 530, 430)], [18.8, place(POSE.situp, 530, 430)],
        [20.8, place(POSE.sitedge, 622, 430)], [21.6, place(POSE.sitedge, 622, 430)], [23.5, walkPose(26.5)]];
    }
    return kf(t, bedPoses);
  }
  var me = Figure(gMe, 'blue', 4.6, false, 'amber');

  // ---------- what the mind sees: a ring ahead of every footstep ----------
  var prints = [];
  steps.forEach(function (p, i) {
    prints.push({ x: p[0], y: p[1], t: replayTime(lands[i]), ring: S('circle', { cx: p[0], cy: p[1], class: 'fm-ring' }, gFoot), dot: star(gFoot, p[0], p[1], 1.9, 'blue') });
  });
  var lastDots = [star(gFoot, MISSX, GF, 1.9, 'blue'), star(gFoot, 1078, GF, 1.9, 'blue')];
  var missRing = S('circle', { cx: MISSX, class: 'fm-ring' }, gFoot);
  var missRed = S('circle', { cx: MISSX, class: 'fm-ring fm-ring-red' }, gFoot);
  var thud = S('path', { class: 'fm-l fm-thud' }, gFoot);
  // The way across, from what was to what was wanted.
  var ROUTE = Poly([[652, 436], [652, 464]].concat(steps.map(function (p) { return [p[0], p[1] - 4]; }),
    [[MISSX, 756], [1078, 756], [1106, 756]]));
  var routeP = S('path', { class: 'fm-route', stroke: 'url(#fm-route)' }, gFoot);
  var routeLight = star(gFoot, 0, 0, 3.4, 'white');
  var ghost = Figure(gFoot, 'blue', 4.4);
  ghost.draw(place(POSE.sitedge, 622, 430));
  var markWant = star(gFoot, 1118, 613, 6, 'amber');
  function drawMind(t) {
    var mo = win(t, REW0 + 0.4, REW1, 66, 68.2);
    op(gMind, 0.9 * mo);
    var yb = lerp(MISSY, GF, ramp(t, FIX0, FIX1)), d = 'M1013.75 723.75V' + f1(yb) + 'H1220';
    var red = win(t, RM, RM + 0.3, FIX1 - 0.5, FIX1 + 0.1);
    A(mindFloor, 'd', d); A(mindFloorRed, 'd', d); A(mindFloorFix, 'd', d);
    op(mindFloorRed, red); op(mindFloorFix, win(t, FIX1 - 0.1, FIX1 + 0.25, FIX1 + 0.5, FIX1 + 1.5));
    var gone = 1 - ramp(t, T5 + 0.8, T5 + 3), i, p, u, v, r, o, again, live = t < T4 ? 1 : 0;
    for (i = 0; i < prints.length; i++) {
      p = prints[i];
      u = ramp(t, p.t - 0.8, p.t - 0.45); v = lin(t, p.t, p.t + 0.55);
      again = lin(t, 61.3 + i * 0.16, 62.1 + i * 0.16);
      r = 15 * u + 10 * v; o = u * (1 - v);
      if (again > 0 && again < 1) { r = 4 + 18 * again; o = 0.9 * (1 - again); }
      A(p.ring, 'r', f1(r)); op(p.ring, o * live);
      op(p.dot, ramp(t, p.t, p.t + 0.2) * gone);
    }
    op(lastDots[0], ramp(t, TJR, TJR + 0.2) * gone);
    op(lastDots[1], ramp(t, replayTime(36.5), replayTime(36.5) + 0.2) * gone);
    // The last guess: a floor that is not there. Then the correction.
    u = ramp(t, RM - 0.8, RM - 0.45); v = lin(t, FIX1, FIX1 + 0.9);
    var jit = t > RM && t < RM + 0.6 ? 2.5 * sin((t - RM) * 60) * (1 - (t - RM) / 0.6) : 0;
    A(missRing, 'cx', f1(MISSX + jit)); A(missRed, 'cx', f1(MISSX + jit));
    A(missRing, 'cy', f1(yb)); A(missRed, 'cy', f1(yb));
    A(missRing, 'r', f1(15 * u + 12 * v)); A(missRed, 'r', f1(15 * u));
    op(missRing, u * (1 - v) * live); op(missRed, red);
    // The jolt itself: the floor rings under the foot.
    var j = t - TJ, k = t - TJR, b = 0;
    if (j > 0 && j < 0.7) b = j / 0.7; else if (k > 0 && k < 0.7) b = k / 0.7;
    A(thud, 'd', 'M' + f1(MISSX - 10 - 46 * b) + ' 760h' + f1(-16 - 30 * b) + 'M' + f1(MISSX + 10 + 46 * b) + ' 760h' + f1(16 + 30 * b) +
      'M' + f1(MISSX - 8 - 20 * b) + ' ' + f1(752 - 14 * b) + 'l-7 -7M' + f1(MISSX + 8 + 20 * b) + ' ' + f1(752 - 14 * b) + 'l7 -7');
    op(thud, b > 0 ? 1 - b : 0);
    op(flash, j > 0 && j < 0.3 ? 0.08 * (1 - j / 0.3) : 0);
  }
  function drawRoute(t) {
    var u = lin(t, 84, 87.2), fade = 1 - ramp(t, T5 + 0.8, T5 + 3);
    op(routeP, u > 0 ? fade : 0);
    if (u > 0 && fade > 0) A(routeP, 'd', polyD(ROUTE, ss(u)));
    var e = polyAt(ROUTE, ss(u));
    at(routeLight, e[0], e[1]); op(routeLight, u > 0 && u < 1 ? 1 : 0);
    // What was: you, thirsty, on the edge of the bed. What is: you, with the water.
    op(ghost.g, 0.55 * win(t, 78.9, 79.9, T5 + 0.5, T5 + 2.5));
    size(ghost.h, 4.4 * (1 + 0.5 * win(t, 78.9, 79.5, 79.7, 80.7)));
    op(markWant, win(t, 81, 81.5, 81.8, 83));
    size(markWant, 6 + 5 * lin(t, 81, 83));
  }

  // ---------- the kitchen: tap, water, glass ----------
  var stream = S('line', { x1: 1160, x2: 1160, y1: 648, class: 'fm-water' }, gKitchen);
  var glassG = S('g', {}, gKitchen);
  var waterP = S('path', { class: 'fm-water-fill' }, glassG);
  line(glassG, 'M-11 -32L-9 0H9L11 -32', 'fm-l fm-glass');
  var wantSight = line(gKitchen, '', 'fm-l fm-l-want');
  var wantStar = star(gKitchen, 1160, 612, 6, 'amber');
  function drawKitchen(t, z) {
    var detail = ramp(z, 0.3, 0.62);
    op(gKitchen, ramp(t, 10.4, 12.4) * detail);
    if (!detail) return;
    var g = glassAt(t), level = lin(t, 71.5, 73.4) * (1 - 0.8 * lin(t, 75.1, 76.6)), h = 26 * level;
    A(glassG, 'transform', 'translate(' + f1(g.x) + ' ' + f1(g.y) + ') rotate(' + f1(-22 * g.l) + ')');
    A(waterP, 'd', 'M-9.4 ' + f1(-h) + 'H9.4L9 0H-9Z'); op(waterP, level > 0 ? 1 : 0);
    A(stream, 'y2', f1(700 - h)); op(stream, win(t, 71.4, 71.6, 73.35, 73.5));
    // The want itself: a far amber star that ends up inside the person.
    var sink = ramp(t, 71.7, 73.4), x = 1160, y = lerp(612, 688, sink) + (1 - sink) * 3 * sin(t * 1.3);
    if (g.l > 0) { x = g.x; y = g.y - 12; }
    var home = ramp(t, 75.2, 76.4);
    at(wantStar, lerp(x, 1118, home), lerp(y, 613, home));
    size(wantStar, lerp(6, 3.6, sink) * (1 + 0.12 * sin(t * 2.1)));
    op(wantStar, ramp(t, 15.5, 17.5) * (1 - ramp(t, 75.8, 76.6)));
    // "You want": a line of sight from the person to the star.
    var su = ramp(t, 16.4, 18.6);
    A(wantSight, 'd', 'M536 352L' + f1(lerp(536, 1142, su)) + ' ' + f1(lerp(352, 606, su)));
    op(wantSight, su > 0 ? 0.8 * (1 - ramp(t, 19.2, 20.8)) : 0);
  }
  function drawHouse(t, z) {
    var detail = ramp(z, 0.3, 0.62);
    op(gShell, kf(t, [[10, 0], [12.6, 0.4], [REW0, 0.4], [REW1, 0.46], [T5 + 2, 0.46], [T5 + 9, 0.8]]));
    op(gInside, kf(t, [[10, 0], [12.6, 0.3], [REW0, 0.3], [REW1, 0.36], [67.5, 0.36], [69.5, 0.52]]) * detail);
    var o = ramp(t, 10.4, 12.4) * detail;
    op(gMe, o);
    if (o) { me.draw(personPose(t)); me.alt(ramp(t, 75.7, 76.8)); }
  }
  // A rewind mark, so the second walk reads as a replay.
  var rew = S('path', { d: 'M796 118L762 142L796 166ZM840 118L806 142L840 166Z', class: 'fm-rew' }, svg);
  op(rew, 0);

  // ---------- the town ----------
  var rnd = rng(7);
  var gFar = S('g', {}, gTown), gTowers = S('g', {}, gTown), gHouses = S('g', {}, gTown), gLinksH = S('g', {}, gTown), gLinksA = S('g', {}, gTown);
  var gQueue = S('g', {}, gTown), gWants = S('g', {}, gTown), gMinds = S('g', {}, gTown), gExtra = S('g', {}, gTown);
  var wins = [], towers = [], farStars = [], sparks = [], extras = [];
  function Win(x, y, kind, born, risen) {
    var w = { x: x, y: y, kind: kind, born: born, risen: risen, per: kind === 'human' ? 5 + rnd() * 3 : 2.3 + rnd() * 1.2, ph: rnd(), ang: rnd() * 6.28, tw: T6 + 0.8 + rnd() * 2 };
    w.s = toScreen(x, y);
    w.link = S('line', { class: 'fm-l fm-wantl' }, gWants);
    w.want = star(gWants, x, y, 11, 'amber');
    w.mind = star(gMinds, x, y, 15, kind === 'human' ? 'blue' : 'mint');
    w.ring = S('circle', { cx: x, cy: y, class: 'fm-ring fm-ring-w' }, gMinds);
    if (kind === 'dark') {
      w.hollow = S('circle', { cx: x, cy: y, r: 30, class: 'fm-hollow' }, gMinds);
      w.halo = S('circle', { cx: x, cy: y, r: 30, class: 'fm-ring fm-ring-mint fm-halo' }, gMinds);   // a new mind is a ringed star
      w.queue = S('line', { class: 'fm-l fm-queue' }, gQueue);
    }
    wins.push(w);
    return w;
  }
  (function () {
    var order = [5, 2, 8, 0, 6, 3, 10, 1, 7, 4, 9];
    [[1900, 765], [2230, 1105], [2840, 595], [3140, 1275], [3440, 935], [4000, 1615], [4300, 1060], [4620, 1400], [4950, 850], [5300, 1190], [5600, 680]]
      .forEach(function (b, i) {
        var x = b[0], h = b[1], w = 270 + rnd() * 70, rise = T5 + 14.5 + order[i] * 0.28, g = S('g', {}, gTowers), r, c, rows = Math.floor((h - 300) / 230);
        S('path', { d: 'M' + f1(x - w / 2) + ' 760V' + (760 - h) + 'H' + f1(x + w / 2) + 'V760', class: 'fm-l fm-bld' }, g);
        star(g, x - w / 2, 760 - h, 6); star(g, x + w / 2, 760 - h, 6);
        towers.push({ g: g, x: x, rise: rise });
        for (r = 0; r < rows; r++) for (c = 0; c < 2; c++) {
          var human = rnd() < 0.24;
          Win(x + (c ? 1 : -1) * w * 0.22, 760 - 390 - r * 230, human ? 'human' : 'dark', rise + 2 + rnd() * 2.5, rise + 1.7);
        }
      });
    [-260, 1760, 2080, 2960, 3330, 3920, 4330, 4790, 5180, 5520].forEach(function (x) {
      var w = 240 + rnd() * 50, h = 190 + rnd() * 40;
      S('path', { d: 'M' + f1(x - w / 2) + ' 760V' + f1(760 - h) + 'L' + x + ' ' + f1(760 - h - 95) + 'L' + f1(x + w / 2) + ' ' + f1(760 - h) + 'V760', class: 'fm-l fm-bld' }, gHouses);
      star(gHouses, x, 760 - h - 95, 6);
      Win(x, 760 - h * 0.5, 'human', T5 + 4 + 6.5 * clamp((x - 1500) / 4200, 0, 1), 0);
    });
    Win(530, 300, 'human', T5 + 6.5, 0);   // our own window
    // Water tower, pump house, reservoir.
    line(gHouses, 'M2440 760L2456 170M2560 760L2544 170M2420 170H2580V70Q2500 20 2420 70ZM2448 470H2552', 'fm-l fm-bld');
    line(gHouses, 'M3640 760V680L3700 640L3760 680V760', 'fm-l fm-bld');
    line(gHouses, 'M5960 700V800M5975 772q55 -16 110 0t110 0t110 0t110 0t110 0t110 0t110 0t110 0M6010 812q55 -16 110 0t110 0t110 0t110 0t110 0t110 0t110 0M6070 850q55 -16 110 0t110 0t110 0t110 0t110 0', 'fm-l');
    // Join near neighbours, so the town reads as one constellation.
    var seen = {}, i, j, k, a, b, near, key, human;
    for (i = 0; i < wins.length; i++) {
      a = wins[i]; near = [];
      for (j = 0; j < wins.length; j++) if (j !== i) { b = wins[j]; near.push([Math.hypot(a.s[0] - b.s[0], a.s[1] - b.s[1]), j]); }
      near.sort(function (p, q) { return p[0] - q[0]; });
      for (k = 0; k < 2; k++) {
        j = near[k][1]; key = Math.min(i, j) + '-' + Math.max(i, j);
        if (seen[key] || near[k][0] > 190) continue;
        seen[key] = 1; b = wins[j]; human = a.kind === 'human' && b.kind === 'human';
        S('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'fm-l fm-link' }, human ? gLinksH : gLinksA);
      }
      // A want with no mind of its own waits on the nearest mind there is.
      if (a.kind === 'dark') {
        a.near = null;
        for (k = 0; k < near.length && !a.near; k++) if (wins[near[k][1]].kind === 'human') a.near = wins[near[k][1]];
      }
    }
    // New minds arrive in two waves, nearest windows first. The second wave
    // lands as the word "abundant" is spoken.
    var O = [800, 430], dark = wins.filter(function (w) { return w.kind === 'dark'; }), cut;
    dark.sort(function (p, q) { return Math.hypot(p.s[0] - O[0], p.s[1] - O[1]) - Math.hypot(q.s[0] - O[0], q.s[1] - O[1]); });
    cut = Math.floor(dark.length * 0.45);
    dark.forEach(function (w, n) {
      w.launch = n < cut ? T7 + 21.2 + n * 0.1 : T7 + 29.6 + (n - cut) * 0.07;
      w.born = w.launch + 2 + rnd() * 0.8;
    });
    // Other towns, toward the horizon on both sides, seen when the camera pulls back.
    var fr = rng(41);
    [-2700, -2050, -1350, -800, 7300, 7900, 8600, 9200].forEach(function (cx) {
      var n, x, y, h, w, dist = Math.abs(cx - 3300);
      for (n = 0; n < 4; n++) {
        x = cx + (n - 1.5) * 150 + fr() * 40; h = 220 + fr() * 520; w = 110 + fr() * 50;
        S('path', { d: 'M' + f1(x - w / 2) + ' 760V' + f1(760 - h) + 'H' + f1(x + w / 2) + 'V760', class: 'fm-l fm-bld' }, gFar);
        for (y = 760 - 120; y > 760 - h + 40; y -= 150) {
          farStars.push({ n: star(gFar, x + (fr() - 0.5) * w * 0.5, y, 15, fr() < 0.25 ? 'blue' : 'mint'), t: T7 + 34.2 + (dist - 3800) / 2600 * 4.5 + fr() * 1.6, ph: fr() * 6.28 });
        }
      }
    });
  })();
  var stations = [star(gPipe, 2500, 105, 16, 'white'), star(gPipe, 3700, 705, 16, 'white'), star(gPipe, 6040, 770, 16, 'white')];
  // Shallow, so the pipe never runs under the captions.
  var PIPE = Poly([[1160, 648], [1160, 638], [1200, 638], [1200, 786], [2440, 786], [2440, 170], [2500, 110], [2560, 170], [2560, 786], [6000, 786], [6040, 772]]);
  var stationAt = [PIPE.L[6] / PIPE.len, (PIPE.L[8] + 1140) / PIPE.len, 1];
  var pipeP = S('path', { class: 'fm-pipe' }, gPipe), pipeLight = star(gPipe, 0, 0, 5, 'white');
  var flow = [star(gPipe, 0, 0, 9, 'white'), star(gPipe, 0, 0, 9, 'white'), star(gPipe, 0, 0, 9, 'white'), star(gPipe, 0, 0, 9, 'white')];
  var UNI = T5 + 29.4;   // every mind turns a want into what is, together, once

  function drawWin(w, t, emph, k) {
    var alive = ramp(t, w.born, w.born + 0.8), wantO = 0, travel = 0, ang = w.ang, fl = 0, ringU = -1, c, ph, n, wait = 0;
    if (alive > 0) {
      c = (t - w.born) / w.per + (w.kind === 'human' ? w.ph : 0.16);
      if (w.kind === 'human' && t > UNI - 0.6) c = t < UNI + 3.6 ? Math.max(0, (t - UNI) / 3.6) : 1 + (t - UNI - 3.6) / w.per;
      n = Math.floor(c); ph = c - n; ang = w.ang + Math.max(0, n) * 2.4;
      travel = ramp(ph, 0.3, 0.6);
      wantO = ph < 0.62 ? ramp(ph, 0, 0.15) : 0;
      if (w.kind === 'dark' && n === 0 && ph < 0.3) wantO = 1;
      fl = win(ph, 0.56, 0.62, 0.64, 0.9);
      if (ph > 0.6 && ph < 0.9) ringU = (ph - 0.6) / 0.3;
      if (w.kind === 'human' && t > UNI - 0.6 && t < UNI) { wantO = 0; ringU = -1; }
    } else if (w.kind === 'dark') {
      // A want with no mind to work on it yet.
      wait = ramp(t, w.tw, w.tw + 1);
      wantO = wait * (0.7 + 0.25 * sin(t * 1.5 + w.ph * 6));
    }
    var d = 84 * (1 - travel), wx = w.x + cos(ang) * d, wy = w.y + sin(ang) * d;
    op(w.want, wantO); op(w.link, wait ? 0 : wantO * 0.5);
    if (wantO > 0) { at(w.want, wx, wy); size(w.want, 11 * k); A(w.link, 'x1', w.x); A(w.link, 'y1', w.y); A(w.link, 'x2', f1(wx)); A(w.link, 'y2', f1(wy)); }
    op(w.mind, alive); if (alive > 0) size(w.mind, 15 * k * (1 + 0.55 * fl));
    op(w.ring, ringU >= 0 ? alive * (1 - ringU) * 0.6 : 0); if (ringU >= 0) A(w.ring, 'r', f1(14 + 62 * ringU));
    if (w.hollow) {
      op(w.hollow, (t > w.risen ? 1 : 0) * (1 - alive) * (0.22 + 0.6 * emph));
      op(w.halo, alive * 0.75);
      // Queueing: the waiting want reaches for the nearest busy mind.
      var q = w.near ? wait * (1 - alive) * 0.9 * emph : 0;
      op(w.queue, q);
      if (q > 0) { A(w.queue, 'x1', f1(wx)); A(w.queue, 'y1', f1(wy)); A(w.queue, 'x2', w.near.x); A(w.queue, 'y2', w.near.y); }
    }
  }
  function townDim(t) {
    return (1 - 0.55 * win(t, T7 + 0.3, T7 + 2, T7 + 22.5, T7 + 25.5)) * (1 - 0.7 * win(t, T8A, T8A + 1.5, T8A + 18, T8A + 19.6)) *
      (1 - 0.7 * ramp(t, T8B, T8B + 2) + 0.22 * ramp(t, T8C + 3, T8C + 9)) * (1 - 0.2 * ramp(t, T9, T9 + 4));
  }
  function drawTown(t, z) {
    var on = t > T5 - 0.5, i, w, u;
    op(gTown, on ? 1 : 0); op(gPipe, on ? 1 : 0);
    if (!on) return;
    op(gWorld, townDim(t));
    var bld = kf(t, [[T6, 1], [T6 + 2.5, 0.3], [T7 + 26, 0.3], [T7 + 33, 0.6]]);
    op(gHouses, ramp(t, T5 + 1, T5 + 5) * bld); op(gTowers, bld);
    for (i = 0; i < towers.length; i++) {
      w = towers[i]; u = ramp(t, w.rise, w.rise + 1.7);
      op(w.g, u > 0 ? 1 : 0);
      if (u > 0) A(w.g, 'transform', 'translate(0 760) scale(1 ' + f1(u * 100) / 100 + ') translate(0 -760)');
    }
    var emph = 0.6 * win(t, T6 + 0.5, T6 + 2.5, T7 + 20, T7 + 24) + 0.4 * win(t, T6 + 6.5, T6 + 6.9, T6 + 7.5, T6 + 9);
    var k = clamp(0.3 / z, 0.3, 1.25);
    for (i = 0; i < wins.length; i++) drawWin(wins[i], t, emph, k);
    op(gLinksH, 0.3 * ramp(t, T5 + 22, T5 + 28) + 0.3 * win(t, UNI - 0.5, UNI + 1.5, UNI + 5, UNI + 7));
    op(gLinksA, 0.5 * ramp(t, T7 + 30, T7 + 36));
    // The water, followed backward from the tap to the lake.
    u = Math.pow(lin(t, T5 + 1, T5 + 11), 1.7);
    A(pipeP, 'd', polyD(PIPE, u)); op(pipeP, u > 0 ? lerp(0.8, 0.4, ramp(t, T5 + 13, T5 + 17)) : 0);
    var e = polyAt(PIPE, u);
    at(pipeLight, e[0], e[1]); size(pipeLight, 5 / z); op(pipeLight, u > 0 && u < 1 ? 1 : 0);
    for (i = 0; i < 3; i++) op(stations[i], ramp(u, stationAt[i] - 0.01, stationAt[i]));
    for (i = 0; i < flow.length; i++) {
      var fu = 1 - ((t * 0.06 + i / flow.length) % 1);
      e = polyAt(PIPE, fu); at(flow[i], e[0], e[1]);
      op(flow[i], ramp(t, T5 + 11, T5 + 13) * 0.7 * sin(fu * PI));
    }
    // Extra new minds in the streets, and the towns beyond.
    var ex = t > T7 + 23;
    op(gExtra, ex ? 1 : 0);
    if (ex) for (i = 0; i < extras.length; i++) { w = extras[i]; op(w.n, ramp(t, w.t, w.t + 0.5) * (0.6 + 0.3 * sin(t * 1.7 + w.ph))); }
    ex = t > T7 + 32.8;
    op(gFar, ex ? 0.9 : 0);
    if (ex) for (i = 0; i < farStars.length; i++) { w = farStars[i]; op(w.n, ramp(t, w.t, w.t + 0.8) * (0.7 + 0.3 * sin(t * 1.4 + w.ph))); }
  }

  // ---------- two windows, seen close: a fever, and the Moon ----------
  var L1 = [330, 262], L2 = [1150, 236];
  var lensLines = [S('line', { class: 'fm-l fm-l-soft' }, gLens), S('line', { class: 'fm-l fm-l-soft' }, gLens)];
  var gL1o = S('g', { transform: 'translate(' + L1[0] + ' ' + L1[1] + ')' }, gLens);
  S('circle', { r: 152, class: 'fm-lens' }, gL1o);
  var gL1 = S('g', { transform: 'scale(1.22)' }, gL1o);
  line(gL1, 'M-104 92H104M-112 50H22M-108 50V92M18 50V92M-112 50V20M46 58H86M82 58V92', 'fm-l fm-l-soft');
  var l1Child = Figure(gL1, 'red', 3.4, true, 'white'), l1Parent = Figure(gL1, 'white', 3, true);
  var l1Try = S('circle', { r: 9, class: 'fm-ring' }, gL1), l1Miss = S('circle', { cx: -98, cy: 44, r: 14, class: 'fm-ring fm-ring-red' }, gL1), l1Hit = S('circle', { cx: -98, cy: 44, class: 'fm-ring fm-ring-white' }, gL1);
  var gL2o = S('g', { transform: 'translate(' + L2[0] + ' ' + L2[1] + ')' }, gLens);
  S('circle', { r: 136, class: 'fm-lens' }, gL2o);
  var gL2 = S('g', { transform: 'scale(1.22)' }, gL2o);
  line(gL2, 'M-92 84H92', 'fm-l fm-l-soft');
  var l2Child = Figure(gL2, 'white', 3, true);
  var sight = S('path', { class: 'fm-l fm-l-want' }, gLens), moonWant = star(gLens, MOON[0], MOON[1] - 46, 5.5, 'amber');
  var moonHit = S('circle', { cx: MOON[0], cy: MOON[1], class: 'fm-ring fm-ring-white' }, gLens), moonFlag = star(gLens, MOON[0], MOON[1] - 46, 5, 'white');
  var TB = T5 + 19.2;                      // the fever breaks
  var RK0 = T5 + 21, RK1 = T5 + 27;        // the rocket leaves, and arrives
  var trail = S('path', { class: 'fm-l fm-trail' }, gRocket), rocket = star(gRocket, 0, 0, 5, 'white'), ship = S('path', { d: 'M0 -17L7 6L0 1L-7 6Z', class: 'fm-ship' }, gRocket);
  function lensLine(n, c, r, wx, wy, o) {
    var s = toScreen(wx, wy), dx = s[0] - c[0], dy = s[1] - c[1], d = Math.hypot(dx, dy);
    A(n, 'x1', f1(c[0] + dx / d * r)); A(n, 'y1', f1(c[1] + dy / d * r)); A(n, 'x2', f1(s[0])); A(n, 'y2', f1(s[1]));
    op(n, o * 0.8);
  }
  function drawLenses(t) {
    var o1 = win(t, T5 + 7.5, T5 + 8.6, RK1 + 0.8, RK1 + 2.2), o2 = win(t, T5 + 10, T5 + 11.1, RK1 + 1.2, RK1 + 2.6);
    op(gL1o, o1); op(gL2o, o2);
    lensLine(lensLines[0], L1, 152, 2080, 655, o1); lensLine(lensLines[1], L2, 136, 4790, 655, o2);
    var i, a, u, well = ramp(t, TB, TB + 0.9);
    if (o1 > 0) {
      l1Child.draw(mix(place(POSE.lie, -50, 50, 0.62), place(POSE.situp, -50, 50, 0.62), ramp(t, TB + 0.7, TB + 2.4)));
      l1Child.alt(well);
      size(l1Child.h, 3.4 * (1 + 0.25 * sin(t * 7) * (1 - well)));
      l1Parent.draw(mix(place(POSE.sitlean, 66, 56, 0.9, true), place(POSE.sitedge, 66, 56, 0.9, true), ramp(t, TB + 0.6, TB + 2)));
      // Try, miss, try again: the same guess and correction as on the stairs.
      var shown = 0, missed = 0, first = T5 + 9.4, gap = (TB - 1.4 - first) / 2;
      for (i = 0; i < 3; i++) {
        a = first + i * gap; u = lin(t, a, a + 1.4);
        if (u > 0 && u < 1) { at(l1Try, lerp(28, -98, ss(u)), lerp(33, 44, ss(u)) - 26 * sin(u * PI)); shown = 1; }
        // The first two tries are wrong, in the red of the missed step.
        if (i < 2) missed = Math.max(missed, win(t, a + 1.4, a + 1.5, a + 1.9, a + 2.5));
      }
      op(l1Try, shown); op(l1Miss, missed);
      u = lin(t, TB, TB + 0.9);
      A(l1Hit, 'r', f1(6 + 40 * u)); op(l1Hit, u > 0 && u < 1 ? 1 - u : 0);
    }
    if (o2 > 0) {
      var pose = mix(POSE.stand, POSE.point, ramp(t, T5 + 11.5, T5 + 12.6));
      pose = mix(pose, POSE.cheer, ramp(t, RK1 + 0.1, RK1 + 0.9));
      l2Child.draw(place(pose, -36, 84, 0.72));
    }
    // The child's want sits on the Moon until the rocket gets there.
    var hand = [L2[0] + (-36 + 40 * 0.72) * 1.22, L2[1] + (84 - 146 * 0.72) * 1.22], su = lin(t, T5 + 12.2, T5 + 13.6);
    A(sight, 'd', 'M' + f1(hand[0]) + ' ' + f1(hand[1]) + 'L' + f1(lerp(hand[0], MOON[0] - 8, su)) + ' ' + f1(lerp(hand[1], MOON[1] - 40, su)));
    op(sight, su > 0 ? 0.7 * (1 - ramp(t, RK1, RK1 + 1.5)) : 0);
    op(moonWant, win(t, T5 + 13.4, T5 + 14.2, RK1, RK1 + 0.5));
    size(moonWant, 4.8 * (1 + 0.15 * sin(t * 2.3)));
    op(moonFlag, win(t, RK1, RK1 + 0.5, T9, T9 + 4));
    u = lin(t, RK1, RK1 + 1.1);
    A(moonHit, 'r', f1(10 + 70 * u)); op(moonHit, u > 0 && u < 1 ? 1 - u : 0);
    // The rocket.
    u = Math.pow(lin(t, RK0, RK1), 1.25);
    var on = t > RK0 && t < RK1 + 1.2, A0 = [1352, 716], C = [1296, 400], B = [MOON[0] - 2, MOON[1] - 46], d = '', p, q;
    op(gRocket, on ? 1 - ramp(t, RK1, RK1 + 1.2) : 0);
    if (on) {
      p = qb(A0, C, B, u); q = qb(A0, C, B, u + 0.01);
      at(rocket, p[0], p[1]); size(rocket, 5 * (1 + 0.2 * sin(t * 30)));
      A(ship, 'transform', 'translate(' + f1(p[0]) + ' ' + f1(p[1]) + ') rotate(' + f1(Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / PI + 90) + ') scale(1.5)');
      for (i = 0; i <= 22; i++) { p = qb(A0, C, B, Math.max(0, u - 0.42 + 0.42 * i / 22)); d += (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1]); }
      A(trail, 'd', d);
    }
  }

  // ---------- the shortage, seen close: one mind, a queue of wants, empty places ----------
  var L3 = [800, 244];
  var l3Line = S('line', { class: 'fm-l fm-l-soft' }, gLens);
  var gL3o = S('g', { transform: 'translate(' + L3[0] + ' ' + L3[1] + ')' }, gLens);
  S('circle', { r: 192, class: 'fm-lens' }, gL3o);
  var gL3 = S('g', { transform: 'scale(1.5)' }, gL3o);
  line(gL3, 'M-116 84H116', 'fm-l fm-l-soft');
  // Places where a mind could be at work, and no one is.
  var l3Empty = [-74, -106].map(function (x) {
    var f = Figure(gL3, 'white', 0.01, true);
    f.draw(place(POSE.stand, x, 84, 0.72));
    return { g: f.g, ring: S('circle', { cx: x, cy: 84 - 150 * 0.72, r: 8, class: 'fm-hollow' }, gL3) };
  });
  var l3Mind = Figure(gL3, 'blue', 3.6, true);
  var l3Queue = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function () { return star(gL3, 0, 0, 3.7, 'amber'); });
  var l3Ring = S('circle', { class: 'fm-ring fm-ring-white' }, gL3);
  var l3Home = (function () {
    var best = null, bd = 1e9;
    wins.forEach(function (w) {
      var d = Math.hypot(w.s[0] - 800, w.s[1] - 500);
      if (w.kind === 'human' && w.y < 400 && w.x > 1500 && d < bd) { bd = d; best = w; }
    });
    return best || wins[0];
  })();
  function drawShort(t) {
    var o = win(t, T6 + 1.2, T6 + 2.2, T7 - 0.9, T7 + 0.1), i, u, slot, born, x, hand = [-34 + 38 * 0.72, 84 - 112 * 0.72];
    op(gL3o, o); lensLine(l3Line, L3, 192, l3Home.x, l3Home.y, o);
    if (!o) return;
    l3Mind.draw(place(mix(POSE.tend, POSE.stand, 0.2 + 0.2 * sin(t * 3.4)), -34, 84, 0.72));
    // Wants arrive faster than one mind can turn them into what is.
    var S1 = T6 + 4.2, S2 = T6 + 8.3, served = ss(lin(t, S1, S1 + 0.8)) + ss(lin(t, S2, S2 + 0.8));
    for (i = 0; i < l3Queue.length; i++) {
      born = T6 + 2.4 + i * 0.72; u = ramp(t, born, born + 0.6); slot = i - served;
      x = hand[0] + 18 + slot * 20.5 + (1 - u) * 30;
      at(l3Queue[i], x, hand[1] + 2 * sin(t * 2 + i * 1.7));
      op(l3Queue[i], u * clamp(5.5 - slot, 0, 1) * clamp(slot + 1, 0, 1));
    }
    u = Math.max(lin(t, S1 + 0.7, S1 + 1.5), lin(t, S2 + 0.7, S2 + 1.5));
    A(l3Ring, 'cx', f1(hand[0])); A(l3Ring, 'cy', f1(hand[1])); A(l3Ring, 'r', f1(5 + 26 * u)); op(l3Ring, u > 0 && u < 1 ? 1 - u : 0);
    // "Minds.": the empty places are what is missing.
    var e = win(t, T6 + 6.4, T6 + 6.9, T6 + 8, T6 + 9.2);
    for (i = 0; i < l3Empty.length; i++) {
      op(l3Empty[i].g, 0.22 + 0.4 * e); op(l3Empty[i].ring, 0.55 + 0.45 * e);
      A(l3Empty[i].ring, 'r', f1(8 + 4 * e * (0.6 + 0.4 * sin(t * 7))));
    }
  }

  // ---------- the new minds ----------
  var LAB = [800, 430];
  var words = root.getAttribute('data-words') || 'a glass of';
  var guesses = (root.getAttribute('data-guesses') || 'sand|milk|water').split('|');
  var quick = (root.getAttribute('data-quick') || 'once upon a > time').split('|').map(function (q) { var p = q.split('>'); return [p[0].trim(), (p[1] || '').trim()]; });
  var labArc = line(gLab, 'M330 612Q800 562 1270 612', 'fm-l fm-l-soft');
  var labFigs = [520, 625, 715, 885, 975, 1080].map(function (x, i) {
    return { x: x, flip: x > 800, me: i === 2, f: Figure(gLab, i === 2 ? 'amber' : 'white', i === 2 ? 3.6 : 2.8, true) };
  });
  var gWords = S('g', {}, gLab);
  var wordT = S('text', { x: 852, y: 323, 'text-anchor': 'end', class: 'fm-word' }, gWords);
  wordT.textContent = words;
  line(gWords, 'M808 418L880 356', 'fm-l fm-l-soft');
  var slot = S('circle', { cx: 928, cy: 305, r: 64, class: 'fm-ring fm-slot' }, gWords);
  var slotRed = S('circle', { cx: 928, cy: 305, r: 64, class: 'fm-ring fm-ring-red' }, gWords);
  var slotHit = S('circle', { cx: 928, cy: 305, class: 'fm-ring fm-ring-mint' }, gWords);
  var guessT = guesses.map(function (g) { var n = S('text', { x: 928, y: 321, 'text-anchor': 'middle', class: 'fm-word fm-guess' }, gWords); n.textContent = g; return n; });
  var quickT = S('text', { x: 928, y: 321, 'text-anchor': 'middle', class: 'fm-word fm-guess is-right' }, gWords);
  var traitPath = S('path', { class: 'fm-l fm-l-mind' }, gLab);
  var traitRings = [0, 1, 2, 3].map(function (i) { return S('circle', { class: 'fm-ring' }, gLab); });
  var labRings = [0, 1, 2].map(function () { return S('circle', { cx: LAB[0], cy: LAB[1], class: 'fm-ring fm-ring-mint' }, gLab); });
  var spiral = [];
  (function () { for (var k = 0; k < 70; k++) spiral.push(star(gLab, 0, 0, 1.6, 'mint')); })();
  var labLight = star(gLab, LAB[0], LAB[1], 3, 'mint');
  // It learns: the first guesses are slow and wrong, then they come fast and right.
  var QT = [15.2, 16.3, 17.2, 17.9, 18.4, 18.8, 19.1, 19.35, 19.55, 19.72, 19.86, 19.98], QEND = 20.12, lastQ = -9;
  (function () {
    var r = rng(23), i, w, x, y, s, l;
    function add(tx, ty, launch, arrive) {
      var c = [(LAB[0] + tx) / 2 + (r() - 0.5) * 260, (LAB[1] + ty) / 2 - 80 - r() * 170];
      sparks.push({ n: star(gSpark, 0, 0, 2.6, 'mint'), t0: launch, t1: arrive, c: c, b: [tx, ty] });
    }
    for (i = 0; i < wins.length; i++) { w = wins[i]; if (w.kind === 'dark') add(w.s[0], w.s[1], w.launch, w.born); }
    for (i = 0; i < 66; i++) {
      if (i < 14) {
        // These leave the frame: there are other towns.
        l = T7 + 30 + r() * 2.6; add(r() < 0.5 ? -40 : 1640, 300 + r() * 380, l, l + 2 + r());
      } else {
        l = i % 2 ? T7 + 21.5 + r() * 4.5 : T7 + 29.8 + r() * 2.4;
        x = 1750 + r() * 4000; y = 700 - r() * 1150; s = toScreen(x, y);
        add(s[0], s[1], l, l + 2 + r());
        extras.push({ n: star(gExtra, x, y, 8 + r() * 5, 'mint'), t: l + 2.4, ph: r() * 6.28 });
      }
    }
  })();
  function drawLab(t) {
    var on = t > T7 && t < T7 + 36, i, f, a, x, y, u, pose, p, rt = t - T7;
    op(gLab, on ? 1 : 0);
    if (on) {
      op(labArc, 0.9 * win(t, T7 + 0.3, T7 + 1.5, T7 + 27.5, T7 + 30));
      for (i = 0; i < labFigs.length; i++) {
        f = labFigs[i]; a = T7 + 0.3 + i * 0.22; u = lin(t, a, a + 2.6);
        // They walk in, tend the light, cheer, and walk on down into the town.
        var lv = lin(t, T7 + 27 + i * 0.15, T7 + 30.6 + i * 0.15), out = f.flip ? 1 : -1;
        x = lerp(f.x + out * 170, f.x, 1 - Math.pow(1 - u, 1.6)) + out * 240 * lv * lv;
        y = 578 + 0.00016 * (f.x - 800) * (f.x - 800) + 80 * lv * lv;
        if (u < 1) pose = gait(x, y, 0.62, f.flip, (x - f.x) / 9);
        else if (lv > 0) pose = gait(x, y, 0.62, !f.flip, (x - f.x) / 9);
        else {
          pose = mix(POSE.stand, POSE.tend, win(t, a + 2.6, a + 3.3, T7 + 13.6, T7 + 15));
          var joy = win(t, T7 + 21.2 + i * 0.1, T7 + 22.2 + i * 0.1, T7 + 26, T7 + 27);
          pose = mix(pose, f.me ? POSE.reach : i % 3 === 0 ? POSE.cheer : i % 3 === 1 ? POSE.point : mix(POSE.cheer, POSE.lookup, 0.55), joy);
          pose = place(pose, x, y - joy * 7 * Math.abs(sin(t * 4.2 + i * 1.3)), 0.62, f.flip);
        }
        f.f.draw(pose); op(f.f.g, ramp(t, a, a + 0.8) * (1 - ramp(lv, 0.5, 1)));
      }
      // Guess, miss, correct, with words. Then faster and faster.
      var qi = -1, phrase = words, miss = 0, jolt = 0, hitU = -1, first = guessT.length - 1, answered;
      for (i = 0; i < QT.length; i++) if (rt >= QT[i]) qi = i;
      op(gWords, win(t, T7 + 2.5, T7 + 3.4, T7 + QEND, T7 + QEND + 0.5));
      if (qi >= 0) phrase = quick[qi % quick.length][0];
      if (qi !== lastQ) { lastQ = qi; wordT.textContent = phrase; quickT.textContent = qi >= 0 ? quick[qi % quick.length][1] : ''; }
      for (i = 0; i < guessT.length; i++) {
        a = T7 + 4 + i * 2;
        var last = i === first, m = a + 1;
        op(guessT[i], qi >= 0 ? 0 : last ? ramp(t, a, a + 0.3) : win(t, a, a + 0.3, m + 0.25, m + 0.7));
        A(guessT[i], 'x', f1(928 + (!last && t > m && t < m + 0.6 ? 6 * sin((t - m) * 45) * Math.exp(-(t - m) * 7) : 0)));
        if (!last) { miss = Math.max(miss, win(t, m, m + 0.1, m + 0.4, m + 0.8)); if (t > m && t < m + 0.6) jolt = 5 * sin((t - m) * 40) * Math.exp(-(t - m) * 7); }
        A(guessT[i], 'class', 'fm-word fm-guess' + (last && t > m ? ' is-right' : ''));
      }
      var hitT = T7 + 4 + first * 2 + 1;
      if (qi >= 0) {
        var len = (qi + 1 < QT.length ? QT[qi + 1] : QEND) - QT[qi], shown = rt >= QT[qi] + 0.35 * len;
        op(quickT, shown ? 1 : 0); answered = shown;
        if (shown) hitU = (rt - QT[qi] - 0.35 * len) / (0.65 * len);
      } else { op(quickT, 0); answered = t >= hitT; if (answered) hitU = (t - hitT) / 0.9; }
      op(slotRed, miss); A(slot, 'stroke-dashoffset', f1(-t * 22)); op(slot, answered ? 0.35 : 1);
      A(slotHit, 'r', f1(64 + 40 * clamp(hitU, 0, 1))); op(slotHit, hitU >= 0 && hitU < 1 ? 1 - hitU : 0);
      // The trait, handed over: the ring that ran ahead of your feet.
      var head = [715 + 2 * 0.62, 578 + 0.00016 * 85 * 85 - 150 * 0.62], ctrl = [(head[0] + LAB[0]) / 2, head[1] - 90];
      // It first shows around your own head, as it did ahead of your foot, then crosses over.
      u = lin(t, T7 + 11, T7 + 13.9);
      var ringIn = ramp(t, T7 + 10.1, T7 + 10.8);
      for (i = 0; i < traitRings.length; i++) {
        p = qb(head, ctrl, LAB, ss(clamp(u - i * 0.07, 0, 1)));
        at(traitRings[i], p[0], p[1]); A(traitRings[i], 'r', f1((27 - i * 5) * ringIn));
        op(traitRings[i], ringIn > 0 && u < 1 && (i === 0 || u > i * 0.07) ? 1 - i * 0.27 : 0);
      }
      A(traitPath, 'd', 'M' + f1(head[0]) + ' ' + f1(head[1]) + 'Q' + f1(ctrl[0]) + ' ' + f1(ctrl[1]) + ' ' + LAB[0] + ' ' + LAB[1]);
      op(traitPath, 0.8 * win(t, T7 + 10.6, T7 + 11.4, T7 + 14, T7 + 15.2));
      for (i = 0; i < labRings.length; i++) {
        u = (((rt - 13.9) / 1.8 + i / 3) % 1 + 1) % 1;
        A(labRings[i], 'r', f1(12 + 80 * u)); op(labRings[i], t > T7 + 13.9 && t < T7 + 21 ? 0.7 * (1 - u) : 0);
      }
      // Every right guess is another star around it.
      var gather = ramp(t, T7 + 20.3, T7 + 21.1), count = spiral.length * Math.pow(lin(rt, 15.2, QEND), 1.6);
      for (i = 0; i < spiral.length; i++) {
        var rr = (26 + 15 * Math.sqrt(i)) * (1 - gather), an = i * 2.39996 + t * 0.15;
        at(spiral[i], LAB[0] + cos(an) * rr, LAB[1] + sin(an) * rr * 0.86); op(spiral[i], clamp(count - i, 0, 1) * (1 - gather));
      }
      var r = kf(t, [[T7 + 1.5, 0], [T7 + 3, 3], [T7 + 5, 3], [T7 + 5.5, 4.5], [T7 + 7, 4.5], [T7 + 7.5, 6], [T7 + 9, 6], [T7 + 9.6, 9],
        [T7 + 15.2, 9], [T7 + 20.1, 13], [T7 + 21.2, 16], [T7 + 26.5, 8], [T7 + 32, 8], [T7 + 35.5, 0]]);
      at(labLight, LAB[0], LAB[1] + jolt); size(labLight, r * (1 + 0.08 * sin(t * 3))); op(labLight, r > 0.05 ? 1 : 0);
    }
    // One becomes thousands, streaming into the town.
    var any = t > T7 + 21 && t < T7 + 36, s;
    op(gSpark, any ? 1 : 0);
    if (any) for (i = 0; i < sparks.length; i++) {
      s = sparks[i]; u = lin(t, s.t0, s.t1);
      if (u > 0 && u < 1) { p = qb(LAB, s.c, s.b, ss(u)); at(s.n, p[0], p[1]); op(s.n, 1); } else op(s.n, 0);
    }
  }

  // ---------- ethics and morality: three beds, one cure ----------
  S('rect', { x: 290, y: 235, width: 1020, height: 405, rx: 18, class: 'fm-lens' }, gHosp);
  line(gHosp, 'M310 600H1290', 'fm-l fm-l-soft');
  S('rect', { x: 776, y: 211, width: 48, height: 48, rx: 9, class: 'fm-sign' }, gHosp);
  line(gHosp, 'M800 222V248M787 235H813', 'fm-l fm-cross');
  var BEDS = [470, 800, 1130];
  var patients = BEDS.map(function (bx) {
    line(gHosp, 'M' + (bx - 115) + ' 565H' + (bx + 115) + 'M' + (bx - 110) + ' 565V600M' + (bx + 110) + ' 565V600M' + (bx - 115) + ' 565V535', 'fm-l fm-l-soft');
    return { bx: bx, f: Figure(gHosp, 'red', 3.6, true, 'white'), want: S('line', { class: 'fm-l fm-l-want' }, gHosp), s: star(gHosp, 0, 0, 7, 'amber') };
  });
  var cure = star(gHosp, 800, 380, 8, 'amber');
  var helpers = [0, 1, 2, 3, 4].map(function () { return { h: S('circle', { r: 13, class: 'fm-ring fm-ring-mint fm-halo' }, gHosp), s: star(gHosp, 0, 0, 5, 'mint') }; });
  function drawHosp(t) {
    var o = win(t, T8A + 0.3, T8A + 1.2, T8A + 18.4, T8A + 19.4), i, p, u, head, c;
    op(gHosp, o);
    if (!o) return;
    var split = T8A + 10.9;
    // One cure, and three who need it: it cannot settle on anyone.
    c = kf(t, [[T8A + 1, [800, 380]], [T8A + 3.2, [545, 410]], [T8A + 5.2, [1055, 410]], [T8A + 7.4, [800, 380]]]);
    at(cure, c[0], c[1]); size(cure, 8 * (1 + 0.1 * sin(t * 2.4)) * (1 + 0.5 * win(t, split - 0.5, split, split, split + 0.3)));
    op(cure, t < split ? ramp(t, T8A + 0.8, T8A + 1.8) : 1 - ramp(t, split, split + 0.3));
    for (i = 0; i < helpers.length; i++) {
      // They come up from the town, where there are now minds to spare.
      u = lin(t, T8A + 7.8 + i * 0.25, T8A + 9.8 + i * 0.25);
      p = qb([520 + i * 140, 652], [650 + i * 75, 500 - (i % 2) * 50], [800, 380], ss(u));
      at(helpers[i].s, p[0], p[1]); at(helpers[i].h, p[0], p[1]);
      op(helpers[i].s, u > 0 && u < 1 ? 1 : 0); op(helpers[i].h, u > 0 && u < 1 ? 0.75 : 0);
    }
    for (i = 0; i < patients.length; i++) {
      p = patients[i]; head = [p.bx - 75, 557];
      var up = ramp(t, T8A + 14 + i * 0.3, T8A + 16 + i * 0.3), got = ramp(t, split + 2, split + 3.2);
      p.f.draw(mix(place(POSE.lie, p.bx - 5, 565, 0.9), place(POSE.situp, p.bx - 5, 565, 0.9), up));
      p.f.alt(got); size(p.f.h, 3.6 * (1 + 0.22 * sin(t * 6 + i * 2) * (1 - got)));
      A(p.want, 'x1', head[0]); A(p.want, 'y1', head[1] - 8); A(p.want, 'x2', f1(c[0])); A(p.want, 'y2', f1(c[1]));
      op(p.want, t < split ? 0.6 * ramp(t, T8A + 1.4, T8A + 2.4) : 0);
      u = ss(lin(t, split, split + 2));
      at(p.s, lerp(800, head[0], u), lerp(380, head[1] - 4, u) - 30 * sin(u * PI));
      op(p.s, t >= split ? 1 - got : 0);
    }
  }

  // ---------- longevity, then substrate: the hill ----------
  function hillY(x) { return 812 - 24 * Math.exp(-Math.pow((x - 420) / 460, 2)) - 7 * sin(x / 240); }
  var hill = line(gFore, (function () { var s = '', x; for (x = -20; x <= 1620; x += 40) s += (s ? 'L' : 'M') + x + ' ' + f1(hillY(x)); return s; })(), 'fm-l');
  var gLife = S('g', {}, gFore);
  function lifePts(x0, x1, y0, amp) {
    var p = [], x;
    for (x = x0; x < x1; x += 46) p.push([x, y0 - amp * sin((x - x0) / 1310 * PI / 2)]);
    p.push([x1, y0 - amp * sin((x1 - x0) / 1310 * PI / 2)]);
    return p;
  }
  // Those who came before: each life a line of stars, and each one ends about here.
  var LIMIT = 1042;
  var elders = [[70, 960, 300], [135, 1030, 265], [200, 985, 235]].map(function (e, k) {
    var x = e[0], y = hillY(x), head = [x + 16 * 0.85, y - 134 * 0.85];
    var P = Poly(lifePts(head[0] + 4, e[1], head[1] - 6, e[2]));
    var o = { P: P, t0: T8B + 0.8 + k * 0.45, f: Figure(gFore, 'white', 2.6, true), path: S('path', { class: 'fm-l fm-anc' }, gLife), stars: [] };
    o.f.draw(place(POSE.old, x, y, 0.85));
    P.p.forEach(function (q, i) {
      var lastP = i === P.p.length - 1;
      if (i % 2 === 0 || lastP) o.stars.push({ i: i, last: lastP, n: star(gLife, q[0], q[1], lastP ? 3.6 : 1.9) });
    });
    return o;
  });
  var limitL = line(gLife, 'M' + LIMIT + ' 392V552', 'fm-l fm-l-limit');
  var OURS = Poly(lifePts(351, 1660, 646, 190));
  var oursP = S('path', { class: 'fm-l fm-life' }, gLife);
  var oursStars = OURS.p.filter(function (_, i) { return i % 2 === 0; }).map(function (q) { return star(gLife, q[0], q[1], q[0] > LIMIT ? 3.8 : 2.6, q[0] > LIMIT ? 'mint' : 'blue'); });
  var oursLight = star(gLife, 0, 0, 4.6, 'white');
  var LIFE0 = T8B + 3.2, LIFE1 = T8B + 9.4, CROSS = LIFE0 + (LIFE1 - LIFE0) * (LIMIT - 351) / (1660 - 351);
  var child = Figure(gFore, 'white', 2.8, true), elder = Figure(gFore, 'amber', 4.6);
  function Rise(headKind) { return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (j) { return star(gFore, 0, 0, 1.2, j === 0 ? headKind : j === 1 || j === 4 || j === 6 ? 'blue' : 'mint'); }); }
  var riseDelay = [0, 0.1, 0.35, 0.2, 0.3, 0.25, 0.35, 0.5, 0.7, 0.55, 0.75];
  var elderStars = Rise('amber'), childStars = Rise('white');
  var GROW0 = T8C + 5.2, CGROW0 = T8C + 8.2;
  // The body's stars take the colour of the new minds beside the blue of the
  // old, and the figure grows until its head is among the stars. The feet never
  // leave the hill, and the lines grow stronger, not fainter.
  function grow(fig, stars, pose, fin, t, t0, dur, big) {
    var avg = 0, i, u, sway;
    for (i = 0; i < 11; i++) {
      u = ss(lin(t, t0 + riseDelay[i], t0 + dur + riseDelay[i])); avg += u / 11;
      sway = sin(u * PI);
      pose[i * 2] = lerp(pose[i * 2], fin[i * 2], u) + sway * 9 * sin(t * 0.9 + i * 1.7);
      pose[i * 2 + 1] = lerp(pose[i * 2 + 1], fin[i * 2 + 1], u) + sway * 5 * cos(t * 0.7 + i);
      at(stars[i], pose[i * 2], pose[i * 2 + 1]);
      size(stars[i], (i === 0 ? 2 : 1.2) + u * (i === 0 ? big * 1.7 : big) * (1 + 0.14 * sin(t * 1.6 + i * 2.1)));
      op(stars[i], u > 0 ? Math.min(1, u * 6) : 0);
    }
    fig.draw(pose);
    op(fig.h, 1 - avg); op(fig.d, 1 - avg);
    var sw = f1(1.4 + avg * big * 0.55);
    if (fig.$sw !== sw) { fig.$sw = sw; fig.l.style.strokeWidth = sw; }
  }
  // A glass of water, at the end as at the start.
  var gClose = S('g', {}, gFore);
  var TABLE = [230, f1(hillY(230) - 46)];
  line(gClose, 'M170 ' + TABLE[1] + 'H290M186 ' + TABLE[1] + 'V' + f1(hillY(186)) + 'M274 ' + TABLE[1] + 'V' + f1(hillY(274)), 'fm-l fm-l-soft');
  S('path', { d: 'M-14.4 -34H14.4L13 0H-13Z', class: 'fm-water-fill', transform: 'translate(' + TABLE[0] + ' ' + TABLE[1] + ') scale(1.8)' }, gClose);
  line(gClose, 'M-16 -48L-13 0H13L16 -48', 'fm-l fm-glass').setAttribute('transform', 'translate(' + TABLE[0] + ' ' + TABLE[1] + ') scale(1.8)');
  var lastWant = star(svg, TABLE[0], TABLE[1] - 42, 5, 'amber');
  var ADULT = place(POSE.reach, 800, hillY(800), 3), KID = place(POSE.reach, 640, hillY(640), 1.55);
  // The child's raised hand meets the hand you lower to it.
  KID[12] = ADULT[8]; KID[13] = ADULT[9]; KID[10] = (KID[2] + ADULT[8]) / 2 + 2; KID[11] = (KID[3] + ADULT[9]) / 2 + 7;
  var clasp = star(gFore, ADULT[8], ADULT[9], 3.4, 'white');
  function drawFore(t) {
    var on = t > T8B, i, k, u, e;
    op(gFore, on ? 1 : 0);
    if (!on) { op(lastWant, 0); return; }
    op(hill, 0.6 * ramp(t, T8B, T8B + 2));
    var lo = ramp(t, T8B + 0.3, T8B + 1) * (1 - ramp(t, T8C - 0.6, T8C + 1.4));
    op(gLife, lo);
    for (k = 0; k < elders.length; k++) {
      e = elders[k]; u = lin(t, e.t0, e.t0 + 2.4);
      var done = ramp(t, e.t0 + 2.4, e.t0 + 3.6);
      // The figure dims as its line ends: this is where lives used to stop.
      op(e.f.g, ramp(t, T8B + 0.4, T8B + 1.4) * lerp(0.8, 0.45, done) * (1 - ramp(t, T8C - 0.6, T8C + 1.4)));
      if (lo > 0) {
        A(e.path, 'd', polyD(e.P, u)); op(e.path, u > 0 ? lerp(0.95, 0.62, done) : 0);
        for (i = 0; i < e.stars.length; i++) {
          var lit = u * e.P.len >= e.P.L[e.stars[i].i] - 0.5 ? 1 : 0;
          op(e.stars[i].n, lit * (e.stars[i].last ? lerp(0.75 + 0.25 * sin(t * 14), 0.5, done) : 0.7));
        }
      }
    }
    if (lo > 0) {
      op(limitL, win(t, T8B + 2.2, T8B + 3.2, CROSS + 0.3, CROSS + 1.6) * (0.75 + 0.25 * win(t, CROSS - 0.4, CROSS, CROSS, CROSS + 0.5)));
      u = lin(t, LIFE0, LIFE1);
      A(oursP, 'd', polyD(OURS, u)); op(oursP, u > 0 ? 1 : 0);
      e = polyAt(OURS, u); at(oursLight, e[0], e[1]); op(oursLight, u > 0 && u < 1 ? 1 : 0);
      for (i = 0; i < oursStars.length; i++) {
        var l2 = ramp(u * OURS.len, OURS.L[i * 2], OURS.L[i * 2] + 30);
        op(oursStars[i], l2); if (l2 > 0) size(oursStars[i], oursStars[i].$base * (1 + 0.12 * sin(t * 2 + i)));
      }
    }
    // An older you, and a child. The child comes along.
    var straight = ramp(t, CROSS, CROSS + 2.6), walk = lin(t, T8C + 0.3, T8C + 4.3), cwalk = lin(t, T8C + 0.9, T8C + 5.2);
    var x = lerp(335, 800, ss(walk)), y = hillY(x), pose;
    if (walk > 0 && walk < 1) pose = gait(x, y, 1, false, (x - 335) / 14);
    else pose = place(mix(mix(POSE.old, POSE.stand, straight), POSE.lookup, ramp(t, T8C + 4.2, T8C + 5.2)), x, y);
    grow(elder, elderStars, pose, ADULT, t, GROW0, 6, 2.6);
    op(elder.g, ramp(t, T8B + 0.4, T8B + 2));
    var cx = lerp(268, 640, ss(cwalk)), cy = hillY(cx), cp;
    if (cwalk > 0 && cwalk < 1) cp = gait(cx, cy, 0.56, false, (cx - 268) / 8);
    else {
      cp = mix(POSE.stand, POSE.point, win(t, CROSS + 0.6, CROSS + 1.6, T8C - 0.8, T8C + 0.4));
      cp = place(mix(cp, POSE.lookup, ramp(t, GROW0 + 0.6, GROW0 + 1.8)), cx, cy, 0.56);
    }
    grow(child, childStars, cp, KID, t, CGROW0, 5.4, 1.7);
    op(clasp, ramp(t, CGROW0 + 5.2, CGROW0 + 6.6)); size(clasp, 3.4 * (1 + 0.16 * sin(t * 2.4)));
    op(child.g, ramp(t, T8B + 0.8, T8B + 2.4));
    // The glass, and the want that rises from it to just past your reach.
    op(gClose, ramp(t, T9 + 1, T9 + 3.6));
    var p;
    u = ss(lin(t, T9 + 8.3, T9 + 13.3)); p = qb([TABLE[0], TABLE[1] - 42], [430, 250], [ADULT[12] + 52, ADULT[13] - 50], u);
    at(lastWant, p[0], p[1]); size(lastWant, lerp(4.5, 8.5, u) * (1 + 0.12 * sin(t * 2.2))); op(lastWant, ramp(t, T9 + 2, T9 + 4));
  }

  // ---------- the three idea stars, top left ----------
  var cards = Array.prototype.map.call(root.querySelectorAll('[data-cards] li'), function (li) {
    return { at: +li.getAttribute('data-at'), until: +li.getAttribute('data-until'), star: +li.getAttribute('data-star') || 0, style: li.getAttribute('data-style') || '', eyebrow: li.getAttribute('data-eyebrow') || '', text: li.textContent.trim() };
  });
  var IDEA = [[60, 62], [106, 42], [154, 66]];
  var ideaLines = [S('line', { x1: 60, y1: 62, x2: 106, y2: 42, class: 'fm-l' }, gIdeas), S('line', { x1: 106, y1: 42, x2: 154, y2: 66, class: 'fm-l' }, gIdeas)];
  var ideaStars = IDEA.map(function (p) { return { hollow: S('circle', { cx: p[0], cy: p[1], r: 4.5, class: 'fm-hollow' }, gIdeas), s: star(gIdeas, p[0], p[1], 4.4, 'white'), at: 1e9 }; });
  var ideas0 = 1e9;
  cards.forEach(function (c) { if (c.star >= 1 && c.star <= 3) { ideaStars[c.star - 1].at = c.at + 0.5; ideas0 = Math.min(ideas0, c.at); } });
  function drawIdeas(t) {
    op(gIdeas, ramp(t, ideas0 - 0.3, ideas0 + 0.7) * (1 - ramp(t, T9 + 6, T9 + 9)));
    var i, s, u, fly;
    for (i = 0; i < 3; i++) {
      // An earned star leaves its title card and takes its place in the corner.
      s = ideaStars[i]; u = lin(t, s.at, s.at + 3); fly = ss(lin(u, 0.5, 1));
      at(s.s, lerp(800, IDEA[i][0], fly), lerp(268, IDEA[i][1], fly) - 50 * sin(fly * PI));
      op(s.s, u > 0 ? Math.min(1, u * 6) : 0); size(s.s, 4.4 * (u < 1 ? 1 + 1.6 * sin(u * PI) : 1 + 0.08 * sin(t * 2 + i)));
      op(s.hollow, u >= 1 ? 0 : 0.5);
      if (i > 0) op(ideaLines[i - 1], 0.7 * ramp(t, s.at + 2.9, s.at + 3.8));
    }
    op(rew, 0.8 * win(t, REW0, REW0 + 0.4, REW1 - 0.3, REW1 + 0.2));
  }

  // ---------- words on screen ----------
  var cardEl = root.querySelector('[data-card]'), cardEyebrow = root.querySelector('[data-card-eyebrow]'), cardText = root.querySelector('[data-card-text]');
  var questionEl = root.querySelector('[data-question]');
  var capEl = root.querySelector('[data-caption]'), capSpan = capEl.querySelector('span');
  var lines = Array.prototype.map.call(root.querySelectorAll('[data-lines] li'), function (li) {
    var text = li.textContent.trim();
    return { at: +li.getAttribute('data-at'), text: text, dur: text.split(/\s+/).length / 2.5 + 1.1 };
  });
  lines.forEach(function (l, i) { if (lines[i + 1]) l.dur = Math.min(l.dur, lines[i + 1].at - l.at - 0.15); });
  var QUESTION = T9 + 9.5;
  var shownCard = null, shownLine = null;
  function drawWords(t) {
    var i, c = null, l = null, o;
    for (i = 0; i < cards.length; i++) if (t >= cards[i].at && t <= cards[i].until) c = cards[i];
    if (c !== shownCard) {
      shownCard = c;
      if (c) { cardEyebrow.textContent = c.eyebrow; cardText.textContent = c.text; cardEl.className = 'fm-card' + (c.style ? ' is-' + c.style : ''); }
    }
    o = c ? win(t, c.at, c.at + 0.9, c.until - 0.8, c.until) : 0;
    cardEl.style.opacity = o.toFixed(2);
    cardEl.style.transform = 'translateY(' + ((1 - o) * 10).toFixed(1) + 'px)';
    // Once the question is on screen in large type, the caption would only repeat it.
    for (i = 0; i < lines.length; i++) if (t >= lines[i].at && t <= lines[i].at + lines[i].dur && t < QUESTION) l = lines[i];
    if (l !== shownLine) { shownLine = l; capSpan.textContent = l ? l.text : ''; capEl.classList.toggle('is-on', !!l); }
    questionEl.style.opacity = ramp(t, QUESTION, QUESTION + 2.5).toFixed(2);
  }

  // ---------- one frame ----------
  function render(t) {
    var cam = camAt(t);
    drawSky(t, cam); drawIntro(t); drawMoon(t);
    A(gWorld, 'transform', 'translate(800 450) scale(' + cam.z.toFixed(4) + ') translate(' + f1(-cam.x) + ' ' + f1(-cam.y) + ')');
    if (t <= T5 - 0.5) op(gWorld, 1);
    drawHouse(t, cam.z); drawKitchen(t, cam.z); drawMind(t); drawRoute(t);
    drawTown(t, cam.z); drawLenses(t); drawShort(t); drawLab(t); drawHosp(t); drawFore(t); drawIdeas(t); drawWords(t);
  }

  // ---------- the player ----------
  var DUR = END, t = 0, playing = false, started = false, ended = false, last = 0;
  var playBtn = root.querySelector('[data-play]'), seekEl = root.querySelector('[data-seek]'), timeEl = root.querySelector('[data-time]');
  var ccBtn = root.querySelector('[data-cc]'), voiceBtn = root.querySelector('[data-voice]'), fullBtn = root.querySelector('[data-full]');
  var startEl = root.querySelector('[data-start]'), endEl = root.querySelector('[data-end]'), player = root.querySelector('[data-player]'), frame = root.querySelector('[data-frame]');
  var store = { get: function (k, d) { try { var v = localStorage.getItem('df-film-' + k); return v === null ? d : v === '1'; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem('df-film-' + k, v ? '1' : '0'); } catch (e) {} } };
  var ccOn = store.get('cc', true), voiceOn = store.get('voice', true);
  seekEl.max = DUR;

  // A recording, when there is one, is the clock. Until then a browser voice stands in.
  var audioSrc = root.getAttribute('data-audio'), audioEl = null;
  if (audioSrc) { audioEl = new Audio(audioSrc); audioEl.preload = 'auto'; }
  var synth = window.speechSynthesis || null, voice = null, speaking = false, speakUntil = 0, nextLine = 0;
  var spokeAt = 0, heard = false, voiceDead = false;
  function pickVoice() {
    if (!synth) return;
    var vs = synth.getVoices().filter(function (v) { return /^en/i.test(v.lang); }), i, tests = [/natural|neural/i, /google us english/i, /samantha|daniel|karen|aria|jenny|guy/i];
    for (i = 0; i < tests.length && !voice; i++) voice = vs.filter(function (v) { return tests[i].test(v.name); })[0] || null;
    if (!voice) voice = vs[0] || null;
  }
  if (synth) { pickVoice(); if (synth.addEventListener) synth.addEventListener('voiceschanged', function () { voice = null; pickVoice(); }); }
  function hush() { speaking = false; if (synth) synth.cancel(); }
  function say(l) {
    if (audioEl || !synth || !voiceOn || voiceDead) return;
    if (!synth.getVoices().length) return;
    var u = new SpeechSynthesisUtterance(l.text);
    if (voice) u.voice = voice;
    u.rate = 0.94; u.pitch = 1;
    u.onstart = function () { heard = true; };
    u.onend = u.onerror = function () { speaking = false; };
    speaking = true; heard = false; spokeAt = performance.now(); speakUntil = spokeAt + (l.dur * 1.7 + 1.5) * 1000;
    synth.speak(u);
  }
  function cueFrom(x) { nextLine = 0; while (nextLine < lines.length && lines[nextLine].at < x - 0.05) nextLine++; }

  // A few soft sounds: footsteps, the jolt, and a bell for each idea.
  var ac = null;
  function tone(freq, dur, gain, drop) {
    if (!voiceOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), now = ac.currentTime;
      o.type = 'sine'; o.frequency.setValueAtTime(freq, now);
      if (drop) o.frequency.exponentialRampToValueAtTime(drop, now + dur);
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(gain, now + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + dur + 0.05);
    } catch (e) {}
  }
  var sounds = [[TJ, function () { tone(78, 0.34, 0.5, 38); }], [TJR, function () { tone(78, 0.25, 0.2, 40); }],
    [QUESTION + 0.2, function () { tone(440, 3.2, 0.05); tone(659.3, 3.2, 0.04); tone(880, 3.2, 0.03); }]];
  lands.forEach(function (l) {
    sounds.push([l - SH, function () { tone(150, 0.07, 0.05, 90); }]);
    sounds.push([replayTime(l), function () { tone(150, 0.07, 0.03, 90); }]);
  });
  cards.forEach(function (c, i) { var f = [880, 1108.7, 1318.5, 1760][i % 4]; sounds.push([c.at + 0.5, function () { tone(f, 2.2, 0.06); tone(f * 1.5, 2.2, 0.025); }]); });

  function fmt(x) { x = Math.max(0, Math.floor(x)); return Math.floor(x / 60) + ':' + ('0' + (x % 60)).slice(-2); }
  function ui() {
    if (document.activeElement !== seekEl || playing) seekEl.value = t;
    timeEl.textContent = fmt(t) + ' / ' + fmt(DUR);
  }
  function setPlaying(p) {
    playing = p;
    playBtn.textContent = p ? 'Pause' : 'Play'; playBtn.setAttribute('aria-label', p ? 'Pause' : 'Play');
    root.classList.toggle('is-playing', p);
    if (p) { last = performance.now(); if (audioEl) audioEl.play(); }
    else { hush(); if (audioEl) audioEl.pause(); }
  }
  function open() { if (!started) { started = true; root.classList.add('is-started'); startEl.hidden = true; } }
  function begin() {
    open();
    if (ended) { ended = false; endEl.hidden = true; seek(0); }
    setPlaying(true);
  }
  function seek(x) {
    t = clamp(x, 0, DUR); hush(); cueFrom(t);
    if (audioEl) audioEl.currentTime = t;
    if (ended && t < DUR - 0.2) { ended = false; endEl.hidden = true; }
    render(t); ui();
  }
  function finish() { setPlaying(false); ended = true; endEl.hidden = false; }
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.1, (now - last) / 1000), prev = t, i, nl;
    last = now;
    if (!playing) return;
    if (audioEl) t = audioEl.currentTime;
    else {
      nl = lines[nextLine];
      // A voice that never starts is a voice this browser does not have.
      if (speaking && !heard && now - spokeAt > 2500) { speaking = false; voiceDead = true; synth.cancel(); }
      if (nl && t + dt >= nl.at) {
        // Hold the picture rather than talk over the narrator.
        if (speaking && now < speakUntil) dt = 0;
        else { say(nl); nextLine++; }
      }
      t += dt;
    }
    for (i = 0; i < sounds.length; i++) if (sounds[i][0] > prev && sounds[i][0] <= t) sounds[i][1]();
    if (t >= DUR) { t = DUR; render(t); ui(); finish(); return; }
    render(t); ui();
  }

  function setToggle(btn, on) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  setToggle(ccBtn, ccOn); setToggle(voiceBtn, voiceOn); root.classList.toggle('fm-cc', ccOn);
  ccBtn.addEventListener('click', function () { ccOn = !ccOn; store.set('cc', ccOn); setToggle(ccBtn, ccOn); root.classList.toggle('fm-cc', ccOn); });
  voiceBtn.addEventListener('click', function () {
    voiceOn = !voiceOn; store.set('voice', voiceOn); setToggle(voiceBtn, voiceOn);
    if (!voiceOn) hush();
    if (audioEl) audioEl.muted = !voiceOn;
  });
  if (audioEl) audioEl.muted = !voiceOn;
  root.querySelector('[data-begin]').addEventListener('click', begin);
  root.querySelector('[data-replay]').addEventListener('click', begin);
  playBtn.addEventListener('click', function () { if (playing) setPlaying(false); else begin(); });
  frame.addEventListener('click', function (e) {
    if (e.target.closest('button, a') || !started || ended) return;
    if (playing) setPlaying(false); else begin();
  });
  seekEl.addEventListener('input', function () { open(); seek(+seekEl.value); });
  fullBtn.addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (player.requestFullscreen) player.requestFullscreen();
  });
  if (!player.requestFullscreen) fullBtn.hidden = true;
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input, textarea, a, button, summary') && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); if (playing) setPlaying(false); else begin(); }
    else if (e.key === 'ArrowRight' && started) { e.preventDefault(); seek(t + 5); }
    else if (e.key === 'ArrowLeft' && started) { e.preventDefault(); seek(t - 5); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) setPlaying(false); });
  window.addEventListener('pagehide', hush);

  // ?t=120 opens paused at that second, for sharing a moment or checking a scene.
  var m = /[?&]t=([\d.]+)/.exec(location.search);
  if (m) { open(); t = clamp(+m[1], 0, DUR); cueFrom(t); }
  render(t); ui();
  // Where each scene expects its narration, for whoever re-times the TOML.
  function r1(x) { return Math.round(x * 10) / 10; }
  window.__film = {
    seek: seek, play: begin, pause: function () { setPlaying(false); }, time: function () { return t; }, duration: DUR,
    cues: {
      lines: [1.2, 13, 35, 41.2, 50.6, 57.3, 61.2, 77.6, 83.8, 88, T5 + 0.5, T5 + 5, T5 + 15, T5 + 28.6, T6 + 1.5, T6 + 6.5,
        T7 + 1, T7 + 10.5, T7 + 15.5, T7 + 31.5, T8A + 1.5, T8A + 9.5, T8B + 2.5, T8C + 4.5, T9 + 2, T9 + 8].map(r1),
      cards: [[61.7, 67.2], [88.5, 94], [T5 + 29.6, T5 + 35.2], [T7 + 32, T7 + 38.5]].map(function (c) { return c.map(r1); })
    }
  };
  requestAnimationFrame(tick);
})();
