# aaa-gaming-documentary-cinematography

**FORGED WORLDS** is a 56-second cinematic documentary sequence, made entirely with free, open-source tools. It's an original world, with no real game's logos, names or characters.

- `scene.html`: the Three.js scene (terrain, water, trees, ruins, sky, sun) plus the camera moves, chapter cards and captions for each shot.
- `render.js`: renders the scene frame by frame in headless Chromium and pipes the frames into ffmpeg (`raw.mp4`).
- `score.py`: generates the original ambient score (`score.wav`, needs numpy).
- `finish.sh`: applies the grade, grain, vignette and letterbox, adds the score and exports the 1080p and 4K (upscaled) masters.

## Build

```bash
npm install
node render.js stills 6 16 27 37 47   # quick preview frames into stills/
node render.js video 24               # full render, about 25 min on CPU
python3 score.py
./finish.sh
```

Needs Node, Python 3 with numpy, ffmpeg and Playwright's Chromium. The rendered videos aren't kept in the repository.
