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

# GUERRAB vs the Sahhara

A 60-second 2D anime short in `guerrab/`: a Marrakech water-seller superhero fights a witch who steals the city's water. Everything is drawn in code on a 2D canvas, with an original synthesised score.

- `art.js`: cel-shading, character rigs, Marrakech backgrounds, effects and the water dragon.
- `film.js`: the 13 shots, timing, camera and subtitles (Darija and English).
- `score.py`: music and sound effects (needs numpy).
- `build.sh`: renders the whole film (about 4 minutes on 4 cores). `node render.js stills 21 46.5` previews single frames.

Fonts: Reem Kufi and Bangers (SIL Open Font License, in `guerrab/fonts/`).

### AI fight shots

`guerrab/cut.py` cuts AI-generated clips (`guerrab/ai/teaser.mp4`, `guerrab/ai/duel.mp4`, not in git) into the drawn film,
re-timed to the score. The cut list is `guerrab/cuts.json`: film start, film end, clip, clip in, clip out.
Run `node render.js video 24 4` first (it makes `raw.mp4`), then `python3 cut.py`.
