// Character rig: CPU-skinned jacket + trousers, two-bone IK for arms and legs, swappable sculpted hands, head from head.js
import * as THREE from 'three';
import { toon, hull, geoOf, C, V3, clamp, lerp, ss } from './engine.js';
import { buildHead, inked } from './head.js';

const Q = () => new THREE.Quaternion(), S = .01, v = a => V3(a[0], a[1], a[2]);
const eul = (a, o = 'YXZ') => Q().setFromEuler(new THREE.Euler(a[0], a[1], a[2], o));
const basis = (d, p) => { const x = d.clone().normalize(), y = p.clone().addScaledVector(x, -p.dot(x)).normalize(), z = x.clone().cross(y); return new THREE.Matrix4().makeBasis(x, y, z); };
const rotTo = (d0, p0, d1, p1) => Q().setFromRotationMatrix(basis(d1, p1).multiply(basis(d0, p0).transpose()));

// ---------------------------------------------------------------- pose helpers: plain nested objects of numbers
export const deep = (a, b) => { if (b === undefined) return a; if (Array.isArray(b) || typeof b !== 'object' || b === null) return b; const o = { ...(typeof a === 'object' && !Array.isArray(a) ? a : {}) }; for (const k in b) o[k] = deep(o[k], b[k]); return o; };
export function mix(a, b, t) {
  if (t <= 0) return a; if (t >= 1 && typeof b !== 'number') { /* fallthrough keeps extra keys */ }
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mix(x, b[i], t));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = a[k] === undefined ? b[k] : b[k] === undefined ? (t < .5 ? a[k] : a[k]) : mix(a[k], b[k], t); return o; }
  return t < .5 ? a : b;
}
export const REST = {
  hips: [0, .92, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], shL: [0, 0], shR: [0, 0],
  L: { p: [.335, .845, .05], pole: [.35, 0, -1], f: [.12, -1, .12], n: [-1, -.05, -.25], h: 'relax' }, R: { p: [-.335, .845, .05], pole: [-.35, 0, -1], f: [-.12, -1, .12], n: [1, -.05, -.25], h: 'relax' },
  fL: { p: [.125, 0, .02], r: [0, .22, 0] }, fR: { p: [-.125, 0, .02], r: [0, -.22, 0] },
  face: { open: 1, squint: 0, lx: 0, ly: 0, brow: 0, angry: 0, sad: 0, mo: 0, mw: 1, sm: .3, teeth: 0 },
};

