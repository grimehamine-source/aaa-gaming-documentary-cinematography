// "LOTO" - the film. Every shot is a pure function of time; the voice lengths (assets/vo.json) set the cuts.
import * as THREE from 'three';
import { V3, C, U, clamp, lerp, ss } from './engine.js';
import { stage, deep, mix, seq, ez, n1, h1 } from './stage.js';
import { jet, burst } from './fx.js';
import { uiIcon } from './ui.js';

const W = 1920, H = 1080, R3 = Math.PI / 2, cv = document.getElementById('out'), g2 = cv.getContext('2d', { alpha: false });
const VO = await (await fetch('assets/vo.json')).json(), S = await stage(document.getElementById('c')), { E, P, ui, hero, A, O, D, pr, cable, chips, fx, blocks } = S, { reach, place, front, held, put, act, view, dof, shadow, at, proj, mood } = S, F = E.F, G = P;
const { cabG: CAB, airG: AIR, btnG: BTN, boardG: BOARD } = P;
// ---------------------------------------------------------------- timeline
const BEAT = 60 / 112, SH = [], CUE = [], LINE = [], CARD = [], MARK = {}; let T = 0;
const len = id => VO[id].d, say = (id, a) => { VO[id].t = a; LINE.push({ id, a, b: a + len(id) }); return a; }, w = (id, f) => VO[id].t + len(id) * f;   // w: moment inside a spoken line
const cue = (n, t, g = 1, o = {}) => CUE.push({ n, t: +t.toFixed(3), g, ...o }), shot = (name, dur, fn) => { SH.push({ name, a: T, b: T + dur, fn }); T += dur; }, snap = (k = 1) => { const q = BEAT * k, r = Math.ceil(T / q - 1e-6) * q; SH[SH.length - 1].b = r; T = r; }, mark = n => { MARK[n] = T; };
const tk = (id, t) => { const v = VO[id], i = (t - v.t) * 60; if (i < 0 || i >= v.e.length) return null; const e = v.e[Math.floor(i)], m = v.w[Math.floor(i)] ?? 1; return { mo: Math.min(1, e * 1.25), mw: m, e }; };
const card = (n, fr, ar, a, b) => { CARD.push({ n, fr, ar, a, b }); cue('card', a, .8); };
const isoAt = (k, r = .05, z = .315) => { const a = (1 - k) * R3; return [-Math.sin(a) * r, 1.17 + .012 + Math.cos(a) * r, z]; };
const HASP = [0, 1.081, .2655], HOLES = pr.hasp.userData.holes, hole = i => [HASP[0] + HOLES[i][0], HASP[1] + HOLES[i][1], HASP[2]];

// ---------------------------------------------------------------- poses
const PZ = {
  stop: { hipR: [0, .1, 0], spine: [.06, .1, 0], chest: [.05, .15, 0], R: { p: [-.16, 1.40, .52], f: [0, 1, .02], n: [0, 0, 1], h: 'open', pole: [-.6, -1, -.2] }, L: { p: [.40, .98, .12], f: [.3, -.8, .5], n: [-1, 0, 0], h: 'fist' }, face: { open: 1.2, angry: 1, mo: 1, mw: 1.1, sm: -.3 }, fL: { p: [.16, 0, .22], r: [0, .1, 0] }, fR: { p: [-.17, 0, -.16], r: [0, -.5, 0] } },
  one: { chest: [0, -.1, 0], R: { p: [-.27, 1.40, .24], f: [.05, 1, .1], n: [0, 0, 1], h: 'point', pole: [-.6, -1, -.1] }, L: { p: [.19, 1.04, .22], f: [-1, .2, .2], n: [0, -1, 0], h: 'relax', pole: [1, -.3, -.6] }, face: { open: 1.05, sm: .2, angry: .25 }, head: [0, .12, .04] },
  explain: { chest: [0, .12, 0], R: { p: [-.27, 1.13, .34], f: [-.25, .35, 1], n: [.25, 1, 0], h: 'open', pole: [-.8, -1, -.3] }, L: { p: [.29, 1.10, .32], f: [.3, .3, 1], n: [-.2, 1, 0], h: 'open', pole: [.8, -1, -.3] }, face: { sm: .5 } },
  hip: { L: { p: [.24, .99, .10], f: [-.8, -.45, .2], n: [0, 0, -1], h: 'fist', pole: [1, 0, -.6] }, shL: [.03, 0] },
  hipR: { R: { p: [-.24, .99, .10], f: [.8, -.45, .2], n: [0, 0, -1], h: 'fist', pole: [-1, 0, -.6] }, shR: [.03, 0] },
  thumb: { chest: [0, .15, 0], R: { p: [-.16, 1.24, .40], f: [1, .08, .1], n: [0, 0, -1], h: 'thumb', pole: [-.7, -1, 0] }, face: { sm: 1, open: .85, squint: .5 } },
  wave: { chest: [0, -.05, .02], R: { p: [-.36, 1.50, .24], f: [-.1, 1, .1], n: [0, 0, 1], h: 'open', pole: [-.9, -1, -.2] }, face: { sm: .9, open: 1 } },
  lean: { hips: [0, .89, .08], hipR: [.36, 0, 0], spine: [.17, -.04, 0], chest: [.10, -.05, 0], fL: { p: [.13, 0, .06], r: [0, .2, 0] }, fR: { p: [-.13, 0, -.16], r: [0, -.25, 0] } },
  jump: { hips: [0, .97, -.10], hipR: [-.20, .1, 0], spine: [-.12, .05, 0], chest: [-.05, .1, 0], head: [.10, -.2, 0], L: { p: [.32, 1.46, .30], f: [.25, 1, .15], n: [0, 0, 1], h: 'open', pole: [1, -.6, -.2] }, R: { p: [-.34, 1.40, .28], f: [-.3, 1, .1], n: [0, 0, 1], h: 'open', pole: [-1, -.6, -.2] }, fL: { p: [.12, .16, .24], r: [-.5, .1, 0] }, fR: { p: [-.14, .05, -.10], r: [.3, -.2, 0] }, face: { open: 1.45, sad: .7, mo: .95, mw: .9, sm: -.4, brow: 1 } },
  heart: { R: { p: [.045, 1.245, .165], f: [.86, .36, .02], n: [0, 0, -1], h: 'open', pole: [-1, -.7, .1] }, head: [.10, 0, .03], face: { sm: 1, open: .9, squint: .35 } },
  work: { hips: [0, .915, 0], spine: [.03, 0, 0], face: { sm: .25 } },
  low: { hips: [0, .83, .02], hipR: [.30, 0, 0], spine: [.14, 0, 0], chest: [.04, 0, 0], fL: { p: [.14, 0, .14], r: [0, .15, 0] }, fR: { p: [-.14, 0, -.16], r: [0, -.25, 0] }, face: { sm: .25 } },
};
const face = f => ({ face: f });

