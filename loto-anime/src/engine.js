// Toon renderer: cel shading, shadow map, MRT g-buffer, ink lines, bloom, depth of field, grading.
// Everything is painted directly in display space (no colour management), like an anime key frame.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

const RES = +(new URLSearchParams(location.search).get('r') || 1);   // film.html?r=.4 renders a quick, smaller preview
export const W = Math.round(1920 * RES), H = Math.round(1080 * RES);
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- shared uniforms ("the light of the shot")
export const U = {
  uL: { value: V3(.5, .72, .48).normalize() }, uKey: { value: C('#fff6e6') }, uSky: { value: C('#c3cff2') }, uBounce: { value: C('#d9c3b0') },
  uRimD: { value: V3(-.6, .5, -.6).normalize() }, uRimC: { value: C('#dff0ff') },
  uFogC: { value: C('#a9d3f3') }, uFogG: { value: C('#e4e0cf') }, uFog: { value: V3(22, .0085, .80) },
  uShM: { value: new THREE.Matrix4() }, uSh: { value: null }, uShOn: { value: 1 }, uShPx: { value: 1 / 2048 },
  uAlarm: { value: 0 }, uAlarmC: { value: C('#ff2a1a') }, uDim: { value: 1 }, uTime: { value: 0 }, uPx: { value: 1 },
};
export const NOISE = `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.03+7.)*.28+vn(p*4.1+13.)*.17;}
`;
const VERT = `
in vec3 rest; in vec4 mask;
out vec3 vW,vN,vR; out vec2 vUv; out vec4 vM; out float vD; out vec3 vI;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal; vI=vec3(1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p; mat3 im=mat3(instanceMatrix); n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
  #endif
  #ifdef USE_INSTANCING_COLOR
    vI=instanceColor;
  #endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vUv=uv;
  #ifdef HAS_REST
    vR=rest;
  #else
    vR=position;
  #endif
  #ifdef HAS_MASK
    vM=mask;
  #else
    vM=vec4(0.);
  #endif
  vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v;
}`;
const FRAG = `
precision highp float; precision highp sampler2DShadow;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oG;
in vec3 vW,vN,vR,vI; in vec2 vUv; in vec4 vM; in float vD;
uniform vec3 uL,uKey,uSky,uBounce,uRimD,uRimC,uFogC,uFogG,uFog,uAlarmC; uniform mat4 uShM; uniform sampler2DShadow uSh;
uniform float uShOn,uShPx,uAlarm,uDim,uTime,uPx;
uniform vec3 uBase,uShade; uniform float uSpec,uGloss,uRim,uEdge,uSoft,uTerm,uNoise,uDust,uSelf,uAlpha,uBias,uGrad;
${NOISE}
//HEAD
float shadowAt(vec3 p,vec3 n,float nl){
  vec4 q=uShM*vec4(p+n*uBias*(1.6-nl),1.); vec3 s=q.xyz*.5+.5; if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.) return 1.;
  s.z-=.0006; float r=0.; vec2 o=vec2(uShPx)*.9;
  r+=texture(uSh,vec3(s.xy+vec2(-o.x,-o.y),s.z)); r+=texture(uSh,vec3(s.xy+vec2(o.x,-o.y),s.z));
  r+=texture(uSh,vec3(s.xy+vec2(-o.x,o.y),s.z)); r+=texture(uSh,vec3(s.xy+vec2(o.x,o.y),s.z)); return r*.25;
}
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 V=normalize(cameraPosition-vW);
  vec3 b=uBase*vI,s=uShade*vI,em=vec3(0.); float spc=uSpec,gls=uGloss,ew=uEdge,al=uAlpha,rm=uRim,sf=uSoft,tm=uTerm,ink=0.;
  //BODY
  float nl=dot(n,uL);
  if(uNoise>0.){ float k=fbm(vW*vec3(1.1,.8,1.1)*1.7)*.6+fbm(vW*7.)*.4; b*=1.+(k-.5)*uNoise; s*=1.+(k-.5)*uNoise*.8; tm+=(k-.5)*.25*min(uNoise*4.,1.); }
  if(uDust>0.){ float k=smoothstep(.55,.95,n.y)*smoothstep(.28,.62,fbm(vW*3.1)+.25*uDust); b=mix(b,vec3(.90,.83,.68),k*uDust); s=mix(s,vec3(.58,.54,.58),k*uDust); }
  float sh=uShOn>0.?shadowAt(vW,n,nl):1.; sh=mix(1.,smoothstep(.25,.75,sh),uSelf);
  float fw=max(sf,fwidth(nl)*.9); float lit=min(smoothstep(tm-fw,tm+fw,nl),sh);
  vec3 amb=mix(uBounce,uSky,n.y*.5+.5);
  vec3 cs=s*amb*(1.-.22*smoothstep(-.1,-.9,n.y)); vec3 c=mix(cs,b*uKey,lit);
  c*=1.-uGrad*(1.-smoothstep(0.,1.6,vW.y));
  vec3 hv=normalize(uL+V); float sp=pow(max(dot(n,hv),0.),gls); sp=mix(smoothstep(.45,.55,sp),sp,step(.2,sf)); c+=spc*sp*uKey*mix(.25,1.,sh);
  float fr=1.-max(dot(n,V),0.); float r=smoothstep(.58,.72,fr)*smoothstep(-.05,.35,dot(n,uRimD)); c+=uRimC*r*rm*mix(.55,1.,sh);
  c=mix(c,c*vec3(.16,.17,.30),ink);
  c*=uDim; c=mix(c,(dot(c,vec3(.3,.5,.2))*.9+.06)*uAlarmC*1.25+c*vec3(.35,.12,.14),uAlarm);
  c+=em;
  float f=(1.-exp(-max(vD-uFog.x,0.)*uFog.y))*uFog.z; c=mix(c,mix(uFogG,uFogC,smoothstep(-1.,14.,vW.y))*uDim,f);
  oC=vec4(c,al); vec3 vn=normalize(mat3(viewMatrix)*n);
  #ifdef GLASS
    oG=vec4(0.);
  #else
    oG=vec4(vn.xy,1./vD,ew);
  #endif
}`;
// base/shade: colours in light / in shadow. head/body: extra GLSL that may edit b,s,em,n,spc,ew,ink,al
export function toon(o = {}) {
  const base = C(o.base ?? '#cccccc'), sh = o.shade ? C(o.shade) : base.clone().multiply(C('#7f86ad'));
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, side: o.side ?? THREE.FrontSide,
    fragmentShader: FRAG.replace('//HEAD', o.head ?? '').replace('//BODY', o.body ? '{' + o.body + '}' : ''),
    transparent: !!o.glass, depthWrite: !o.glass, defines: { ...(o.rest && { HAS_REST: 1 }), ...(o.mask && { HAS_MASK: 1 }), ...(o.glass && { GLASS: 1 }) },
    uniforms: { ...U, uBase: { value: base }, uShade: { value: sh }, uSpec: { value: o.spec ?? 0 }, uGloss: { value: o.gloss ?? 40 }, uRim: { value: o.rim ?? 0 },
      uEdge: { value: o.edge ?? 1 }, uSoft: { value: o.soft ?? .025 }, uTerm: { value: o.term ?? .06 }, uNoise: { value: o.noise ?? 0 }, uDust: { value: o.dust ?? 0 },
      uSelf: { value: o.self ?? 1 }, uAlpha: { value: o.alpha ?? 1 }, uBias: { value: o.bias ?? .012 }, uGrad: { value: o.grad ?? 0 }, ...(o.uniforms ?? {}) },
  });
  if (o.glass) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
  if (o.add) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
  return m;
}
// inverted-hull ink line, width in pixels of a 1080p frame, limited in world units
export function hull({ color = '#1b1f3a', px = 2.2, max = .0045, head = '', body = '', mask = false, uniforms = {} } = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.BackSide, defines: mask ? { HAS_MASK: 1 } : {},
    uniforms: { ...U, uInk: { value: C(color) }, uW: { value: px }, uMax: { value: max }, ...uniforms },
    vertexShader: `in vec3 outline; in vec4 mask; uniform float uW,uMax,uPx; out vec3 vW; out float vD; out vec4 vM; ${head}
    void main(){ vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*outline); vec4 v=viewMatrix*w; vD=-v.z; vM=vec4(0.);
      #ifdef HAS_MASK
        vM=mask;
      #endif
      float k=min(uW*uPx*vD,uMax); ${body} vec3 vn=mat3(viewMatrix)*n; v.xyz+=vn*k; v.z-=.0012*step(.0001,k); vW=w.xyz; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oG; in vec3 vW; in float vD; in vec4 vM;
      uniform vec3 uInk,uFogC,uFogG,uFog,uAlarmC; uniform float uAlarm,uDim;
      void main(){ vec3 c=uInk*uDim; c=mix(c,uAlarmC*.16,uAlarm*.8); float f=(1.-exp(-max(vD-uFog.x,0.)*uFog.y))*uFog.z; c=mix(c,mix(uFogG,uFogC,smoothstep(-1.,14.,vW.y))*uDim,f); oC=vec4(c,1.); oG=vec4(0.,0.,1./vD,0.); }`,
  });
}

