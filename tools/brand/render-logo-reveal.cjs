#!/usr/bin/env node
// Renders web/public/brand/logo-reveal/index.html frame-by-frame (deterministic,
// no realtime dropped frames) and encodes a 1920x1080 60fps H.264 MP4 via ffmpeg.
//
//   node tools/brand/render-logo-reveal.cjs [out.mp4] [--fps 60] [--frames N]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const root = path.resolve(__dirname, '../..');
const out = path.resolve(args.find(a => a.endsWith('.mp4')) || path.join(root, 'web/public/brand/logo-reveal/logo-reveal.mp4'));
const fps = Number(opt('--fps', 60));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(root, 'web/public/brand/logo-reveal/index.html') + '?render=1');
  await page.evaluate(() => Promise.all([...document.querySelectorAll('.layer')].map(el => new Promise(r => {
    const img = new Image(); img.onload = img.onerror = r; img.src = getComputedStyle(el).backgroundImage.slice(5, -2);
  }))));
  const duration = await page.evaluate(() => window.DURATION);
  const frames = Number(opt('--frames', Math.round(duration * fps)));

  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-f', 'image2pipe', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });

  for (let f = 0; f < frames; f++) {
    await page.evaluate(t => window.renderAt(t), f / fps);
    ff.stdin.write(await page.screenshot({ type: 'png' }));
    if (f % 60 === 0) process.stdout.write(`frame ${f}/${frames}\n`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c ? rej(new Error('ffmpeg exit ' + c)) : res())));
  await browser.close();
  console.log('wrote', out);
})().catch(e => { console.error(e); process.exit(1); });