// ================================================================ 1. HOOK
mark('hook'); const ST = [1.90, 1.235, -.40], SK = 1.65; pr.stone.scale.setScalar(SK);
const camA = [[-.75, 1.93, 1.30], [1.62, 1.16, -.52], 36], camB = [[-.35, 1.80, .95], [1.66, 1.17, -.50], 32];
const leanA = (k, o = {}) => { place(A, 1.34, -1.30, .10); return deep(deep(PZ.lean, { L: reach(A, 'L', null, [lerp(ST[0] - .26, ST[0] - .06, k), lerp(ST[1] + .20, ST[1] + .07, k), lerp(ST[2] - .20, ST[2] - .07, k)], { h: 'relax', f: [.45, -.42, .8], n: [-.1, -1, -.2], pole: [1, -.2, -.6] }), R: reach(A, 'R', null, [.98, 1.17, -.70], { h: 'relax', f: [0, -.25, 1], n: [0, -1, -.25], c: [0, 9, 2], pole: [-1, -.1, -.4] }) }), o); };
say('h1', T + .45);
shot('hookA', len('h1') + .70, (t, D0, k, q) => {
  mood('day'); S.plant.run = 0; P.barrier.visible = false; put(pr.stone, null, ST, [.4, .3, .2]); view(ez.io(k), camA, camB, { t }); shadow([1.4, 1, -.4], 2.6);
  const p = leanA(ss(.15, 1, k) * .55); act(A, deep(p, face({ sm: .55, open: .95, brow: .2 })), q, { sd: 2, talk: tk('h1', q), look: k < .55 ? ST : [lerp(ST[0], -.2, ss(.55, .75, k)), 1.55, .9] });
  fx.mech.set(E.cam, { p: [2.27, 1.34 + Math.sin(q * 2) * .012, -.04], s: .20, t: q * .7, open: 0, glow: .35, push: .5 }); S.nobug = 1; S.z = () => ui.zzz(g2, q, ...proj([2.36, 1.60, -.02]), .8, ss(.4, .9, t));
});
cue('hum_low', 0, .8); cue('whoosh', T - .05, .6);
shot('hookB', 1.30, (t, D0, k, q) => {
  S.plant.run = 0; P.barrier.visible = false; put(pr.stone, null, ST, [.4, .3, .2]); S.nobug = 1; view(ss(0, 1, k), [[.98, 1.66, .78], [1.92, 1.32, -.42], 33], [[1.10, 1.60, .62], [1.98, 1.33, -.40], 30], { t, shake: t > .72 ? .16 : 0 }); shadow([1.8, 1.1, -.3], 1.5);
  act(A, deep(leanA(.55 + .45 * ss(0, .6, k)), face({ sm: .3 })), q, { sd: 2, look: ST }); const o = ss(.62, .78, t); fx.mech.set(E.cam, { push: .22, p: [2.27, 1.36 + o * .05, -.10], s: .17 + o * .07, t: q * (1 + o), open: t > .60 ? .2 + .95 * o : 0, angry: o, mouth: o * .5, look: [-.8, -.2], glow: .4 + o * .9, rage: o * .8 }); U.uDim.value = lerp(1, .62, o); U.uAlarm.value = o * .16;
});
cue('heart', T - 1.25, .9); cue('eyes', T - .68, 1); MARK.scream = T; say('h2', T + .07);
shot('hookC', len('h2') + .22, (t, D0, k, q) => {
  S.nobug = 1; P.root.visible = false; place(hero, .1, 1.7, 0); const p = seq(t, [[0, { chest: [0, -.2, 0], R: { p: [-.34, 1.30, .16], f: [0, 1, .1], n: [0, 0, 1], h: 'open', pole: [-.8, -1, -.4] }, face: { open: 1.1, angry: 1, sm: -.3, mo: .4 } }], [.02, PZ.stop, .16, 'back']]); act(hero, deep(p, { head: [-.04, -.12, 0] }), q, { sd: 1, talk: null, eyes: 0, look: null }); const tt = tk('h2', q); p.face = { ...p.face, mo: Math.max(.25, (tt?.mo ?? 0) * 1.15) }; hero.h.face.paint({ ...hero.pose.face, mo: clamp(.30 + (tt?.mo ?? 0) * 1.2), angry: 1, brow: .75, open: 1.2, squint: 0, sm: -.3, shout: 1, teeth: .7 });
  view(ez.expo(t / .5), [[.26, 1.18, 3.55], [.10, 1.44, 1.7], 54], [[.20, 1.22, 2.98], [.09, 1.45, 1.7], 50], { t, shake: .45 * Math.exp(-t * 5) + .05 }); shadow([.1, 1.2, 1.7], 1.4); fx.back.set(q, true, null, null, t); F.uFlash.value = ss(.09, 0, t) * .9; F.uAb.value = .012 * Math.exp(-t * 6);
});
cue('impact', MARK.scream, 1); MARK.crash = T;
shot('hookD', 2.25, (t, D0, k, q) => {
  S.nobug = 1; P.barrier.visible = false; const v = t < .12 ? 0 : 1, tr = 1.9 * Math.max(0, t - .12) + .3 * Math.max(0, t - .12) ** 2, hit = .34, th = t - hit; S.plant.travel = tr; S.plant.run = 1; S.plant.start = 0; const sx = ST[0] + tr * .9; if (sx < 2.30) put(pr.stone, null, [sx, ST[1] + .02 * Math.sin(t * 40), ST[2]], [.4 + t * 9, .3, .2 - t * 14]);
  view(ez.io(k), [[-.75, 1.93, 1.30], [1.72, 1.24, -.62], 38], [[-1.0, 1.76, 1.60], [1.70, 1.62, -.75], 42], { t, shake: th > 0 ? .55 * Math.exp(-th * 4.2) + .03 : .05 }); shadow([1.5, 1, -.7], 3);
  const j = ez.out((t - .20) / .42), z = lerp(-1.30, -2.02, j), pj = mix(deep(leanA(1), face({ open: 1.4, sad: .5, mo: .7, sm: -.3 })), deep(PZ.jump, t > .62 ? { hips: [0, .90, -.06], fL: { p: [.15, 0, .20], r: [0, .1, 0] }, fR: { p: [-.15, 0, -.18], r: [0, -.4, 0] } } : {}), ss(.14, .34, t)); place(A, 1.28 - .10 * j, z, .12, .08 + Math.sin(clamp((t - .2) / .42) * Math.PI) * .10); act(A, mix(leanA.p ?? pj, pj, 1), q, { sd: 2, look: [2.2, 1.7, -.1], eyes: 0 }); A.root.position.set(1.28 - .10 * j, .08 + Math.sin(clamp((t - .2) / .42) * Math.PI) * .10, z);
  fx.sparks.set(th, { p: [2.18, 1.24, -.30], dir: [-.75, .75, .25], v: 6.2, life: 1.1, emit: .55, spread: .8, w: .007 }); fx.sparks2.set(th > .5 ? th - .5 : -1, { p: [2.25, 1.35, .15], dir: [-.4, .9, .6], v: 5, life: .9, emit: .3, spread: .9 }); fx.dust.set(burst(th, { p: [2.15, 1.18, -.25], n: 40, v: 2.3, life: 1.35, s0: .051, s1: .289, up: .5, flat: 1.2 }));
  chips.forEach((c, i) => { if (th <= 0) return; const a = h1(i * 3) * 6.28, vx = -1.2 - h1(i + 9) * 2.4, vy = 2.2 + h1(i + 4) * 2, vz = (h1(i + 7) - .5) * 3, y = 1.25 + vy * th - 4.9 * th * th; if (y < .1) return; put(c, null, [2.15 + vx * th, y, -.3 + vz * th], [a + th * 9, th * 7, a]); });
  const r = ez.out((th - .10) / .7); fx.rage.set(E.cam, { p: [lerp(2.36, 2.30, r), lerp(1.25, 2.28, r), -.10], push: .6, s: lerp(.12, .64, r), t: q * 1.3, open: 1.1, angry: 1, mouth: .55 + .45 * Math.abs(Math.sin(t * 7)), look: [-.7, -.3], glow: 1, show: th > .08 ? 1 : 0 }); const al = th > 0 ? .20 + .20 * (.5 + .5 * Math.sin(t * 13)) : 0; U.uAlarm.value = al; F.uFlash.value = th > 0 ? .75 * Math.exp(-th * 14) : 0; F.uAb.value = th > 0 ? .010 * Math.exp(-th * 3) : 0;
  S.z = () => { ui.ring(g2, t, { a: hit, x: proj([2.18, 1.24, -.3])[0], y: proj([2.18, 1.24, -.3])[1], r: 420 }); ui.sfx(g2, t, { a: hit + .02, b: hit + 1.05, text: 'طرااااخ!', x: 660, y: 205, size: 150, ar: true, rot: -.08, col: '#ffcf2e' }); };
});
cue('belt_start', MARK.crash + .10, 1); cue('crash', MARK.crash + .34, 1.1); cue('alarm', MARK.crash + .55, .7, { d: 1.7 }); cue('roar', MARK.crash + .50, .9);
say('h3', T + .22);
shot('hookE', len('h3') + .62, (t, D0, k, q) => {
  S.nobug = 1; P.barrier.visible = false; S.plant.travel = q * 2.0; const u = q - VO.h3.t, m = ss(.44, .52, u / len('h3')); place(hero, -.62, 2.05, .22); view(ez.io(k), [[.30, 1.50, 4.62], [-.02, 1.50, 2.05], 31], [[.20, 1.50, 4.05], [-.10, 1.50, 2.05], 30], { t }); shadow([-.5, 1, 1.9], 2);
  act(hero, seq(t, [[0, deep(PZ.explain, { R: { p: [-.27, 1.02, .28] }, L: { p: [.29, 1.0, .26] } })], [.05, { ...PZ.explain, face: { angry: .3, sm: .1 } }, .4], [len('h3') * .42 + .15, PZ.one, .30, 'back']]), q, { sd: 1, talk: tk('h3', q), look: [.25, 1.5, 4.3] });
  fx.rage.set(E.cam, { p: [2.30, 2.25 + Math.sin(q * 3) * .04, -.2], s: .72, t: q * 1.2, open: 1, angry: 1, mouth: .25 + .2 * Math.sin(q * 5), look: [-.5, -.2], glow: .9 }); fx.sparks.set(q, { p: [2.18, 1.24, -.30], dir: [-.75, .75, .25], v: 4.5, life: .8, emit: 99, spread: .8, w: .005 }); dof(.9, 5, .8); U.uAlarm.value = .07 + .05 * Math.sin(q * 9);
  S.z = () => { const a = VO.h3.t, b = a + len('h3') + .3; key(q, w('h3', .06), w('h3', .46), b); };
});
const key = (q, a, c, b) => { // STOPPED is not SAFE
  if (q < a || q > b) return; const g = g2, k = Math.min(1, (b - q) / .15), x = 1395, F2 = (s, wt = 900) => { g.font = `${wt} ${s}px "Barlow Condensed"`; }, line = (t0, txt, y, s, col, ox = 0) => { const p = ez.back((q - t0) / .26, 2.2); if (q < t0) return; g.save(); g.globalAlpha = k * Math.min(1, (q - t0) / .08); g.translate(x + ox, y); g.scale(p, p); F2(s); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = s * .17; g.strokeStyle = '#10183a'; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); };
  line(a, 'MACHINE', 226, 124, '#ffffff'); line(a + .10, 'ARRÊTÉE', 436, 206, '#ffffff'); line(c, '≠', 706, 244, '#ff4a35', -210); line(c + .16, 'SÛRE', 706, 244, '#ffcf2e', 90);
};
cue('stamp', w('h3', .46), .8); cue('stamp', w('h3', .46) + .16, 1);

// ================================================================ 2. TITLE
snap(1); mark('title0'); say('t1', T + .12); const lotoW = .90;
shot('hello', len('t1') * lotoW + .12, (t, D0, k, q) => {
  P.barrier.visible = false; S.plant.travel = q * 1.2; place(hero, -.15, 2.1, .10); view(k, [[.35, 1.46, 4.55], [.08, 1.42, 2.1], 31], [[.25, 1.46, 4.20], [.05, 1.43, 2.1], 30], { t }); shadow([-.1, 1, 2], 2); dof(1.2, 6, .7);
  act(hero, seq(t, [[0, deep(PZ.wave, PZ.hip)], [len('t1') * .40, deep(PZ.explain, { R: { p: [-.27, 1.17, .34] } }), .4]]), q, { sd: 1, talk: tk('t1', q), look: [.3, 1.5, 4.4] }); if (t < len('t1') * .4) { const s = Math.sin(t * 13) * .22; hero.wrist.R.rotateZ(s); }
  F.uFlash.value = ss(.12, 0, t) * .8;
});
mark('title');
shot('title', 2.62, (t, D0, k, q) => {
  hero.root.visible = false; S.plant.travel = q * 1.2; view(ez.out(k), [[-13.5, 9.6, 17], [2.2, 8.6, -22], 45], [[-12, 6.2, 14.2], [2.2, 8.2, -22], 42], { t, hand: .1 }); shadow([-6, 0, 3], 18); F.uFlash.value = ss(.16, 0, t); S.z = () => { ui.title(g2, q, { a: MARK.title + .02, b: T0.title }); }; S.nobug = 1;
});
const T0 = { title: T }; cue('title_hit', MARK.title, 1.2); for (let i = 0; i < 4; i++) cue('stamp', MARK.title + .02 + i * .11 + .12, .7 + i * .1);
say('t2', T + .15);
shot('gear', len('t2') + .45, (t, D0, k, q) => {
  P.barrier.visible = false; S.plant.travel = q * 1.2; place(hero, 0, 2.1, 0); view(ez.out(k), [[.06, 1.42, 3.80], [.02, 1.42, 2.1], 35], [[.03, 1.425, 3.62], [0, 1.425, 2.1], 35], { t }); shadow([0, 1.2, 2.2], 1.1); dof(.7, 4.5, .85);
  const a = w('t2', .05), b = w('t2', .30), kk = ez.back((q - a + .15) / .38, 1.6), kt = ez.back((q - b + .1) / .38, 1.6), rp = [lerp(-.30, -.215, kk), lerp(1.00, 1.425, kk) + Math.sin(q * 1.7) * .004, lerp(2.40, 2.60, kk)], lp = [lerp(.30, .215, kt), lerp(1.00, 1.470, kt) + Math.sin(q * 1.5 + 1) * .004, lerp(2.40, 2.60, kt)];
  act(hero, { R: reach(hero, 'R', null, rp, { h: 'pinch', f: [.42, .34, .8], n: [.75, -.55, 0], pole: [-.8, -1, -.2] }), L: reach(hero, 'L', null, lp, { h: 'pinch', f: [-.42, .34, .8], n: [-.75, -.55, 0], pole: [.8, -1, -.2] }), face: { sm: .7 }, head: [0, 0, 0] }, q, { sd: 1, talk: tk('t2', q), look: [.05, 1.42, 3.6] });
  put(pr.red, null, rp, [0, .10 + Math.sin(q * 1.9) * .10, Math.sin(q * 2.4) * .05]); pr.red.scale.setScalar(1.75); put(pr.tag, null, [lp[0], lp[1] - .01, lp[2]], [0, -.10 + Math.sin(q * 1.7 + 1) * .10, Math.sin(q * 2.1 + 2) * .05]); pr.tag.scale.setScalar(1.45);
  S.z = () => { ui.chip(g2, q, { a, b: 1e9, x: 420, y: 330, fr: 'CADENAS', ar: 'الكادنا', col: '#e5322a', size: .86 }); ui.chip(g2, q, { a: b, b: 1e9, x: 1475, y: 330, fr: 'ÉTIQUETTE', ar: 'التيكيت', col: '#13a538', size: .86 }); };
});
cue('pop', w('t2', .05), .8); cue('pop', w('t2', .30), .8);