// ---------------------------------------------------------------- post
const QV = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QV, fragmentShader: 'precision highp float; in vec2 vUv; out vec4 o;\n' + frag, uniforms, depthTest: false, depthWrite: false });

export class Engine {
  constructor(canvas, { msaa = 4, shadow = 2048 } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1); r.setSize(W, H, false); r.autoClear = false; r.sortObjects = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(35, W / H, .05, 900);
    const HF = THREE.HalfFloatType, L = THREE.LinearFilter, N = THREE.NearestFilter;
    this.g = new THREE.WebGLRenderTarget(W, H, { count: 2, type: HF, samples: msaa, minFilter: L, magFilter: L, depthBuffer: true });
    this.g.textures[1].minFilter = this.g.textures[1].magFilter = N;
    const rt = (d, t = HF) => new THREE.WebGLRenderTarget(W / d | 0, H / d | 0, { type: t, depthBuffer: false, minFilter: L, magFilter: L });
    this.fin = rt(1, THREE.UnsignedByteType); this.b1 = rt(4); this.b2 = rt(4); this.c1 = rt(8); this.c2 = rt(8); this.d1 = rt(2); this.d2 = rt(2);
    // shadow
    const S = this.S = shadow; this.sh = new THREE.WebGLRenderTarget(S, S, { depthBuffer: true, minFilter: N, magFilter: N });
    this.sh.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); this.sh.depthTexture.compareFunction = THREE.LessEqualCompare; this.sh.depthTexture.minFilter = this.sh.depthTexture.magFilter = L;
    U.uSh.value = this.sh.depthTexture; U.uShPx.value = 1 / S;
    this.lc = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 120); this.lc.layers.set(1);
    this.dm = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 2 });
    // full-screen passes
    this.q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.q.frustumCulled = false; this.qc = new THREE.Camera();
    const t = v => ({ value: v }), px = V3(1 / W, 1 / H, 0);
    this.P = {
      far: pass(`uniform sampler2D tC,tG; uniform vec3 uDof; uniform vec2 px; void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec2 o=(vec2(i&1,i>>1)-.5)*2.*px; float iz=texture(tG,vUv+o).z; float z=iz>0.?1./iz:999.; float w=smoothstep(uDof.x,uDof.y,z)+.002; s+=vec4(min(texture(tC,vUv+o).rgb,vec3(2.2)),1.)*w; } o=vec4(s.rgb/s.a,s.a*.25); }`, { tC: t(), tG: t(), uDof: t(V3(1e3, 2e3, 0)), px: t(new THREE.Vector2(1 / W, 1 / H)) }),
      blurW: pass(`uniform sampler2D tC; uniform vec2 d; void main(){ vec4 s=vec4(0.); float k=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/18.); vec4 c=texture(tC,vUv+d*float(i)); float w=g*(c.a+.0005); s+=vec4(c.rgb*w,c.a*g); k+=w; } float gg=0.; for(int i=-6;i<=6;i++) gg+=exp(-float(i*i)/18.); o=vec4(s.rgb/k,s.a/gg); }`, { tC: t(), d: t(new THREE.Vector2()) }),
      bright: pass(`uniform sampler2D tC; uniform float uTh; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 o=(vec2(i&1,i>>1)-.5)*2.*px; vec3 c=min(texture(tC,vUv+o).rgb,vec3(6.)); float m=max(c.r,max(c.g,c.b)); s+=c*smoothstep(uTh,uTh+.35,m); } o=vec4(s*.25,1.); }`, { tC: t(), uTh: t(1.02), px: t(new THREE.Vector2(1 / W, 1 / H)) }),
      blur: pass(`uniform sampler2D tC; uniform vec2 d; void main(){ vec3 s=texture(tC,vUv).rgb*.1964; s+=(texture(tC,vUv+d*1.411).rgb+texture(tC,vUv-d*1.411).rgb)*.2969; s+=(texture(tC,vUv+d*3.294).rgb+texture(tC,vUv-d*3.294).rgb)*.0945; s+=(texture(tC,vUv+d*5.176).rgb+texture(tC,vUv-d*5.176).rgb)*.0104; o=vec4(s,1.); }`, { tC: t(), d: t(new THREE.Vector2()) }),
      fxaa: pass(`uniform sampler2D tC; uniform vec2 px; float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
        void main(){ vec2 u=vUv; vec4 m4=texture(tC,u); vec3 m=m4.rgb; float ea=max(m4.a,max(max(texture(tC,u+vec2(px.x,0.)).a,texture(tC,u-vec2(px.x,0.)).a),max(texture(tC,u+vec2(0.,px.y)).a,texture(tC,u-vec2(0.,px.y)).a))); if(ea<.10){ o=vec4(m,1.); return; } float lm=L(m),a=L(texture(tC,u+px*vec2(-1,-1)).rgb),b=L(texture(tC,u+px*vec2(1,-1)).rgb),c=L(texture(tC,u+px*vec2(-1,1)).rgb),d=L(texture(tC,u+px*vec2(1,1)).rgb);
          float mn=min(lm,min(min(a,b),min(c,d))),mx=max(lm,max(max(a,b),max(c,d))); if(mx-mn<max(.035,mx*.10)){ o=vec4(m,1.); return; }
          vec2 dir=vec2(-((a+b)-(c+d)),((a+c)-(b+d))); float r=1./(min(abs(dir.x),abs(dir.y))+max((a+b+c+d)*.25*.12,.0078)); dir=clamp(dir*r,-8.,8.)*px;
          vec3 A=.5*(texture(tC,u+dir*(1./3.-.5)).rgb+texture(tC,u+dir*(2./3.-.5)).rgb),B=A*.5+.25*(texture(tC,u-dir*.5).rgb+texture(tC,u+dir*.5).rgb); float lb=L(B); o=vec4((lb<mn||lb>mx)?A:B,1.); }`, { tC: t(), px: t(new THREE.Vector2(1 / W, 1 / H)) }),
      final: pass(`
        uniform sampler2D tC,tG,tF,tB,tB2; uniform vec2 px; uniform vec3 uDof,uInk,uPara,uFlare,uLift,uGain; uniform vec4 uSun; uniform float uLine,uLineK,uVig,uBloom,uSat,uCon,uFlash,uFade,uSeed,uAb,uTime,uSpeed,uFocusFx; uniform vec3 uFlashC,uFadeC; uniform vec2 uFx;
        ${NOISE}
        float edge(vec2 u,out float z0){
          vec4 c=texture(tG,u); z0=c.z>0.?1./c.z:999.; float lw=uLine*mix(1.,.62,smoothstep(6.,40.,z0)); vec2 o=px*lw;
          vec4 a=texture(tG,u+vec2(o.x,0.)),b=texture(tG,u-vec2(o.x,0.)),d=texture(tG,u+vec2(0.,o.y)),e=texture(tG,u-vec2(0.,o.y));
          float w=min(max(max(a.w,b.w),max(d.w,e.w)),max(c.w,.0)+step(c.w,.0)*0.); w=c.w;
          float dz=max(abs(a.z+b.z-2.*c.z),abs(d.z+e.z-2.*c.z))/max(c.z,1e-5); float dn=max(distance(a.xy,b.xy),distance(d.xy,e.xy));
          float k=max(smoothstep(.012,.05,dz),smoothstep(.42,.85,dn)*.8); return k*w*exp(-z0*.012); }
        vec3 tex(vec2 u){ return texture(tC,u).rgb; }
        void main(){
          vec2 u=vUv; vec3 c=tex(u); if(uAb>0.){ vec2 d=(u-.5)*uAb; c.r=tex(u+d).r; c.b=tex(u-d).b; }
          float z; float e=edge(u,z); c=mix(c,c*uInk,e*uLineK);
          float coc=smoothstep(uDof.x,uDof.y,z)*uDof.z; if(coc>0.) c=mix(c,texture(tF,u).rgb,coc);
          c+=(texture(tB,u).rgb*.55+texture(tB2,u).rgb*.6)*uBloom;
          vec2 q=(u-uSun.xy)*vec2(16./9.,1.); float sun=exp(-dot(q,q)*uSun.z)*uSun.w; c=1.-(1.-min(c,vec3(1.)))*(1.-uFlare*sun)+max(c-1.,0.);
          float pg=smoothstep(.75,0.,u.y+ (u.x-.5)*.18); c=mix(c,c*uPara,pg);
          c=max(c,0.); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uSat); c=(c-.5)*uCon+.5; c=c*uGain+uLift*(1.-c);
          vec2 v=(u-.5)*vec2(1.12,1.); c*=1.-uVig*smoothstep(.28,.95,dot(v,v)*2.);
          if(uSpeed>0.){ vec2 k=(u-uFx)*vec2(16./9.,1.); float a=atan(k.y,k.x),rr=length(k); float n1=h12(vec2(floor(a*70.),floor(uSeed*9.))),n2=h12(vec2(floor(a*70.)+.5,7.+floor(uSeed*9.))); float f=fract(a*70.); float w=smoothstep(0.,.5,f)*smoothstep(1.,.5,f); float st=smoothstep(.42+n2*.35,1.05,rr)*step(.52,n1)*w; c=mix(c,vec3(1.),clamp(st*uSpeed,0.,1.)); }
          c=mix(c,uFlashC,uFlash); c=mix(c,uFadeC,uFade);
          c+=(h12(gl_FragCoord.xy+uSeed*61.)-.5)*.012; o=vec4(c,clamp(e*1.6,0.,1.)); }`,
        { tC: t(), tG: t(), tF: t(), tB: t(), tB2: t(), px: t(new THREE.Vector2(1 / W, 1 / H)), uDof: t(V3(1e3, 2e3, 0)), uInk: t(V3(.20, .19, .34)), uLine: t(1.05), uLineK: t(.80), uPara: t(V3(.86, .84, .98)), uFlare: t(C('#ffe2a8')), uSun: t(new THREE.Vector4(.86, 1.08, 1.9, .34)),
          uVig: t(.16), uBloom: t(.9), uSat: t(1.20), uCon: t(1.07), uLift: t(V3(0, 0, 0)), uGain: t(V3(1, 1, 1)), uFlash: t(0), uFlashC: t(V3(1, 1, 1)), uFade: t(0), uFadeC: t(V3(0, 0, 0)), uSeed: t(0), uAb: t(0), uTime: t(0), uSpeed: t(0), uFocusFx: t(0), uFx: t(new THREE.Vector2(.5, .5)) }),
    };
    this.F = this.P.final.uniforms; this.focus = V3(0, 1, 0); this.radius = 4;
  }
  blit(mat, target) { this.q.material = mat; this.r.setRenderTarget(target); this.r.render(this.q, this.qc); }
  render() {
    const { r, scene, cam, P, F } = this; cam.updateMatrixWorld(); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / 1080;
    // shadow pass, snapped to texels around the focus of the shot
    const lc = this.lc, L = U.uL.value, R = this.radius; lc.left = lc.bottom = -R; lc.right = lc.top = R; lc.near = .1; lc.far = 90; lc.updateProjectionMatrix();
    lc.position.copy(this.focus).addScaledVector(L, 45); lc.up.set(0, 1, 0); lc.lookAt(this.focus); lc.updateMatrixWorld();
    const p = this.focus.clone().applyMatrix4(lc.matrixWorldInverse), tx = 2 * R / this.S, ox = p.x - Math.round(p.x / tx) * tx, oy = p.y - Math.round(p.y / tx) * tx; void ox; void oy;
    U.uShM.value.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse);
    scene.overrideMaterial = this.dm; r.setRenderTarget(this.sh); r.clear(true, true, true); r.render(scene, lc); scene.overrideMaterial = null;
    // beauty + g-buffer
    r.setRenderTarget(this.g); r.setClearColor(0x000000, 0); r.clear(true, true, true); r.render(scene, cam);
    const tC = this.g.textures[0], tG = this.g.textures[1], v2 = THREE.Vector2;
    if (F.uDof.value.z > 0) {
      P.far.uniforms.tC.value = tC; P.far.uniforms.tG.value = tG; P.far.uniforms.uDof.value = F.uDof.value; this.blit(P.far, this.d1); const k = this.dofPx ?? 1.5;
      P.blurW.uniforms.tC.value = this.d1.texture; P.blurW.uniforms.d.value = new v2(k * 2 / W, 0); this.blit(P.blurW, this.d2);
      P.blurW.uniforms.tC.value = this.d2.texture; P.blurW.uniforms.d.value = new v2(0, k * 2 / H); this.blit(P.blurW, this.d1); F.tF.value = this.d1.texture;
    }
    P.bright.uniforms.tC.value = tC; this.blit(P.bright, this.b1); const B = P.blur.uniforms;
    const bl = (a, b, d) => { for (const k of [1, 2]) { B.tC.value = a.texture; B.d.value = new v2(k * d / W, 0); this.blit(P.blur, b); B.tC.value = b.texture; B.d.value = new v2(0, k * d / H); this.blit(P.blur, a); } };
    bl(this.b1, this.b2, 4); B.tC.value = this.b1.texture; B.d.value = new v2(8 / W, 0); this.blit(P.blur, this.c1); bl(this.c1, this.c2, 10);
    F.tC.value = tC; F.tG.value = tG; F.tB.value = this.b1.texture; F.tB2.value = this.c1.texture; this.blit(P.final, this.fin); P.fxaa.uniforms.tC.value = this.fin.texture; this.blit(P.fxaa, null);
  }
}
// marks a mesh as shadow caster
export const cast = m => { m.traverse(o => { if (o.isMesh && !o.userData.nocast) o.layers.enable(1); }); return m; };

