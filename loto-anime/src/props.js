// Lockout gear and hand props: padlocks, tag, hasp, key, voltage tester, clipboard, terminal panel, stone, tool bag.
import * as THREE from 'three';
import { toon, C, V3 } from './engine.js';
import { Kit, cbox, cyl, tubeOf, rod } from './geo.js';
import { inked } from './head.js';
import { canvasTex, loadImg } from './tex.js';
import { decal } from './set.js';
import { padlockIcon, warn } from './signs.js';

const F = (g, s, w = 800) => { g.font = `${w} ${s}px "Barlow Condensed"`; }, mid = (g, t, x, y) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const M = {};
export async function initProps(sg) {
  const logo = await loadImg('assets/logo/ocp_h.svg'), a = logo.width / logo.height;
  M.steel = toon({ base: '#dfe8f3', shade: '#7484ad', spec: .7, gloss: 60, edge: 0 }); M.brass = toon({ base: '#f2c04f', shade: '#9a6236', spec: .7, gloss: 50, edge: 0 }); M.black = toon({ base: '#3b3f55', shade: '#1b1d33', spec: .25, edge: 0 }); M.alu = toon({ base: '#e9eef6', shade: '#93a2cb', spec: .3, edge: 0 });
  M.yellow = toon({ base: '#ffc81f', shade: '#c4702a', spec: .3, edge: 0 }); M.red = toon({ base: '#ea3428', shade: '#96193c', spec: .5, gloss: 46, edge: 0 }); M.rope = toon({ base: '#2b2f45', shade: '#15172a', edge: 0 }); M.cop = toon({ base: '#e48a4c', shade: '#8e4038', spec: .7, edge: 0 }); M.grey = toon({ base: '#c9d1de', shade: '#7d8bb4', edge: .6, noise: .05 });
  M.label = canvasTex(600, 620, (g, w, h) => { g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(0, 0, w, h, 60); g.fill(); g.fillStyle = '#d6271f'; g.beginPath(); g.roundRect(0, 0, w, 210, 60); g.fill(); g.fillRect(0, 120, w, 90); g.fillStyle = '#fff'; F(g, 170, 900); mid(g, 'DANGER', w / 2, 112); g.fillStyle = '#1a2036'; F(g, 96, 900); mid(g, 'NE PAS', w / 2, 290); mid(g, 'ENLEVER', w / 2, 380); g.drawImage(logo, w / 2 - 150, 465, 300, 300 / a); });
  M.tag = canvasTex(620, 1180, (g, w, h) => {
    g.drawImage(sg.tag.image, 0, 0); g.strokeStyle = g.fillStyle = '#1b46b8'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(226, 700); for (let i = 0; i < 16; i++) g.quadraticCurveTo(232 + i * 20 + 14, 700 - (i % 3 === 0 ? 62 : 26), 246 + i * 20, 700 - (i % 2) * 14); g.stroke();
    g.save(); g.transform(1, 0, -.18, 1, 150, 0); g.textAlign = 'left'; g.font = '600 74px "Barlow Condensed"'; g.fillText('BOURRAGE', 234, 1006); g.font = '600 68px "Barlow Condensed"'; g.fillText('15/01 – 7h30', 212, 846); g.restore();
  });
  M.stripes = sg.stripes;
  M.sheet = canvasTex(900, 1240, (g, w, h) => {
    g.fillStyle = '#fdfdf8'; g.fillRect(0, 0, w, h); g.drawImage(logo, 50, 40, 270, 270 / a); g.fillStyle = '#143a7a'; F(g, 62, 900); g.textAlign = 'right'; g.fillText('FICHE DE', w - 48, 82); g.fillText('CONSIGNATION', w - 48, 144); g.fillRect(44, 170, w - 88, 8);
    [['ÉLECTRIQUE', '#f2a900'], ['PNEUMATIQUE', '#1597d4'], ['MÉCANIQUE', '#e4572e'], ['GRAVITÉ', '#7c4dd8']].forEach(([t, c], i) => { const y = 250 + i * 180; g.fillStyle = c; g.beginPath(); g.roundRect(56, y, 110, 110, 20); g.fill(); g.fillStyle = '#1a2036'; F(g, 76, 800); g.textAlign = 'left'; g.fillText(t, 200, y + 82); g.strokeStyle = '#8793ab'; g.lineWidth = 7; g.strokeRect(w - 170, y + 12, 86, 86); g.strokeStyle = '#13a538'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(w - 156, y + 54); g.lineTo(w - 130, y + 82); g.lineTo(w - 78, y + 10); g.stroke(); });
    g.strokeStyle = '#c4cbd9'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(56, 1020 + i * 70); g.lineTo(w - 56 - i * 160, 1020 + i * 70); g.stroke(); }
  });
  return M;
}
const ink = { color: '#1a1733', px: 1.7, max: .0016 };
const add = (g, m, par, o) => inked(g, m, par, { ...ink, ...o });
// hang point = origin (underside of the shackle bow). open: 0 closed .. 1 lifted and swung
export function padlock(color = '#ea3428', shade = '#96193c', { label = true, key = false } = {}) {
  const G = new THREE.Group(), body = new THREE.Group(), sh = new THREE.Group(), m = toon({ base: color, shade, spec: .55, gloss: 42, edge: 0, soft: .02 }); G.add(body, sh);
  add(cbox(.044, .048, .022, .0045).translate(0, -.066, 0), m, body); add(cbox(.046, .010, .024, .003).translate(0, -.045, 0), M.black, body); add(cbox(.046, .006, .024, .0025).translate(0, -.0885, 0), M.black, body);
  if (label) { const l = decal(M.label, .034, .0352, { edge: 0 }); l.position.set(0, -.0675, .0113); l.userData.nocast = 1; body.add(l); const b = l.clone(); b.rotation.y = Math.PI; b.position.z = -.0113; body.add(b); }
  const p = []; p.push([-.0130, -.074, 0], [-.0130, -.052, 0], [-.0130, -.030, 0], [-.0130, -.0125, 0]); for (let i = 1; i < 8; i++) { const a = Math.PI - i / 8 * Math.PI; p.push([Math.cos(a) * .0130, -.0095 + Math.sin(a) * .0130, 0]); } p.push([.0130, -.0125, 0], [.0130, -.026, 0]);
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V3(...q)), false, 'catmullrom', .5), 46, .0036, 12), M.steel, sh); add(new THREE.CylinderGeometry(.0036, .0036, .022, 12).translate(.0130, -.036, 0), M.steel, sh);
  if (key) { const k = keyProp(); k.position.set(0, -.0905, 0); k.rotation.x = Math.PI; k.visible = true; body.add(k); G.userData.key = k; }
  G.userData.open = o => { sh.position.set(0, Math.min(1, o * 2) * .016, 0); const a = Math.max(0, o - .4) / .6 * .9; sh.rotation.y = a; sh.position.x = -.0130 + .0130 * Math.cos(a); sh.position.z = -.0130 * Math.sin(a) * -1 * -1; }; G.userData.open(0);
  G.traverse(o => { if (o.isMesh && !o.userData.nocast) o.layers.enable(1); }); return G;
}
// key: origin at the shoulder, blade towards -y (into the lock when rotated), bow towards +y
export function keyProp({ fob = false } = {}) {
  const G = new THREE.Group(); add(cbox(.0075, .020, .0022, .0006).translate(0, -.009, 0), M.brass, G, { px: 1.2 }); for (let i = 0; i < 3; i++) add(cbox(.003, .0028, .0022, .0004).translate(.0048, -.0045 - i * .005, 0), M.brass, G, { px: 1 });
  add(new THREE.TorusGeometry(.0085, .0032, 10, 26).scale(1.15, 1, .7).translate(0, .0125, 0), M.brass, G, { px: 1.2 });
  if (fob) { add(new THREE.TorusGeometry(.012, .0011, 8, 30).translate(0, .031, 0).rotateY(.5), M.steel, G, { px: 1 }); const f = add(cbox(.024, .036, .004, .0018).translate(0, .062, 0), toon({ base: '#ea3428', shade: '#96193c', spec: .4, edge: 0 }), G, { px: 1.3 }); void f; const d = decal(canvasTex(240, 360, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(24, 40, w - 48, h - 80, 26); g.fill(); g.fillStyle = '#1a2036'; F(g, 150, 900); mid(g, 'N°', w / 2, 120); F(g, 190, 900); mid(g, '1', w / 2, 238); }), .020, .030, { edge: 0 }); d.position.set(0, .062, .0022); G.add(d); }
  G.traverse(o => { if (o.isMesh && !o.userData.nocast) o.layers.enable(1); }); return G;
}
// tag: origin at its hole; slightly bent card
export function tagProp(written = true) {
  const G = new THREE.Group(), w = .078, h = w * 1180 / 620, g = new THREE.PlaneGeometry(w, h, 6, 14); g.translate(0, -h / 2 + .010, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setZ(i, Math.sin((-y) / h * 2.6) * .008 - x * x * 2.2); } g.computeVertexNormals();
  const f = decal(M.tag, w, h, { alpha: 0, edge: .8, geo: g, body: 'vec2 z=abs(vUv-.5)*vec2(620.,1180.); vec2 k=max(z-vec2(250.,530.),0.); if(length(k)>60.||length((vUv-vec2(.5,.937))*vec2(620.,1180.))<26.) discard;' }); f.material.side = THREE.DoubleSide; f.layers.enable(1); G.add(f);
  const tie = add(tubeOf([[0, .002, .001], [-.004, .014, .004], [0, .026, 0], [.004, .014, -.004], [0, .002, -.001]], .0013, 30, 6), M.rope, G, { px: 1 }); void tie; void written; G.userData.card = f; return G;
}
// lockout hasp: jaws at the origin, six padlock holes below
export function hasp() {
  const G = new THREE.Group(), s = new THREE.Shape(), w = .034, y0 = -.030, y1 = -.108; s.moveTo(-w + .008, y0); s.lineTo(w - .008, y0); s.quadraticCurveTo(w, y0, w, y0 - .008); s.lineTo(w, y1 + .010); s.quadraticCurveTo(w, y1, w - .010, y1); s.lineTo(-w + .010, y1); s.quadraticCurveTo(-w, y1, -w, y1 + .010); s.lineTo(-w, y0 - .008); s.quadraticCurveTo(-w, y0, -w + .008, y0);
  const holes = []; for (let i = 0; i < 3; i++) for (const x of [-.0175, .0175]) { const y = -.046 - i * .0235; holes.push([x, y]); const c = new THREE.Path(); c.absellipse(x, y, .0052, .0052, 0, Math.PI * 2, true); s.holes.push(c); }
  add(new THREE.ExtrudeGeometry(s, { depth: .0045, bevelEnabled: true, bevelSize: .0009, bevelThickness: .0009, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -.00225), M.red, G);
  add(new THREE.TorusGeometry(.0175, .0036, 10, 34).scale(1, 1.05, 1).translate(0, -.0165, 0), M.steel, G); add(cbox(.018, .012, .0065, .001).translate(0, -.034, 0), M.steel, G); G.userData.holes = holes; G.traverse(o => { if (o.isMesh) o.layers.enable(1); }); return G;
}
// two-pole voltage tester: probe tip = origin, handle towards +y
export function probe(main = true) {
  const G = new THREE.Group(); add(new THREE.ConeGeometry(.0022, .016, 12).rotateX(Math.PI).translate(0, .008, 0), M.steel, G, { px: 1 }); add(cyl(.0022, .0022, .016, 12).translate(0, .024, 0), M.steel, G, { px: 1 }); add(cyl(.0065, .0045, .034, 18).translate(0, .049, 0), M.black, G); add(cyl(.016, .016, .006, 26).translate(0, .069, 0), M.yellow, G);
  if (main) {
    add(cbox(.036, .130, .026, .007).translate(0, .137, 0), M.yellow, G); add(cbox(.030, .100, .0285, .005).translate(0, .140, 0), M.black, G); const scr = { v: { value: 1 } };
    const cv = document.createElement('canvas'); cv.width = 400; cv.height = 800; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; const d = decal(t, .026, .052, { edge: 0, body: 'em=q.rgb*q.rgb*.55; s=b;' }); d.position.set(0, .122, .0147); d.rotation.z = Math.PI; G.add(d); let last = null; void scr;
    G.userData.show = (txt, col = '#39f08a', bars = 0) => { const k = txt + col + bars; if (k === last) return; last = k; const g = cv.getContext('2d'); g.fillStyle = '#0c1220'; g.fillRect(0, 0, 400, 800); g.fillStyle = col; F(g, 250, 900); mid(g, txt, 200, 200); F(g, 120, 800); mid(g, 'VOLT', 200, 380); for (let i = 0; i < 5; i++) { g.fillStyle = i < bars ? '#ff4a35' : '#24304a'; g.beginPath(); g.roundRect(60, 700 - i * 62, 280, 44, 12); g.fill(); } t.needsUpdate = true; }; G.userData.show('0', '#39f08a');
  } else add(cyl(.0125, .0125, .105, 22).translate(0, .125, 0), M.red, G);
  G.traverse(o => { if (o.isMesh && !o.userData.nocast) o.layers.enable(1); }); return G;
}
export class Cable { // flexible lead between two moving points
  constructor(par, r = .0032, mat) { this.r = r; this.m = new THREE.Mesh(new THREE.BufferGeometry(), mat ?? M.black); this.m.layers.enable(1); this.m.frustumCulled = false; par.add(this.m); }
  set(a, b, sag = .1, da = V3(0, .05, 0), db = V3(0, .05, 0)) { const c = new THREE.CubicBezierCurve3(a, a.clone().add(da).add(V3(0, -sag, 0)), b.clone().add(db).add(V3(0, -sag, 0)), b); this.m.geometry.dispose(); this.m.geometry = new THREE.TubeGeometry(c, 30, this.r, 8); }
}
export function clipboard() { // centre = origin, face +z
  const G = new THREE.Group(); add(cbox(.235, .325, .006, .003), toon({ base: '#2c7fd0', shade: '#1a4590', edge: 0 }), G); const s = decal(M.sheet, .210, .289, { edge: 0 }); s.position.set(0, -.008, .0036); G.add(s); add(cbox(.10, .028, .012, .003).translate(0, .150, .006), M.steel, G); G.traverse(o => { if (o.isMesh && !o.userData.nocast) o.layers.enable(1); }); return G;
}
export function stone(r = .06) { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, v = V3(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 71 + 1) * Math.cos(v.y * 63 + 2) * Math.sin(v.z * 57 + 3); v.multiplyScalar(1 + n * .28); p.setXYZ(i, v.x, v.y * .86, v.z); } const h = g.index ? g.toNonIndexed() : g; h.computeVertexNormals(); const m = new THREE.Mesh(h, toon({ base: '#e6cb98', shade: '#8f7084', noise: .2, edge: 1 })); m.layers.enable(1); return m; }
export function toolbag() { const G = new THREE.Group(), k = new Kit(), m = toon({ base: '#e8372c', shade: '#8d1b3e', spec: .2, edge: 1 }); k.box(m, .52, .24, .24, [0, .12, 0], null, .02); k.box(m, .54, .05, .26, [0, .255, 0], null, .012); k.add(M.steel, tubeOf([[-.14, .28, 0], [-.13, .35, 0], [.13, .35, 0], [.14, .28, 0]], .010, 30, 8)); for (const x of [-.16, .16]) k.box(M.steel, .05, .07, .02, [x, .235, .128], null, .004); k.build(G); return G; }
// inside of the cabinet: terminals L1 L2 L3 N PE. Origin = centre of the terminal row, facing +z
export function terminalPanel() {
  const G = new THREE.Group(), k = new Kit(), fr = toon({ base: '#e3e8ef', shade: '#8d9cc4', edge: 1 }); k.box(M.grey, 1.10, 1.20, .02, [0, .05, -.075]); for (const s of [-1, 1]) k.box(fr, .05, 1.24, .26, [s * .55, .05, .03]); k.box(fr, 1.14, .05, .26, [0, .65, .03]); k.box(fr, 1.14, .05, .26, [0, -.55, .03]);
  k.box(M.black, .50, .17, .075, [0, 0, -.03], null, .008); k.box(M.black, .50, .05, .10, [0, .062, -.020], null, .006); k.box(M.steel, .95, .035, .012, [0, .20, -.06], null, .002); k.box(M.steel, .95, .035, .012, [0, -.24, -.06], null, .002);
  const W = [['L1', '#8a4a26', '#4c2436'], ['L2', '#2f3142', '#15162a'], ['L3', '#9aa3b4', '#5c668c'], ['N', '#2b84dd', '#1a4590']]; this_x = W.map((_, i) => -.18 + i * .12);
  W.forEach(([n, c, s], i) => { const x = this_x[i], m = toon({ base: c, shade: s, spec: .2, edge: .6 }); k.add(m, tubeOf([[x, .60, -.02], [x + .01, .34, -.005], [x, .12, .012], [x, .055, .012]], .0125, 40, 10)); k.add(m, tubeOf([[x, -.055, .012], [x, -.12, .012], [x - .02, -.34, -.005], [x - .03, -.52, -.02]], .0125, 40, 10)); k.box(M.cop, .050, .022, .012, [x, .036, .016], null, .002); k.box(M.cop, .050, .022, .012, [x, -.036, .016], null, .002); for (const y of [.036, -.036]) { k.add(M.brass, cyl(.0125, .0125, .010, 20).rotateX(Math.PI / 2), { p: [x, y, .027] }); k.box(M.black, .017, .003, .002, [x, y, .0325], [0, 0, .5], .0005); } if (i) k.box(M.black, .006, .12, .055, [x - .06, 0, .02], null, .002); });
  const pe = toon({ base: '#ffffff', shade: '#a4aece', edge: .6, body: 'float q=step(.5,fract((vR.y+vR.x*.4)*16.)); b=mix(vec3(.18,.68,.30),vec3(1.,.83,.16),q); s=b*vec3(.55,.55,.75);' }); k.add(pe, tubeOf([[.38, .60, -.02], [.375, .3, 0], [.36, .06, .0], [.36, -.02, .0]], .0125, 40, 10)); k.box(M.cop, .12, .030, .012, [.36, -.036, .0], null, .002); for (const x of [.33, .39]) k.add(M.brass, cyl(.0125, .0125, .010, 20).rotateX(Math.PI / 2), { p: [x, -.036, .011] }); k.build(G);
  const lab = canvasTex(1500, 136, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2036'; F(g, 118, 900); W.forEach(([n], i) => mid(g, n, w * (.14 + i * .24), h / 2 + 8)); }); const l = decal(lab, .50, .045, { edge: .5 }); l.position.set(0, .0635, .0315); G.add(l); const w2 = decal(canvasTex(700, 640, (g, w, h) => warn(g, w / 2, h * .56, 270)), .13, .119, { alpha: 1 }); w2.position.set(-.40, .40, -.062); G.add(w2);
  G.userData.x = this_x; return G;
}
let this_x = [];
export { M as PM, padlockIcon };
