// Desire Factory: steps through the beats one screen at a time, keeps the
// figure (what is → what is wanted) and the sky in step with the story, and
// remembers the reader's place in this browser. Nothing is sent anywhere.
// Without this script the page is a plain, stacked, readable document.
(function () {
  var root = document.querySelector("[data-df]");
  if (!root) return;
  document.documentElement.classList.add("df-js");

  var slice = Array.prototype.slice;
  var beats = slice.call(root.querySelectorAll(".df-beat"));
  var figure = root.querySelector("[data-figure]");
  var bar = root.querySelector(".df-bar");
  var backBtn = root.querySelector("[data-back]");
  var nextBtn = root.querySelector("[data-next]");
  var nextLabel = root.querySelector("[data-next-label]");
  var starLinks = slice.call(root.querySelectorAll("[data-star-link]"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var idx = 0;

  // ---- Saved place (this browser only) ----
  var KEY = "df-journey-v1";
  var store = { picks: {}, stars: [], memo: {}, last: "" };
  try {
    var saved = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (saved && typeof saved === "object") {
      store.picks = saved.picks || {};
      store.stars = saved.stars || [];
      store.memo = saved.memo || {};
      store.last = saved.last || "";
    }
  } catch (e) {}
  function save() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(store));
    } catch (e) {}
  }

  // ---- Sky: a few stars that twinkle, and many more that arrive at the end ----
  var sky = (function () {
    var canvas = root.querySelector(".df-stars");
    var ctx = canvas && canvas.getContext && canvas.getContext("2d");
    var stars = [];
    var w = 0;
    var h = 0;
    var bloom = 0;
    var bloomTo = 0;
    var warm = 0;
    var warmTo = 0;
    var last = 0;
    var ALWAYS = 60;
    var TOTAL = 520;

    // Small deterministic generator, so the sky is the same on every visit.
    var seed = 20261223;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }
    for (var i = 0; i < TOTAL; i++) {
      var size = rnd();
      stars.push({
        x: rnd(),
        y: rnd(),
        r: 0.45 + size * size * size * size * 1.7,
        phase: rnd() * 6.283,
        speed: 0.35 + rnd() * 1.1,
        tint: rnd(),
        at: i < ALWAYS ? -1 : (i - ALWAYS) / (TOTAL - ALWAYS),
      });
    }

    function resize() {
      if (!ctx) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }

    function draw(now) {
      if (!ctx) return;
      var t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        if (s.at >= 0) {
          var shown = (bloom * 1.25 - s.at) * 4;
          if (shown <= 0) continue;
          a *= Math.min(1, shown);
        }
        // Keep the lower sky calm so text stays easy to read.
        if (s.y > 0.4) a *= 0.42;
        var amber = s.tint < warm * 0.55;
        var rgb = amber ? "255,214,165" : "226,238,255";
        var x = s.x * w;
        var y = s.y * h;
        if (s.r > 1.3) {
          // A soft halo for the few brightest stars.
          var halo = ctx.createRadialGradient(x, y, 0, x, y, s.r * 4);
          halo.addColorStop(0, "rgba(" + rgb + "," + (a * 0.3).toFixed(3) + ")");
          halo.addColorStop(1, "rgba(" + rgb + ",0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(x, y, s.r * 4, 0, 6.283);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(" + rgb + "," + (a * 0.9).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, 6.283);
        ctx.fill();
      }
    }

    function frame(now) {
      window.requestAnimationFrame(frame);
      if (document.hidden || now - last < 33) return;
      last = now;
      bloom += (bloomTo - bloom) * 0.03;
      warm += (warmTo - warm) * 0.03;
      draw(now);
    }

    if (ctx) {
      window.addEventListener("resize", resize);
      resize();
      if (!reduce) window.requestAnimationFrame(frame);
    }

    return {
      set: function (wantBloom, wantWarm) {
        bloomTo = wantBloom ? 1 : 0;
        warmTo = wantWarm ? 1 : 0;
        if (reduce) {
          bloom = bloomTo;
          warm = warmTo;
          draw(0);
        }
      },
    };
  })();

  // ---- The figure ----
  var FIG = ["is", "wanted", "path", "travel", "solid", "many", "mirror", "warm", "bloom", "drift"];
  var PULSE = ["pulse-is", "pulse-wanted", "pulse-path"];

  // A beat with no `fig` keeps the figure as the beat before it left it.
  (function () {
    var carry = "none";
    beats.forEach(function (b) {
      var stepFigs = slice
        .call(b.querySelectorAll(".df-step[data-fig]"))
        .map(function (st) {
          return st.dataset.fig;
        });
      b._figBase = b.dataset.fig || carry;
      b._figDone = b.dataset.figAfter || stepFigs[stepFigs.length - 1] || b._figBase;
      // Emphasis belongs to its moment; it is not handed on to the next beat.
      carry = b._figDone
        .split(/\s+/)
        .filter(function (t) {
          return t.indexOf("pulse-") !== 0 && t !== "hero" && t !== "drift";
        })
        .join(" ");
    });
  })();

  function setFigure(spec) {
    var tokens = spec.split(/\s+/);
    function has(t) {
      return tokens.indexOf(t) >= 0;
    }
    figure.classList.toggle("is-none", has("none"));
    figure.classList.toggle("is-hero", has("hero"));
    FIG.forEach(function (t) {
      figure.classList.toggle("has-" + t, has(t));
    });
    PULSE.forEach(function (t) {
      figure.classList.toggle(t, has(t));
    });
    root.classList.toggle("is-warm", has("warm"));
    sky.set(has("bloom"), has("warm"));
  }

  function setSubLabels(values) {
    ["is", "wanted", "path"].forEach(function (k) {
      var el = figure.querySelector('[data-fig-sub="' + k + '"]');
      if (el) el.textContent = (values && values[k]) || "";
    });
  }

  // ---- Kinds of beat ----
  function setupAsk(b) {
    var questions = slice.call(b.querySelectorAll("[data-q]"));
    var reveal = b.querySelector(".df-reveal");
    var picks = store.picks[b.id] || [];
    b._done = false;
    b._blocked = function () {
      return !b._done;
    };

    function settle(qi, pick) {
      var q = questions[qi];
      var answers = (q.dataset.answer || "").split(",");
      var picked = null;
      slice.call(q.querySelectorAll(".df-choice")).forEach(function (btn) {
        btn.disabled = true;
        if (btn.dataset.i === String(pick)) {
          picked = btn;
          btn.classList.add("is-picked");
        }
        if (answers.indexOf(btn.dataset.i) >= 0) btn.classList.add("is-answer");
        // Once a choice is made the others fall away, so the answer has room.
        if (btn !== picked && answers.indexOf(btn.dataset.i) < 0) btn.classList.add("is-dropped");
      });
      var after = q.querySelector(".df-after");
      if (after) {
        if (picked && picked.dataset.reply) after.innerHTML = picked.dataset.reply;
        if (after.innerHTML.trim()) after.classList.add("is-shown");
      }
      if (qi === 0 && b.dataset.remember && picked) {
        store.memo[b.dataset.remember] = picked.textContent.trim();
      }
      if (qi + 1 < questions.length) {
        questions[qi + 1].classList.add("is-shown");
      } else {
        if (reveal) reveal.classList.add("is-shown");
        b._done = true;
      }
    }

    if (questions[0]) questions[0].classList.add("is-shown");
    questions.forEach(function (q, qi) {
      q.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest(".df-choice") : null;
        if (!btn || btn.disabled) return;
        picks[qi] = Number(btn.dataset.i);
        store.picks[b.id] = picks;
        settle(qi, picks[qi]);
        save();
        if (beats[idx] !== b) return;
        refresh();
        var target = b._done ? reveal : questions[qi + 1];
        bringIntoView(target, q);
        if (b._done && !nextBtn.hidden) nextBtn.focus({ preventScroll: true });
      });
    });
    for (var qi = 0; qi < questions.length; qi++) {
      if (!picks[qi]) break;
      settle(qi, picks[qi]);
    }

    if (b.dataset.recall) {
      b._onShow = function () {
        var out = b.querySelector("[data-recall-out]");
        var value = store.memo[b.dataset.recall];
        if (!out || !value) return;
        out.querySelector("strong").textContent = value;
        out.classList.add("is-shown");
      };
    }
  }

  function setupExamples(b) {
    var tabs = slice.call(b.querySelectorAll("[data-ex]"));
    var panels = slice.call(b.querySelectorAll("[data-ex-panel]"));
    var current = 0;
    function select(n) {
      current = n;
      tabs.forEach(function (t, i) {
        t.setAttribute("aria-pressed", i === n ? "true" : "false");
      });
      panels.forEach(function (p, i) {
        p.classList.toggle("is-current", i === n);
      });
      if (beats[idx] === b) labels();
    }
    function labels() {
      var t = tabs[current];
      if (t) setSubLabels({ is: t.dataset.is, wanted: t.dataset.wanted, path: t.dataset.path });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        select(i);
      });
    });
    b._onShow = labels;
    select(0);
  }

  // A scene shows one step at a time. Each step can change the figure, and the
  // scene's picture (if it has one) is told which steps have been reached.
  function setupScene(b) {
    var steps = slice.call(b.querySelectorAll(".df-step"));
    if (!steps.length) return;
    var art = b.querySelector("[data-art]");
    var timed = art ? slice.call(art.querySelectorAll("[data-from]")) : [];
    var chain = art ? art.querySelector("[data-chain]") : null;
    var nodes = chain ? slice.call(chain.querySelectorAll("[data-node]")) : [];
    var at = 0;

    // How far through the part this scene is counts toward the constellation.
    b._units = steps.length;
    b._pos = function () {
      return at;
    };

    function figAt(k) {
      for (var i = k; i >= 0; i--) if (steps[i].dataset.fig) return steps[i].dataset.fig;
      return b._figBase;
    }
    function set(k) {
      at = k;
      steps.forEach(function (st, i) {
        st.classList.toggle("is-current", i === k);
      });
      if (art) {
        steps.forEach(function (_, i) {
          art.classList.toggle("s" + i, i <= k);
        });
        timed.forEach(function (el) {
          var from = Number(el.dataset.from);
          var until = el.dataset.until === undefined ? Infinity : Number(el.dataset.until);
          el.classList.toggle("is-on", k >= from && k <= until);
        });
        // The chain's frontier: stars already reached, and the one now wanted.
        var nodeAt = steps[k].dataset.node;
        var front = Math.min(nodeAt === undefined ? k : Number(nodeAt), nodes.length - 1);
        nodes.forEach(function (n, i) {
          n.classList.toggle("is-had", i < front);
          n.classList.toggle("is-wanted", i === front);
        });
      }
      b._figNow = figAt(k);
    }
    b._enter = function (backward) {
      set(backward ? steps.length - 1 : 0);
    };
    b._advance = function () {
      if (at >= steps.length - 1) return null;
      set(at + 1);
      return steps[at];
    };
    b._retreat = function () {
      if (at <= 0) return false;
      set(at - 1);
      return true;
    };
    set(0);
  }

  // Layers open one at a time; Continue opens the next until all are open.
  function setupLayers(b) {
    var steps = slice.call(b.querySelectorAll("[data-step]"));
    var shown = 0;
    function open() {
      var el = steps[shown];
      el.classList.add("is-shown");
      shown += 1;
      return el;
    }
    if (steps.length) open();
    b._advance = function () {
      if (shown >= steps.length) return null;
      return open();
    };
    b._nextLabel = function () {
      if (shown >= steps.length) return "";
      return steps[shown].classList.contains("df-layer") ? "Next level" : "Continue";
    };
  }

  function setupDial(b) {
    var dial = b.querySelector("[data-dial]");
    var pips = slice.call(b.querySelectorAll(".df-pip"));
    var panels = slice.call(b.querySelectorAll("[data-level-panel]"));
    var layers = slice.call(b.querySelectorAll(".df-dial-layer"));
    var note = b.querySelector(".df-note");
    var level = 0;
    var reached = 0;
    function set(n) {
      level = n;
      reached = Math.max(reached, n);
      var you = Number(panels[n].dataset.you);
      dial.style.setProperty("--dial", panels.length > 1 ? n / (panels.length - 1) : 1);
      pips.forEach(function (p, i) {
        p.classList.toggle("is-current", i === n);
        p.classList.toggle("is-passed", i < n);
        p.setAttribute("aria-pressed", i === n ? "true" : "false");
      });
      panels.forEach(function (p, i) {
        p.classList.toggle("is-current", i === n);
      });
      layers.forEach(function (l) {
        l.classList.toggle("is-you", Number(l.dataset.layer) <= you);
      });
    }
    pips.forEach(function (p, i) {
      p.addEventListener("click", function () {
        set(i);
        if (beats[idx] === b) refresh();
      });
    });
    function noteOpen() {
      return !note || note.classList.contains("is-shown");
    }
    b._advance = function () {
      if (reached < panels.length - 1) {
        set(Math.min(level + 1, panels.length - 1));
        return dial;
      }
      if (!noteOpen()) {
        note.classList.add("is-shown");
        return note;
      }
      return null;
    };
    b._nextLabel = function () {
      if (reached < panels.length - 1) return "Turn the dial";
      return "";
    };
    if (panels.length) set(0);
  }

  beats.forEach(function (b) {
    var kind = b.dataset.kind;
    if (kind === "scene") setupScene(b);
    else if (kind === "ask") setupAsk(b);
    else if (kind === "examples") setupExamples(b);
    else if (kind === "layers") setupLayers(b);
    else if (kind === "dial") setupDial(b);
  });

  // ---- Dots: where the reader is in the whole part ----
  // One dot for every step in the part, grouped by screen, so the row shows
  // how much the part holds and not just the current screen.
  var NO_DOTS = { title: 1, part: 1, star: 1, end: 1 };
  var partScreens = {};
  beats.forEach(function (b) {
    if (NO_DOTS[b.dataset.kind]) return;
    (partScreens[b.dataset.part] = partScreens[b.dataset.part] || []).push(b);
  });
  Object.keys(partScreens).forEach(function (part) {
    var screens = partScreens[part];
    var total = screens.reduce(function (n, x) {
      return n + (x._units || 1);
    }, 0);
    if (total < 2) return;
    var before = 0;
    screens.forEach(function (b) {
      var pips = document.createElement("div");
      pips.className = "df-pips";
      pips.setAttribute("aria-hidden", "true");
      screens.forEach(function (x) {
        var group = document.createElement("i");
        for (var k = 0; k < (x._units || 1); k++) group.appendChild(document.createElement("span"));
        pips.appendChild(group);
      });
      var steps = b.querySelector(".df-steps");
      if (steps) steps.insertAdjacentElement("afterend", pips);
      else b.appendChild(pips);
      b._pips = slice.call(pips.querySelectorAll("span"));
      b._pipsBefore = before;
      before += b._units || 1;
    });
  });

  function drawPips(b) {
    if (!b._pips) return;
    var at = b._pipsBefore + (b._pos ? b._pos() : 0);
    b._pips.forEach(function (pip, i) {
      pip.classList.toggle("is-on", i === at);
      pip.classList.toggle("is-done", i < at);
    });
  }

  // ---- Moving between beats ----
  function indexOfId(id) {
    for (var i = 0; i < beats.length; i++) if (beats[i].id === id) return i;
    return -1;
  }

  // The words scroll inside their own frame (or the page, on short screens).
  var scroller = root.querySelector(".df-beats");
  function framed() {
    return window.getComputedStyle(scroller).overflowY === "auto";
  }

  function bringIntoView(el, fallback) {
    el = el || fallback;
    if (!el) return;
    var rect = el.getBoundingClientRect();
    var inFrame = framed();
    var box = scroller.getBoundingClientRect();
    var ceiling = (inFrame ? box.top : 70) + 22;
    var floor = (inFrame ? box.bottom : window.innerHeight - bar.offsetHeight) - 26;
    if (rect.bottom <= floor && rect.top >= ceiling) return;
    // Show as much as fits, never pushing its first line out of view.
    var shift = Math.min(rect.top - ceiling, rect.bottom - floor);
    var behavior = reduce ? "auto" : "smooth";
    if (inFrame) scroller.scrollTo({ top: Math.max(0, scroller.scrollTop + shift), behavior: behavior });
    else window.scrollTo({ top: Math.max(0, window.pageYOffset + shift), behavior: behavior });
  }

  function measure() {
    var header = document.querySelector(".site-header");
    if (header) root.style.setProperty("--df-header", header.offsetHeight + "px");
  }
  measure();
  window.addEventListener("resize", measure);

  function refresh() {
    var b = beats[idx];
    var kind = b.dataset.kind;
    setFigure(b._figNow || (b._done ? b._figDone : b._figBase));
    figure.classList.toggle("is-aside", !!b.querySelector("[data-art]"));

    var blocked = b._blocked ? b._blocked() : false;
    nextBtn.hidden = kind === "title" || kind === "end" || blocked;
    backBtn.hidden = kind === "title";
    var label = b._nextLabel ? b._nextLabel() : "";
    if (!label) {
      var after = beats[idx + 1];
      label = after && after.dataset.kind === "end" ? "The constellation" : "Continue";
    }
    nextLabel.textContent = label;
    bar.classList.toggle("is-quiet", kind === "title");

    starLinks.forEach(function (a) {
      a.classList.toggle("is-earned", store.stars.indexOf(Number(a.dataset.starLink)) >= 0);
    });
    drawProgress(b, kind);
    drawPips(b);
  }

  // The constellation in the bar is the progress bar. Each star is where a
  // part begins, so clicking a star puts the light on it. The line leaving a
  // star fills as the reader moves through that part, and a point of light
  // marks where they are; the last line runs to a small end point.
  var segs = slice.call(root.querySelectorAll("[data-seg]"));
  var here = root.querySelector("[data-here]");

  function partFraction(b, kind) {
    if (kind === "star") return 1;
    var part = b.dataset.part;
    var done = 0;
    var total = 0;
    beats.forEach(function (x, i) {
      if (x.dataset.part !== part || x.dataset.kind === "star") return;
      var units = x._units || 1;
      total += units;
      if (i < idx) done += units;
      else if (i === idx) done += x._pos ? x._pos() : 0;
    });
    return total ? done / total : 0;
  }

  function drawProgress(b, kind) {
    if (!segs.length) return;
    var part = b.dataset.part;
    var frac = partFraction(b, kind);
    var spot = null;
    segs.forEach(function (seg) {
      var d = seg.dataset;
      var link = root.querySelector('[data-part-link="' + d.seg + '"]');
      var earned = link && store.stars.indexOf(Number(link.dataset.starLink)) >= 0;
      var mine = d.seg === part;
      var f = earned ? 1 : mine ? frac : 0;
      var x0 = Number(d.x0), y0 = Number(d.y0), x1 = Number(d.x1), y1 = Number(d.y1);
      seg.setAttribute("x2", x0 + (x1 - x0) * f);
      seg.setAttribute("y2", y0 + (y1 - y0) * f);
      if (mine) spot = [x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac];
    });
    if (!spot) {
      // Before the first part the light waits at the start; after the last, at the last star.
      var edge = kind === "end" ? segs[segs.length - 1].dataset : segs[0].dataset;
      spot = kind === "end" ? [Number(edge.x1), Number(edge.y1)] : [Number(edge.x0), Number(edge.y0)];
    }
    if (here) {
      here.style.left = (spot[0] / 200) * 100 + "%";
      here.style.top = (spot[1] / 40) * 100 + "%";
    }
  }

  var steppingBack = false;

  function show(i, first) {
    i = Math.max(0, Math.min(beats.length - 1, i));
    var backward = i < idx;
    idx = i;
    var b = beats[idx];
    var kind = b.dataset.kind;
    beats.forEach(function (x) {
      x.classList.toggle("is-active", x === b);
    });
    root.dataset.kind = kind;
    root.dataset.depth = b.dataset.part || "0";
    document.body.dataset.dfKind = kind;

    setSubLabels(null);
    if (b._enter) b._enter(backward && steppingBack);
    steppingBack = false;
    if (b._onShow) b._onShow();
    if (kind === "star") {
      var n = Number(b.dataset.star);
      if (store.stars.indexOf(n) < 0) store.stars.push(n);
    }
    if (kind !== "title") store.last = b.id;
    save();
    refresh();

    scroller.scrollTop = 0;
    window.scrollTo(0, 0);
    if (!first) {
      var focus = b.querySelector("[data-focus]");
      if (focus) focus.focus({ preventScroll: true });
    }
  }

  function go(i) {
    i = Math.max(0, Math.min(beats.length - 1, i));
    var id = beats[i].id;
    if (window.location.hash.slice(1) === id) show(i);
    else window.location.hash = id;
  }

  function next() {
    var b = beats[idx];
    if (b._blocked && b._blocked()) return;
    var opened = b._advance ? b._advance() : null;
    if (opened) {
      refresh();
      bringIntoView(opened);
      return;
    }
    go(idx + 1);
  }

  function fromHash(first) {
    var i = indexOfId(window.location.hash.slice(1));
    show(i < 0 ? 0 : i, first === true);
  }

  function back() {
    var b = beats[idx];
    if (b._retreat && b._retreat()) {
      refresh();
      return;
    }
    // Stepping back lands on the end of the previous scene, not its start.
    steppingBack = true;
    go(idx - 1);
  }

  nextBtn.addEventListener("click", next);
  backBtn.addEventListener("click", back);
  window.addEventListener("hashchange", fromHash);

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = e.target && e.target.tagName;
    var onControl = tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "TEXTAREA";
    if (e.key === "ArrowRight" || (e.key === "Enter" && !onControl)) {
      if (beats[idx].dataset.kind === "title") go(1);
      else if (!nextBtn.hidden) next();
    } else if (e.key === "ArrowLeft") {
      if (!backBtn.hidden) back();
    }
  });

  var resume = root.querySelector("[data-resume]");
  if (resume && store.last && indexOfId(store.last) > 1) {
    resume.setAttribute("href", "#" + store.last);
    resume.classList.add("is-shown");
  }

  function resetAll() {
    try {
      window.localStorage.removeItem(KEY);
    } catch (e) {}
    window.location.href = window.location.pathname;
  }

  var restart = root.querySelector("[data-restart]");
  if (restart) restart.addEventListener("click", resetAll);

  // Reset in the bar clears answers and stars, so it asks for a second tap.
  var resetBtn = root.querySelector("[data-reset]");
  if (resetBtn) {
    var resetLabel = resetBtn.textContent;
    var armed = null;
    resetBtn.addEventListener("click", function () {
      if (armed) {
        resetAll();
        return;
      }
      resetBtn.textContent = resetBtn.dataset.confirm;
      resetBtn.classList.add("is-armed");
      armed = window.setTimeout(function () {
        armed = null;
        resetBtn.textContent = resetLabel;
        resetBtn.classList.remove("is-armed");
      }, 3500);
    });
  }

  fromHash(true);
})();
