// node render.js stills 3 9 14 ...   -> stills/tN.jpg
// node render.js video [fps] [workers] -> raw.mp4
const { chromium } = require('playwright'); const { spawn, execFileSync } = require('child_process'); const fs = require('fs'), path = require('path');
const here = f => path.join(__dirname, f);
async function open() { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => { console.error('[page error]', e.message); process.exitCode = 1; }); await p.goto('file://' + here('index.html')); await p.waitForFunction('window.ready===true', null, { timeout: 30000 }); return [b, p]; }
const grab = async (p, t, q) => Buffer.from((await p.evaluate(([t, q]) => { renderAt(t); return document.getElementById('c').toDataURL('image/jpeg', q); }, [t, q])).split(',')[1], 'base64');
(async () => {
  const [mode, ...a] = process.argv.slice(2);
  if (mode !== 'video') { fs.mkdirSync(here('stills'), { recursive: true }); const [b, p] = await open(); for (const t of a.map(Number)) fs.writeFileSync(here(`stills/t${t}.jpg`), await grab(p, t, .85)); return b.close(); }
  const fps = +(a[0] || 24), n = +(a[1] || 4), t0 = Date.now(); fs.mkdirSync(here('parts'), { recursive: true });
  const parts = await Promise.all([...Array(n)].map(async (_, w) => {
    const [b, p] = await open(), N = Math.round(await p.evaluate('TOTAL') * fps), s = Math.floor(N * w / n), e = Math.floor(N * (w + 1) / n), out = here(`parts/p${w}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '' + fps, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = s; i < e; i++) { if (!ff.stdin.write(await grab(p, i / fps, .95))) await new Promise(r => ff.stdin.once('drain', r)); if ((i - s) % 60 === 0) console.log(`worker ${w}: ${i - s}/${e - s} ${((Date.now() - t0) / 1000) | 0}s`); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); return out;
  }));
  fs.writeFileSync(here('parts/list.txt'), parts.map(f => `file '${f}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', here('parts/list.txt'), '-c', 'copy', here('raw.mp4')]); console.log('done');
})();