// ================================================================ 3. SLEEPING ENERGIES
snap(1); mark('energy'); say('e1', T + .30); const SP = { elec: [4.55, 1.52, 1.62], air: [-2.05, 1.46, 1.95], mech: [2.02, 1.66, .35], grav: [-3.9, 2.72, -1.10] };
shot('sleep', len('e1') + .55, (t, D0, k, q) => {
  const d = lerp(1, .34, ss(0, .45, t)); mood('day', { dim: d }); S.plant.run = 0; S.plant.travel = 0; P.barrier.visible = false; view(k, [[.70, 2.45, 10.5], [.62, 1.66, 0], 37], [[.65, 2.30, 9.9], [.62, 1.68, 0], 36], { t }); shadow([0, 1, 0], 7);
  ['elec', 'air', 'mech', 'grav'].forEach((n, i) => { const a = ez.back((t - .35 - i * .16) / .4, 1.8); fx[n].set(E.cam, { p: [SP[n][0], SP[n][1] + Math.sin(q * 1.4 + i * 1.7) * .03, SP[n][2]], s: .62 * Math.max(0, a) + .001, t: q * .75 + i * 9, open: 0, glow: .75, show: a > 0 ? 1 : 0 }); }); S.z = () => { for (const [i, n] of ['elec', 'air', 'mech', 'grav'].entries()) ui.zzz(g2, q + i * .7, ...proj([SP[n][0] + .36, SP[n][1] + .55, SP[n][2]]), .8, ss(.7 + i * .16, 1.2 + i * .16, t)); };
});
cue('dark', MARK.energy, .9); for (let i = 0; i < 4; i++) cue('blip', MARK.energy + .38 + i * .16, .7, { k: i }); cue('snore', MARK.energy + .9, .5);
say('e2', T + .10); const e2w = VO.e2.ws ?? [.0, .21, .42, .62], e2c = e2w.map(f => VO.e2.t + f * len('e2') - .08), E2 = [
  ['elec', 'ÉLECTRIQUE', 'الضو', [[3.30, 1.62, 4.35], [4.18, 1.36, 1.1], 33], [4.62, 1.22, 1.72], .36, 1], ['air', 'PRESSION', 'الضغط', [[-1.75, 1.62, 3.95], [-2.28, 1.40, 1.65], 32], [-2.86, 1.46, 1.96], .33, 1], ['mech', 'MÉCANIQUE', 'الحركة', [[.75, 1.85, 3.0], [1.95, 1.22, .1], 33], [1.98, 1.52, .25], .42, 0], ['grav', 'GRAVITÉ', 'الثقل المعلق', [[-1.80, 1.85, 3.3], [-3.05, 2.14, -1.5], 38], [-3.90, 2.80, -1.1], .50, 1]];
E2.forEach(([n, fr, ar, c, p, s], i) => { const a = i ? T : T, end = i < 3 ? e2c[i + 1] : VO.e2.t + len('e2') + .25; shot('en_' + n, end - a, (t, D0, k, q) => {
  P.barrier.visible = false; mood('day', { dim: .62 }); S.plant.travel = n === 'mech' ? q * 2 : 0; S.plant.run = n === 'mech' ? 1 : 0; const z = ez.out(t / .35), ct = c[0].map((v, j) => lerp(v, c[1][j], .10 * z)); view(k, [ct, c[1], c[2]], [c[0].map((v, j) => lerp(v, c[1][j], .16)), c[1], c[2]], { t, shake: .25 * Math.exp(-t * 9) }); shadow(c[1], 2.4);
  if (n === 'grav') P.weight.position.y = 2.15 + Math.sin(q * 4) * .02; fx[n].set(E.cam, { p: [p[0], p[1] + Math.sin(q * 2.3) * .02, p[2]], s: s * lerp(.75, 1, ez.back(t / .3, 2)), t: q * 1.1, open: ss(.05, .22, t) * .62, angry: .15, look: [Math.sin(q * 1.3) * .5, 0], glow: 1 }); if (n === 'elec') fx.arcs.set(E.cam, q, [[[4.1, 1.75, 1.45], [4.9, 1.65, 1.35], .12, 2], [[4.2, 1.05, 1.5], [4.85, 1.15, 1.4], .10, 1]], { w: .007, c: [1.7, 1.3, .5] }); F.uFlash.value = ss(.10, 0, t) * .55;
  const o = { elec: [-660, -150], air: [690, -210], mech: [-430, -190], grav: [730, 40] }[n]; S.z = () => { const [x, y] = proj(p); ui.tag(g2, t, { a: .06, b: D0 + .1, x, y, dx: o[0], dy: o[1], kind: n, fr, ar, big: .92, r: { elec: 430, air: 290, mech: 330, grav: 178 }[n] }); };
}); cue('hit_' + n, a, .9); });
say('e3', T + .18); const wake = .19;
shot('wake', len('e3') + .75, (t, D0, k, q) => {
  P.barrier.visible = false; P.btnG.visible = false; const o = ss(0, .22, q - w('e3', wake)), r = ez.io((t - .0) / 1.0); mood('day', { dim: lerp(.40, .55, o), alarm: o * (.42 + .12 * Math.sin(q * 11)) }); S.plant.run = o > .5 ? 1 : 0; S.plant.travel = o > .5 ? (q - w('e3', wake)) * 2.4 : 0; place(hero, -.25, 2.45, Math.PI - .10); view(ez.io(k), [[.95, .82, 5.35], [.45, 1.80, 0], 42], [[.80, .70, 5.0], [.45, 2.12, 0], 45], { t, shake: o * (.10 + .55 * Math.exp(-Math.max(0, q - w('e3', wake)) * 2.6)) }); shadow([0, 1, 1.5], 4);
  act(hero, seq(q, [[0, { hipR: [0, 0, 0], head: [-.25, 0, 0] }], [w('e3', wake) + .1, { hips: [0, .88, .03], hipR: [-.10, 0, 0], head: [-.38, 0, 0], L: { p: [.42, 1.12, .20], f: [.4, .6, .5], n: [0, 0, 1], h: 'open', pole: [1, -.5, -.4] }, R: { p: [-.42, 1.05, .16], f: [-.4, .4, .6], n: [0, 0, 1], h: 'open', pole: [-1, -.5, -.4] }, fL: { p: [.16, 0, .16], r: [0, .3, 0] }, fR: { p: [-.18, 0, -.22], r: [0, -.5, 0] } }, .3, 'out']]), q, { sd: 1 });
  fx.rage.set(E.cam, { p: [.62, 2.45 + r * .30 + o * .22, -2.35], s: 1.55 + r * .12 + o * .28, t: q * (.8 + o * .5), open: o * 1.12, angry: o, mouth: o * (.62 + .38 * Math.abs(Math.sin(q * 5.5))), look: [-.3, -.75 * o], glow: .9 + o * .5, show: 1 }); F.uSpeed.value = o * .32; F.uFx.value.set(.52, .62); if (o < .05) S.z = () => ui.zzz(g2, q, ...proj([1.75, 3.35, -2.3]), 1.5, 1); else fx.dust.set(burst(q - w('e3', wake), { p: [.8, .1, -.9], n: 44, v: 3.2, life: 1.3, s0: .085, s1: .374, up: .5, flat: .9, box: .8 }));
});
cue('drone', T - len('e3') - .75, .8, { d: len('e3') + .75 }); cue('roar', w('e3', wake), 1.2); cue('impact', w('e3', wake), .9);

