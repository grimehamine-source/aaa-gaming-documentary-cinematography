# Picks the best take of every line, cleans it, and writes assets/vo/<id>.flac (48 kHz) + assets/vo.json (length, mouth curves, captions).
# python tools/vo_timing.py <takes dir> <picks.json>     picks: {"h1": "h1a_marb_0", ...}; optional "text": {"h1": {"ar": .., "fr": ..}}, "gaps": {"e2": [[at, seconds], ..]} = silence added between two words
import json, os, sys, numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfiltfilt, sosfilt
D, PK = sys.argv[1], json.load(open(sys.argv[2])); root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SC = json.load(open(root + '/script.json')); SR = 48000; os.makedirs(root + '/assets/vo', exist_ok=True)
bp = lambda x, lo, hi, n=2: sosfiltfilt(butter(n, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
hp = lambda x, f, n=2: sosfiltfilt(butter(n, f, 'highpass', fs=SR, output='sos'), x)
def peak(x, f, g, q=1.0):  # peaking equaliser
    from scipy.signal import lfilter
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); return lfilter([1 + a * A, -2 * np.cos(w), 1 - a * A], [1 + a / A, -2 * np.cos(w), 1 - a / A], x)
def rms(x, n, h): p = np.concatenate([np.zeros(n // 2), x, np.zeros(n)]); c = np.cumsum(np.concatenate([[0], p ** 2])); i = np.arange(0, len(x), h); return np.sqrt((c[i + n] - c[i]) / n + 1e-12)
def comp(x, th=-24, ratio=3.0, mk=0):
    h = 48; e = 20 * np.log10(rms(x, 960, h) + 1e-6); g = np.minimum(0, (th - e) * (1 - 1 / ratio)); s = np.empty_like(g); v = 0.
    for i, q in enumerate(g): v = v + (q - v) * (.10 if q < v else .012); s[i] = v
    return x * 10 ** ((np.interp(np.arange(len(x)), np.arange(len(s)) * h, s) + mk) / 20)
out = {}
for l in SC['lines']:
    i = l['id']; f = f"{D}/{PK.get(i, i + '_mara_0')}.wav"; y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1); y = librosa.resample(y.astype(np.float32), orig_sr=sr, target_sr=SR, res_type='soxr_vhq').astype(np.float64)
    e = rms(y, 960, 240); on = np.where(e > max(e.max() * .045, 1e-4))[0]; cut = PK.get('cut', {}).get(i, [0, 0]); a = max(0, int(on[0] * 240 - .035 * SR + cut[0] * SR)); b = min(len(y), int(on[-1] * 240 + .11 * SR - cut[1] * SR)); y = y[a:b].copy()
    # the gaps between words: gentle downward expander against synthesis hiss
    e = rms(y, 960, 48); g = np.clip((e / (e.max() * .035)) ** .8, .12, 1); y *= np.interp(np.arange(len(y)), np.arange(len(g)) * 48, np.convolve(g, np.ones(9) / 9, 'same'))
    y = hp(y, 75); y = peak(y, 280, -2.0, .9); y = peak(y, 3200, 2.6, .8); y = peak(y, 9500, 1.8, .7); y = y / (np.percentile(rms(y, 2400, 480), 92) + 1e-9) * .125; y = comp(y, -22, 3.0); y = np.tanh(y * 1.5) / 1.5
    if l['who'] == 'col': y = librosa.effects.pitch_shift(y.astype(np.float32), sr=SR, n_steps=PK.get('col_pitch', 0)).astype(np.float64) if PK.get('col_pitch') else y
    y *= .13 / (np.percentile(rms(y, 2400, 480), 90) + 1e-9); n = len(y); fo = int(.012 * SR); y[:fo] *= np.linspace(0, 1, fo); fo = int(.05 * SR); y[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    for at, s in sorted(PK.get('gaps', {}).get(i, []), reverse=True):
        c = int(at * SR); f1, f2 = int(.012 * SR), int(.006 * SR); u, v = y[:c].copy(), y[c:].copy(); u[-f1:] *= np.linspace(1, 0, f1); v[:f2] *= np.linspace(0, 1, f2); y = np.concatenate([u, np.zeros(int(s * SR)), v])
    n = len(y); sf.write(f'{root}/assets/vo/{i}.flac', y.astype(np.float32), SR, subtype='PCM_16')
    h = SR // 60; E = rms(hp(y, 120), 1200, h); E = E / np.percentile(E, 97); E = np.clip((E - .10) / .90, 0, 1) ** .75; lo, hi = rms(bp(y, 300, 900), 1200, h), rms(bp(y, 1600, 3200), 1200, h); W = np.clip(.72 + .55 * np.log10((hi + 1e-5) / (lo + 1e-5) * 6 + 1), .7, 1.35)
    k = np.ones(3) / 3; E = np.convolve(E, k, 'same'); W = np.convolve(W, np.ones(5) / 5, 'same'); t = PK.get('text', {}).get(i, {}); out[i] = dict(d=round(n / SR, 3), who=l['who'], ar=t.get('ar', l['ar']), fr=t.get('fr', l['fr']), e=[round(float(v), 2) for v in E], w=[round(float(v), 2) for v in W])
    for o in ('ws', 'cap'):  # word moments used by the film; subtitle shown in parts
        if i in PK.get(o, {}): out[i][o] = PK[o][i]
    print(f"{i:4s} {n / SR:5.2f}s  {os.path.basename(f)}")
json.dump(out, open(root + '/assets/vo.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('total', round(sum(v['d'] for v in out.values()), 2), 's')