// ---------------------------------------------------------------- cloth colours painted in rest space
const CLOTH = `
uniform vec3 uTape,uTapeS,uTrim,uTrimS,uHi,uHiS; uniform float uHiOn; uniform sampler2D tPatch,tBack;
float ln(float d,float w){ return 1.-smoothstep(w,w+max(fwidth(d),.001)*1.1,abs(d)); }
float bandf(float x,float a,float b){ float w=max(fwidth(x),.001); return smoothstep(a-w*.5,a+w*.5,x)*smoothstep(b+w*.5,b-w*.5,x); }
`;
const JACKET = `
 vec3 m=vec3(abs(vR.x),vR.yz); vec3 k=m-vec3(18.,130.,-1.); float t=dot(k,vec3(.64279,-.76604,0.)); float rr=length(k-t*vec3(.64279,-.76604,0.)); float arm=step(rr,10.6)*step(2.,t), fr=step(2.5,vR.z), y=vR.y, x=vR.x;
 if(uHiOn>0.5){ float hi=mix(step(108.,y+.0*x),1.-smoothstep(26.,26.2,t),arm); b=mix(b,uHi,hi); s=mix(s,uHiS,hi); }
 float tp=arm*bandf(t,13.6,18.2)+uHiOn*(1.-arm)*bandf(y,103.,107.6)+uHiOn*arm*bandf(t,37.,41.); float tr=arm*(bandf(t,12.7,13.6)+bandf(t,18.2,19.1))*(1.-uHiOn);
 b=mix(b,uTape,tp); s=mix(s,uTapeS,tp); b=mix(b,uTrim,tr); s=mix(s,uTrimS,tr); spc=mix(spc,.25,tp);
 ink=max(ink,.55*(1.-arm)*fr*ln(abs(m.x)-2.05,.06)); ink=max(ink,.95*(1.-arm)*fr*ln(m.x,.34)*step(y,136.5));
 float yo=y-126.8-.10*m.x; ink=max(ink,.55*(1.-arm)*ln(yo,.07)*(fr*step(16.,m.x+100.*step(vR.x,0.))+1.-fr)*step(3.,m.x+4.*(1.-fr))*0.);
 ink=max(ink,.5*ln(t-1.2,.08)*step(rr,11.)*step(15.6,m.x)*step(118.,y)); ink=max(ink,.5*(1.-arm)*ln(y-88.4,.07));
 float fl=max(abs(m.x-10.6)-4.4,abs(y-121.3+.06*(m.x-10.6))-1.55); ink=max(ink,.6*fr*(1.-arm)*ln(fl,.07));
 float sn=length(vec2(m.x-10.6,y-120.7))-.42; if(fr>.5&&sn<0.){ b=vec3(.78,.82,.90); s=vec3(.45,.50,.66); }
 float pk=abs(m.x-14.6+.42*(y-98.))-.09; ink=max(ink,.6*fr*(1.-arm)*ln(pk,.05)*bandf(y,93.5,103.));
 vec2 pu=vec2((x-10.6)/9.2+.5,(y-125.6)/4.3+.5); if(fr>.5&&pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.&&arm<.5){ vec4 q=texture(tPatch,pu); b=mix(b,q.rgb/max(q.a,.01),q.a); s=mix(s,q.rgb/max(q.a,.01)*vec3(.62,.66,.86),q.a); ink*=1.-q.a; }
 vec2 bu=vec2(-x/25.+.5,(y-118.5)/12.5+.5); if(vR.z<-3.&&bu.x>0.&&bu.x<1.&&bu.y>0.&&bu.y<1.&&arm<.5){ vec4 q=texture(tBack,bu); b=mix(b,q.rgb/max(q.a,.01),q.a); s=mix(s,q.rgb/max(q.a,.01)*vec3(.66,.70,.88),q.a); }
`;
const TROUSERS = `
 float ax=abs(vR.x),y=vR.y; float tp=bandf(y,25.,30.); float tr=(bandf(y,24.1,25.)+bandf(y,30.,30.9))*(1.-uHiOn); b=mix(b,uTape,tp); s=mix(s,uTapeS,tp); b=mix(b,uTrim,tr); s=mix(s,uTrimS,tr); spc=mix(spc,.25,tp);
 ink=max(ink,.5*ln(vR.z+.6,.06)*step(12.,ax)*step(16.,y)); ink=max(ink,.5*ln(y-10.6,.06)); ink=max(ink,.55*ln(ax-12.9+.55*(y-88.),.06)*step(1.,vR.z)*bandf(y,80.,90.));
`;

