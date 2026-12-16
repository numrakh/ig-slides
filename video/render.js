// Render an HTML animation scene to an MP4 (or a single still) with Playwright + ffmpeg.
//
// Usage:
//   node render.js <scene.html> <out.mp4> [--audio track.mp3] [--fps 30] [--duration 6]
//   node render.js <scene.html> <out.jpg> --still 2.5        (one frame at t=2.5s, for checking)
//
// Scene contract (see AGENTS.md):
//   <meta name="video" content="width=1080,height=1920,duration=6,fps=30">
//   CSS animations / transitions / Web Animations are paused and seeked to each frame's time,
//   so they render frame-exact. Optional: define window.renderFrame = (t) => {...} (t in seconds)
//   for anything driven by JS (counters, canvas, typing effects).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf('--' + name); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const audio = flag('audio'), fpsArg = flag('fps'), durArg = flag('duration'), still = flag('still');
const [scenePath, outPath] = args;
if (!scenePath || !outPath) { console.error('usage: node render.js scene.html out.mp4 [--audio a.mp3] [--fps 30] [--duration 6] [--still t]'); process.exit(1); }

(async () => {
  const browser = await chromium.launch();
  const probe = await browser.newPage();
  await probe.goto('file://' + path.resolve(scenePath));
  const meta = await probe.evaluate(() => {
    const m = document.querySelector('meta[name=video]');
    const o = {};
    (m ? m.content : '').split(',').forEach(kv => { const [k, v] = kv.split('=').map(s => s.trim()); if (k) o[k] = Number(v); });
    return o;
  });
  await probe.close();
  const width = meta.width || 1080, height = meta.height || 1920;
  const fps = Number(fpsArg || meta.fps || 30), duration = Number(durArg || meta.duration || 5);

  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto('file://' + path.resolve(scenePath));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))));

  const seek = (t) => page.evaluate((t) => {
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
    if (typeof window.renderFrame === 'function') window.renderFrame(t);
  }, t);

  if (still !== undefined) {
    await seek(Number(still));
    await page.screenshot({ path: outPath, type: outPath.endsWith('.png') ? 'png' : 'jpeg', ...(outPath.endsWith('.png') ? {} : { quality: 92 }) });
    await browser.close();
    console.log(`still t=${still}s -> ${outPath}`);
    return;
  }

  const ff = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
  if (audio) ff.push('-i', audio);
  ff.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-r', String(fps));
  if (audio) ff.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  ff.push('-movflags', '+faststart', outPath);
  const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => enc.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exited ' + c))));

  const total = Math.round(duration * fps);
  for (let f = 0; f < total; f++) {
    await seek(f / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!enc.stdin.write(buf)) await new Promise(r => enc.stdin.once('drain', r));
    if (f % fps === 0) process.stdout.write(`\r${f}/${total} frames`);
  }
  enc.stdin.end();
  await done;
  await browser.close();
  console.log(`\r${total}/${total} frames -> ${outPath} (${width}x${height}, ${fps}fps, ${duration}s)`);
})().catch(e => { console.error(e); process.exit(1); });
