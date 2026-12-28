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

Needs Node, Python 3 with numpy, ffmpeg and Playwright's Chromium. The full-size rendered videos aren't kept in the repository; the landing page has web-sized copies.

## Landing page

`site/` is a scroll-driven landing page: scrolling forges the world out of an empty plane, then moves through the film's chapters. It's plain HTML with no build step.

```bash
cd site && python3 -m http.server 8000   # then open http://localhost:8000
```

It has to be served over http, because the scroll film is fetched. To host it, publish the `site/` folder on any static host.

- `site-film/scene.html`: the scroll film's scene, a variant of `scene.html` with one continuous camera move and the forging effect.
- `node site-film/render.js stills 0 .3 1 2 3 4`: quick previews into `stills/`.
- `node site-film/render.js film`: re-renders the four clips, their posters and the label positions into `site/assets/`.
