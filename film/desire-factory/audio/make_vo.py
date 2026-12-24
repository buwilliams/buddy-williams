"""Speak the narration with a local open-source voice (Kokoro, runs offline; no speech API or key).
usage: make_vo.py [voice] [speed]   -> audio/vo/<id>.wav, 24 kHz mono"""
import json, sys, pathlib, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
here = pathlib.Path(__file__).parent
voice = sys.argv[1] if len(sys.argv) > 1 else "am_michael"
speed = float(sys.argv[2]) if len(sys.argv) > 2 else 0.9
k = Kokoro(str(here / "models/kokoro-v1.0.onnx"), str(here / "models/voices-v1.0.bin"))
out = here / "vo"; out.mkdir(exist_ok=True)
for line in json.load(open(here / "narration.json")):
    x, sr = k.create(line["text"], voice=voice, speed=speed, lang="en-us")
    x = np.asarray(x, dtype=np.float32)
    thr = 0.012 * np.max(np.abs(x)); idx = np.where(np.abs(x) > thr)[0]
    x = x[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.12 * sr)]
    sf.write(out / f"{line['id']}.wav", x, sr)
    print(line["id"], f"{len(x) / sr:5.2f}s", line["text"][:60], flush=True)
