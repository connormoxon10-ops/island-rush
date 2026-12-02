/* Screenshot tour for comparing graphics settings: the same eight shots (a car close-up, city by day, Neo Haven at night, the harbour at sunset,
   the desert, the alpine town, the farm and the city from the air) through the real renderer and post chain.
   usage: QUALITY=hyper OUT=dir node tests/shots.js   (QUALITY low | med | high | hyper; ONLY=name,name to pick shots; W, H for size) */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || __dirname, QUALITY = process.env.QUALITY || 'high', W = +process.env.W || 1280, H = +process.env.H || 720, ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
/* [name, town, time of day, camera: along the road, beside it, height; look at: along, height; fov] */
const SHOTS = [
  ['hero', 6, 17.4, [-4.4, 3.4, 1.0], [0.4, 0.55], 50],
  ['city_day', 6, 11.5, [-9, 0.8, 1.9], [30, 3.2], 62],
  ['metro_night', 13, 22.4, [-8, 1.2, 1.7], [30, 4.5], 62],
  ['harbor_sunset', 0, 18.55, [-10, 2.5, 3.2], [40, 2.5], 62],
  ['desert', 1, 14.8, [-8, 1.6, 2.1], [40, 1.6], 62],
  ['alpine', 4, 8.7, [-9, 2, 2.4], [40, 3], 62],
  ['farm', 2, 16.9, [-8, 2, 2], [40, 2], 62],
  ['aerial', 6, 9.6, [-260, 40, 190], [40, 0], 50]
];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  page.on('console', (m) => { if (m.type() === 'error') logs.push('CONSOLE: ' + m.text().slice(0, 300)); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript((o) => { window.__noAdapt = true; window.__DBG = o.d; try { localStorage.setItem('island-rush-v1', JSON.stringify({ set: { quality: o.q, traffic: 'high', cycle: 0, hud: false } })); } catch (e) { /* ignore */ } }, { q: QUALITY, d: +(process.env.DBG || 0) });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 170000 });
  await page.evaluate(() => { const g = window.__game; window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.Cam.hold = true;
    document.querySelectorAll('.panel, #menu, #title, #ui, #hud').forEach((e) => { e.style.display = 'none'; }); });
  for (const s of SHOTS) {
    if (ONLY && !ONLY.includes(s[0])) continue;
    const t0 = Date.now();
    /* warm up small (streaming, lights, the reflection probe), then draw the last frames at full size */
    await page.setViewportSize({ width: 192, height: 108 }); await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    const name = await page.evaluate((s) => {
      const [, ti, tod, c, l, fov] = s, g = window.__game, T = g.towns[ti], cam = g.camera, P = {};
      g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, P);
      const yaw = Math.atan2(P.tx, P.tz); g.spawnAt(P.x, P.z, yaw); g.loadAround(P.x, P.z, 40);
      g.App.tod = tod; g.App.time = 50; g.save.set.cycle = 0;
      const sx = P.tz, sz = -P.tx;
      window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.App.time = 50; window.__place(); g.frame(window.__now); } };
      window.__place = () => { cam.position.set(P.x + P.tx * c[0] + sx * c[1], g.car.y + c[2], P.z + P.tz * c[0] + sz * c[1]); cam.lookAt(P.x + P.tx * l[0], g.car.y + l[1], P.z + P.tz * l[0]); cam.fov = fov; cam.updateProjectionMatrix(); };
      window.__run(14); if (g.Q().probe) g.Env.probe(); else g.Env.refresh(); window.__run(2); return T.name;
    }, s);
    await page.setViewportSize({ width: W, height: H }); await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    const r = await page.evaluate(() => { const g = window.__game; g.Post.dbg = +(window.__DBG || 0); window.__run(1); const t = performance.now(); window.__run(1); const ms = performance.now() - t;
      return { url: g.renderer.domElement.toDataURL('image/jpeg', 0.92), ms, size: g.renderer.domElement.width + 'x' + g.renderer.domElement.height }; });
    r.name = name;
    fs.writeFileSync(path.join(OUT, s[0] + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(s[0].padEnd(14), r.name.padEnd(14), r.size, 'frame', r.ms.toFixed(0) + ' ms', '(' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  }
  console.log(logs.length ? logs.slice(0, 10).join('\n') : 'no page errors');
  await browser.close(); process.exit(logs.some((l) => l.startsWith('PAGEERROR')) ? 1 : 0);
})();
