/* The Solana Fun Park on Isla Solana.
   - it is on the island near Solana City, on levelled ground with Fun Park Road leading to its gate
   - the Solana Screamer: E at its beam ($25); the train runs a full circuit on real physics: up the chain lift past 40 m, down at more than
     90 km/h, upside down through the loop, back into the station; the riders behind throw their arms up; you are back on your feet after
   - the Big Wheel: one turn, up past 35 m
   - the Drop: hauled up to the top, then free fall
   - the supports are solid
   usage: node tests/park.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.screenshot({ path: path.join(OUT, 'park_' + n + '.jpg'), quality: 85, timeout: 120000 }); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 15.5; window.__run(3);
    /* (the rides' own physics, stepped without drawing: the same code the game runs each frame, much faster on a software renderer) */
    window.__sim = (n) => { for (let i = 0; i < n; i++) { g.Park.step(0.033); g.Park.update(0.033); } }; });
  const site = await page.evaluate(() => { const g = window.__game, P = g.Park, A = P.s; if (!A) return { none: true }; const C = g.towns.find((T) => T.name === 'Solana City'), road = g.roads.find((r) => r.name === 'Fun Park Road');
    const G = A.gate; g.spawnAt(G.x + G.nx * 20, G.z + G.nz * 20, 0); g.loadAround(A.cx, A.cz, 12); window.__run(5); let flat = 0; for (const [u, v] of [[0, 0], [-100, -80], [100, 80], [60, -60]]) flat = Math.max(flat, Math.abs(g.terrainHeight(A.cx + u, A.cz + v) - A.H0));
    const isle = g.ISLE2 ? ((A.cx - g.ISLE2.X) ** 2 + (A.cz - g.ISLE2.Z) ** 2 < A.cx * A.cx + A.cz * A.cz) : true;
    return { d: Math.round(Math.hypot(A.cx - C.cx, A.cz - C.cz)), road: road ? Math.round(road.len) : 0, roadEnd: road ? Math.round(Math.hypot(road.pts[0].x - G.x, road.pts[0].z - G.z)) : -1, flat: +flat.toFixed(2), isle, L: Math.round(P.T.L), sup: P.sups.length }; });
  console.log(JSON.stringify(site));
  ok(!site.none && site.isle && site.d < 2000, 'the Solana Fun Park is on Isla Solana, ' + site.d + ' m from Solana City');
  ok(site.road > 50 && site.roadEnd < 3 && site.flat < 0.5, 'Fun Park Road (' + site.road + ' m) runs to its gate, and the ground inside is level');
  /* the coaster */
  const board = await page.evaluate(() => { const g = window.__game, P = g.Park, B = P.beams.find((b) => b.kind === 'coaster'); g.key('KeyF', true); g.key('KeyF', false); window.__run(5); const F = g.Foot; F.x = B.x; F.z = B.z; F.y = P.s.H0; window.__run(5);
    const pr = document.getElementById('prompt').textContent, m0 = g.save.money; g.key('KeyE', true); g.key('KeyE', false); window.__run(3); return { near: !!P.near || !!P.ride, pr, on: !!P.ride, fee: m0 - g.save.money }; });
  console.log(JSON.stringify(board));
  ok(board.on && /Screamer/.test(board.pr) && board.fee === 25, 'E at its beam: on the Solana Screamer ($25) · "' + board.pr + '"');
  const ride = await page.evaluate(() => { const g = window.__game, P = g.Park, A = P.s, T = P.T; let maxH = 0, inv = false, armsUp = false, n = 0, t0 = 0, liftV = [], minV = 99; const shots = {};
    while (P.ride && n++ < 6000) { window.__sim(1); const R = P.ride; if (!R) break; const F = P.frame(R.s, {}); maxH = Math.max(maxH, F.p.y - A.H0); if (F.u.y < -0.85) inv = true; if (P.riders[0].b.armL.rotation.x < -2.2) armsUp = true; const sl = R.s % T.L; if (sl > T.lift0 + 10 && sl < T.lift1 - 10) liftV.push(R.v); if (R.phase === 'run' && sl > T.lift1 + 5) minV = Math.min(minV, R.v);
      if (!shots.crest && sl > T.lift1 - 4) { shots.crest = 1; window.__shot = 'crest'; break; } }
    return { n, maxH: +maxH.toFixed(1), inv, armsUp, lift: liftV.length ? +(liftV.reduce((a, b) => a + b, 0) / liftV.length).toFixed(1) : 0, on: !!P.ride }; });
  await page.evaluate(() => window.__run(1)); await pic('crest');
  const ride2 = await page.evaluate(() => { const g = window.__game, P = g.Park, A = P.s, T = P.T; let inv = false, armsUp = false, n = 0; const R0 = P.ride; let shot = '';
    while (P.ride && n++ < 6000) { window.__sim(1); const R = P.ride; if (!R) break; const F = P.frame(R.s, {}); if (F.u.y < -0.85) { inv = true; if (!shot) { shot = 'loop'; break; } } if (P.riders[0].b.armL.rotation.x < -2.2) armsUp = true; }
    return { inv, armsUp, n }; });
  await page.evaluate(() => window.__run(1)); await pic('loop');
  const ride3 = await page.evaluate(() => { const g = window.__game, P = g.Park; let n = 0, armsUp = false; const R = P.ride; const out = { vMax: 0, gMax: 0 };
    while (P.ride && n++ < 6000) { window.__sim(1); if (P.ride) { out.vMax = P.ride.vMax; out.gMax = P.ride.gMax; } if (P.riders[0].b.armL.rotation.x < -2.2) armsUp = true; }
    window.__run(10); return { vMax: +(out.vMax * 3.6).toFixed(0), gMax: +out.gMax.toFixed(2), armsUp, foot: g.Foot.on, n, banner: (document.querySelector('#banner') || {}).textContent || '' }; });
  console.log(JSON.stringify(ride), JSON.stringify(ride2), JSON.stringify(ride3));
  ok(ride.lift > 4 && ride.lift < 6 && ride.maxH > 40, 'up the chain lift at a steady ' + ride.lift + ' m/s to ' + ride.maxH + ' m');
  ok(ride3.vMax > 90, 'down the drop at ' + ride3.vMax + ' km/h');
  ok(ride2.inv, 'and upside down through the loop');
  ok(ride3.gMax > 2.2 && ride3.gMax < 5.5, 'the g-force you feel peaks at ' + ride3.gMax + ' g');
  ok(ride.armsUp || ride2.armsUp || ride3.armsUp, 'the riders behind throw their arms up on the drops');
  ok(ride3.foot && /WHAT A RIDE/.test(ride3.banner), 'back in the station and on your feet: "' + ride3.banner + '"');
  /* the wheel */
  const wh = await page.evaluate(() => { const g = window.__game, P = g.Park, B = P.beams.find((b) => b.kind === 'wheel'), F = g.Foot; F.x = B.x; F.z = B.z; window.__run(3); g.key('KeyE', true); g.key('KeyE', false); let n = 0, maxY = 0; const on = !!P.ride;
    while (P.ride && n++ < 3000) { window.__sim(1); g.Park.camera(0.033); maxY = Math.max(maxY, g.camera.position.y - P.s.H0); if (n === 600) window.__wshot = 1; } return { on, maxY: Math.round(maxY), t: Math.round(n * 0.033), foot: g.Foot.on }; });
  console.log(JSON.stringify(wh));
  ok(wh.on && wh.maxY > 35 && wh.foot && wh.t > 30, 'the Big Wheel: one turn, up to ' + wh.maxY + ' m, in ' + wh.t + ' s');
  /* the drop */
  const dr = await page.evaluate(() => { const g = window.__game, P = g.Park, B = P.beams.find((b) => b.kind === 'drop'), F = g.Foot; F.x = B.x; F.z = B.z; window.__run(3); g.key('KeyE', true); g.key('KeyE', false); let n = 0, top = 0, vMax = 0; const on = !!P.ride;
    while (P.ride && n++ < 3000) { window.__sim(1); if (!P.ride) break; top = Math.max(top, (P.ride.y || 0) - P.s.H0); vMax = Math.max(vMax, P.ride.v || 0); if (P.ride.t > 13.5 && !window.__dshot) { window.__dshot = 1; break; } }
    return { on, top: Math.round(top) }; });
  await page.evaluate(() => window.__run(1)); await pic('drop');
  const dr2 = await page.evaluate(() => { const g = window.__game, P = g.Park; let n = 0, vMax = 0, bottom = 99; while (P.ride && n++ < 3000) { window.__sim(1); if (!P.ride) break; vMax = Math.max(vMax, P.ride.v || 0); bottom = Math.min(bottom, (P.ride.y || 99) - P.s.H0); } return { vMax: +vMax.toFixed(1), bottom: +bottom.toFixed(1), foot: g.Foot.on }; });
  console.log(JSON.stringify(dr), JSON.stringify(dr2));
  ok(dr.on && dr.top > 52 && dr2.vMax > 15 && dr2.bottom < 3 && dr2.foot, 'the Drop: hauled up to ' + dr.top + ' m, then free fall at ' + dr2.vMax + ' m/s, down safely');
  /* solid supports */
  const sol = await page.evaluate(() => { const g = window.__game, P = g.Park, s = P.sups[10]; g.loadAround(s[0], s[1], 4); window.__run(2); return g.solidHit(s[0], P.s.H0 + 1, s[1], 0.3); });
  ok(sol > 0, 'the supports are solid');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
