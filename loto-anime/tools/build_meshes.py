"""Sculpts the organic parts of the characters (head, hands, boots, helmet, goggles) as signed
distance fields / parametric surfaces and packs them into assets/meshes.bin + meshes.json.
Units: centimetres, y up, z forward.   Usage: python build_meshes.py"""
import json, os, sys, time
import numpy as np
from skimage import measure
import fast_simplification

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
A = np.array

# ------------------------------------------------------------------ sdf kit
def L(v): return np.sqrt((v * v).sum(-1))
def ell(p, c, r):
    q = p - A(c, float); r = A(r, float)
    k0 = L(q / r); k1 = L(q / (r * r)) + 1e-9
    return k0 * (k0 - 1) / k1
def sph(p, c, r): return L(p - A(c, float)) - r
def cone(p, a, b, ra, rb):
    a = A(a, float); b = A(b, float); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return L(p - a - t[..., None] * ab) - (ra + (rb - ra) * t)
def rbox(p, c, h, r):
    q = np.abs(p - A(c, float)) - (A(h, float) - r)
    return L(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mir(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def grad(f, p, e=.05):
    g = np.stack([f(p + A(d) * e) - f(p - A(d) * e) for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1))], -1)
    return g / (L(g)[..., None] + 1e-9)

def mesh(f, lo, hi, step, tris):
    lo, hi = A(lo, float), A(hi, float); n = np.ceil((hi - lo) / step).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * step for i in range(3)]
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
    v, t, _, _ = measure.marching_cubes(f(P).astype(np.float32), 0, spacing=(step,) * 3)
    v = v + lo; t = t[:, ::-1]
    if len(t) > tris:
        v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), 1 - tris / len(t), agg=3)
    v = v.astype(np.float64)
    for _ in range(3): v = v - grad(f, v) * f(v)[:, None]          # snap back to the surface
    # outward winding
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    fn = np.cross(b - a, c - a); g = grad(f, (a + b + c) / 3)
    flip = (fn * g).sum(-1) < 0; t = t.copy(); t[flip] = t[flip][:, ::-1]
    return v, t

store = {}
def put(name, v, t, n, **attr):
    store[name] = dict(position=v, normal=n, index=t, **attr)
    print(f'{name:16s} {len(v):6d} v {len(t):6d} t')

# ------------------------------------------------------------------ head
def angle(p): return np.degrees(np.arctan2(np.abs(p[..., 0]), p[..., 2] + 2.0))
def interp(x, xs, ys): return np.interp(x, xs, ys)

def cheekline(a): return interp(a, [0, 14, 24, 34, 48, 62, 74, 84, 92], [-8.7, -8.4, -7.0, -5.3, -4.2, -3.3, -2.0, .4, 5.0])
def beard(p):
    """signed value, >0 inside the beard (cm-ish)"""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); a = angle(p)
    jaw = np.minimum(cheekline(a) - y, (96 - a) * .16); jaw = np.minimum(jaw, y + 12.9 + .16 * (z - 4))
    stache = np.minimum(.80 - np.abs(y + 4.72 + .07 * ax + .030 * ax ** 2), 3.6 - ax); stache = np.minimum(stache, .16 + ax * 1.2)
    side = np.minimum(.72 - np.abs(ax - 3.62 - .05 * (y + 6)), np.minimum(y + 9.4, -4.9 - y))
    soul = np.minimum(.72 - ax * .8, .8 - np.abs(y + 8.0))
    front = ss(-1, 2, z) > 0; m = smax(smax(stache, side, .9), soul, .5)
    return np.where(front, smax(jaw, m, 1.1), jaw)
