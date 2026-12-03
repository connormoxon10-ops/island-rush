/* Weather events. A tropical storm: rain and a dark sky, lightning, gusts that push the car, flooded dips in the road that drag at it.
   An eruption: lava across the roads round Mount Cinder that burns a car driven into it, lava bombs, grey ash. A dawn fog bank that thickens
   the fog many times over. The setting that turns events off.   usage: node tests/wxev.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'med', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (n, src) => { if (!OUT) return; const u = await page.evaluate((s) => { const g = window.__game; window.__now += 33; g.frame(window.__now); if (s) { const v = (0, eval)(s)(g); g.camera.position.set(v[0], v[1], v[2]); g.camera.lookAt(v[3], v[4], v[5]); g.camera.updateMatrixWorld(); g.renderNow(); } return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }, src || ''); fs.writeFileSync(path.join(OUT, 'wx_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 14;
    const T = g.towns[0], Q = {}; g.findNearestRoadPoint(T.cx, T.cz, Q); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); g.loadAround(Q.x, Q.z, 20); window.__run(10); g.WxEv.cool = 1e9; });

  /* ---- storm ---- */
  const st = await page.evaluate(() => { const g = window.__game, W = g.WxEv, A = g.Biome.atm, out = {}; const fog0 = g.scene.fog.density; W.start('storm'); W.t = 75; window.__run(10);
    out.k = +W.k.toFixed(2); out.rain = +A.rainA.toFixed(2); out.over = +A.over.toFixed(2); out.pools = W.pools.length;
    W.flashT = 0; window.__run(1); out.flash = W.flash > 0.5; const h0 = g.L.hemi.intensity; return out; });
  console.log(JSON.stringify(st));
  ok(st.k > 0.9 && st.rain > 0.9 && st.over > 0.9, 'a storm: heavy rain under a black sky');
  ok(st.flash, 'lightning flashes');
  ok(st.pools >= 3, 'the low roads flood (' + st.pools + ' places)');
  const fl = await page.evaluate(() => { const g = window.__game, W = g.WxEv, c = g.car, out = {}; for (const p of W.pools) p.d = p.max; const p = W.pools.slice().sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    const R = {}; g.findNearestRoadPoint(p.x, p.z, R); const yaw = Math.atan2(R.tx, R.tz), run = (wet) => { const sv = p.d; if (!wet) p.d = 0; g.spawnAt(p.x - Math.sin(yaw) * 2, p.z - Math.cos(yaw) * 2, yaw); window.__run(2); c.vx = Math.sin(yaw) * 16; c.vz = Math.cos(yaw) * 16; c.speed = 16; window.__run(20); const v = Math.hypot(c.vx, c.vz); p.d = sv; return v; };
    const gStore = W.gust; out.dry = +run(false).toFixed(1); out.wet = +run(true).toFixed(1); out.depth = +p.d.toFixed(2); window.__floodP = { x: p.x, z: p.z, h: p.h, yaw }; return out; });
  console.log(JSON.stringify(fl));
  ok(fl.wet < fl.dry - 2, 'driving into the flood water drags the car back (' + fl.dry + ' m/s dry, ' + fl.wet + ' through ' + fl.depth + ' m of water)');
  const gust = await page.evaluate(() => { const g = window.__game, c = g.car; g.spawnAt(c.x, c.z, 0); window.__run(2); c.vx = 0; c.vz = 10; c.speed = 10; const x0 = c.x, y0 = c.yaw; for (let i = 0; i < 30; i++) { window.__run(1); } return { dx: +(c.x - x0).toFixed(2), dyaw: +(c.yaw - y0).toFixed(3) }; });
  ok(Math.abs(gust.dx) > 0.1 || Math.abs(gust.dyaw) > 0.02, 'gusts push the car off its line (' + gust.dx + ' m sideways, ' + gust.dyaw + ' rad off course in a second, hands off the wheel)');
  await shot('storm_flood', '(g) => { const p = window.__floodP, s = Math.sin(p.yaw), c = Math.cos(p.yaw); return [p.x - s * 16 + c * 5, p.h + 3.2, p.z - c * 16 - s * 5, p.x, p.h, p.z]; }');
  await page.evaluate(() => { const g = window.__game; g.WxEv.stop(true); window.__run(5); });

  /* ---- eruption ---- */
  const er = await page.evaluate(() => { const g = window.__game, W = g.WxEv, V = g.VOLC, c = g.car, out = {}; const R = {}; g.findNearestRoadPoint(V.x - V.R - 300, V.z, R); g.loadAround(R.x, R.z, 20); g.spawnAt(R.x, R.z, 0); window.__run(5);
    W.start('erupt'); W.t = 75; for (let i = 0; i < 60; i++) window.__run(1); out.lava = W.lava.length; out.bombs = W.bombs.length; out.ash = +(g.Biome.atm.ash || 0).toFixed(2);
    const l = W.lava.slice().sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; if (!l) return out; window.__lava = { x: l.x, z: l.z, h: l.h };
    g.spawnAt(l.x, l.z, 0); c.health = 100; window.__run(30); out.hp = Math.round(c.health); return out; });
  console.log(JSON.stringify(er));
  ok(er.lava >= 2, 'lava runs across the roads round the mountain (' + er.lava + ' places)');
  ok(er.hp < 85, 'driving into the lava burns the car (health ' + er.hp + ' after a second)');
  ok(er.ash > 0.2, 'ash falls near the mountain (' + er.ash + ')');
  await page.evaluate(() => { const g = window.__game, l = window.__lava; g.spawnAt(l.x + 30, l.z + 30, 0); g.car.health = 100; window.__run(20); });
  await shot('eruption', '(g) => { const V = g.VOLC, c = g.car; return [c.x, c.y + 30, c.z, V.x, (V.B || 30) + V.H * 0.8, V.z]; }');
  await shot('lava_road', '(g) => { const l = window.__lava; return [l.x + 18, l.h + 5, l.z + 18, l.x, l.h, l.z]; }');
  await page.evaluate(() => { const g = window.__game; g.WxEv.stop(true); window.__run(5); });

  /* ---- fog ---- */
  const fog = await page.evaluate(() => { const g = window.__game, W = g.WxEv; const T = g.towns[0], Q = {}; g.findNearestRoadPoint(T.cx, T.cz, Q); g.spawnAt(Q.x, Q.z, 0); g.App.tod = 6.2; window.__run(40); const d0 = g.scene.fog.density; W.start('fog'); W.t = 75; window.__run(40); return { d0, d1: g.scene.fog.density }; });
  console.log(JSON.stringify(fog));
  ok(fog.d1 > fog.d0 * 3, 'a dawn fog bank: the fog is ' + (fog.d1 / fog.d0).toFixed(1) + ' times as thick');
  await shot('fog');
  await page.evaluate(() => { const g = window.__game; g.WxEv.stop(true); g.App.tod = 14; window.__run(5); });

  /* ---- off ---- */
  const off = await page.evaluate(() => { const g = window.__game, W = g.WxEv; g.save.set.wxev = false; W.cool = 0.01; window.__run(10); const a = W.kind; g.save.set.wxev = true; W.cool = 0.01; window.__run(3); const b = W.kind; W.stop(true); return { a, b }; });
  ok(off.a === null && off.b, 'with weather events off nothing happens; on, one starts when it is due (' + off.b + ')');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
