#!/usr/bin/env python
"""Desire Factory soundtrack: narration placement, synthesised score, sound effects, mix, master.

Re-runnable. Reads all timing from ../film/timeline.json and the takes in vo/.
Run:  .venv/bin/python audio/build_audio.py
Writes audio/build/{mix,vo,music,sfx}.wav (48 kHz stereo), report.json, and ../desire-factory.vtt
"""
import json, re, subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "build"; OUT.mkdir(exist_ok=True)
TL = json.loads((ROOT.parent / "film" / "timeline.json").read_text())
TEXT = {n["id"]: n["text"] for n in json.loads((ROOT / "narration.json").read_text())}
SR = 48000
DUR = float(TL["duration"]); N = int(round(DUR * SR))
BEAT = 60.0 / float(TL["bpm"]); BAR = 4 * BEAT
M = TL["marks"]
rng = np.random.default_rng(1224)


# ----------------------------------------------------------------- helpers
def db(x): return 20 * np.log10(max(float(x), 1e-12))
def lin(d): return 10 ** (d / 20)
def midi(m): return 440.0 * 2 ** ((m - 69) / 12)
def filt(x, kind, f, order=2): return signal.sosfilt(signal.butter(order, f, kind, fs=SR, output="sos"), x, axis=0)
def tarr(d): return np.arange(int(d * SR)) / SR
def buf(): return np.zeros((N, 2))


def fade(x, a=0.003, r=0.01):
    x = x.copy(); na, nr = min(int(a * SR), len(x)), min(int(r * SR), len(x))
    if na: x[:na] = (x[:na].T * np.linspace(0, 1, na)).T
    if nr: x[-nr:] = (x[-nr:].T * np.linspace(1, 0, nr)).T
    return x


def put(b, t, x, gain=1.0, pan=0.0):
    """Add mono (pan -1..1, equal power) or stereo x into buffer b at time t."""
    i = int(round(t * SR))
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.4142
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), N - i)
    if n > 0: b[i:i + n] += x[:n] * gain


def make_ir(decay, lp, seed, pre=0.012, hp=180):
    r = np.random.default_rng(seed); t = tarr(decay * 1.3)
    ir = r.normal(size=(len(t), 2)) * np.exp(-6.9 * t / decay)[:, None]
    ir = filt(filt(ir, "low", lp), "high", hp)
    ir = np.concatenate([np.zeros((int(pre * SR), 2)), ir])
    return ir / np.sqrt(np.sum(ir ** 2, 0))


def reverb(x, ir):
    if x.ndim == 1: x = np.stack([x, x], 1)
    return np.stack([signal.fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)


IR_ROOM = make_ir(0.5, 4200, 11)
IR_HALL = make_ir(2.6, 5200, 12, pre=0.024)


# ------------------------------------------------------------- instruments
def felt(m, dur, v=0.5):
    """Soft felt piano, additive, mono."""
    t = tarr(dur + 0.6); f = midi(m); y = np.zeros(len(t))
    for n in range(1, 9):
        fn = f * n * np.sqrt(1 + 0.0004 * n * n)
        if fn > 7000: break
        y += (1 / n ** (1.5 + (1 - v))) * np.sin(2 * np.pi * fn * t + rng.uniform(0, 6.28)) * np.exp(-t * (0.8 + 0.5 * n) * (f / 220) ** 0.4)
    y += filt(rng.normal(size=len(t)), "low", 700) * np.exp(-t * 90) * 0.4
    k, rel = int(dur * SR), int(0.4 * SR); env = np.ones(len(t))
    env[k:k + rel] = np.linspace(1, 0, rel)[:len(env[k:k + rel])]; env[k + rel:] = 0
    na = int(0.010 * SR); env[:na] *= np.linspace(0, 1, na)
    return filt(y * env * v, "low", 2800)


def bass(m, dur, v=0.8):
    t = tarr(dur + 0.1); ph = 2 * np.pi * np.cumsum(midi(m) * (1 + 0.02 * np.exp(-t * 45))) / SR
    y = np.sin(ph) + 0.4 * np.sin(2 * ph) * np.exp(-t * 3) + 0.2 * np.sin(3 * ph) * np.exp(-t * 6)
    y *= np.minimum(1, t / 0.03) * np.exp(-t * 1.1)
    return filt(fade(y, 0.004, 0.09) * v, "low", 700)


def pad(notes, dur, v=0.3, cutoff=1200, attack=0.8, release=1.4):
    """Warm detuned strings -> stereo."""
    t = tarr(dur + release); y = np.zeros((len(t), 2))
    for m in notes:
        for j, cents in enumerate((-7, 0, 7)):
            f = midi(m) * 2 ** (cents / 1200); ph = 2 * np.pi * f * t; s = np.zeros(len(t))
            for n in range(1, min(12, int(cutoff * 1.6 / f)) + 1):
                s += np.sin(n * ph + rng.uniform(0, 6.28)) / n * (1 / (1 + (n * f / cutoff) ** 2))
            a = ((-0.7, 0.0, 0.7)[j] + 1) * np.pi / 4
            y[:, 0] += s * np.cos(a); y[:, 1] += s * np.sin(a)
    env = np.minimum(1, t / attack); k = int(dur * SR); env[k:] *= np.linspace(1, 0, len(t) - k) ** 1.5
    return y * env[:, None] * v / max(1, len(notes)) ** 0.5


def glock(m, v=0.4, d=1.4):
    t = tarr(d); f = midi(m)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 4.2) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 12) \
        + 0.1 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 26) * (f * 5.4 < 9000)
    return fade(y, 0.002, 0.05) * v