export class Character {
  constructor(M, B, tex, look = {}) {
    this.look = look = { cloth: '#3a4f96', clothS: '#1e2a62', pants: '#33447f', pantsS: '#1a2455', tape: '#e8eef6', tapeS: '#8f9cc0', trim: '#21b356', trimS: '#0e6b46', glove: '#dde3ee', gloveS: '#8d9ac2', cuff: '#1fae54', cuffS: '#0f6647', boot: '#4b4352', bootS: '#272238', ...look };
    const rig = B._rig, J = {}; for (const k in rig.joints) J[k] = v(rig.joints[k]).multiplyScalar(S); this.J = J; this.arm0 = v(rig.arm); this.ua = rig.ua * S; this.fa = rig.fa * S;
    this.root = new THREE.Group(); this.bones = rig.bones; const mir = p => V3(-p.x, p.y, p.z), side = (s, p) => s === 'L' ? p.clone() : mir(p); this.side = side;
    const jr = { hips: J.hips, spine: J.spine, chest: J.chest, neck: J.neck }; for (const s of 'LR') Object.assign(jr, { [s + 'clav']: side(s, V3(.03, 1.33, -.01)), [s + 'shh']: side(s, J.sh), [s + 'up']: side(s, J.sh), [s + 'elh']: side(s, J.el), [s + 'fo']: side(s, J.el), [s + 'hih']: side(s, J.hip), [s + 'th']: side(s, J.hip), [s + 'knh']: side(s, J.knee), [s + 'sn']: side(s, J.knee) });
    this.j0 = jr; this.X = {}; for (const b of this.bones) this.X[b] = { q: Q(), p: jr[b].clone() }; this.legU = J.knee.distanceTo(J.hip); this.legL = J.ankle.distanceTo(J.knee);
    // cloth
    const u = { uTape: { value: C(look.tape) }, uTapeS: { value: C(look.tapeS) }, uTrim: { value: C(look.trim) }, uTrimS: { value: C(look.trimS) }, uHi: { value: C(look.hi ?? '#ffffff') }, uHiS: { value: C(look.hiS ?? '#ffffff') }, uHiOn: { value: look.hi ? 1 : 0 }, tPatch: { value: tex.patch }, tBack: { value: tex.back } };
    const mk = (name, base, shade, body) => { const g = geoOf(B[name]); for (const a of ['position', 'normal', 'outline']) g.attributes[a].setUsage(THREE.DynamicDrawUsage); const m = inked(g, toon({ base, shade, rest: 1, rim: .42, edge: 0, soft: .03, term: .06, bias: .018, uniforms: u, head: CLOTH, body }), this.root, { color: '#0f1433', px: 2.3, max: .0042 }); m.frustumCulled = m.userData.hull.frustumCulled = false; return { g, m, src: B[name] }; };
    this.cloth = [mk('jacket', look.cloth, look.clothS, JACKET), mk('trousers', look.pants, look.pantsS, TROUSERS)];
    // hands
    this.hands = { L: {}, R: {} }; this.wrist = { L: new THREE.Group(), R: new THREE.Group() }; const hs = look.handS ?? 1.04;
    const gm = toon({ base: look.glove, shade: look.gloveS, mask: 1, edge: 0, rim: .35, soft: .03, bias: .012, uniforms: { uCu: { value: C(look.cuff) }, uCuS: { value: C(look.cuffS) } }, head: 'uniform vec3 uCu,uCuS;', body: 'float c=smoothstep(-.03,.03,vM.x); b=mix(b,uCu,c); s=mix(s,uCuS,c);' });
    for (const s of 'LR') { this.root.add(this.wrist[s]); for (const h of ['open', 'relax', 'point', 'fist', 'thumb', 'grip', 'pinch']) { const g = geoOf(M['hand_' + h], { maskFrom: ['cuff'] }); if (s === 'L') { for (const a of ['position', 'normal', 'outline']) { const d = g.attributes[a].array; for (let i = 0; i < d.length; i += 3) d[i] *= -1; } const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } const G = new THREE.Group(); G.scale.setScalar(hs); inked(g, gm, G, { color: '#1b2244', px: 2.0, max: .0034 }); G.visible = false; this.wrist[s].add(G); this.hands[s][h] = G; } }
    // boots
    this.foot = {}; const bm = toon({ base: look.boot, shade: look.bootS, mask: 1, edge: 0, spec: .22, gloss: 30, rim: .4, body: 'float k=smoothstep(-.03,.03,vM.x); b=mix(b,vec3(.17,.16,.22),k); s=mix(s,vec3(.10,.09,.16),k); float d2=smoothstep(.5,.9,n.y)*.35; b=mix(b,vec3(.78,.70,.58),d2);' });
    for (const s of 'LR') { const G = new THREE.Group(); this.root.add(G); inked(geoOf(M.boot, { maskFrom: ['sole', 'toe'] }), bm, G, { color: '#141226', px: 2.2, max: .004 }); this.foot[s] = G; }
    // head + zip tab
    this.h = buildHead(M, look, tex); this.h.group.scale.setScalar(look.headS ?? 1.07); this.root.add(this.h.group); this.extras = new THREE.Group(); this.root.add(this.extras);
    if (!look.hi) { const tab = new THREE.Group(); const g = new THREE.BoxGeometry(.0075, .030, .005); g.translate(0, -.016, 0); inked(g, toon({ base: '#1fc05a', shade: '#0e7a46', edge: 0 }), tab, { px: 1.2, max: .0014 }, { nocast: 1 }); this.tab = tab; this.root.add(tab); }
    this.pose = REST; this.root.traverse(o => { if (o.isMesh && !o.userData.nocast) o.layers.enable(1); });
  }
  ik(s, S0, T, a, b, pole) { const d = T.clone().sub(S0); let L = d.length(); const m = (a + b) * .9985; if (L > m) { L = m; } L = Math.max(L, Math.abs(a - b) + .02); d.normalize(); const T1 = S0.clone().addScaledVector(d, L), ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize(); return { E: S0.clone().addScaledVector(d, a * ca).addScaledVector(p, a * Math.sqrt(1 - ca * ca)), T: T1, p }; }
  set(pose) {
    const P = this.pose = pose, X = this.X, j = this.j0, J = this.J, put = (b, q, p) => { X[b].q.copy(q); X[b].p.copy(p); }, from = (b, c) => j[c].clone().sub(j[b]).applyQuaternion(X[b].q).add(X[b].p);
    const br = P.breath ?? 0;
    put('hips', eul(P.hipR), v(P.hips)); put('spine', X.hips.q.clone().multiply(eul(P.spine)), from('hips', 'spine')); put('chest', X.spine.q.clone().multiply(eul([P.chest[0] - br * .012, P.chest[1], P.chest[2]])), from('spine', 'chest')); put('neck', X.chest.q.clone().multiply(eul(P.neck)), from('chest', 'neck'));
    const hq = X.chest.q.clone().multiply(eul(P.head)), hr = V3(0, 1.552, .018).sub(j.neck).applyQuaternion(X.neck.q.clone().slerp(hq, .55)).add(X.neck.p); this.h.group.position.copy(hr); this.h.group.quaternion.copy(hq);
    for (const s of 'LR') {
      const sg = s === 'L' ? 1 : -1, A = P[s], sh = P['sh' + s], cl = s + 'clav', cq = X.chest.q.clone().multiply(eul([0, -sg * sh[1] * 1.6, sg * sh[0] * 1.6])); put(cl, cq, from('chest', cl)); const Sp = from(cl, s + 'up');
      const T = A.rel === 'chest' ? v(A.p).sub(V3(0, 1.14, 0)).applyQuaternion(X.chest.q).add(X.chest.p) : v(A.p), rq = A.rel === 'chest' ? X.chest.q : null, vv = a => rq ? v(a).applyQuaternion(rq) : v(a);
      const r = this.ik(s, Sp, T, this.ua, this.fa, vv(A.pole)), d0 = this.side(s, this.arm0), p0 = V3(0, 0, -1), d1 = r.E.clone().sub(Sp).normalize(), d2 = r.T.clone().sub(r.E).normalize();
      const q1 = rotTo(d0, p0, d1, r.p), q2 = rotTo(d0, p0, d2, r.p); put(s + 'up', q1, Sp); put(s + 'shh', cq.clone().slerp(q1, .5), Sp); put(s + 'fo', q2, r.E); put(s + 'elh', q1.clone().slerp(q2, .5), r.E);
      const f = A.f ? vv(A.f).normalize() : d2, n = vv(A.n ?? [-sg, 0, 0]); const y = f.clone(), z = n.addScaledVector(y, -n.dot(y)).normalize(), x = y.clone().cross(z), w = this.wrist[s]; w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); w.position.copy(r.T).addScaledVector(d2, .002); for (const h in this.hands[s]) this.hands[s][h].visible = h === A.h;
      // legs
      const F = P['f' + s], fq = eul(F.r), G = this.foot[s]; G.position.set(...F.p); G.quaternion.copy(fq); const an = V3(0, .095, -.026).applyQuaternion(fq).add(G.position), hp = from('hips', s + 'th');
      const kp = V3(Math.sin(F.r[1]) * .8 + sg * .08 + (F.k ?? 0), .12, 1), g = this.ik(s, hp, an, this.legU, this.legL, kp), u0 = j[s + 'knh'].clone().sub(j[s + 'th']).normalize(), l0 = this.side(s, J.ankle).sub(j[s + 'knh']).normalize(), z0 = V3(0, 0, 1), k1 = g.E.clone().sub(hp).normalize(), k2 = an.clone().sub(g.E).normalize();
      const a1 = rotTo(u0, z0, k1, g.p), a2 = rotTo(l0, z0, k2, g.p); put(s + 'th', a1, hp); put(s + 'hih', X.hips.q.clone().slerp(a1, .5), hp); put(s + 'sn', a2, g.E); put(s + 'knh', a1.clone().slerp(a2, .5), g.E);
    }
    if (this.tab) { this.tab.position.copy(V3(0, 1.335, .1115).sub(j.chest).applyQuaternion(X.chest.q).add(X.chest.p)); this.tab.quaternion.copy(X.chest.q); }
    this.skin(); this.h.face.paint(P.face); this.root.updateMatrixWorld(true); return this;
  }
  skin() {
    const nb = this.bones.length, m = new Float32Array(nb * 12), t = new THREE.Matrix4(); this.bones.forEach((b, i) => { const x = this.X[b], e = t.makeRotationFromQuaternion(x.q).elements, r = this.j0[b], o = i * 12; m[o] = e[0]; m[o + 1] = e[4]; m[o + 2] = e[8]; m[o + 4] = e[1]; m[o + 5] = e[5]; m[o + 6] = e[9]; m[o + 8] = e[2]; m[o + 9] = e[6]; m[o + 10] = e[10]; m[o + 3] = x.p.x - (e[0] * r.x + e[4] * r.y + e[8] * r.z); m[o + 7] = x.p.y - (e[1] * r.x + e[5] * r.y + e[9] * r.z); m[o + 11] = x.p.z - (e[2] * r.x + e[6] * r.y + e[10] * r.z); });
    const w = new Float32Array(12), wx = this.look.slim ?? 1;
    for (const { g, src } of this.cloth) {
      const P = src.position.data, N = src.normal.data, BI = src.bi.data, BW = src.bw.data, p = g.attributes.position.array, n = g.attributes.normal.array, o = g.attributes.outline.array, c = P.length / 3;
      for (let i = 0; i < c; i++) {
        w.fill(0); for (let k = 0; k < 4; k++) { const f = BW[i * 4 + k]; if (f < .001) continue; const b = BI[i * 4 + k] * 12; for (let q = 0; q < 12; q++) w[q] += m[b + q] * f; }
        const a = i * 3, x = P[a] * S * wx, y = P[a + 1] * S, z = P[a + 2] * S * wx, nx = N[a], ny = N[a + 1], nz = N[a + 2];
        p[a] = w[0] * x + w[1] * y + w[2] * z + w[3]; p[a + 1] = w[4] * x + w[5] * y + w[6] * z + w[7]; p[a + 2] = w[8] * x + w[9] * y + w[10] * z + w[11];
        const u = w[0] * nx + w[1] * ny + w[2] * nz, vv = w[4] * nx + w[5] * ny + w[6] * nz, q = w[8] * nx + w[9] * ny + w[10] * nz, l = 1 / Math.hypot(u, vv, q); o[a] = n[a] = u * l; o[a + 1] = n[a + 1] = vv * l; o[a + 2] = n[a + 2] = q * l;
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.outline.needsUpdate = true;
    }
  }
}
