/* The Anomaly in space: the jet climbs past 2,000 m (the sky darkens on the way) into orbit; the planet, stars, station, satellites and junk;
   flies to the station and docks (pays, recharges the field); shoots junk for salvage; dives at the planet, re-entry glow, and drops back over the island.
   usage: node tests/anomspace.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, set: { quality: 'low', traffic: 'low', peds: 'low', suits: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const run = (n) => page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }, n);
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game; if (g.App.mode === 'space') g.Orbit.frame(0.0001); else g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 13; g.applyCar('anomaly', true);
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); g.Cam.view = 2; for (let i = 0; i < 90; i++) { window.__now += 33; g.frame(window.__now); } g.Wanted.stars = 0; });
  /* into the jet and up to 1,700 m quickly, then climb the rest for real */
  await page.evaluate(() => { const g = window.__game; g.key('Digit3', true); g.key('Digit3', false); }); await run(80);
  const up = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; if (!A.fly) return { fly: false }; c.y = 1700; A.spd = 150; g.key('KeyW', true); g.key('Space', true); let n = 0, h = 0, hz = 0;
    while (g.App.mode === 'play' && n < 600) { window.__now += 33; g.frame(window.__now); n++; if (c.y > 1900 && !hz) hz = g.Orbit.haze; h = Math.max(h, c.y); }
    g.key('Space', false); return { fly: true, mode: g.App.mode, n, haze: +hz.toFixed(2), on: g.Orbit.on }; });
  console.log(JSON.stringify(up)); ok(up.fly, '3: the jet');
  ok(up.haze > 0.5, 'the sky darkens on the climb (haze ' + up.haze + ' at 1,900 m)');
  ok(up.mode === 'space' && up.on, 'past 2,000 m: in orbit (' + (up.n / 30).toFixed(1) + ' s from 1,700 m)');
  await run(40); await shot('space_enter');
  const sc = await page.evaluate(() => { const g = window.__game, O = g.Orbit; return { stars: O.stars.geometry.attributes.position.count, sats: O.sats.length, junk: O.junk.filter((J) => !J.dead).length, alt: Math.round(O.alt), shipIn: g.car.body.parent === O.scene, hud: !document.getElementById('orb').hidden, hudGone: getComputedStyle(document.getElementById('hud') || document.body).display }; });
  console.log(JSON.stringify(sc)); ok(sc.stars > 3000 && sc.sats === 10 && sc.junk === 90 && sc.shipIn && sc.hud, 'space: stars, 10 satellites, 90 pieces of junk, the ship and its HUD');
  ok(sc.alt > 5500 && sc.alt < 6600, 'about 6 km above the planet (' + sc.alt + ' m)');
  /* a look down at the planet and the islands */
  await page.evaluate(() => { const g = window.__game; g.key('KeyW', false); g.key('KeyZ', true); for (let i = 0; i < 45; i++) { window.__now += 33; g.frame(window.__now); } g.key('KeyZ', false); }); await run(5); await shot('space_planet');
  /* fly at the station: point at the port, come in slowly */
  const dk = await page.evaluate(() => { const g = window.__game, O = g.Orbit, m0 = g.save ? 0 : 0; const port = O.portAt(new THREE.Vector3()), ax = new THREE.Vector3(0, 0, 1).applyQuaternion(O.station.quaternion);
    O.p.copy(port).addScaledVector(ax, 60); O.v.copy(ax).multiplyScalar(-10); O.yaw = Math.atan2(-ax.x, -ax.z); O.pitch = 0; const money0 = window.__game.save.money; let n = 0;
    while (!O.docked && n < 200) { window.__now += 33; g.frame(window.__now); n++; } return { docked: O.docked, n, paid: window.__game.save.money - money0, d: +O.portD.toFixed(1) }; });
  console.log(JSON.stringify(dk)); await shot('space_dock');
  ok(dk.docked && dk.paid === 5000, 'it docks at the station port and pays $5,000 on the first visit (' + dk.paid + ')');
  await page.evaluate(() => { const g = window.__game; g.key('KeyW', true); }); await run(30); await page.evaluate(() => { const g = window.__game; g.key('KeyW', false); }); await run(10);
  ok(await page.evaluate(() => !window.__game.Orbit.docked), 'W undocks');
  /* shoot junk */
  const sh = await page.evaluate(() => { const g = window.__game, O = g.Orbit; const J = O.junk.find((q) => !q.dead); O.p.copy(J.m.position).add(new THREE.Vector3(0, 0, -80)); O.v.set(0, 0, 0); J.v.set(0, 0, 0); O.yaw = 0; O.pitch = 0; const m0 = g.save.money; O.fireT = 0;
    for (let i = 0; i < 40 && !J.dead; i++) { if (i % 5 === 0) { O.fireT = 0; g.key('KeyB', true); g.key('KeyB', false); } window.__now += 33; g.frame(window.__now); } return { dead: J.dead, paid: g.save.money - m0, shots: O.shots }; });
  console.log(JSON.stringify(sh)); ok(sh.dead && sh.paid >= 40, 'B shoots a piece of junk apart for salvage (+$' + sh.paid + ')'); await run(3); await shot('space_salvage');
  /* dive home */
  const dn = await page.evaluate(() => { const g = window.__game, O = g.Orbit; O.p.set(0, -1200, 0); O.v.set(0, -200, 120); O.pitch = -1.2; let n = 0, burn = 0, glow = 0; g.key('KeyW', true); g.key('KeyZ', true);
    while (g.App.mode === 'space' && n < 600) { window.__now += 33; g.frame(window.__now); n++; burn = Math.max(burn, O.burn || 0); if (O.gl && O.gl.parent) glow = 1; }
    g.key('KeyW', false); g.key('KeyZ', false); const c = g.car; return { mode: g.App.mode, n, burn: +burn.toFixed(2), glow, y: Math.round(c.y), fly: g.AF.fly, home: c.body.parent === g.scene, far: g.camera.far, hud: document.getElementById('orb').hidden }; });
  console.log(JSON.stringify(dn)); ok(dn.burn > 0.5 && dn.glow, 'diving at the planet: the re-entry glow wraps the ship');
  ok(dn.mode === 'play' && dn.home && dn.fly && dn.y > 1800 && dn.far === 5000 && dn.hud, 'and it drops back over the island, still a jet (' + dn.y + ' m)');
  await run(20); await shot('space_reentry');
  await run(100); const af = await page.evaluate(() => { const g = window.__game; return { glow: !!(g.Orbit.gl && g.Orbit.gl.parent), haze: +g.Orbit.haze.toFixed(2) }; });
  ok(!af.glow, 'the re-entry glow fades out on the way down');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
