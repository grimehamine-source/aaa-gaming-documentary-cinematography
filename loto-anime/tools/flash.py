"""Flash check for people sensitive to flickering pictures (after WCAG 2.3.1).

python3 tools/flash.py film.mp4

Counts, for every point of a small copy of the picture, pairs of opposing changes of 10 % or more in luminance
(darker side under .80), and pairs of changes to or from saturated red. The film is over the limit when a quarter
of the screen or more has over three such flashes within one second. Exit code 1 when it is over.
"""
import subprocess, sys
import numpy as np

W, H, FPS, LIMIT = 128, 72, 30, .25


def changes(v, step, ok):
    """True where a value turns back by at least `step` from its last extreme."""
    out = np.zeros(v.shape, bool); ext = v[0].copy(); up = np.ones(v.shape[1:], bool)
    for i in range(1, len(v)):
        x = v[i]; ext = np.where(np.where(up, x > ext, x < ext), x, ext)
        turn = (np.where(up, ext - x, x - ext) >= step) & ok(i, x, ext)
        out[i] = turn; up = np.where(turn, ~up, up); ext = np.where(turn, x, ext)
    return out


raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vf', f'fps={FPS},scale={W}:{H}:flags=area,format=rgb24', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
rgb = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255
lin = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
lum = lin @ np.array([.2126, .7152, .0722], np.float32)
red = np.clip((lin[..., 0] - lin[..., 1] - lin[..., 2]) * 320, 0, None)
sat = lin[..., 0] / (lin.sum(3) + 1e-6) >= .8

over = False
for name, turns in (('luminance', changes(lum, .10, lambda i, x, e: np.minimum(x, e) < .80)), ('red', changes(red, 20., lambda i, x, e: sat[i] | sat[i - 1]))):
    n = len(turns); c = np.cumsum(np.concatenate([np.zeros((1, H, W), np.int32), turns]), 0)
    area = np.array([(c[min(n, i + FPS)] - c[i] >= 7).mean() for i in range(n)]); over |= bool(area.max() >= LIMIT)
    print(f"{name}: at most {area.max() * 100:.0f} % of the screen, at {area.argmax() / FPS:.1f} s ({'OVER the limit' if area.max() >= LIMIT else 'within the limit'} of {LIMIT * 100:.0f} %)")
sys.exit(over)
