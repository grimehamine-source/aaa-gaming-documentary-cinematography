# Original music + sound effects + voice -> one mix. python tools/score.py <film.json> <out.wav> --sf <soundfont.sf2> --fluid <fluidsynth> --sfx <folder with the Pixabay effects> [--stems dir]
import argparse, json, os, struct, subprocess, sys, tempfile, numpy as np, soundfile as sf, librosa
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfilt, fftconvolve
ap = argparse.ArgumentParser(); ap.add_argument('film'); ap.add_argument('out'); ap.add_argument('--sf'); ap.add_argument('--fluid', default='fluidsynth'); ap.add_argument('--sfx'); ap.add_argument('--stems', default=''); a = ap.parse_args()
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FILM = json.load(open(a.film)); M = FILM['MARK']; END = FILM['END']; SHOT = {s['name']: s for s in FILM['SH']}; CUES = FILM['CUE']; B = 60 / 112; Q = B / 4; SR = 48000; N = int((END + 1.5) * SR); rng = np.random.default_rng(7)
cue = lambda n, k=0: [c['t'] for c in CUES if c['n'] == n][k]
# ------------------------------------------------------------------ midi
class Midi:
    def __init__(s, progs): s.ev = []; s.pr = progs
    def n(s, ch, t, d, p, v=90):
        if t < 0: return
        for q in (p if isinstance(p, (list, tuple)) else [p]): vv = int(np.clip(v + rng.normal(0, 2.5), 1, 127)); tt = max(0, t + rng.normal(0, .003)); s.ev.append((tt, 1, bytes([0x90 | ch, q, vv]))); s.ev.append((tt + max(.03, d), 0, bytes([0x80 | ch, q, 0])))
    def cc(s, ch, t, c, v): s.ev.append((max(0, t), 2, bytes([0xB0 | ch, c, int(np.clip(v, 0, 127))])))
    def swell(s, ch, t0, t1, v0, v1): [s.cc(ch, t0 + (t1 - t0) * i / 24, 11, v0 + (v1 - v0) * i / 24) for i in range(25)]
    def save(s, f):
        o = bytearray(); last = 0
        for ch, p in s.pr.items(): o += b'\x00' + bytes([0xC0 | ch, p])
        for t, _, m in sorted(s.ev, key=lambda e: (e[0], e[1])):
            k = int(t * 1920); d = k - last; last = k; b = [d & 127]; d >>= 7
            while d: b.append((d & 127) | 128); d >>= 7
            o += bytes(reversed(b)) + m
        o += b'\x00\xff\x2f\x00'; open(f, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 960) + b'MTrk' + struct.pack('>I', len(o)) + bytes(o))
ST = Midi({0: 48, 1: 44, 2: 45, 3: 49, 4: 43, 5: 48}); BR = Midi({0: 61, 1: 60, 2: 57, 3: 58}); KY = Midi({0: 8, 1: 46, 2: 0, 3: 12, 4: 9, 5: 14, 6: 73, 7: 52, 8: 111}); LO = Midi({0: 32, 1: 47, 2: 116}); DR = Midi({9: 0}); perc = []  # perc: (time, kind, gain)
CH = {'Dm': (50, [62, 65, 69]), 'Bb': (46, [58, 62, 65]), 'C': (48, [60, 64, 67]), 'Am': (45, [57, 60, 64]), 'F': (41, [60, 65, 69]), 'Gm': (43, [58, 62, 67]), 'D': (50, [62, 66, 69]), 'Csus': (48, [60, 65, 67])}
def krak(t, bars, g=1.0):
    pat = [1, 0, .5, .72, .95, 0, .5, .72, 1, 0, .5, .72, .95, .35, .5, .72]
    for b in range(bars):
        for i, x in enumerate(pat):
            if x: perc.append((t + (b * 16 + i) * Q + (.006 if i % 4 == 2 else 0), 'k', x * g))
def bendir(t, g=1.0, var=0):
    for i, k, x in ([(0, 'D', 1), (3, 'T', .55), (6, 'D', .75), (8, 'D', .9), (11, 'T', .6), (12, 'T', .8), (14, 'T', .45)] if var % 2 == 0 else [(0, 'D', 1), (3, 'T', .55), (6, 'D', .75), (8, 'T', .6), (10, 'D', .85), (12, 'T', .8), (13, 'T', .5), (14, 'T', .7), (15, 'T', .5)]): perc.append((t + i * Q, k, x * g))
RA = [(0, 38, 1.1), (3, 50, .6), (4, 48, .9), (6, 45, 1.2), (8, 38, 1), (10, 41, .9), (12, 43, .9), (14, 41, .9)]; RB = [(0, 38, 1.1), (3, 45, .6), (4, 48, .9), (6, 50, 1.2), (8, 45, 1), (10, 43, .9), (12, 41, .9), (14, 36, .9)]
def bass(t, bar, ch='Dm', v=100, end=1e9):
    r = CH[ch][0] - (12 if CH[ch][0] > 47 else 0); pat = (RA if bar % 2 == 0 else RB) if ch == 'Dm' else [(0, r, 1.4), (3, r + 12, .6), (6, r + 7, 1), (8, r, 1.2), (11, r + 12, .7), (14, r + 7, .9)]
    for i, p, d in pat:
        if t + i * Q < end - .04: LO.n(0, t + i * Q, d * Q * 1.6, p, v if i in (0, 8) else v - 12); perc.append((t + i * Q, 'g', .5 if i in (0, 8) else .3))
def ost(t, ch='Dm', v=72, end=1e9, up=0):
    c = CH[ch][1]; s = [c[0], c[2], c[0] + 12, c[2], c[1], c[2], c[0] + 12, c[2]]
    for i in range(8):
        if t + i * B / 2 < end - .05: ST.n(5, t + i * B / 2, .13, s[i] + up, v + (10 if i % 4 == 0 else 0))
