# Generates an original ambient cinematic score (no samples, no licensing issues).
import numpy as np, wave
SR=48000; T=56.0; t=np.arange(int(SR*T))/SR
rng=np.random.default_rng(7)
def env(a,b,fade=2.0): return np.clip((t-a)/fade,0,1)*np.clip((b-t)/fade,0,1)
def tone(f,detune=0.15):
    return sum(np.sin(2*np.pi*(f*(1+d*detune/100))*t+rng.random()*6) for d in (-1,0,1))/3
def lp(x,a):  # one-pole lowpass
    y=np.empty_like(x); s=0.0
    for i in range(len(x)): s+=a*(x[i]-s); y[i]=s
    return y
out=np.zeros((len(t),2))
# drone pad: chords change per chapter (Dm, Bb, F, Gm, Dm)
chords=[(0,10,[73.42,110,146.83,174.61]),(10,21,[58.27,116.54,146.83,174.61]),(21,33,[87.31,130.81,174.61,220]),
        (33,44,[98,146.83,196,233.08]),(44,56,[73.42,110,146.83,220])]
for a,b,fs in chords:
    e=env(a-1.5,b+1.5,3.0)
    for k,f in enumerate(fs):
        x=tone(f)*e*(0.16/(1+k*.35)); pan=0.5+0.3*np.sin(k*1.7)
        out[:,0]+=x*(1-pan); out[:,1]+=x*pan
# slow tremolo breathing
out*= (0.85+0.15*np.sin(2*np.pi*0.11*t))[:,None]
# wind
for ch in (0,1):
    n=lp(rng.standard_normal(len(t)),0.02)*(0.5+0.5*np.sin(2*np.pi*0.07*t+ch))
    out[:,ch]+=n*0.18
# shimmer for title & ending
for a,b in [(2.5,9.5),(46,55)]:
    for f in (880,1318.5,1760):
        x=np.sin(2*np.pi*f*t)*env(a,b,2.5)*0.012*(0.5+0.5*np.sin(2*np.pi*0.5*t+f))
        out[:,0]+=x; out[:,1]+=x*0.9
# soft cinematic impacts at cuts
for c in (10,21,33,44):
    m=t>=c; tt=t[m]-c
    boom=np.sin(2*np.pi*(42+30*np.exp(-tt*6))*tt)*np.exp(-tt*1.4)*0.55
    out[m,0]+=boom; out[m,1]+=boom
# master fade + normalize
out*=env(0,T,1.5)[:,None]; out/=np.abs(out).max()*1.12
pcm=(out*32767).astype(np.int16)
with wave.open('score.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok')
