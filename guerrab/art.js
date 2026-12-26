// Drawing library: cel-shaded shapes, characters, Marrakech backgrounds, effects.
// Everything is a pure function of time, so any frame can be rendered on its own.
const W = 1920, H = 1080, TAU = Math.PI * 2;
let g = document.getElementById('c').getContext('2d');
const { sin, cos, PI, abs, min, max, floor, hypot, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const eo = (a, b, t) => 1 - Math.pow(1 - clamp((t - a) / (b - a)), 3);
const ei = (a, b, t) => Math.pow(clamp((t - a) / (b - a)), 3);
const rnd = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const wob = (t, s = 0) => sin(t * 1.7 + s) * .6 + sin(t * 2.9 + s * 2.3) * .4;
const mix = (a, b, k) => typeof a === 'number' ? lerp(a, b, k) : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k))
  : Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n], k)]));
// keyed values: [[time, value, easeFn?], ...]
function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return mix(ks[i - 1][1], ks[i][1], (ks[i][2] || ss)(ks[i - 1][0], ks[i][0], t));
  return ks.at(-1)[1];
}
const grp = (x, y, r, s, f, sy = Math.abs(s)) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, sy); f(); g.restore(); };

// ---------- shapes
function sp(p, closed = true, k = 1) { // Catmull-Rom spline through points; a repeated point makes a corner
  const P = new Path2D(), n = p.length, q = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  P.moveTo(...p[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
    P.bezierCurveTo(b[0] + (c[0] - a[0]) / 6 * k, b[1] + (c[1] - a[1]) / 6 * k, c[0] - (d[0] - b[0]) / 6 * k, c[1] - (d[1] - b[1]) / 6 * k, c[0], c[1]);
  }
  if (closed) P.closePath(); return P;
}
const poly = p => sp(p, true, 0);
const ell = (x, y, a, b = a, r = 0) => { const P = new Path2D(); P.ellipse(x, y, a, b, r, 0, TAU); return P; };
const L = { x: -9, y: -10, shade: 'rgba(24,8,64,.45)', rim: 'rgba(170,205,255,.55)', ink: '#140a1e', rx: 5, ry: -3 };
function cel(P, col, o = {}) {
  const lw = o.lw ?? 4, k = o.k ?? 1;
  if (lw) { g.strokeStyle = o.ink || L.ink; g.lineWidth = lw * 1.9; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(P); } // ink goes under the paint, so folds stay clean
  g.fillStyle = col; g.fill(P);
  if (o.shade !== 0) {
    const at = (dx, dy) => { const Q = new Path2D(); Q.addPath(P, new DOMMatrix([1, 0, 0, 1, dx * k, dy * k])); return Q; }, all = c => { g.fillStyle = c; g.fillRect(-3000, -3000, 6000, 6000); };
    g.save(); g.clip(P); if (o.rim !== 0) { all(L.rim); g.clip(at(-L.rx, -L.ry)); all(col); }
    all(L.shade); g.clip(at(L.x, L.y)); all(col);
    g.restore();
  }
}
function line(p, col, lw, k = 1) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.stroke(sp(p, false, k)); }
function glow(x, y, r, col, a = 1) {
  const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, col); G.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a; g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
function ik(a, t, l1, l2, bend) {
  let dx = t[0] - a[0], dy = t[1] - a[1], d = hypot(dx, dy), m = (l1 + l2) * .998;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; } d = max(d, abs(l1 - l2) + 4);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), b = atan2(dy, dx) + A * bend;
  return [[a[0] + cos(b) * l1, a[1] + sin(b) * l1], [a[0] + dx, a[1] + dy]];
}
function limb(a, b, c, r) { // tapered two-bone limb outline
  const n = (p, q) => { const d = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; };
  const n1 = n(a, b), n2 = n(b, c), nm = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2];
  const off = (p, m, s) => [p[0] + m[0] * s, p[1] + m[1] * s], md = (p, q, k) => mix(p, q, k);
  return sp([off(a, n1, r[0]), off(md(a, b, .5), n1, r[1]), off(b, nm, r[2]), off(md(b, c, .5), n2, r[3]), off(c, n2, r[4]), off(c, n2, r[4]),
    off(c, n2, -r[4]), off(c, n2, -r[4]), off(md(b, c, .5), n2, -r[3]), off(b, nm, -r[2]), off(md(a, b, .5), n1, -r[1]), off(a, n1, -r[0])]);
}

