"""Sculpts jacket and trousers in an A-pose with skin weights. Units: cm, feet at y=0, facing +z, character's left = +x.
Bones (rest rotation = identity): see BONES. Half bones (*h) carry half of the joint rotation: they keep the volume of the cloth."""
import json, os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_meshes as B
from build_meshes import A, L, ell, cone, smin, smax, ss, interp, mesh, grad, mir

J = dict(hips=(0, 92, 0), spine=(0, 102, 0), chest=(0, 114, 0), neck=(0, 137, -1.2), sh=(18.0, 130, -1.0), hip=(9.4, 90, 0), knee=(10.6, 49, 1.0), ankle=(11.2, 9.5, -1.0))
AD = A([np.sin(np.radians(40)), -np.cos(np.radians(40)), 0.]); UA, FA = 27.5, 25.5
J['el'] = tuple(A(J['sh']) + AD * UA); J['wr'] = tuple(A(J['el']) + AD * FA)
BONES = ['hips', 'spine', 'chest', 'neck'] + [s + b for s in 'LR' for b in ('clav', 'shh', 'up', 'elh', 'fo', 'hih', 'th', 'knh', 'sn')]
SH, EL, WR = A(J['sh']), A(J['el']), A(J['wr'])

def loft(p, ys, a, b, cz, n=2.5):
    y = p[..., 1]; aa = interp(y, ys, a); bb = interp(y, ys, b); z = p[..., 2] - interp(y, ys, cz)
    k = (np.abs(p[..., 0] / aa) ** n + np.abs(z / bb) ** n) ** (1 / n); return (k - 1) * np.minimum(aa, bb) * .92
def ridge(p, a, b, w, h):
    """a cloth fold: a soft crease running from a to b"""
    a, b = A(a, float), A(b, float); ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); d = L(p - a - t[..., None] * ab)
    return h * .85 * np.exp(-(d / (w * 1.25)) ** 2) * np.sin(np.pi * np.clip(t * .92 + .04, 0, 1)) ** .5
def arm_uv(q):
    t = (q - SH) @ AD; r = q - SH - t[..., None] * AD; return t, L(r), r

