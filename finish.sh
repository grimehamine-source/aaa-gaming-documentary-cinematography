#!/bin/bash
# Color grade + grain + vignette + score -> final 1080p and 4K (Lanczos upscale) masters
set -e
G="eq=contrast=1.10:saturation=0.90:gamma=0.97,curves=r='0/0 0.5/0.52 1/1':g='0/0 0.5/0.5 1/0.98':b='0/0.03 0.5/0.48 1/0.94',vignette=PI/5,noise=alls=7:allf=t,drawbox=x=0:y=0:w=iw:h=138:color=black:t=fill,drawbox=x=0:y=ih-138:w=iw:h=138:color=black:t=fill"
ffmpeg -y -loglevel error -i raw.mp4 -i score.wav -vf "$G" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest -movflags +faststart Forged_Worlds_1080p.mp4
ffmpeg -y -loglevel error -i raw.mp4 -i score.wav -vf "$G,scale=3840:2160:flags=lanczos" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest -movflags +faststart Forged_Worlds_4K.mp4
ls -la Forged_Worlds_*.mp4
