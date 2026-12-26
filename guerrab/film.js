// GUERRAB: the shots. All times are in seconds.
let T0 = 0;
function cam(x, y, z, r, f, sh = 0, t = 0) { const s = floor(t * 24); g.save(); g.translate(W / 2 + (rnd(s) - .5) * sh, H / 2 + (rnd(s + 50) - .5) * sh); g.rotate(r); g.scale(z, z); g.translate(-x, -y); f(); g.restore(); }
const on2 = t => floor(t * 12 + 1e-6) / 12; // characters are animated "on twos", as in TV anime
function light(o = {}) { Object.assign(L, { x: -9, y: -10, shade: 'rgba(24,8,64,.45)', rim: 'rgba(170,205,255,.55)', rx: 5, ry: -3 }, o); }
// square as seen by camera: x offset pans the parallax layers
function square(px, p = 'night', b = 0) { const s = skyL(p), q = squareL(p); g.drawImage(b ? soft('sky' + p, s, 6) : s, -340 - px * .12, -110); g.drawImage(b ? soft('sq' + p, q, b) : q, -490 - px * .5, -90); }
const fore = (px, a = 1) => { g.save(); g.globalAlpha = a; g.drawImage(foreL(), -300 - px, 0); g.restore(); };
const H2 = (x, y, s, pose, t, o = {}) => { if (!o.noSh) shadow(x, y + (o.air || 0) + 6, 170 * abs(s) * (1 - min(.5, (o.air || 0) / 700))); lit(x, y, 660 * abs(s), () => grp(x, y, 0, s, () => hero(pose, t, o), abs(s)), o.lit); };
const W2 = (x, y, s, t, o = {}) => { shadow(x + 20, max(y, 975) + 14, 210 * s, .42); lit(x, y, 640 * s, () => grp(x, y, 0, s, () => witch(t, o)), { bot: 'rgba(60,255,130,.30)', ...o.lit }); };
function sub(ar, en, k = 1) {
  g.save(); g.globalAlpha = k; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#120818'; g.wordSpacing = '14px';
  g.direction = 'rtl'; g.font = '58px Kufi'; g.lineWidth = 13; g.strokeText(ar, W / 2, 920); g.fillStyle = '#ffd76a'; g.fillText(ar, W / 2, 920);
  g.direction = 'ltr'; g.wordSpacing = '0px'; g.font = '600 40px Inter'; g.lineWidth = 10; g.strokeText(en, W / 2, 984); g.fillStyle = '#fff'; g.fillText(en, W / 2, 984); g.restore();
}
function sfx(txt, x, y, size, rot, col, k) { if (k <= 0) return; const s = k < .25 ? lerp(1.9, 1, eo(0, .25, k)) : 1; grp(x, y, rot, s, () => { g.globalAlpha = 1 - ei(.7, 1, k); g.font = `${size}px Bang`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * .22; g.strokeStyle = '#120818'; g.strokeText(txt, 0, 0); g.lineWidth = size * .1; g.strokeStyle = '#fff'; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.globalAlpha = 1; }); }
const wash = (c, a = 1) => { g.save(); g.globalAlpha = clamp(a); g.fillStyle = c; g.fillRect(-W, -H, 4 * W, 4 * H); g.restore(); };
function motes(t, n, col, up = 1) { for (let i = 0; i < n; i++) { const k = (t * .16 + rnd(i)) % 1; g.globalAlpha = sin(PI * k) * .8; g.fillStyle = col; g.fill(ell(rnd(i * 3) * W + sin(t + i) * 40, up > 0 ? H - k * H : k * H, 2 + rnd(i * 5) * 4)); } g.globalAlpha = 1; }
const HP = (t, ks) => key(t, ks);

