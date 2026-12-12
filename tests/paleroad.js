/* The pale thing's road scares (15_secretpale.js), while driving the Anomaly: it stands in the road ahead and steps aside at the last moment,
   or leaps onto the roof; it chases the car on all fours, runs beside the window, then leaps on; it drops onto the roof; each time it rides
   for a few seconds, then springs off and is left behind. Never any damage. First and third person.
   usage: node tests/paleroad.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, car: 'anomaly', set: { quality: 'low', traffic: 'off', peds: 'off', suits: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game; g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); g.save.set.dev = true; g.Dev.paleOut = 'win'; window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 22; window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } };
    /* the long flat runway: up to speed, then coast */
    window.__go = (view) => { const P = g.Pale; P.stop(); P.cool = 1e9; g.Cam.view = view; const x = g.Air.s.cx - 420, z = g.Air.s.cz - 30; g.loadAround(x, z, 60); g.spawnAt(x, z, Math.PI / 2); g.car.lights = true; window.__run(10); g.key('KeyW', true); window.__run(75); g.key('KeyW', false); };
    /* run until a phase (or a frame budget); returns what happened */
    window.__until = (fn, n) => { const seen = {}; let i = 0; for (; i < n; i++) { window.__run(1); const s = g.Pale.st(); if (s.ph) seen[s.ph] = (seen[s.ph] || 0) + 1; if (fn(s)) break; } return { seen, i, s: g.Pale.st() }; }; });
  const near = () => page.evaluate(() => { const g = window.__game, h = g.Pale.st().head, c = g.car; return h ? { car: +Math.hypot(h[0] - c.x, h[2] - c.z).toFixed(2), up: +(h[1] - c.y).toFixed(2), cam: +Math.hypot(h[0] - g.camera.position.x, h[1] - g.camera.position.y, h[2] - g.camera.position.z).toFixed(2) } : null; });
  /* 1. in the road, then steps aside */
  const r1 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__go(2); const sp = g.car.speed, okF = P.force('road'); if (!okF) return { okF, sp }; P.R.leap = false; window.__run(20); const s0 = P.st(); return { okF, sp, s0 }; });
  console.log(JSON.stringify(r1)); ok(r1.okF && r1.s0 && r1.s0.ph === 'stand' && r1.s0.body, 'driving along: it stands in the road ahead, in your headlights');
  await shot('road_stand');
  const r1b = await page.evaluate(() => { const g = window.__game, hp = g.car.health; const u = window.__until((s) => !s.on, 400); return Object.assign(u, { hp0: hp, hp: g.car.health }); });
  console.log(JSON.stringify(r1b.seen)); ok(r1b.seen.aside > 0 && !r1b.s.on, 'at the last moment it steps aside and watches you pass'); ok(r1b.hp === r1b.hp0, '...and nothing is harmed');
  /* 2. in the road, then leaps onto the roof (first person) */
  const r2 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__go(0); const okF = P.force('road'); if (!okF) return { okF }; P.R.leap = true; return Object.assign(window.__until((s) => s.ph === 'qte', 400), { okF }); });
  console.log(JSON.stringify(r2.seen)); ok(r2.okF && r2.seen.leap > 0 && r2.s.ph === 'qte', 'or it leaps onto your roof at the last moment (and the quicktime starts)');
  await page.evaluate(() => window.__run(25)); const n2 = await near(); console.log(JSON.stringify(n2));
  ok(n2 && n2.cam < 2.2, 'first person: its head is right there at your window (' + (n2 && n2.cam) + ' m)');
  await shot('roof_fp');
  const r2b = await page.evaluate(() => window.__until((s) => !s.on, 500)); console.log(JSON.stringify(r2b.seen)); ok(r2b.seen.thrown > 0 && !r2b.s.on, 'win the quicktime and it is thrown off and left behind');
  /* 3. the chase (third person) */
  const r3 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__go(2); const okF = P.force('chase'); if (!okF) return { okF }; return Object.assign(window.__until((s) => s.ph === 'beside', 300), { okF }); });
  console.log(JSON.stringify(r3.seen)); ok(r3.okF && r3.s.ph === 'beside', 'it gallops up behind the car on all fours and keeps up');
  await page.evaluate(() => window.__run(15)); const n3 = await near(); console.log(JSON.stringify(n3)); ok(n3 && n3.car > 2 && n3.car < 7, 'it runs right beside the car (' + (n3 && n3.car) + ' m), head turned to look at you');
  await shot('chase_beside');
  const r3b = await page.evaluate(() => window.__until((s) => s.ph === 'qte', 200)); ok(r3b.s.ph === 'qte', 'then it leaps onto the roof');
  await page.evaluate(() => window.__run(25)); const n3b = await near(); console.log(JSON.stringify(n3b)); ok(n3b && n3b.car < 4 && n3b.up > 0.8, 'third person: it hangs over the side of the car, its head at your window');
  await shot('roof_tp');
  /* 4. the drop onto the roof */
  const r4 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__go(2); const okF = P.force('roof'); if (!okF) return { okF }; return Object.assign(window.__until((s) => s.ph === 'qte', 300), { okF }); });
  console.log(JSON.stringify(r4.seen)); ok(r4.okF && r4.seen.drop > 0 && r4.s.ph === 'qte', 'it drops onto your roof from above');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
