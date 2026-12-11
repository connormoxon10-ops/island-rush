/* The Anomaly's tow: wreck it and an alien ship comes instead of the tow truck. It swoops in and hovers over the wreck, opens its hatch, the beam lifts the
   car up into it, the hatch closes, it flies off, and the car goes to the garage for repair, as with the truck. Any other car still gets the tow truck.
   usage: node tests/anomufo.js ; env OUT=dir for a frame sequence (every other frame) of the whole thing */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 15;
    g.applyCar('anomaly', true); const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.loadAround(x, z, 30); g.spawnAt(x, z, Math.PI / 2); g.Cam.view = 2; window.__run(20);
  });
  /* any other car: the tow truck as before (then called off) */
  const t = await page.evaluate(() => { const g = window.__game; const id = g.CARS.find((c) => c.id !== 'anomaly' && !c.hidden).id; g.applyCar(id, true); window.__run(10); g.car.health = 0; window.__run(40);
    const r = { id, on: g.Tow.on, ufo: g.Tow.ufo, truck: !!(g.Tow.g && g.Tow.g.visible), ship: !!(g.Ufo.g && g.Ufo.g.visible) }; g.Tow.abort(); g.car.health = 100; g.car.wrecked = 0; window.__run(5);
    g.applyCar('anomaly', true); const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.spawnAt(x, z, Math.PI / 2); window.__run(20); g.AF.shOn = false; g.AF.regenT = 999; g.car.health = 0; window.__run(1); return r; });
  console.log(JSON.stringify(t));
  /* step through it, recording what happens (and, with OUT, every other frame) */
  const seen = {}; let n = 0, k = 0;
  for (let i = 0; i < 700; i++) {
    const r = await page.evaluate((shoot) => { const g = window.__game, U = g.Ufo, c = g.car; window.__now += 33; g.frame(window.__now);
      const o = { ph: U.phase, on: g.Tow.on, ufo: g.Tow.ufo, cy: c.y, gy: U.g ? U.g.position.y : 0, vis: U.g ? U.g.visible : false, beam: U.beam ? U.beam.visible : false, car: g.car.ext.visible, truck: !!(g.Tow.g && g.Tow.g.visible) };
      if (shoot) { g.renderNow(); o.img = g.renderer.domElement.toDataURL('image/jpeg', 0.82); } return o; }, !!OUT && (i % 2 === 0));
    if (r.img) { fs.writeFileSync(path.join(OUT, 'u' + String(k++).padStart(4, '0') + '.jpg'), Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; }
    if (!seen.start) seen.start = r; if (r.ph && !seen[r.ph]) seen[r.ph] = Object.assign({ i }, r); if (r.ph === 'arrive') seen.high = Math.max(seen.high || 0, r.gy - r.cy); if (r.ph === 'beam') seen.beamLast = r; if (r.truck) seen.truck = true;
    if (!r.on) { seen.end = Object.assign({ i }, r); break; } n++;
  }
  console.log(JSON.stringify(seen));
  ok(t.on && !t.ufo && t.truck && !t.ship, 'any other car (' + t.id + ') still gets the tow truck');
  ok(seen.start.on && seen.start.ufo, 'The Anomaly wrecked: the alien ship is on the job (no tow truck)');
  ok(seen.arrive && seen.high > 100, 'it comes in from high in the sky (' + Math.round(seen.high) + ' m up)');
  ok(seen.beam && seen.beam.gy - seen.beam.cy > 12 && seen.beamLast.beam, 'it hovers over the wreck and the tractor beam comes down');
  ok(seen.close && seen.close.cy - seen.arrive.cy > 10 && !seen.close.car, 'the beam lifts the car up into the ship');
  ok(seen.depart && seen.end && !seen.truck, 'the ship flies off with it and the job ends (no truck at any point)');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
