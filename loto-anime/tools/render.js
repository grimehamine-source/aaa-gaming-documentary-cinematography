// node tools/render.js stills <page> <outdir> [name...]        one JPEG per name / time
// node tools/render.js cues <page> <out.json>                      timeline (shots, cues, marks) for the audio mix
// node tools/render.js frames <page> <out.mp4> <fps> <from> <to> [crf]   range of frames -> video segment
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const [mode, page, out, ...rest] = process.argv.slice(2);
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); let bad = 0;
  p.on('console', m => { const t = m.text(); if (!/GPU stall|GL Driver Message/.test(t)) console.log('[page]', t.slice(0, 1500)); }); p.on('pageerror', e => { bad = 1; console.log('[err]', e.stack || e.message); });
  const t0 = Date.now(); await p.goto(`http://localhost:${port}/loto-anime/${page}`); await p.waitForFunction('window.ready===true||window.failed', null, { timeout: 240000 }); if (await p.evaluate('window.failed')) { console.log('FAILED', await p.evaluate('String(window.failed)')); process.exit(1); } console.log('ready', Date.now() - t0, 'ms');
  const grab = async t => Buffer.from((await p.evaluate(async t => { await window.renderAt(t); return window.grab(); }, t)).split(',')[1], 'base64');
  if (mode === 'stills') { fs.mkdirSync(out, { recursive: true }); for (const n of rest) { const s = Date.now(), v = isNaN(+n) ? n : +n; fs.writeFileSync(path.join(out, `${String(n).replace(/[^\w.-]/g, '_')}.jpg`), await grab(v)); console.log('still', n, Date.now() - s, 'ms'); } }
  else if (mode === 'cues') fs.writeFileSync(out, JSON.stringify(await p.evaluate('window.film')));
  else {
    const [fps, a, z, crf] = rest.map(Number), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-tune', 'animation', '-level', '4.1', '-refs', '4', '-maxrate', '20M', '-bufsize', '25M', '-crf', String(crf || 16), '-g', String(fps * 2), '-x264-params', 'open-gop=0', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-threads', '1', out], { stdio: ['pipe', 'ignore', 'inherit'] });
    const s = Date.now(); for (let i = a; i < z; i++) { const buf = await grab(i / fps); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if ((i - a) % 48 === 0) console.log(`${path.basename(out)} ${i - a}/${z - a} ${((Date.now() - s) / 1000).toFixed(0)}s`); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('done', out, ((Date.now() - s) / 1000).toFixed(0) + 's');
  }
  await b.close(); server.close(); process.exit(bad);
})();