// ================================================================ 4. THE SIX STEPS
snap(1); mark('steps'); const wipeAt = []; const wipe = () => { wipeAt.push(T); cue('swish', T - .28, .9); };
wipe(); say('s1', T + .42); let c0 = T;
shot('prep', len('s1') + .85, (t, D0, k, q) => {
  P.barrier.visible = false; const n = w('s1', .75), p0 = at(BOARD, [-1.02, 0, .50]); place(hero, p0.x, p0.z, .34 + .62); const a0 = at(BOARD, [.98, 0, 1.20]), o0 = at(BOARD, [1.62, 0, .72]); place(A, a0.x, a0.z, .34 + Math.PI + .95); place(O, o0.x, o0.z, .34 + Math.PI + 1.25);
  const cp = l => at(BOARD, l).toArray(); view(ez.io(k), [cp([.02, 1.62, 4.05]), cp([.18, 1.36, 0]), 35], [cp([-.05, 1.58, 3.65]), cp([.15, 1.38, 0]), 34], { t }); shadow(cp([.2, 1, .8]), 2.4); S.plant.travel = q * 1.2; dof(1.6, 7, .55);
  const i4 = [0, 1, 2, 3].map(i => w('s1', .30) + i * .34), pt = [lerp(-.46, .36, clamp((q - i4[0] + .1) / 1.22)), 1.335, .10]; act(hero, seq(q, [[0, { R: { p: [-.15, 1.06, .33], f: [.55, .25, .8], n: [.2, .95, -.2], h: 'grip', pole: [-1, -.6, -.2] }, L: reach(hero, 'L', BOARD, pt, { h: 'point', f: [.80, .10, -.55], n: [0, -.3, -1], pole: [.6, -1, -.2] }), face: { sm: .5 } }], [n - .1, { L: { p: [.36, 1.22, .36], f: [.35, .5, .8], n: [0, .9, .2], h: 'open', pole: [.8, -1, -.3] }, face: { sm: .8 } }, .35]]), q, { sd: 1, talk: tk('s1', q), look: q > n ? cp([1.1, 1.5, 1.1]) : cp([.4, 1.5, .5]) });
  held(pr.clip, hero, 'R', [-3, 15, 6.5], [-.35, .05, 1.35]); const yes = ss(n, n + .3, q); act(A, { ...PZ.hip, head: [.10 * Math.sin(q * 9) * yes, 0, 0], face: { sm: .4 + .5 * yes } }, q, { sd: 4, look: cp([-.9, 1.55, .5]) }); act(O, seq(q, [[0, PZ.hipR], [n + .1, { L: { p: [.14, 1.18, .36], f: [-1, .05, .1], n: [0, 0, -1], h: 'thumb', pole: [.7, -1, 0] }, face: { sm: 1 } }, .3, 'back']]), q, { sd: 6, look: cp([-.9, 1.55, .5]) });
  S.z = () => { ['elec', 'air', 'mech', 'grav'].forEach((kd, i) => { const a = i4[i], [x, y] = proj(cp([-.275 + i * .275, 1.55, .03])); if (q > a) dot4(kd, x, y, .86 * ez.back((q - a) / .28, 2.4), q > a + .22 ? ez.back((q - a - .22) / .25, 2.6) : 0); }); ui.chip(g2, q, { a: n, b: 1e9, x: 1560, y: 800, fr: 'ÉQUIPE PRÉVENUE', ic: 'check', size: .80 }); };
});
let c1 = T; card(1, 'PRÉPARER', 'وجّد', c0 + .22, c1); for (let i = 0; i < 4; i++) cue('tick', w('s1', .30) + i * .34 + .2, .8, { k: i }); cue('pop', w('s1', .75), .9);
const dot4 = (kd, x, y, p, c) => { const g = g2, col = { elec: '#ffc21a', air: '#36b8ff', mech: '#ff6a2b', grav: '#a066ff' }[kd]; g.save(); g.translate(x, y); g.scale(p, p); g.shadowColor = 'rgba(8,14,40,.4)'; g.shadowBlur = 18; g.shadowOffsetY = 5; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = col; g.beginPath(); g.arc(0, 0, 48, 0, 7); g.fill(); uiIcon(g, kd, 0, 0, 27, '#fff'); if (c > 0) { g.fillStyle = '#13a538'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(-62, 24, 25 * c, 0, 7); g.fill(); g.stroke(); uiIcon(g, 'check', -62, 24, 13 * c, '#fff'); } g.restore(); };

// ---- 2 stop
say('s2', T + .32); c0 = T; const press2 = w('s2', .32);
shot('stopbtn', press2 - T + .42, (t, D0, k, q) => {
  const u = q - press2, gap = u < 0 ? lerp(.13, 0, ez.io((u + .34) / .34)) : lerp(0, .06, ss(.24, .42, u)), pr2 = ss(-.03, .03, u) * (1 - ss(.16, .26, u)); front(hero, BTN, .16, .61); const cp = l => at(BTN, l).toArray(); view(ez.out(k), [cp([-.50, 1.42, .78]), cp([.02, 1.20, .02]), 30], [cp([-.44, 1.38, .68]), cp([.01, 1.17, .02]), 28], { t, shake: u > 0 ? .3 * Math.exp(-u * 12) : 0 }); shadow(cp([0, 1.1, .2]), .9); dof(.35, 3, .9); S.plant.stop = pr2; S.plant.run = u > 0 ? 0 : 1; S.plant.travel = u < 0 ? q * 2 : press2 * 2 + 2 * u - .55 * u * u;
  act(hero, deep(PZ.work, { R: reach(hero, 'R', BTN, [0, 1.105, .083 + gap - pr2 * .009], { h: 'point', f: [-.12, -.10, -1], n: [-.25, -1, .1], pole: [-.8, -1, 0] }) }), q, { sd: 1, look: cp([0, 1.1, 0]), sway: .3 }); S.z = () => ui.ring(g2, q, { a: press2, x: proj(cp([0, 1.105, .09]))[0], y: proj(cp([0, 1.105, .09]))[1], r: 230, col: '#ffffff' });
});
const tr2 = u => press2 * 2 + (u < 1.82 ? 2 * u - .55 * u * u : 2 * 1.82 - .55 * 1.82 ** 2);
shot('slow', Math.max(1.35, VO.s2.t + len('s2') + .30 - T), (t, D0, k, q) => {
  const u = q - press2; S.plant.run = 0; S.plant.travel = tr2(u); front(hero, BTN, .16, .70, -.25); view(ez.out(k), [[-1.45, 1.85, 4.25], [1.15, 1.02, 0], 36], [[-1.15, 1.72, 3.95], [1.20, 1.02, 0], 35], { t }); shadow([1, 1, .5], 2.8); act(hero, deep(PZ.hip, { face: { sm: .5 }, L: REST_L }), q, { sd: 1, look: [2.0, 1.1, 0] }); fx.mech.set(E.cam, { p: [1.98, 1.50, .05], s: .36, t: q * .8, open: lerp(.6, 0, ss(.5, .9, t)), glow: .6 }); S.z = () => { if (t > .9) ui.zzz(g2, q, ...proj([2.2, 1.85, .05]), .7, ss(.9, 1.2, t)); };
});
const REST_L = { p: [.335, .845, .05], pole: [.35, 0, -1], f: [.12, -1, .12], n: [-1, -.05, -.25], h: 'relax' };
c1 = T; card(2, 'ARRÊTER', 'حبس', c0 + .05, c1); cue('swish', c0, .5); cue('button', press2, 1.1); cue('belt_stop', press2 + .05, 1);

// ---- 3 separate
wipe(); say('s3', T + .35); c0 = T; const turn = w('s3', .50), close3 = w('s3', .88);
shot('isolate', w('s3', .70) - T, (t, D0, k, q) => {
  const kn = 1 - ez.io((q - turn + .12) / .24); front(hero, CAB, .34, .62, .16); const cp = l => at(CAB, l).toArray(), u = q - turn; view(ez.out(k), [cp([-.66, 1.36, 1.02]), cp([-.10, 1.18, .24]), 31], [cp([-.58, 1.33, .90]), cp([-.09, 1.18, .24]), 29], { t, shake: u > 0 ? .4 * Math.exp(-u * 12) : 0 }); shadow(cp([0, 1.15, .3]), .9); dof(.4, 3, .85); S.plant.knob = kn; S.plant.run = 0; S.plant.travel = tr2(9); S.plant.live = kn > .3 ? 1 : 0;
  const an = (1 - kn) * R3, ap = ss(.0, .34, t), pt = isoAt(kn); act(hero, deep(PZ.work, { L: reach(hero, 'L', CAB, [pt[0] + (1 - ap) * .10, pt[1] - (1 - ap) * .12, pt[2] + (1 - ap) * .16], { h: 'pinch', f: [-.18, -.08, -1], n: [Math.cos(an), Math.sin(an), 0], pole: [.8, -1, 0] }) }), q, { sd: 1, look: cp([0, 1.2, .2]), sway: .3 });
  if (u > -.05 && u < .28) fx.arcs.set(E.cam, q, [[cp([-.10, 1.27, .30]), cp([.12, 1.10, .30]), .05, 2], [cp([-.12, 1.10, .30]), cp([.11, 1.28, .30]), .05, 1]], { w: .0035, c: [1.8, 1.5, .6] }); S.z = () => ui.ring(g2, q, { a: turn, x: proj(cp([0, 1.18, .3]))[0], y: proj(cp([0, 1.18, .3]))[1], r: 300, col: '#ffe08a' });
});
shot('valve', VO.s3.t + len('s3') + .72 - T, (t, D0, k, q) => {
  const l = ez.io((q - close3 + .22) / .42), r = .225, a = l * R3; front(hero, AIR, .50, .46, R3 - .30); const cp = p => at(AIR, p).toArray(); view(ez.out(k), [cp([-.98, 1.70, 1.12]), cp([.20, 1.31, .10]), 36], [cp([-.90, 1.66, 1.03]), cp([.20, 1.31, .10]), 34], { t, shake: q > close3 ? .3 * Math.exp(-(q - close3) * 12) : 0 }); shadow(cp([0, 1.1, .2]), 1.1); dof(.5, 3.4, .85); S.plant.knob = 0; S.plant.live = 0; S.plant.run = 0; S.plant.travel = tr2(9); S.plant.lever = l;
  act(hero, deep(PZ.work, { R: reach(hero, 'R', AIR, [Math.cos(a) * r, 1.277, Math.sin(a) * r], { h: 'grip', f: [-Math.sin(a), -.12, Math.cos(a)], n: [0, -1, 0], pole: [-.7, -.9, 0] }) }), q, { sd: 1, look: cp([0, 1.2, 0]), sway: .3 }); S.z = () => ui.ring(g2, q, { a: close3, x: proj(cp([0, 1.27, .1]))[0], y: proj(cp([0, 1.27, .1]))[1], r: 280, col: '#bfe8ff' });
});
c1 = T; card(3, 'SÉPARER', 'فصل', c0 + .10, c1); cue('breaker', turn, 1.2); cue('zap', turn, .7); cue('power_down', turn + .06, .9); cue('valve', close3 - .15, 1);

