/* The Anomaly's number keys and its submarine form.
   Number keys pick the forms (1 car, 2 hypercar, 3 jet, 6 suit ...) instead of the camera views (C still changes the camera; other cars keep 1-3 as views).
   Submarine (5 on deep water): it transforms from the boat, dives (Z), runs under water (W) with the blue-green underwater light and the sea's underside
   overhead, stops on the sea floor, finds the dive wrecks and takes their treasure when it noses into it, and 4 surfaces it back into the boat.
   usage: node tests/anomsub.js ; env OUT=dir for pictures */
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
  const shot = async (name) => { if (!OUT) return; const u = await page.evaluate(() => { const g = window.__game; window.__now += 33; g.frame(window.__now); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name), Buffer.from(u.split(',')[1], 'base64')); };
  /* the number keys */
  const k = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 13;
    const id = g.CARS.find((q) => q.id !== 'anomaly' && !q.hidden).id; g.applyCar(id, true); const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.loadAround(x, z, 30); g.spawnAt(x, z, Math.PI / 2); g.Cam.view = 2; window.__run(10);
    const press = (code) => { g.key(code, true); g.key(code, false); }; press('Digit1'); window.__run(2); const r = { otherView: g.Cam.view }; press('Digit2'); window.__run(2);
    g.applyCar('anomaly', true); g.spawnAt(x, z, Math.PI / 2); g.Cam.view = 2; window.__run(10);
    press('Digit2'); window.__run(80); r.hy = A.hy && A.hh === 1; r.view = g.Cam.view; press('Digit1'); window.__run(40); r.back = !A.hy;
    press('Digit3'); window.__run(60); r.jet = A.fly; press('Digit6'); window.__run(90); r.suit = A.su && !A.fly && A.ss === 1; press('Digit1'); let n = 0; while (A.su && n < 600) { window.__run(1); n++; } window.__run(60); r.car = !A.su && !A.fly && !c.air;
    return r; });
  console.log(JSON.stringify(k));
  ok(k.otherView === 0, 'another car: 1 is still the cockpit view');
  ok(k.hy && k.view === 2, 'The Anomaly: 2 is the hypercar (and the camera stays put)');
  ok(k.back && k.jet && k.suit && k.car, '1 back to the car, 3 the jet, 6 the suit from the air, 1 sets it down as the car');
  /* the submarine at a dive wreck (a fresh page: the software renderer the tests run on tires in long sessions) */
  await page.reload({ timeout: 600000 }); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  const s = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car, D = g.Dive; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 13; g.applyCar('anomaly', true); g.Cam.view = 2; const st = D.findSites()[0]; const x = st.x + 60, z = st.z; g.loadAround(x, z, 30); g.spawnAt(x, z, -Math.PI / 2); c.y = 0.6; window.__run(80);
    const r = { boat: A.bt, depth: +g.terrainHeight(x, z).toFixed(1) }; g.key('Digit5', true); g.key('Digit5', false); window.__run(140); const P = A.grp.userData.parts; r.sub = A.sb && A.sbh === 1 && P.sbH.visible && P.sbB.visible && !P.hull.visible && !P.bhM.visible;
    g.key('KeyZ', true); g.key('KeyW', true); window.__run(150); g.key('KeyZ', false); r.down = +(-c.y - 0.55).toFixed(1); r.kmh = Math.round(A.sv * 3.6); r.fog = +g.scene.fog.density.toFixed(3); r.floor = +(c.y - g.terrainHeight(c.x, c.z)).toFixed(2); r.lights = A.grp.userData.sbCones && A.grp.userData.sbCones[0].visible;
    window.__run(60); g.key('KeyW', false); window.__run(60); r.built = !!D.grp && D.grp.userData.s === st; r.items = (D.items || []).length; return r; });
  console.log(JSON.stringify(s));
  ok(s.boat && s.sub, 'on the sea it is the boat; 5 turns it into the submarine (hull, propeller; shell and boat gone)');
  ok(s.down > 4 && s.kmh > 50, 'Z and W dive it ' + s.down + ' m down at ' + s.kmh + ' km/h');
  ok(s.fog >= 0.045 && s.lights, 'under water: the blue-green underwater light, and the searchlights on');
  ok(s.floor >= 0.3, 'it never goes through the sea floor (' + s.floor + ' m above it)');
  ok(s.built && s.items > 0, 'the wreck is there with its treasure (' + s.items + ' things)');
  await shot('sub_under.jpg');
  const t = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car, D = g.Dive; const it = D.items.find((q) => q.kind === 'chest') || D.items[0]; const m0 = g.save.money;
    c.x = it.x - 8; c.z = it.z; c.y = it.y - 0.55; c.yaw = Math.PI / 2; A.sv = 0; g.key('KeyW', true); let n = 0; while (D.items.includes(it) && n < 200) { c.y = it.y - 0.55; window.__run(1); n++; } g.key('KeyW', false);
    const r = { took: !D.items.includes(it), kind: it.kind, gain: g.save.money - m0 }; g.key('Digit4', true); g.key('Digit4', false); n = 0; while (A.sb && n < 600) { window.__run(1); n++; } window.__run(130); r.boat = A.bt && !A.sb && A.bh === 1; r.y = +c.y.toFixed(2); r.fog2 = +g.scene.fog.density.toFixed(4); return r; });
  console.log(JSON.stringify(t));
  ok(t.took && t.gain > 0, 'nosing into the ' + t.kind + ' takes it (+$' + t.gain + ')');
  ok(t.boat && t.y > -0.2, '4 surfaces it and it turns back into the boat');
  await shot('sub_boat.jpg');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
