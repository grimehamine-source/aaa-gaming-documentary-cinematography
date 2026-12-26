#!/usr/bin/env python3
"""Cut the AI fight shots (ai/*.mp4) into the drawn film (raw.mp4) over score.wav.
Each row: film start, film end, clip, clip in-point, clip out-point. The clip part is
re-timed to fill its slot exactly; everything not listed stays the drawn film."""
import json, os, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
FPS, TOTAL = 24, 60.0
rows = json.load(open('cuts.json'))
f = lambda t: round(t * FPS)
rows.sort(key=lambda r: r[0])
for a, b in zip(rows, rows[1:]): assert f(a[1]) <= f(b[0]), f'overlap {a} {b}'
clips = sorted({r[2] for r in rows}); ix = {c: i + 1 for i, c in enumerate(clips)}
segs, t = [], 0.0
for r in rows:
    if f(r[0]) > f(t): segs.append((f(t), f(r[0]), None))
    segs.append((f(r[0]), f(r[1]), r)); t = r[1]
if f(TOTAL) > f(t): segs.append((f(t), f(TOTAL), None))
fc = []
for i, (a, b, r) in enumerate(segs):
    n = b - a
    if r is None: fc.append(f'[0:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS,setsar=1[s{i}]')
    else:
        k = (n / FPS) / (r[4] - r[3])
        fc.append(f'[{ix[r[2]]}:v]trim={r[3]}:{r[4]},setpts=(PTS-STARTPTS)*{k:.6f},fps={FPS},tpad=stop_mode=clone:stop=24,trim=end_frame={n},setpts=PTS-STARTPTS,'
                  f'scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,unsharp=5:5:0.6,setsar=1[s{i}]')
fc.append(''.join(f'[s{i}]' for i in range(len(segs))) + f'concat=n={len(segs)}:v=1:a=0,format=yuv420p[v]')
cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', 'raw.mp4']
for c in clips: cmd += ['-i', f'ai/{c}.mp4']
cmd += ['-i', 'score.wav', '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', f'{len(clips)+1}:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-t', str(TOTAL), '-movflags', '+faststart', sys.argv[1] if len(sys.argv) > 1 else 'Guerrab_vs_Sahhara_v2_1080p.mp4']
subprocess.run(cmd, check=True)
print('AI footage: %.1f s' % sum((b - a) / FPS for a, b, r in segs if r))
