/* The Anomaly's boat and super suit forms.
   Super suit (J): it transforms (2.4 s) and floats; Space climbs; W flies it (slower than the jet's 450 km/h); let go and it slows to a hover and holds its
   height; the rings spread apart the faster it goes; B fires the arm blaster; C to first person shows the sleek HUD; J sets it down and it's a car again.
   Boat: dropped in the sea it turns into the boat by itself (no fishing out); W gets it up on its foils, fast; let go and it settles back into the water;
   N on open water says it can't; driven into the shallows it comes ashore as a car.
   usage: node tests/anomforms.js ; env OUT=dir for pictures */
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
  /* the suit */
  const s = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car, gh = () => c.y - Math.max(g.terrainHeight(c.x, c.z), 0); g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } };
    g.applyCar('anomaly', true); const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.loadAround(x, z, 30); g.spawnAt(x, z, Math.PI / 2); g.Cam.view = 2; window.__run(20);
    g.key('KeyJ', true); g.key('KeyJ', false); window.__run(90); const P = A.grp.userData.parts, r = { su: A.su, ss: A.ss, body: P.su.visible && P.suT.visible && P.suH.visible && P.suR4.visible, hull: P.hull.visible, h0: +gh().toFixed(1) };
    const ringGap = () => { const a = new THREE.Vector3(), b = new THREE.Vector3(); P.suR0.getWorldPosition(a); P.suR4.getWorldPosition(b); return a.distanceTo(b); }; r.gap0 = +ringGap().toFixed(2);
    const y0 = c.y; g.key('Space', true); window.__run(45); g.key('Space', false); r.climb = +(c.y - y0).toFixed(1);
    g.key('KeyW', true); window.__run(150); r.kmh = Math.round(A.spd * 3.6); r.gap1 = +ringGap().toFixed(2); g.key('KeyW', false);
    const y1 = c.y; window.__run(150); r.hoverV = +A.spd.toFixed(2); r.drift = +Math.abs(c.y - y1).toFixed(2);
    g.key('KeyB', true); window.__run(8); g.key('KeyB', false); r.bolts = A.bolts.length; r.arm = +A.armUp.toFixed(2);
    g.Cam.view = 0; window.__run(4); const fp = document.getElementById('afFP'); r.hud = !!fp && fp.style.display !== 'none' && /SUIT/.test(fp.innerHTML) && /FORCE FIELD/.test(fp.innerHTML); r.model = g.car.ext.visible;
    g.Cam.view = 2; window.__run(4); r.hudOff = !fp || fp.style.display === 'none';
    g.key('KeyJ', true); g.key('KeyJ', false); let n = 0; while (A.su && n < 900) { window.__run(1); n++; } window.__run(90); r.down = !A.su && A.ss === 0 && !c.air; r.downS = +(n / 30).toFixed(1); return r; });
  console.log(JSON.stringify(s));
  ok(s.su && s.ss === 1 && s.body && !s.hull, 'J: The Anomaly becomes the super suit (body, head, rings out; the shell gone)');
  ok(s.climb > 8, 'Space climbs (' + s.climb + ' m)');
  ok(s.kmh > 250 && s.kmh < 400, 'W flies it at ' + s.kmh + ' km/h (slower than the jet\'s 450)');
  ok(s.gap1 > s.gap0 * 1.5, 'the rings spread apart the faster it flies (' + s.gap0 + ' m at a hover, ' + s.gap1 + ' m flying)');
  ok(s.hoverV < 0.5 && s.drift < 0.5, 'let go and it slows to a hover and holds its height');
  ok(s.bolts > 0 && s.arm > 0.3, 'B: the arm comes up and the blaster fires');
  ok(s.hud && !s.model && s.hudOff, 'first person shows the sleek HUD (and hides the suit); third person hides it');
  ok(s.down, 'J again sets it down (' + s.downS + ' s) and it turns back into the car');
  if (OUT) { await page.evaluate(() => { const g = window.__game; g.key('KeyJ', true); g.key('KeyJ', false); window.__run(90); g.Cam.view = 0; window.__run(4); }); await page.screenshot({ path: path.join(OUT, 'suit_hud.jpg'), quality: 85, timeout: 180000 }); await page.evaluate(() => { const g = window.__game; g.Cam.view = 2; g.AF.land(); window.__run(5); }); }
  /* the boat (a fresh page: the software renderer the tests run on tires in very long sessions) */
  await page.reload({ timeout: 600000 }); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  const b = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.applyCar('anomaly', true); g.Cam.view = 2; const x = g.BASTION.X - 1100, z = g.BASTION.Z; g.loadAround(x, z, 30); g.spawnAt(x, z, -Math.PI / 2); c.y = 0.6; window.__run(10);
    const r = { sea: g.terrainHeight(x, z) < -2, bt: A.bt }; window.__run(70); r.bh = A.bh; const P = A.grp.userData.parts; r.parts = P.bhM.visible && P.bhB.visible && P.bhS.visible && P.bfB0.visible && P.bhP.visible;
    g.key('KeyN', true); g.key('KeyN', false); r.stillBoat = A.bt;
    g.key('KeyW', true); window.__run(240); g.key('KeyW', false); r.kmh = Math.round(A.bv * 3.6); r.lift = +A.blift.toFixed(2); r.y = +c.y.toFixed(2); r.strut = +P.bfS0.scale.y.toFixed(2); r.fished = c.waterT > 1;
    window.__run(300); r.rest = +A.bv.toFixed(1); r.lift2 = +A.blift.toFixed(2);
    /* ashore: aim it at the island's beach and go */
    /* find a shelving beach round Fort Bastion's island: the ray whose sea bed rises most gently to the shore */
    let best = null; for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); let prev = null;
      for (let d = 200; d < 1500; d += 5) { const tx = g.BASTION.X + dx * d, tz = g.BASTION.Z + dz * d, hh = g.terrainHeight(tx, tz); if (hh < 0) { const h30 = g.terrainHeight(tx + dx * 30, tz + dz * 30); const sl = (0 - h30) / 30; if (h30 < -1.5 && (!best || sl < best.sl)) best = { sl, x: tx + dx * 140, z: tz + dz * 140, yaw: Math.atan2(-dx, -dz) }; break; } prev = hh; } void prev; }
    const bx = best.x, bz = best.z; r.slope = +best.sl.toFixed(3); g.loadAround(bx, bz, 30);
    g.spawnAt(bx, bz, best.yaw); c.y = 0.6; window.__run(80); g.key('KeyW', true); let n = 0; while (A.bt && n < 900) { window.__run(1); n++; } g.key('KeyW', false); window.__run(20);
    r.ashore = !A.bt && !c.surf.water; r.landH = +g.terrainHeight(c.x, c.z).toFixed(1); return r; });
  console.log(JSON.stringify(b));
  ok(b.sea && b.bt && b.bh === 1 && b.parts, 'into the sea: it turns into the hydrofoil boat by itself (hull, foils, roll hoop)');
  ok(b.stillBoat, 'N out on open water: it stays a boat');
  ok(b.kmh > 180 && b.lift > 0.9 && b.y > 0.7 && b.strut > 1.2 && !b.fished, 'W: ' + b.kmh + ' km/h, up on its foils (hull ' + b.y + ' m clear, struts out), never fished out');
  ok(b.rest < 4 && b.lift2 < 0.2, 'let go and it settles back into the water');
  ok(b.ashore && b.landH > -0.3, 'driven into the shallows it comes ashore as a car');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
