/* More wildlife. A flock of small birds pecking in a town square bursts up when a car comes past and settles again further on. At night on a
   country road, deer step out ahead and cross, eyes shining; one stops in the road and stares before going on. Out at sea in a boat, a pod of
   dolphins keeps pace beside you and leaps.   usage: node tests/fauna.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 900000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (n, src) => { if (!OUT) return; const u = await page.evaluate((s) => { const g = window.__game; window.__now += 33; g.frame(window.__now); const v = (0, eval)(s)(g), cam = g.camera; cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }, src); fs.writeFileSync(path.join(OUT, 'fauna_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 13; });

  /* ---- birds ---- */
  const bd = await page.evaluate(() => { const g = window.__game, B = g.Birds, c = g.car, out = {}; const T = g.towns[6], Q = {}; g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, Q); g.loadAround(Q.x, Q.z, 20); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); window.__run(5);
    for (const F of B.flocks.slice()) B.drop(F); B.spawnT = 1e9;
    /* a flock on the pavement 45 m ahead, just off the road */
    const s = Math.sin(c.yaw), co = Math.cos(c.yaw), fx = c.x + s * 45 + co * 6, fz = c.z + co * 45 - s * 6; const F = B.flock(fx, fz, 12, true); window.__run(20);
    const gy = g.terrainHeight(fx, fz); out.n = B.mBody.count; out.onGround = B.list.every((b) => b.y - gy < 0.3); window.__flock = { x: fx, z: fz, y: gy };
    c.vx = s * 15; c.vz = co * 15; c.speed = 15; g.key('KeyW', true); let up = -1; for (let i = 0; i < 90; i++) { window.__run(1); if (up < 0 && F.st === 'up') up = i; } g.key('KeyW', false);
    out.up = up; out.air = +Math.max(...B.list.map((b) => b.y - gy)).toFixed(1); out.moved = +Math.hypot(F.x - fx, F.z - fz).toFixed(0);
    g.key('Space', true); window.__run(30 * 15); g.key('Space', false); out.after = F.st; out.left = B.flocks.includes(F); return out; });
  console.log(JSON.stringify(bd));
  ok(bd.n === 12 && bd.onGround, 'a flock of 12 small birds pecking on the pavement');
  ok(bd.up >= 0 && bd.air > 2, 'a car coming past sends them all up (' + bd.air + ' m into the air)');
  ok(bd.after === 'ground' || !bd.left, 'they wheel away and settle again further on (' + bd.moved + ' m away, ' + (bd.left ? bd.after : 'gone off') + ')');
  await page.evaluate(() => { const g = window.__game, B = g.Birds, f = window.__flock; for (const F of B.flocks.slice()) B.drop(F); const F = B.flock(f.x, f.z, 14, true); window.__run(10); F.st = 'up'; F.t = 0.8; F.vx = 5; F.vz = 3; F.alt = 6; window.__run(12); });
  await shot('birds_up', '(g) => { const f = window.__flock; return [f.x - 9, f.y + 2.5, f.z - 9, f.x, f.y + 2.5, f.z]; }');

  /* ---- deer at night ---- */
  const dr = await page.evaluate(() => { const g = window.__game, D = g.Deer, c = g.car, out = {}; g.App.tod = 22.5; const T = g.towns[5], Q = {};
    /* a country road out of Lakeshore */
    let found = false; for (let k = 0; k < 40 && !found; k++) { const a = k * 0.7, x = T.cx + Math.cos(a) * (T.half + 260), z = T.cz + Math.sin(a) * (T.half + 260); if (g.findNearestRoadPoint(x, z, Q) && Q.dist < 60 && !g.townAt(Q.x, Q.z, 80)) found = true; }
    g.loadAround(Q.x, Q.z, 20); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); window.__run(10);
    const L = D.cross(); if (!L) return { none: true }; L[0].cross.stare = true; out.n = L.length; out.eyes = L[0].root.children.filter((o) => o.geometry && o.geometry.parameters && o.geometry.parameters.radius < 0.05).length;
    const A = L[0], C0 = A.cross, side0 = Math.sign((A.x - C0.rx) * Q.tz - (A.z - C0.rz) * Q.tx); let held = 0, inRoad = 0;
    window.__deer = { x: C0.rx, z: C0.rz }; for (let i = 0; i < 30 * 16; i++) { window.__run(1); if (A.cross && A.cross.hold > 0) held++; if (Math.hypot(A.x - C0.rx, A.z - C0.rz) < 4) inRoad++; if (!L.some((q) => q.cross)) break; }
    const side1 = Math.sign((A.x - C0.rx) * Q.tz - (A.z - C0.rz) * Q.tx); out.crossed = side0 !== side1 && side1 !== 0; out.held = +(held / 30).toFixed(1); out.inRoad = inRoad > 0; return out; });
  console.log(JSON.stringify(dr));
  ok(!dr.none && dr.n >= 1 && dr.eyes === 2, 'at night deer step out onto the road ahead (' + dr.n + '), eyes shining');
  ok(dr.crossed && dr.inRoad, 'they cross from one side of the road to the other');
  ok(dr.held >= 1, 'one stops in the road and stares (' + dr.held + ' s) before going on');
  await page.evaluate(() => { const g = window.__game, D = g.Deer, c = g.car; const L = D.cross(); if (L) { L[0].cross.stare = true; for (let i = 0; i < 30 * 4; i++) { window.__run(1); if (L[0].cross && L[0].cross.hold > 0) break; } } window.__d2 = L && L[0]; });
  await shot('deer_night', '(g) => { const c = g.car, A = window.__d2 || { x: c.x, z: c.z + 30 }; const s = Math.sin(c.yaw), co = Math.cos(c.yaw); return [c.x + s * 2, c.y + 1.3, c.z + co * 2, A.x, g.terrainHeight(A.x, A.z) + 1, A.z]; }');
  await page.evaluate(() => { const g = window.__game; g.App.tod = 13; });

  /* ---- dolphins ---- */
  const dl = await page.evaluate(() => { const g = window.__game, Bt = g.Boat, D = g.Dolph, out = {}; const P = Bt.boats[0]; if (!P) return { none: true };
    g.Foot.on = true; g.Foot.x = P.x + 2; g.Foot.z = P.z; Bt.board(P); if (!Bt.on) return { noBoard: true };
    /* out to deep water */
    let best = null; for (let k = 0; k < 60; k++) { const a = k * 0.37, d = 300 + k * 40, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (g.terrainHeight(x, z) < -12) { best = { x, z }; break; } }
    if (!best) return { noDeep: true }; P.x = best.x; P.z = best.z; P.yaw = 0.4; window.__run(5);
    D.spawn(P); out.n = D.pod.length; P.thr = 0.55; let maxY = -9, maxD = 0;
    for (let i = 0; i < 30 * 14; i++) { P.thr = 0.55; window.__run(1); for (const d of D.pod) { maxY = Math.max(maxY, d.g.position.y); if (i > 150) maxD = Math.max(maxD, Math.hypot(d.x - P.x, d.z - P.z)); } }
    out.maxY = +maxY.toFixed(2); out.maxD = +maxD.toFixed(1); out.boatV = +(P.speed || 0).toFixed(1); window.__boat = P; return out; });
  console.log(JSON.stringify(dl));
  ok(dl.n >= 2, 'out at sea in a boat, a pod of dolphins arrives (' + dl.n + ')');
  ok(dl.maxD > 0 && dl.maxD < 30, 'they keep pace beside the boat (never more than ' + dl.maxD + ' m off at ' + dl.boatV + ' m/s)');
  ok(dl.maxY > 0.8, 'and leap clear of the water (' + dl.maxY + ' m up)');
  await page.evaluate(() => { const g = window.__game, D = g.Dolph; for (const d of D.pod) d.jt = 0; window.__run(14); });
  await shot('dolphins', '(g) => { const P = window.__boat, s = Math.sin(P.yaw), c = Math.cos(P.yaw); return [P.x - s * 6 + c * 14, 4, P.z - c * 6 - s * 14, P.x + s * 6, 0.5, P.z + c * 6]; }');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
