/* Crashing into buildings. A car driven into a wall at 40, 80 and 150 km/h: the car loses more health the faster it went, and the wall is
   marked to match (cracks, then a hole punched through the render) with rubble and dust; hitting the same spot again grows the mark. A car
   that explodes against a wall blackens it. A plane rolling slowly into a hangar bumps off it and pays for the paint; a plane flown into a
   tower at speed crashes, and the tower is left holed, scorched and on fire. Rooftop clutter (stacks, billboards, chimneys) is solid.
   usage: node tests/building_crash.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript((q) => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 500000, set: { quality: q, traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } }, process.env.QUALITY || 'medium');
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; const u = await page.evaluate(() => { const g = window.__game; window.__now += 33; g.frame(window.__now); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }); fs.writeFileSync(path.join(OUT, 'bcrash_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); g.Ruin.off = true; /* (this test is about the marks; knocking buildings down is tests/wrecking.js) */ window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 14; });

  /* ---- cars ---- */
  const cars = await page.evaluate(() => { const g = window.__game, c = g.car, B = g.BDmg, T = g.towns[+(window.__TOWN || 0)]; g.loadAround(T.cx, T.cz, 3);
    let tgt = null; for (const ch of g.Chunks.map.values()) { for (const o of ch.cols.b) { if (o[2] - o[0] < 10 || o[3] - o[1] < 8 || o[4] - o[5] < 8 || o[4] - o[5] > 30) continue; const x = (o[0] + o[2]) / 2, gh = g.terrainHeight(x, o[1] - 1.5); if (Math.abs(o[5] - gh) > 1.5) continue;
      let clear = true; for (let d = 2; d < 34 && clear; d += 1) for (const dx of [-1.5, 0, 1.5]) if (g.solidHit(x + dx, g.terrainHeight(x + dx, o[1] - d) + 0.8, o[1] - d, 0.3)) { clear = false; break; } if (clear) { tgt = o; break; } } if (tgt) break; }
    if (!tgt) return { none: true }; window.__tgt = tgt; const out = [];
    for (const [kmh, dx] of [[40, -3], [80, 0], [150, 3]]) { const x = (tgt[0] + tgt[2]) / 2 + dx; g.spawnAt(x, tgt[1] - 26, 0); c.health = 100; c.wrecked = 0; window.__run(3); const v = kmh / 3.6, m0 = B.marks.length, d0 = B.deb.length; c.vx = 0; c.vz = v; c.speed = v;
      let first = -1; for (let i = 0; i < 110; i++) { window.__run(1); if (first < 0 && c.health < 100) first = c.health; if (c.wrecked > 0) break; }
      const mine = B.marks.filter((m) => m.o === tgt); out.push({ kmh, hp: Math.round(first < 0 ? c.health : first), marks: B.marks.length - m0, kinds: mine.map((m) => m.kind), sizes: mine.map((m) => +m.size.toFixed(1)), deb: B.deb.length - d0, wrecked: c.wrecked > 0 });
      g.Vit.hp = 100; g.Vit.dead = false; }
    /* the same spot again at 60: the mark grows */
    const x = (tgt[0] + tgt[2]) / 2 - 3, near = () => B.marks.filter((m) => m.o === tgt && m.kind !== 'scorch' && Math.abs(m.x - x) < 1.6), before = B.marks.filter((m) => m.o === tgt).length, s0 = Math.max(0, ...near().map((m) => m.size)); window.__dbgM = B.marks.filter((m) => m.o === tgt).map((m) => [+m.x.toFixed(1), +m.y.toFixed(1), m.kind, +m.size.toFixed(1)]);
    g.spawnAt(x, tgt[1] - 26, 0); c.health = 100; c.wrecked = 0; window.__run(3); c.vz = 60 / 3.6; c.speed = c.vz; window.__run(75);
    const after = B.marks.filter((m) => m.o === tgt).length, s1 = Math.max(0, ...near().map((m) => m.size));
    g.Vit.hp = 100; g.Vit.dead = false;
    return { out, again: { before, after, s0: +s0.toFixed(2), s1: +s1.toFixed(2), x: +x.toFixed(1), marks: window.__dbgM } }; });
  console.log(JSON.stringify(cars));
  if (!cars.none) {
    const [a, b, c] = cars.out;
    ok(a.hp > b.hp && b.hp >= c.hp, 'the car takes more damage the faster it hits the wall (health after the first hit: ' + a.hp + ' at 40, ' + b.hp + ' at 80, ' + c.hp + ' at 150 km/h)');
    ok(a.marks >= 1 && a.kinds.includes('crack'), '40 km/h: the wall is cracked');
    ok(c.kinds.includes('hole') && c.sizes.some((s) => s > 3), '150 km/h: a hole punched into the wall (marks ' + c.kinds.join(',') + ', sizes ' + c.sizes.join(',') + ')');
    ok(b.deb > 5 && c.deb > b.deb, 'rubble flies: ' + b.deb + ' pieces at 80, ' + c.deb + ' at 150');
    ok(cars.again.after === cars.again.before && cars.again.s1 > cars.again.s0, 'hitting the same spot again grows that mark (' + cars.again.s0 + ' m -> ' + cars.again.s1 + ' m) instead of adding another');
  } else ok(false, 'found a wall to drive at');
  /* look at the wall: back the car off and turn the camera on it */
  const shot = async (n, fn) => { if (!OUT) return; const u = await page.evaluate((src) => { const g = window.__game; window.__now += 33; g.frame(window.__now); const v = (0, eval)(src)(g); g.camera.position.set(v[0], v[1], v[2]); g.camera.lookAt(v[3], v[4], v[5]); g.camera.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }, fn); fs.writeFileSync(path.join(OUT, 'bcrash_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game, t = window.__tgt; if (!t) return; g.spawnAt((t[0] + t[2]) / 2 + 14, t[1] - 20, 0); window.__run(50); });
  await shot('car_wall', '(g) => { const t = window.__tgt, x = (t[0] + t[2]) / 2; return [x + 3.5, t[5] + 2.2, t[1] - 8.5, x - 0.5, t[5] + 1.4, t[1]]; }');

  /* ---- an exploding car blackens the wall beside it ---- */
  const boom = await page.evaluate(() => { const g = window.__game, B = g.BDmg, t = window.__tgt; if (!t) return {}; const n0 = B.marks.filter((m) => m.kind === 'scorch').length;
    g.spawnAt((t[0] + t[2]) / 2 + 1, t[1] - 2.2, Math.PI / 2); window.__run(3); g.Foot.exit && g.Foot.exit(); window.__run(2); g.car.health = -1; window.__run(4);
    return { scorch: B.marks.filter((m) => m.kind === 'scorch').length - n0 }; });
  ok(boom.scorch >= 1, 'a car blowing up against a wall leaves it scorched (' + boom.scorch + ')');
  await page.evaluate(() => { const g = window.__game; window.__run(60); });

  /* ---- planes ---- */
  const bump = await page.evaluate(() => { const g = window.__game, B = g.BDmg, A = g.Air.s, F = g.Fly; g.Vit.hp = 100; g.Vit.dead = false; g.car.wrecked = 0; g.car.health = 100;
    for (let i = 0; i < 40; i++) g.Chunks.update(A.cx, A.cz, 3); const sp = F.planes.find((p) => p.id === 'sparrow');
    /* a hangar wall with clear apron in front of its -z face */
    let tgt = null; for (const o of g.Air.boxes) { if (o[4] - o[5] < 5 || o[2] - o[0] < 14) continue; const x = (o[0] + o[2]) / 2; let clear = true; for (let d = 1; d < 20 && clear; d++) for (const dx of [-5, 0, 5]) if (g.solidHit(x + dx, sp.home.y + 0.6, o[1] - d, 0.2)) { clear = false; break; } if (clear) { tgt = o; break; } }
    if (!tgt) return { none: true }; window.__hang = tgt;
    g.Foot.on = true; g.Foot.x = sp.x + 3; g.Foot.z = sp.z; g.Foot.state = 'walk'; F.board(sp); if (!F.on) return { board: false };
    const x = (tgt[0] + tgt[2]) / 2; sp.x = x; sp.z = tgt[1] - sp.spec.len * 0.5 - 2.5; sp.y = sp.home.y; sp.q.setFromAxisAngle(new g.THREE_.Vector3(0, 1, 0), 0); sp.vx = 0; sp.vy = 0; sp.vz = 4; sp.thr = 0.15; sp.gnd = true; sp.gt = 0.2;
    const m0 = g.save.money; let n = 0; while (n++ < 90 && !(g.save.money < m0)) window.__run(1); window.__run(20); window.__hangPlane = sp;
    return { st: sp.st, paid: m0 - g.save.money, marks: B.marks.filter((m) => Math.hypot(m.x - (tgt[0] + tgt[2]) / 2, m.z - tgt[1]) < 12).length, vz: +sp.vz.toFixed(2), gap: +(tgt[1] - (sp.z + sp.spec.len * 0.5)).toFixed(2) }; });
  console.log(JSON.stringify(bump));
  ok(!bump.none && bump.st === 'flying' && bump.paid > 0 && bump.marks >= 1 && bump.gap > -0.6, 'a plane rolling into a hangar at 14 km/h bumps off it (not a crash), pays ' + bump.paid + ' for the paint, and marks the wall');
  await page.evaluate(() => { const g = window.__game, P = window.__hangPlane, t = window.__hang; if (!P) return; g.Fly.view = 1; window.__run(20); });
  await pic('plane_bump');
  const tower = await page.evaluate(() => { const g = window.__game, B = g.BDmg, F = g.Fly, P = F.p, T = g.towns[6]; if (!P) return { none: true }; g.loadAround(T.cx, T.cz, 3);
    let tgt = null; for (const ch of g.Chunks.map.values()) { for (const o of ch.cols.b) { if (o[4] - o[5] < 28 || o[2] - o[0] < 10) continue; const x = (o[0] + o[2]) / 2, y = (o[4] + o[5]) / 2 + 4; let clear = true; for (let d = 2; d < 72 && clear; d += 2) if (g.solidHit(x, y, o[1] - d, 1.5)) clear = false; if (clear) { tgt = o; break; } } if (tgt) break; }
    if (!tgt) return { none: true }; window.__tower = tgt; const x = (tgt[0] + tgt[2]) / 2, y = (tgt[4] + tgt[5]) / 2 + 4;
    P.x = x; P.y = y; P.z = tgt[1] - 70; P.q.setFromAxisAngle(new g.THREE_.Vector3(0, 1, 0), 0); P.vx = 0; P.vy = 0; P.vz = 55; P.thr = 0.8; P.gnd = false; P.gt = 0; P.rpm = 1;
    const k0 = B.marks.length; let n = 0; while (P.st === 'flying' && n++ < 90) window.__run(1);
    const mine = B.marks.filter((m) => m.o === tgt); return { st: P.st, why: F.why, kinds: mine.map((m) => m.kind), sizes: mine.map((m) => +m.size.toFixed(1)), fires: B.fires.length, deb: B.deb.length }; });
  console.log(JSON.stringify(tower));
  ok(tower.st === 'wreck' && tower.kinds.includes('hole') && tower.kinds.includes('scorch') && tower.fires >= 1, 'a plane flown into a tower at 200 km/h crashes, and the tower is holed, scorched and burning (' + tower.why + ')');
  await page.evaluate(() => { const g = window.__game, t = window.__tower; if (!t) return; window.__run(45); g.Fly.end && g.Fly.end(); g.Fly.on = false; g.UI.flyMode(false); const x = (t[0] + t[2]) / 2, y = (t[4] + t[5]) / 2; g.Dev && 0;
    g.App.mode = 'play'; g.spawnAt(x - 30, t[1] - 60, 0.45); window.__run(5); g.Cam.view = 1; });
  await page.evaluate(() => { const g = window.__game, t = window.__tower; if (!t) return; const cam = g.camera, x = (t[0] + t[2]) / 2, y = (t[4] + t[5]) / 2; g.Dev && 0; window.__camHold = () => { cam.position.set(x - 26, y - 6, t[1] - 46); cam.lookAt(x, y, t[1]); }; });
  if (!tower.none) await shot('tower', '(g) => { const t = window.__tower, x = (t[0] + t[2]) / 2, y = (t[4] + t[5]) / 2 + 4; return [x - 22, y - 4, t[1] - 38, x, y, t[1]]; }');

  /* ---- rooftop clutter is solid now ---- */
  const roof = await page.evaluate(() => { const g = window.__game; let thin = 0; for (const ch of g.Chunks.map.values()) for (const o of ch.cols.b) if (o[2] - o[0] < 1.2 && o[4] - o[5] > 6 && o[5] > g.terrainHeight(o[0], o[1]) + 8) thin++; return { thin }; });
  ok(roof.thin > 0, 'spires, antennas and billboard posts on the roofs are solid (' + roof.thin + ' in view)');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