// ---- 4 lock and tag
const LL = [-.50, .80, .62], off = () => { S.plant.knob = 0; S.plant.lever = 1; S.plant.live = 0; S.plant.run = 0; S.plant.travel = tr2(9); };
const hang = (o, i, ry, rz = 0, z = 0) => put(o, CAB, [hole(i)[0], hole(i)[1] + .003, hole(i)[2] + z], [0, ry, rz]), tagOn = (rz = 0, k = 1) => { put(pr.tag, CAB, [HASP[0] - .050, HASP[1] - .058, HASP[2] + .020], [0, -.30, -.10 + rz]); void k; };
wipe(); say('s4', T + .32); c0 = T; const clic = w('s4', .50), tagT = w('s4', .76);
shot('lock', VO.s4.t + len('s4') + .30 - T, (t, D0, k, q) => {
  off(); mood('day', { L: LL }); const cp = p => at(CAB, p).toArray(); view(ez.out(k), [cp([-.40, 1.13, 1.16]), cp([.03, 1.012, .265]), 27], [cp([-.36, 1.11, 1.06]), cp([.03, 1.004, .265]), 26], { t, shake: q > clic ? .55 * Math.exp(-(q - clic) * 11) : 0 }); shadow(cp([0, 1.03, .28]), .7); dof(.3, 2.4, .85); const hs = ez.back((t - .05) / .28, 1.6); put(pr.hasp, CAB, [HASP[0], HASP[1] - (1 - hs) * .10, HASP[2] + (1 - hs) * .10]);
  front(hero, CAB, .37, .60, .25); const u = q - clic, ap = ez.io((u + .62) / .46), away = ss(.34, .80, u), h = hole(1), lp = [h[0] + (1 - ap) * .13, h[1] + .003 - (1 - ap) * .10, h[2] + (1 - ap) * .13]; put(pr.red, CAB, lp, [0, -.42, 0]); pr.red.userData.open(u < -.04 ? 1 : 1 - ss(-.04, .02, u));
  act(hero, deep(PZ.low, { R: reach(hero, 'R', CAB, [lp[0] + .012 + away * .16, lp[1] - .078 - away * .14, lp[2] + .006 + away * .16], { h: 'pinch', f: [-.42, .88, -.10], n: [-.10, -.14, -.98], pole: [-.7, -1, -.2] }) }), q, { sd: 1, look: cp([0, 1.1, .2]), sway: .2 });
  const tg = q - tagT + .1; if (tg > 0) { const s = Math.exp(-tg * 3.2) * Math.sin(tg * 15) * .5; tagOn(s + (1 - ez.out(tg / .2)) * 1.1); pr.tag.scale.setScalar(ez.back(tg / .22, 1.6)); } S.z = () => { const [x, y] = proj(cp([.02, 1.0, .28])); ui.ring(g2, q, { a: clic, x, y, r: 420, col: '#fff' }); ui.sfx(g2, q, { a: clic + .02, b: clic + .85, text: 'CLAC!', x: 1420, y: 330, size: 210, rot: .10, col: '#ffffff', line: '#c21f1a' }); };
});
c1 = T; cue('metal', c0 + .15, .6); cue('padlock', clic, 1.3); cue('paper', tagT, .9);
shot('chain', 1.42, (t, D0, k, q) => {
  off(); mood('day', { dim: .72 }); const cp = p => at(CAB, p).toArray(); view(ez.out(k), [cp([-.55, 1.55, 3.0]), cp([.0, 1.32, .3]), 33], [cp([-.45, 1.50, 2.7]), cp([.0, 1.32, .3]), 32], { t, shake: .5 * Math.exp(-Math.abs(t - .5) * 9) * (t > .45 ? 1 : 0) }); shadow(cp([0, 1.1, .4]), 1.8); put(pr.hasp, CAB, HASP); hang(pr.red, 1, -.42); tagOn(); const ch = ss(.10, .46, t), sl = ss(.55, .85, t);
  fx.elec.set(E.cam, { p: cp([.02, 1.46 - sl * .05, .62]), s: .47 - sl * .05, t: q * lerp(1.5, .6, sl), open: lerp(1.05, 0, sl), angry: 1 - sl, mouth: (1 - sl) * .8, look: [Math.sin(q * 20) * .5 * (1 - sl), 0], chain: ch, glow: lerp(1.1, .4, sl), squash: .25 * Math.exp(-Math.max(0, t - .46) * 7) * (t > .46 ? 1 : 0) }); S.z = () => { if (t > .85) ui.zzz(g2, q, ...proj(cp([.36, 1.88, .6])), .85, ss(.85, 1.05, t)); };
});
cue('chain', T - 1.40, 1.1); cue('impact_s', T - .96, .8);
say('s4b', T + .12); const b2 = w('s4b', .24), b3 = w('s4b', .40), kp = w('s4b', .86);
shot('team', w('s4b', .56) - T, (t, D0, k, q) => {
  off(); mood('day', { L: [.12, .78, .72] }); const cp = p => at(CAB, p).toArray(); view(k, [cp([-.13, 1.11, 1.20]), cp([.01, .996, .265]), 26], [cp([-.10, 1.10, 1.12]), cp([.01, .990, .265]), 26], { t, shake: .35 * (Math.exp(-Math.abs(q - b2) * 14) * (q > b2) + Math.exp(-Math.abs(q - b3) * 14) * (q > b3)) }); shadow(cp([0, 1.08, .28]), .55); dof(.25, 2.2, .85); put(pr.hasp, CAB, HASP); hang(pr.red, 1, -.42); tagOn();
  const add = (o, i, c, tm, ry, ch, sd, dx) => { const u = q - tm, ap = ez.io((u + .42) / .34), aw = ss(.16, .52, u), h = hole(i); if (u < -.5) return; const lp = [h[0] + (1 - ap) * dx, h[1] + .003 - (1 - ap) * .14, h[2] + c + (1 - ap) * .12]; put(o, CAB, lp, [0, ry, 0]); o.userData.open(u < -.04 ? 1 : 1 - ss(-.04, .02, u)); front(ch, CAB, dx > 0 ? .64 : -.64, .56, dx > 0 ? .55 : -.55); act(ch, deep(PZ.low, { [sd]: reach(ch, sd, CAB, [lp[0] + Math.sign(dx) * (.012 + aw * .20), lp[1] - .080 - aw * .16, lp[2] + .008 + aw * .16], { h: 'pinch', f: [dx > 0 ? -.62 : .62, .76, -.10], n: [dx > 0 ? -.10 : .10, -.14, -.98], pole: [dx > 0 ? .7 : -.7, -1, -.2] }) }), q, { sd: 3, look: cp([0, 1.1, .2]), sway: .2 }); };
  add(pr.blue, 3, .012, b2, -.12, A, 'R', -.16); add(pr.yel, 5, .024, b3, .10, O, 'L', .16); S.z = () => { ui.ring(g2, q, { a: b2, x: proj(cp(hole(3)))[0], y: proj(cp(hole(3)))[1], r: 260, col: '#9ad2ff' }); ui.ring(g2, q, { a: b3, x: proj(cp(hole(5)))[0], y: proj(cp(hole(5)))[1], r: 260, col: '#ffe08a' }); };
});
cue('padlock', b2, 1); cue('padlock', b3, 1);
shot('pocket', VO.s4b.t + len('s4b') + .42 - T, (t, D0, k, q) => {
  off(); place(hero, .1, 2.1, .05); view(ez.out(k), [[.12, 1.52, 4.42], [-.10, 1.53, 2.1], 30], [[.08, 1.51, 4.20], [-.10, 1.52, 2.1], 29], { t }); shadow([.1, 1.3, 2.2], 1.2); dof(.8, 4.5, .85); const u = (q - kp + .55) / .55, d = ez.io(u), kpz = [lerp(-.02, .205, d), lerp(1.47, 1.325, d), lerp(2.50, 2.245, d)], inn = ss(.02, .16, q - kp), pat = Math.max(0, Math.sin((q - kp - .2) * 16)) * (q > kp + .2 && q < kp + .6 ? 1 : 0);
  act(hero, { R: inn < 1 ? reach(hero, 'R', null, [kpz[0], kpz[1] - inn * .02, kpz[2]], { h: 'pinch', f: [.72, lerp(.25, -.05, d), lerp(.62, -.10, d)], n: [lerp(.45, .1, d), -.35, lerp(-.75, -.95, d)], pole: [-.9, -1, .15] }) : { p: [.035, 1.225, .185 + pat * .02], f: [.92, .22, -.05], n: [0, 0, -1], h: 'open', pole: [-1, -.8, .15] }, face: { sm: .8, squint: .2 * inn } }, q, { sd: 1, look: q < kp ? [.05, 1.42, 2.6] : [.3, 1.5, 3.6] });
  if (inn < .6) put(pr.key, null, [kpz[0], kpz[1] - inn * .03, kpz[2]], [0, .25, Math.PI + .1 + Math.sin(q * 6) * .08 * (1 - d)]); pr.key.scale.setScalar(1.7); S.z = () => ui.chip(g2, q, { a: w('s4b', .60), b: 1e9, x: 1552, y: 322, fr: 'MA CLÉ, SUR MOI', size: .84, col: '#13a538' });
});
c1 = T; card(4, 'CONDAMNER', 'قفل', c0 + .10, c1); cue('keys', kp - .5, .9); cue('pop', w('s4b', .60), .7);

// ---- 5 release what is left
wipe(); say('s5', T + .35); c0 = T; const pg = w('s5', .23), pgE = w('s5', .86);
shot('purge', VO.s5.t + len('s5') + .25 - T, (t, D0, k, q) => {
  off(); const u = q - pg, d = clamp(u / (pgE - pg)), prs = 7 * Math.pow(1 - d, 1.35); S.plant.press = prs; P.barrier.visible = false; front(hero, AIR, .86, .50, .72); const cp = p => at(AIR, p).toArray(); view(ez.out(k), [cp([-.42, 1.30, 2.35]), cp([.16, .96, .05]), 36], [cp([-.36, 1.28, 2.20]), cp([.16, .97, .05]), 35], { t, shake: u > 0 && d < 1 ? .05 * (1 - d) : 0 }); shadow(cp([.2, 1, .3]), 1.4); dof(.8, 4, .7); P.valveLock.visible = true; const tw = ez.io((u + .16) / .3); P.purge.rotation.z = -tw * R3;
  const ap = ss(.05, .5, t), aw = 0; act(hero, { hips: [0, .60, -.03], hipR: [.30, 0, 0], spine: [.10, 0, 0], L: reach(hero, 'L', AIR, [.375 + (1 - ap) * .14 + aw, .89 - (1 - ap) * .06, .070 + (1 - ap) * .18], { h: 'pinch', f: [-.80, -.05, -.45], n: [-.20, -.75 * tw - .1, .75], pole: [.6, -1, .3] }), R: { p: [-.24, .58, .24], f: [0, -.4, 1], n: [.3, -1, 0], h: 'relax', pole: [-1, 0, -.4] }, fL: { p: [.17, 0, .20], r: [0, .3, 0] }, fR: { p: [-.16, 0, -.14], r: [0, -.3, 0] }, face: { sm: .4 } }, q, { sd: 1, look: cp([.36, 1.39, .05]), sway: .3 });
  if (u > 0) fx.steam.set(jet(u, { p: cp([.36, .755, .11]), dir: [-.62, -.16, .72], rate: 92, life: .95, v: 2.7 * (.25 + .75 * (1 - d)), s0: .022, s1: .215 * (.35 + .65 * (1 - d)), spread: .17, up: .55, stop: pgE - pg })); if (u > 0 && u < pgE - pg) fx.streaks.set(u, { p: cp([.36, .755, .11]), dir: [-.62, -.16, .72], v: 5.2 * (.2 + .8 * (1 - d)), g: .6, life: .34, emit: 99, spread: .15, w: .0042 * (1 - d * .8), floor: -9, box: [.012, .012, .012], c1: [1.5, 1.7, 2.0], c2: [.75, .95, 1.3] }); fx.air.set(E.cam, { p: cp([-.42, 1.17 - d * .06, .30]), s: .30 * (1 - d * .45), t: q * lerp(1.2, .6, d), open: lerp(.8, 0, ss(.55, .95, d)), angry: .5 * (1 - d), mouth: .35 * (1 - d) * (u > 0 ? 1 : 0), squash: d * .75, glow: .7 * (1 - d * .6), show: 1 - ss(.0, .3, u - (pgE - pg)) });
  S.z = () => { ui.chip(g2, q, { a: pg, b: 1e9, x: 110, y: 640, fr: 'PURGER', ic: 'check', size: .8, align: 'left' }); ui.chip(g2, q, { a: pg + (pgE - pg) * .34, b: 1e9, x: 110, y: 756, fr: 'DÉCHARGER', ic: 'check', size: .8, align: 'left' }); ui.chip(g2, q, { a: pgE, b: 1e9, x: 716, y: 212, fr: '0 BAR', col: '#13a538', size: 1, align: 'left' }); };
});
shot('wedge', 1.42, (t, D0, k, q) => {
  off(); S.plant.press = 0; const d = ez.io((t - .10) / .26); P.barrier.visible = false; view(ez.out(k), [[-.85, 1.98, 2.15], [-4.45, 1.92, -1.06], 37], [[-1.00, 1.95, 1.95], [-4.45, 1.92, -1.06], 36], { t, shake: t > .36 ? .6 * Math.exp(-(t - .36) * 9) : 0 }); shadow([-3.7, 1.2, -1], 3); blocks.visible = true; blocks.position.y = .10 + (1 - d) * 1.2 * 0; blocks.position.z = -1.55 + (1 - d) * -1.6; P.weight.position.y = 2.15 - ss(.36, .44, t) * .035; if (t > .34) fx.dust.set(burst(t - .34, { p: [-3.9, .12, -1.3], n: 26, v: 1.5, life: .8, s0: .051, s1: .221, up: .3, flat: .6, box: .5 }));
  fx.grav.set(E.cam, { push: .7, p: [-3.88, 2.70, -1.15], s: .42, t: q * .8, open: lerp(.7, 0, ss(.5, .8, t)), glow: .7 }); S.z = () => { ui.chip(g2, t, { a: .38, b: 1e9, x: 110, y: 640, fr: 'CALER', ic: 'check', size: .95, align: 'left' }); if (t > .8) ui.zzz(g2, q, ...proj([-3.5, 3.05, -1.1]), .8, ss(.8, 1, t)); };
});
c1 = T; card(5, 'DISSIPER', 'خوي', c0 + .10, c1); cue('steam', pg, 1, { d: pgE - pg }); cue('pop', pg, .5); cue('pop', pgE, .8); cue('clank', c1 - 1.42 + .36, 1.1);