// ---------- faces (units: head is about 100 tall, eyes at y=0)
function eye(x, y, w, h, s, o) {
  const op = o.open ?? 1, a = o.angry ?? .5, X = k => x + s * w * k;
  if (op < .12) { line([[X(-.5), y + 2], [x, y + 5], [X(.55), y]], '#140a1e', 3.4); return; }
  const top = [[X(-.5), y + h * .12], [X(-.22), y - h * (.42 - a * .22) * op], [X(.18), y - h * .55 * op], [X(.56), y - h * .26 * op]];
  const P = sp([...top, [X(.3), y + h * .36 * op], [X(-.15), y + h * .42 * op]]);
  g.fillStyle = o.white || '#fff'; g.fill(P); g.save(); g.clip(P);
  const ix = x + (o.look || 0) * w * .2 - s * w * .03, iy = y - h * .04;
  g.fillStyle = o.iris; g.fill(ell(ix, iy, w * .25, h * .5));
  g.fillStyle = o.iris2; g.fill(ell(ix, iy + h * .2, w * .19, h * .24));
  g.fillStyle = '#10060f'; g.fill(o.slit ? ell(ix, iy, w * .05, h * .4) : ell(ix, iy - h * .05, w * .12, h * .24));
  g.fillStyle = 'rgba(20,5,50,.35)'; g.fillRect(x - w, y - h * .8, 2 * w, h * .52);
  g.fillStyle = '#fff'; g.fill(ell(ix - w * .09, iy - h * .16, w * .075, h * .12)); g.fill(ell(ix + w * .1, iy + h * .16, w * .035, h * .06));
  g.restore();
  g.fillStyle = '#140a1e';
  g.fill(sp([...top, [X(.74), y - h * .42 * op], [X(.74), y - h * .42 * op], [X(.2), y - h * .75 * op], [X(-.24), y - h * (.6 - a * .22) * op], [X(-.56), y + h * .06]]));
  line([[X(-.1), y + h * .46 * op], [X(.32), y + h * .4 * op]], 'rgba(20,10,30,.8)', 1.4);
  if (o.glow) glow(ix, iy, w * 1.5, o.glow, .75);
}
function mouth(x, y, w, open, teeth) {
  if (open < .08) { line([[x - w * .5, y + (teeth ? -4 : 0)], [x, y + 2], [x + w * .5, y - 3]], '#2a0d14', 2.6); return; }
  const h = 20 * open, P = sp([[x - w * .55, y - 3], [x - w * .55, y - 3], [x, y - 1], [x + w * .55, y - 3], [x + w * .55, y - 3], [x + w * .28, y + h], [x - w * .28, y + h]]);
  g.fillStyle = '#4a0f1a'; g.fill(P); g.save(); g.clip(P); g.fillStyle = '#c2434d'; g.fill(ell(x, y + h, w * .3, h * .4));
  g.fillStyle = '#fff'; g.fillRect(x - w, y - 6, 2 * w, 5 + h * .3);
  if (teeth) { g.beginPath(); for (const k of [-.36, .36]) { g.moveTo(x + (k - .1) * w, y); g.lineTo(x + k * w, y + h * .6 + 4); g.lineTo(x + (k + .1) * w, y); } g.fill(); }
  g.restore(); g.strokeStyle = '#2a0d14'; g.lineWidth = 2.4; g.stroke(P);
}
function heroHead(t, o = {}) {
  const T = (o.turn ?? .5) * 9, skin = '#c98a5c';
  cel(sp([[-26, 20], [-24, 66], [24, 66], [26, 20]]), '#b37548', { lw: 3 });
  cel(sp([[-46, -26], [-46, 16], [-34, 30], [30, 26], [42, 14], [42, -28], [0, -58]]), '#1b1219', { lw: 3 });
  cel(sp([[-40, -4], [-47, -8], [-47, 10], [-38, 16]]), skin, { lw: 3, k: .4 });
  cel(sp([[-38, -32], [-39, 6], [-31, 33], [-9 + T * .4, 54], [12 + T * .4, 54], [32, 32], [39, 6], [38, -32], [0, -54]]), skin, { lw: 3.4, k: .8 });
  // beard + moustache
  g.fillStyle = '#1b1219';
  g.fill(sp([[-39, 0], [-34, 16], [-20 + T * .5, 25], [-9 + T, 20], [T, 23], [9 + T, 20], [22 + T * .5, 25], [35, 16], [39, 0], [38, 20], [30, 40], [10 + T * .4, 63], [-10 + T * .4, 63], [-31, 40], [-39, 20]]));
  g.fillStyle = skin; g.fill(ell(T, 31.5, 12, 5.5)); mouth(T, 31, 24, o.mouth || 0);
  line([[-18, 48], [-10 + T * .4, 57]], 'rgba(110,90,130,.7)', 2); line([[-30, 26], [-24, 38]], 'rgba(110,90,130,.6)', 2);
  // nose
  g.fillStyle = 'rgba(70,20,50,.35)'; g.fill(poly([[T + 1, 0], [T + 9, 15], [T - 3, 18]])); line([[T + 5, 6], [T + 9, 15], [T + 2, 18]], '#5c2c20', 2, .5);
  const E = { open: o.open, angry: o.angry ?? .6, iris: o.power ? '#29b6ff' : '#7a4a1c', iris2: o.power ? '#d5f6ff' : '#d08a3a', look: o.look ?? .4, glow: o.power ? 'rgba(60,190,255,.8)' : 0 };
  eye(-17 + T, 1, 21, 17, -1, E); eye(18 + T * .9, 1, 20, 17, 1, E);
  const an = (o.angry ?? .6) * 7; g.fillStyle = '#1b1219';
  for (const s of [-1, 1]) g.fill(sp([[T + s * 6, -13 + an], [T + s * 6, -13 + an], [T + s * 18, -18 + an * .3], [T + s * 33, -15 - an * .2], [T + s * 18, -12 + an * .4], [T + s * 6, -7 + an]]));
  // shadow of hat, then the hat
  g.save(); g.clip(sp([[-38, -32], [-39, 6], [0, 54], [39, 6], [38, -32], [0, -54]])); g.fillStyle = 'rgba(24,8,64,.38)'; g.fill(ell(0, -28, 60, 19)); g.restore();
  const sw = o.sway ?? 0;
  const C5 = ['#d92b3c', '#f4b92f', '#1f9c6a', '#f7ecd2', '#1d74b8', '#e8622a'], hy = -46;
  const tas = (x, y, l, w, c, dx) => { g.fillStyle = '#140a1e'; g.fill(poly([[x - w * .5 - 1.6, y - 2], [x + w * .5 + 1.6, y - 2], [x + w * .8 + dx + 1.4, y + l + 1.8], [x - w * .8 + dx - 1.4, y + l + 1.8]])); g.fillStyle = c; g.fill(poly([[x - w * .45, y - 1], [x + w * .45, y - 1], [x + w * .72 + dx, y + l], [x - w * .72 + dx, y + l]])); g.fillStyle = 'rgba(24,8,64,.35)'; g.fill(poly([[x + w * .1, y], [x + w * .45, y], [x + w * .72 + dx, y + l], [x + w * .1 + dx, y + l]])); };
  cel(ell(0, hy, 104, 20), '#5b3320', { lw: 4 });
  const cone = sp([[-104, hy - 1], [-104, hy - 1], [-62, hy - 34], [-24, hy - 66], [0, hy - 80], [24, hy - 66], [62, hy - 34], [104, hy - 1], [104, hy - 1], [60, hy + 16], [0, hy + 21], [-60, hy + 16]]);
  cel(cone, '#c08a4c', { lw: 4 }); g.save(); g.clip(cone);
  for (let i = -9; i <= 9; i++) line([[0, hy - 82], [i * 12, hy + 24]], 'rgba(90,45,20,.35)', 1.6);
  g.restore();
  [[.3, 7, 13], [.56, 11, 15], [.8, 15, 16]].forEach(([k, n, l], r) => { const R = 104 * k, y = lerp(hy - 76, hy, k); line([...Array(9)].map((_, i) => { const q = PI * (i / 8); return [cos(q) * R, y + sin(q) * 20 * k]; }), '#140a1e', 6); line([...Array(9)].map((_, i) => { const q = PI * (i / 8); return [cos(q) * R, y + sin(q) * 20 * k]; }), '#d92b3c', 3.4);
    for (let i = 0; i < n; i++) { const q = PI * (.05 + .9 * i / (n - 1)); tas(cos(q) * R, y + sin(q) * 20 * k, l, 8.5, C5[(i * 2 + r) % 6], sw * 4 + sin(t * 5 + i * .9 + r) * 1.2); } });
  g.save(); g.clip(cone); g.fillStyle = L.shade; g.fill(poly([[34, hy - 90], [130, hy - 90], [130, hy + 30], [58, hy + 30]])); g.restore();
  for (let i = 0; i < 19; i++) { const q = PI * (.01 + .98 * i / 18), m = abs(i - 9) / 9; tas(cos(q) * 103, hy + sin(q) * 20, 11 + m * 15, 8.5, C5[(i * 5 + 1) % 6], sw * (4 + m * 9) + sin(t * 5 + i * .8) * 1.6); }
  cel(ell(sw * 3, hy - 82, 9), '#f4b92f', { lw: 3, k: .5 });
}
function witchHead(t, o = {}) {
  const T = (o.turn ?? -.5) * 9, skin = '#b99cae', w = o.wind ?? 0;
  cel(sp([[-70, 60], [-66, -20], [-46, -72], [6, -98], [50, -70], [68, -18], [72, 62], [0, 84]]), '#2b1240', { lw: 4 });
  g.fillStyle = '#12061d'; g.fill(sp([[-52, 58], [-50, -20], [-30, -62], [4, -76], [34, -60], [52, -18], [54, 58], [0, 74]]));
  cel(sp([[-15, 30], [-15, 74], [15, 74], [15, 30]]), '#9b7f95', { lw: 2.5 });
  cel(sp([[-37, -30], [-37, 4], [-28, 28], [T * .4 - 3, 57], [T * .4 + 5, 57], [29, 28], [37, 4], [37, -30], [0, -52]]), skin, { lw: 3.2, k: .8 });
  g.fillStyle = 'rgba(70,10,90,.55)'; for (const s of [-1, 1]) g.fill(ell(T + s * 17, 1, 15, 11, s * -.25));
  const E = { open: o.open, angry: o.angry ?? .8, iris: '#35f07a', iris2: '#e2ffb0', white: '#eaffdf', slit: 1, look: o.look ?? -.3, glow: 'rgba(60,255,120,.75)' };
  eye(-17 + T, 1, 22, 17, -1, E); eye(17 + T, 1, 22, 17, 1, E);
  g.fillStyle = '#160a1c'; for (const s of [-1, 1]) g.fill(sp([[T + s * 6, -7], [T + s * 6, -7], [T + s * 22, -19], [T + s * 35, -23], [T + s * 35, -23], [T + s * 20, -14]]));
  line([[T - 3, 8], [T - 6, 17], [T, 19]], '#5b3a5c', 2, .5);
  g.fillStyle = '#5b1238'; if (!(o.mouth > .1)) g.fill(sp([[T - 13, 32], [T - 4, 29], [T, 31], [T + 4, 29], [T + 14, 30], [T, 37]])); mouth(T, 32, 32, o.mouth || 0, 1);
  // black hair locks, gold headband
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const sway = sin(t * 3 + i + s) * 4 + w * 16;
    cel(sp([[s * 4, -54], [s * (30 + i * 5), -34], [s * (40 + i * 5), 10], [s * (34 + i * 9) + sway, 62 + i * 14], [s * (34 + i * 9) + sway, 62 + i * 14], [s * (30 + i * 4), 8], [s * (22 + i * 4), -26]]), '#170b20', { lw: 2, shade: 0 });
    line([[s * (34 + i * 5), -14], [s * (37 + i * 5), 14]], 'rgba(150,110,220,.5)', 2);
  }
  line([[-38, -26], [0, -36], [38, -26]], '#140a1e', 9); line([[-38, -26], [0, -36], [38, -26]], '#eeb83a', 5);
  for (let i = -3; i <= 3; i++) cel(ell(i * 11, -28 + abs(i) * 2.6 - 2 + sin(t * 6 + i) * .8, 4.6), '#ffd45e', { lw: 1.8, k: .25 });
  const hood = sp([[-74, 66], [-70, -20], [-48, -76], [6, -102], [52, -74], [70, -18], [76, 66], [76, 66], [56, 40], [50, -16], [34, -54], [4, -68], [-30, -54], [-48, -16], [-54, 40], [-74, 66]]);
  cel(hood, '#43195f', { lw: 4 }); line([[-54, 40], [-48, -16], [-30, -54], [4, -68], [34, -54], [50, -16], [56, 40]], '#8d3fc4', 3);
}
function kidHead(t, o = {}) {
  cel(sp([[-14, 30], [-15, 66], [15, 66], [14, 30]]), '#a9714a', { lw: 3 });
  for (const s of [-1, 1]) cel(sp([[s * 42, -2], [s * 54, -6], [s * 55, 12], [s * 43, 20]]), '#c98f63', { lw: 3, k: .4 });
  cel(sp([[-46, -6], [-44, 24], [0, 46], [44, 24], [46, -6], [30, -44], [-30, -44]]), '#c98f63', { lw: 3.4, k: .8 });
  const T = (o.turn || 0) * 8, E = { open: o.open ?? 1.15, angry: 0, iris: '#5a3413', iris2: '#c98a3f', look: o.turn || 0 };
  eye(-18 + T, 6, 22, 24, -1, E); eye(18 + T, 6, 22, 24, 1, E);
  for (const s of [-1, 1]) { g.fillStyle = 'rgba(235,90,80,.35)'; g.fill(ell(T + s * 27, 21, 9, 5)); }
  line([[T - 28, -14], [T - 18, -18], [T - 8, -15]], '#1b1219', 4); line([[T + 8, -15], [T + 18, -18], [T + 28, -14]], '#1b1219', 4);
  line([[T - 1, 17], [T + 2, 19]], '#5c2c20', 2.4); mouth(T, 28, 20, o.mouth || 0);
  cel(sp([[-48, 0], [-50, -30], [-26, -58], [16, -60], [48, -36], [48, 0], [48, 0], [36, -22], [28, -16], [18, -28], [6, -18], [-8, -30], [-20, -18], [-34, -26], [-48, 0]]), '#1b1219', { lw: 3, k: .6 });
}