def jacket(p):
    q = mir(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    ys = [80, 84, 89, 97, 106, 115, 123, 129, 133.5, 137, 141, 150]
    d = loft(q, ys, [18.4, 18.6, 19.0, 18.2, 18.4, 19.8, 20.6, 19.0, 15.6, 11.6, 8.2, 7.6], [12.4, 12.6, 13.2, 12.6, 12.6, 13.4, 13.6, 12.2, 10.4, 8.8, 7.6, 7.4], [.4, .4, .6, .7, .5, .5, .2, -.4, -1.0, -1.2, -1.2, -1.2])
    d = smax(d, y - 137.5, 1.2); d = smax(d, 84 - y, .8)
    t, r, rv = arm_uv(q)
    rad = interp(t, [-6, 0, 8, 18, 27.5, 34, 42, 46, 50], [5.2, 6.5, 7.0, 6.7, 6.2, 6.2, 5.5, 4.5, 4.0])
    arm = np.maximum(r - rad, np.maximum(-6 - t, t - 50)); arm = smin(arm, L(q - SH - A([-1.0, -.4, 0])) - 6.5, 2.5)
    d = smin(d, cone(q, (5.0, 137.0, -2.4), (17.0, 130.6, -1.4), 4.4, 5.6), 3.0); d = smin(d, arm, 4.4)
    # folds
    f = 0
    for c, amp, w in ((22.5, .55, 1.5), (26.2, .75, 1.4), (29.6, .7, 1.4), (33.4, .45, 1.6)):
        inner = ss(.2, 1.0, rv[..., 2] / (r + 1e-6)); f = f + amp * np.exp(-((t - c + rv[..., 1] * .28) / w) ** 2) * inner
    for c, amp, w in ((37.5, .40, 1.5), (41.2, .55, 1.4), (44.8, .50, 1.3)): f = f + amp * np.exp(-((t - c - rv[..., 0] * .22 + np.sin(c) * rv[..., 2] * .2) / w) ** 2)
    for c, amp in ((7.5, .55), (12.5, .45)): f = f + amp * np.exp(-((t - c + rv[..., 1] * .5) / 1.7) ** 2) * ss(-.1, .8, -rv[..., 1] / (r + 1e-6))
    for a, b, w, h in (((19, 120, 9), (8, 114, 14), 1.5, .55), ((18.5, 116, 9), (9, 107, 13.5), 1.4, .5), ((18, 111, 8), (12, 101, 12), 1.4, .45), ((20, 98, 4), (8, 95.5, 13), 1.4, .5), ((19, 93.5, 5), (7, 92, 13.5), 1.2, .45),
                       ((19, 119, -9), (7, 111, -13), 1.6, .55), ((18.5, 112, -8), (6, 102, -12), 1.5, .5), ((19, 100, -6), (4, 95, -12.5), 1.5, .5), ((14, 132, 6), (7, 126, 11.5), 1.3, .35)): f = f + ridge(q, a, b, w, h)
    d = d - f
    # hem band, cuffs, placket, chest pocket flap, shoulder yoke
    d = d + .55 * np.exp(-((y - 88.6) / .55) ** 2) * ss(70, 80, y) - .25 * ss(88.2, 87.4, y)
    front = ss(1, 4, z); d = d - .38 * ss(2.3, 1.9, x) * front * ss(140, 132, y)
    fl = np.maximum(np.abs(x - 10.6) - 4.4, np.abs(y - 121.3 + .06 * (x - 10.6)) - 1.55); d = d - .34 * ss(.12, -.12, fl) * front
    # stand collar
    cy = 1.6 * ss(-6, 7, z); zc = z + 1.2 - (y - 136) * .12; k = np.sqrt((x / 8.5) ** 2 + (zc / 8.7) ** 2); shell = np.abs((k - 1) * 8.6 - (y - 137) * .05) - .72
    col = np.maximum(shell, np.maximum(131.5 - y, y - (141.6 - cy))); gap = np.where(z > 0, .15 + ss(136, 143, y) * 1.4 - x, -1); col = smax(col, gap, .3)
    col = smin(col, 9e9 * np.ones_like(col), .01) if False else col
    return smin(d, col, .7)

def trousers(p):
    q = mir(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    hip = loft(q, [70, 78, 86, 93, 100], [16.6, 17.6, 18.0, 17.4, 16.6], [10.5, 12.2, 12.6, 12.0, 11.4], [-.4, -.4, -.2, .2, .4], 2.4); hip = np.maximum(hip, np.maximum(y - 98, 76.5 - y + 0 * x)); hip = smax(hip, 77 - y + .25 * (17 - x) * 0, 3)
    HP, KN, AN = A(J['hip']), A(J['knee']), A(J['ankle'])
    th = cone(q, HP + A([.2, -2, -.3]), KN, 9.9, 7.7); sh = cone(q, KN, AN + A([0, 3.4, -.3]), 7.7, 6.9); leg = smin(th, sh, 1.5); leg = smax(leg, 9.2 - y, .5)
    hem = np.maximum(np.sqrt((x - 11.2) ** 2 + (z + 1.3) ** 2) - (7.15 - .03 * (y - 9)), np.abs(y - 11.3) - 2.6); leg = smin(leg, hem, 1.2)
    d = smin(hip, leg, 3.0); f = 0
    for a, b, w, h in (((3, 82, 9.5), (13, 87, 10.5), 1.3, .55), ((2.6, 78, 8.5), (12, 80, 10.5), 1.2, .45), ((3, 80, -9.5), (13, 77, -10), 1.5, .55), ((5, 53, 7.6), (16, 55, 6), 1.3, .5), ((5, 45, 7.4), (16.5, 43, 5.5), 1.2, .5), ((5.5, 50, -6.5), (16, 47.5, -6), 1.3, .65), ((5.5, 45, -6.5), (16, 50, -6), 1.2, .5),
                       ((5, 24, 6), (17.5, 21, 3.5), 1.3, .5), ((5, 19, 5.5), (17.5, 17.4, 3.5), 1.1, .55), ((5.2, 23, -7), (17, 19.5, -6.5), 1.2, .55), ((5.2, 17.4, -7), (17, 15.6, -7), 1.0, .5), ((5.6, 68, 8.2), (15.8, 71, 7.8), 1.6, .3)): f = f + ridge(q, a, b, w, h)
    return d - f

def weights(v, kind):
    n = len(v); W = {b: np.zeros(n) for b in BONES}; x, y = v[:, 0], v[:, 1]; q = mir(v); side = ['L' if a > 0 else 'R' for a in x]; isL = x > 0
    def split(t, h): a = 1 - ss(-h, .15 * h, t); c = ss(-.15 * h, h, t); m = np.clip(1 - a - c, 0, 1); s = a + m + c; return a / s, m / s, c / s
    if kind == 'jacket':
        t, r, _ = arm_uv(q); arm = ss(13.0, 8.6, r) * ss(-7.5, -1, t); pa, ph, pc = split(t - .5, 7.5); wa = arm * (ph + pc); up = arm * pc; hh = arm * ph
        e0, e1, e2 = split(t - UA, 6.0); body = 1 - wa
        ch = ss(101, 117, y); hp = 1 - ss(88, 103, y); sp = np.clip(1 - ch - hp, 0, 1); cl = ss(5, 17, q[:, 0]) * ss(117, 131, y) * .8 * ch; nk = ss(137, 143, y) * .35
        for i, S in enumerate('LR'):
            m = isL if S == 'L' else ~isL; W[S + 'shh'] += hh * m; W[S + 'up'] += up * e0 * m; W[S + 'elh'] += up * e1 * m; W[S + 'fo'] += up * e2 * m; W[S + 'clav'] += body * cl * m
        W['hips'] += body * hp; W['spine'] += body * sp; W['chest'] += body * (ch - cl) * (1 - nk); W['neck'] += body * (ch - cl) * nk
    else:
        a, m, c = split(-(y - 86 + .35 * (9 - q[:, 0])), 9.5); l = ss(-2.2, 2.2, x); k0, k1, k2 = split(-(y - J['knee'][1]), 7.0)
        for S, w in (('L', l), ('R', 1 - l)):
            W[S + 'hih'] += m * w; W[S + 'th'] += c * w * k0; W[S + 'knh'] += c * w * k1; W[S + 'sn'] += c * w * k2
        W['hips'] += a
    M = np.stack([W[b] for b in BONES], 1); M /= M.sum(1, keepdims=True); idx = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, idx, 1); w /= w.sum(1, keepdims=True); return idx.astype(np.float32), w.astype(np.float32)

if __name__ == '__main__':
    t0 = time.time(); B.store.clear()
    for name, f, lo, hi, st, tr in (('jacket', jacket, (-61, 82, -17), (61, 145, 18), .5, 52000), ('trousers', trousers, (-21, 8, -15), (21, 99, 15), .5, 30000)):
        v, t = mesh(f, lo, hi, st, tr); n = grad(f, v, .3); i, w = weights(v, name); B.put(name, v, t, n, bi=i, bw=w)
    B.OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); man, blob = {}, b''
    for k, m in B.store.items():
        man[k] = {}
        for a, arr in m.items(): arr = np.asarray(arr).astype(np.uint32 if a == 'index' else np.float32); man[k][a] = dict(offset=len(blob), count=int(arr.size), size=1 if (arr.ndim == 1 or a == 'index') else int(arr.shape[1])); blob += arr.tobytes()
    man['_rig'] = dict(bones=BONES, joints={k: [float(c) for c in v] for k, v in J.items()}, arm=[float(c) for c in AD], ua=UA, fa=FA)
    open(os.path.join(B.OUT, 'body.bin'), 'wb').write(blob); json.dump(man, open(os.path.join(B.OUT, 'body.json'), 'w')); print('packed', len(blob) // 1024, 'KB', f'{time.time() - t0:.1f}s')
