# Desire Factory, the short film

The source for the film at [buddy-williams.com/desire-factory](https://buddy-williams.com/desire-factory):
a narrated cut-paper animation, 1920×1080 at 30 frames a second.

Every frame is drawn on a canvas as a pure function of time, so the film can be
rendered frame by frame and always comes out the same.

## Layout

- `film/` — the picture. `engine.js` (drawing, camera, light, grain), `kit.js`
  (the paper figure and props), `film.js` (scene registry), and the scenes:
  `scenes/common.js` (sky, cards, looks, shared props), `scenes/home.js` (the
  house and the glass of water), `scenes/town.js` (the town, the workshop, the
  machine, abundance), `scenes/after.js` (the ward, the birthday, the hill, the
  question).
- `film/timeline.json` — the one place timing lives: `marks` (when each scene
  beat happens, in seconds) and `vo` (when each narration take starts; `gaps`
  lengthens a pause inside a take so the picture can show what was just said).
- `audio/narration.json` — the narration, one take per line.
- `audio/vo/` — the recorded takes. `audio/make_vo.py` speaks them with a local
  open-source voice (Kokoro; it runs offline, with no speech service or key).
  To use another voice or a human reading, replace the `.wav` files and keep
  their names.
- `audio/build_audio.py` — places the takes, synthesises the score and sound
  effects, mixes and masters, and writes `desire-factory.vtt` (captions).
- `tools/snap.mjs` (contact sheets of chosen frames) and `tools/render.mjs`
  (the full render).

## Rebuild

```sh
cd tools && npm ci && cd ..                 # once; uses Playwright's Chromium
uv venv --python 3.12 .venv                  # once
uv pip install --python .venv/bin/python numpy scipy soundfile kokoro-onnx
# once, only to re-speak the narration: put kokoro-v1.0.onnx and voices-v1.0.bin
# (from the kokoro-onnx project's releases) in audio/models/
.venv/bin/python audio/make_vo.py am_michael 0.9

.venv/bin/python audio/build_audio.py        # audio/build/mix.wav + desire-factory.vtt
node tools/snap.mjs out/check.jpg 960x540 31.3 45.9 100 150   # look at frames
node tools/render.mjs out/desire-factory.mp4 1920x1080 --workers 14 --crf 26
```

Then copy `out/desire-factory.mp4`, a poster frame and `desire-factory.vtt` to
`website/static/film/`. If the narration changes, change it in
`audio/narration.json` and in `website/content/desire-factory.toml` (the written
narration under the player); a site test checks the two say the same words.

To move a moment, change its mark in `film/timeline.json`; the picture, the
score and the sound effects all follow the marks.
