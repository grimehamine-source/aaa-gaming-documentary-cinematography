// small modelling kit: chamfered boxes, beams, struts, pipes; geometry is merged per material
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V3 } from './engine.js';
const flat = g => { const n = g.index ? g.toNonIndexed() : g; return n; };
export function cbox(w, h, d, c = .01) {
  const x = w / 2, y = h / 2, z = d / 2, S = [-1, 1], tri = [], P = (a, sx, sy, sz) => V3(sx * (a === 0 ? x : x - c), sy * (a === 1 ? y : y - c), sz * (a === 2 ? z : z - c));
  const quad = (a, b, e, f) => { const n = b.clone().sub(a).cross(e.clone().sub(a)); const m = a.clone().add(b).add(e).add(f); n.dot(m) < 0 ? tri.push(a, e, b, a, f, e) : tri.push(a, b, e, a, e, f); };
  for (const s of S) { quad(P(0, s, -1, -1), P(0, s, 1, -1), P(0, s, 1, 1), P(0, s, -1, 1)); quad(P(1, -1, s, -1), P(1, 1, s, -1), P(1, 1, s, 1), P(1, -1, s, 1)); quad(P(2, -1, -1, s), P(2, 1, -1, s), P(2, 1, 1, s), P(2, -1, 1, s)); }
  if (c > 0) {
    for (const a of S) for (const b of S) { quad(P(0, a, b, -1), P(0, a, b, 1), P(1, a, b, 1), P(1, a, b, -1)); quad(P(1, -1, a, b), P(1, 1, a, b), P(2, 1, a, b), P(2, -1, a, b)); quad(P(0, a, -1, b), P(0, a, 1, b), P(2, a, 1, b), P(2, a, -1, b)); }
    for (const a of S) for (const b of S) for (const e of S) { const A = P(0, a, b, e), B = P(1, a, b, e), D = P(2, a, b, e), n = B.clone().sub(A).cross(D.clone().sub(A)); n.dot(A) < 0 ? tri.push(A, D, B) : tri.push(A, B, D); }
  }
  const g = new THREE.BufferGeometry().setFromPoints(tri), uv = new Float32Array(tri.length * 2); tri.forEach((p, i) => { uv[i * 2] = p.x / w + .5; uv[i * 2 + 1] = p.y / h + .5; }); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const T = (g, { p, r, s } = {}) => { p ??= [0, 0, 0]; r ??= [0, 0, 0]; s ??= 1; return g.applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V3(...s) : V3(s, s, s))); };
export const cyl = (r1, r2, h, n = 24, open = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, open);
export function tubeOf(pts, r, seg = 40, n = 8, closed = false) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed, 'catmullrom', .35), seg, r, n, closed); }
export function between(a, b, w, h) { // box from a to b
  const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.BoxGeometry(w, h, L); const m = new THREE.Matrix4().lookAt(V3(0, 0, 0), d, Math.abs(d.y / L) > .95 ? V3(1, 0, 0) : V3(0, 1, 0)); m.setPosition(A.add(B).multiplyScalar(.5)); return g.applyMatrix4(m);
}
export function rod(a, b, r, n = 10) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, n); const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); m.setPosition(A.add(B).multiplyScalar(.5)); return g.applyMatrix4(m); }
export function ibeam(a, b, h = .2, w = .12, t = .014) { // I section, web vertical
  const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), gs = [new THREE.BoxGeometry(w, t, L).translate(0, h / 2 - t / 2, 0), new THREE.BoxGeometry(w, t, L).translate(0, -h / 2 + t / 2, 0), new THREE.BoxGeometry(t * .8, h, L)]; const m = new THREE.Matrix4().lookAt(V3(0, 0, 0), d, Math.abs(d.y / L) > .95 ? V3(0, 0, 1) : V3(0, 1, 0)); m.setPosition(A.add(B).multiplyScalar(.5)); return mergeGeometries(gs.map(g => flat(g).applyMatrix4(m)));
}
export class Kit {
  constructor() { this.b = new Map(); this.m4 = new THREE.Matrix4(); }
  at(p = [0, 0, 0], r = [0, 0, 0]) { this.m4 = new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(1, 1, 1)); return this; }
  add(mat, g, o) { g = flat(o ? T(g, o) : g).applyMatrix4(this.m4); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.morphAttributes = {}; if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(g); return this; }
  box(mat, w, h, d, p, r, c = .008) { return this.add(mat, cbox(w, h, d, Math.min(c, w * .3, h * .3, d * .3)), { p, r }); }
  build(parent, { nocast = false } = {}) { const out = []; for (const [m, gs] of this.b) { const x = new THREE.Mesh(mergeGeometries(gs), m); if (nocast) x.userData.nocast = 1; else x.layers.enable(1); parent.add(x); out.push(x); } return out; }
}
