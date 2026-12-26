# Original score + sound effects for GUERRAB, synthesised with numpy (no samples). Writes score.wav
import numpy as np, wave
SR=44100; T=60.0; N=int(SR*T); rng=np.random.default_rng(11)
music=np.zeros((N,2)); fx=np.zeros((N,2)); send=np.zeros((N,2))
def put(bus,x,t,g=1.,pan=0.,rev=.15):
    i=int(t*SR); x=x[:max(0,N-i)]*g
    if i<0 or not len(x): return
    st=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.3
    bus[i:i+len(x)]+=st; send[i:i+len(x)]+=st*rev
ts=lambda d: np.arange(int(d*SR))/SR
hz=lambda m: 440*2**((m-69)/12)
def band(x,lo,hi):
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F/(1+(f/hi)**4)*(1-1/(1+(np.maximum(f,1e-6)/lo)**4)),len(x))
noise=lambda d: rng.standard_normal(int(d*SR))
def pluck(m,d,damp=.996,bright=3000):   # Karplus-Strong string (guembri / oud)
    p=int(SR/hz(m)); n=int(d*SR); y=np.zeros(n+2*p); b=band(rng.uniform(-1,1,max(p,64)),30,bright)[:p]; b/=abs(b).max()+1e-9; y[:p]=b
    for i in range(p,n,p): prev=y[i-p:i]; y[i:i+p]=damp*.5*(prev+np.roll(prev,1))
    return y[:n]*np.minimum(1,(d-ts(d)[:n])/.03)
def guembri(t,m,d=.45,g=.5): e=pluck(m,d,.992,900); put(music,e+.35*np.exp(-ts(d)*60)*band(noise(d),300,2500)*.4,t,g,-.1,.08)
def oud(t,m,d=.9,g=.3,pan=.25): put(music,pluck(m,d,.997,5000)+pluck(m+.06,d,.997,4500),t,g*.7,pan,.35)
def ney(t,m,d,g=.16,slide=0):
    x=ts(d); f=hz(m)*2**(slide*np.exp(-x*9)/12)*(1+.006*np.sin(2*np.pi*5.4*x)*np.clip(x*2-.4,0,1)); ph=2*np.pi*np.cumsum(f)/SR
    e=np.clip(x/.07,0,1)*np.clip((d-x)/.12,0,1); put(music,(np.sin(ph)+.32*np.sin(2*ph)+.12*np.sin(3*ph)+.10*band(noise(d),1500,6000))*e,t,g,.12,.55)
def qraqeb(t,g=.10,pan=.4):
    x=ts(.09); s=sum(np.sin(2*np.pi*f*x+i) for i,f in enumerate((2150,3270,4410,5830,7390)))*np.exp(-x*55)+noise(.09)*np.exp(-x*110)*1.2; put(music,s,t,g*.5,pan*rng.choice([-1,1]),.12)
def drum(t,g=.7,f0=62,bus=music,dec=7): x=ts(.7); put(bus,np.sin(2*np.pi*(f0*x+ .06*f0*(1-np.exp(-x*28))))*np.exp(-x*dec)+.35*band(noise(.7),200,1800)*np.exp(-x*45),t,g,0,.18)
def tek(t,g=.22): x=ts(.16); put(music,band(noise(.16),900,5200)*np.exp(-x*38)+.5*np.sin(2*np.pi*410*x)*np.exp(-x*32),t,g,.2,.18)
def pad(t,ms,d,g=.08,br=5,trem=0):   # string section
    x=ts(d); e=np.clip(x/.35,0,1)*np.clip((d-x)/.4,0,1)*(1-.45*trem*(np.sin(2*np.pi*11*x)>0))
    for k,m in enumerate(ms):
        s=sum(np.sin(2*np.pi*hz(m+dt)*h*x+rng.random()*6)/h**1.25 for dt in (-.07,.06) for h in range(1,br+1)); put(music,s*e,t,g*.45,(-1)**k*.5*(k/len(ms)),.4)
def brassy(t,m,d,g=.13):
    x=ts(d); e=np.clip(x/.05,0,1)*np.clip((d-x)/.12,0,1); s=sum(np.sin(2*np.pi*hz(m)*h*(1+.003*np.sin(2*np.pi*5*x)*np.clip(x*3-.6,0,1))*x)/h*np.exp(-h*.12*(1-.5*e)) for h in range(1,11)); put(music,s*e,t,g,-.15,.35)