// ---------- bodies (origin at the feet, facing right)
const POSE = {
  stand: { h: [0, -292], ln: .02, hd: 0, n: [-72, -14], f: [66, -18], nf: [-46, 0], ff: [44, -4] },
  guard: { h: [0, -246], ln: .16, hd: -.06, n: [112, -120], f: [96, -66], nf: [-118, 0], ff: [104, -4] },
  land: { h: [-10, -146], ln: .72, hd: -.42, n: [118, 132], f: [-150, -170], nf: [-150, 0], ff: [112, -4] },
  jump: { h: [0, -300], ln: .1, hd: .1, n: [-130, -190], f: [120, -210], nf: [-90, -110], ff: [60, -160] },
  wind: { h: [-20, -240], ln: -.2, hd: .12, n: [-168, -178], f: [110, -150], nf: [-124, 0], ff: [100, -4] },
  swing: { h: [34, -226], ln: .42, hd: -.24, n: [190, -92], f: [-110, -110], nf: [-150, 0], ff: [150, -4] },
  cast: { h: [10, -222], ln: .24, hd: -.12, n: [178, -128], f: [186, -150], nf: [-160, 0], ff: [132, -4] },
  hit: { h: [-30, -270], ln: -.62, hd: -.4, n: [60, -190], f: [120, -150], nf: [60, -40], ff: [110, -90] },
  down: { h: [-20, -118], ln: .86, hd: .3, n: [128, 104], f: [60, 100], nf: [-170, 0], ff: [70, -4] },
  kneel: { h: [-10, -150], ln: .3, hd: .02, n: [84, -66], f: [100, -52], nf: [-150, 0], ff: [88, -4] },
  offer: { h: [0, -258], ln: .34, hd: .16, n: [152, -30], f: [120, -10], nf: [-70, 0], ff: [70, -4] },
  power: { h: [0, -270], ln: -.06, hd: -.12, n: [-128, -46], f: [120, -52], nf: [-92, 0], ff: [92, -4] },
};
const run = t => { const p = t * 11, f = a => [cos(a) * 118, min(0, -60 - sin(a) * 74 + 28)]; return { h: [0, -262 + abs(sin(p)) * -14], ln: .5, hd: -.36, n: [sin(p) * 100, -76 + cos(p) * 24], f: [-sin(p) * 100, -76 - cos(p) * 24], nf: f(p), ff: f(p + PI) }; };
function chain(x, y, ang, len, n, t, amp, ph) { const p = [[x, y]]; for (let i = 1; i <= n; i++) { ang += sin(t * 7 - i * .95 + ph) * amp * (.35 + i / n); x += cos(ang) * len / n; y += sin(ang) * len / n; p.push([x, y]); } return p; }
function cape(a, b, wind, t, o) { // wind: direction angle; 1.57 hangs straight down
  const len = o.len ?? 390, A = chain(...a, wind - .3, len, 6, t, o.flap ?? .2, 0), B = chain(...b, wind + .26, len * .94, 6, t, o.flap ?? .2, .7), M = A.map((p, i) => mix(p, B[i], .5));
  const e = [A[6], A[6], mix(A[6], mix(M[6], M[5], .35), .5), M[6], M[6], mix(B[6], mix(M[6], M[5], .4), .5), B[6], B[6]];
  cel(sp([...A.slice(0, 6), ...e, ...B.slice(0, 6).reverse()]), o.col || '#1177a8', { lw: 4.5 });
  for (const k of [.28, .52, .76]) line(A.slice(1, 6).map((p, i) => mix(p, B[i + 1], k + sin(t * 5 + i) * .03)), 'rgba(12,14,60,.55)', 5);
  line(e.slice(1), '#f2b632', 5);
}
function brass(x, y, r) { cel(ell(x, y, r), '#e6a52e', { lw: 3, k: r / 34 }); g.fillStyle = '#fff3b8'; g.fill(ell(x - r * .32, y - r * .36, r * .24, r * .15, -.7)); g.strokeStyle = '#94591a'; g.lineWidth = 1.6; g.stroke(ell(x, y, r * .62)); }
function fist(p, a, col = '#c98a5c') { grp(p[0], p[1], a, 1, () => { cel(sp([[-12, -13], [10, -15], [20, -8], [20, 8], [9, 15], [-12, 12]]), col, { lw: 3.4, k: .4 }); for (const y of [-5, 1, 7]) line([[10, y], [19, y]], '#5c2c20', 1.8); }); }
function shoe(p, a) { grp(p[0], p[1], a, 1, () => cel(sp([[-20, -26], [14, -26], [30, -14], [56, -10], [66, -18], [60, 2], [44, 4], [-20, 4], [-24, -8]]), '#f0b93a', { lw: 4, k: .7 })); }
function hero(P, t, o = {}) {
  const h = P.h, ln = P.ln, R = (x, y) => [h[0] + x * cos(ln) - y * sin(ln), h[1] + x * sin(ln) + y * cos(ln)];
  const nS = R(-40, -146), fS = R(38, -144), wd = o.wind ?? 2.6;
  if (o.aura) for (let i = 0; i < 16; i++) { const k = (t * 1.6 + rnd(i)) % 1, x = h[0] + (rnd(i + 9) - .5) * 330; g.globalAlpha = (1 - k) * .8 * o.aura; line([[x, -k * 640], [x + sin(t * 9 + i) * 12, -k * 640 - 90]], i % 2 ? '#8fe6ff' : '#fff', 5); g.globalAlpha = 1; }
  if (o.aura) glow(h[0], h[1] - 90, 460, 'rgba(40,150,255,.65)', o.aura);
  cape(nS, fS, wd, t, o);
  const arm = (S, H, far) => { // sleeve + forearm + hand
    const H2 = [h[0] + H[0], h[1] + H[1]], [e, w] = ik(S, H2, 88, 90, 1), a = atan2(w[1] - e[1], w[0] - e[0]);
    cel(limb(S, e, w, [24, 23, 18, 17, 12]), '#c98a5c', { lw: 4 });
    const m = mix(e, w, .28); cel(limb(S, e, m, [29, 31, 29, 31, 33]), far ? '#a11c2c' : '#cf2a3b', { lw: 4 });
    const nn = [-(w[1] - e[1]) / 90, (w[0] - e[0]) / 90]; line([[m[0] + nn[0] * 30, m[1] + nn[1] * 30], [m[0] - nn[0] * 30, m[1] - nn[1] * 30]], '#f2b632', 7);
    const b = mix(e, w, .8); line([[b[0] + nn[0] * 13, b[1] + nn[1] * 13], [b[0] - nn[0] * 13, b[1] - nn[1] * 13]], '#140a1e', 15); line([[b[0] + nn[0] * 12, b[1] + nn[1] * 12], [b[0] - nn[0] * 12, b[1] - nn[1] * 12]], '#e6a52e', 9);
    fist([w[0] + cos(a) * 10, w[1] + sin(a) * 10], a); return [w[0] + cos(a) * 22, w[1] + sin(a) * 22, a];
  };
  const leg = (x, F, far) => { const S = R(x, 0), [k, a] = ik(S, [F[0], F[1] - 24], 146, 142, -1), an = F[1] < -30 ? atan2(a[1] - k[1], a[0] - k[0]) - 1.45 : 0;
    cel(limb(S, k, a, [36, 38, 25, 21, 14]), '#8c5a3a', { lw: 4 });
    const m = mix(k, a, .4); cel(limb(S, k, m, [44, 56, 50, 46, 26]), far ? '#cdbd9f' : '#f0e4c8', { lw: 4 });
    const n = mix(k, a, .66); line([[n[0] - 17, n[1]], [n[0] + 17, n[1] + 5]], '#f0e4c8', 7); shoe(a, an); };
  const fh = arm(fS, P.f, 1); if (o.farCup) brass(fh[0], fh[1], 30);
  leg(20, P.ff, 1); leg(-20, P.nf, 0);
  grp(h[0], h[1], ln, 1, () => {
    const s = sin(t * 6) * 6, bl = o.bl ?? -8;
    const T = sp([[-62, -140], [-34, -168], [24, -170], [58, -142], [50, -90], [44, -36], [72 + bl * .4, 44], [82 + bl + s, 84], [82 + bl + s, 84], [8 + bl, 96], [-84 + bl + s, 82], [-84 + bl + s, 82], [-66 + bl * .4, 36], [-48, -36], [-52, -90]]);
    cel(T, '#cf2a3b', { lw: 4.5 }); g.save(); g.clip(T);
    line([[-96 + bl + s, 70], [8 + bl, 84], [94 + bl + s, 70]], '#f2b632', 9); line([[-96 + bl + s, 56], [8 + bl, 70], [94 + bl + s, 56]], '#1f9c8f', 5);
    line([[14, -172], [18, -100], [14, 100]], '#f2b632', 6); for (let y = -140; y < 70; y += 26) { g.fillStyle = '#f5ead2'; g.fill(poly([[16, y], [24, y + 8], [16, y + 16], [8, y + 8]])); }
    line([[-46, -30], [-20, 40]], 'rgba(60,4,40,.5)', 5); line([[44, -30], [40, 44]], 'rgba(60,4,40,.5)', 5); g.restore();
    line([[-52, -34], [0, -24], [48, -36]], '#140a1e', 25); line([[-51, -34], [0, -24], [47, -36]], '#1f9c8f', 18); brass(4, -25, 15);
    // goatskin water bag on its strap
    line([[42, -160], [-10, -80], [-62, -6]], '#140a1e', 18); line([[42, -160], [-10, -80], [-62, -6]], '#6b3b1e', 11);
    cel(sp([[-62, -26], [-92, -4], [-102 + s, 44], [-76 + s, 74], [-46, 58], [-36, 12], [-44, -20]]), '#5b341f', { lw: 4 }); line([[-84, 16], [-78, 46]], '#a06a3e', 4);
    line([[-44, -158], [6, -76], [50, -40]], '#140a1e', 13); line([[-44, -158], [6, -76], [50, -40]], '#8a4d22', 7);
    [[-34, -138], [-14, -108], [8, -78], [32, -54]].forEach(([x, y], i) => brass(x, y + abs(sin(t * 9 + i)) * 3, 16));
    cel(sp([[-46, -152], [-28, -176], [24, -178], [46, -152], [10, -136], [-20, -138]]), o.col || '#1177a8', { lw: 4 }); brass(6, -146, 10);
  });
  const N = R(2, -206); grp(N[0], N[1], ln * .5 + P.hd, .94, () => heroHead(t, o));
  const nh = arm(nS, P.n, 0); if (o.cup) { brass(nh[0] + 4, nh[1], 34); if (o.cupGlow) glow(nh[0], nh[1], 170 * o.cupGlow, 'rgba(70,200,255,.95)'); }
  return nh;
}
function claw(p, a, open = 1) { grp(p[0], p[1], a, 1, () => { for (let i = 0; i < 4; i++) { const b = (i - 1.5) * .38 * open; cel(poly([[8, i * 4 - 9], [34, i * 4 - 11 + b * 26], [58 + (i % 3) * 3, i * 4 - 6 + b * 60], [30, i * 4 - 2 + b * 26]]), '#b99cae', { lw: 2.6, k: .3 }); } cel(ell(4, 0, 15, 13), '#b99cae', { lw: 3, k: .4 }); }); }
// witch: origin at the hem, she floats; arms n/f are hand targets relative to the chest
function witch(t, o = {}) {
  const w = o.wind ?? .6, a = o.lean ?? 0, C = [0, -400];
  for (let i = 0; i < 14; i++) { const k = (t * .5 + rnd(i * 3)) % 1; g.globalAlpha = (1 - k) * .55; g.fillStyle = i % 2 ? '#1c7a4a' : '#2b1240'; g.fill(ell((rnd(i) - .5) * 200 + w * k * 190, -10 - k * 60 + sin(i) * 30, 30 + k * 66, 22 + k * 40)); } g.globalAlpha = 1;
  glow(0, -300, 480, 'rgba(40,220,110,.32)', o.pow ?? 1);
  grp(0, -20, a, 1, () => {
    const arm = (S, H, col) => { const T = [C[0] + H[0], C[1] + H[1]], [e, h] = ik(S, T, 104, 100, o.bend ?? 1), an = atan2(h[1] - e[1], h[0] - e[0]); claw([h[0] + cos(an) * 12, h[1] + sin(an) * 12], an, 1.1);
      const f = sin(t * 5 + S[0]) * 10, m = mix(S, h, .5); cel(sp([[S[0] - 6, S[1] - 26], [e[0], e[1] - 24], [h[0], h[1] - 15], [h[0], h[1] - 15], [h[0] + 6, h[1] + 18], [h[0] - 6 + w * 20 + f, h[1] + 128], [h[0] - 6 + w * 20 + f, h[1] + 128], [m[0], m[1] + 66], [S[0], S[1] + 48]]), col, { lw: 4.5 });
      line([[h[0], h[1] - 15], [h[0] + 6, h[1] + 18], [h[0] - 6 + w * 20 + f, h[1] + 126]], '#8d3fc4', 5);
      if (o.orb) { const ox = h[0] + cos(an) * 74, oy = h[1] + sin(an) * 74; magic(ox, oy, 34 * o.orb, t + S[0]); } };
    arm([44, C[1] + 6], o.f || [150, -40], '#341050');
    const s = k => sin(t * 4 + k) * 16, x = w * 70;
    cel(sp([[-58, C[1] - 6], [-28, C[1] - 36], [28, C[1] - 36], [58, C[1] - 4], [50, C[1] + 90], [70, -190], [118 + x * .5, -80], [150 + x + s(0), 34], [150 + x + s(0), 34], [96 + x * .8, -8], [66 + x + s(1), 62], [66 + x + s(1), 62], [22 + x * .7, 4], [-20 + x + s(2), 70], [-20 + x + s(2), 70], [-48 + x * .7, -4], [-104 + x + s(3), 40], [-104 + x + s(3), 40], [-104 + x * .4, -80], [-72, -190], [-46, C[1] + 90]]), '#4a1b69', { lw: 5 });
    for (const [a, b] of [[-26, -60], [6, 10], [34, 74]]) line([[a * .6, C[1] + 120], [a, -190], [b + x * .6, -30]], 'rgba(18,4,40,.6)', 6);
    line([[-46, C[1] + 100], [0, C[1] + 112], [48, C[1] + 98]], '#140a1e', 18); line([[-46, C[1] + 100], [0, C[1] + 112], [48, C[1] + 98]], '#eeb83a', 11);
    for (let i = -3; i <= 3; i++) cel(ell(i * 13, C[1] + 120 - abs(i) * 2, 6), '#ffd45e', { lw: 2, k: .3 });
    grp(0, C[1] - 84, (o.hd || 0) - a * .5, 1, () => witchHead(t, o));
    g.fillStyle = '#eeb83a'; cel(poly([[0, C[1] - 6], [16, C[1] + 16], [0, C[1] + 40], [-16, C[1] + 16]]), '#36e07a', { lw: 4, k: .5, ink: '#a87818' }); glow(0, C[1] + 16, 70, 'rgba(60,255,120,.9)');
    arm([-46, C[1] + 6], o.n || [-150, -20], '#4a1b69');
  });
}
function kid(t, o = {}) {
  for (const x of [-20, 22]) cel(sp([[x - 10, -40], [x - 10, -6], [x + 22, 0], [x + 24, -8], [x + 10, -14], [x + 10, -40]]), '#b0774c', { lw: 3.5 });
  const B = sp([[-32, -170], [-52, -30], [-52, -30], [0, -22], [54, -30], [54, -30], [32, -170], [0, -186]]);
  cel(B, '#e9d9b6', { lw: 4 }); g.save(); g.clip(B); for (const x of [-30, -10, 10, 30]) line([[x * .7, -190], [x * 1.3, -20]], '#2f6d9a', 5); g.restore();
  const h = o.hand || [70, -150]; for (const y of [0, 8]) { const [e, w] = ik([-6 + y * 2, -152 + y], h, 48, 46, 1); cel(limb([-6 + y * 2, -152 + y], e, w, [15, 16, 15, 13, 10]), '#e9d9b6', { lw: 3.5, k: .6 }); fist(w, -.2); }
  if (o.bowl) { cel(sp([[h[0] - 18, h[1] - 16], [h[0] + 44, h[1] - 16], [h[0] + 36, h[1] + 10], [h[0] - 8, h[1] + 10]]), '#e6a52e', { lw: 3.5, k: .5 }); g.fillStyle = '#7fe0ff'; g.fill(ell(h[0] + 13, h[1] - 16, 28, 6)); glow(h[0] + 13, h[1] - 18, 90, 'rgba(80,200,255,.7)'); }
  grp(0, -220, o.hd || 0, .95, () => kidHead(t, o));
}