const shots = [
[0, 6.4, (t, a) => { // 1. moonlit medina, title
  const z = 1.02 + t * .012, x = t * 30; light();
  cam(960 + x * .2, 540, z, 0, () => g.drawImage(skyL('night'), -300, -110 + t * 4));
  cam(960 + x * .6, 540, z, 0, () => g.drawImage(cityL('night'), -420, -100 + (1 - eo(0, 4, t)) * 160));
  cam(960 + x * 1.5, 540, z * 1.03, 0, () => g.drawImage(roofL('night'), -500, -10 + (1 - eo(0, 4, t)) * 330));
  motes(t, 40, '#ffce7a'); wash('#0b0b34', 1 - ss(0, 1.4, t));
  const k = eo(2.1, 2.6, t); if (k > 0) { wash('#0a0524', .42 * k); grp(960, 500, -.03, lerp(2.2, 1, k), () => { g.globalAlpha = k * (1 - ei(5.8, 6.3, t)); g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '270px Bang'; g.lineWidth = 46; g.strokeStyle = '#140a1e'; g.strokeText('GUERRAB', 0, 60); g.lineWidth = 22; g.strokeStyle = '#1177a8'; g.strokeText('GUERRAB', 0, 60); const G = g.createLinearGradient(0, -140, 0, 70); G.addColorStop(0, '#fff2b0'); G.addColorStop(.5, '#f5b32e'); G.addColorStop(.52, '#d8462e'); G.addColorStop(1, '#ff8c3a'); g.fillStyle = G; g.fillText('GUERRAB', 0, 60);
      g.direction = 'rtl'; g.font = '120px Kufi'; g.lineWidth = 26; g.strokeStyle = '#140a1e'; g.strokeText('الكراب', 0, -180); g.fillStyle = '#fff'; g.fillText('الكراب', 0, -180); g.direction = 'ltr'; g.font = '600 44px Inter'; g.lineWidth = 12; g.strokeText('THE WATER HERO OF MARRAKECH', 0, 160); g.fillText('THE WATER HERO OF MARRAKECH', 0, 160); g.globalAlpha = 1; }); wash('#fff', (1 - eo(2.1, 2.7, t)) * (t > 2.1)); }
}],
[6.4, 12.6, (t, a) => { // 2. the witch rises over the fountain
  const r = eo(2, 3.6, t), sh = 14 * ss(1.2, 2.2, t) * (1 - ss(3.4, 4, t)); light({ rim: r > .1 ? 'rgba(110,255,160,.6)' : 'rgba(170,205,255,.55)' });
  cam(960, lerp(560, 480, ss(1.6, 3.4, t)), key(t, [[0, 1], [1.8, 1.06], [6, 1.24]]), 0, () => {
    square(t * 12); fountain(960, 960, 1.1, 1 - ss(.7, 1.7, t), t);
    const cols = ['#d8a24a', '#4d8f9c', '#b8566a', '#7d6bb0', '#c9c0a8', '#5f9a5c'];
    for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, x0 = 960 + s * (270 + i * 95), go = ei(1.9, 4.6, t) * 1300 + max(0, t - 1.9) * 120; person(x0 + s * go, 960 + (i % 3) * 34, t > 1.9 ? s : -s, cols[i % 6], a, t > 1.9); }
    if (t > 1) { for (let i = 0; i < 34; i++) { const k = (t * .55 + rnd(i)) % 1; g.globalAlpha = (1 - k) * .55 * ss(1, 2, t); g.fillStyle = ['#1d8a50', '#124a48', '#3d1a5c'][i % 3]; g.fill(ell(960 + (rnd(i * 3) - .5) * (260 + 500 * k) + sin(t * 2 + i) * 40, 900 - k * 560, 50 + 100 * k)); } g.globalAlpha = 1; }
    if (r > 0) { g.globalAlpha = clamp(r * 1.5); W2(960, 960 - r * 130 + sin(a * 2) * 12, .4 + r * .72, a, { wind: sin(a) * .5, mouth: t > 3.4 ? .55 + .4 * sin(a * 15) : 0, n: key(t, [[2, [-50, 90]], [3.6, [-172, -128]]]), f: key(t, [[2, [50, 90]], [3.6, [172, -128]]]), orb: ss(3, 3.8, t), bend: 1, turn: 0, look: 0 }); g.globalAlpha = 1; }
    wash('#0c5a3a', .2 * ss(1, 2.6, t));
  }, sh, t); fore(t * 40, 1 - ss(1.2, 2.4, t)); if (t > 3.5) sub('الما ديالكم ولا ديالي!', 'Marrakech... your water is MINE now!', ss(3.5, 3.7, t));
}],
[12.6, 15, (t, a) => { // 3. close-up: she laughs
  light({ x: 9, y: 9, rim: 'rgba(110,255,160,.75)', rx: -5, ry: 4 }); const G = g.createRadialGradient(960, 540, 60, 960, 540, 1200); G.addColorStop(0, '#2e9c5c'); G.addColorStop(.5, '#1d2a52'); G.addColorStop(1, '#12061d'); g.fillStyle = G; g.fillRect(0, 0, W, H);
  speed(960, 500, a, 60, 'rgba(120,255,170,.35)', 620); lit(960, 1100, 1100, () => grp(960, 560 + abs(sin(a * 13)) * 14, sin(a * 3) * .03, 6 + t * .35, () => witchHead(a, { turn: 0, look: 0, mouth: .75 + .35 * sin(a * 26), open: 1, wind: sin(a * 2) * .4 })), { top: 'rgba(40,0,90,.35)', bot: 'rgba(60,255,130,.32)' });
  motes(a * 3, 40, '#6dff9e'); sfx('HA!', 330, 330, 210, -.2, '#5dff96', (t - .15) / 1.6); sfx('HA!', 1600, 420, 250, .16, '#5dff96', (t - .5) / 1.6); sfx('HA!', 400, 830, 180, .12, '#5dff96', (t - .9) / 1.4);
}],
[15, 20, (t, a) => { // 4. the hero against the moon
  light({ x: -11, y: 8, shade: 'rgba(18,6,60,.62)', rim: 'rgba(255,232,180,.9)', rx: 6, ry: -4 });
  cam(960, lerp(620, 500, ss(0, 5, t)), 1.06, 0, () => { g.drawImage(skyL('night'), -520, -20); glow(1145, 320, 760, 'rgba(255,214,150,.75)'); g.fillStyle = '#fff3cf'; g.fill(ell(1145, 330, 330)); for (const [x, y, q] of [[-120, -90, 70], [130, 40, 90], [-90, 140, 44], [170, -140, 34]]) { g.fillStyle = 'rgba(224,170,140,.4)'; g.fill(ell(1145 + x, 330 + y, q)); }
    g.drawImage(cityL('night'), -300, 170); const c = PAL.night; g.fillStyle = c.wall[2]; g.fillRect(560, 812, 1100, 500); g.fillStyle = c.wall[1]; g.fillRect(530, 790, 1160, 30); g.strokeStyle = c.ink; g.lineWidth = 6; g.strokeRect(530, 790, 1160, 30); strokes(560, 830, 1000, 300, 60, 'rgba(255,190,150,.12)', 8);
    H2(1120, 790, .98, HP(t, [[0, POSE.stand], [1.1, POSE.stand], [1.5, { ...POSE.stand, n: [120, -190], ln: .05 }], [4, { ...POSE.stand, n: [126, -196], ln: .05 }]]), a, { wind: 2.75, flap: .24, len: 400, cup: 1, sway: -.8 + sin(a * 3) * .3, bl: -20, mouth: t > 2.7 && t < 4 ? .25 + .25 * sin(a * 17) : 0, lit: { top: 'rgba(255,214,150,.22)', bot: 'rgba(60,20,120,.4)' } }); });
  for (let i = 0; i < 3; i++) { const k = (t - 1.5 - i * .32) / .9; if (k > 0 && k < 1) { g.strokeStyle = `rgba(255,226,130,${1 - k})`; g.lineWidth = 9 * (1 - k); g.stroke(ell(1290, 300, 60 + k * 520)); } }
  sfx('DING!', 1560, 250, 170, .12, '#ffd34a', (t - 1.5) / 1.5); motes(a, 26, '#ffce7a'); if (t > 2.6) sub('ماشي وأنا هنا!', 'Not while I stand here!', ss(2.6, 2.8, t));
}],
[20, 21.7, (t, a) => { // 5. eyes
  light({ rim: 'rgba(255,220,150,.7)' }); wash('#7a1626'); speed(960, 540, a, 90, 'rgba(255,190,80,.55)', 560); g.save(); g.beginPath(); const o = eo(0, .22, t) * 270; g.moveTo(0, 560 - o); g.lineTo(W, 520 - o); g.lineTo(W, 520 + o); g.lineTo(0, 560 + o); g.clip(); wash('#1c2a66'); hlines(a, 40, '#4a74d8', .7);
  lit(960, 900, 700, () => grp(960 + 40 - t * 30, 575, 0, 9.4, () => heroHead(a, { close: 1, turn: .1, look: .5, angry: .9, open: key(t, [[0, .05], [.35, .05], [.5, 1]]), sway: .2 })), { bot: 'rgba(255,120,50,.28)' }); g.restore(); line([[0, 560 - o], [W, 520 - o]], '#fff', 12); line([[0, 560 + o], [W, 520 + o]], '#fff', 12); wash('#fff', 1 - t * 8);
}],
[21.7, 24, (t, a) => { // 6. superhero landing
  light(); const f = Math.pow(clamp(t / .55), 1.8), hit = t - .55;
  cam(960, 560, lerp(1.12, 1.0, eo(.55, .9, t)) + t * .05, hit > 0 ? 0 : -.05, () => { square(60); const y = lerp(260, 990, f);
    if (hit < 0) hlines(a, 0, '#fff'); else { g.strokeStyle = '#2a1030'; for (let i = 0; i < 12; i++) { const A = i / 12 * TAU + .2, k = eo(0, .12, hit); line([[900, 990], [900 + cos(A) * 170 * k, 990 + sin(A) * 42 * k], [900 + cos(A + .14) * (300 + rnd(i) * 160) * k, 990 + sin(A + .1) * (76 + rnd(i) * 30) * k]], '#2a1030', 8, 0); } }
    H2(900, y, 1.04, HP(hit, [[-.1, POSE.jump], [0, POSE.land], [.12, { ...POSE.land, h: [-10, -124] }, eo], [.4, POSE.land], [1.05, POSE.land], [1.4, POSE.guard]]), a, { wind: hit < 0 ? 4.5 : key(hit, [[0, 4.4], [.5, 3], [1.4, 2.8]]), flap: .22, cup: 1, sway: hit < 0 ? 0 : -.5, air: 990 - y });
    dust(900, 1000, hit / 1.1, 900); if (hit < 0) for (let i = 0; i < 24; i++) line([[620 + i * 26, y - 1300 + rnd(i) * 400], [620 + i * 26, y - 560 + rnd(i * 3) * 200]], 'rgba(255,255,255,.6)', 4);
    if (hit > 0) for (let i = 0; i < 16; i++) { const k = hit / .8; if (k < 1) { const s = i % 2 ? 1 : -1, x = 900 + s * (60 + 520 * rnd(i) * k), y2 = 985 - sin(PI * k) * (120 + 260 * rnd(i * 3)), r = 10 + 20 * rnd(i * 7); grp(x, y2, k * 9 * s, 1, () => cel(poly([[-r, -r * .5], [r * .3, -r], [r, r * .2], [-r * .2, r]]), '#8d4a58', { lw: 3, k: .5 })); } }
  }, hit > 0 ? 60 * (1 - eo(0, .5, hit)) : 0, t); fore(60 - t * 30, .95); if (hit > 0 && hit < .09) wash('#fff', .85); sfx('BOOM!', 1500, 380, 230, .14, '#ff8a3a', hit / 1.2);
}],
[24, 31, (t, a) => { // 7. duel, in cuts: dodge / deflect / rooftop run / witch's eyes / punch
  light({ rim: 'rgba(130,255,180,.6)' }); const G5 = ['#17794a', '#46f08c', '#f1ffd8'];
  const orb = (x, y, r, dx, dy) => { for (let j = 7; j > 0; j--) { g.globalAlpha = .07 * (8 - j); g.fillStyle = '#3df07c'; g.fill(ell(x + dx * j, y + dy * j, r * (1 - j * .1))); } g.globalAlpha = 1; magic(x, y, r, a); };
  if (t < 1.62) { // the first curse hits the ground, he flips over it
    const u = clamp((t - 1) / .62), air = sin(PI * u) * 250 * (t > 1), k = (t - .55) / .6; cam(960, 560, 1.12 + t * .02, .02, () => { square(60); const thr = 1 - clamp(abs(t - .5) / .3);
      W2(1500, 950, 1, a, { wind: .7, lean: -.1, turn: -.7, mouth: thr, n: mix([-120, 10], [-204, -60], thr), f: mix([110, -90], [-120, -90], thr), orb: .9, bend: -1 });
      H2(430 + u * 60, 985 - air, 1, t < 1 ? POSE.guard : POSE.jump, a, { wind: 2.7 + u, flap: .22, cup: 1, farCup: 1, sway: -.3, air }); if (k > 0 && k < 1) orb(lerp(1290, 430, k), lerp(560, 960, k * k), 46, 38, -9 - 14 * k); burst(430, 950, (t - 1.15) / .55, 330, G5, 3); }, t > 1.15 ? 34 * (1 - eo(1.15, 1.6, t)) : 0, t); fore(-40, .9); return; }
  if (t < 3.2) { // tight on the hero: three deflections with the brass cups
    const hits = [2.1, 2.58, 3.06], L3 = hits.findLast(q => t > q - .16) ?? 9, d = t - L3, up = L3 === 2.58, n = up ? [150, -238] : [186, -96];
    const pose = { ...POSE.guard, h: [0, -236], n: d < 0 ? mix([-130, -190], n, ei(-.16, 0, d)) : mix(n, [96, -120], ss(.12, .34, d)), f: up ? [60, -60] : [100, -190], ln: up ? .06 : .24 };
    cam(1010 + (t - 1.6) * 34, 610, 1.62, up ? .05 : -.05, () => { square(120, 'night', 5); speed(1500, 560, a, 50, 'rgba(120,255,170,.22)', 420); H2(860 - (d > 0 ? 26 * (1 - eo(0, .3, d)) : 0), 1080, 1.12, pose, a, { wind: 3.05, flap: .2, cup: 1, farCup: 1, sway: d > 0 && d < .2 ? -1.2 : -.4, angry: 1, mouth: d > -.1 && d < .25 ? .5 : 0 });
      hits.forEach((q, i) => { const x = 1085, y = i === 1 ? 560 : 710, k = (t - q + .36) / .36, b = t - q; if (k > 0 && k < 1) orb(lerp(1720, x, k), lerp(500 + i * 60, y, k), 44, 40, -4); if (b > 0) { burst(x + 30, y, b / .42, 190, ['#c4622a', '#ffd34a', '#fff'], i * 7); const e = b / .5; if (e < 1) orb(x + e * 500, y - e * (i === 1 ? 800 : 620), 34, -26, 34); slash(870, 720, 265, i === 1 ? 1.1 : -1.9, i === 1 ? -1.1 : .35, b / .32, 'rgba(255,214,110,.85)'); } }); }, d > 0 ? 26 * (1 - eo(0, .28, d)) : 0, t);
    if (d > 0 && d < .05) wash('#fff', .8); sfx('CLANG!', 520, 250, 170, -.14, '#ffd34a', (t - 2.1) / .75); sfx('CLANG!', 1420, 260, 200, .1, '#ffd34a', (t - 3.06) / .5); return; }
  if (t < 4.3) { // sprint along the medina rooftops, past the moon
    const u = t - 3.2, x = u * 1500; light({ shade: 'rgba(18,6,60,.6)', rim: 'rgba(255,226,170,.9)', x: -11, y: 8 }); cam(960, 560, 1.1, -.045, () => { g.drawImage(skyL('night'), -640 - x * .03, -40); glow(1010 - x * .05, 330, 700, 'rgba(255,214,150,.7)'); g.fillStyle = '#fff3cf'; g.fill(ell(1010 - x * .05, 330, 270)); g.drawImage(cityL('night'), -100 - x * .22, 110); const c = PAL.night;
      for (let i = -1; i < 9; i++) { const X = i * 470 - (x * 1.25 % 470), y = 880 + (i % 2 ? 0 : 0); g.fillStyle = c.wall[2]; g.fillRect(X, y, 474, 500); for (let j = 0; j < 9; j++) { g.fillStyle = c.wall[1]; g.fillRect(X + j * 52, y - 24, 32, 30); } g.fillStyle = c.wall[1]; g.fillRect(X, y, 474, 16); arch(X + 130, y + 190, 60, 130, '#1c0c30'); arch(X + 130, y + 186, 44, 112, c.win); arch(X + 330, y + 190, 60, 130, '#1c0c30'); }
      for (let i = 4; i > 0; i--) { g.globalAlpha = .15; grp(840 - i * 80, 862, 0, .95, () => hero(run(a - i * .035), a - i * .035, { wind: 3.1, flap: .2, cup: 1 })); g.globalAlpha = 1; }
      H2(840 + u * 60, 862, .95, run(a * 1.1), a, { wind: 3.12, flap: .26, len: 440, cup: 1, sway: -1.1, angry: 1, lit: { top: 'rgba(255,214,150,.2)', bot: 'rgba(50,20,120,.4)' } }); if (u > .1) dust(700, 868, (u * 2.4) % 1, 160); }, 7, t); hlines(a, 40, '#fff', .45); return; }
  if (t < 4.62) { const u = t - 4.3; light({ x: 9, y: 9, rim: 'rgba(255,190,120,.9)' }); wash('#22104a'); speed(960, 540, a, 90, 'rgba(120,255,170,.5)', 520); lit(960, 1000, 900, () => grp(960, 560, 0, 9.4 + u, () => witchHead(a, { turn: -.2, look: -.6, open: lerp(.6, 1.5, eo(0, .15, u)), angry: .1, mouth: 1.25, wind: .5 })), { bot: 'rgba(255,150,60,.3)' }); return; } // she sees him too late
  const hit = t - 4.95, wx = 1430 + eo(0, .5, hit) * 330 + max(0, hit) * 12, leap = hit < 0 ? 170 : 170 * (1 - ei(.5, .8, hit)); // the punch
  cam(key(t, [[4.62, 1130], [4.95, 1230], [5.6, 1300], [7, 1330]]), key(t, [[4.62, 520], [5.8, 600]]), key(t, [[4.62, 1.62], [4.95, 1.75], [5.05, 1.45, eo], [7, 1.2]]), hit < 0 ? -.09 : lerp(.05, 0, ss(0, .8, hit)), () => { square(330, 'night', hit < .6 ? 4 : 0);
    if (hit < 0) speed(1300, 520, a, 70, 'rgba(255,255,255,.35)', 380);
    W2(wx, 950, 1, a, { wind: hit > 0 ? 1.5 : .6, turn: -.7, lean: hit > 0 ? .42 * (1 - ss(.7, 1.5, hit)) : -.05, hd: hit > 0 ? .3 * (1 - ss(.5, 1.3, hit)) : 0, mouth: hit > 0 && hit < 1.1 ? 1 : .4, open: hit > 0 && hit < .8 ? .25 : 1.2, n: hit > 0 && hit < 1.1 ? [-190, -150] : [-130, -50], f: hit > 0 && hit < 1.1 ? [120, -190] : [120, -60], bend: hit > 0 && hit < 1.1 ? 1 : -1 });
 slash(1180, 640, 300, -2.6, .1, (t - 4.86) / .4, 'rgba(255,214,110,.9)');
    H2(lerp(960, 1180, ei(4.62, 4.95, t)) + eo(0, .5, hit) * 40, 985 - leap, 1, key(t, [[4.62, POSE.wind], [4.8, POSE.wind], [4.95, POSE.swing, ei], [5.55, POSE.swing], [6.2, POSE.guard]]), a, { wind: 3.1, flap: .22, cup: 1, farCup: 1, sway: -1, angry: 1, mouth: t < 5.4 ? 1 : 0, air: leap }); burst(1440, 600, hit / .7, 330, ['#d8431e', '#ffb02e', '#fff6c8'], 5); }, hit > 0 ? 52 * (1 - eo(0, .6, hit)) : 4, t);
  if (hit > 0 && hit < .085) { wash('#fff'); speed(1100, 560, a, 80, '#140a1e', 260); } sfx('KRAK!', 520, 300, 250, -.1, '#ff7a2c', hit / 1.1);
}],
[31, 35.6, (t, a) => { // 8. the sandstorm curse
  light({ rim: 'rgba(110,255,160,.7)' }); const hit = t - 2.3;
  if (t < 1.05) { cam(960, 420 - t * 40, 2.0 + t * .12, .06, () => { square(260, 'night', 5); wash('#0a3d34', .4); speed(960, 420, a, 44, 'rgba(120,255,170,.3)', 360); W2(960, 1010, 1.12, a, { wind: .5, turn: 0, look: 0, mouth: .7 + .3 * sin(a * 20), orb: 1 + t, n: mix([-120, 30], [-150, -160], eo(.1, .8, t)), f: mix([120, 30], [150, -160], eo(.1, .8, t)) }); }, 12, t); motes(a * 3, 60, '#6dff9e'); return; } // low angle: she calls the storm
  cam(key(t, [[0, 1220], [1.6, 1180], [2.3, 900], [4.6, 760]]), key(t, [[0, 480], [2.3, 560], [4.6, 640]]), key(t, [[0, 1.25], [1.7, 1.12], [2.3, 1], [4.6, 1.22]]), -.03, () => {
    square(100); wash('#0a3d34', .36);
    for (let i = 0; i < 44; i++) { const k = (t * .7 + rnd(i)) % 1, A = k * 9 + i, R = 90 + k * 330; g.globalAlpha = .5 * sin(PI * k) * ss(0, .7, t); g.fillStyle = i % 3 ? '#b98a4e' : '#2aa05e'; g.fill(ell(1480 + cos(A) * R, 940 - k * 900, 50 + 50 * k, 20 + 14 * k)); } g.globalAlpha = 1;
    W2(1480, 860 + sin(a * 4) * 14, 1.05, a, { wind: .4, turn: -.4, mouth: .8 + .2 * sin(a * 20), lean: hit > -.3 ? -.16 : .06, orb: 1 + ss(0, 1.6, t) * .8, bend: t < 1.9 ? 1 : -1, n: key(t, [[0, [-140, 0]], [.8, [-150, -176]], [1.8, [-150, -176]], [2.05, [-200, -40], ei]]), f: key(t, [[0, [140, 0]], [.8, [150, -176]], [1.8, [150, -176]], [2.05, [-150, -80], ei]]) });
    // giant sand scorpion-tail wave
    const k = ei(1.9, 2.35, t), fade = 1 - ss(2.7, 3.4, t); if (k > 0 && fade > 0) { g.globalAlpha = fade; for (let j = 0; j < 3; j++) { const pts = []; const hx = lerp(1300, 430, k); for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([lerp(1330, hx, u), 640 + j * 62 + sin(u * 8 - a * 14 + j) * 50 * (1 - u * .3) + u * 130]); } line(pts, '#0d3b2a', 128 - j * 20); line(pts, ['#c79a55', '#e2bd74', '#a87840'][j], 104 - j * 20); line(pts, 'rgba(93,255,150,.75)', 14); } magic(lerp(1330, 450, k), 790, 90, a); g.globalAlpha = 1; }
    H2(key(t, [[0, 520], [2.3, 520], [2.85, 250, eo], [5, 250]]) + 230, key(t, [[0, 985], [2.3, 985], [2.5, 860, eo], [2.85, 985, ei]]), 1, key(t, [[0, POSE.guard], [2.28, POSE.guard], [2.4, POSE.hit, eo], [2.7, POSE.hit], [2.95, POSE.down]]), a, { len: t < 2.9 ? 390 : 300, wind: t < 2.9 ? 3.1 : 2.85, flap: t < 2.9 ? .25 : .07, sway: -.6, mouth: hit > 0 && hit < .6 ? 1 : 0, open: hit > 0 ? (t > 3.4 ? .35 : .1) : 1, angry: .7, cup: t < 2.3 });
    for (let i = 0; i < 4; i++) if (hit > 0) { const q = clamp(hit / (.8 + i * .1)); brass(740 + (i - 1.2) * 170 * q, 880 - sin(PI * min(1, q * 1.02)) * (260 + i * 60) + 118 * q, 24); }
    dust(520, 1000, (t - 2.85) / 1.2, 460); burst(740, 780, hit / .5, 440, ['#1d8a50', '#5dff96', '#fff'], 3);
  }, 10 * ss(0, 1.6, t) * (t < 2.3) + (hit > 0 ? 60 * (1 - eo(0, .7, hit)) : 0), t);
  if (hit > 0 && hit < .085) { wash('#0b0312'); speed(900, 600, a, 80, '#5dff96', 240); } sfx('FWOOSH!', 760, 300, 210, -.1, '#5dff96', (t - 1.95) / 1.1); motes(a * 3, 50, '#d9b06a');
}],
[35.6, 40.8, (t, a) => { // 9. a child brings the last bowl of water
  light({ rim: 'rgba(150,215,255,.75)' });
  const blue = { top: 'rgba(80,110,255,.22)', bot: 'rgba(70,180,255,.34)' };
  if (t > 1.45 && t < 2.9) cam(960, 540, 1 + t * .02, 0, () => { square(300, 'night', 8); wash('#0a1440', .45); lit(980, 1080, 900, () => { grp(1010, 480, sin(a * 2) * .02, 5.6, () => kidHead(a, { turn: -.5, open: t > 2.1 && t < 2.2 ? .1 : 1.2, mouth: .3 + .25 * sin(a * 14) })); cel(sp([[700, 1200], [760, 800], [900, 730], [1130, 730], [1270, 800], [1330, 1200]]), '#e9d9b6', { lw: 9 }); cel(sp([[520, 880], [1040, 880], [980, 1060], [600, 1060]]), '#e6a52e', { lw: 9, k: 2.4 }); g.fillStyle = '#7fe0ff'; g.fill(ell(780, 884, 240, 34)); for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.stroke(ell(780, 884, 60 + ((t * 80 + i * 60) % 180), (60 + ((t * 80 + i * 60) % 180)) * .14)); } }, blue); glow(780, 870, 520, 'rgba(80,190,255,.6)'); }); // close on the child and the bowl
  else if (t > 2.9) cam(960, 540, 1.02 + (t - 2.9) * .03, 0, () => { square(-160, 'night', 8); wash('#0a1440', .45); lit(960, 1000, 900, () => { cel(sp([[380, 1300], [470, 960], [760, 850], [1160, 850], [1450, 960], [1540, 1300]]), '#1177a8', { lw: 9 }); grp(960, 560, .03, 5.4, () => heroHead(a, { turn: .5, look: .7, angry: lerp(.35, .8, ss(1.2, 1.9, t - 2.9)), open: t > 3.5 && t < 3.6 ? .08 : 1, mouth: t < 4.7 ? .28 + .28 * sin(a * 15) : 0, sway: .1 })); for (const [x, y] of [[800, 640], [820, 670]]) line([[x, y], [x + 60, y - 22]], '#8d2a2a', 7); }, blue); glow(1250, 1000, 700, 'rgba(80,190,255,.5)'); }); // close on the hero
  else cam(960, 690, 1.18 + t * .025, 0, () => { square(-60); wash('#0a1440', .42); glow(1040, 700, 640, 'rgba(70,150,255,.35)');
    const kx = lerp(1500, 1190, eo(.1, 1.3, t)); H2(790, 990, 1.12, key(t, [[0, POSE.down], [1.2, POSE.down], [2, { ...POSE.kneel, hd: .1 }]]), a, { wind: 2.85, len: 300, flap: .06, open: key(t, [[0, .4], [1.5, .4], [1.9, 1]]), angry: key(t, [[1.2, .6], [2, .1]]), mouth: t > 3.1 && t < 4.7 ? .25 + .25 * sin(a * 15) : 0, look: .7, lit: blue });
    shadow(kx, 994, 90); grp(kx, 990 - (t < 1.3 ? abs(sin(a * 12)) * 14 : 0), 0, -1.08, () => kid(a, { bowl: 1, hand: [82, -152], turn: .5, mouth: t > 1.3 && t < 2.6 ? .3 + .2 * sin(a * 14) : .02 }), 1.08); });
  motes(a, 34, '#8fe6ff'); if (t > 1.3 && t < 2.8) sub('شرب أ عمي...', 'Drink, uncle... it is our last bowl.', ss(1.3, 1.5, t)); if (t > 3) sub('الما ما كيتباعش، الما كيتقسم.', 'Water is not for selling. Water is for sharing.', ss(3, 3.2, t));
}],
[40.8, 44, (t, a) => { // 10. power-up
  light({ x: 8, y: -10, rim: 'rgba(170,240,255,.95)', rx: -6, ry: -3 }); const k = ss(.2, 1, t);
  if (t < 1.75) { cam(960, 560, 1.1 + t * .16, 0, () => { square(-40); wash('#081046', .55); g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(80,190,255,.35)'; g.fill(poly([[960 - 210, 1000], [960 - 330, -300], [960 + 330, -300], [960 + 210, 1000]])); g.fillStyle = 'rgba(210,248,255,.35)'; g.fill(poly([[960 - 110, 1000], [960 - 180, -300], [960 + 180, -300], [960 + 110, 1000]])); g.restore();
    for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(150,235,255,${.8 * k})`; g.lineWidth = 12 - i * 2; g.stroke(ell(960, 990, (150 + ((t * 420 + i * 150) % 600)), (36 + ((t * 100 + i * 36) % 146)))); }
    H2(960, 985, 1.05, key(t, [[0, POSE.kneel], [.3, POSE.kneel], [.8, POSE.power, eo]]), a, { wind: key(t, [[0, 2], [.8, 4.2]]), flap: .22, aura: k, power: t > .5 ? 1 : 0, col: '#1b9be0', mouth: k * .8, angry: 1, sway: sin(a * 20) * .6, farCup: 1, cup: 1, cupGlow: k, lit: { top: 'rgba(120,200,255,.25)', bot: 'rgba(70,190,255,.4)' } });
    for (let i = 0; i < 40; i++) { const q = (t * 1.1 + rnd(i)) % 1; g.fillStyle = i % 2 ? '#8fe6ff' : '#fff'; g.globalAlpha = k * (1 - q); g.fill(ell(960 + (rnd(i * 3) - .5) * 900, 1000 - q * 900, 4 + rnd(i * 5) * 9)); } g.globalAlpha = 1; }, 16 * k, t); }
  else { const u = t - 1.75; wash('#0d3fae'); speed(960, 540, a, 110, 'rgba(160,235,255,.75)', 480); lit(960, 1050, 1000, () => grp(960, 610, sin(a * 30) * .008, 6.2 + u * .7, () => heroHead(a, { turn: .15, look: .2, power: 1, angry: 1, mouth: .55 + .55 * ss(.2, .5, u), sway: sin(a * 18) * .7 })), { bot: 'rgba(60,180,255,.4)' }); sub('تنين الأطلس!', 'DRAGON OF THE ATLAS!!'); wash('#fff', 1 - u * 7); }
}],
[44, 50.6, (t, a) => { // 11. water dragon against the green curse
  const brk = 3.5, win = t - brk, end = t - 4.35; light({ rim: 'rgba(170,240,255,.85)', x: 9, y: -8, rx: -5 });
  const cx = key(t, [[0, 640], [.5, 660], [1.4, 960], [3.4, 960], [4.2, 1240], [5, 1520], [6.6, 1560]]);
  cam(cx, 540, key(t, [[0, 1.22], [1.4, .98], [3.4, 1.1], [4.2, 1.1], [5, 1.42], [6.6, 1.6]]), sin(t * 9) * .006, () => {
    square(min(cx - 900, 160)); wash('#070b3a', .5); const mid = win < 0 ? 960 + sin(t * 5) * 60 - ss(1.4, 2.4, t) * 110 + ss(2.6, 3.5, t) * 150 : lerp(1060, 2350, ei(0, .85, win));
    const dead = clamp((end - .1) / 1.7);
    if (dead < 1) { g.save(); g.globalAlpha = 1 - ss(.45, 1, dead); W2(1600, 930, 1.05, a, { wind: 1.1, turn: -.7, lean: win > 0 ? .3 : -.18, mouth: win > 0 ? 1 : .7, open: win > 0 ? 1.3 : 1, n: win > 0 ? [-140, -150] : [-204, -50], f: win > 0 ? [150, -150] : [-160, -80], bend: win > 0 ? 1 : -1, pow: 1.4, orb: win > .7 ? 0 : 1.3 }); g.restore(); }
    if (end > 0) for (let i = 0; i < 130; i++) { const k = clamp((end - rnd(i) * .9) / 1.4); if (k > 0 && k < 1) { g.fillStyle = ['#d9ab62', '#f0cd8a', '#6b3a8c'][i % 3]; g.globalAlpha = 1 - k; g.fill(ell(1600 + (rnd(i * 3) - .5) * 240 + k * (500 * rnd(i * 5) + 120), 930 - rnd(i * 7) * 560 - sin(k * 3) * 150, 5 + 13 * rnd(i * 9))); } } g.globalAlpha = 1;
    // green beam
    if (win < .5 && t > .8) { const s = lerp(1330, mid + 70, eo(.8, 1.4, t)), e = 1 - clamp(win / .5); for (const [w, c] of [[170, 'rgba(20,110,60,.65)'], [118, '#1fae5c'], [66, '#7dffa8'], [26, '#f3ffe6']]) { const p = []; for (let i = 0; i <= 14; i++) p.push([lerp(1400, max(s, 0), i / 14), 560 + sin(i * 1.6 + a * 26) * 13]); line(p, c, w * e * (1 + .12 * sin(a * 40))); } }
    const nh = [560, 640]; H2(330, 990, 1.05, key(t, [[0, POSE.wind], [.35, POSE.wind], [.55, POSE.cast, ei], [6, POSE.cast]]), a, { wind: 3, flap: .24, col: '#1b9be0', aura: .8 * (1 - ss(4.6, 5.4, t)), power: 1, angry: 1, mouth: t > .4 && t < 4.4 ? 1 : 0, cup: 1, farCup: 1, cupGlow: 1, sway: -.9, lit: { top: 'rgba(90,170,255,.3)', bot: 'rgba(50,120,255,.38)' } });
    const s1 = t < .5 ? 0 : win < 0 ? eo(.5, 1.4, t) : 1; if (s1 > 0 && end < .55) { const w = clamp(win / .5), hx = mid - 210 + w * 80, rear = [nh, [690, 420], [500, 210], [560, 40], [800, 60], [hx - 190, 330], [hx, 520]], fly = [nh, [lerp(560, hx, .2), 470], [lerp(560, hx, .4), 400], [lerp(560, hx, .6), 640], [lerp(560, hx, .75), 690], [lerp(560, hx, .88), 580], [hx, 560]];
      const path = mix(rear, fly, ss(0, 1, w)); g.save(); g.globalAlpha = 1 - ss(.25, .55, end); dragon(s => { const p = along(path, s * s1); return [p[0] + sin(s * 8 - a * 8) * 16 * (1 - s), p[1] + cos(s * 10 - a * 9) * 22 * sin(PI * s)]; }, 0, 1, a, 1.12 * lerp(.55, 1, s1)); g.restore(); }
    if (t > 1.35 && win < 0) { glow(mid, 560, 420 + 60 * sin(a * 40), 'rgba(220,255,240,1)'); g.fillStyle = '#fff'; g.fill(sp([...Array(20)].map((_, i) => { const A = i / 20 * TAU, r = (i % 2 ? 190 : 80) * (1 + .3 * rnd(i + floor(a * 24))); return [mid + cos(A) * r, 560 + sin(A) * r]; }), true, .1)); for (let i = 0; i < 24; i++) { const k = (a * 3 + rnd(i)) % 1, A = rnd(i * 3) * TAU; line([[mid + cos(A) * k * 420, 560 + sin(A) * k * 420], [mid + cos(A) * (k * 420 + 46), 560 + sin(A) * (k * 420 + 46)]], i % 2 ? '#8fe6ff' : '#8dffb4', 7 * (1 - k)); } }
    burst(1600, 640, end / .9, 900, ['#1668e0', '#7fe0ff', '#fff'], 4);
  }, t > 1.35 && win < 0 ? 24 : end > 0 ? 80 * (1 - eo(0, .8, end)) : 6, t);
  if (t > 1.35 && win < 0) speed(960, 540, a, 60, 'rgba(255,255,255,.45)', 700); if (end > -.02 && end < .07) { wash('#fff'); speed(1200, 540, a, 90, '#0a2a7a', 200); } else if (end > 0) wash('#eafcff', 1 - (end - .07) * 1.7);
  if (t > 2.05 && t < 3.0) { // split screen: both giving everything
    const u = t - 2.05, o = eo(0, .14, u); const half = (P, bg, sp1, d) => { g.save(); g.beginPath(); P.forEach(p => g.lineTo(...p)); g.clip(); wash(bg); hlines(a, 50, sp1, .7, d); return () => g.restore(); };
    let end1 = half([[0, 0], [1060, 0], [860, 1080], [0, 1080]], '#0d3fae', '#8fe6ff', -1); light({ x: -10, y: -8, rim: 'rgba(200,245,255,.95)' }); lit(480, 1050, 1000, () => grp(470 - (1 - o) * 900 + sin(a * 40) * 5, 600, -.05, 5.6, () => heroHead(a, { turn: .7, look: .7, power: 1, angry: 1, mouth: .9 + .15 * sin(a * 30), sway: -1 })), { bot: 'rgba(60,180,255,.4)' }); end1();
    end1 = half([[1060, 0], [1920, 0], [1920, 1080], [860, 1080]], '#0c4a34', '#7dffa8', 1); light({ x: 10, y: -8, rim: 'rgba(170,255,200,.95)', rx: -5 }); lit(1450, 1050, 1000, () => grp(1460 + (1 - o) * 900 - sin(a * 40) * 5, 580, .05, 5.6, () => witchHead(a, { turn: -.7, look: -.7, mouth: .9 + .2 * sin(a * 26), wind: 1.2 })), { bot: 'rgba(60,255,130,.36)' }); end1(); line([[1060, 0], [860, 1080]], '#fff', 16); if (u < .06) wash('#fff', .8); }
  if (t > 5.7) wash('#ffe9c4', ss(5.7, 6.5, t));
  sfx('ROAAAR!', 780, 230, 230, -.08, '#7fe0ff', (t - .75) / 1.5); sfx('SPLASH!', 960, 330, 290, .06, '#7fe0ff', (end - .25) / 1.3);
}],
[50.6, 56.4, (t, a) => { // 12. dawn, water for everyone
  light({ x: -8, y: -8, shade: 'rgba(110,40,100,.32)', rim: 'rgba(255,240,190,.8)' });
  const day = { top: 'rgba(255,240,200,.16)', bot: 'rgba(255,140,90,.18)' };
  if (t > 2.7 && t < 4.1) { cam(960, 540, 1.02 + (t - 2.7) * .03, 0, () => { square(-200, 'dawn', 8); glow(960, 200, 1000, 'rgba(255,220,150,.5)'); lit(960, 1000, 900, () => { cel(sp([[600, 1300], [680, 930], [840, 850], [1080, 850], [1240, 930], [1320, 1300]]), '#e9d9b6', { lw: 9 }); for (const x of [720, 860, 1060, 1200]) line([[x, 900], [x - 10, 1200]], '#2f6d9a', 16); grp(960, 520 - abs(sin(a * 9)) * 26, sin(a * 5) * .05, 6, () => kidHead(a, { open: .05, mouth: .5 + .15 * sin(a * 12) })); }, day); for (let i = 0; i < 34; i++) { const k = (a * .7 + rnd(i)) % 1, x = rnd(i * 3) * W, y = k * 1200 - 60, r = 6 + rnd(i * 5) * 12; g.fillStyle = '#7fd4ff'; g.fill(sp([[x, y - r * 2.2], [x, y - r * 2.2], [x + r, y], [x, y + r], [x - r, y]])); g.fillStyle = '#fff'; g.fill(ell(x - r * .3, y, r * .25)); } }); sub('بالصحة والراحة!', 'To your health, Marrakech!'); return; }
  cam(960, lerp(500, 570, eo(0, 3, t)), 1.02 + t * .02, 0, () => { square(-30, 'dawn'); fountain(1270, 930, .95, 1, a);
    ['#d8a24a', '#b8566a', '#4d8f9c', '#7d6bb0', '#5f9a5c'].forEach((c, i) => { const x = [250, 380, 1530, 1650, 1770][i]; person(x, 940 + (i % 2) * 24 - abs(sin(a * 6 + i)) * 18, x < 900 ? 1 : -1, c, a, 0); });
    H2(690, 1000, 1, key(t, [[0, POSE.stand], [.5, POSE.stand], [1.3, POSE.offer]]), a, { wind: 2.35, flap: .1, cup: 1, open: t > 1.4 ? .08 : 1, angry: 0, mouth: t > 1.3 ? .22 : 0, cupGlow: .15, sway: .1, lit: day });
    shadow(1010, 1006, 80, .35);
    grp(1010, 1004 - (t > 2 ? abs(sin(a * 9)) * 26 : 0), 0, -.95, () => kid(a, { hand: [66, -170], turn: .4, mouth: .5, open: t > 2 ? .05 : 1.1 }), .95);
    for (let i = 0; i < 50; i++) { const k = (a * .5 + rnd(i)) % 1; g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(ell(rnd(i * 3) * 2200 - 100, k * 1100, 3, 8)); } });
  g.save(); g.lineWidth = 16; ['#ff7a6a', '#ffc55a', '#fff39a', '#8ee08a', '#7ac8ff', '#b79aff'].forEach((c, i) => { g.strokeStyle = c; g.globalAlpha = .3 * ss(.5, 2, t); g.beginPath(); g.arc(960, 1120, 980 - i * 16, PI, TAU); g.stroke(); }); g.restore();
  if (t > 1.5) sub('بالصحة والراحة!', 'To your health, Marrakech!', ss(1.5, 1.7, t) * (1 - ss(5.2, 5.6, t))); wash('#fff', 1 - ss(0, .8, t)); 
}],
[56.4, 60, (t, a) => { // 13. end card
  light(); cam(960, 540, 1.04 + t * .01, 0, () => { g.drawImage(skyL('dawn'), -300, -100); g.drawImage(cityL('dawn'), -500, 40); const c = PAL.dawn; g.fillStyle = c.wall[1]; g.fillRect(-100, 900, 2200, 400); g.fillStyle = c.wall[0]; g.fillRect(-100, 880, 2200, 30); g.strokeStyle = c.ink; g.lineWidth = 6; g.strokeRect(-100, 880, 2200, 30); lit(1440, 880, 660, () => grp(1440, 880, 0, -1, () => hero({ ...POSE.stand, f: [92, -26], n: [-92, -24] }, a, { wind: 2.6, flap: .2, len: 390, sway: -.5, bl: -14 }), 1), { top: 'rgba(255,240,200,.18)', bot: 'rgba(255,140,90,.2)' }); });
  const k = eo(.5, .9, t); grp(720, 480, -.03, lerp(1.7, 1, k), () => { g.globalAlpha = k; g.textAlign = 'center'; g.lineJoin = 'round'; g.direction = 'rtl'; g.font = '190px Kufi'; g.lineWidth = 34; g.strokeStyle = '#4a1f36'; g.strokeText('النهاية', 0, 0); g.fillStyle = '#fff'; g.fillText('النهاية', 0, 0); g.direction = 'ltr'; g.font = '130px Bang'; g.lineWidth = 26; g.strokeText('THE END', 0, 170); g.fillStyle = '#ffd34a'; g.fillText('THE END', 0, 170); });
  g.globalAlpha = 1; wash('#1c0c30', ss(2.8, 3.5, t));
}],
];
window.TOTAL = shots.at(-1)[1];
const small = document.createElement('canvas'); small.width = 320; small.height = 180; const sg = small.getContext('2d');
window.renderAt = t => {
  const s = shots.find(s => t < s[1] - 1e-6) || shots.at(-1); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.save(); s[2](t - s[0], on2(t)); g.restore();
  // bloom + vignette
  sg.globalCompositeOperation = 'copy'; sg.filter = 'brightness(.82) contrast(1.9) blur(6px)'; sg.drawImage(g.canvas, 0, 0, 320, 180); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .24; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, H); g.restore();
  const V = g.createRadialGradient(W / 2, H / 2, 620, W / 2, H / 2, 1200); V.addColorStop(0, 'rgba(10,2,30,0)'); V.addColorStop(1, 'rgba(10,2,30,.5)'); g.fillStyle = V; g.fillRect(0, 0, W, H);
};
Promise.all(['120px Kufi', '120px Bang', '600 40px Inter'].map(f => document.fonts.load(f, 'Aا'))).then(() => { window.ready = true; });