# ---- battle groove (12/8 Gnawa feel). D phrygian dominant: D Eb F# G A Bb C
RIFF=[38,None,38,45,None,43,42,None,39,38,None,36]
def groove(a,b,step,g=1.,tr=0,big=True):
    n=0; t=a
    while t<b-.02:
        k=n%12
        if RIFF[k] is not None: guembri(t,RIFF[k]+tr,step*2.4,.55*g)
        if k in (0,5,6): drum(t,.62*g*(1 if k!=5 else .5))
        if k in (3,9): tek(t,.26*g)
        if k%3!=1: qraqeb(t,.115*g)
        elif rng.random()<.55: qraqeb(t,.06*g)
        if big and n%24==0: drum(t,.6*g,42,dec=4)
        t+=step; n+=1
# 1. medina
pad(0,[38,45,50],6.5,.10); 
for t,m,d in [(.5,74,.8),(1.25,75,.28),(1.5,74,.28),(1.75,72,.3)]: ney(t,m,d,.13,-.8)
drum(2.1,1.0,45,dec=3); pad(2.1,[50,57,62,66],1.6,.10,8)
for i,(m) in enumerate([62,63,66,67,69,67,66,63,62,58,57,62]): oud(2.6+i*.28,m,.8,.24)
# 2-3. the witch
pad(6.4,[26,38,39],6.4,.13,8,1); pad(9.4,[50,51,57],5.6,.055,6,1)
for i in range(14): drum(7.6+i*.52,.35+.03*i,46)
for t,m,d in [(9.9,63,.5),(10.4,62,.5),(10.9,58,.5),(11.4,57,1.1)]: brassy(t,m-12,d,.11)
# 4. the hero answers: groove fades in
pad(15,[38,45,54],5.1,.09,6)
groove(16.4,20,.15,.62,big=False)
for t,m,d in [(17.0,62,.3),(17.3,66,.3),(17.6,69,.9),(18.5,70,.3),(18.8,69,.3),(19.1,66,.8)]: brassy(t,m,d,.10)
# 5-7. battle
pad(20,[38,50],1.7,.12,8,1); groove(21.0,22.2,.125,.7)
drum(22.25,1.1,40,dec=3); groove(24,30.9,.125,.95)
mel=[(0,69,2),(2,70,1),(3,69,2),(5,66,1),(6,67,3),(9,66,1),(10,63,1),(11,62,1),(12,62,4),(18,66,2),(20,67,1),(21,69,3)]
for rep in range(2):
    for s,m,d in mel: brassy(24+(rep*28+s)*.125,m+(5 if rep else 0)*0,d*.125*.95,.12)