// ---- 6 verify
wipe(); say('s6', T + .32); c0 = T; const TP = V3(40, 1.2, 30), v1 = w('s6', .262), v2 = v1 + .62, go = w('s6', .82);
shot('test', w('s6', .612) - T, (t, D0, k, q) => {
  P.root.visible = true; pr.term.visible = true; pr.term.position.copy(TP); const X = pr.term.userData.x, sw = ez.io((q - v2 + .30) / .28), x1 = TP.x + X[0], x2 = TP.x + lerp(X[1], X[3], sw), dz = i => TP.z + .034 + (1 - ez.io((q - v1 + .34 + i * .05) / .3)) * .10 + Math.sin(Math.PI * clamp((q - v2 + .30) / .28)) * .05 * i, y = TP.y - .036; place(hero, TP.x, TP.z + .73, Math.PI, -.08); hero.h.group.visible = false;
  view(ez.out(k), [[TP.x - .02, TP.y + .29, TP.z + .61], [TP.x - .02, TP.y - .03, TP.z + .03], 48], [[TP.x, TP.y + .265, TP.z + .575], [TP.x, TP.y - .024, TP.z + .03], 47], { t }); shadow([TP.x, TP.y, TP.z + .15], .85);
  const p1 = V3(x1, y, dz(0)), p2 = V3(x2, y, dz(1)), d1 = V3(-.34, -.10, 1).normalize(), d2 = V3(.34, -.16, 1).normalize(), gr = (p, d, l) => p.clone().addScaledVector(d, l).toArray(); act(hero, { hips: [0, .90, 0], spine: [.12, 0, 0], L: reach(hero, 'L', null, gr(p1, d1, .186), { h: 'pinch', f: [.34, .10, -1], n: [.9, -.5, .3], pole: [.9, -1, 0] }), R: reach(hero, 'R', null, gr(p2, d2, .135), { h: 'pinch', f: [-.34, .16, -1], n: [-.9, -.5, .3], pole: [-.9, -1, 0] }) }, q, { sd: 1, look: [TP.x, TP.y, TP.z], sway: .15 });
  const al = (o, p, d) => { o.visible = true; o.position.copy(p); const z = E.cam.position.clone().sub(p).addScaledVector(d, -.12); z.addScaledVector(d, -z.dot(d)).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(z), d, z)); }; al(pr.v1, p1, d1); al(pr.v2, p2, d2); cable.m.visible = true; cable.set(p1.clone().addScaledVector(d1, .20), p2.clone().addScaledVector(d2, .178), .16, d1.clone().multiplyScalar(.10), d2.clone().multiplyScalar(.10)); pr.v1.userData.show(q > v1 ? '0' : '--', '#39f08a', 0);
  S.z = () => { ui.chip(g2, q, { a: v1, b: 1e9, x: 1250, y: 206, fr: 'VAT : 0 VOLT', ic: 'check', size: .90, align: 'left' }); ui.chip(g2, q, { a: v1 + .1, b: 1e9, x: 1250, y: 296, fr: 'PAR UNE PERSONNE HABILITÉE', size: .44, align: 'left' }); };
});
shot('trystart', VO.s6.t + len('s6') + .40 - T, (t, D0, k, q) => {
  off(); S.plant.press = 0; const u = q - go, gap = u < 0 ? lerp(.13, 0, ez.io((u + .34) / .34)) : lerp(0, .07, ss(.30, .55, u)), pr2 = ss(-.03, .03, u) * (1 - ss(.24, .32, u)), cp = l => at(BTN, l).toArray(); front(hero, BTN, .16, .70); view(ez.out(k), [cp([-.50, 1.46, .78]), cp([.02, 1.22, .02]), 30], [cp([-.44, 1.42, .68]), cp([.01, 1.21, .02]), 28], { t }); shadow(cp([0, 1.2, .2]), .9); dof(.35, 3, .9); S.plant.start = pr2;
  act(hero, deep(PZ.work, { R: reach(hero, 'R', BTN, [0, 1.265, .083 + gap - pr2 * .009], { h: 'point', f: [-.12, -.10, -1], n: [-.25, -1, .1], pole: [-.8, -1, 0] }) }), q, { sd: 1, look: cp([0, 1.2, 0]), sway: .3 }); S.z = () => ui.chip(g2, q, { a: go + .10, b: 1e9, x: 1265, y: 250, fr: 'MARCHE = RIEN', ic: 'check', size: .84, align: 'left' });
});
cue('beep0', v1, .9); cue('beep0', v2, .9); cue('button', go, 1.1); cue('dead', go + .1, .8);
say('s6b', T + .15); const zero = w('s6b', .05);
shot('zero', w('s6b', .50) - T, (t, D0, k, q) => {
  off(); S.plant.press = 0; blocks.visible = true; blocks.position.set(-3.9, .10, -1.55); place(hero, -.02, 2.45, .30); view(ez.out(k), [[-.6, 1.75, 5.9], [1.35, 1.25, 0], 36], [[-.4, 1.68, 5.5], [1.35, 1.25, 0], 35], { t, shake: q > zero ? .4 * Math.exp(-(q - zero) * 9) : 0 }); shadow([1.2, 1, .8], 3.2); act(hero, mix(deep(PZ.hip, { face: { sm: .6 } }), PZ.thumb, ss(.04, .34, q - zero)), q, { sd: 1, look: [-.5, 1.65, 5.4], eyes: q < zero ? [.5, 0] : undefined });
  for (const [n, p, s] of [['mech', [2.0, 1.55, .1], .36], ['elec', [4.4, 1.55, 1.6], .34]]) fx[n].set(E.cam, { p, s, t: q * .7, open: 0, chain: n === 'elec' ? 1 : 0, glow: .5 }); S.z = () => { if (q < zero) for (const p of [[2.25, 1.95, .1], [4.65, 1.95, 1.6]]) ui.zzz(g2, q, ...proj(p), .7, 1); ui.stamp(g2, q, { a: zero, b: 1e9, x: 1230, y: 480, fr: 'ÉNERGIE ZÉRO', ar: 'صفر طاقة', size: .86 }); };
});
cue('stamp', zero, 1.3); cue('chime', zero + .05, .9);
shot('safe', VO.s6b.t + len('s6b') + .55 - T, (t, D0, k, q) => {
  off(); S.plant.press = 0; const d = ss(.25, .95, t); view(ez.io(k), camA, [[-.55, 1.88, 1.20], [1.52, 1.24, -.60], 34], { t }); shadow([1.4, 1, -.4], 2.6); const sp = [lerp(ST[0], 1.42, d), lerp(ST[1], 1.52, d), lerp(ST[2], -.62, d)]; place(A, 1.28, -1.30, .10); act(A, mix(deep(leanA(1), { L: reach(A, 'L', null, [ST[0] - .01, ST[1] + .03, ST[2] - .02], { h: 'grip', f: [.45, -.42, .8], n: [-.1, -1, -.2], c: [1, 9, 5], pole: [1, -.2, -.6] }), ...face({ sm: .6 }) }), deep(PZ.work, { L: reach(A, 'L', null, sp, { h: 'grip', f: [-.15, .75, .5], n: [-.2, -.55, .8], c: [1, 9, 6], pole: [1, -.6, -.2] }), R: { p: [-.30, 1.25, .34], f: [.9, .1, .1], n: [0, 0, -1], h: 'thumb', pole: [-.7, -1, 0] }, face: { sm: 1, squint: .4, open: .9 } }), d), q, { sd: 2, look: d < .4 ? ST : [-.4, 1.6, 1.1] }); held(pr.stone, A, 'L', [1, 9, 6.2], [.4, .3, .2]);
});
c1 = T; card(6, 'VÉRIFIER', 'تأكد', c0 + .10, c1 - .2); cue('sparkle', T - .9, .8);

