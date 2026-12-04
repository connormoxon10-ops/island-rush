/* The Solana Gateway. One highway joins Neo Haven to Solana City, and the GPS routes over it; over the water it is a deck with the sea under
   it (no causeway), up at channel height over the main span between the two pylons. Driving across: the car stays on the deck all the way,
   the parapets hold it on, the first crossing plays as a film (letterbox, title, the camera cutting between its shots), the second does not
   unless the setting says every time, and C skips it. The pylons stop an aircraft; a boat passes under the deck on the water; at night the
   lights come on; the ship works the strait. The main island's roads and mission ids are as they were.
   usage: node tests/bridge.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.evaluate(() => window.__run(1)); await page.screenshot({ path: path.join(OUT, 'bridge_' + n + '.jpg'), quality: 85 }); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 15; });
  const plan = await page.evaluate(() => { const g = window.__game, B = g.Bridge, r = B.r, R = (v) => Math.round(v);
    const link = g.links.find((l) => l.bridge), rt = g.computeRoute(g.towns[0].cx, g.towns[0].cz, g.towns[14].cx, g.towns[14].cz);
    const onDeck = rt.filter((p) => { g.nearestRoad(p.x, p.z); return g.NR.seg >= 0 && g.segs[g.NR.seg].deck && g.NR.d < 2; }).length;
    const mid = (B.s0 + B.s1) / 2, q = {}; g.roadPoint(r, mid, q); const sea = [B.py[0], B.py[1], q].map((p) => R(g.terrainHeight(p.x, p.z)));
    return { from: g.towns[link.a].name, to: g.towns[link.b].name, L: R(B.L), mid: R(q.h), sea, onDeck, roads1: g.roads.filter((x) => x.isle !== 2 && !x.bridge).length, ids: g.missions.slice(0, 23).every((m, i) => m.id === 'm' + i) }; });
  console.log(JSON.stringify(plan));
  ok(plan.from === 'Neo Haven' && plan.to === 'Solana City' && plan.L > 2500, 'the Solana Gateway joins Neo Haven to Solana City (' + plan.L + ' m of deck over the water)');
  ok(plan.onDeck > 20, 'the GPS from Port Marlow to Solana City goes over it');
  ok(plan.sea.every((h) => h < -18) && plan.mid >= 50, 'the sea is under the deck (no causeway), and the main span is ' + plan.mid + ' m up');
  ok(plan.roads1 === 221 && plan.ids, 'the main island\'s roads and mission ids are as they were');
  /* the first crossing */
  const cross = (setting, short) => page.evaluate(([setting, short]) => { const g = window.__game, B = g.Bridge, q = {}; if (setting) g.save.set.bridgecam = setting; g.roadPoint(B.r, B.s0 - 160, q); g.spawnAt(q.x, q.z, Math.atan2(q.tx, q.tz)); g.loadAround(q.x, q.z, 8); window.__run(15);
    let minDy = 1e9, cine = false, bars = false, title = '', shots = new Set(); const n0 = B.S().n; g.key('KeyW', true);
    for (let i = 0; i < (short ? 360 : 30 * 110); i++) { window.__run(1); if (B.cine) { cine = true; shots.add(B.cine.shot); bars = bars || document.body.classList.contains('brCine'); title = title || document.querySelector('#brTitle b').textContent; }
      g.nearestRoad(g.car.x, g.car.z); if (g.NR.seg >= 0 && g.segs[g.NR.seg].deck) minDy = Math.min(minDy, g.car.y - g.NR.h);
      if (g.car.speed * 3.6 > 240) g.key('KeyW', false); else g.key('KeyW', true); if (!B.on && i > 300 && Math.hypot(g.car.x - g.towns[14].cx, g.car.z - g.towns[14].cz) < 1400) break; }
    g.key('KeyW', false); window.__run(15); return { minDy: Math.round(minDy * 100) / 100, cine, bars, title, shots: shots.size, n: B.S().n - n0, after: !!B.cine || document.body.classList.contains('brCine'), isle: g.towns[g.Duty.townAt(g.car.x, g.car.z).id].isle }; }, [setting, short]);
  await page.evaluate(() => { window.__game.save.bridge = { n: 0 }; });
  const c1 = await cross(); console.log(JSON.stringify(c1));
  ok(c1.minDy > -0.4 && c1.isle === 2, 'driving across: on the deck all the way (lowest ' + c1.minDy + ' m above it), and onto Isla Solana');
  ok(c1.cine && c1.bars && /SOLANA GATEWAY/.test(c1.title) && c1.shots >= 5, 'the first crossing plays as a film: letterbox, "' + c1.title + '", ' + c1.shots + ' shots');
  ok(c1.n === 1 && !c1.after, 'and it ends when you are across (crossing counted)');
  const c2 = await cross(null, true); console.log(JSON.stringify(c2));
  ok(!c2.cine && c2.n === 0, 'the second crossing just drives (the setting is "first time")');
  /* every time, and C skips */
  const skip = await page.evaluate(() => { const g = window.__game, B = g.Bridge, q = {}; g.save.set.bridgecam = 'always'; g.roadPoint(B.r, B.s0 - 120, q); g.spawnAt(q.x, q.z, Math.atan2(q.tx, q.tz)); g.loadAround(q.x, q.z, 8); window.__run(10); g.key('KeyW', true);
    let n = 0; while (!B.cine && n++ < 400) window.__run(1); const started = !!B.cine; window.__run(30); g.key('KeyC', true); g.key('KeyC', false); window.__run(5); g.key('KeyW', false); const view = g.Cam.view; return { started, skipped: !B.cine && !document.body.classList.contains('brCine') }; });
  ok(skip.started && skip.skipped, 'set to every time it plays again, and C skips it');
  await page.evaluate(() => { window.__game.save.set.bridgecam = 'first'; });
  /* the parapets */
  const rail = await page.evaluate(() => { const g = window.__game, B = g.Bridge, q = {}; g.roadPoint(B.r, (B.s0 + B.s1) / 2 - 300, q); g.spawnAt(q.x, q.z, Math.atan2(q.tx, q.tz) + 0.5); g.loadAround(q.x, q.z, 6); window.__run(5);
    g.car.vx = q.tx * 40 - q.tz * 14; g.car.vz = q.tz * 40 + q.tx * 14; let lat = 0; for (let i = 0; i < 90; i++) { window.__run(1); g.nearestRoad(g.car.x, g.car.z); lat = Math.max(lat, g.NR.d); } return { lat: Math.round(lat * 10) / 10, dy: Math.round((g.car.y - g.NR.h) * 10) / 10 }; });
  ok(rail.lat < 9 && rail.dy > -0.5, 'swerving into the side at 150 km/h, the parapet holds you on the deck (' + rail.lat + ' m from the middle)');
  /* aircraft, boats, night, the ship */
  const misc = await page.evaluate(() => { const g = window.__game, B = g.Bridge, P = B.py[0], q = {}; g.loadAround(P.x, P.z, 6); const pyl = g.solidHit(P.x, 150, P.z, 0.5);
    g.roadPoint(B.r, (B.s0 + B.s1) / 2, q); const o = {}; g.Boat.on = true; g.groundAt(q.x, q.z, o); const boatH = o.h; g.Boat.on = false; g.groundAt(q.x, q.z, o); const carH = o.h;
    g.App.tod = 22.5; window.__run(40); const night = B.lightMat.opacity, s0 = B.ship.position.clone(); window.__run(60); const shipMoved = s0.distanceTo(B.ship.position);
    return { pyl, boatH: Math.round(boatH), carH: Math.round(carH), deck: Math.round(q.h), night: Math.round(night * 100) / 100, ship: Math.round(shipMoved * 10) / 10 }; });
  console.log(JSON.stringify(misc));
  ok(misc.pyl > 0, 'the pylons stop an aircraft');
  ok(misc.boatH < 0 && Math.abs(misc.carH - misc.deck) < 1, 'a boat goes under the deck on the water; a car rides on it');
  ok(misc.night > 0.5, 'at night the cable lights come on');
  ok(misc.ship > 5, 'the container ship works the strait (' + misc.ship + ' m in 2 s)');
  if (OUT) { await page.evaluate(() => { const g = window.__game, B = g.Bridge, P = B.py[1]; g.App.tod = 21.8; g.camera.position.set(P.x - P.tz * 600 + P.tx * 300, 80, P.z + P.tx * 600 + P.tz * 300); g.camera.lookAt(P.x, 80, P.z); g.camera.updateMatrixWorld(); g.renderNow(); }); await page.screenshot({ path: path.join(OUT, 'bridge_night.jpg'), quality: 85 }); }
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