def hair(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = angle(p)
    side = np.minimum((a - 80) * .16, y - .2)
    back = np.minimum((a - 108) * .16, y + 7.4 + .05 * (z + 8))
    return np.maximum(side, back)

def skull(p):
    d = ell(p, (0, 4.2, -.8), (9.0, 9.6, 10.4))
    d = smin(d, ell(p, (0, -1.0, 2.0), (7.7, 9.2, 8.5)), 2.6)
    d = smin(d, ell(p, (0, -7.0, 2.6), (6.7, 4.7, 6.7)), 2.6)
    d = smin(d, ell(p, (0, -10.1, 6.3), (3.0, 2.1, 2.3)), 2.6)
    return d
def head(p, soft=False):
    q = mir(p); d = skull(q)
    d = smin(d, ell(q, (4.9, -2.7, 5.4), (2.9, 2.4, 2.7)), 2.0)                       # cheekbone
    d = smin(d, cone(p, (0, -5, -1.6), (0, -19, -3.4), 5.5, 5.9), 2.2)                 # neck
    nose = cone(p, (0, 1.2, 9.6), (0, -2.9, 11.6), .55, 1.02)
    nose = smin(nose, sph(q, (1.15, -3.15, 10.35), .82), .7)
    d = smin(d, nose, 1.1)
    ear = smax(ell(q, (9.0, -.5, -1.0), (1.15, 3.1, 2.0)), -ell(q, (10.2, -.1, -.4), (1.0, 2.1, 1.25)), .4)
    d = smin(d, ear, .55)
    lips = ell(p, (0, -6.35, 9.35), (2.5, .95, .9)); d = smin(d, lips, .8)
    d = d - .16 * ss(-.5, .6, beard(p)) - .42 * ss(-.4, .8, hair(p)) * ss(12, 8, np.abs(q[..., 0]))
    return d

def build_head():
    v, t = mesh(head, (-12, -20, -13), (12, 15, 15), .27, 15000)
    n = grad(head, v, .04)
    nc = grad(lambda p: skull(mir(p)), v, .4)                                          # clean shading normals
    q = mir(v); w = np.ones(len(v))
    w *= ss(8.4, 7.2, q[:, 0]) * ss(-15.5, -12.0, v[:, 1])
    nose_w = np.exp(-((v[:, 0] / 2.2) ** 2 + ((v[:, 1] + 2.6) / 2.4) ** 2)) * (v[:, 2] > 8.6)
    w *= 1 - .55 * nose_w
    s = n * (1 - w[:, None]) + nc * w[:, None]; s /= L(s)[:, None]
    put('head', v, t, s, outline=n, beard=beard(v), hair=hair(v))
    # face decal sheet: a grid projected on the face from the front
    nx, ny = 64, 66; xs = np.linspace(-7.6, 7.6, nx); ys = np.linspace(-9.6, 6.2, ny)
    X, Y = np.meshgrid(xs, ys); Z = np.full_like(X, 16.0); P = np.stack([X, Y, Z], -1)
    for _ in range(90): P[..., 2] -= np.clip(head(P), -1, 1) * .7
    N = grad(head, P, .05); P = P + N * .07; P[..., 2] += .03
    idx = np.arange(nx * ny).reshape(ny, nx); ok = (N[..., 2] > .10)
    a, b, c, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
    good = ok[:-1, :-1] & ok[:-1, 1:] & ok[1:, 1:] & ok[1:, :-1]
    T = np.concatenate([np.stack([a, b, c], -1)[good], np.stack([a, c, d], -1)[good]])
    uv = np.stack([(X + 7.6) / 15.2, (Y + 9.6) / 15.8], -1)
    put('face', P.reshape(-1, 3), T, N.reshape(-1, 3), uv=uv.reshape(-1, 2))

# ------------------------------------------------------------------ gloves (right hand: fingers +y, palm +z, thumb +x)
def rx(a): c, s = np.cos(a), np.sin(a); return A([[1, 0, 0], [0, c, -s], [0, s, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return A([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def ry(a): c, s = np.cos(a), np.sin(a); return A([[c, 0, s], [0, 1, 0], [-s, 0, c]])
FING = [((2.75, 7.9, 0), (3.3, 2.3, 1.7), 1.12), ((.95, 8.5, 0), (3.7, 2.5, 1.8), 1.16),
        ((-.9, 8.2, 0), (3.4, 2.4, 1.7), 1.12), ((-2.65, 7.3, 0), (2.6, 1.9, 1.5), 1.0)]
def chain(base, lens, r, R, curls):
    seg = []; p = A(base, float)
    for i, (l, c) in enumerate(zip(lens, curls)):
        R = R @ rx(np.radians(c)); q = p + R @ A([0, l, 0]); seg.append((p, q, r * (1 - .07 * i), r * (1 - .07 * (i + 1)))); p = q
    return seg
def hand_sdf(curls, spread, thumb):
    segs = []
    for (b, l, r), c, s in zip(FING, curls, spread): segs.append(chain(b, l, r, rz(np.radians(-s)), c))
    tb, tR, tc = thumb; th = chain(tb, (3.0, 2.5, 2.0), 1.32, tR, tc)
    def f(p):
        palm = rbox(p, (0, 4.9, 0), (3.85, 3.9, 1.55), 1.45)
        palm = smin(palm, ell(p, (2.0, 3.0, .7), (2.0, 2.8, 1.5)), 1.0)
        palm = smin(palm, cone(p, (0, -1.2, 0), (0, 2.4, 0), 2.9, 3.0), 1.6)
        fs = None
        for s in segs:
            d = None
            for a, b, ra, rb in s: e = cone(p, a, b, ra, rb); d = e if d is None else smin(d, e, .25)
            fs = d if fs is None else smin(fs, d, .16)
        d = smin(palm, fs, .9); u = None
        for a, b, ra, rb in th: e = cone(p, a, b, ra, rb); u = e if u is None else smin(u, e, .3)
        d = smin(d, u, .75)
        r = np.sqrt(p[..., 0] ** 2 + (p[..., 2] * 1.12) ** 2)
        cuff = np.maximum(np.abs(r - (3.5 - p[..., 1] * .24)) - .40, np.abs(p[..., 1] + 3.2) - 2.9)
        return smin(d, cuff, .5)
    return f
TH_OUT = ((2.9, 2.4, .5), rz(np.radians(-48)) @ rx(np.radians(12)), (0, 8, 8))
TH_FOLD = ((2.7, 2.6, 1.3), ry(np.radians(-50)) @ rz(np.radians(-10)) @ rx(np.radians(38)), (0, 30, 34))
TH_UP = ((2.9, 4.2, .4), rz(np.radians(-88)), (0, -4, -8))
TH_GRIP = ((2.8, 2.4, 1.0), rz(np.radians(-26)) @ rx(np.radians(58)), (0, 14, 16))
TH_PIN = ((2.8, 2.4, .9), rz(np.radians(-16)) @ rx(np.radians(48)), (0, 6, 4))
HANDS = {
    'open':  ([(4, 5, 4)] * 4, (9, 1, -7, -16), TH_OUT),
    'relax': ([(16, 26, 18), (22, 30, 20), (28, 34, 22), (32, 36, 24)], (5, 1, -3, -8), ((2.8, 2.4, .8), rz(np.radians(-30)) @ rx(np.radians(26)), (0, 12, 12))),
    'point': ([(2, 3, 3), (82, 98, 60), (84, 98, 60), (86, 98, 60)], (2, 0, -2, -4), TH_FOLD),
    'fist':  ([(82, 98, 60)] * 4, (1, 0, -1, -2), TH_FOLD),
    'thumb': ([(84, 100, 62)] * 4, (1, 0, -1, -2), TH_UP),
    'grip':  ([(50, 58, 36), (52, 58, 36), (54, 58, 36), (56, 58, 36)], (2, 0, -1, -3), TH_GRIP),
    'pinch': ([(48, 46, 26), (40, 44, 28), (36, 42, 28), (34, 40, 28)], (3, 0, -4, -9), TH_PIN),
}
def build_hands():
    for k, (c, s, th) in HANDS.items():
        f = hand_sdf(c, s, th); v, t = mesh(f, (-9, -6, -5), (12.5, 19.5, 12), .24, 5200)
        put('hand_' + k, v, t, grad(f, v, .04), cuff=-1.0 - v[:, 1])

# ------------------------------------------------------------------ safety boot (toe +z)
def boot(p):
    foot = cone(p, (0, 3.6, -3.0), (0, 3.4, 11.5), 3.9, 3.7)
    foot = smin(foot, ell(p, (0, 3.8, 12.2), (4.3, 3.6, 4.6)), 1.6)
    leg = cone(p, (0, 6, -2.6), (0, 17.5, -3.0), 4.5, 4.8)
    d = smin(foot, leg, 3.2); d = smax(d, 1.6 - p[..., 1], .6)
    sole = np.maximum(ell(A([1, 0, 1]) * p + A([0, .0, 0]), (0, 0, 5.0), (5.1, 50, 12.6)), np.abs(p[..., 1] - 1.35) - 1.35) - .12
    return np.minimum(d, sole)
def build_boot():
    v, t = mesh(boot, (-7, -.6, -10), (7, 18.6, 19.5), .3, 5000); n = grad(boot, v, .05)
    put('boot', v, t, n, sole=2.75 - v[:, 1], toe=v[:, 2] - 9.6 - .25 * (v[:, 1] - 3))

# ------------------------------------------------------------------ helmet: parametric dome + brim
def grid_faces(nu, nv, closed=True, flip=False):
    a = np.arange(nu * nv).reshape(nv, nu); m = nu if closed else nu - 1; i = np.arange(m); j = (i + 1) % nu
    A0, B0, C0, D0 = a[:-1][:, i], a[:-1][:, j], a[1:][:, j], a[1:][:, i]
    t = np.concatenate([np.stack([A0, B0, C0], -1).reshape(-1, 3), np.stack([A0, C0, D0], -1).reshape(-1, 3)])
    return t[:, ::-1] if flip else t
def vnormals(v, t):
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, t[:, k], fn)
    key = np.round(v * 2000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    m = np.zeros((inv.max() + 1, 3)); np.add.at(m, inv, n); n = m[inv]
    return n / (L(n)[:, None] + 1e-9)
HC = A([0, 5.9, -.6]); HA, HB, HH, HN = 11.4, 13.2, 11.9, 2.35
def dome(az, el, off=0.):
    ca, sa = np.cos(az), np.sin(az); ce, se = np.cos(el), np.sin(el)
    d = np.stack([sa * ce, se, ca * ce], -1)
    k = ((np.abs(d[..., 0]) / HA) ** HN + (np.abs(d[..., 1]) / HH) ** HN + (np.abs(d[..., 2]) / HB) ** HN) ** (-1 / HN)
    p = d * k[..., None]
    ridge = ss(4.0, 2.5, np.abs(p[..., 0])) * ss(4.6, 7.6, p[..., 1])
    side = ss(4.6, 5.6, np.abs(p[..., 0])) * ss(8.6, 7.2, np.abs(p[..., 0])) * ss(5.0, 7.5, p[..., 1])
    return p + d * (1.05 * ridge - .28 * side + off)[..., None]
def build_helmet():
    nu = 128; az = np.linspace(0, 2 * np.pi, nu, endpoint=False); front = np.cos(az)
    peak = ss(.35, .98, front); rings = []
    for e in np.linspace(np.pi / 2 - .001, .02, 34): rings.append(dome(az, np.full(nu, e)))
    base = rings[-1]; rad = base * A([1, 0, 1]); rad /= L(rad)[:, None]
    for out, dn in ((.35, -.35), (.95, -.75), (1.35, -1.0)):
        o = out * (1 + peak * 2.6); q = base + rad * o[:, None]; q[:, 1] = base[:, 1] + dn - peak * (.25 + .55 * out / 1.35); rings.append(q)
    q = rings[-1].copy(); q[:, 1] -= .42; rings.append(q)
    outer = np.stack(rings); v = outer.reshape(-1, 3) + HC; t = grid_faces(nu, len(rings), True, True); put('helmet', v, t, vnormals(v, t))
    # underside + liner
    rings = [outer[-1]]; q = base - rad * .7; q[:, 1] -= .5; rings.append(q)
    for e in np.linspace(.06, np.pi / 2 - .001, 12): rings.append(dome(az, np.full(nu, e), -.75))
    v = np.stack(rings).reshape(-1, 3) + HC; t = grid_faces(nu, len(rings)); put('liner', v, t, vnormals(v, t))
    # logo patch on the front of the dome
    n = 26; s = np.linspace(-1, 1, n); S, T = np.meshgrid(s, s); W, H = 4.15, 4.9; tilt = np.radians(30)
    c = A([0, np.sin(tilt), np.cos(tilt)]) * 14; up = A([0, np.cos(tilt), -np.sin(tilt)])
    q = c + A([1, 0, 0]) * (S * W)[..., None] + up * (T * H)[..., None]
    k = ((np.abs(q[..., 0]) / HA) ** HN + (np.abs(q[..., 1]) / HH) ** HN + (np.abs(q[..., 2]) / HB) ** HN) ** (-1 / HN)
    p = (q * k[..., None]) * 1.006
    ridge = ss(4.0, 2.5, np.abs(p[..., 0])) * ss(4.6, 7.6, p[..., 1]); p = p + p / L(p)[..., None] * (1.05 * ridge)[..., None]
    v = p.reshape(-1, 3) + HC; t = grid_faces(n, n, False)
    put('helmet_logo', v, t, vnormals(v, t), uv=np.stack([(S + 1) / 2, (T + 1) / 2], -1).reshape(-1, 2))

# ------------------------------------------------------------------ clear over-goggles
def build_goggles():
    nu, nv = 96, 14; th = np.radians(np.linspace(-104, 104, nu)); n = 2.7
    d = np.stack([np.sin(th), np.cos(th)], -1); k = ((np.abs(d[:, 0]) / 10.0) ** n + (np.abs(d[:, 1]) / 13.2) ** n) ** (-1 / n)
    x, z = d[:, 0] * k, d[:, 1] * k - .1; a = np.degrees(np.abs(th))
    sm = lambda xs, ys: np.convolve(np.pad(interp(a, xs, ys), 3, mode='edge'), np.hanning(9)[1:-1] / np.hanning(9)[1:-1].sum(), 'valid')
    top = sm([0, 40, 62, 80, 104], [4.6, 4.6, 4.2, 3.0, 2.1]); bot = sm([0, 5, 11, 18, 42, 62, 80, 104], [-2.3, -2.6, -3.5, -3.9, -4.0, -3.4, -1.2, -.2])
    P = np.zeros((nv, nu, 3)); w = np.linspace(0, 1, nv)[:, None]
    P[..., 0] = x; P[..., 2] = z; P[..., 1] = top * (1 - w) + bot * w
    bulge = 1 + .018 * np.sin(np.pi * w); P[..., 0] *= bulge; P[..., 2] *= bulge
    v = P.reshape(-1, 3); t = grid_faces(nu, nv, False, True); nn = vnormals(v, t)
    if (nn * (v * A([1, 0, 1]))).sum() < 0: t = t[:, ::-1]; nn = -nn
    uv = np.stack(np.broadcast_arrays(np.linspace(0, 1, nu)[None], 1 - w), -1).reshape(-1, 2)
    put('goggles', v, t, nn, uv=uv)
    rim = np.concatenate([P[0], P[1:, -1], P[-1, ::-1][1:], P[1:-1, 0][::-1]]); store['goggles_rim'] = dict(position=rim)

def pack():
    man, blob = {}, b''
    for k, m in store.items():
        man[k] = {}
        for a, arr in m.items():
            arr = np.asarray(arr); arr = arr.astype(np.uint32 if a == 'index' else np.float32)
            man[k][a] = dict(offset=len(blob), count=int(arr.size), size=1 if arr.ndim == 1 else int(arr.shape[1]) if a != 'index' else 1); blob += arr.tobytes()
    open(os.path.join(OUT, 'meshes.bin'), 'wb').write(blob); json.dump(man, open(os.path.join(OUT, 'meshes.json'), 'w'))
    print('packed', len(blob) // 1024, 'KB')

if __name__ == '__main__':
    t0 = time.time()
    for f in (build_head, build_hands, build_boot, build_helmet, build_goggles): f()
    pack(); print(f'{time.time() - t0:.1f}s')
