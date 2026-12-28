// Renders the landing page's scroll film from site-film/scene.html.
// Usage: node site-film/render.js stills 0 .5 1 ...   -> previews in stills/
//        node site-film/render.js labels 88 132      -> refreshes label positions in film.json for those frames
//        node site-film/render.js film [frames/clip]  -> site/assets/clip-*.mp4, still-*.webp, film.json
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');

const root = path.join(__dirname, '..'), out = path.join(root, 'site', 'assets');
const mime = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(8766);


const CLIPS = 4;
(async () => {
  const mode = process.argv[2] || 'stills';
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('console', m => /ReadPixels/.test(m.text()) || console.log('[page]', m.text())); page.on('pageerror', e => console.log('[err]', e.message));
  await page.goto('http://localhost:8766/site-film/scene.html');
  await page.waitForFunction('window.ready === true', null, { timeout: 300000 });
  // points the page's labels are pinned to, picked in the frame where the land is finished
  await page.evaluate(m => { window.dry = m === 'labels'; renderAt(1); setAnchor('peak', pick(.775, .1)); setAnchor('forest', pick(.27, .4)); setAnchor('shore', pick(.69, .625)); }, mode);
  const GRADE = "eq=contrast=1.05:saturation=1.06,colorbalance=rs=.02:bs=.01:rh=.03:bh=-.04,vignette=PI/7";
  if (mode === 'labels') {
    const file = path.join(out, 'film.json'), film = JSON.parse(fs.readFileSync(file)), n = film.perClip;
    for (let i = +process.argv[3]; i <= +process.argv[4]; i++) { const c = Math.floor(i / n); film.frames[i] = await page.evaluate(t => renderAt(t), c + (i - c * n) / (n - 1)); }
    fs.writeFileSync(file, JSON.stringify(film));
  } else if (mode === 'stills') {
    fs.mkdirSync(path.join(root, 'stills'), { recursive: true });
    console.log('trees', await page.evaluate('TREES'));
    for (const t of process.argv.slice(3).map(Number)) {
      console.log(t, JSON.stringify(await page.evaluate(t => renderAt(t), t)));
      await page.screenshot({ path: path.join(root, 'stills', `s${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 92 });
    }
  } else {
    const N = +(process.argv[3] || 108), meta = [], run = (a) => new Promise(r => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }).on('close', r));
    for (let c = 0; c < CLIPS; c++) {
      const file = path.join(root, `master-${c + 1}.mp4`);   // near-lossless master, git-ignored
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '10', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let i = 0; i < N; i++) {
        meta.push(await page.evaluate(t => renderAt(t), c + i / (N - 1)));
        const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
        if (i === 0) fs.writeFileSync(path.join(root, 'stills', `joint-${c}.jpg`), buf);
        if (c === CLIPS - 1 && i === N - 1) fs.writeFileSync(path.join(root, 'stills', `joint-${CLIPS}.jpg`), buf);
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      }
      ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('clip', c + 1);
    }
    const x = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
    for (let c = 1; c <= CLIPS; c++) {
      await run(['-i', path.join(root, `master-${c}.mp4`), '-vf', GRADE, '-crf', ['25', '27', '30', '27'][c - 1], ...x, path.join(out, `clip-${c}.mp4`)]);
      await run(['-i', path.join(root, `master-${c}.mp4`), '-vf', GRADE + ',scale=1280:-2', '-crf', '25', ...x, path.join(out, `clip-${c}-m.mp4`)]);
    }
    for (let c = 0; c <= CLIPS; c++) await run(['-i', path.join(root, 'stills', `joint-${c}.jpg`), '-vf', GRADE, '-quality', '84', path.join(out, `still-${c}.webp`)]);
    fs.writeFileSync(path.join(out, 'film.json'), JSON.stringify({ perClip: N, frames: meta }));
  }
  await browser.close(); server.close();
})();