def drums(t, lvl, end=1e9):
    for i, p, v in [(0, 36, 104), (6, 36, 78), (8, 36, 100), (4, 38, 84), (12, 38, 90)] + ([(4, 39, 70), (12, 39, 78)] if lvl > 1 else []) + ([(2, 42, 40), (6, 42, 46), (10, 42, 40), (14, 46, 44)] if lvl > 1 else []):
        if t + i * Q < end - .03: DR.n(9, t + i * Q, .1, p, v)
def groove(t0, t1, lvl=1, prog=('Dm',), v=92, k=.8):
    n = 0; t = t0
    while t < t1 - .06:
        c = prog[n % len(prog)]; bs = [x for x in range(16) if t + x * Q < t1 - .05]; sub = []; bass(t, n, c, v, t1); m = len(perc); krak(t, 1, k); bendir(t, .62 + .14 * lvl, n); perc[m:] = [e for e in perc[m:] if e[0] < t1 - .04]; void = (bs, sub)
        if lvl >= 1: drums(t, lvl, t1)
        if lvl >= 2: ost(t, c, 62, t1)
        if lvl >= 1: ST.n(3, t, min(4 * B, t1 - t) - .03, CH[c][1], 46 + 6 * lvl)
        t += 4 * B; n += 1
def hit(t, ch='Dm', v=112, big=1, d=1.2):
    r, c = CH[ch]; r2 = r - 12 if r > 45 else r; BR.n(0, t, d * .8, [x for x in c] + [c[0] + 12], v - 4); BR.n(2, t, d, [r2, r], v); ST.n(0, t, d, [r] + c + [x + 12 for x in c], v - 8); LO.n(1, t, d, r2 if r2 >= 36 else r2 + 12, v); LO.n(2, t, .5, 45, v); DR.n(9, t, .2, 36, v)
    if big: DR.n(9, t, 1.8, 49, v - 6); BR.n(3, t, d, r2, v - 6)
MEL = [(0, 77, .75), (.75, 79, .25), (1, 81, .5), (1.5, 79, .5), (2, 79, .75), (2.75, 76, .25), (3, 72, .5), (3.5, 76, .5), (4, 76, .75), (4.75, 77, .25), (5, 76, .5), (5.5, 72, .5), (6, 74, 1.5), (7.5, 69, .25), (7.75, 72, .25), (8, 74, .75), (8.75, 77, .25), (9, 81, .5), (9.5, 82, .5), (10, 84, 1), (11, 81, .5), (11.5, 79, .5), (12, 81, 3)]
def theme(t0, t1, v=96, lead=True, s=1.0):
    for b, p, d in MEL:
        t = t0 + b * B * s
        if t > t1 - .08: break
        d = min(d * B * s, t1 - t) - .02; ST.n(0, t, d, [p, p - 12], v)
        if lead: BR.n(1, t, d, p - 12, v - 14); KY.n(8, t, d, p, v - 34); KY.n(4, t, d, p + 12, v - 44)
    for i, c in enumerate(['Bb', 'C', 'Am', 'Dm', 'Bb', 'C', 'Dm', 'Dm']):
        t = t0 + i * 2 * B * s
        if t < t1 - .08: BR.n(2, t, min(2 * B * s, t1 - t) - .05, [CH[c][0] - 12 if CH[c][0] > 47 else CH[c][0]], v - 16); ST.n(3, t, min(2 * B * s, t1 - t) - .03, CH[c][1], v - 34)
