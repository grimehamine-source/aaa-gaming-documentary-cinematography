import * as THREE from 'three';
import { Engine, U, V3, C, loadPacked, toon, cast } from './engine.js';
import { Character, REST, deep } from './character.js';
import { clothTex, loadImg } from './tex.js';
import { makeSigns } from './signs.js';
import { PlantSet } from './set.js';
try {
  const E = new Engine(document.getElementById('c')), s = E.scene, T0 = performance.now(), [M, B, Braw, tex, sg] = await Promise.all([loadPacked('assets/meshes'), loadPacked('assets/body'), (await fetch('assets/body.json')).json(), clothTex(), makeSigns()]); B._rig = Braw._rig;
  const st = async u => { const t = new THREE.Texture(await loadImg(u)); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  const P = new PlantSet(sg, { day: await st('assets/sky_day.jpg'), gold: await st('assets/sky_gold.jpg') }); s.add(P.root); const ch = new Character(M, B, tex); s.add(ch.root); console.log('built', Math.round(performance.now() - T0));
  const V = { wide: [[.2, 2.3, 9.6], [-.1, 1.45, 0], 34, 9], hero: [[-1.2, 1.35, 5.4], [.1, 1.3, 0], 30, 5], drive: [[3.9, 1.7, 4.2], [2.3, .9, .7], 34, 3], cab: [[4.1, 1.5, 3.3], [4.65, 1.25, 1], 30, 2.5], iso: [[4.35, 1.35, 1.95], [4.6, 1.26, 1.2], 24, .8], valve: [[-2.2, 1.45, 2.9], [-2.4, 1.2, 1.6], 26, 1.2], board: [[-4.4, 1.5, 4.0], [-5.3, 1.35, 1.4], 30, 2.4], btn: [[.8, 1.4, 2.5], [.98, 1.25, 1.5], 24, .8], aerial: [[-13, 7, 15], [6, 7, -22], 42, 14], left: [[3.4, 1.7, 6.5], [-3.5, 1.7, -1], 38, 9] };
  window.renderAt = async v => { const [p, t, f, r] = V[v]; ch.root.visible = v !== 'iso' && v !== 'btn'; ch.set(deep(REST, { R: { p: [-.27, 1.13, .34], f: [-.25, .35, 1], n: [.25, 1, 0], h: 'open', pole: [-.8, -1, -.3] } })); ch.root.position.set(.1, .08, 1.7); P.update({ travel: .3, time: 1 }); E.cam.position.set(...p); E.cam.fov = f; E.cam.updateProjectionMatrix(); E.cam.lookAt(...t); E.focus.set(...t); E.focus.y = Math.min(E.focus.y, 1.4); E.radius = r; const t0 = performance.now(); E.render(); const g = E.r.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); console.log(v, 'gl', Math.round(performance.now() - t0), 'calls', E.r.info.render.calls); };
  window.grab = () => document.getElementById('c').toDataURL('image/jpeg', .94); window.ready = true;
} catch (e) { console.log(e.stack); window.failed = e.message; }