for i,ch in enumerate([[50,57,62],[51,58,63],[50,57,62],[48,55,60]]): pad(24+i*1.75,ch,1.8,.055,7)
# 8. curse
pad(31,[26,38,39,44],2.5,.15,9,1)
for i in range(18): drum(31+i*.125,.18+.03*i,52)
pad(33.5,[38,41,45],2.6,.07,4)
# 9. last bowl: solo ney + oud
pad(35.6,[50,57,62,66],5.3,.055,3)
for i,(m,) in enumerate([(50,),(57,),(62,),(66,),(62,),(57,),(55,),(62,),(67,),(62,),(57,),(66,)]): oud(35.8+i*.42,m,1.2,.20,-.2)
for t,m,d in [(36.1,69,1.0),(37.1,70,.35),(37.45,69,.35),(37.8,67,.4),(38.2,66,1.2),(39.4,67,.35),(39.75,69,.4),(40.15,74,.9)]: ney(t,m,d,.13,-.5)
# 10. power-up
for i in range(26): drum(40.9+i*.0625*1.02,.12+.024*i,60)
for i,m in enumerate([50,54,57,62,66,69,74,78]): brassy(40.9+i*.2,m,.24,.07+.006*i)
drum(42.55,1.1,42,dec=3); pad(42.55,[50,57,62,66,69],1.5,.13,9)
# 11. final clash: big melody a fourth up
groove(44,48.3,.125,1.05)
for t,m,d in [(44,62,.36),(44.375,66,.36),(44.75,69,.7),(45.5,70,.24),(45.75,69,.24),(46,67,.5),(46.5,69,.24),(46.75,70,.24),(47,72,.5),(47.5,74,.85)]: brassy(t,m,d,.13); brassy(t,m-12,d,.08)
for i,ch in enumerate([[50,57,62,66],[51,58,63,67],[48,55,60,64]]): pad(44+i*1.5,ch,1.55,.085,9)
drum(48.35,1.2,36,dec=2.4); pad(48.4,[50,57,62,66,69],2.6,.10,6)
# 12-13. dawn celebration (D major)
RIFF=[38,None,42,45,None,47,45,None,42,40,None,45]
groove(50.8,57.4,.15,.72,big=False)
for i,ch in enumerate([[50,57,62,66],[55,59,62,67],[57,61,64,69],[50,57,62,66]]): pad(50.6+i*1.8,ch,1.95,.06,4)
for t,m,d in [(51.4,74,.45),(51.85,76,.3),(52.15,78,.6),(52.75,81,.45),(53.2,79,.3),(53.5,78,.6),(54.1,76,.45),(54.55,74,.3),(54.85,76,.6),(55.45,73,.45),(55.9,74,1.3)]: ney(t,m-0,d,.12,-.4)
for i,m in enumerate([62,66,69,74,78,74,69,74]): oud(57.4+i*.12,m,2,.28)
drum(57.4,.9,48,dec=3); pad(57.4,[38,50,57,62,66],2.5,.10,5)

# ---- sound effects
def whoosh(t,d,g=.4,lo=300,hi=2500,pan=0): x=ts(d); put(fx,band(noise(d),lo,hi)*np.sin(np.pi*x/d)**2,t,g,pan,.2)
def boom(t,g=1.,d=1.6): x=ts(d); put(fx,np.sin(2*np.pi*(38*x+2.6*(1-np.exp(-x*14))))*np.exp(-x*3)+.7*band(noise(d),40,1400)*np.exp(-x*7),t,g,0,.35)
def bell(t,g=.3,f=1250,d=2.2): x=ts(d); put(fx,sum(a*np.sin(2*np.pi*f*r*x)*np.exp(-x*k) for r,a,k in ((1,1,1.8),(2.01,.6,2.6),(2.76,.5,3.5),(4.1,.35,5),(5.4,.25,8),(.5,.3,1.5))),t,g,.2,.5)
def clang(t,g=.4,f=720): x=ts(.9); put(fx,sum(np.sin(2*np.pi*f*r*x+r)*np.exp(-x*(4+r*1.6)) for r in (1,1.51,2.33,3.17,4.61,5.9,7.7))*.5+band(noise(.9),2000,9000)*np.exp(-x*40),t,g,rng.uniform(-.3,.3),.35)
def zap(t,d=.5,g=.25,a=900,b=180): x=ts(d); f=a*(b/a)**(x/d); ph=2*np.pi*np.cumsum(f*(1+.25*np.sin(2*np.pi*47*x)))/SR; put(fx,(np.sign(np.sin(ph))*.4+np.sin(ph*1.5))*np.sin(np.pi*x/d)**.6,t,g,.3,.3)
def rumble(t,d,g=.5,hi=160): x=ts(d); put(fx,band(noise(d),25,hi)*np.sin(np.pi*x/d)**.8*3,t,g,0,.1)
def water(t,d,g=.2,fade=.4): x=ts(d); put(fx,(band(noise(d),700,7000)*(.7+.3*band(noise(d),1,9)*4)+band(noise(d),200,900)*.8)*np.clip(x/fade,0,1)*np.clip((d-x)/fade,0,1),t,g,0,.25)
def ha(t,f0=300,d=.2,g=.5):   # witch laugh: buzzy source through vowel formants
    x=ts(d); f=f0*(1.12-.45*x/d); ph=np.cumsum(f)/SR; s=2*(ph%1)-1+.25*noise(d); F=np.fft.rfft(s*np.sin(np.pi*x/d)**.7,len(x)*2); q=np.fft.rfftfreq(len(x)*2,1/SR)
    H=sum(a/(1+((q-c)/w)**2) for c,w,a in ((880,110,1),(1500,130,.7),(2900,200,.45),(3900,250,.25))); y=np.fft.irfft(F*H)[:len(x)]; h=band(noise(.05),900,5000)*.25
    put(fx,np.concatenate([h,y/abs(y).max()]),t-.05,g,-.05,.6)
