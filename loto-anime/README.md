# LOTO: a 3D anime safety film

A film of about 95 seconds in Moroccan Darija, with Arabic and French subtitles, on lockout/tagout (LOTO, *consignation*) in operational zones. Everything is modelled, animated, scored and rendered by the code in this folder. The rendered video isn't kept in the repository.

The six steps follow the French INRS brochure ED 6109 and the US OSHA standard 1910.147: prepare, stop, isolate, lock and tag, release the stored energy, verify. It isn't an official OCP procedure: have the site's HSE department approve it before using it for training.

- `film.html`, `src/film.js`: the film, shot by shot. Shots are timed on the words of the voice-over.
- `src/`: toon renderer (`engine.js`), characters (`head.js`, `character.js`), plant (`set.js`, `props.js`, `signs.js`), effects (`fx.js`), titles (`ui.js`).
- `script.json`: the lines, in Darija and French. `assets/vo/`: the recorded lines. `assets/vo.json`: their lengths, captions and mouth shapes.
- `tools/voice.py`, `tools/vo_timing.py`: speech synthesis, then cleaning and timing of the chosen takes.
- `tools/score.py`: original music, sound effects and final mix.
- `tools/flash.py`: checks that the finished film doesn't flicker more than the limit for photosensitive viewers.
- `tools/build_*.py`: build the meshes, clothes and skies in `assets/`.
- `look*.html`: small pages for checking one part on its own.

## Build

```bash
npm install                                                   # in the repository root
cd loto-anime
node tools/render.js stills film.html stills lock:0.5 60      # a shot (name:position) or a time in seconds
node tools/render.js cues film.html film.json                 # cue list for the sound
python3 tools/score.py film.json mix.wav --sf FluidR3_GM.sf2 --fluid fluidsynth --sfx <folder of sound effects>
node tools/render.js frames film.html part1.mp4 30 0 720      # frames 0 to 719; segments can run side by side
ffmpeg -f concat -i parts.txt -i mix.wav -c:v copy -c:a aac -b:a 256k -shortest film.mp4
python3 tools/flash.py film.mp4
```

Needs Node, Playwright's Chromium, ffmpeg, FluidSynth and Python 3 with numpy, scipy, soundfile and librosa. The voice also needs F5-TTS.

## Credits

- Voice: F5-TTS with the Habibi-TTS Darija weights (Apache-2.0); reference voices from the DODa corpus (CC BY 4.0).
- Music: original, played with the FluidR3 GM soundfont (MIT). Some effects come from Pixabay and aren't included here.
- Fonts: Barlow Condensed, Lalezar, Changa and Cairo (SIL Open Font License, texts in `assets/fonts/`).
- The OCP name and logo belong to OCP Group.
