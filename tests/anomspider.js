/* The Anomaly's spider climber (9): the shell lifts on six jointed legs; it walks (W), turns (A/D), walks into a building and climbs it (W up),
   goes over the top onto the roof, and jumps off a wall with Space; 9 turns it back into the car.
   usage: node tests/anomspider.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, set: { quality: 'low', traffic: 'low', peds: 'low', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const run = (n) => page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }, n);
  const shot = async (name, side) => { if (!OUT) return; const img = await page.evaluate((side) => { const g = window.__game, c = g.car, cam = g.camera; g.Cam.hold = true;
      if (side) { const W = g.AF.spW, nx = W ? W.nx : Math.cos(c.yaw), nz = W ? W.nz : -Math.sin(c.yaw), sx = W ? -nz : nx, sz = W ? nx : nz; cam.position.set(c.x + nx * 7 + sx * 6, c.y + 1.5, c.z + nz * 7 + sz * 6); }
      else cam.position.set(c.x + Math.sin(c.yaw + 0.9) * 8, c.y + 3.5, c.z + Math.cos(c.yaw + 0.9) * 8);
      cam.lookAt(c.x, c.y + 1, c.z); cam.updateMatrixWorld(); g.renderNow(); g.Cam.hold = false; return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }, side);
    fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 13; g.applyCar('anomaly', true);
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); g.Cam.view = 2; for (let i = 0; i < 120; i++) { window.__now += 33; g.frame(window.__now); } g.Wanted.stars = 0; });
  await page.evaluate(() => { const g = window.__game; g.key('Digit9', true); g.key('Digit9', false); }); await run(80);
  const a = await page.evaluate(() => { const g = window.__game, A = g.AF, U = A.grp.userData, P = U.parts, c = g.car, v = new THREE.Vector3(); P.hull.getWorldPosition(v);
    return { spi: A.spi, sph: A.sph, legs: U.spLegs ? U.spLegs.filter((L) => L.hip.visible).length : 0, body: +(v.y - c.y).toFixed(2), ring: P.ring.visible, mode: A.spMode }; });
  console.log(JSON.stringify(a)); await shot('spider_ground', false);
  ok(a.spi && a.sph === 1 && a.legs === 6 && !a.ring, '9: The Anomaly becomes the spider (six legs)');
  ok(a.body > 0.9 && a.body < 1.8, 'its shell rides ' + a.body + ' m up on the legs');
  await page.evaluate(() => { const g = window.__game, c = g.car; window.__p0 = [c.x, c.z]; g.key('KeyW', true); }); await run(90);
  const w = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.key('KeyW', false); return { d: +Math.hypot(c.x - window.__p0[0], c.z - window.__p0[1]).toFixed(1), v: +A.spV.toFixed(1), mode: A.spMode }; });
  console.log(JSON.stringify(w)); ok(w.d > 10, 'W walks it ' + w.d + ' m in 3 s');
  /* find a tall building box near by, stand in front of one face, and walk into it */
  const s = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; let best = null;
    for (const ch of g.Chunks.map.values()) if (ch.cols) for (const b of ch.cols.b) { const ht = b[4] - g.terrainHeight((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); if (ht > 7 && ht < 40 && b[2] - b[0] > 5 && b[3] - b[1] > 5 && b[5] < g.terrainHeight(b[0] - 3, (b[1] + b[3]) / 2) + 0.5) { const d = Math.hypot((b[0] + b[2]) / 2 - c.x, (b[1] + b[3]) / 2 - c.z); if (!best || d < best.d) best = { b, d }; } }
    if (!best) return null; const b = best.b, z = (b[1] + b[3]) / 2, x = b[0] - 4; c.x = x; c.z = z; c.y = g.terrainHeight(x, z); c.yaw = Math.PI / 2; c.pitch = c.roll = 0; A.spV = 0; A.spVy = 0;
    window.__b = b; for (let i = 0; i < 10; i++) { window.__now += 33; g.frame(window.__now); } g.key('KeyW', true); let n = 0; while (A.spMode !== 'wall' && n < 120) { window.__now += 33; g.frame(window.__now); n++; }
    return { box: b.map((q) => +q.toFixed(1)), n, mode: A.spMode, pitch: +c.pitch.toFixed(2) }; });
  console.log(JSON.stringify(s)); ok(s && s.mode === 'wall', 'walking into a building it starts up the wall');
  if (s && s.mode === 'wall') {
    await run(30); const m = await page.evaluate(() => { const g = window.__game, c = g.car; return { y: +(c.y - g.terrainHeight(c.x - 1.5, c.z)).toFixed(1), x: +(c.x - window.__b[0]).toFixed(2), pitch: +c.pitch.toFixed(2) }; });
    console.log(JSON.stringify(m)); await shot('spider_wall', true);
    ok(m.y > 3 && Math.abs(m.x) < 0.3 && m.pitch > 1.3, 'W climbs it (' + m.y + ' m up the wall, flat against it)');
    await page.evaluate(() => { const g = window.__game; g.key('KeyA', true); }); await run(15); await page.evaluate(() => { const g = window.__game; g.key('KeyA', false); });
    let top = null; for (let i = 0; i < 50 && !(top && top.mode === 'ground'); i++) { await run(5); top = await page.evaluate(() => { const g = window.__game, c = g.car; if (g.AF.spMode === 'ground') g.key('KeyW', false); return { mode: g.AF.spMode, y: +c.y.toFixed(1), top: +window.__b[4].toFixed(1), inside: c.x > window.__b[0] && c.x < window.__b[2] }; }); }
    console.log(JSON.stringify(top)); await page.evaluate(() => { const g = window.__game; g.key('KeyW', false); }); await run(20); await shot('spider_roof', false);
    const r = await page.evaluate(() => { const g = window.__game, c = g.car; return { y: +c.y.toFixed(1), top: +window.__b[4].toFixed(1), pitch: +c.pitch.toFixed(2) }; });
    ok(top.mode === 'ground' && top.inside && Math.abs(r.y - r.top) < 0.2 && Math.abs(r.pitch) < 0.3, 'over the top it walks onto the roof (' + r.y + ' m, roof ' + r.top + ')');
    /* back to the face, onto the wall again, Space jumps off */
    const j = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car, b = window.__b, z = (b[1] + b[3]) / 2; c.x = b[0] - 2; c.z = z; c.y = g.terrainHeight(c.x, z); c.yaw = Math.PI / 2; A.spMode = 'ground'; A.spW = null; A.spV = 0; A.spVy = 0;
      g.key('KeyW', true); let n = 0; while (A.spMode !== 'wall' && n < 60) { window.__now += 33; g.frame(window.__now); n++; } for (let i = 0; i < 25; i++) { window.__now += 33; g.frame(window.__now); } g.key('KeyW', false);
      const y0 = c.y; g.key('Space', true); window.__now += 33; g.frame(window.__now); g.key('Space', false); for (let i = 0; i < 90; i++) { window.__now += 33; g.frame(window.__now); }
      return { y0: +y0.toFixed(1), mode: A.spMode, gap: +(b[0] - c.x).toFixed(1), y: +(c.y - g.terrainHeight(c.x, c.z)).toFixed(2), pitch: +c.pitch.toFixed(2) }; });
    console.log(JSON.stringify(j)); ok(j.mode === 'ground' && j.gap > 0.5 && j.y < 0.1 && Math.abs(j.pitch) < 0.3, 'Space jumps off the wall and lands on its feet');
  }
  await page.evaluate(() => { const g = window.__game; g.key('Digit9', true); g.key('Digit9', false); }); await run(90);
  const b = await page.evaluate(() => { const g = window.__game, A = g.AF, U = A.grp.userData; return { spi: A.spi, sph: A.sph, legs: U.spG.visible, ring: U.parts.ring.visible, pitch: +g.car.pitch.toFixed(2) }; });
  console.log(JSON.stringify(b)); await shot('spider_back', false);
  ok(!b.spi && b.sph === 0 && !b.legs && b.ring, '9 again: it folds back into The Anomaly');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