# ------------------------------------------------------------------ the score, section by section
hk, scr, cr, t0, tt, en, sp, zo, rs, gd, ed = [M[k] for k in ('hook', 'scream', 'crash', 'title0', 'title', 'energy', 'steps', 'zone', 'restart', 'gold', 'end')]
# hook: ticking pizzicato over a low drone, one half step up when the eyes open
hb = SHOT['hookB']['a']; ST.n(4, 0, scr, [38, 45], 58); ST.swell(4, 0, scr, 40, 120)
for i in range(int(scr / (B / 2))): ST.n(2, i * B / 2, .1, 62 if i % 4 else 69, 46 + (12 if i % 4 == 0 else 0))
ST.n(1, hb, scr - hb, [76, 77], 70); ST.swell(1, hb, scr, 20, 127); hit(scr, 'Dm', 120, 1, .7)
for i in range(int((cr - scr) / Q)): t = scr + i * Q; ST.n(5, t, .1, [62, 74] if i % 4 else [65, 77], 92); (i % 2 == 0) and LO.n(2, t, .2, 45 if i % 4 else 41, 96)
c1 = cue('crash'); hit(c1, 'Dm', 126, 1, 2.0); LO.n(1, c1 + .1, 1.6, 38, 90); BR.n(3, c1, 1.9, [26, 38], 120)
for i in range(int((t0 - c1 - 1.6) / (B / 2))): t = c1 + 1.6 + i * B / 2; ST.n(5, t, .16, [38, 50] if i % 8 not in (3, 6) else [41, 53], 78 + (i % 4 == 0) * 14); (i % 4 == 0) and LO.n(1, t, .3, 38, 66)
for t in [x['t'] for x in CUES if x['n'] == 'stamp' and x['t'] < t0]: BR.n(2, t, .3, [38, 50], 104); LO.n(2, t, .3, 41, 104)
# title: groove, then the theme at full strength
groove(t0, tt - B * .5, 1, ('Dm',), 88, .7); [DR.n(9, tt - B * .5 + i * Q / 2 * 1.0, .06, 38, 70 + i * 12) for i in range(4)]; hit(tt, 'Bb', 124, 1, 1.0); theme(tt, en - .02, 104); groove(tt, en - .02, 2, ('Bb', 'Am', 'Bb'), 100, .95)
# sleeping energies: music box, then four hits, then the giant wakes up
e1 = SHOT['en_elec']['a']; seq = [74, 81, 77, 81, 76, 81, 77, 81, 74, 82, 77, 82, 76, 84, 79, 84]
for i in range(int((e1 - en) / (B / 2)) - 1): KY.n(0, en + .3 + i * B / 2, .5, seq[i % 16], 60 - (i % 2) * 12)
ST.n(3, en, e1 - en, [50, 57, 64, 65], 44); LO.n(1, en, 1.2, 38, 84)
for i, (k, c) in enumerate([('hit_elec', [62, 65, 69]), ('hit_air', [63, 67, 70]), ('hit_mech', [64, 67, 70]), ('hit_grav', [66, 69, 72])]): t = cue(k); BR.n(0, t, .32, c, 112); BR.n(2, t, .4, [38, 50], 112); ST.n(5, t, .3, [x + 12 for x in c], 106); LO.n(2, t, .4, 41, 118); LO.n(1, t, .5, 38, 108); nx = [cue(z) for z in ('hit_air', 'hit_mech', 'hit_grav')] + [SHOT['wake']['a']]; ST.n(1, t + .1, nx[i] - t - .12, [x + 12 for x in c], 58)
wk = cue('roar', 1); wa, wb = SHOT['wake']['a'], SHOT['wake']['b']; ST.n(4, wa, wk - wa, [38, 39], 80); ST.swell(4, wa, wk, 30, 127); hit(wk, 'Dm', 127, 1, 2.2); KY.n(7, wk, wb - wk - .1, [62, 65, 69, 74], 118); BR.n(3, wk, wb - wk - .2, [26, 38], 118)
for i in range(int((wb - wk - .3) / Q)): (i % 4 != 1) and LO.n(2, wk + i * Q, .2, 41 if i % 4 == 0 else 48, 112 - (i % 4) * 9); ST.n(5, wk + i * Q, .1, [50, 62] if i % 6 < 4 else [51, 63], 90)
# the six steps: the same groove grows with every card; each card climbs one note higher
cards = [c for c in FILM['CARD'] if c['n']]; up = [(69, 74), (72, 77), (74, 79), (77, 81), (79, 84), (81, 86)]; prog = ('Dm', 'Dm', 'Bb', 'C'); st = cue('button'); go = cue('button', 1); zr = cue('chime'); SAF = SHOT['safe']['a']
for c in cards: p = up[c['n'] - 1]; t = c['a']; BR.n(0, t, .16, [p[0], p[0] - 12], 100); BR.n(0, t + Q * 1.5, .5, [p[1], p[1] - 12], 110); ST.n(0, t + Q * 1.5, .5, [p[1], p[1] - 12], 92); LO.n(2, t + Q * 1.5, .4, 45, 108)
s_ = {c['n']: c for c in cards}; groove(s_[1]['a'], st, 1, prog, 86, .75); groove(s_[3]['a'], s_[4]['a'], 1, prog, 92, .85); groove(s_[4]['a'], s_[5]['a'], 2, prog, 96, .9); groove(s_[5]['a'], s_[6]['a'], 2, ('Gm', 'Bb', 'C', 'Dm'), 94, .8)
for t in (cue('breaker'), cue('valve') + .15, cue('padlock'), cue('padlock', 1), cue('padlock', 2), cue('clank')): LO.n(2, t, .3, 41, 116); BR.n(2, t, .22, [38, 50], 92); DR.n(9, t, .1, 38, 80)
s6 = s_[6]['a']; ST.n(1, s6, go - s6, [57, 62, 64], 60); ST.swell(1, s6, go, 50, 118)
for i in range(int((go - s6 - .05) / (B / 2))): ST.n(2, s6 + i * B / 2, .1, [62, 74] if i % 4 else [69, 81], 66); (i % 4 == 0) and LO.n(1, s6 + i * B / 2, .3, 38, 62)
hit(zr, 'D', 108, 1, 1.6); KY.n(7, zr, 1.8, [62, 66, 69, 74], 84); KY.n(1, zr, 1.5, [74], 90); [KY.n(1, zr + i * .055, 1.2, p, 84) for i, p in enumerate([62, 66, 69, 74, 78, 81, 86])]
theme(SAF, zo - .04, 80, False); groove(SAF, zo - .04, 1, ('Bb', 'Dm'), 88, .8)
# zone rules: marimba and pizzicato, stops dead on the forbidden hand and on the doubt
no, db = cue('buzzer'), cue('stamp', len([c for c in CUES if c['n'] == 'stamp' and c['t'] < rs]) - 1); n2 = SHOT['doubt']['a']; mar = [74, 77, 81, 77, 79, 77, 74, 72, 74, 77, 79, 81, 84, 81, 79, 77]
groove(zo, no, 1, ('Dm', 'Bb', 'C', 'Dm'), 86, .8); [KY.n(3, zo + i * B / 2, .3, mar[i % 16], 78 + (i % 4 == 0) * 12) for i in range(int((no - zo) / (B / 2))) if i % 8 != 7]
BR.n(2, no, .5, [38, 39, 50], 116); LO.n(2, no, .4, 38, 118); [ST.n(2, no + .8 + i * B / 2, .1, [50, 62], 62) for i in range(int((n2 - no - .8) / (B / 2)))]; ST.n(3, n2, db - n2, [57, 62, 64], 54); hit(db, 'Dm', 110, 1, 1.4)
# giving the machine back: a rise into the restart
r2 = cue('belt_soft'); ST.n(3, rs, r2 - rs, [57, 62, 65], 56); ST.swell(3, rs, r2, 60, 120); ST.cc(3, r2 + .01, 11, 110); groove(rs, r2 - .02, 1, ('Dm', 'Gm', 'Bb', 'C'), 84, .7); [DR.n(9, r2 - 8 * Q + i * Q, .06, 38, 40 + i * 8) for i in range(8)]; hit(r2, 'Bb', 112, 1, 1.0); theme(r2, gd - .03, 92); groove(r2, gd - .03, 2, ('Bb', 'Am'), 96, .9)
# closing: piano and strings, one chord per promise, home on F major with the logo
g = [cue('stamp', len([c for c in CUES if c['n'] == 'stamp']) - 3 + i) for i in range(3)]; hb2 = SHOT['heart']['a']; ho = SHOT['heart']; cs = [(gd, g[0], 'Bb'), (g[0], g[1], 'Bb'), (g[1], g[2], 'C'), (g[2], hb2, 'Dm'), (hb2, (hb2 + ed) / 2, 'Bb'), ((hb2 + ed) / 2, ed + .5, 'Csus')]
for x, y, c in cs:
    r, k = CH[c]; ST.n(3, x, y - x + .05, [r] + k + [k[0] + 12], 72); ST.n(4, x, y - x, r - 12 if r > 45 else r, 70); i = 0
    while x + i * B / 2 < y - .05: KY.n(2, x + i * B / 2, .8, [k[0], k[2], k[0] + 12, k[1] + 12, k[2] + 12, k[1] + 12, k[0] + 12, k[2]][i % 8], 70 - (i % 2) * 8); i += 1
