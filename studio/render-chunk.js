#!/usr/bin/env node
/* 3D Kaz chunk renderer — renders a contiguous frame range so a video can be
   split across GitHub Actions workers.
   usage: node render-chunk.js <project-dir> --chunk 0 --chunks 20 --size 1080x1920 --out chunk-0.mp4 */
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn, spawnSync } = require('child_process');

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const project = path.resolve(args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1]?.startsWith('--') !== true) || args[0] || '.');
const studio = __dirname;
const [W, H] = String(flag('size', '1080x1920')).split('x').map(Number);
const FPS = +flag('fps', 30);
const chunk = +flag('chunk', 0), chunks = +flag('chunks', 1);
const outName = flag('out', `chunk-${chunk}.mp4`);

function die(m) { console.error('3D Kaz: ' + m); process.exit(1); }
if (!fs.existsSync(path.join(project, 'shots.js'))) die(`no shots.js in ${project}`);
if (spawnSync('ffmpeg', ['-version']).status !== 0) die('ffmpeg is not installed or not on PATH');
const threePath = [path.join(studio, 'node_modules/three/build/three.min.js'), path.join(project, 'node_modules/three/build/three.min.js')].find(fs.existsSync);
if (!threePath) die('three.js is missing — run "npm install" inside the studio folder first');
let chromium; try { ({ chromium } = require('playwright')); } catch { die('Playwright is missing — run "npm install playwright && npx playwright install chromium"'); }

const files = { '/three.min.js': threePath, '/kit.js': path.join(studio, 'kit.js'), '/shots.js': path.join(project, 'shots.js') };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = files[u] || (u === '/' ? path.join(studio, 'page.html') : null);
  if (!f) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(r);
});

(async () => {
  await new Promise(r => srv.listen(0, r));
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error('[shots.js error]', e.message); });
  await page.goto(`http://localhost:${port}/?w=${W}&h=${H}&fps=${FPS}`);
  await page.waitForFunction('window.KAZ_READY===true', null, { timeout: 30000 }).catch(() => die('page did not load: ' + (errors[0] || 'unknown error')));
  await page.evaluate(() => document.fonts.ready);
  const { durs } = await page.evaluate('window.KAZ_INFO()');
  if (!durs.length) die('shots.js registered no shots');
  const counts = durs.map(d => Math.round(d * FPS));
  const total = counts.reduce((a, b) => a + b, 0);
  const start = Math.floor(chunk * total / chunks), end = Math.floor((chunk + 1) * total / chunks);
  const bounds = []; let acc = 0;
  counts.forEach((c, i) => { bounds.push([acc, acc + c, i]); acc += c; });
  const locate = f => { for (const [a, b, i] of bounds) if (f >= a && f < b) return [i, f - a]; throw new Error('frame ' + f + ' out of range'); };
  console.log(`chunk ${chunk}/${chunks}: frames ${start}..${end - 1} (${end - start} frames, ${((end - start) / FPS).toFixed(2)}s) of ${total}`);

  const out = path.resolve(outName), tmp = out + '.tmp.mp4';
  const enc = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', String(FPS), tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise(r => enc.on('exit', r));
  let lastSi = -1;
  for (let f = start; f < end; f++) {
    const [si, lf] = locate(f);
    if (si !== lastSi) {
      if (lastSi >= 0) await page.evaluate(s => window.KAZ_FREE(s), lastSi);
      lastSi = si;
    }
    await page.evaluate(([s, fr]) => window.KAZ_DRAW(s, fr), [si, lf]);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!enc.stdin.write(buf)) await new Promise(r => enc.stdin.once('drain', r));
  }
  enc.stdin.end();
  if ((await done) !== 0) die('ffmpeg failed on chunk ' + chunk);
  fs.renameSync(tmp, out);
  if (errors.length) die('shots.js threw errors during the render');
  console.log(`done: ${out} (${end - start} frames)`);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