def roar(t,d,g=.6): x=ts(d); f=95+60*np.sin(np.pi*x/d)+9*np.sin(2*np.pi*23*x); ph=np.cumsum(f)/SR; s=(2*(ph%1)-1)+(2*((ph*1.49)%1)-1)*.6+noise(d)*.8; put(fx,np.tanh(band(s,70,1500)*2)*np.sin(np.pi*x/d)**.7,t,g,0,.45)
def step(t,g=.25): x=ts(.12); put(fx,band(noise(.12),80,900)*np.exp(-x*40)*2,t,g,0,.1)
boom(2.1,.6); water(6.4,1.3,.10); rumble(7.4,3.2,.55); whoosh(8.2,1.8,.4,150,900)
for i in range(9): step(8.4+i*.13+rng.uniform(0,.05),.16)
for i,f in enumerate((330,350,330,300,270)): ha(9.9+i*.21,f*.95,.17,.0 if i<0 else .22)
for i in range(9): ha(12.75+i*.24,(400,430,410,370,400,360,330,300,270)[i],.19,.42)
for i in range(3): bell(16.5+i*.32,.24-.04*i)
whoosh(20,.35,.5); bell(20.45,.14,2600,1.2); whoosh(21.65,.6,.6,200,3000); boom(22.25,1.1); clang(22.27,.14,560)
zap(24.5,.6,.2); boom(25.15,.55,.9); whoosh(25.0,.6,.3)
for t in (25.72,26.28,26.78): zap(t,.33,.18)
for t,f in ((26.1,640),(26.58,760),(27.06,880)): clang(t,.36,f); whoosh(t-.12,.25,.35,600,5000)
for i in range(8): step(27.2+i*.143,.4)
whoosh(28.3,.65,.55,300,4000); boom(28.95,1.1); clang(28.95,.34,520)
rumble(31,2.5,.7,240); whoosh(31,2.4,.45,300,1800); zap(32.9,.5,.28,500,90); boom(33.3,1.15); boom(33.86,.5,.7)
for i in range(7): clang(34.0+i*.11+rng.uniform(0,.05),.10,900+i*130)
bell(37.0,.10,1900,1.6); water(38.2,.5,.05,.2)
rumble(40.8,1.8,.6,220); water(40.9,1.7,.22,.9); zap(41,1.4,.10,140,1300); whoosh(42.45,.3,.6); boom(42.55,.7)
whoosh(44.35,.5,.6); water(44.5,4.2,.30); roar(44.55,1.5,.42); boom(45.38,.8); rumble(45.4,2.3,.7,300); zap(45.0,2.6,.13,160,420)
roar(47.45,1.1,.55); whoosh(47.5,.8,.7,200,4000); boom(48.35,1.4,2.4); water(48.35,2.6,.42,.12); ha(48.0,430,.45,.3); whoosh(49,1.8,.25,1500,8000)
water(50.6,6.2,.12,.8)
for t in (52.8,53.1,53.5): bell(t,.05,2100,1)

# ---- reverb, ducking, master
L=int(2.0*SR); k=np.arange(L)/SR
for c in (0,1):
    ir=band(rng.standard_normal(L),200,5500)*np.exp(-k*3.1); ir/=np.sqrt((ir**2).sum()); n=2**int(np.ceil(np.log2(N+L))); send[:,c]=np.fft.irfft(np.fft.rfft(send[:,c],n)*np.fft.rfft(ir,n),n)[:N]
env=np.convolve(abs(fx).max(1)[::100],np.ones(60)/60,'same'); duck=np.interp(np.arange(N),np.arange(len(env))*100,1/(1+.9*env))
mix=music*duck[:,None]*.95+fx*.85+send*.6
print('peak before limiting',abs(mix).max()); mix=np.tanh(mix*1.25); mix*=np.clip((T-np.arange(N)/SR)/.9,0,1)[:,None]; mix*=.89/abs(mix).max()
with wave.open('score.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
