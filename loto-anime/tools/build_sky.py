"""Paints the anime summer sky: cumulus built from thousands of spheres, warped, lit from the sun and quantised to a few tones.
Panorama: u = azimuth 0..360 deg (0.5 = straight ahead, -z), v = elevation -6..62 deg. Writes assets/sky_day.jpg and assets/sky_gold.jpg"""
import os, time
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); W, H = 6144, 1160; rng = np.random.default_rng(11)
E0, E1 = -6., 62.
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(w, h, cells, seed, per=True):
    r = np.random.default_rng(seed); ch = max(2, int(cells * h / w)) + 3; g = r.random((ch, cells)); g = np.concatenate([g, g[:, :3]], 1); z = zoom(g, (h / (ch - 3) + 0, w / cells), order=3)
    z = z[:h, :w]; return (z - z.min()) / (z.max() - z.min())
def fbm(cells, seed, o=5): s = 0; a = .5
def fb(cells, seed, o=5):
    s = np.zeros((H, W)); a = .5
    for i in range(o): s += a * noise(W, H, cells * 2 ** i, seed + i); a *= .5
    return s - s.mean()
t0 = time.time()
wx, wy = fb(48, 1) * 60, fb(48, 9) * 60; f1, f2 = fb(200, 21, 4) * 16, fb(200, 31, 4) * 16
X, Y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); X = (X + wx + f1).astype(np.float32); Y = (Y + wy + f2).astype(np.float32)
yel = lambda e: (E1 - e) / (E1 - E0) * H; px = W / 360.
SUN = np.array([.55, -.62, .56]); SUN /= np.linalg.norm(SUN)                      # image space: x right, y down, z to the viewer
Zb = np.full((H, W), -1e9, np.float32); LIT = np.zeros((H, W), np.float32); BOT = np.zeros((H, W), np.float32); HAZ = np.zeros((H, W), np.float32)
def cloud(az, base, w, h, haze, z0, n=130):
    """one cumulus: az (deg), base elevation, width and height in deg"""
    global Zb
    cx, cy, w, h = (az % 360) * px, yel(base), w * px, h * px; P = []
    for i in range(n):
        u = rng.uniform(-1, 1); top = (1 - abs(u) ** 1.7) * (.62 + .38 * np.sin(u * 5.3 + az) * np.cos(u * 2.1 + az * 1.7)); v = rng.uniform(0, 1) ** .72 * top; r = (.085 + .13 * rng.random() * (1 - v * .5)) * min(w * .9, h * 1.7) * (1.12 - .55 * abs(u)); P.append((u * w * .5, -v * h, r, rng.uniform(-.5, .5) * r + (1 - v) * h * .30))
    P.append((0, -h * .2, h * .32, h * .1)); m = h * .34 + 90
    for sh in (-W, 0, W):
        x0, x1, y0, y1 = int(cx + sh - w * .62 - m), int(cx + sh + w * .62 + m), int(cy - h * 1.25 - m), int(cy + m * .8); x0, x1, y0, y1 = max(0, x0), min(W, x1), max(0, y0), min(H, y1)
        if x1 <= x0 or y1 <= y0: continue
        xs, ys = X[y0:y1, x0:x1] - cx - sh, Y[y0:y1, x0:x1] - cy; z = np.full(xs.shape, -1e9, np.float32); L = np.zeros(xs.shape, np.float32)
        for (a, b, r, zz) in P:
            dx, dy = xs - a, ys - b; k = r * r - dx * dx - dy * dy; ok = k > 0; q = np.sqrt(np.maximum(k, 0)); zz2 = np.where(ok, q + zz, -1e9); up = zz2 > z; z = np.where(up, zz2, z); L = np.where(up, (dx * SUN[0] + dy * SUN[1] + q * SUN[2]) / r, L)
        flat = ys < h * .055 + 6 * np.sin(xs * .03); ok = (z > -1e8) & flat; zz = z + z0; up = ok & (zz > Zb[y0:y1, x0:x1])
        for A_, V in ((LIT, L), (BOT, np.clip(-ys / h, 0, 1)), (HAZ, np.full(xs.shape, haze, np.float32)), (Zb, zz)): A_[y0:y1, x0:x1] = np.where(up, V, A_[y0:y1, x0:x1])
# far bank on the horizon, mid clouds, hero towers behind the plant
for i in range(46): cloud(i * 360 / 46 + rng.uniform(-3, 3), rng.uniform(.4, 2.0), rng.uniform(9, 19), rng.uniform(2.2, 5.5), .55, -9000 + i, 70)
for i in range(20): cloud(i * 18 + rng.uniform(-6, 6), rng.uniform(4, 9), rng.uniform(14, 26), rng.uniform(5, 9.5), .28, -5000 + i * 3, 110)
for az, b, w, h in ((206, 5, 46, 24), (150, 6, 34, 17), (252, 7, 30, 15), (98, 5, 40, 21), (318, 6, 44, 22), (30, 6, 38, 19)): cloud(az, b, w, h, .08, -1000 + az, 210)
for i in range(16): cloud(rng.uniform(0, 360), rng.uniform(26, 50), rng.uniform(9, 20), rng.uniform(2.4, 4.6), .05, 500 + i, 60)
M = gaussian_filter((Zb > -1e8).astype(np.float32), 1.1); M = np.clip((M - .25) / .5, 0, 1); L = gaussian_filter(LIT, 1.6) + fb(420, 51, 3) * .35; el = np.linspace(E1, E0, H)[:, None]
C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def grad(stops, x): ks = [s[0] for s in stops]; return np.stack([np.interp(x, ks, [C(s[1])[c] for s in stops]) for c in range(3)], -1)
wisp = np.clip(fb(9, 77, 6) * 2.6 + .02, 0, 1) * ss(6, 30, el) * .55; wisp = gaussian_filter(np.roll(wisp, 0), (1.5, 9))
def paint(name, sky, tones, haze, hz):
    img = np.repeat(grad(sky, el[:, 0])[:, None], W, 1); img = img + (C(tones[0]) - img) * wisp[..., None] * .8
    t = [ss(-.30, -.12, L), ss(.12, .26, L), ss(.50, .62, L)]; c = C(tones[3]) * np.ones(img.shape)
    for k, tone in zip(t, (tones[2], tones[1], tones[0])): c = c + (C(tone) - c) * k[..., None]
    c = c + (C(tones[4]) - c) * ((1 - ss(0, .5, BOT)) * .55)[..., None]; c = c + (C(haze) - c) * np.clip(HAZ + ss(9, -1, el) * .45, 0, .85)[..., None]
    img = img + (c - img) * M[..., None]; img = img + (C(hz) - img) * (ss(3.5, -1.5, el) * .8)[..., None]
    Image.fromarray((np.clip(img, 0, 1) * 255 + rng.random(img.shape)).clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, name), quality=93, subsampling=0)
paint('sky_day.jpg', [(-6, '#d9eef6'), (2, '#c6e6f6'), (12, '#8fcdf2'), (28, '#4fa3e6'), (62, '#1f6fcb')], ['#ffffff', '#eaf3fd', '#c3d7f2', '#9dbbe6', '#aec6ea'], '#d3e8f5', '#dcecf1')
paint('sky_gold.jpg', [(-6, '#ffd9a0'), (2, '#ffc98a'), (10, '#ffab7a'), (22, '#d98aa0'), (38, '#7f7fc2'), (62, '#3c559f')], ['#fff1cf', '#ffd4a1', '#e79a94', '#9c7cab', '#b583a5'], '#ffcf9c', '#ffd8a0')
print(f'{time.time() - t0:.1f}s')