// ---------- effects
function magic(x, y, r, t) { // green orb
  glow(x, y, r * 3.6, 'rgba(50,255,110,.8)');
  g.fillStyle = '#0f6b3c'; g.fill(sp([...Array(11)].map((_, i) => { const a = i / 11 * TAU + t * 4, q = r * (1.15 + .35 * sin(i * 2.7 + t * 19)); return [x + cos(a) * q, y + sin(a) * q]; })));
  g.fillStyle = '#3df07c'; g.fill(ell(x, y, r * .86)); g.fillStyle = '#eaffd8'; g.fill(ell(x, y, r * .48));
}
function speed(cx, cy, t, n, col, r0 = 420, a = 1) { // radial speed lines
  const s = floor(t * 12); g.fillStyle = col; g.globalAlpha = a; g.beginPath();
  for (let i = 0; i < n; i++) { const A = (i + rnd(i + s * 7)) / n * TAU, w = .004 + rnd(i * 3 + s) * .013, r = r0 * (1 + rnd(i * 5 + s) * .7); g.moveTo(cx + cos(A) * r, cy + sin(A) * r); g.lineTo(cx + cos(A - w) * 2400, cy + sin(A - w) * 2400); g.lineTo(cx + cos(A + w) * 2400, cy + sin(A + w) * 2400); }
  g.fill(); g.globalAlpha = 1;
}
function hlines(t, n, col, a = 1, dir = 1) { g.globalAlpha = a; for (let i = 0; i < n; i++) { const y = rnd(i * 7) * H, l = 300 + rnd(i) * 900, x = ((rnd(i * 3) + t * (2 + rnd(i * 9) * 2)) % 1) * (W + 2 * l) - l; g.fillStyle = col; g.fillRect(dir > 0 ? W - x - l : x, y, l, 2 + rnd(i * 5) * 7); } g.globalAlpha = 1; }
function burst(x, y, k, R, cols, seed = 1) {
  if (k <= 0 || k >= 1) return; const e = 1 - Math.pow(1 - k, 3.2), sh = 1 - ei(.12, 1, k);
  if (k < .55) { g.strokeStyle = cols[2]; g.lineWidth = 16 * (1 - k / .55); g.stroke(ell(x, y, R * 1.5 * e + 1, R * 1.5 * e + 1)); }
  [['#180a26', 1.13, 0], [cols[0], 1, 0], [cols[1], .74, .12], [cols[2], .42, .2]].forEach(([c, m, o]) => { g.fillStyle = c; const P = new Path2D(), r0 = R * .62 * e * m * (1 - ei(.05, .8, k)); if (r0 > 3) P.arc(x, y, r0, 0, TAU); for (let i = 0; i < 26; i++) { const A = i / 26 * TAU + rnd(i + seed), d = R * e * (.35 + .55 * rnd(i * 3 + seed)), r = R * (.16 + .2 * rnd(i * 7 + seed)) * min(1, k * 9) * sh * m; if (r < 3) continue; const X = x + cos(A) * d - R * o * .3, Y = y + sin(A) * d * .9 - R * o * .4 - k * k * 60; P.moveTo(X + r, Y); P.arc(X, Y, r, 0, TAU); } g.fill(P); });
  if (k < .3) { const q = 1 - k / .3; g.fillStyle = '#fff'; g.fill(poly([...Array(24)].map((_, i) => { const A = i / 24 * TAU + seed, r = R * (i % 2 ? .28 : .9 + .5 * rnd(i + seed)) * (.6 + e) * (i % 2 ? q : 1) * (i % 2 ? 1 : q + .15); return [x + cos(A) * r, y + sin(A) * r]; }))); glow(x, y, R * 1.6, cols[1], q); }
  for (let i = 0; i < 26; i++) { const A = rnd(i * 5 + seed) * TAU, d = R * e * (1 + rnd(i * 3 + seed) * .9), l = R * .3 * (1 - k); line([[x + cos(A) * d, y + sin(A) * d + k * k * 90], [x + cos(A) * (d + l), y + sin(A) * (d + l) + k * k * 90]], i % 3 ? cols[2] : cols[1], 9 * (1 - k)); }
}
function slash(x, y, r, a0, a1, k, col) { // crescent smear left by a fast swing
  if (k <= 0 || k >= 1) return; const h = lerp(a0, a1, eo(0, .4, k)), s = lerp(a0, a1, ei(.1, 1, k)), P = [], Q = [];
  for (let i = 0; i <= 16; i++) { const A = lerp(s, h, i / 16), w = r * .34 * sin(PI * Math.pow(i / 16, .7)); P.push([x + cos(A) * r, y + sin(A) * r]); Q.push([x + cos(A) * (r - w), y + sin(A) * (r - w)]); }
  glow(x + cos(h) * r, y + sin(h) * r, r * .8, col, 1 - k); g.fillStyle = col; g.fill(poly([...P, ...Q.reverse()])); line(P, '#fff', 7 * (1 - k));
}
// draw a character on its own layer, then grade it: moonlight from above, lantern light from below
const off = document.createElement('canvas'); off.width = W; off.height = H; const og = off.getContext('2d');
function lit(x, y, h, draw, o = {}) {
  const m = g, M = g.getTransform(), al = g.globalAlpha; og.setTransform(1, 0, 0, 1, 0, 0); og.globalAlpha = 1; og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, W, H); og.save(); og.setTransform(M); g = og; draw(); g = m; og.restore();
  og.save(); og.setTransform(M); og.globalCompositeOperation = 'source-atop'; const G = og.createLinearGradient(x - h * .25, y - h, x + h * .2, y); G.addColorStop(0, o.top || 'rgba(120,150,255,.24)'); G.addColorStop(.45, 'rgba(60,20,110,.10)'); G.addColorStop(1, o.bot || 'rgba(255,96,40,.30)'); og.fillStyle = G; og.fillRect(x - 3000, y - 3000, 6000, 6000); og.restore();
  m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = al; m.drawImage(off, 0, 0); m.restore();
}
const shadow = (x, y, w, a = .5) => { g.fillStyle = `rgba(22,4,44,${a})`; g.fill(ell(x, y, w, w * .13)); };
function dust(x, y, k, R, col = '#c98f74') { // rolling cel clouds: outline pass, shadow pass, light pass
  if (k <= 0 || k >= 1) return; const e = 1 - Math.pow(1 - k, 2.4), q = 1 - ei(.25, 1, k);
  [['#3a1838', 6, 0, 0], ['#8f5468', 0, 0, 0], [col, -12, -8, -10]].forEach(([c, gr, dx, dy]) => { g.fillStyle = c; for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1, d = R * e * (.2 + rnd(i) * .85), r = (26 + 62 * rnd(i * 5)) * q * min(1, k * 7) + gr * q; if (r > 9 * (gr ? 1 : 1.1)) g.fill(ell(x + s * d + dx * q, y - rnd(i * 3) * 80 * e + dy * q, r * 1.25, r)); } });
}
// point at s (0..1) on a smooth curve through the given points
function along(p, s) { const n = p.length - 1, u = clamp(s) * n, i = min(floor(u), n - 1), k = u - i, q = j => p[clamp(j, 0, n)], [A, B, C, D] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
  return [0, 1].map(c => .5 * (2 * B[c] + (C[c] - A[c]) * k + (2 * A[c] - 5 * B[c] + 4 * C[c] - D[c]) * k * k + (3 * B[c] - A[c] - 3 * C[c] + D[c]) * k * k * k)); }
