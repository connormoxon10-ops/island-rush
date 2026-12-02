/* Title screen: the car on show must look the same every frame. The rear-view mirror pass used to switch the cabin back on every few frames,
   so the dash and door cards flashed round the parked car. Renders 24 title frames, counts what is drawn each frame and compares the pixels
   over the car between frames.   usage: node tests/title.js ; env OUT=dir saves title_*.png */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route('**/three.min.js', (r) => r.fulfill({ path: path.resolve(__dirname, 'three.min.js'), contentType: 'application/javascript' }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  /* the saved view is the cockpit: that is when the mirror ran on the title */
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ set: { quality: 'med', view: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 170000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const r = await page.evaluate(() => {
    const g = window.__game; window.requestAnimationFrame = () => 0; let now = performance.now(); g.Cam.view = 0;
    const step = () => { now += 1000 / 60; g.frame(now); };
    for (let i = 0; i < 20; i++) step();
    const frames = [];
    for (let i = 0; i < 24; i++) { step(); frames.push({ mode: g.App.mode, cockpit: g.Cockpit.group.visible, calls: g.renderer.info.render.calls }); }
    return { frames, mirror: !!(g.Mirror && g.Mirror.rt) };
  });
  const modes = new Set(r.frames.map((f) => f.mode)), cock = r.frames.filter((f) => f.cockpit).length, calls = r.frames.map((f) => f.calls), spread = Math.max(...calls) - Math.min(...calls);
  ok(modes.size === 1 && modes.has('title'), 'on the title screen (' + [...modes].join() + ')');
  ok(cock === 0, 'the cabin stays hidden on every title frame (' + cock + ' of 24 showed it)');
  ok(spread < 40, 'the same amount is drawn every frame (draw calls ' + Math.min(...calls) + '-' + Math.max(...calls) + ')');
  /* pixels: two pictures 1 frame apart and 3 frames apart differ only by the slow camera drift */
  const shots = await page.evaluate(() => { const g = window.__game; let now = performance.now() + 1e6; const out = [];
    for (let i = 0; i < 6; i++) { now += 1000 / 60; g.frame(now); out.push(g.renderer.domElement.toDataURL('image/png')); } return out; });
  if (OUT) shots.forEach((u, i) => fs.writeFileSync(path.join(OUT, 'title_' + i + '.png'), Buffer.from(u.split(',')[1], 'base64')));
  const diffs = await page.evaluate(async (urls) => {
    const load = (u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = u; });
    const ims = await Promise.all(urls.map(load)), W = ims[0].width, H = ims[0].height, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
    const px = ims.map((im) => { cx.drawImage(im, 0, 0); return cx.getImageData(0, 0, W, H).data; });
    const d = []; for (let i = 1; i < px.length; i++) { let s = 0; for (let k = 0; k < px[i].length; k += 4) s += Math.abs(px[i][k] - px[i - 1][k]) + Math.abs(px[i][k + 1] - px[i - 1][k + 1]); d.push(s / (W * H * 2)); } return d;
  }, shots);
  const big = Math.max(...diffs), med = diffs.slice().sort((a, b) => a - b)[diffs.length >> 1];
  ok(big < med * 3 + 1.5, 'no frame jumps (frame-to-frame change ' + diffs.map((x) => x.toFixed(2)).join(', ') + ')');
  console.log(logs.length ? logs.slice(0, 10).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
