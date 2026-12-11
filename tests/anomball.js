/* The Anomaly's ball (0): twenty panels lock round a glowing core; it rolls with momentum (W, A/D, Shift), jumps (Space), bounces off walls,
   knocks people over, floats on the sea (0 there turns it into the boat), and 0 on land turns it back into the car.
   usage: node tests/anomball.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, set: { quality: 'low', traffic: 'low', peds: 'high', suits: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const run = (n) => page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }, n);
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game, c = g.car, cam = g.camera; g.Cam.hold = true;
      cam.position.set(c.x + Math.sin(c.yaw + 1.0) * 6, c.y + 2.6, c.z + Math.cos(c.yaw + 1.0) * 6); cam.lookAt(c.x, c.y + 1, c.z); cam.updateMatrixWorld(); g.renderNow(); g.Cam.hold = false; return g.renderer.domElement.toDataURL('image/jpeg', 0.85); });
    fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 13; g.applyCar('anomaly', true);
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); g.Cam.view = 2; for (let i = 0; i < 120; i++) { window.__now += 33; g.frame(window.__now); } g.Wanted.stars = 0; });
  await page.evaluate(() => { const g = window.__game; g.key('Digit0', true); g.key('Digit0', false); }); await run(12); await shot('ball_mid'); await run(50);
  const a = await page.evaluate(() => { const g = window.__game, A = g.AF, U = A.grp.userData, c = g.car;
    return { bl: A.bl, blh: A.blh, panels: U.blF.filter((F) => F.mesh.visible && F.mesh.position.length() < 1.05).length, hull: U.parts.hull.visible, ring: U.blRing.visible, y: +(c.y - g.terrainHeight(c.x, c.z)).toFixed(2) }; });
  console.log(JSON.stringify(a)); await shot('ball_still');
  ok(a.bl && a.blh === 1 && a.panels === 20 && !a.hull && a.ring, '0: The Anomaly curls into the ball (20 panels locked round the core, gyro ring)');
  /* roll on open ground near the garage: go along the road */
  await page.evaluate(() => { const g = window.__game, c = g.car; window.__p0 = [c.x, c.z]; window.__q0 = g.AF.blQ.clone(); g.key('KeyW', true); }); await run(120);
  const r = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; return { v: +(Math.hypot(c.vx, c.vz) * 3.6).toFixed(0), d: +Math.hypot(c.x - window.__p0[0], c.z - window.__p0[1]).toFixed(0), spun: +(2 * Math.acos(Math.min(1, Math.abs(A.blQ.dot(window.__q0))))).toFixed(2) }; });
  console.log(JSON.stringify(r)); await shot('ball_roll');
  ok(r.v > 60 && r.d > 30, 'W rolls it up to ' + r.v + ' km/h (' + r.d + ' m in 4 s)'); ok(r.spun > 0.1, 'the shell visibly rolls');
  const co = await page.evaluate(() => { const g = window.__game, c = g.car; g.key('KeyW', false); const v0 = Math.hypot(c.vx, c.vz); for (let i = 0; i < 30; i++) { window.__now += 33; g.frame(window.__now); } return { v0: +v0.toFixed(1), v1: +Math.hypot(c.vx, c.vz).toFixed(1) }; });
  ok(co.v1 > co.v0 * 0.5, 'let go and it keeps rolling on its momentum (' + co.v0 + ' → ' + co.v1 + ' m/s in 1 s)');
  /* jump */
  const j = await page.evaluate(() => { const g = window.__game, c = g.car; let mx = 0; const y0 = c.y; g.key('Space', true); for (let i = 0; i < 40; i++) { window.__now += 33; g.frame(window.__now); mx = Math.max(mx, c.y - y0); if (i === 2) g.key('Space', false); } return +mx.toFixed(1); });
  ok(j > 3, 'Space jumps (' + j + ' m)');
  /* bounce off a building wall */
  const w = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; let best = null;
    for (const ch of g.Chunks.map.values()) if (ch.cols) for (const b of ch.cols.b) { const ht = b[4] - g.terrainHeight((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); if (ht > 5 && b[3] - b[1] > 6) { const x = b[0] - 10, z = (b[1] + b[3]) / 2, gh = g.terrainHeight(x, z); if (gh < 0.5 || Math.abs(gh - g.terrainHeight(b[0] - 1, z)) > 0.4 || b[5] > gh + 0.5) continue; const d = Math.hypot(x - c.x, z - c.z); if (!best || d < best.d) best = { b, d, x, z }; } }
    if (!best) return null; c.x = best.x; c.z = best.z; c.y = g.terrainHeight(c.x, c.z); A.blVy = 0; c.yaw = Math.PI / 2; c.vx = 18; c.vz = 0; A.bounces = 0; let n = 0, minGap = 99;
    while (n < 60 && c.vx > 0) { window.__now += 33; g.frame(window.__now); n++; minGap = Math.min(minGap, best.b[0] - c.x); }
    return { n, vx: +c.vx.toFixed(1), bounces: A.bounces, gap: +minGap.toFixed(2) }; });
  console.log(JSON.stringify(w)); ok(w && w.vx < -1 && w.bounces > 0 && w.gap > 0.5, 'it bounces back off a wall (' + (w && w.vx) + ' m/s back, never inside)');
  /* knock over a person */
  const p = await page.evaluate(() => { const g = window.__game, c = g.car; const q = g.Peds.list.filter((p2) => p2.state === 'walk' && !p2.cop).sort((p1, p2) => Math.hypot(p1.x - c.x, p1.z - c.z) - Math.hypot(p2.x - c.x, p2.z - c.z))[0]; if (!q) return null; c.x = q.x - 3; c.z = q.z; c.y = q.y; c.yaw = Math.PI / 2; c.vx = 16; c.vz = 0; g.AF.blVy = 0;
    q.state = 'stand'; for (let i = 0; i < 40; i++) { window.__now += 33; g.frame(window.__now); if (q.state === 'down') break; } return q.state; });
  ok(p === 'down', 'rolling into a person knocks them over (' + p + ')');
  /* the sea: it floats, then 0 makes it the boat */
  const s = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; let x = c.x, z = c.z; for (let i = 0; i < 400 && g.terrainHeight(x, z) > -4; i++) { x += 12; } if (g.terrainHeight(x, z) > -4) return null;
    g.loadAround(x, z, 30); c.x = x; c.z = z; c.y = 2; c.vx = c.vz = 0; A.blVy = 0; for (let i = 0; i < 90; i++) { window.__now += 33; g.frame(window.__now); } const y = c.y, bl = A.bl, mode = g.App.mode;
    g.key('Digit0', true); g.key('Digit0', false); for (let i = 0; i < 90; i++) { window.__now += 33; g.frame(window.__now); } return { y: +y.toFixed(2), bl, mode, bt: A.bt }; });
  console.log(JSON.stringify(s)); ok(s && s.bl && s.y > -0.6 && s.y < 0 && s.mode === 'play', 'on the sea it floats (' + (s && s.y) + ' m)'); ok(s && s.bt, '0 on the water turns it into the boat');
  await page.evaluate(() => { const g = window.__game, c = g.car, A = g.AF; A.setBoat(false); A.bt = false; c.x = g.GAR.ox || 0; c.z = g.GAR.oz || 0; g.loadAround(c.x, c.z, 40); g.spawnAt(c.x, c.z, 0); g.key('Digit0', true); g.key('Digit0', false); }); await run(70);
  await page.evaluate(() => { const g = window.__game; g.key('Digit0', true); g.key('Digit0', false); }); await run(70);
  const b = await page.evaluate(() => { const g = window.__game, A = g.AF, U = A.grp.userData; return { bl: A.bl, blh: A.blh, ball: U.blG.visible, hull: U.parts.hull.visible, ring: U.parts.ring.visible }; });
  console.log(JSON.stringify(b)); await shot('ball_back');
  ok(!b.bl && b.blh === 0 && !b.ball && b.hull && b.ring, '0 on land: back to The Anomaly');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