// ---------------------------------------------------------------- packed meshes
export async function loadPacked(url) {
  const man = await (await fetch(url + '.json')).json(), buf = await (await fetch(url + '.bin')).arrayBuffer(), out = {};
  for (const [k, m] of Object.entries(man)) { out[k] = {}; for (const [a, d] of Object.entries(m)) out[k][a] = { size: d.size, data: a === 'index' ? new Uint32Array(buf, d.offset, d.count) : new Float32Array(buf, d.offset, d.count) }; }
  return out;
}
export function geoOf(m, { maskFrom, scale = .01 } = {}) {
  const g = new THREE.BufferGeometry(), BA = THREE.BufferAttribute, P = m.position.data.map(v => v * scale);
  g.setAttribute('position', new BA(P, 3)); g.setAttribute('normal', new BA(m.normal.data.slice(), 3)); g.setAttribute('outline', new BA((m.outline ?? m.normal).data.slice(), 3));
  g.setAttribute('rest', new BA(m.position.data.slice(), 3)); if (m.uv) g.setAttribute('uv', new BA(m.uv.data.slice(), 2)); g.setIndex(new BA(m.index.data.slice(), 1));
  if (maskFrom) { const n = P.length / 3, M = new Float32Array(n * 4); maskFrom.forEach((k, i) => { if (k) for (let j = 0; j < n; j++) M[j * 4 + i] = m[k].data[j]; }); g.setAttribute('mask', new BA(M, 4)); }
  return g;
}
