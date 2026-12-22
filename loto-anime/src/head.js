// The head of a character: sculpted mesh + painted face decal, glasses, clear goggles, helmet with the OCP mark.
import * as THREE from 'three';
import { toon, hull, geoOf, C, V3, clamp, lerp } from './engine.js';

const S = .01; // cm -> m
const mk = (g, m, par, o = {}) => { const x = new THREE.Mesh(g, m); Object.assign(x.userData, o); if (o.order) x.renderOrder = o.order; par.add(x); return x; };
export const withOutline = g => { if (!g.attributes.outline) g.setAttribute('outline', g.attributes.normal.clone()); return g; };
export function inked(g, m, par, ink = {}, o = {}) { withOutline(g); const a = mk(g, m, par, o); const h = mk(g, hull(ink), par, { nocast: 1 }); h.renderOrder = (o.order ?? 0) - .5; a.userData.hull = h; return a; }

// ---------------------------------------------------------------- painted face
const FW = 1152, FH = Math.round(FW * 15.8 / 15.2);
export class FacePaint {
  constructor(look) {
    this.look = look; this.cv = document.createElement('canvas'); this.cv.width = FW; this.cv.height = FH; this.g = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.NoColorSpace; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.anisotropy = 4; this.key = '';
  }
  // f: open 0..1.2, squint, lx, ly, brow (up), angry (-1..1), sad, mo (mouth open), mw (width), sm (smile -1..1), teeth, wince, shout (0..1: corners down, lips apart)
  paint(f) {
    const key = JSON.stringify(f, (k, v) => typeof v === 'number' ? Math.round(v * 50) / 50 : v); if (key === this.key) return; this.key = key;
    const g = this.g, L = this.look, k = FW / 15.2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, FW, FH); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) { g.setTransform(k * s, 0, 0, -k, 7.6 * k, 6.2 * k); this.eye(g, f, s, L); }
    g.setTransform(k, 0, 0, -k, 7.6 * k, 6.2 * k); this.mouth(g, f, L); this.nose(g, L); this.tex.needsUpdate = true;
  }
  eye(g, f, s, L) {
    const o = clamp((f.open ?? 1), 0, 1.25), fem = L.fem ? 1 : 0, sq = f.squint ?? 0; g.save(); g.translate(L.eyeX ?? 3.72, L.eyeY ?? .22); g.scale(L.eyeS ?? 1.2, L.eyeS ?? 1.3);
    const up = lerp(-.42, 1.12 + fem * .14, clamp(o, 0, 1.2)), lo = lerp(-.62, -.86, clamp(o)) + sq * .42, inx = -1.62, iny = -.28, ox = 1.72, oy = .16 + fem * .16 - (f.sad ?? 0) * .22 + (f.angry ?? 0) * .12;
    const top = p => { p.moveTo(inx, iny); p.bezierCurveTo(inx + .5, up * .95 - (f.angry ?? 0) * .28, .35, up * 1.32, ox, oy); };
    const lid = new Path2D(); top(lid); lid.bezierCurveTo(1.15, lo * .95, -.55, lo * 1.12, inx, iny); lid.closePath();
    if (o > .06) {
      g.save(); g.clip(lid); g.fillStyle = '#fbf8f6'; g.fillRect(-3, -3, 6, 6);
      const ix = .06 + (f.lx ?? 0) * s * .62, iy = .06 + (f.ly ?? 0) * .42, rx = .86 * (f.iris ?? 1), ry = 1.02 * (f.iris ?? 1);
      const gr = g.createLinearGradient(0, iy + ry, 0, iy - ry); gr.addColorStop(0, L.iris[0]); gr.addColorStop(.55, L.iris[1]); gr.addColorStop(1, L.iris[2]);
      g.fillStyle = L.iris[0]; g.beginPath(); g.ellipse(ix, iy, rx + .07, ry + .07, 0, 0, 7); g.fill(); g.fillStyle = gr; g.beginPath(); g.ellipse(ix, iy, rx, ry, 0, 0, 7); g.fill();
      g.fillStyle = '#120a0c'; g.beginPath(); g.ellipse(ix, iy + .04, rx * .48, ry * .5, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(62,46,92,.42)'; g.beginPath(); g.moveTo(inx - .2, iny + .1); g.bezierCurveTo(inx + .5, up * .95 - .42, .35, up * 1.32 - .5, ox + .1, oy - .1); g.lineTo(ox, 3); g.lineTo(inx, 3); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix - .3 * s, iy + .42, .27, .33, 0, 0, 7); g.fill(); g.globalAlpha = .75; g.beginPath(); g.ellipse(ix + .34 * s, iy - .5, .14, .16, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.restore();
    }
    // lids
    g.strokeStyle = g.fillStyle = L.line; const T = (.17 + .05 * fem) * lerp(1.1, 1, o); g.beginPath(); top(g); const w = .30 + fem * .12;
    g.bezierCurveTo(ox + .05, oy + .05, ox + .16 + fem * .3, oy + .1 + fem * .25, ox + .2 + fem * .35, oy + .16 + fem * .3); g.bezierCurveTo(1.2, up * 1.1 + w + .02, -.4, up * 1.18 + w * .8 - (f.angry ?? 0) * .2, inx - .03, iny + T * .5); g.closePath(); g.fill();
    if (fem) { g.lineWidth = .11; g.beginPath(); g.moveTo(ox - .1, oy + .1); g.lineTo(ox + .5, oy + .62); g.moveTo(ox - .5, oy + .5); g.lineTo(ox + .05, oy + .98); g.stroke(); }
    g.lineWidth = .085; g.globalAlpha = .8; g.beginPath(); g.moveTo(-.55, lo * .86 + .02); g.quadraticCurveTo(.6, lo * 1.02, ox - .22, oy - .42); g.stroke();
    g.globalAlpha = .5; g.lineWidth = .075; g.beginPath(); g.moveTo(inx + .35, up * .62 + .62); g.quadraticCurveTo(.2, up * 1.05 + .58, ox + .1, oy + .82); g.stroke(); g.globalAlpha = 1;
    // brow
    const by = 2.72 + (f.brow ?? 0) * .5 + (f.open > 1 ? (f.open - 1) * 1.2 : 0), an = (f.angry ?? 0) * .62 - (f.sad ?? 0) * .6, th = fem ? .42 : .82; g.fillStyle = L.brow; g.beginPath();
    g.moveTo(-1.95, by - an - .12); g.bezierCurveTo(-.9, by - an * .4 + .42, .9, by + .62, 2.55, by - .12 + (an < 0 ? an * .3 : 0)); g.bezierCurveTo(1.1, by + .12 - th * .28, -.4, by - an * .45 - th * .42, -1.85, by - an - th); g.closePath(); g.fill(); g.restore();
  }
  nose(g, L) { g.strokeStyle = L.line; g.globalAlpha = .55; g.lineWidth = .12; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .42, -4.02); g.quadraticCurveTo(s * .86, -3.78, s * 1.2, -3.98); g.stroke(); } g.globalAlpha = 1; }
  mouth(g, f, L) {
    const o = clamp(f.mo ?? 0, 0, 1.3), sh = f.shout ?? 0, w = 1.72 * (f.mw ?? 1) * (1 - .16 * sh), sm = f.sm ?? .25, y = -6.35, cy = y + sm * .42 - sh * .62 * o, d = o * 2.1 * (1 + .22 * sh), bw = .82 + .30 * sh; g.strokeStyle = L.line; g.lineWidth = .15;
    if (o < .05) { g.beginPath(); g.moveTo(-w, cy); g.quadraticCurveTo(0, y - sm * .55, w, cy); g.stroke(); g.lineWidth = .13; g.beginPath(); g.moveTo(-w - .1, cy + .1); g.lineTo(-w + .08, cy - .1); g.moveTo(w + .1, cy + .1); g.lineTo(w - .08, cy - .1); g.stroke(); }
    else {
      const p = new Path2D(), t = y + .12 + sm * .1 + o * (.22 + .60 * sh); p.moveTo(-w, cy); p.bezierCurveTo(-w * .55, t, w * .55, t, w, cy); p.bezierCurveTo(w * bw, y - d * .98 - .1, -w * bw, y - d * .98 - .1, -w, cy); p.closePath();
      g.fillStyle = '#5b1a24'; g.fill(p); g.save(); g.clip(p); g.fillStyle = '#d8696a'; g.beginPath(); g.ellipse(0, y - d * .92, w * .72, d * .42 + .05, 0, 0, 7); g.fill(); g.fillStyle = '#fffaf4'; const th = Math.min(.62, .24 + o * .34); g.fillRect(-w, t - .1 - th, w * 2, th + .8); if (f.teeth) g.fillRect(-w, y - d * 1.05, w * 2, .5 * f.teeth); g.restore(); g.stroke(p);
    }
    g.globalAlpha = .32; g.lineWidth = .12; g.beginPath(); g.moveTo(-.62, y - d * .8 - .95); g.quadraticCurveTo(0, y - d * .8 - 1.08, .62, y - d * .8 - .95); g.stroke(); g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- hero look
export const HERO = { skin: '#e2ab84', skinS: '#a9685a', beard: ['#54404a', '#2c2233'], hair: ['#2f2733', '#1b1726'], line: '#2a1a26', brow: '#2b2029', iris: ['#170c10', '#43241b', '#8a5230'], helmet: '#eef2f8', helmetS: '#a3b1d6', glasses: true, goggles: true, beardK: .86 };

export function buildHead(M, look, tex) {
  const G = new THREE.Group(), L = { ...HERO, ...look }, T = {};
  const FP = M.face.position.data, fz = (x, y) => { const i = Math.round((clamp(x, -7.6, 7.6) + 7.6) / 15.2 * 63), j = Math.round((clamp(y, -9.6, 6.2) + 9.6) / 15.8 * 65); return FP[(j * 64 + i) * 3 + 2]; };
  // skin
  const u = { uB1: { value: C(L.beard[0]) }, uB2: { value: C(L.beard[1]) }, uH1: { value: C(L.hair[0]) }, uH2: { value: C(L.hair[1]) }, uBk: { value: L.beardK } };
  const skin = toon({ base: L.skin, shade: L.skinS, rest: 1, mask: 1, rim: .30, edge: 0, soft: .03, term: .10, self: 1, bias: .02, uniforms: u, head: 'uniform vec3 uB1,uB2,uH1,uH2; uniform float uBk;', body: `
    { vec3 q=vR; float ax=abs(q.x); float bl=exp(-(pow((ax-5.6)/2.0,2.)+pow((q.y+2.6)/1.5,2.)))*.55*step(0.,q.z)+exp(-(q.x*q.x/2.2+pow((q.y+3.2)/1.4,2.)))*.5*step(6.,q.z)+smoothstep(8.6,10.,ax)*.55*step(-6.,q.z);
      b=mix(b,b*vec3(1.03,.80,.76),bl); s=mix(s,s*vec3(1.05,.82,.82),bl);
      float e=vM.x+(vn(q*3.1)-.5)*.34; float bd=smoothstep(-.16,.20,e)*uBk; float dots=step(.58,vn(q*9.))*smoothstep(-.75,-.05,vM.x)*.35*step(-9.,vM.x)*step(.01,uBk); bd=max(bd,dots); b=mix(b,uB1,bd); s=mix(s,uB2,bd);
      float hr=smoothstep(-.05,.08,vM.y+(vn(q*vec3(4.,1.2,4.))-.5)*.3); b=mix(b,uH1,hr); s=mix(s,uH2,hr); }` });
  const hg = geoOf(M.head, { maskFrom: ['beard', 'hair', null, null] }); T.skin = inked(hg, skin, G, { color: '#3a1f2b', px: 2.0, max: .0032 });
  // painted face: takes the light of the skin through a multiply trick, stays unlit otherwise
  T.face = new FacePaint(L); const fg = geoOf(M.face); const fm = toon({ base: '#ffffff', shade: '#a79bc4', glass: 1, rim: 0, term: .10, self: .85, bias: .03, uniforms: { tF: { value: T.face.tex } }, head: 'uniform sampler2D tF;', body: 'vec4 q=texture(tF,vUv); if(q.a<.004) discard; b=q.rgb/max(q.a,.001); s=b*vec3(.70,.62,.80); al=q.a;' });
  fm.premultipliedAlpha = false; fm.polygonOffset = true; fm.polygonOffsetFactor = -1; fm.polygonOffsetUnits = -2; mk(fg, fm, G, { nocast: 1, order: 1 });
  // glasses
  if (L.glasses) {
    const Rl = 3.12, cx = 3.72, cy = .16, z0 = Math.max(fz(3.7, .2) + 1.35, fz(0, 1.0) - .05), gm = toon({ base: L.frame ?? '#27376b', shade: '#121a3d', spec: .5, gloss: 60, rim: .5, edge: 0, self: .4 }), gl = new THREE.Group(); G.add(gl); T.glasses = gl;
    const pts = [[Rl - .30, -.30], [Rl - .30, .30], [Rl - .10, .44], [Rl + .20, .44], [Rl + .36, .26], [Rl + .36, -.30], [Rl - .30, -.30]].map(p => new THREE.Vector2(p[0] * S, p[1] * S));
    const lens = toon({ base: '#8fc4ff', shade: '#8fc4ff', glass: 1, alpha: .10, rim: 0, self: 0, body: `{ float d=vUv.x*.86+vUv.y*.5; float k=smoothstep(.40,.41,d)*smoothstep(.56,.55,d)+.7*smoothstep(.60,.61,d)*smoothstep(.655,.645,d); al=.09+.30*k*smoothstep(.1,.5,vUv.y); b=s=mix(b,vec3(.90,.96,1.),k); float r=length(vUv-.5)*2.; al+=.18*smoothstep(.8,1.,r); }` });
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * cx * S, cy * S, (z0) * S); e.rotation.set(-.05, s * .15, 0); gl.add(e);
      const ring = new THREE.LatheGeometry(pts, 44).rotateX(Math.PI / 2); inked(ring, gm, e, { color: '#0b1030', px: 1.3, max: .0016 }, { nocast: 1 });
      const lg = new THREE.CircleGeometry((Rl - .15) * S, 40); mk(lg, lens, e, { nocast: 1, order: 6 });
      const wing = new THREE.BoxGeometry(.8 * S, 1.0 * S, .75 * S); wing.translate(s * (Rl + .48) * S, 1.55 * S, 0); inked(wing, gm, e, { color: '#0b1030', px: 1.3, max: .0016 }, { nocast: 1 });
      for (const k of [0, 1]) { const r = new THREE.SphereGeometry(.13 * S, 8, 6); r.translate(s * (Rl + .34 + k * .36) * S, 1.62 * S, .42 * S); mk(r, toon({ base: '#eef6ff', shade: '#b9c8e6', edge: 0, rim: 0 }), e, { nocast: 1 }); }
      const tp = new THREE.CatmullRomCurve3([[s * 7.35, 1.75, z0 - .55], [s * 7.95, 1.75, z0 - 3.2], [s * 8.35, 1.7, 3.0], [s * 8.9, 1.5, -1.0], [s * 9.0, -.2, -3.2]].map(p => V3(p[0] * S, p[1] * S, p[2] * S))); inked(new THREE.TubeGeometry(tp, 20, .30 * S, 6), gm, gl, { color: '#0b1030', px: 1.2, max: .0014 }, { nocast: 1 });
    }
    const br = new THREE.CatmullRomCurve3([[-.72, .9, z0 + .2], [0, 1.35, z0 + .55], [.72, .9, z0 + .2]].map(p => V3(p[0] * S, p[1] * S, p[2] * S))); inked(new THREE.TubeGeometry(br, 10, .27 * S, 6), gm, gl, { color: '#0b1030', px: 1.2, max: .0014 }, { nocast: 1 });
  }
  // clear over-goggles
  if (L.goggles) {
    const g = new THREE.Group(); G.add(g); T.goggles = g;
    mk(geoOf(M.goggles), toon({ base: '#dff1ff', shade: '#c2dbf7', glass: 1, side: THREE.DoubleSide, rim: 0, self: 0, body: `{ float d=vUv.x+vUv.y*.10; float k=smoothstep(.302,.306,d)*smoothstep(.350,.346,d)+.8*smoothstep(.360,.363,d)*smoothstep(.372,.369,d)+.9*smoothstep(.70,.704,d)*smoothstep(.722,.718,d); float f2=pow(1.-abs(dot(n,V)),2.5); al=.045+.33*k*smoothstep(.0,.25,vUv.y)*smoothstep(1.,.8,vUv.y)+.35*f2; b=s=mix(vec3(.84,.94,1.),vec3(1.),k); }` }), g, { nocast: 1, order: 8 });
    const P = M.goggles_rim.position.data, pts = []; for (let i = 0; i < P.length; i += 3 * 3) pts.push(V3(P[i] * S, P[i + 1] * S, P[i + 2] * S));
    const c = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .3); mk(new THREE.TubeGeometry(c, 160, .13 * S, 5, true), toon({ base: '#eaf6ff', shade: '#8fa9cf', edge: 0, rim: .3, self: 0, glass: 1, alpha: .8 }), g, { nocast: 1, order: 9 });
  }
  // helmet
  if (L.helmet) {
    const h = new THREE.Group(); G.add(h); T.helmet = h;
    inked(geoOf(M.helmet), toon({ base: L.helmet, shade: L.helmetS, spec: .16, gloss: 90, rim: .30, edge: .55, soft: .03, term: .08 }), h, { color: '#26305a', px: 2.3, max: .0038 });
    mk(geoOf(M.liner), toon({ base: '#6f7690', shade: '#3c4160', side: THREE.DoubleSide, edge: 0, rim: 0 }), h);
    if (tex.logo) mk(geoOf(M.helmet_logo), toon({ base: '#0f8f4a', shade: '#0b5f46', glass: 1, rim: 0, uniforms: { tL: { value: tex.logo } }, head: 'uniform sampler2D tL;', body: 'vec4 q=texture(tL,vUv); al=q.a; if(al<.004) discard;' }), h, { nocast: 1, order: 2 });
  }
  T.group = G; return T;
}
