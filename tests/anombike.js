/* The Anomaly's hover-bike (8): it transforms (the shell narrows into the body, the halo splits into two ring wheels, the seat and bars pop out), drives
   faster and grippier than the car form, leans into turns, and 8 turns it back.
   usage: node tests/anombike.js ; env OUT=dir for pictures */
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
  const shot = async (name, ang, dist, h) => { if (!OUT) return; const u = await page.evaluate(([ang, dist, h]) => { const g = window.__game, c = g.car, cam = g.camera; window.__now += 33; g.frame(window.__now); if (dist) { g.Cam.hold = true; cam.position.set(c.x + Math.sin(c.yaw + ang) * dist, c.y + h, c.z + Math.cos(c.yaw + ang) * dist); cam.lookAt(c.x, c.y + 0.7, c.z); cam.updateMatrixWorld(); } g.renderNow(); g.Cam.hold = false; return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }, [ang, dist, h]); fs.writeFileSync(path.join(OUT, name), Buffer.from(u.split(',')[1], 'base64')); };
  const r = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 14;
    g.applyCar('anomaly', true); const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.loadAround(x, z, 40); const go = (n) => { g.spawnAt(x, z, Math.PI / 2); window.__run(10); g.key('KeyW', true); window.__run(n); g.key('KeyW', false); return c.speed; };
    const v0 = go(120), T0 = g.tune.Tmax; g.spawnAt(x, z, Math.PI / 2); g.Cam.view = 2; window.__run(5); g.key('Digit8', true); g.key('Digit8', false); window.__run(70); const P = A.grp.userData.parts;
    const out = { v0, hb: A.hb, hbh: A.hbh, rings: P.hbR0.visible && P.hbR1.visible && !P.ring.visible, seat: P.hbB.visible, Tk: +(g.tune.Tmax / T0).toFixed(2) };
    return out; });
  await shot('bike_side.jpg', 1.45, 6, 1.6); await shot('bike_34.jpg', 0.6, 6.5, 2.0);
  const d = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car, x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.spawnAt(x, z, Math.PI / 2); window.__run(10); g.key('KeyW', true); window.__run(120); const v1 = c.speed;
    g.key('KeyA', true); let mx = 0; for (let i = 0; i < 40; i++) { window.__run(1); mx = Math.max(mx, Math.abs(A.hbLean)); } const lean = A.hbLean; return { v1, mx: +mx.toFixed(2), sign: Math.sign(lean) }; });
  await shot('bike_lean.jpg', 3.1, 7, 2.2);
  const b = await page.evaluate(() => { const g = window.__game, A = g.AF; g.key('KeyA', false); g.key('KeyW', false); window.__run(30); g.key('Digit8', true); g.key('Digit8', false); window.__run(70); const P = A.grp.userData.parts; return { hb: A.hb, hbh: A.hbh, ring: P.ring.visible, r0: P.hbR0.visible, T: g.tune.Tmax, hyB: !!A.hyB }; });
  console.log(JSON.stringify({ r, d, b }));
  ok(r.hb && r.hbh === 1 && r.rings && r.seat, '8: The Anomaly becomes the hover-bike (two ring wheels, seat and bars)');
  ok(r.Tk > 1.2 && d.v1 > r.v0 * 1.05, 'it is quicker than the car form (' + Math.round(d.v1 * 3.6) + ' against ' + Math.round(r.v0 * 3.6) + ' km/h after 4 s)');
  ok(d.mx > 0.25, 'it leans into a turn (' + d.mx + ' rad)');
  ok(!b.hb && b.hbh === 0 && b.ring && !b.r0 && !b.hyB, '8 again: back to The Anomaly, its own tune restored');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
