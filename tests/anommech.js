/* The Anomaly's mech walker (7): it transforms (the shell rises into the cockpit, the halo becomes the hips, the legs unfold), stands about 5 m tall,
   walks with W (thumping footfalls), strides faster with Shift, turns with A/D, fires its shoulder cannons with B, and its stomp (Space) knocks down the
   people round it and flings the traffic; 7 turns it back into the car.
   usage: node tests/anommech.js ; env OUT=dir for a frame sequence (every other frame) */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, set: { quality: 'low', traffic: 'high', peds: 'high', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0, k = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const run = async (n, orbit) => { for (let i = 0; i < n; i++) { const img = await page.evaluate(([shoot, orbit]) => { const g = window.__game, c = g.car, cam = g.camera; window.__now += 33; g.frame(window.__now); if (!shoot) return null;
      if (orbit) { window.__f = (window.__f || 0) + 1; const a = 0.7 + window.__f * 0.008; g.Cam.hold = true; cam.position.set(c.x + Math.sin(c.yaw + a) * 13, c.y + 4.2, c.z + Math.cos(c.yaw + a) * 13); cam.lookAt(c.x, c.y + 2.4, c.z); cam.updateMatrixWorld(); }
      g.renderNow(); g.Cam.hold = false; return g.renderer.domElement.toDataURL('image/jpeg', 0.82); }, [!!OUT && i % 2 === 0, orbit]); if (img) fs.writeFileSync(path.join(OUT, 'm' + String(k++).padStart(4, '0') + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); } };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 13; g.applyCar('anomaly', true);
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); g.Cam.view = 2; for (let i = 0; i < 120; i++) { window.__now += 33; g.frame(window.__now); } g.Wanted.stars = 0; });
  await run(6, true); await page.evaluate(() => { const g = window.__game; g.key('Digit7', true); g.key('Digit7', false); }); await run(96, true);
  const a = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car, P = A.grp.userData.parts, v = new THREE.Vector3(); P.hull.getWorldPosition(v); const gh = g.terrainHeight(c.x, c.z);
    return { mk: A.mk, mkh: A.mkh, cockpit: +(v.y - gh).toFixed(2), legs: P.mkL0.visible && P.mkK1.visible && P.mkA0.visible, chest: P.mkT.visible, cannons: P.mkG0.visible && P.mkG1.visible, ring: !P.ring.visible && P.mkR.visible }; });
  console.log(JSON.stringify(a));
  ok(a.mk && a.mkh === 1 && a.legs && a.chest && a.cannons && a.ring, '7: The Anomaly becomes the mech (legs, chest, hip ring, shoulder cannons)');
  ok(a.cockpit > 3.8 && a.cockpit < 4.8, 'its cockpit (the shell) rides ' + a.cockpit + ' m up');
  const w0 = await page.evaluate(() => { const g = window.__game, c = g.car; window.__p0 = [c.x, c.z]; g.AF.steps = 0; g.key('KeyW', true); return 0; }); void w0; await run(150, false);
  const w = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; const r = { dist: +Math.hypot(c.x - window.__p0[0], c.z - window.__p0[1]).toFixed(1), v: +A.mv.toFixed(1), steps: A.steps, feet: +(c.y - g.terrainHeight(c.x, c.z)).toFixed(2) }; g.key('ShiftLeft', true); window.__p0 = [c.x, c.z]; return r; });
  await run(60, false); const w2 = await page.evaluate(() => { const g = window.__game, A = g.AF; const r = { v: +A.mv.toFixed(1) }; g.key('ShiftLeft', false); g.key('KeyW', false); g.key('KeyA', true); window.__y0 = g.car.yaw; return r; });
  await run(30, false); const tn = await page.evaluate(() => { const g = window.__game; g.key('KeyA', false); return +(g.car.yaw - window.__y0).toFixed(2); });
  console.log(JSON.stringify({ w, w2, tn }));
  ok(w.dist > 20 && w.v > 6 && w.steps >= 6, 'W walks it ' + w.dist + ' m in 5 s (' + w.steps + ' thumping footfalls)');
  ok(w2.v > 10, 'Shift strides out (' + w2.v + ' m/s)'); ok(tn > 0.8, 'A turns it (' + tn + ' rad)'); ok(w.feet > -0.2 && w.feet < 0.4, 'its feet stay on the ground');
  /* stomp among people and cars */
  const st = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } };
    const ps = g.Peds.list.filter((p) => p.state === 'walk' && !p.cop).slice(0, 3); ps.forEach((p, i) => { p.x = c.x + 4 + i; p.z = c.z + 2; p.y = c.y - 0.12; p.state = 'stand'; });
    const d = g.Dyn.list.filter((q) => !q.free).sort((p2, q2) => Math.hypot(p2.x - c.x, p2.z - c.z) - Math.hypot(q2.x - c.x, q2.z - c.z))[0]; if (d) { c.x = d.x + 5; c.z = d.z; ps.forEach((p, i) => { p.x = c.x + 3 + i * 0.5; p.z = c.z + 2.5; p.y = g.terrainHeight(p.x, p.z); p.state = 'stand'; }); } window.__run(1); g.key('Space', true); window.__run(3); g.key('Space', false); window.__run(25);
    return { peds: ps.length, down: ps.filter((p) => p.state === 'down').length, car: d ? !!d.free : null, stars: g.Wanted.stars }; });
  console.log(JSON.stringify(st));
  ok(st.peds > 0 && st.down === st.peds && st.car === true, 'Space stomps: everyone near knocked down (' + st.down + '/' + st.peds + ', no blood), the car beside it flung');
  await page.evaluate(() => { const g = window.__game; g.AF.shots = 0; g.key('KeyB', true); }); await run(10, false);
  const f = await page.evaluate(() => { const g = window.__game; g.key('KeyB', false); return g.AF.shots; });
  ok(f > 0, 'B fires the shoulder cannons (' + f + ' shots)');
  await page.evaluate(() => { const g = window.__game; g.key('Digit7', true); g.key('Digit7', false); }); await run(100, true);
  const b = await page.evaluate(() => { const g = window.__game, A = g.AF, P = A.grp.userData.parts; return { mk: A.mk, mkh: A.mkh, hull: P.hull.visible, legs: P.mkL0.visible, ring: P.ring.visible }; });
  console.log(JSON.stringify(b));
  ok(!b.mk && b.mkh === 0 && b.hull && !b.legs && b.ring, '7 again: it folds back into The Anomaly');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