for t, c in zip(g, ('Bb', 'C', 'Dm')): LO.n(2, t, .6, 41, 104); LO.n(1, t, .8, CH[c][0] if CH[c][0] < 50 else 38, 92); BR.n(1, t, .9, CH[c][1], 78); DR.n(9, t, 1.2, 49, 58)
for b, p, d in [(0, 77, 1.5), (1.5, 79, .5), (2, 81, 1.4), (3.4, 84, .6), (4, 82, 1.2), (5.2, 81, .4), (5.6, 79, 1.8)]:
    t = g[2] + b * B * .95
    if t < ed + .3: KY.n(6, t, d * B * .95, p, 84); ST.n(0, t, d * B * .95, p - 12, 58)
eh = cue('end_hit'); hit(eh, 'F', 112, 1, 2.6); ST.n(3, eh, 3.0, [53, 60, 65, 69, 72, 77], 84); KY.n(7, eh, 2.8, [65, 69, 72, 77], 92); KY.n(2, eh, 3, [41, 53, 60, 65, 69], 84); [KY.n(1, eh + i * .05, 2, p, 80) for i, p in enumerate([65, 69, 72, 77, 81, 84, 89])]
for i, t in enumerate([c['t'] for c in CUES if c['n'] == 'pop' and c['t'] > ed]): KY.n(0, t, 1.6, [84, 89, 93][i % 3], 92); KY.n(4, t, 1.6, [84, 89, 93][i % 3], 60)
# ------------------------------------------------------------------ helpers for synthesis
lp = lambda x, f, n=2: sosfilt(butter(n, min(f, SR * .49), 'low', fs=SR, output='sos'), x, axis=0); hp = lambda x, f, n=2: sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x, axis=0); bp = lambda x, l, h, n=2: sosfilt(butter(n, [l, min(h, SR * .49)], 'band', fs=SR, output='sos'), x, axis=0)
T = lambda d: np.arange(int(d * SR)) / SR; nz = lambda d: rng.standard_normal(int(d * SR)); ex = lambda d, tau: np.exp(-T(d) / tau)
def ph(f): return np.cumsum(f) / SR * 2 * np.pi
def sweep(d, f0, f1, tau=None, c=1.0): u = np.clip(T(d) / d, 0, 1) ** c; x = np.sin(ph(f0 * (f1 / f0) ** u)); return x * ex(d, tau) if tau else x
def saw(f, n): p = ph(np.broadcast_to(f, n)) / (2 * np.pi); return 2 * (p % 1) - 1
def modal(d, fs, taus, g=None): taus = taus if isinstance(taus, (list, tuple)) else [taus] * len(fs); g = g or [1 / (i + 1) ** .5 for i in range(len(fs))]; return sum(k * np.sin(2 * np.pi * f * T(d) + rng.random() * 6) * ex(d, q) for f, q, k in zip(fs, taus, g)) / len(fs) ** .5
def fade(x, i=.004, o=.02): x = x.copy(); n = int(i * SR); m = int(o * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def at(L):  # list of (time, sound, gain) -> one mono sound
    n = max(int(t * SR) + len(x) for t, x, _ in L); o = np.zeros(n)
    for t, x, k in L: i = int(t * SR); o[i:i + len(x)] += x * k
    return o
_f = {}
def F(name, rate=1.0):
    if name not in _f: y, s = librosa.load(f'{a.sfx}/{name}.mp3', sr=SR, mono=True); on = np.argmax(np.abs(y) > np.abs(y).max() * .04); y = y[max(0, on - 48):]; _f[name] = y / np.abs(y).max()
    y = _f[name]; return y if rate == 1 else np.interp(np.arange(0, len(y) - 1, rate), np.arange(len(y)), y)
def motor(d, f0, f1, amp, c=1.0): n = len(T(d)); f = f0 + (f1 - f0) * np.clip(T(d) / d, 0, 1) ** c; return lp(saw(f, n) * .5 + saw(f * 2.01, n) * .25 + saw(f * 3.02, n) * .15, 420) * amp + lp(nz(d), 240) * 1.6 * amp
def crackle(d, rate, lo, hi, tau=.004): x = np.zeros(int(d * SR)); [x.__setitem__(slice(i, i + len(s)), x[i:i + len(s)] + s[:len(x) - i]) for i, s in ((int(rng.random() * (len(x) - 10)), nz(.03) * ex(.03, tau) * rng.random()) for _ in range(int(rate * d)))]; return bp(x, lo, hi)
clink = lambda f, tau=.05, d=.25: modal(d, [f, f * 1.51, f * 2.27, f * 3.13], [tau, tau * .8, tau * .6, tau * .4])
def SFX(c):
    n, k, d = c['n'], c.get('k', 0), c.get('d', 1)
    if n in ('whoosh', 'swish'): return F('whoosh', .92 if n == 'whoosh' else 1.06) * .55
    if n == 'card': return at([(0, F('whoosh-short', 1.1), .42), (.10, sweep(.22, 140, 52, .06), .8), (.10, lp(nz(.05), 2600) * ex(.05, .010), .35)])
    if n == 'hum_low': return fade(lp(np.sin(ph(np.full(int(3 * SR), 50.))) + .5 * np.sin(ph(np.full(int(3 * SR), 100.))), 200) * .10, .8, 1.2)
    if n == 'heart': return at([(i * .46 + j, sweep(.24, 78, 40, .075), g) for i in range(3) for j, g in ((0, 1), (.17, .7))]) * .95
    if n == 'eyes': return at([(0, modal(.7, [2093, 3136, 4186, 5274], .22), .55), (0, F('whoosh-short', 1.25), .35), (.02, bp(saw(58 + 8 * np.sin(T(.6) * 40), int(.6 * SR)), 120, 900) * ex(.6, .25), .5)])
    if n == 'impact': return at([(0, F('impact-bass-1'), .95), (0, lp(nz(.25), 3200) * ex(.25, .05), .35)])
    if n == 'impact_s': return at([(0, F('impact-bass-1', 1.25)[:int(.7 * SR)] * ex(.7, .2)[:min(int(.7 * SR), len(F('impact-bass-1', 1.25)))], .7)])
    if n == 'title_hit': return at([(0, F('impact-bass-2'), .95), (0, bp(nz(1.4), 3000, 12000) * ex(1.4, .35), .12)])
    if n == 'end_hit': return at([(0, F('impact-bass-2'), .55), (0, modal(2.4, [2093, 2637, 3136, 4186, 5274], .9), .14)])
    if n == 'belt_start': return at([(0, clink(190, .09, .5), .8), (0, fade(motor(1.5, 24, 82, .9, .6), .02, .4), .75)])
    if n == 'crash':
        L = [(0, sweep(1.1, 118, 34, .26), 1.1), (0, bp(nz(.5), 160, 2600) * ex(.5, .09), .8), (.02, bp(nz(.55), 1500, 2700, 3) * ex(.55, .16) * (.6 + .4 * np.sin(T(.55) * 240)), .5)]
        for i in range(34): u = rng.random() ** 2 * 1.25; L.append((u, bp(nz(.09), 220 + rng.random() * 500, 1600 + rng.random() * 2600) * ex(.09, .008 + rng.random() * .022), .9 * (1 - u * .62) * rng.random()))
        return at(L) * .8
    if n == 'alarm': t = T(d); f = np.where((t / .30).astype(int) % 2 == 0, 880., 660.); return fade(bp(np.tanh(3 * np.sin(ph(f))), 420, 3800) * .20, .02, .5)
    if n == 'roar': q = 1.25; t = T(q); s = np.tanh((saw(92 * np.exp(-t * .55) * (1 + .05 * np.sin(t * 61) + .03 * lp(nz(q), 30) * 6), len(t)) + .5 * nz(q) * (.5 + .5 * np.sin(t * 170))) * 2.2); e = np.minimum(t / .06, 1) * np.exp(-np.maximum(0, t - .55) / .25); return (bp(s, 260, 720) * 1.0 + bp(s, 900, 1500) * .6 + bp(s, 2200, 3200) * .25 + lp(s, 130) * .8) * e * .8
    if n == 'stamp': return at([(0, sweep(.26, 165, 50, .065), 1.0), (0, lp(nz(.06), 3000) * ex(.06, .010), .55), (.004, clink(320, .03, .1), .25)])
    if n == 'pop': return F('pop', 2 ** (k * 2 / 12)) * .6
    if n == 'dark': return at([(0, sweep(1.2, 82, 29, .42), .9), (0, lp(nz(1.0), 700) * ex(1.0, .3), .22)])
    if n == 'blip': f = [784, 659, 523, 440][k % 4]; return fade(np.sin(ph(f * (1 + .5 * np.minimum(T(.24) / .09, 1)))) * ex(.24, .07), .006, .04) * .38
    if n == 'snore': i = bp(nz(.9), 240, 950) * np.sin(np.pi * T(.9) / .9) ** .8 * (.6 + .4 * np.sin(T(.9) * 170)); w = np.sin(ph(1050 - 480 * T(.85) / .85 + 14 * np.sin(T(.85) * 38))) * np.sin(np.pi * T(.85) / .85) ** 1.5; return at([(0, i, .20), (1.0, w, .045), (2.0, i, .16), (3.0, w, .035)])
    if n == 'hit_elec': t = T(.62); return at([(0, hp(nz(.62), 1600) * (np.sin(t * 2 * np.pi * 96) > .2) * np.exp(-t / .16), .55), (0, bp(saw(np.full(len(t), 100.), len(t)), 90, 2600) * np.exp(-t / .2), .5), (.05, crackle(.5, 130, 2500, 11000), .8)])
    if n == 'hit_air': return at([(0, bp(nz(.8), 900, 9000) * ex(.8, .19), .55), (0, sweep(.3, 120, 46, .08), .7)])
    if n == 'hit_mech': return at([(0, clink(330, .12, .6), 1.0), (0, sweep(.3, 130, 50, .07), .7)] + [(.09 + i * .055, clink(980 + i * 30, .012, .05), .5) for i in range(7)])
    if n == 'hit_grav': t = T(.75); return at([(0, sweep(.9, 95, 32, .3), .95), (.02, bp(saw(64 - 18 * t, len(t)) * (.5 + .5 * np.sin(t * 49)), 260, 1100) * np.exp(-t / .28), .6)])
    if n == 'drone': t = T(d); k2 = min(1, (cue('roar', 1) - c['t']) / d); e = np.where(t < k2 * d, (t / (k2 * d)) ** 2, np.exp(-(t - k2 * d) / .4)); return lp(saw(np.full(len(t), 36.7), len(t)) + saw(np.full(len(t), 55.2), len(t)) * .7 + saw(np.full(len(t), 73.9), len(t)) * .5, 420) * e * .30
    if n == 'tick': return at([(0, F('click'), .38), (.01, modal(.3, [1568 * 2 ** (k * 2 / 12), 3136 * 2 ** (k * 2 / 12)], .08), .30)])
    if n == 'button': cl = lambda g: at([(0, nz(.02) * ex(.02, .003), .5), (0, modal(.08, [820, 1650, 2900], .014), .8), (0, sweep(.1, 210, 110, .025), .9)]) * g; return at([(0, cl(1), 1), (.18, cl(.45), 1)])
    if n == 'belt_stop': t = T(2.0); L = [(0, fade(motor(2.0, 82, 14, .8, .55) * np.exp(-t / .9), .01, .4), .75)]; u = 0; s = .13; [L.append((sum(.13 * 1.22 ** j for j in range(i)), clink(240, .03, .12), .35 * .82 ** i)) for i in range(8)]; return at([x for x in L if x[0] < 2.2])
    if n == 'breaker': return at([(0, nz(.03) * ex(.03, .005), .8), (0, modal(.5, [150, 430, 980, 2300, 3400], [.11, .08, .05, .04, .03]), 1.3), (0, sweep(.3, 130, 46, .07), 1.0), (.05, modal(.2, [610, 1500, 2700], .03), .6)])
    if n == 'zap': return at([(0, crackle(.35, 220, 2000, 12000, .003), 1.0), (0, bp(saw(np.full(int(.22 * SR), 100.), int(.22 * SR)), 100, 1800) * ex(.22, .06), .35)])
    if n == 'power_down': t = T(1.0); return fade(lp(saw(330 * np.exp(-t * 2.1), len(t)) * .6 + np.sin(ph(330 * np.exp(-t * 2.1))), 1100) * np.exp(-t / .42), .01, .2) * .34
    if n == 'valve': t = T(.34); cr_ = bp(saw(46 + 60 * t / .34, len(t)), 700, 2100) * np.sin(np.pi * t / .34) ** .6; return at([(0, cr_, .42), (.17, modal(.35, [215, 480, 905, 1720], .055), 1.0), (.17, sweep(.2, 150, 70, .04), .6)])
    if n == 'metal': return at([(0, clink(2500, .05), .42), (.075, clink(2900, .06), .32)])
    if n == 'padlock': return at([(0, hp(nz(.012), 2000) * ex(.012, .002), .7), (0, modal(.2, [1250, 2350, 3600, 5100], .028), .8), (.042, hp(nz(.02), 1400) * ex(.02, .003), .9), (.042, modal(.4, [690, 1480, 2900, 4350], .050), 1.25), (.042, sweep(.16, 260, 95, .03), .95)])
    if n == 'paper': return at([(i * .085, bp(nz(.07), 1400, 7500) * np.sin(np.pi * T(.07) / .07), g) for i, g in enumerate((.35, .24, .13))])
    if n == 'chain': return at([(rng.random() ** .8 * .42, clink(1700 + rng.random() * 2600, .02 + rng.random() * .03, .16), .3 + .4 * rng.random()) for _ in range(20)] + [(.46, modal(.35, [380, 910, 1850, 3300], .06), 1.0), (.46, sweep(.2, 170, 60, .05), .9)]) * .8
    if n == 'keys': return at([(rng.random() * .5, clink(3300 + rng.random() * 3600, .035 + rng.random() * .05, .3), .12 + .22 * rng.random()) for _ in range(13)])
    if n == 'steam': t = T(d + .3); p = np.clip(1 - t / d, 0, 1); return fade((bp(nz(d + .3), 1500, 11000) * .34 + bp(nz(d + .3), 260, 1200) * .22) * (p ** 1.15 * .92 + .05 * (p > 0)) + sweep(d + .3, 170, 60, .07) * .5, .015, .25) * .72
    if n == 'clank': return at([(0, modal(.6, [168, 330, 612, 1150, 2050], [.12, .10, .07, .05, .03]), 1.3), (0, sweep(.3, 140, 48, .08), 1.0), (0, lp(nz(.08), 1400) * ex(.08, .02), .5), (.09, modal(.3, [240, 520], .05), .4)])
    if n == 'beep0': return fade(np.sin(ph(np.full(int(.17 * SR), 988.))) + .2 * np.sin(ph(np.full(int(.17 * SR), 1976.))), .006, .03) * .26
    if n == 'dead': return at([(0, nz(.01) * ex(.01, .002), .3), (.24, modal(.06, [700, 1400], .010), .3)])
    if n == 'chime': return F('chime') * .5
    if n == 'sparkle': return F('sparkle') * .45
    if n == 'chainrattle': return at([(rng.random() * .5, clink(900 + rng.random() * 1300, .012, .06), .3 + .3 * rng.random()) for _ in range(16)])
    if n == 'buzzer': b = bp(saw(np.full(int(.17 * SR), 131.), int(.17 * SR)) + saw(np.full(int(.17 * SR), 139.), int(.17 * SR)), 180, 2600); return at([(0, fade(b), .42), (.23, fade(b), .42)])
    if n == 'zip': return at([(0, clink(1500, .02, .1), .5), (.13, clink(1700, .02, .1), .5), (.24, modal(.2, [240, 560, 1200], .04), .8)])
    if n == 'unlock': return at([(0, clink(4200, .03), .3), (.03, clink(5200, .03), .25), (.10, modal(.2, [900, 2100, 3500], .03), .9), (.10, sweep(.12, 230, 100, .025), .6), (.13, bp(nz(.12), 2400, 6500) * np.sin(np.pi * T(.12) / .12), .18)])
    if n == 'belt_soft': return fade(motor(2.0, 26, 80, .6, .8), .5, .6) * .8
    print('no sound for', n); return np.zeros(480)
# hand percussion: metal castanets (krakebs), frame drum, slap of the bass string
KR = [at([(0, modal(.09, [2850 * r, 4120 * r, 6230 * r, 8420 * r], [.016, .014, .010, .008]), 1), (0, hp(nz(.03), 4200) * ex(.03, .005), .55), (.011, modal(.06, [3150 * r, 5200 * r], .010), .5)]) for r in (.97, 1, 1.03)]
DUM = at([(0, sweep(.42, 118, 62, .13, .4), 1.0), (0, lp(nz(.05), 900) * ex(.05, .012), .3), (0, bp(nz(.25), 900, 3800) * ex(.25, .055), .10)]); TEK = at([(0, bp(nz(.10), 700, 5200) * ex(.10, .020), .8), (0, modal(.12, [410, 640], .026), .5)]); GS = bp(nz(.03), 500, 2600) * ex(.03, .006)
def lay(buf, x, t, g=1, pan=0):
    i = int(t * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    x = x[:len(buf) - i]; th = (pan + 1) * np.pi / 4; buf[i:i + len(x), 0] += x * g * np.cos(th) * 1.414; buf[i:i + len(x), 1] += x * g * np.sin(th) * 1.414
def ir(rt, d, pre=.012, lo=180, hi=6500): x = np.stack([nz(d), nz(d)], 1) * (10 ** (-3 * T(d) / rt))[:, None]; x = lp(hp(x, lo), hi); x = np.concatenate([np.zeros((int(pre * SR), 2)), x]); return x / np.sqrt((x ** 2).sum(0).mean())
wet = lambda x, h: np.stack([fftconvolve(x[:, c], h[:, c])[:len(x)] for c in (0, 1)], 1)
# ------------------------------------------------------------------ render
tmp = tempfile.mkdtemp()
def synth(k):
    nm, m = k; m.save(f'{tmp}/{nm}.mid'); subprocess.run([a.fluid, '-ni', '-q', '-g', '.5', '-r', str(SR), '-o', 'synth.reverb.active=0', '-o', 'synth.chorus.active=0', '-o', 'synth.polyphony=512', '-O', 's16', '-T', 'wav', '-F', f'{tmp}/{nm}.wav', a.sf, f'{tmp}/{nm}.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); x, s = sf.read(f'{tmp}/{nm}.wav'); o = np.zeros((N, 2)); n = min(N, len(x)); o[:n] = x[:n]; return nm, o
with ThreadPoolExecutor(4) as ex_: Z = dict(ex_.map(synth, [('str', ST), ('brs', BR), ('key', KY), ('low', LO), ('drm', DR)]))
pc = np.zeros((N, 2))
for t, k, g_ in perc:
    g_ *= 1 + rng.normal(0, .06)
    if k == 'k': lay(pc, KR[rng.integers(3)], t + rng.normal(0, .002), g_ * .20, .38)
    elif k == 'D': lay(pc, DUM, t, g_ * .62, -.12)
    elif k == 'T': lay(pc, TEK, t, g_ * .34, -.2)
    else: lay(pc, GS, t, g_ * .30, 0)
lev = lambda x: np.sqrt((x[np.abs(x).max(1) > 1e-3] ** 2).mean() + 1e-12)
tgt = dict(str=.085, brs=.075, key=.060, low=.095, drm=.070); mus = sum(Z[k] / lev(Z[k]) * v for k, v in tgt.items()); Z['low'] *= 1
mus = mus + pc * .62; h = ir(1.9, 2.4, .02); mus = hp(mus + wet(hp((Z['str'] / lev(Z['str']) * .085 + Z['brs'] / lev(Z['brs']) * .075 + Z['key'] / lev(Z['key']) * .06) + pc * .18, 200), h) * .055 * 3.2, 32)
def gate(t0_, t1_, lo=.0, f0=.05, f1=.12): t = np.arange(N) / SR; k = np.interp(t, [t0_ - f0, t0_, t1_, t1_ + f1], [1, lo, lo, 1]); mus[:] = mus * k[:, None]
# the machine stops: the music winds down with it. MARCHE does nothing: silence. Forbidden hand: a cut
i0 = int(st * SR); L_ = int(.75 * SR); sp_ = np.linspace(1, .12, L_) ** 1.3; src = i0 + np.cumsum(sp_); seg = np.stack([np.interp(src, np.arange(N), mus[:, c]) for c in (0, 1)], 1) * (np.linspace(1, 0, L_) ** .8)[:, None]; e3 = int((s_[3]['a'] - .02) * SR); bed3 = mus[i0:e3].copy(); mus[i0:e3] = 0; mus[i0:i0 + L_] = seg
gate(go + .02, zr - .03, .0, .03, .02); gate(en - .02, en + .02, .15, .02, .10); gate(db + 1.1, rs - .02, .0, .5, .02)
fx, room = np.zeros((N, 2)), np.zeros((N, 2)); DRY = {'heart', 'button', 'padlock', 'tick', 'pop', 'click', 'paper', 'keys', 'dead'}; LV = dict(alarm=.75, roar=.9, crash=1.05, drone=.8, steam=.85, chain=.8, stamp=.72, card=.55, pop=.6, tick=.8, swish=.6, whoosh=.6, padlock=.85, breaker=.85, button=.8, impact=.95, title_hit=.9, end_hit=.9, belt_start=.8, belt_stop=.75, belt_soft=.6, clank=.8, hit_elec=.65, hit_air=.6, hit_mech=.65, hit_grav=.75, dark=.7, power_down=.8)
for i, c in enumerate(CUES): x = SFX(c); p = float(np.clip(c.get('p', rng.normal(0, .12)), -.7, .7)); g_ = c['g'] * LV.get(c['n'], .7) * .62; lay(fx, x, c['t'], g_, p); lay(room, x, c['t'], g_ * (.35 if c['n'] in DRY else 1), p)
for t, d in [(tt, 1.0), (cue('roar', 1), 1.1), (zr, .8), (gd, .9), (scr, .7)]: y = F('riser'); y = y[-int(d * SR) - int(.02 * SR):] if len(y) > d * SR else y; pk = np.argmax(np.abs(F('riser'))); y = F('riser')[max(0, pk - int(d * SR)):pk]; lay(fx, y * np.linspace(0, 1, len(y)) ** 1.5, t - len(y) / SR, .20)
# beds: conveyor while it runs, wind and distant plant all along
def belt(d): t = T(d); n = len(t); x = lp(nz(d), 170, 3) * 1.5 + lp(saw(np.full(n, 82.), n) + .5 * saw(np.full(n, 164.6), n), 330) * .22 + bp(nz(d), 500, 2400) * .06 * (1 + .5 * np.sin(t * 2 * np.pi * 2.3)); u = 0.; tk = clink(260, .025, .1) * .30; o = x; i = 0; [o.__setitem__(slice(j, j + len(tk)), o[j:j + len(tk)] + tk[:max(0, n - j)] * (.6 + .4 * rng.random())) for j in range(0, n - 4900, int(.41 * SR))]; return o * .16
for b in FILM.get('BED', []): x = fade(belt(b['b'] - b['a']), min(.4, (b['b'] - b['a']) / 3), min(.35, (b['b'] - b['a']) / 3)); lay(fx, x, b['a'], b['g'], .1); lay(fx, np.roll(x, 4200), b['a'], b['g'] * .6, -.4)
w1, w2 = [bp(np.cumsum(nz(N / SR + 1))[:N] * 0 + nz(N / SR + 1)[:N], 180, 620) for _ in (0, 1)]; lf = .6 + .4 * np.sin(np.arange(N) / SR * 2 * np.pi * .11); amb = np.stack([w1, w2], 1) * lf[:, None] * .010 + lp(np.stack([nz(N / SR + 1)[:N]] * 2, 1), 90) * .012
fx = fx + wet(room, ir(.9, 1.1, .008, 250, 7000)) * .11 + amb
vo = np.zeros((N, 2)); VO = json.load(open(root + '/assets/vo.json'))
for l in FILM['LINE']:
    x, _ = sf.read(f"{root}/assets/vo/{l['id']}.flac"); gx = 1.12 if l['id'] in ('h2',) else 1.0
    if l['id'] == 'h2': x = np.tanh(x * 2.0) / 1.55; d_ = int(.115 * SR); x = np.concatenate([x, np.zeros(d_ * 3)]); x[d_:] += x[:-d_] * .16
    lay(vo, x, l['a'], gx * .707)
v0 = vo.copy(); vo = vo + wet(vo, ir(.35, .45, .004, 220, 7500)) * .035
e = np.abs(v0).max(1); hop = 480; e = e[:len(e) // hop * hop].reshape(-1, hop).max(1); k = (e > .012).astype(float); s = np.zeros_like(k); q = 0.
for i in range(len(k)): j = k[min(len(k) - 1, i + 6)]; q += (j - q) * (.30 if j > q else .035); s[i] = q
s = np.interp(np.arange(N), np.arange(len(s)) * hop + hop / 2, s)[:, None]; MG, FG, VG = .88, .92, 1.80
mm, ff, vv = mus * MG * (1 - .70 * s), fx * FG * (1 - .56 * s), vo * VG
# every line stays at least 11 dB above music and effects (300-4000 Hz)
bs, b0, b1, ex = (lambda x: bp(x, 300, 4000, 1)), bp(mm + ff, 300, 4000, 1), bp(vv, 300, 4000, 1), np.ones(N)
for l in FILM['LINE']:
    i, j = int(l['a'] * SR), int(l['b'] * SR); need = 11 - 10 * np.log10((b1[i:j] ** 2).mean() / ((b0[i:j] ** 2).mean() + 1e-12) + 1e-12)
    if need > 0: ex *= 1 - (1 - 10 ** (-min(need, 7) / 20)) * np.interp(np.arange(N) / SR, [l['a'] - .16, l['a'] - .02, l['b'] + .05, l['b'] + .35], [0, 1, 1, 0])
mm *= ex[:, None]; ff *= ex[:, None]
# a little room for the voice in the music spectrum while someone speaks
mid = bp(mm, 1100, 4200, 1); mm = mm - mid * .45 * s; mm = mm - bp(mm, 230, 720, 1) * .20; mix = mm + ff + vv; mix = mix + hp(mix, 3600, 1) * .55; t = np.arange(N) / SR; fo = np.interp(t, [END - .9, END - .02], [1, 0])[:, None]; mix = (mix * fo)[:int(END * SR)]
def limit(x, ceil=.80, la=240):  # peaks are measured between the samples too (4x)
    from scipy.signal import resample_poly
    g = np.minimum(1, ceil / (np.abs(resample_poly(x, 4, 1, axis=0)).max(1) + 1e-9)); m = np.minimum.reduceat(g, np.arange(0, len(g), la * 4)); m = np.minimum(m, np.minimum(np.append(m[1:], 1), np.insert(m[:-1], 0, 1))); r = np.empty_like(m); q = 1.; [(r.__setitem__(i, (q := v if v < q else q + (v - q) * .06))) for i, v in enumerate(m)]; return x * np.interp(np.arange(len(x)), np.arange(len(r)) * la + la / 2, r)[:, None]
mix = limit(mix * 1.18); sf.write(a.out, mix.astype(np.float32), SR, subtype='PCM_24')
if a.stems: os.makedirs(a.stems, exist_ok=True); [sf.write(f'{a.stems}/{n}.wav', (x * fo)[:int(END * SR)].astype(np.float32), SR, subtype='PCM_16') for n, x in (('music', mm), ('sfx', ff), ('voice', vv))]
r = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); sv = s[:int(END * SR), 0] > .8; print(f'mix {END:.2f}s  voice {r(vv[:len(sv)][sv]):.1f} dB  music under voice {r(mm[:len(sv)][sv]):.1f}  sfx under voice {r(ff[:len(sv)][sv]):.1f}  music alone {r(mm[:len(sv)][~sv]):.1f}  sfx alone {r(ff[:len(sv)][~sv]):.1f}  peak {np.abs(mix).max():.2f}')