// ================================================================ 5. ZONE RULES
snap(1); mark('zone'); wipe(); say('z1', T + .35); const zz = VO.z1.ws ?? [.17, .32, .47, .70], zc = zz.map(f => w('z1', f));
shot('ppe', zc[3] - .06 - T, (t, D0, k, q) => {
  S.plant.travel = q * 1.2; place(hero, -.28, 1.95, .16); view(ez.io(k), [[.55, 1.50, 5.10], [.22, 1.30, 1.9], 32], [[.48, 1.50, 4.75], [.22, 1.32, 1.9], 31], { t }); shadow([-.2, 1, 1.9], 2.2); dof(1.6, 7, .6); const kn = (a, b) => 1; void kn;
  act(hero, seq(q, [[0, PZ.explain], [zc[0] - .22, { R: { p: [-.20, 1.66, .16], f: [.35, 1, -.15], n: [.6, 0, -.8], h: 'relax', pole: [-1, -.6, .2] }, L: REST_L, chest: [0, .05, 0], face: { sm: .7 } }, .28], [zc[1] - .20, { R: { p: [-.155, 1.50, .24], f: [.35, .85, -.05], n: [.8, 0, -.5], h: 'point', pole: [-1, -.8, .1] }, L: REST_L, face: { sm: .7 } }, .26], [zc[2] - .22, { R: { p: [-.25, 1.30, .36], f: [-.1, 1, .1], n: [0, 0, 1], h: 'open', pole: [-.8, -1, -.2] }, L: { p: [.27, 1.30, .36], f: [.1, 1, .1], n: [0, 0, 1], h: 'open', pole: [.8, -1, -.2] }, face: { sm: .9 } }, .28]]), q, { sd: 1, talk: tk('z1', q), look: [.5, 1.5, 4.9] });
  S.z = () => { const K = [['helmet', 1240, 285, [.0, 1.86, 1.95]], ['glasses', 1430, 480, [.05, 1.70, 2.1]], ['gloves', 1300, 690, [.05, 1.42, 2.3]]]; K.forEach(([kd, x, y], i) => ui.ppe(g2, q, { a: zc[i] - .05, x, y, r: 104, kind: kd })); ui.ppe(g2, q, { a: zc[2] + .25, x: 1530, y: 720, r: 78, kind: 'vest' }); ui.ppe(g2, q, { a: zc[2] + .40, x: 1690, y: 640, r: 78, kind: 'boots' }); };
});
for (let i = 0; i < 3; i++) cue('pop', zc[i] - .05, .9, { k: i }); cue('pop', zc[2] + .25, .6); cue('pop', zc[2] + .40, .6);
shot('fence', VO.z1.t + len('z1') + .35 - T, (t, D0, k, q) => {
  S.plant.travel = q * 1.2; view(ez.out(k), [[4.05, 1.62, 6.35], [5.35, 1.32, 2.3], 36], [[4.25, 1.58, 6.0], [5.35, 1.32, 2.3], 35], { t }); shadow([5.2, 1, 2.4], 2.6); place(O, 4.72, 3.35, Math.PI - .35); act(O, seq(t, [[0, { R: { p: [-.30, 1.10, .28], f: [-.2, .4, .9], n: [.2, .3, 1], h: 'relax' } }], [.15, { R: { p: [-.30, 1.18, .36], f: [-.1, 1, .2], n: [0, .1, 1], h: 'open', pole: [-.8, -1, -.3] } }, .3]]), q, { sd: 6, look: [6.1, 1.7, 1.7] }); S.z = () => ui.chip(g2, t, { a: .15, b: 1e9, x: 110, y: 210, fr: 'BALISAGE', ar: 'الباليزاج', col: '#e5322a', size: .95, align: 'left' });
});
cue('chainrattle', T - 1.2, .7); cue('pop', T - 1.2, .6);
say('z2', T + .15); const noT = w('z2', .24);
shot('never', VO.z2.t + len('z2') + .30 - T, (t, D0, k, q) => {
  off(); mood('day', { L: LL }); const cp = p => at(CAB, p).toArray(), u = q - noT; view(k, [cp([-.34, 1.13, 1.16]), cp([.04, 1.000, .265]), 27], [cp([-.31, 1.12, 1.08]), cp([.04, 1.000, .265]), 27], { t, shake: u > 0 ? .6 * Math.exp(-u * 8) : 0 }); shadow(cp([0, 1.08, .28]), .7); dof(.3, 2.4, .85); put(pr.hasp, CAB, HASP); hang(pr.red, 1, -.42); tagOn(Math.sin(q * 2) * .03); hang(pr.blue, 3, -.12, 0, .012); hang(pr.yel, 5, .10, 0, .024);
  const ap = ez.io(t / Math.max(.3, noT - SHa('never') - .05)), bk = ss(.10, .5, u); front(O, CAB, .48, .62, .30); const h = hole(1), d = (1 - ap) * .24 + bk * .12; act(O, deep(PZ.low, { R: reach(O, 'R', CAB, [h[0] + .035 + d, h[1] - .060 - d * .4, h[2] + .02 + d * .8], { h: 'relax', f: [-.75, .15, -.55], n: [-.30, -.20, -.9], pole: [-.8, -1, 0] }) }), q, { sd: 3, look: cp([0, 1.1, .2]), sway: .2 }); U.uAlarm.value = u > 0 ? .16 * Math.exp(-u * 2) : 0; S.z = () => ui.forbid(g2, q, { a: noT, b: 1e9, x: 925, y: 555, r: 270 });
});
cue('buzzer', noT, 1); cue('impact_s', noT, .8);
say('z3', T + .12); const dbt = w('z3', .52);
shot('doubt', VO.z3.t + len('z3') + .55 - T, (t, D0, k, q) => {
  S.plant.travel = tr2(9); S.plant.run = 0; place(hero, -.35, 2.05, .14); view(ez.out(k), [[.42, 1.48, 4.85], [.22, 1.40, 2.0], 31], [[.36, 1.48, 4.45], [.20, 1.41, 2.0], 30], { t }); shadow([-.2, 1, 2], 2); dof(1.3, 6, .7); act(hero, seq(q, [[0, deep(PZ.explain, { head: [0, 0, .10], face: { sm: .2, brow: .6 } })], [dbt - .12, { ...PZ.stop, face: { open: 1.02, angry: .12, sm: .35, mo: 0 } }, .26, 'back']]), q, { sd: 1, talk: tk('z3', q), look: [.4, 1.5, 4.6] }); S.z = () => ui.stamp(g2, q, { a: dbt, b: 1e9, x: 1375, y: 470, fr: 'DOUTE = STOP', ic: 'x', col: '#e5322a', size: .74, rot: -.06 });
});
cue('stamp', dbt, 1.1);

// ================================================================ 6. GIVING THE MACHINE BACK
snap(1); mark('restart'); wipe(); say('d1', T + .35); c0 = T; const far = w('d1', .52);
shot('tools', far - T, (t, D0, k, q) => {
  off(); S.plant.press = 0; P.barrier.visible = false; place(hero, .30, 1.95, .75); view(ez.out(k), [[1.45, 1.22, 5.0], [.50, .63, 2.0], 40], [[1.35, 1.16, 4.75], [.50, .63, 2.0], 39], { t }); shadow([.7, .6, 2], 1.9); const b = [.74, .08, 2.38]; put(pr.bag, null, b, [0, .35, 0]); const cl = ez.out((t - .30) / .3);
  act(hero, { hips: [0, .54, -.02], hipR: [.56, 0, 0], spine: [.30, 0, 0], head: [-.42, 0, 0], R: reach(hero, 'R', null, [b[0] - .02, b[1] + .36 + (1 - cl) * .14, b[2] + .01], { h: 'grip', f: [.45, -.62, .5], n: [.4, -.6, -.5], pole: [-1, -.2, -.3] }), L: { p: [.24, .60, .28], f: [0, -.3, 1], n: [-.3, -1, 0], h: 'relax', pole: [1, 0, -.4] }, fL: { p: [.17, 0, .22], r: [0, .3, 0] }, fR: { p: [-.16, 0, -.12], r: [0, -.3, 0] }, face: { sm: .5 } }, q, { sd: 1, look: b, sway: .3 }); S.z = () => ui.chip(g2, q, { a: w('d1', .34), b: 1e9, x: 1235, y: 330, fr: 'OUTILS RANGÉS', ic: 'check', size: .86, align: 'left' });
});
shot('clear', VO.d1.t + len('d1') + .35 - T, (t, D0, k, q) => {
  off(); S.plant.press = 0; view(ez.out(k), [[1.35, 1.95, 7.6], [.75, 1.10, 1.0], 36], [[1.20, 1.88, 7.1], [.75, 1.12, 1.0], 35], { t }); shadow([.6, 1, 2.6], 3.8); place(A, -.75, 3.75, Math.PI + .25); place(O, .25, 3.95, Math.PI + .10); place(D, 2.15, 3.80, Math.PI - .30); place(hero, 1.35, 1.75, .02); act(A, PZ.hip, q, { sd: 4, look: [1.3, 1.6, 1.8] }); act(O, seq(t, [[0, {}], [.45, { L: { p: [.42, 1.46, .18], f: [.2, .3, -1], n: [-1, 0, 0], h: 'fist', pole: [1, -.8, -.3] } }, .3]]), q, { sd: 6, look: [1.3, 1.6, 1.8] }); act(D, PZ.hipR, q, { sd: 8, look: [1.3, 1.6, 1.8] });
  act(hero, seq(t, [[0, PZ.explain], [.35, deep(PZ.wave, { R: { p: [-.34, 1.62, .18] } }), .3]]), q, { sd: 1, look: [.6, 1.5, 4.5] }); S.z = () => ui.chip(g2, t, { a: .30, b: 1e9, x: 1235, y: 250, fr: 'ÉQUIPE À L’ÉCART', ic: 'check', size: .86, align: 'left' });
});
cue('zip', c0 + .5, .9); cue('pop', w('d1', .34), .7); cue('pop', far + .30, .7);
say('d2', T + .15); const un = w('d2', .35);
shot('unlock', w('d2', .605) - T, (t, D0, k, q) => {
  off(); mood('day', { L: LL }); S.plant.press = 0; const cp = p => at(CAB, p).toArray(); view(ez.out(k), [cp([-.36, 1.12, 1.12]), cp([.06, 1.004, .265]), 27], [cp([-.34, 1.11, 1.06]), cp([.07, 1.004, .265]), 27], { t }); shadow(cp([0, 1.08, .28]), .55); dof(.25, 2.2, .85); put(pr.hasp, CAB, HASP); front(hero, CAB, .37, .60, .25); const u = q - un, o = ss(-.02, .08, u), aw = ez.io((u - .16) / .5), h = hole(1), lp = [h[0] + aw * .20, h[1] + .003 - aw * .12, h[2] + aw * .18]; put(pr.red, CAB, lp, [0, -.42, 0]); pr.red.userData.open(o);
  act(hero, deep(PZ.low, { R: reach(hero, 'R', CAB, [lp[0] + .012, lp[1] - .078, lp[2] + .006], { h: 'pinch', f: [-.42, .88, -.10], n: [-.10, -.14, -.98], pole: [-.7, -1, -.2] }) }), q, { sd: 1, look: cp([0, 1.1, .2]), sway: .2 }); if (aw < .99) { put(pr.tag, CAB, [HASP[0] - .050 + aw * .20, HASP[1] - .058 - aw * .12, HASP[2] + .02 + aw * .18], [0, -.30, -.10 + Math.sin(q * 9) * .06 * o]); } S.z = () => ui.chip(g2, q, { a: un, b: 1e9, x: 1290, y: 300, fr: 'MON CADENAS', ic: 'check', size: .84, align: 'left' });
});
const run2 = VO.d2.t + len('d2') + .05;
shot('restart', Math.max(2.3, VO.d2.t + len('d2') + 1.35 - T), (t, D0, k, q) => {
  const v = Math.max(0, q - run2), tv = v < 1 ? .6 * v * v : .6 + 1.2 * (v - 1); S.plant.travel = tr2(9) + tv; S.plant.run = v > 0 ? 1 : 0; view(ez.io(k), [[-.55, 1.58, 5.35], [.72, 1.32, .8], 35], [[-.35, 1.62, 5.75], [.95, 1.35, .6], 36], { t }); shadow([.6, 1, 1.4], 3.2); place(hero, .18, 2.05, -.08); act(hero, seq(t, [[0, PZ.explain], [.12, deep(PZ.thumb, PZ.hip), .30, 'back']]), q, { sd: 1, talk: tk('d2', q), look: [-.3, 1.5, 5.4] }); if (v > .15) S.z = () => ui.chip(g2, q, { a: run2 + .15, b: 1e9, x: 1430, y: 300, fr: 'REDÉMARRAGE SÛR', ic: 'check', size: .84 });
});
cue('unlock', un, 1.1); cue('pop', un, .5); cue('belt_soft', run2, 1); cue('chime', run2 + .15, .8);
CARD.push({ n: 0, fr: 'DÉCONSIGNER', ar: 'حيد القفل', a: c0 + .12, b: T });