// water dragon along path f(s) (s=0 tail .. 1 head), drawn from s0 to s1
function dragon(f, s0, s1, t, sc = 1) {
  const N = 90, pts = []; for (let i = 0; i <= N; i++) { const s = lerp(s0, s1, i / N); pts.push([...f(s), i / N]); }
  const rad = u => sc * (16 + 62 * Math.pow(sin(PI * clamp(u * .72 + .14)), 1.2) * (u < .25 ? u * 4 : 1));
  const strip = (kk, dx, dy, c) => { const A = [], B = []; pts.forEach((p, i) => { const q = pts[min(N, i + 1)], o = pts[max(0, i - 1)], d = hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = -(q[1] - o[1]) / d, ny = (q[0] - o[0]) / d, r = rad(p[2]) * kk * (1 + .07 * sin(i * .9 - t * 22)); A.push([p[0] + nx * r + dx, p[1] + ny * r + dy]); B.push([p[0] - nx * r + dx, p[1] - ny * r + dy]); }); g.fillStyle = c; g.fill(poly([...A, ...B.reverse()])); };
  for (let i = 0; i < N; i += 15) glow(pts[i][0], pts[i][1], 330 * sc, 'rgba(20,110,255,.4)');
  for (let i = 8; i < N - 8; i += 5) { // dorsal fins
    const p = pts[i], q = pts[i + 3], a = atan2(q[1] - p[1], q[0] - p[0]), r = rad(p[2]); grp(p[0], p[1], a, 1, () => { cel(poly([[-26 * sc, -r * .8], [-46 * sc, -r * 1.75 - sin(t * 12 + i) * 8], [22 * sc, -r * .85]]), '#bdf4ff', { lw: 4, shade: 0, ink: '#0a2a7a' }); }); }
  strip(1.1, 0, 0, '#0a2a7a'); strip(.98, 0, 0, '#1668e0'); strip(.66, 0, -12 * sc, '#36b4ff'); strip(.3, 0, -22 * sc, '#c9f7ff');
  for (let i = 3; i < N - 3; i += 3) { const p = pts[i], r = rad(p[2]), k = sin(i * 1.7 - t * 16); line([[p[0], p[1] + k * r * .6], [pts[i + 3][0], pts[i + 3][1] + k * r * .72]], i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(10,42,122,.5)', 5 * sc); }
  for (let i = 0; i < 60; i++) { const p = pts[floor(rnd(i) * N)], k = (t * 2 + rnd(i * 3)) % 1, a = rnd(i * 7) * TAU, d = (60 + k * 130) * sc; g.fillStyle = i % 3 ? '#7fe0ff' : '#fff'; g.globalAlpha = 1 - k; g.fill(ell(p[0] + cos(a) * d, p[1] + sin(a) * d + k * k * 90, 9 * sc * (1 - k) + 2)); } g.globalAlpha = 1;
  const h = pts[N], b = pts[N - 4], a = atan2(h[1] - b[1], h[0] - b[0]), fl = cos(a) < 0 ? -1 : 1, jaw = .3 + .12 * sin(t * 14), I = { ink: '#0a2a7a', lw: 5 };
  grp(h[0], h[1], a, 1.25 * sc, () => {
    glow(60, 0, 300, 'rgba(60,170,255,.7)');
    for (let i = 0; i < 5; i++) { const y = -60 + i * 26; cel(sp([[10, y * .5], [-70, y * 1.1 + sin(t * 10 + i) * 10], [-150, y * 1.7 + sin(t * 10 + i) * 18], [-150, y * 1.7 + sin(t * 10 + i) * 18], [-50, y * .7 + 22]]), i % 2 ? '#7fdcff' : '#e6fbff', { ...I, shade: 0 }); }
    grp(30, 26, jaw, 1, () => { cel(sp([[-40, -10], [40, -6], [110, -14], [140, -4], [100, 22], [10, 34], [-44, 20]]), '#1668e0', I); g.fillStyle = '#fff'; g.fill(poly([[60, -8], [70, -34], [80, -10]])); g.fill(poly([[96, -12], [108, -38], [116, -12]])); });
    g.fillStyle = '#c9f7ff'; g.fill(ell(80, 22, 60, 14, .1));
    cel(sp([[-60, -50], [0, -72], [60, -58], [110, -38], [160, -34], [178, -14], [160, 6], [90, 10], [20, 26], [-50, 40]]), '#2a86f0', I);
    g.fillStyle = '#8fe6ff'; g.fill(sp([[-40, -44], [10, -62], [70, -46], [130, -26], [60, -32], [0, -40]]));
    g.fillStyle = '#fff'; for (const x of [70, 104, 138]) g.fill(poly([[x - 9, 6], [x, 36], [x + 10, 4]]));
    for (const [x, y, l] of [[-10, -62, 1], [18, -64, .8]]) cel(sp([[x, y], [x - 60 * l, y - 50 * l], [x - 130 * l, y - 58 * l], [x - 130 * l, y - 58 * l], [x - 60 * l, y - 24 * l], [x - 24, y + 6]]), '#f4fdff', I);
    g.fillStyle = '#fff'; g.fill(poly([[36, -36], [74, -28], [50, -18]])); glow(54, -28, 70, 'rgba(255,255,255,1)'); line([[26, -48], [80, -32]], '#0a2a7a', 8); g.fillStyle = '#0a2a7a'; g.fill(ell(158, -20, 6, 4));
    line([[150, -8], [120, 60], [50, 90 + sin(t * 9) * 20], [-30, 80]], '#e6fbff', 6);
  });
}

// ---------- Marrakech
const cache = {};
function layer(name, w, h, f) { if (!cache[name]) { const c = document.createElement('canvas'); c.width = w; c.height = h; const o = g; g = c.getContext('2d'); f(w, h); g = o; cache[name] = c; } return cache[name]; }
const PAL = {
  night: { sky: ['#0b0b34', '#29206b', '#6b3a8c', '#c25d7e'], moon: '#fff3cf', mtn: ['#4a2f7c', '#382264'], wall: ['#a34a4c', '#7f3450', '#572650'], ink: '#1c0c30', win: '#ffc65c', ground: ['#8d4a58', '#43203f'], shade: 'rgba(24,8,64,.45)' },
  dawn: { sky: ['#3b7fc4', '#8cc4de', '#ffd9a0', '#ff9d6e'], moon: '#fffbe0', mtn: ['#9a86c0', '#7f6cae'], wall: ['#ea9066', '#d4714f', '#b2564a'], ink: '#4a1f36', win: '#7a3540', ground: ['#f0b27c', '#b86a50'], shade: 'rgba(90,30,90,.34)' },
};
function strokes(x, y, w, h, n, col, seed) { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(x + rnd(seed + i) * w, y + rnd(seed + i * 1.7 + 3) * h, 14 + rnd(i) * 60, 2 + rnd(i * 2) * 4); }
function sky(p, w, h) {
  const c = PAL[p], G = g.createLinearGradient(0, 0, 0, h * .8); c.sky.forEach((s, i) => G.addColorStop(i / 3, s)); g.fillStyle = G; g.fillRect(0, 0, w, h);
  if (p === 'night') for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,245,220,${rnd(i) * .9})`; g.fill(ell(rnd(i * 3) * w, rnd(i * 5) * h * .55, 1 + rnd(i * 7) * 2.2)); }
  const mx = w * .64, my = p === 'night' ? h * .26 : h * .52, r = p === 'night' ? 150 : 100; glow(mx, my, r * 4.4, p === 'night' ? 'rgba(255,190,140,.55)' : 'rgba(255,220,130,.9)'); g.fillStyle = c.moon; g.fill(ell(mx, my, r));
  if (p === 'night') for (const [x, y, q] of [[-50, -40, 30], [40, 20, 42], [-30, 60, 20], [70, -60, 16]]) { g.fillStyle = 'rgba(214,160,150,.4)'; g.fill(ell(mx + x, my + y, q)); }
  if (p === 'night') { g.save(); g.translate(w * .3, h * .2); g.rotate(-.42); for (let i = 0; i < 420; i++) { const X = (rnd(i) - .5) * 1900, Y = (rnd(i * 3) + rnd(i * 5) - 1) * 130; g.fillStyle = ['rgba(150,120,255,.05)', 'rgba(255,150,210,.045)', 'rgba(120,190,255,.05)'][i % 3]; g.fill(ell(X, Y, 40 + rnd(i * 7) * 60, 16 + rnd(i * 9) * 26)); if (i % 2) { g.fillStyle = 'rgba(255,250,235,.8)'; g.fill(ell(X, Y, .8 + rnd(i * 11) * 1.5)); } } g.restore(); }
  const cc = p === 'night' ? ['#3d2a78', '#6a3f94', '#c26a9c', '#ffc3a0'] : ['#e6b8b4', '#ffe2cc', '#fff7ea', '#ffffff'];
  [[.10, .50, 1.25], [.33, .55, 1], [.50, .47, .7], [.82, .53, 1.35], [.97, .44, 1], [.22, .36, .5], [.72, .40, .55]].forEach(([u, v, s], j) => { // cumulus: shadow, body, lit crown
    const cx = u * w, cy = v * h, B = []; for (let i = 0; i < 17; i++) { const q = i / 16 * 2 - 1, r = (34 + 62 * (1 - q * q) * (.55 + .6 * rnd(i + j * 20))) * s; B.push([cx + q * 250 * s, cy - r * .55 - (1 - q * q) * 40 * s * rnd(i * 3 + j), r]); }
    const lay = (c, dx, dy, m) => { const P = new Path2D(); B.forEach(([X, Y, r]) => { P.moveTo(X + dx + r * m, Y + dy); P.arc(X + dx, Y + dy, r * m, 0, TAU); }); g.fillStyle = c; g.fill(P); };
    g.save(); g.beginPath(); g.rect(cx - 500 * s, cy - 400 * s, 1000 * s, 408 * s); g.clip(); lay(cc[3], 3, -4, 1.02); lay(cc[2], 0, 0, 1); lay(cc[1], -10 * s, 12 * s, .93); lay(cc[0], -18 * s, 36 * s, .88); g.restore();
    for (let i = 0; i < 5; i++) { g.fillStyle = cc[i % 2]; g.globalAlpha = .7; g.fill(ell(cx + (rnd(i + j) - .5) * 560 * s, cy + 8 + i * 5, 170 * s, 4 * s)); } g.globalAlpha = 1; });
  for (let j = 0; j < 2; j++) { const P = [[0, h]]; for (let x = 0; x <= w; x += 70) P.push([x, h * (.58 + j * .07) - (sin(x * .004 + j * 2) * 34 + rnd(x + j) * 62)]); P.push([w, h]); g.fillStyle = c.mtn[j]; g.fill(poly(P)); if (!j) P.slice(1, -1).forEach(([x, y], i) => { if (i % 2) { g.fillStyle = 'rgba(255,240,250,.4)'; g.fill(poly([[x, y], [x + 26, y + 26], [x + 6, y + 18], [x - 12, y + 34], [x - 26, y + 24]])); } }); }
}
function arch(x, y, w, h, col) { const P = new Path2D(); P.moveTo(x - w / 2, y); P.lineTo(x - w / 2, y - h * .55); P.bezierCurveTo(x - w * .66, y - h * .8, x - w * .2, y - h * .95, x, y - h); P.bezierCurveTo(x + w * .2, y - h * .95, x + w * .66, y - h * .8, x + w / 2, y - h * .55); P.lineTo(x + w / 2, y); P.closePath(); g.fillStyle = col; g.fill(P); return P; }
function koutoubia(x, y, s, p) {
  const c = PAL[p]; grp(x, y, 0, s, () => {
    const box = (X, Y, w, h, col) => { g.fillStyle = col; g.fillRect(X - w / 2, Y - h, w, h); g.fillStyle = c.shade; g.fillRect(X + w * .16, Y - h, w * .34, h); g.strokeStyle = c.ink; g.lineWidth = 4; g.strokeRect(X - w / 2, Y - h, w, h); };
    box(0, 0, 132, 560, c.wall[0]); strokes(-62, -555, 90, 540, 60, 'rgba(255,200,150,.14)', 4);
    for (const yy of [-60, -190, -320]) { arch(-22, yy, 40, 84, c.ink); arch(-22, yy, 26, 66, p === 'night' ? c.win : c.wall[2]); arch(34, yy, 26, 78, c.ink); }
    for (let i = 0; i < 5; i++) arch(-48 + i * 24, -430, 20, 56, c.ink);
    g.fillStyle = '#2aa59a'; g.fillRect(-64, -528, 128, 18); for (let i = 0; i < 8; i++) { g.fillStyle = '#f3e3c0'; g.fill(poly([[-56 + i * 16, -519], [-49 + i * 16, -526], [-42 + i * 16, -519], [-49 + i * 16, -512]])); }
    for (let i = 0; i < 6; i++) { g.fillStyle = c.wall[0]; g.fill(poly([[-66 + i * 22, -560], [-66 + i * 22, -576], [-61 + i * 22, -588], [-50 + i * 22, -588], [-45 + i * 22, -576], [-45 + i * 22, -560]])); }
    box(0, -560, 62, 112, c.wall[0]); arch(-8, -580, 26, 66, c.ink); arch(-8, -580, 16, 54, c.win);
    const D = sp([[-30, -672], [-32, -696], [0, -730], [32, -696], [30, -672]]); g.fillStyle = c.wall[1]; g.fill(D); g.strokeStyle = c.ink; g.lineWidth = 4; g.stroke(D);
    line([[0, -728], [0, -806]], c.ink, 5); [[-744, 12], [-768, 9], [-788, 6]].forEach(([y, r]) => { g.fillStyle = '#f2bf4a'; g.fill(ell(0, y, r)); g.strokeStyle = c.ink; g.lineWidth = 3; g.stroke(ell(0, y, r)); });
  });
}
function palm(x, y, s, p) { const c = PAL[p]; grp(x, y, 0, s, () => { line([[0, 0], [8, -120], [-4, -260]], c.ink, 22); line([[0, 0], [8, -120], [-4, -260]], p === 'night' ? '#5a3050' : '#9c6448', 13); for (let i = 0; i < 11; i++) { const a = -PI * .5 + (i - 5) * .42, e = [-4 + cos(a) * 150, -262 + sin(a) * 90 + abs(i - 5) * 16 + 20]; const m = [-4 + cos(a) * 84, -290 + sin(a) * 70]; cel(sp([[-4, -262], m, e, e, [m[0] + 4, m[1] + 32]]), p === 'night' ? '#235a5c' : '#4d9a62', { lw: 3, ink: c.ink }); } }); }
function houses(p, w, y, k, hmin, hmax, seed, step) {
  const c = PAL[p]; for (let x = -40, i = 0; x < w; i++) {
    const bw = step * (.7 + rnd(seed + i) * .8), bh = lerp(hmin, hmax, rnd(seed + i * 3)), X = x, Y = y - bh; x += bw * .94;
    g.fillStyle = c.wall[k]; g.fillRect(X, Y, bw, bh + 400); strokes(X, Y, bw * .8, bh, 14, 'rgba(255,190,150,.13)', i + seed); g.fillStyle = c.shade; g.fillRect(X + bw * .76, Y, bw * .24, bh + 400);
    g.strokeStyle = c.ink; g.lineWidth = 4; g.strokeRect(X, Y, bw, bh + 400);
    if (rnd(seed + i * 5) > .4) for (let q = X + 4; q < X + bw - 16; q += 24) { g.fillStyle = c.wall[k]; g.fillRect(q, Y - 13, 15, 14); g.strokeRect(q, Y - 13, 15, 12); g.fillRect(q + 2, Y - 3, 11, 6); }
    else { g.fillStyle = c.wall[max(0, k - 1)]; g.fillRect(X - 6, Y - 10, bw + 12, 14); g.strokeRect(X - 6, Y - 10, bw + 12, 14); }
    for (let r = 0; r < floor(bh / 95); r++) for (let q = 0; q < floor(bw / 62); q++) { const wx = X + 34 + q * 60, wy = Y + 82 + r * 92; if (wx > X + bw - 20) continue; const lit = rnd(seed + i * 17 + r * 5 + q) > .45; arch(wx, wy, 32, 54, c.ink); arch(wx, wy - 3, 22, 44, lit ? c.win : c.wall[2]); if (lit && p === 'night') glow(wx, wy - 22, 66, 'rgba(255,170,70,.5)'); }
  }
}
const skyL = p => layer('sky' + p, 2600, 1300, (w, h) => sky(p, w, h));
const cityL = p => layer('city' + p, 2900, 1300, (w, h) => { houses(p, w, 900, 1, 90, 190, 3, 190); koutoubia(1050, 940, .98, p); palm(700, 900, 1, p); palm(1420, 920, .8, p); houses(p, w, 1040, 0, 90, 210, 40, 260); });
const roofL = p => layer('roof' + p, 2900, 1300, (w, h) => { houses(p, w, 1180, 2, 60, 170, 90, 330); });
const squareL = p => layer('sq' + p, 2900, 1300, (w, h) => {
  const c = PAL[p]; houses(p, w, 830, 1, 150, 250, 21, 210); koutoubia(820, 800, .86, p); palm(560, 830, .9, p); palm(1640, 830, 1, p); houses(p, w, 850, 0, 70, 130, 61, 300);
  const G = g.createLinearGradient(0, 830, 0, 1300); G.addColorStop(0, c.ground[0]); G.addColorStop(1, c.ground[1]); g.fillStyle = G; g.fillRect(0, 836, w, 500);
  g.strokeStyle = 'rgba(30,8,50,.24)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = 846 + i * i * 6.4; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let i = -20; i < 50; i++) { g.beginPath(); g.moveTo(1450 + (i - 15) * 74, 836); g.lineTo(1450 + (i - 15) * 330, 1300); g.stroke(); }
  strokes(0, 850, w, 420, 200, 'rgba(255,200,160,.10)', 5);
  for (let i = 0; i < 9; i++) { // food stalls
    const x = 60 + i * 340 + rnd(i) * 60; if (i === 4) continue; const cs = [['#c8323c', '#f5e6c8'], ['#1f8f8a', '#f5e6c8'], ['#e09a2a', '#f5e6c8']][i % 3];
    g.fillStyle = c.wall[2]; g.fillRect(x - 84, 800, 168, 70); g.strokeStyle = c.ink; g.lineWidth = 4; g.strokeRect(x - 84, 800, 168, 70); for (const s of [-1, 1]) line([[x + s * 86, 872], [x + s * 86, 716]], c.ink, 8);
    for (let j = 0; j < 7; j++) { const a = x - 105 + j * 30; g.fillStyle = cs[j % 2]; const q = poly([[a + 10, 690], [a + 40 - 8, 690], [a + 30, 736], [a, 736]]); g.fill(q); g.fillStyle = cs[j % 2]; g.fill(ell(a + 15, 736, 15, 11)); } line([[x - 96, 688], [x + 98, 688]], c.ink, 5);
    for (let j = 0; j < 9; j++) { g.fillStyle = ['#f09a2c', '#e0512c', '#f2cc4a'][j % 3]; g.fill(ell(x - 66 + j * 16, 794 - (j % 2) * 8, 11)); }
    if (p === 'night') { glow(x, 770, 190, 'rgba(255,160,60,.6)'); g.fillStyle = '#fff0b8'; g.fill(ell(x, 752, 9, 13)); }
  }
  if (p === 'night') for (let i = 0; i < 9; i++) if (i !== 4) grp(60 + i * 340 + rnd(i) * 60, 905, 0, 1, () => { g.scale(1, .2); glow(0, 0, 330, 'rgba(255,140,60,.55)'); });
  g.strokeStyle = c.ink; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 8; i++) { g.moveTo(i * 380, 640); g.quadraticCurveTo(i * 380 + 190, 740, i * 380 + 380, 640); } g.stroke();
  for (let i = 0; i < 40; i++) { const u = (i % 5 + .5) / 5, x = floor(i / 5) * 380 + u * 380, y = 640 + 100 * 2 * u * (1 - u) + 8; cel(sp([[x - 9, y], [x, y - 7], [x + 9, y], [x + 7, y + 20], [x, y + 28], [x - 7, y + 20]]), ['#ffb63e', '#ff6a4a', '#4fd6c4'][i % 3], { lw: 2.5, ink: c.ink, shade: 0 }); if (p === 'night') glow(x, y + 10, 62, 'rgba(255,170,80,.55)'); }
});
function fountain(x, y, s, flow, t) { grp(x, y, 0, s, () => {
  cel(sp([[-170, -60], [-150, 10], [0, 30], [150, 10], [170, -60], [170, -60], [0, -38]]), '#2a8f93', { lw: 5 }); for (let i = -5; i <= 5; i++) { g.fillStyle = i % 2 ? '#f3e3c0' : '#e0a53a'; g.fill(poly([[i * 27, -28 + abs(i) * -2], [i * 27 + 12, -12 - abs(i) * 2], [i * 27, 4 - abs(i) * 2], [i * 27 - 12, -12 - abs(i) * 2]])); }
  cel(ell(0, -60, 170, 26), '#f0dfc0', { lw: 5 }); g.fillStyle = flow > .2 ? '#3aa9e8' : '#4b2f42'; g.fill(ell(0, -60, 146, 19));
  cel(sp([[-22, -56], [-14, -170], [14, -170], [22, -56]]), '#f0dfc0', { lw: 4 }); cel(sp([[-74, -196], [-50, -164], [0, -156], [50, -164], [74, -196], [74, -196], [0, -186]]), '#2a8f93', { lw: 4 });
  if (flow > .02) { for (let i = 0; i < 13; i++) { const a = (i - 6) / 6, h = 190 * flow; line([[0, -190], [a * 40, -190 - h * (1 - a * a * .4)], [a * 100, -190 - h * .4], [a * 132, -62]], i % 2 ? '#8fe6ff' : '#eafcff', 8 * flow); } for (let i = 0; i < 26; i++) { const k = (t * 1.3 + rnd(i)) % 1, a = rnd(i * 3) * 2 - 1; g.fillStyle = '#eafcff'; g.fill(ell(a * 170 * k, -190 - 260 * flow * sin(PI * k * .8) + k * 60, 6)); } glow(0, -180, 260 * flow, 'rgba(70,190,255,.6)'); }
}); }
function person(x, y, s, col, t, run) { grp(x, y, 0, s, () => { const b = run ? abs(sin(t * 14 + x)) * -12 : 0; g.translate(0, b); if (run) g.rotate(.16); for (const q of [-1, 1]) line([[q * 10, -50], [q * 12 + (run ? sin(t * 14 + x) * q * 26 : 0), -4]], '#2a1530', 12); cel(sp([[-26, -150], [-40, -34], [40, -34], [26, -150], [0, -164]]), col, { lw: 4 }); cel(sp([[-24, -150], [-26, -186], [-6, -226], [-6, -226], [20, -200], [26, -168], [18, -148]]), col, { lw: 4 }); g.fillStyle = '#6b3c34'; g.fill(ell(12, -172, 11, 15)); if (run) for (const q of [0, 1]) line([[20, -136], [52, -170 + q * 22 + sin(t * 16 + q) * 8]], col, 13); }, abs(s)); }

const soft = (name, src, px) => layer(name + '_b' + px, src.width, src.height, () => { g.filter = `blur(${px}px)`; g.drawImage(src, 0, 0); g.filter = 'none'; });
// out-of-focus foreground: hanging lanterns and hooded onlookers
const foreL = () => layer('fore', 2600, 1080, () => { g.filter = 'blur(9px)'; for (let i = 0; i < 7; i++) { const x = 90 + i * 410, y = 60 + rnd(i) * 70; line([[x, -20], [x, y]], '#1c0c30', 7); g.fillStyle = ['#ff9a3a', '#ff5a4a', '#3fc9b8'][i % 3]; g.fill(poly([[x - 34, y], [x, y - 26], [x + 34, y], [x + 26, y + 62], [x, y + 88], [x - 26, y + 62]])); glow(x, y + 30, 170, 'rgba(255,160,70,.6)'); }
  for (let i = 0; i < 9; i++) { const x = i * 310 + rnd(i * 3) * 90, y = 1120 + rnd(i) * 40; g.fillStyle = '#1a0a2c'; g.fill(sp([[x - 130, y + 60], [x - 90, y - 90], [x - 44, y - 130], [x - 10, y - 220], [x - 10, y - 220], [x + 44, y - 140], [x + 90, y - 90], [x + 130, y + 60]])); } g.filter = 'none'; });