def noise(d, lo, hi, env):
    t = tarr(d); return filt(rng.normal(size=len(t)), "band", [lo, hi]) * env(t)


def thud(v=1.0, f0=70, d=0.22):
    t = tarr(d); y = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-t * 40))) / SR) * np.exp(-t * 26)
    y += filt(rng.normal(size=len(t)), "low", 900) * np.exp(-t * 90) * 0.5
    return fade(y, 0.001, 0.03) * v


def step(v=1.0):
    """A bare foot on a wooden floor."""
    t = tarr(0.16)
    y = np.sin(2 * np.pi * np.cumsum(95 * (1 + 0.5 * np.exp(-t * 60))) / SR) * np.exp(-t * 38) * 0.7
    y += filt(rng.normal(size=len(t)), "band", [300, 1700]) * np.exp(-t * 70) * 0.5
    return fade(y, 0.002, 0.02) * v


def creak(v=1.0):
    t = tarr(0.34); f = 420 + 160 * np.sin(2 * np.pi * 2.2 * t) + 60 * rng.normal()
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / t[-1]) ** 2
    return filt(filt(y, "band", [500, 2400]), "low", 2600) * 0.25 * v


def rustle(v=1.0, d=0.5):
    t = tarr(d); env = np.clip(np.sin(np.pi * t / t[-1]), 0, None) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t + rng.uniform(0, 6)))
    return filt(rng.normal(size=len(t)), "band", [1400, 6000]) * env * 0.5 * v


def whoosh(d=0.5, v=1.0, up=True):
    t = tarr(d); x = rng.normal(size=len(t)); w = t / t[-1]
    if not up: w = 1 - w
    y = filt(x, "band", [300, 1100]) * (1 - w) + filt(x, "band", [1100, 4200]) * w
    return y * np.sin(np.pi * t / t[-1]) ** 2 * v


def pop(f=600, v=1.0):
    t = tarr(0.12); return fade(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.7 * np.exp(-t * 60))) / SR) * np.exp(-t * 34), 0.001, 0.02) * v


def clink(v=1.0, f=2300):
    t = tarr(0.5); y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dcy) for r, a, dcy in ((1, 1, 16), (2.32, 0.5, 24), (3.9, 0.25, 34)))
    return fade(y, 0.0008, 0.05) * 0.4 * v


def flip(v=1.0):
    t = tarr(0.09); return filt(rng.normal(size=len(t)), "band", [1800, 7000]) * np.minimum(1, t / 0.004) * np.exp(-t * 60) * v


def bonk(v=1.0):
    """A gentle 'not that': two falling soft notes."""
    y = np.zeros(int(0.5 * SR))
    for i, m in enumerate((58, 53)):
        t = tarr(0.26); n = (np.sin(2 * np.pi * midi(m) * t) + 0.3 * np.sin(2 * np.pi * midi(m) * 2 * t)) * np.exp(-t * 13)
        k = int(i * 0.15 * SR); y[k:k + len(n)] += fade(n, 0.004, 0.03)
    return y * 0.5 * v


def clap(v=1.0):
    t = tarr(0.2); env = np.zeros(len(t))
    for tp in (0, 0.011, 0.023):
        i = int(tp * SR); env[i:] = np.maximum(env[i:], np.exp(-(t[i:] - tp) * 30))
    return filt(rng.normal(size=len(t)), "band", [800, 2600]) * env * v


def water(d, v=1.0, fill=False):
    """Running water; with fill=True the pitch of the filling glass rises."""
    t = tarr(d); x = rng.normal(size=len(t))
    y = filt(x, "band", [900, 5200]) * (0.75 + 0.25 * filt(rng.normal(size=len(t)), "low", 18) * 6).clip(0.3, 1.4)
    if fill:
        f = 280 * (1 + 2.2 * (t / t[-1]) ** 1.6)
        y = y + 0.9 * np.sin(2 * np.pi * np.cumsum(f) / SR) * filt(np.abs(rng.normal(size=len(t))), "low", 30) * 1.4
    return fade(y, 0.06, 0.12) * 0.3 * v


def rumble(d, v=1.0):
    t = tarr(d); y = filt(rng.normal(size=len(t)), "band", [40, 320]) * 2 + filt(rng.normal(size=len(t)), "band", [320, 2200]) * 0.4
    return y * v


