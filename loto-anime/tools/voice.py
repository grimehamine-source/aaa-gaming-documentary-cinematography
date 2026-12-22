# Darija voice-over with F5-TTS (Habibi-TTS Darija weights, Apache-2.0). Voices: reference clips of the DODa corpus (CC-BY-4.0).
# python tools/voice.py <models dir> <out dir> [--ckpt hadra|mar] [--ids a,b] [--takes 2] [--nfe 24] [--speed .95]
import argparse, io, json, os, re, time, numpy as np, soundfile as sf, torch
ap = argparse.ArgumentParser(); ap.add_argument('models'); ap.add_argument('out'); ap.add_argument('--ckpt', default='hadra'); ap.add_argument('--ids', default=''); ap.add_argument('--takes', type=int, default=1); ap.add_argument('--nfe', type=int, default=24); ap.add_argument('--speed', type=float, default=.95); ap.add_argument('--cfg', type=float, default=2.0); ap.add_argument('--seed', type=int, default=7); ap.add_argument('--ref', default=''); ap.add_argument('--threads', type=int, default=4); ap.add_argument('--tag', default=''); ap.add_argument('--script', default='')
a = ap.parse_args(); torch.set_num_threads(a.threads); os.makedirs(a.out, exist_ok=True)
from f5_tts.infer.utils_infer import load_model, load_vocoder, infer_process
from f5_tts.model import DiT
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = json.load(open(a.script or root + '/script.json')); L = [l for l in S['lines'] if not a.ids or l['id'] in a.ids.split(',')]
import pyarrow.parquet as pq
rows = {r['utt']: r for r in pq.read_table(a.models + '/data/dev.tar', columns=['utt', 'audio_data', 'text']).to_pylist()}
def ref(u):
    p = f'{a.models}/ref/{u}.wav'; r = rows[u]
    if not os.path.exists(p):
        x, sr = sf.read(io.BytesIO(r['audio_data'])); x = x if x.ndim == 1 else x.mean(1); n = int(.02 * sr); e = np.sqrt([np.mean(x[i:i + n] ** 2) for i in range(0, len(x) - n, n)]); k = np.where(e > e.max() * .03)[0]; x = x[max(0, (k[0] - 3)) * n:(k[-1] + 6) * n]; x = x / np.abs(x).max() * .8; x = np.concatenate([x, np.zeros(int(.12 * sr))]); sf.write(p, x, sr)
    return p, r['text']
m = load_model(DiT, dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4), f'{a.models}/{a.ckpt}/model.safetensors', vocab_file=f'{a.models}/{a.ckpt}/vocab.txt', device='cpu'); v = load_vocoder('vocos', is_local=True, local_path=a.models + '/vocos', device='cpu')
for l in L:
    p, t = ref(a.ref or S['voices'][l['who']]);
    for k in range(a.takes):
        torch.manual_seed(a.seed + k * 101); t0 = time.time(); w, sr, _ = infer_process(p, t, l['ar'], m, v, nfe_step=a.nfe, cfg_strength=a.cfg, sway_sampling_coef=-1.0, speed=a.speed, show_info=lambda *_: None, progress=type('P', (), {'tqdm': staticmethod(lambda x, **k: x)}), device='cpu'); f = f"{a.out}/{l['id']}_{a.ckpt}{a.tag}_{k}.wav"; sf.write(f, w, sr); print(f'{f} {len(w) / sr:.2f}s in {time.time() - t0:.0f}s', flush=True)
