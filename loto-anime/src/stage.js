// Stage: loads everything once and gives the shots simple tools (place, reach, hold, look, mood, camera).
import * as THREE from 'three';
import { Engine, U, V3, C, loadPacked, toon, clamp, lerp, ss } from './engine.js';
import { Character, REST, deep, mix } from './character.js';
import { clothTex, loadImg } from './tex.js';
import { makeSigns } from './signs.js';
import { PlantSet, mulberry } from './set.js';
import * as PP from './props.js';
import { Kit, cbox, cyl } from './geo.js';
import { inked } from './head.js';
import { Spirit, Sparks, Puffs, Arcs, Backdrop, glow } from './fx.js';
import { initUI, ez } from './ui.js';

const Q = () => new THREE.Quaternion();
export const h1 = x => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const n1 = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h1(i + s * 57), h1(i + 1 + s * 57), u) * 2 - 1; };   // smooth noise -1..1
export const LOOKS = {
  A: { hi: '#e9f03a', hiS: '#8ea436', cloth: '#35539c', clothS: '#1d2b63', pants: '#2f4687', pantsS: '#182456', cuff: '#d9e02c', cuffS: '#7f9a34', glasses: false, beardK: 0, skin: '#d79c74', skinS: '#9c5c50', iris: ['#1a0f0c', '#4b2a1a', '#93613a'], hair: ['#2a2228', '#171320'] },
  B: { hi: '#ff8a2a', hiS: '#b0443a', cloth: '#33518f', clothS: '#1c2a5e', pants: '#2f4687', pantsS: '#182456', cuff: '#ff8a2a', cuffS: '#b0443a', helmet: '#ffd23c', helmetS: '#b9763a', glasses: false, skin: '#c98a62', skinS: '#8d4f48', beard: ['#3d2c34', '#221a28'] },
  D: { hi: '#e9f03a', hiS: '#8ea436', cloth: '#35539c', clothS: '#1d2b63', pants: '#2f4687', pantsS: '#182456', glasses: false, beardK: 0, fem: 1, skin: '#eab892', skinS: '#b07465', iris: ['#1d120c', '#5a3a20', '#a87c45'], slim: .93, headS: 1.04 },
};
// where things touch the glove, in centimetres of the hand mesh (fingers +y, palm +z, thumb +x)
export const CT = { pinch: [2.3, 8.9, 7.5], grip: [0, 8.0, 3.4], point: [3.0, 16.2, .5], fist: [0, 7.2, 2.2], relax: [2.2, 11.5, 5.4], open: [1.1, 9, 2], thumb: [11.6, 4.7, -.2] };
const MOODS = {
  day: { L: [.5, .72, .48], key: '#fff6e6', sky: '#c3cff2', bounce: '#d9c3b0', rimD: [-.6, .5, -.6], rimC: '#dff0ff', fogC: '#a9d3f3', fogG: '#e4e0cf', flare: '#ffe2a8', sun: [.86, 1.08, 1.9, .34], gain: [1, 1, 1], lift: [0, 0, 0], gold: 0 },
  gold: { L: [-.62, .46, .64], key: '#ffdcaa', sky: '#b9a6de', bounce: '#e2a58c', rimD: [.7, .35, -.6], rimC: '#ffd99a', fogC: '#f6bd90', fogG: '#f2c79c', flare: '#ffc070', sun: [.16, .95, 1.3, .46], gain: [1.02, 1, .97], lift: [.012, .004, .02], gold: 1 },
};
export async function stage(canvas) {
  const E = new Engine(canvas), s = E.scene, [M, B, Braw, tex, sg, ui] = await Promise.all([loadPacked('assets/meshes'), loadPacked('assets/body'), (await fetch('assets/body.json')).json(), clothTex(), makeSigns(), initUI()]); B._rig = Braw._rig; await PP.initProps(sg);
  const st = async u => { const t = new THREE.Texture(await loadImg(u)); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  const P = new PlantSet(sg, { day: await st('assets/sky_day.jpg'), gold: await st('assets/sky_gold.jpg') }); s.add(P.root);
  // lockout tab that slides out of the isolator once it is OFF, and stands that block the counterweight
  const red = toon({ base: '#ea3428', shade: '#96193c', spec: .4, edge: 0 }), steel = toon({ base: '#dfe8f3', shade: '#7484ad', spec: .6, gloss: 50, edge: 0 }), yel = P.P.yellow; const tab = new THREE.Group(); { const g = new THREE.TorusGeometry(.0125, .0042, 10, 26).rotateY(Math.PI / 2); inked(g, steel, tab, { px: 1.4, max: .0014 }); inked(cbox(.010, .020, .012, .002).translate(0, .016, -.004), steel, tab, { px: 1.4, max: .0014 }); } P.iso.add(tab);
  const blocks = new THREE.Group(); { const k = new Kit(); for (const x of [-.36, .36]) { k.box(yel, .15, 1.66, .15, [x, .83, 0], null, .01); k.box(P.P.dark, .30, .05, .34, [x, 1.68, 0], null, .008); k.box(P.P.dark, .36, .05, .36, [x, .03, 0], null, .008); } k.box(yel, .62, .08, .08, [0, .55, 0], null, .008); k.box(yel, .62, .08, .08, [0, 1.25, 0], null, .008); k.build(blocks); } blocks.position.set(-3.9, .06, -1.55); blocks.traverse(o => { if (o.isMesh) o.layers.enable(1); }); P.near.add(blocks);
  const hero = new Character(M, B, tex), A = new Character(M, B, tex, LOOKS.A), O = new Character(M, B, tex, LOOKS.B), D = new Character(M, B, tex, LOOKS.D), cast4 = [hero, A, O, D]; for (const c of cast4) s.add(c.root);
  const pr = { red: PP.padlock(), blue: PP.padlock('#2f86e0', '#1a3f8f'), yel: PP.padlock('#ffc422', '#b8662a'), key: PP.keyProp({ fob: true }), tag: PP.tagProp(), hasp: PP.hasp(), v1: PP.probe(true), v2: PP.probe(false), clip: PP.clipboard(), stone: PP.stone(.055), bag: PP.toolbag(), term: PP.terminalPanel(), red2: PP.padlock('#ea3428', '#96193c', { key: true }) }; for (const k in pr) s.add(pr[k]); const cable = new PP.Cable(s, .0038);
  const chips = Array.from({ length: 9 }, (_, i) => { const m = PP.stone(.018 + h1(i) * .022); s.add(m); return m; });
  const fx = { elec: new Spirit(s, 'elec', 1), air: new Spirit(s, 'air', 2), mech: new Spirit(s, 'mech', 3), grav: new Spirit(s, 'grav', 4), rage: new Spirit(s, 'rage', 9), sparks: new Sparks(s, 120), sparks2: new Sparks(s, 60, 11), dust: new Puffs(s, 56, { base: '#f7e6c4', shade: '#b89a9e', vapor: 1.55 }), steam: new Puffs(s, 96, { base: '#ffffff', shade: '#c4daf8', vapor: 1 }), streaks: new Sparks(s, 70, 19), arcs: new Arcs(s, { xray: true }), back: new Backdrop(s), glow: glow(s, [1, .2, .1], 1) };
  P.root.updateMatrixWorld(true);
  const S = { E, P, ui, U, hero, A, O, D, cast4, pr, cable, chips, fx, tab, blocks };

  // ---------------------------------------------------------------- tools
  const at = S.at = (G, p) => G ? G.localToWorld(V3(...p)) : V3(...p);
  S.place = (ch, x, z, ry = 0, y = .08) => { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); return ch; };
  S.front = (ch, G, lx, lz, turn = 0) => { const p = at(G, [lx, 0, lz]); return S.place(ch, p.x, p.z, G.rotation.y + Math.PI + turn); };           // stands in front of G and faces it
  // pose of one arm so that the contact point of the glove lands on p (G space); f fingers, n palm normal
  S.reach = (ch, sd, G, p, { h = 'pinch', f = [0, 0, -1], n = [0, -1, 0], c, pole } = {}) => {
    const wp = at(G, p), w0 = wp.toArray(), qi = ch.root.quaternion.clone().invert(), gq = G ? G.getWorldQuaternion(Q()) : null, loc = a => { const x = V3(...a); if (gq) x.applyQuaternion(gq); return x.applyQuaternion(qi); };
    const y = loc(f).normalize(), z = loc(n); z.addScaledVector(y, -z.dot(y)).normalize(); const x = y.clone().cross(z), k = (c ?? CT[h]).map(v => v * .0104), sgn = sd === 'L' ? -1 : 1, w = ch.root.worldToLocal(wp).addScaledVector(x, -k[0] * sgn).addScaledVector(y, -k[1]).addScaledVector(z, -k[2]);
    return { p: w.toArray(), f: y.toArray(), n: z.toArray(), h, ...(pole && { pole }), aim: [...w0, k[0] * sgn, k[1], k[2]] };
  };
  // puts a prop in a hand: c in glove centimetres, r euler in glove space
  S.held = (o, ch, sd, c, r = [0, 0, 0]) => { const w = ch.wrist[sd]; w.updateWorldMatrix(true, false); o.visible = true; o.position.copy(w.localToWorld(V3(c[0] * .0104 * (sd === 'L' ? -1 : 1), c[1] * .0104, c[2] * .0104))); o.quaternion.copy(w.getWorldQuaternion(Q())).multiply(Q().setFromEuler(new THREE.Euler(...r))); return o; };
  S.put = (o, G, p, r = [0, 0, 0]) => { o.visible = true; o.position.copy(at(G, p)); o.quaternion.setFromEuler(new THREE.Euler(...r)); if (G) o.quaternion.premultiply(G.getWorldQuaternion(Q())); return o; };
  S.lerpTo = (o, G, p, r, k) => { const a = o.position.clone(), q = o.quaternion.clone(); S.put(o, G, p, r); o.position.lerpVectors(a, o.position, k); o.quaternion.slerpQuaternions(q, o.quaternion.clone(), k); return o; };
  // blinks, breathing, small sway, head turn towards a point, speech
  const blink = (t, sd) => { const p = 2.7, u = t / p + sd * .37, k = Math.floor(u), o = .15 + h1(k * 7.1 + sd) * .6, d = (u - k - o) * p; return d > 0 && d < .17 ? Math.abs(d / .085 - 1) : 1; };
  S.act = (ch, pose, t, { sd = 1, talk = null, look = null, eyes = 1, sway = 1, raw = false } = {}) => {
    const p = deep(REST, pose), b = Math.sin(t * 1.9 + sd * 2), w = sway; p.face = { ...p.face }; for (const k of ['head', 'chest', 'hips']) p[k] = [...p[k]]; p.breath = b; if (!raw) { p.hips = [p.hips[0] + Math.sin(t * .83 + sd) * .005 * w, p.hips[1] + b * .0016 * w, p.hips[2]]; p.chest = [p.chest[0] + b * .008 * w, p.chest[1] + Math.sin(t * .61 + sd * 3) * .018 * w, p.chest[2] + Math.sin(t * .83 + sd) * .008 * w]; p.head = [p.head[0] + Math.sin(t * 1.13 + sd) * .012 * w, p.head[1] + Math.sin(t * .71 + sd * 5) * .022 * w, p.head[2] + Math.sin(t * .53 + sd) * .012 * w]; }
    const f = p.face; if (look) { const q = ch.root.worldToLocal(V3(...look)).sub(V3(p.hips[0], 1.58, p.hips[2] + .05)), yw = clamp(Math.atan2(q.x, q.z), -1.35, 1.35), pt = clamp(-Math.atan2(q.y, Math.hypot(q.x, q.z)), -.7, .8), cy = p.chest[1] + p.spine[1] + p.hipR[1], cx = p.chest[0] + p.spine[0] + p.hipR[0]; p.head = [p.head[0] + (pt - cx) * .78, p.head[1] + (yw - cy) * .74, p.head[2]]; f.lx = clamp((yw - cy) * .42, -.8, .8); f.ly = clamp(-(pt - cx) * .5, -.6, .6); }
    if (talk) { f.mo = Math.max(talk.mo, f.mo * .0); f.mw = talk.mw; f.teeth = 0; p.head[0] += talk.e * .035 - .01; p.head[2] += Math.sin(t * 3.1 + sd) * .014 * talk.e; p.chest[0] += talk.e * .008; f.brow = (f.brow ?? 0) + talk.e * .25; }
    if (eyes) f.open *= blink(t, sd); ch.set(p); if (window.miss) for (const s of 'LR') if (p[s]?.aim) { ch.root.updateMatrixWorld(true); const c = p[s].aim; window.miss.push([s, +ch.wrist[s].localToWorld(V3(...c.slice(3))).distanceTo(V3(...c.slice(0, 3))).toFixed(3)]); } return p;
  };
  S.mood = (n = 'day', { dim = 1, alarm = 0, L } = {}) => { const m = MOODS[n], F = E.F; U.uL.value.set(...(L ?? m.L)).normalize(); U.uKey.value.set(m.key); U.uSky.value.set(m.sky); U.uBounce.value.set(m.bounce); U.uRimD.value.set(...m.rimD).normalize(); U.uRimC.value.set(m.rimC); U.uFogC.value.set(m.fogC); U.uFogG.value.set(m.fogG); U.uDim.value = dim; U.uAlarm.value = alarm; F.uFlare.value.set(m.flare); F.uSun.value.set(...m.sun); if (dim < 1) F.uSun.value.w *= dim * .3; F.uGain.value.set(...m.gain); F.uLift.value.set(...m.lift); S.gold = m.gold; };
  // camera: a and b are [position, target, fov]; hand-held drift and shake on top
  S.view = (k, a, b, { t = 0, hand = 1, shake = 0, roll = 0, sd = 0 } = {}) => { b = b ?? a; const c = E.cam, m = (x, y) => x.map((v, i) => lerp(v, y[i], k)), p = m(a[0], b[0]), g = m(a[1], b[1]), d = Math.hypot(p[0] - g[0], p[1] - g[1], p[2] - g[2]), hh = hand * .0022 * d, j = shake * .05 * d; c.fov = lerp(a[2], b[2], k); c.position.set(p[0] + n1(t * .7, sd) * hh, p[1] + n1(t * .6, sd + 1) * hh, p[2] + n1(t * .5, sd + 2) * hh); const tg = V3(g[0] + n1(t * .9, sd + 3) * hh + n1(t * 27, sd + 5) * j, g[1] + n1(t * .8, sd + 4) * hh + n1(t * 31, sd + 6) * j, g[2]); c.up.set(0, 1, 0); c.lookAt(tg); const r = roll + n1(t * 23, sd + 7) * shake * .02; if (r) c.rotateZ(r); c.updateProjectionMatrix(); c.updateMatrixWorld(); E.focus.copy(tg); S.dist = d; };
  S.shadow = (p, r) => { E.focus.set(...p); E.radius = r; };
  S.dof = (near, far, k = 1, px = 1.5) => { E.F.uDof.value.set(S.dist + near, S.dist + far, k); E.dofPx = px; };
  S.proj = p => { const v = V3(...p).project(E.cam); return [(v.x * .5 + .5) * 1920, (.5 - v.y * .5) * 1080]; };
  // neutral state before every frame
  S.reset = t => {
    const F = E.F; for (const c of cast4) { c.root.visible = false; c.h.group.visible = true; } for (const k in pr) pr[k].visible = false; cable.m.visible = false; for (const c of chips) c.visible = false; for (const k of ['elec', 'air', 'mech', 'grav', 'rage']) fx[k].set(E.cam, { p: [0, -50, 0], show: 0 }); fx.sparks.set(-1); fx.sparks2.set(-1); fx.streaks.set(-1); fx.dust.off(); fx.steam.off(); fx.arcs.off(); fx.back.set(t, false); fx.glow.set(0);
    P.root.visible = true; P.barrier.visible = true; P.btnG.visible = true; P.valveLock.visible = false; P.weight.position.y = 2.15; tab.visible = false; blocks.visible = false; for (const k of ['red', 'blue', 'yel', 'red2']) { pr[k].userData.open(0); pr[k].scale.setScalar(1); } pr.tag.scale.setScalar(1); pr.hasp.scale.setScalar(1);
    F.uFlash.value = F.uFade.value = F.uSpeed.value = F.uAb.value = 0; F.uFlashC.value.set(1, 1, 1); F.uFadeC.value.set(0, 0, 0); F.uVig.value = .16; F.uDof.value.set(1e3, 2e3, 0); F.uSeed.value = Math.floor(t * 24) % 97 / 97; F.uBloom.value = .9; F.uSat.value = 1.2; S.mood('day'); E.radius = 5;
    S.plant = { travel: 0, press: 7, lever: 0, knob: 1, start: 0, stop: 0, live: 1, run: 1, fault: 0, load: 1, gold: 0, time: t };
  };
  S.flush = () => { P.update({ ...S.plant, gold: S.gold }); tab.position.set(0, -.062 - .022 * ss(.5, 0, S.plant.knob), .026); tab.visible = S.plant.knob < .5; P.root.updateMatrixWorld(true); };
  return S;
}
export { deep, mix, ez };
// pose sequencing: [[time, pose, ease duration]...] ; holds a pose, then moves to the next one
export const seq = (t, list, base = {}) => { let p = deep(base, list[0][1]); for (let i = 1; i < list.length; i++) { const [a, q, d = .35, e = 'io'] = list[i]; if (t <= a) break; p = mix(deep(REST, p), deep(REST, deep(base, q)), ez[e]((t - a) / d)); } return p; };