# ---------------------------------------------------------------- narration
def pauses(x, sr):
    fr = int(0.01 * sr); e = np.sqrt((x[:len(x) // fr * fr].reshape(-1, fr) ** 2).mean(1)); q = e < 0.035 * e.max()
    out, i = [], 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            if j - i >= 9 and i > 3 and j < len(q) - 3: out.append((i * 0.01, (j - i) * 0.01))
            i = j
        else: i += 1
    return out


def load_vo(v):
    x, sr = sf.read(ROOT / "vo" / (v["k"] + ".wav"))
    if x.ndim > 1: x = x.mean(1)
    # lengthen chosen pauses so the picture has time to show what was just said
    for at, extra in sorted(v.get("gaps", []), reverse=True):
        ps = pauses(x, sr); p = min(ps, key=lambda q: abs(q[0] - at)); assert abs(p[0] - at) < 0.25, (v["k"], at, ps)
        k = int((p[0] + p[1] / 2) * sr); x = np.concatenate([x[:k], np.zeros(int(extra * sr)), x[k:]])
    x = signal.resample_poly(x, SR, sr); x = filt(x, "high", 80, 2)
    fr = int(0.02 * SR); frames = x[:len(x) // fr * fr].reshape(-1, fr); e = np.sqrt((frames ** 2).mean(1))
    gate = e > max(e.max() * 0.06, 1e-4)
    x = x * lin(-19.0 - db(np.sqrt((frames[gate] ** 2).mean())))
    env = np.sqrt(uniform_filter1d(x ** 2, int(0.012 * SR)) + 1e-12)
    g = uniform_filter1d(-np.maximum(0, 20 * np.log10(env) + 17.0) * (1 - 1 / 2.5), int(0.06 * SR))
    x = x * 10 ** (g / 20) * lin(1.5)
    x = np.tanh(x / 0.5) * 0.5
    # a little warmth and air
    x = x + 0.18 * filt(x, "low", 220) + 0.1 * filt(x, "high", 5200)
    return fade(x, 0.004, 0.03)


def build_vo():
    b, spans = buf(), []
    for v in TL["vo"]:
        x = load_vo(v); t0 = float(v["t"])
        put(b, t0, x)
        put(b, t0, reverb(np.concatenate([x, np.zeros(int(0.8 * SR))]), IR_ROOM), lin(-21))
        spans.append((v["k"], t0, t0 + len(x) / SR))
    return b, spans


# ------------------------------------------------------------------ music
CH = {
    "D":   (38, [50, 57, 62, 64, 66], [62, 66, 69, 74, 76, 74, 69, 66]),
    "D/F": (42, [54, 57, 62, 66, 69], [62, 66, 69, 74, 78, 74, 69, 66]),
    "Bm":  (35, [47, 54, 59, 62, 66], [59, 62, 66, 71, 74, 71, 66, 62]),
    "G":   (43, [43, 50, 55, 59, 62, 66], [55, 59, 62, 67, 71, 67, 62, 59]),
    "A":   (45, [45, 52, 57, 61, 64], [57, 61, 64, 69, 73, 69, 64, 61]),
    "As":  (45, [45, 52, 57, 62, 64], [57, 62, 64, 69, 74, 69, 64, 62]),
    "Em":  (40, [40, 47, 52, 55, 59, 62], [52, 55, 59, 64, 67, 64, 59, 55]),
    "F#m": (42, [42, 49, 54, 57, 61], [54, 57, 61, 66, 69, 66, 61, 57]),
}
PENT = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]


def section(d, t0, t1, prog, lvl, v=1.0):
    """Lay bars of a progression from t0 to t1. lvl: 0.5 pad only .. 4 everything."""
    bar = 0
    while t0 + bar * BAR < t1 - 0.3:
        tb = t0 + bar * BAR; left = min(BAR, t1 - tb); root, pd, arp = CH[prog[bar % len(prog)]]
        L = lvl(tb) if callable(lvl) else lvl
        put(d, tb - 0.25, pad(pd, left + 0.25, 0.2 * v * min(1.2, 0.55 + 0.2 * L), cutoff=900 + 320 * L))
        if L >= 3.5: put(d, tb - 0.25, pad([n + 12 for n in pd[-3:]], left + 0.25, 0.1 * v, cutoff=2600))
        if L >= 1:
            stepn = 1.0 if L < 2 else 0.5 if L < 4 else 0.25
            k = 0
            while k * stepn * BEAT < left - 0.05:
                m = arp[k % len(arp)] + (12 if (L >= 4 and k % 4 == 3) else 0)
                acc = 1.0 if k % (2 / stepn) == 0 else 0.72
                put(d, tb + k * stepn * BEAT + rng.uniform(-0.008, 0.008), felt(m, 1.4 * BEAT, 0.34 * acc * (0.8 + 0.1 * L)), 0.9 * v, 0.25 * np.sin(k * 1.7))
                k += 1
        if L >= 2:
            for bt in ((0,) if L < 3 else (0, 2.5) if L < 4 else (0, 1.5, 2, 3.5)):
                if bt * BEAT < left - 0.2: put(d, tb + bt * BEAT, bass(root, 1.6 * BEAT, 0.55), 0.9 * v)
        if L >= 3:
            for bt in (0, 2):
                if bt * BEAT < left - 0.2: put(d, tb + bt * BEAT, glock(arp[3] + 12, 0.16), 0.9 * v, 0.4 if bt else -0.4)
        bar += 1


def bloom(d, t, name="D", v=1.0, long=5.0):
    """A chord opening under an idea card."""
    root, pd, arp = CH[name]
    put(d, t - 0.5, pad(pd + [pd[-1] + 5], long, 0.2 * v, cutoff=2200, attack=1.0, release=2.4))
    put(d, t, bass(root, 3.0, 0.6), 0.7 * v)
    for i, m in enumerate([arp[0], arp[1], arp[2], arp[3], arp[3] + 5, arp[3] + 12]):
        put(d, t + i * 0.13, felt(m, 2.4, 0.36), 0.7 * v, -0.4 + 0.16 * i)
        put(d, t + 0.1 + i * 0.13, glock(m + 12, 0.14), v, 0.4 - 0.16 * i)


MOTIF = [(0, 74), (1, 81), (2, 78), (3.5, 76), (4, 74), (6, 69), (7, 71), (8, 74)]


def motif(d, t, v=1.0, upto=99):
    for bt, m in MOTIF:
        if bt < upto: put(d, t + bt * BEAT, felt(m, 2.2 * BEAT, 0.42), v, 0.1)


def twinkles(d, t0, t1, rate, v=1.0, hi=0):
    t = t0
    while t < t1:
        put(d, t, glock(PENT[rng.integers(3 + hi, len(PENT))] + 12, 0.1 * rng.uniform(0.5, 1)), v, rng.uniform(-0.8, 0.8))
        t += rng.exponential(1 / rate)


def build_music():
    d = buf()
    # the sky
    put(d, 0, pad([38, 50, 57, 62, 64], M["bed"] + 1.5, 0.3, cutoff=1300, attack=3.0, release=3.0))
    twinkles(d, 0.6, M["bed"], 0.9)
    motif(d, 2.0 + BEAT * 0, 0.85)
    # the house at night
    jolt = M["walk"] + 9.92
    section(d, M["bed"] + 0.6, M["walk"], ["Bm", "G"], 0.5, 0.75)
    section(d, M["walk"], jolt - 0.3, ["Bm", "G", "Bm", "Em"], 1, 0.7)
    put(d, jolt, felt(38, 2.4, 0.7), 0.9); put(d, jolt, felt(39, 2.4, 0.6), 0.8); put(d, jolt, bass(26, 1.6, 0.9), 0.8)
    # the replay: a patient pulse, one beat per guess
    jr = M["replay"] + (8.24 - 2.3) + (9.92 - 8.24) / 0.46
    section(d, M["replay"], jr - 0.4, ["D", "D", "G", "As"], lambda t: 1 if t < M["replay"] + 4 else 2, 0.8)
    put(d, jr, bass(27, 1.4, 0.8), 0.7)
    put(d, M["fix"], pad(CH["G"][1], 3.0, 0.22, cutoff=1600)); put(d, M["fix"] + 0.1, glock(79, 0.2)); put(d, M["fix"] + 0.3, glock(86, 0.16), 1, 0.3)
    bloom(d, M["card1"], "D")
    # water
    section(d, M["sink"], M["wide"], ["D", "Bm", "G", "As"], 1, 0.8)
    section(d, M["wide"], M["card2"] - 0.2, ["G", "A"], 2, 0.85)
    bloom(d, M["card2"], "D")
    # the town: it opens out
    section(d, M["pipe"], M["cities"], ["Bm", "G", "D"], lambda t: 2, 0.9)
    section(d, M["cities"], M["moon"], ["D", "Bm"], 3, 0.95)
    section(d, M["moon"], M["name"], ["G", "As"], lambda t: 3 if t < M["moon"] + 3 else 4, 0.9)
    bloom(d, M["name"], "D", 1.15, 6.5)
    section(d, M["name"] + 0.4, M["short"] - 0.4, ["D", "G"], 2, 0.8)
    # short of one thing
    k = 0
    while M["short"] + k * BEAT < M["minds"] - 0.5:
        put(d, M["short"] + k * BEAT, felt(66, 1.0, 0.3), 0.8, -0.1); k += 1
    put(d, M["short"], pad([47, 54, 59, 62], M["machine"] - M["short"] - 0.6, 0.2, cutoff=800, attack=1.5, release=2.0))
    # the machine
    section(d, M["machine"], M["guess"] + 4.2, ["Em", "As"], 1, 0.8)
    put(d, M["guess"] + 5.1, pad(CH["D"][1], 2.6, 0.26, cutoff=2000, attack=0.3))
    section(d, M["trait"], M["learn"], ["G", "A"], 1, 0.85)
    section(d, M["learn"], M["copy"], ["Bm", "G"], lambda t: 2 if t < M["learn"] + 2 else 4, 0.85)
    section(d, M["copy"], M["abund"], ["As", "A"], 4, 0.95)
    # abundance
    bloom(d, M["abund"] + 0.2, "D", 1.2, 7.0)
    section(d, M["abund"] + 0.2, M["clinic"] - 0.6, ["D", "Bm", "G", "As"], 4, 0.88)
    bloom(d, M["card3"], "G", 0.9)
    twinkles(d, M["abund"] + 1, M["clinic"] - 1, 3.0, 0.9)
    # not enough, then enough
    section(d, M["clinic"], M["enough"], ["Bm", "F#m", "G", "Em"], 1, 0.75)
    section(d, M["enough"], M["table"], ["D", "A", "Bm", "G"], lambda t: 2 if t < M["enough"] + 3.5 else 3, 0.95)
    section(d, M["table"], M["change"], ["G", "D/F", "A", "D"], 3, 0.9)
    # what we are
    section(d, M["change"], M["change"] + 3.6, ["G"], 0.5, 0.9)
    section(d, M["change"] + 3.6, M["close"] - 0.4, ["D/F", "G", "As", "D"], lambda t: 2 if t < M["change"] + 7 else 4, 1.0)
    twinkles(d, M["change"] + 3.4, M["close"], 2.6, 0.9, hi=2)
    # the glass; the question
    put(d, M["close"], pad([38, 50, 57, 62], M["ask"] - M["close"] + 0.5, 0.26, cutoff=1100, attack=1.5, release=2.5))
    motif(d, M["close"] + 0.5, 0.8, upto=4.5)
    for i, m in enumerate([62, 69, 74, 78, 81, 86, 90]):
        put(d, M["ask"] + 0.3 + i * 0.52, felt(m, 2.6, 0.4), 0.9, -0.4 + 0.13 * i); put(d, M["ask"] + 0.36 + i * 0.52, glock(m + 12, 0.1), 1, 0.4 - 0.13 * i)
    bloom(d, M["ask"] + 4.1, "D", 1.1, 9.0)
    twinkles(d, M["ask"] + 1, M["end"] + 6, 1.4, 0.8, hi=2)
    section(d, M["ask"] + 4.1 + BAR, M["end"], ["G", "D"], 1, 0.8)
    put(d, M["end"] - 0.4, pad([38, 50, 57, 62, 64, 66], DUR - M["end"] - 2.4, 0.3, cutoff=1500, attack=1.2, release=3.0))
    motif(d, M["end"] + 0.4, 0.85, upto=4.5)
    put(d, M["end"] + 0.4 + 4.6 * BEAT, felt(62, 4.0, 0.42), 0.9); put(d, M["end"] + 0.4 + 4.6 * BEAT, bass(38, 4.0, 0.6), 0.8)
    d = filt(d, "high", 34)
    d = d + reverb(d, IR_HALL) * lin(-9)
    # fade out
    n = int(2.4 * SR); d[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
    return d * lin(-14.0)


# -------------------------------------------------------------------- sfx
def build_sfx():
    b = buf(); W, S = M["walk"], M["sink"]
    lands = [0.62, 1.24, 1.86, 2.48] + [3.2 + k * 0.72 for k in range(9)]
    # night air under the whole house sequence, and under the town
    for a, z, g in ((0, M["pipe"] + 3, 0.05), (M["pipe"], M["short"], 0.07), (M["abund"], M["clinic"], 0.06), (M["table"], DUR - 1, 0.07)):
        n = int((z - a) * SR); tt = np.arange(n) / SR
        air = filt(rng.normal(size=(n, 2)), "band", [120, 700]) * (1 + 0.3 * np.sin(2 * np.pi * 0.11 * tt + 1))[:, None]
        put(b, a, air * (np.minimum(1, tt / 2) * np.minimum(1, (tt[-1] - tt) / 2))[:, None], g)
    # bed
    put(b, M["bed"] + 1.7, rustle(0.8, 1.1), 0.6, -0.3); put(b, M["bed"] + 6.7, rustle(0.8, 1.2), 0.6, -0.3)
    put(b, M["bed"] + 3.55, pop(520, 0.6), 0.5, -0.2); put(b, M["bed"] + 3.62, glock(86, 0.25), 0.6, -0.2)
    put(b, M["bed"] + 7.0, pop(420, 0.4), 0.4, -0.2); put(b, M["bed"] + 7.2, glock(93, 0.2), 0.6, -0.2)
    for k in range(int((W - M["bed"]) / 1.0)): put(b, M["bed"] + 0.3 + k, pop(1500 if k % 2 else 1250, 0.12), 0.35, -0.5)   # the clock
    # the walk
    for i, l in enumerate(lands):
        put(b, W + l, step(0.8), 0.9, -0.5 + i * 0.07)
        if i in (4, 7, 9, 11): put(b, W + l + 0.03, creak(0.7), 0.5, -0.2 + i * 0.05)
    put(b, W + 9.92, thud(1.0, 62, 0.3), 1.3, 0.2); put(b, W + 9.88, rustle(0.9, 0.35), 0.7, 0.2); put(b, W + 10.82, step(0.9), 0.9, 0.3)
    # rewind
    d = M["replay"] - M["rew"] - 0.3; t = tarr(d)
    rw = np.sin(2 * np.pi * np.cumsum(500 + 1700 * (t / d) ** 1.4 + 60 * np.sin(2 * np.pi * 31 * t)) / SR) * 0.25 + filt(rng.normal(size=len(t)), "band", [1500, 6000]) * 0.3 * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * t))
    put(b, M["rew"], fade(rw, 0.05, 0.08), 0.3)
    # replay: each guess, a soft tick just before the foot arrives
    def rt(w): return M["replay"] + (w - 2.3) if w <= 8.24 else M["replay"] + (8.24 - 2.3) + (w - 8.24) / 0.46
    for i, l in enumerate(lands):
        if l < 2.3: continue
        put(b, rt(l) - 0.3, glock(74 + (i % 5) * 2, 0.18, 0.6), 0.7, 0.0)
        put(b, rt(l), step(0.7), 0.8, -0.2 + i * 0.05)
    put(b, rt(9.02) - 0.2, glock(86, 0.2, 0.9), 0.7)
    put(b, rt(9.92), thud(1.0, 62, 0.3), 1.2, 0.2); put(b, rt(9.92) + 0.02, bonk(0.9), 0.9, 0.1)
    put(b, M["fix"] - 0.1, whoosh(0.7, 0.5, up=False), 0.6); put(b, M["fix"] + 0.6, thud(0.5, 90, 0.16), 0.7)
    # the sink
    for i in range(5): put(b, S + 0.6 * (i + 1), step(0.75), 0.85, 0.25 + i * 0.05)
    s0 = S + 3.1
    put(b, s0 + 0.5, clink(0.7), 0.6, 0.4); put(b, s0 + 1.5, creak(0.6), 0.5, 0.5)
    put(b, s0 + 1.85, water(1.7, 1.0, fill=True), 0.85, 0.4)
    for k, tg in enumerate((4.75, 5.3, 5.85, 6.35)): put(b, s0 + tg, pop(210 - k * 12, 0.7), 0.55, 0.35)
    put(b, s0 + 7.9, clink(0.6, 1900), 0.5, 0.4)
    for j, m in enumerate((86, 90, 93)): put(b, s0 + 3.65 + j * 0.08, glock(m, 0.2), 0.7, 0.3)
    # the route lights up
    for i in range(8): put(b, M["path"] + 0.2 + i * 0.4, glock(PENT[i] + 12, 0.16, 0.9), 0.7, -0.6 + i * 0.17)
    # the pipe and the town
    P0 = M["pipe"]
    put(b, P0 + 1.6, water(8.0, 0.6) * np.linspace(1, 0.3, int(8.0 * SR)), 0.5, 0.0)
    put(b, P0 + 1.4, whoosh(1.4, 0.6), 0.6)
    for k in range(5): put(b, P0 + 5.6 + k * 0.9, creak(0.5), 0.35, 0.3)
    for i in range(9):
        put(b, M["cities"] + i * 0.2, whoosh(1.3, 0.35), 0.5, -0.8 + i * 0.2); put(b, M["cities"] + i * 0.2 + 1.4, thud(0.5, 55, 0.2), 0.5, -0.8 + i * 0.2)
        put(b, M["cities"] + 1.9 + i * 0.45, glock(PENT[i % 8] + 12, 0.1), 0.6, -0.8 + i * 0.2)
    put(b, M["medicine"] + 1.1, glock(81, 0.2), 0.7); put(b, M["medicine"] + 1.3, glock(86, 0.2), 0.7, 0.2); put(b, M["medicine"] + 1.5, glock(90, 0.2), 0.7, 0.4)
    for k in range(16): put(b, M["name"] + 0.5 + k * 0.27 + 1.25, glock(PENT[(k * 2) % 11] + 12, 0.13, 1.0), 0.7, -0.7 + k * 0.09)
    # the rocket
    d = 6.0; t = tarr(d); env = np.minimum(1, t / 0.5) * np.exp(-np.maximum(0, t - 1.2) * 0.75)
    put(b, M["moon"] + 0.5, np.stack([rumble(d), rumble(d)], 1) * env[:, None], 0.22)
    put(b, M["moon"] + 0.5, whoosh(3.5, 0.8), 0.5, 0.3)
    for i, m in enumerate((86, 90, 93, 98)): put(b, M["moon"] + 5.2 + i * 0.09, glock(m, 0.22), 0.8, 0.5)
    # the workshop
    T0 = M["short"]
    for k in range(int((M["machine"] - T0) / 0.9)): put(b, T0 + 0.5 + k * 0.9, pop(1400 if k % 2 else 1180, 0.14), 0.4, -0.4)
    for k in range(9): put(b, T0 + 0.7 + k * 0.42, rustle(0.5, 0.25), 0.4, 0.6 - k * 0.1)
    t = T0 + 0.4
    while t < M["minds"] - 0.6:
        put(b, t, flip(0.4), 0.35, -0.45); t += rng.uniform(0.11, 0.3)
    put(b, M["minds"] - 0.25, whoosh(0.6, 0.4), 0.4)
    t = T0 + 2.48
    while t < M["abund"] - 0.5:
        put(b, t, glock(81, 0.12, 0.7), 0.6, -0.45); t += 2.8
    # building the machine
    for k in range(9): put(b, M["machine"] + 0.6 + k * 0.33, pop(700 + 60 * (k % 4), 0.3), 0.45, -0.2 + 0.05 * k)
    for k in range(4): put(b, M["machine"] + 1.0 + k * 0.7, clink(0.3, 1500 + k * 180), 0.4, 0.2)
    hm = tarr(1.6); put(b, M["machine"] + 3.3, fade(np.sin(2 * np.pi * np.cumsum(180 + 260 * (hm / 1.6) ** 2) / SR) * 0.3, 0.3, 0.6), 0.4)
    for i, m in enumerate((74, 78, 81)): put(b, M["machine"] + 4.3 + i * 0.1, glock(m, 0.22), 0.8)
    # three guesses
    for i in range(3):
        a = M["guess"] + i * 2.1
        put(b, a, flip(0.8), 0.6)
        if i < 2: put(b, a + 0.9, bonk(0.9), 0.9)
        else:
            for j, m in enumerate((74, 78, 81, 86)): put(b, a + 0.9 + j * 0.09, glock(m, 0.26), 0.9, -0.2 + 0.15 * j)
            for j in range(10): put(b, a + 1.2 + j * 0.16 + rng.uniform(-0.03, 0.03), clap(0.5), 0.4, rng.uniform(-0.6, 0.6))
    # the trait handed over, then the stairs again inside the machine
    for i in range(9): put(b, M["trait"] + 0.5 + i * 0.19, glock(PENT[min(10, i + 1)] + 12, 0.1 + 0.008 * i, 0.8), 0.7, -0.4 + i * 0.09)
    put(b, M["trait"] + 2.2, glock(98, 0.2), 0.8)
    for i in range(4): put(b, M["trait"] + 2.3 + i * 0.2 + 0.1, glock(78 + i * 2, 0.16, 0.5), 0.7)
    put(b, M["trait"] + 3.3, bonk(0.7), 0.7); put(b, M["trait"] + 3.8, glock(86, 0.2), 0.8); put(b, M["trait"] + 3.9, glock(93, 0.16), 0.8, 0.2)
    # learning: three cards, each harder than the last
    for i, q in enumerate((0, 1.25, 2.5)):
        put(b, M["learn"] + q, flip(0.7), 0.55); put(b, M["learn"] + q + 0.4, flip(0.6), 0.5)
        for j, m in enumerate((74 + i * 4, 81 + i * 4)): put(b, M["learn"] + q + 0.52 + j * 0.09, glock(m, 0.2, 0.9), 0.8, -0.2 + 0.2 * j)
    # copies
    for i in range(26):
        put(b, M["copy"] + 0.2 + i * (M["abund"] - M["copy"] - 0.6) / 26, pop(500 + 60 * (i % 7), 0.4), 0.5, rng.uniform(-0.4, 0.8))
        put(b, M["copy"] + 0.25 + i * (M["abund"] - M["copy"] - 0.6) / 26, glock(PENT[(i * 3) % 11] + 12, 0.09, 0.6), 0.6, rng.uniform(-0.4, 0.8))
    # the ward
    C0, E0 = M["clinic"], M["enough"]
    for k in range(int((E0 - C0) / 1.25)): put(b, C0 + 0.6 + k * 1.25, fade(np.sin(2 * np.pi * 880 * tarr(0.09)) * 0.2, 0.005, 0.03), 0.22, 0.6)
    for a in (1.0, 2.9, 6.9): put(b, C0 + a, rustle(0.4, 0.4), 0.4)
    for i in range(3):
        a = E0 + 0.2 + i * 0.7
        put(b, a + 0.3, whoosh(1.6, 0.4, up=False), 0.45, 0.6 - i * 0.5); put(b, a + 2.6, glock(81 + i * 2, 0.2), 0.7, -0.5 + i * 0.5)
        if i < 2: put(b, a + 3.5, clink(0.5, 2100 + i * 200), 0.5, -0.5 + i * 0.5)
        w = (a + 4.2) if i < 2 else E0 + 4.8
        for j, m in enumerate((74, 78, 81)): put(b, w + j * 0.08, glock(m + i * 2, 0.2), 0.8, -0.5 + i * 0.5)
    put(b, E0 + 3.4, clink(0.5, 2500), 0.5, 0.4)
    for k in range(7): put(b, E0 + 5 + k * 0.57, clink(0.3, 2000 + k * 90), 0.4, 0.75)
    # the birthday
    TB = M["table"]; blow = TB + 4.6
    for j in range(17): put(b, TB + 0.6 + j * 0.19 + rng.uniform(-0.05, 0.05), clap(0.4), 0.3, rng.uniform(-0.7, 0.7))
    for k, a in enumerate((1.3, 2.2, 3.4, 4.3)): put(b, TB + a, clink(0.4, 1700 + k * 240), 0.4, -0.5 + k * 0.35)
    put(b, blow, noise(1.8, 500, 3200, lambda t: np.minimum(1, t / 0.15) * np.exp(-np.maximum(0, t - 1.0) * 5)) * 0.5, 0.6, 0.25)
    put(b, blow + 1.75, noise(1.1, 700, 4200, lambda t: np.minimum(1, t / 0.1) * np.exp(-np.maximum(0, t - 0.6) * 6)) * 0.4, 0.55, -0.3)
    for j in range(44): put(b, blow + 3.0 + j * 0.085 + rng.uniform(-0.04, 0.04), clap(0.6 * (1 - j / 60)), 0.42, rng.uniform(-0.8, 0.8))
    # the hill
    H0 = M["change"]
    for i in range(30): put(b, H0 + 3.4 + i * 0.16, glock(PENT[rng.integers(4, 11)] + 12, 0.05 + 0.004 * i, 0.7), 0.6, rng.uniform(-0.7, 0.7))
    put(b, H0 + 3.2, whoosh(4.6, 0.35), 0.5)
    # the glass and the star
    put(b, M["close"] + 0.8, clink(0.35, 2600), 0.4)
    put(b, M["ask"] - 0.6, glock(93, 0.2), 0.7); put(b, M["ask"] - 0.5, whoosh(4.6, 0.3), 0.4)
    put(b, M["ask"] + 4.3, glock(98, 0.24, 2.2), 0.8)
    b = b + reverb(b, IR_ROOM) * lin(-13) + reverb(b, IR_HALL) * lin(-24)
    return b * lin(-7.0)


# ------------------------------------------------------------- mix/master
def duck_curve(vo, depth_db, att=0.15, rel=0.5):
    mono = np.abs(vo).max(1); hop = 480
    e = np.sqrt(np.maximum(uniform_filter1d(mono ** 2, int(0.03 * SR)), 0))[::hop]
    pres = np.clip((20 * np.log10(e + 1e-9) + 42) / 10, 0, 1)
    la = int(0.08 * SR / hop); pres = np.concatenate([pres[la:], np.zeros(la)])
    ca, cr = np.exp(-hop / SR / (att / 2.2)), np.exp(-hop / SR / (rel / 2.2))
    g = np.zeros(len(pres)); s = 0.0
    for i, p in enumerate(pres):
        c = ca if p > s else cr; s = c * s + (1 - c) * p; g[i] = s
    g = np.interp(np.arange(N), np.arange(len(g)) * hop, g)
    return 10 ** (-depth_db * g / 20)


def limiter(x, ceil_db=-1.6):
    pk = np.abs(x).max(1); g = np.minimum(1.0, lin(ceil_db) / np.maximum(pk, 1e-9)); w = int(0.005 * SR)
    g = uniform_filter1d(minimum_filter1d(g, 2 * w + 1), w)
    return x * g[:, None], float(g.min())


def ebur(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = r[r.rfind("Summary:"):]
    return dict(I=float(re.search(r"I:\s+(-?[\d.]+) LUFS", s).group(1)), LRA=float(re.search(r"LRA:\s+(-?[\d.]+) LU", s).group(1)), TP=float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", s).group(1)))


def stamp(t):
    return f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{t % 60:06.3f}"


def write_vtt(spans):
    """One cue per take; long takes split at their sentence or clause break."""
    cues = []
    for k, a, z in spans:
        text = TEXT[k]; parts = [text]
        if len(text) > 62:
            mid = len(text) / 2; cuts = [m.end() for m in re.finditer(r"[,:.] ", text)]
            if cuts:
                c = min(cuts, key=lambda i: abs(i - mid)); parts = [text[:c].strip(), text[c:].strip()]
        if len(parts) == 1: cues.append((a, z + 0.35, text))
        else:
            cut = a + (z - a) * len(parts[0]) / len(text)
            cues.append((a, cut, parts[0])); cues.append((cut, z + 0.35, parts[1]))
    out = ["WEBVTT", ""]
    for i, (a, z, text) in enumerate(cues):
        if i + 1 < len(cues): z = min(z, cues[i + 1][0] - 0.02)
        out += [f"{stamp(a)} --> {stamp(z)}", text, ""]
    (ROOT.parent / "desire-factory.vtt").write_text("\n".join(out))


def main():
    print("voice ...", flush=True); vo, spans = build_vo()
    print("music ...", flush=True); music = build_music()
    print("sfx ...", flush=True); sfx = build_sfx()
    music_d = music * duck_curve(vo, 9.5, rel=0.7)[:, None]; sfx_d = sfx * duck_curve(vo, 4.0)[:, None]
    pre = vo + music_d + sfx_d
    tmp = OUT / "_pre.wav"; gain = 1.0
    for _ in range(4):
        y, gmin = limiter(pre * gain); sf.write(tmp, y, SR, subtype="PCM_24"); m = ebur(tmp)
        if abs(m["I"] + 16.0) < 0.15: break
        gain *= lin(-16.0 - m["I"])
    tmp.unlink(); assert len(y) == N
    sf.write(OUT / "mix.wav", y, SR, subtype="PCM_24")
    for name, x in (("vo", vo), ("music", music_d), ("sfx", sfx_d)): sf.write(OUT / f"{name}.wav", x * gain, SR, subtype="PCM_16")
    write_vtt(spans)
    lv = lambda x: round(db(np.sqrt(np.mean(x ** 2))), 1)
    rep = dict(master=m, master_gain_db=round(db(gain), 2), limiter_max_reduction_db=round(db(gmin), 2), rms_db=dict(vo=lv(vo * gain), music=lv(music_d * gain), sfx=lv(sfx_d * gain)),
               spans=[(k, round(a, 2), round(z, 2)) for k, a, z in spans], duration=N / SR)
    (OUT / "report.json").write_text(json.dumps(rep, indent=1)); print(json.dumps(rep))


if __name__ == "__main__":
    main()
