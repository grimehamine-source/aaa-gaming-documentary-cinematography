import * as THREE from 'three';
import { Engine, U, V3, C, loadPacked, toon, cast } from './engine.js';
import { Character, REST, deep } from './character.js';
import { clothTex } from './tex.js';
try {
  const E = new Engine(document.getElementById('c')), s = E.scene, M = await loadPacked('assets/meshes'), Braw = await (await fetch('assets/body.json')).json(); const B = await loadPacked('assets/body'); B._rig = Braw._rig; const tex = await clothTex();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, vertexShader: 'out vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; in vec3 d; layout(location=0) out vec4 o; layout(location=1) out vec4 g; void main(){ float h=normalize(d).y; o=vec4(mix(vec3(.80,.91,.97),vec3(.22,.52,.86),smoothstep(-.05,.6,h)),1.); g=vec4(0.); }' })));
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), toon({ base: '#e6d6b0', shade: '#a294a6', noise: .16 })); s.add(gr);
  const PO = {
    rest: {}, stop: { hipR: [0, .1, 0], spine: [.06, .1, 0], chest: [.05, .15, 0], R: { p: [-.16, 1.36, .50], f: [0, 1, .05], n: [0, 0, 1], h: 'open', pole: [-.6, -1, -.2] }, L: { p: [.40, .98, .12], f: [.3, -.8, .5], n: [-1, 0, 0], h: 'fist' }, face: { open: 1.15, angry: 1, mo: 1, mw: 1.1, sm: -.3 }, fL: { p: [.16, 0, .22], r: [0, .1, 0] }, fR: { p: [-.17, 0, -.16], r: [0, -.5, 0] } },
    one: { chest: [0, -.1, 0], R: { p: [-.27, 1.40, .24], f: [.05, 1, .1], n: [0, 0, 1], h: 'point', pole: [-.6, -1, -.1] }, L: { p: [.19, 1.04, .22], f: [-1, .2, .2], n: [0, -1, 0], h: 'relax', pole: [1, -.3, -.6] }, face: { open: 1.05, mo: .5, sm: .6 }, head: [0, .12, .04] },
    explain: { chest: [0, .12, 0], R: { p: [-.27, 1.13, .34], f: [-.25, .35, 1], n: [.25, 1, 0], h: 'open', pole: [-.8, -1, -.3] }, L: { p: [.29, 1.10, .32], f: [.3, .3, 1], n: [-.2, 1, 0], h: 'open', pole: [.8, -1, -.3] }, face: { mo: .6, sm: .4 }, head: [.02, -.15, 0] },
    thumb: { chest: [0, .15, 0], R: { p: [-.15, 1.22, .40], f: [1, .08, .1], n: [0, .0, -1], h: 'thumb', pole: [-.7, -1, 0] }, L: { p: [.24, .98, .10], f: [-.8, -.4, .2], n: [0, 0, -1], h: 'fist', pole: [1, 0, -.6] }, face: { sm: 1, open: .8, squint: .6 } },
    squat: { hips: [0, .60, -.06], hipR: [.35, 0, 0], spine: [.15, 0, 0], head: [-.35, 0, 0], R: { p: [-.18, .72, .50], f: [.1, .2, 1], n: [.6, .3, 0], h: 'grip', pole: [-1, -.4, -.3] }, L: { p: [.20, .62, .30], f: [0, -.3, 1], n: [-.3, -1, 0], h: 'relax', pole: [1, 0, -.4] }, fL: { p: [.17, 0, .20], r: [0, .3, 0] }, fR: { p: [-.16, 0, -.10], r: [0, -.3, 0] } },
    run: { hips: [0, .88, 0], hipR: [.25, .15, 0], spine: [.1, -.1, 0], chest: [.05, -.35, 0], head: [-.3, .3, 0], R: { p: [-.24, 1.14, .30], f: [.3, .8, .5], n: [1, 0, 0], h: 'fist', pole: [-.3, -1, -.6] }, L: { p: [.34, 1.0, -.30], f: [.1, -.5, -1], n: [-1, 0, 0], h: 'fist', pole: [.5, .4, -1] }, fL: { p: [.09, .02, .38], r: [-.4, 0, 0] }, fR: { p: [-.10, .26, -.42], r: [1.1, 0, 0] }, face: { open: 1.2, mo: .9, angry: .6, sm: -.2 } },
  };
  const ch = new Character(M, B, tex); s.add(ch.root);
  const cams = { full: [[1.0, 1.35, 3.6], [0, .92, 0], 32], back: [[-1.4, 1.5, -3.2], [0, .95, 0], 32], bust: [[.45, 1.5, 1.55], [0, 1.36, 0], 30], left: [[-1.2, 1.3, 3.2], [0, .95, 0], 32] };
  window.renderAt = async k => { const [p, c] = k.split('-'), [e, t, f] = cams[c ?? 'full']; const t0 = performance.now(); ch.set(deep(REST, PO[p])); const t1 = performance.now(); E.cam.position.set(...e); E.cam.fov = f; E.cam.updateProjectionMatrix(); E.cam.lookAt(...t); E.focus.set(...t); E.radius = 1.6; E.render(); const g = E.r.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); console.log(k, 'pose', Math.round(t1 - t0), 'gl', Math.round(performance.now() - t1)); };
  window.grab = () => document.getElementById('c').toDataURL('image/jpeg', .94); window.ready = true;
} catch (e) { console.log(e.stack); window.failed = e.message; }