// ================================================================ 7. CLOSING
snap(1); mark('gold'); wipe(); say('c1', T + .55);
const crew = (q, t) => { place(hero, .10, 2.35, -.06); place(A, -1.02, 1.95, .16); place(O, 1.18, 1.98, -.20); place(D, 2.08, 1.60, -.34); const lp = [-.22, 1.62 + Math.sin(q * 1.6) * .004, 2.72]; act(hero, deep(PZ.hip, { R: reach(hero, 'R', null, lp, { h: 'pinch', f: [.25, .72, .55], n: [.75, -.30, -.2], pole: [-.8, -1, -.1] }), face: { sm: .85 } }), q, { sd: 1, talk: tk('c1', q), look: [.4, 1.5, 6] }); put(pr.red, null, lp, [0, .15 + Math.sin(q * 1.9) * .12, Math.sin(q * 2.2) * .05]); pr.red.scale.setScalar(1.7); act(A, deep(PZ.hipR, { L: { p: [.17, 1.24, .38], f: [-1, .08, .1], n: [0, 0, -1], h: 'thumb', pole: [.7, -1, 0] }, face: { sm: 1, squint: .3 } }), q, { sd: 4, look: [.4, 1.5, 6] }); act(O, deep(PZ.hip, { face: { sm: .8 } }), q, { sd: 6, look: [.4, 1.5, 6] }); act(D, deep(PZ.thumb, { face: { sm: 1, squint: .3 } }), q, { sd: 8, look: [.4, 1.5, 6] }); };
shot('crew', len('c1') + .95, (t, D0, k, q) => {
  mood('gold'); P.barrier.visible = false; S.plant.travel = q * 1.2; view(ez.io(k), [[-.85, 1.28, 6.45], [.56, 1.66, 1.5], 36], [[-.66, 1.14, 5.62], [.27, 1.47, 1.8], 35], { t }); shadow([.4, 1, 1.8], 3.2); crew(q, t);
  S.z = () => { g2.font = '900 140px "Barlow Condensed"'; const WW = ['UN CADENAS', 'UNE CLÉ', 'UNE VIE'].map(s => g2.measureText(s).width), GP = 135, X0 = 960 - (WW[0] + WW[1] + WW[2] + 2 * GP) / 2, CX = [X0 + WW[0] / 2, X0 + WW[0] + GP + WW[1] / 2, X0 + WW[0] + WW[1] + 2 * GP + WW[2] / 2]; [['UN CADENAS', .02], ['UNE CLÉ', .35], ['UNE VIE', .66]].forEach(([fr, f], i) => { const a = w('c1', f), p = ez.back((q - a) / .28, 2.2); if (q < a) return; const g = g2; g.save(); g.translate(CX[i], 168); g.scale(p, p); g.font = '900 140px "Barlow Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#10183a'; g.strokeText(fr, 0, 0); g.fillStyle = i === 2 ? '#ffcf2e' : '#fff'; g.fillText(fr, 0, 0); g.restore(); }); }; S.nobug = 1;
});
for (const f of [.02, .30, .63]) cue('stamp', w('c1', f), .9);
say('c2', T + .30);
shot('heart', len('c2') + .75, (t, D0, k, q) => {
  mood('gold'); P.barrier.visible = false; S.plant.travel = q * 1.2; place(hero, .10, 2.35, .02); view(ez.out(k), [[.28, 1.46, 4.35], [.12, 1.42, 2.35], 31], [[.24, 1.46, 4.05], [.12, 1.43, 2.35], 30], { t }); shadow([.1, 1.2, 2.3], 1.5); dof(1.2, 6, .7); act(hero, seq(t, [[0, { R: { p: [-.24, 1.12, .28], f: [.3, .5, .6], n: [.4, .3, -.6], h: 'open', pole: [-.9, -1, 0] }, face: { sm: .8 } }], [.08, PZ.heart, .42]]), q, { sd: 1, talk: tk('c2', q), look: [.25, 1.48, 4.2] });
});
mark('end');
shot('end', 4.1, (t, D0, k, q) => { mood('gold'); P.barrier.visible = false; S.nobug = 1; S.plant.travel = q * 1.2; if (t < .7) { place(hero, .10, 2.35, .02); view(1, [[.24, 1.46, 4.05], [.12, 1.43, 2.35], 30], [[.24, 1.46, 4.05], [.12, 1.43, 2.35], 30], { t: t + 9 }); shadow([.1, 1.2, 2.3], 1.5); dof(1.2, 6, .7); act(hero, PZ.heart, q, { sd: 1, look: [.25, 1.48, 4.2] }); } else S.skipGL = 1; S.z = () => ui.end(g2, t, { a: 0 }); });
cue('swish', MARK.end - .1, 1); cue('end_hit', MARK.end + .52, 1.1); for (let i = 0; i < 3; i++) cue('pop', MARK.end + .92 + i * .22, .8, { k: i }); const END = T;

// ================================================================ frame
function SHa(n) { return SH.find(s => s.name === n).a; }
const wipeDraw = t => { for (const a of wipeAt) { const x = (t - a + .30) / .60; if (x <= 0 || x >= 1) continue; const g = g2, e = ez.io(x); [['#ffffff', .0, .62], ['#13a538', .05, .52], ['#004129', .12, .10]].forEach(([c, d, wd]) => { const p = lerp(-.95, 1.65, clamp(e * 1.06 - d * .3)), x0 = (p - wd / 2) * W, x1 = (p + wd / 2) * W; g.fillStyle = c; g.beginPath(); g.moveTo(x0 + 220, 0); g.lineTo(x1 + 220, 0); g.lineTo(x1 - 220, H); g.lineTo(x0 - 220, H); g.closePath(); g.fill(); }); } };
window.renderAt = async v => {
  let t = v; if (typeof v === 'string') { const [n, f] = v.split(':'), s = SH.find(s => s.name === n); if (!s) throw new Error('no shot ' + v); t = lerp(s.a, s.b, clamp(+(f ?? .5), 0, .999)); } const q = clamp(t, 0, END - 1e-3), s = SH.find(s => q >= s.a && q < s.b) ?? SH[SH.length - 1]; S.reset(q); S.z = null; S.nobug = 0; S.skipGL = 0; const lt = q - s.a, D0 = s.b - s.a;
  s.fn(lt, D0, lt / D0, q); if (!S.skipGL) { S.flush(); if (!window.miss) E.render(); } g2.globalAlpha = 1; g2.drawImage(E.r.domElement, 0, 0, W, H); if (S.z) { g2.save(); S.z(); g2.restore(); }
  for (const c of CARD) if (c.n) ui.step(g2, q, c); else ui.chip(g2, q, { a: c.a, b: c.b, x: 96, y: 108, fr: c.fr, ar: c.ar, size: .92, align: 'left', col: '#13a538' }); if (!S.nobug) ui.bug(g2); if (s.name !== 'end') for (const c of caps()) ui.caption(g2, q, c); wipeDraw(q); if (q > END - .45) { g2.fillStyle = `rgba(255,255,255,${0})`; }
};
const BED = [], bed = (n0, n1, g, da = 0, db = 0) => BED.push({ a: +(SHa(n0) + da).toFixed(3), b: +(SH.find(s => s.name === n1).b + db).toFixed(3), g });
bed('hookD', 'hookE', 1, .25); bed('hello', 'gear', .5); bed('en_mech', 'en_mech', .9); bed('prep', 'stopbtn', .6, 0, press2 - SH.find(s => s.name === 'stopbtn').b + .1); bed('ppe', 'fence', .5); BED.push({ a: run2 + .4, b: END, g: .5 });
window.film = { BED, END, SH: SH.map(s => ({ name: s.name, a: +s.a.toFixed(3), b: +s.b.toFixed(3) })), CUE, LINE, MARK, CARD, BEAT, wipeAt };
// subtitles; a long line can be shown in parts: cap = [[start 0..1, ar, fr], ...]
let CAPS = null; const caps = () => CAPS ??= LINE.flatMap(l => { const v = VO[l.id], e = Math.min(l.b + .22, LINE.find(m => m.a > l.a)?.a ?? 1e9), at = f => l.a + f * (l.b - l.a), p = v.cap ?? [[0, v.ar, v.fr]]; return p.map(([f, ar, fr], j) => ({ a: at(f) - .04, b: j + 1 < p.length ? at(p[j + 1][0]) - .05 : e, ar, fr })); });
window.grab = () => cv.toDataURL('image/jpeg', .97); window.ready = true; console.log('film', END.toFixed(2), 's', SH.length, 'shots');
