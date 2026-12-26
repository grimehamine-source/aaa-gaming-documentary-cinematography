#!/bin/bash
# Score + frames -> final film (about 3 minutes on 4 cores)
set -e; cd "$(dirname "$0")"
python3 score.py; node render.js video 24 4
ffmpeg -y -loglevel error -i raw.mp4 -i score.wav -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 256k -movflags +faststart Guerrab_vs_Sahhara_1080p.mp4
