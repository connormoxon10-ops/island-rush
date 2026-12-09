/* Rumble Rock, the off-road island: the mega ramp always gets you there (fast or slow) and back, the landing does no damage, there are ramps,
   mud and hundreds of things to smash, and smashing them works. usage: node tests/rumble.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 13;
    /* drive a mega ramp's run-up from a standing start or at speed v, full throttle, until down again */
    window.__jump = (label, v, start) => { const g = window.__game, R = g.Rumble, c = g.car, m = R.megas.find((q) => q.label === label), yaw = Math.atan2(m.ux, m.uz), s0 = start == null ? 40 : start;
      g.spawnAt(m.run.x + m.ux * s0, m.run.z + m.uz * s0, yaw); c.health = 100; c.wrecked = 0; c.vx = m.ux * v; c.vz = m.uz * v; c.speed = v; g.key('KeyW', true);
      const j0 = R.jumps || 0; let maxY = 0, flew = false, t = 0, li = 0;
      for (; t < 1200; t++) { window.__run(1); maxY = Math.max(maxY, c.y); if (R.fly) flew = true; li = Math.max(li, c.landImpact || 0); if (flew && !R.fly && !c.air) break; }
      const d = Math.hypot(c.x - m.tx, c.z - m.tz);   /* (where it touched down) */
      for (let i = 0; i < 40; i++) window.__run(1); g.key('KeyW', false); return { jumped: (R.jumps || 0) > j0, flew, frames: t, maxY: Math.round(maxY), health: Math.round(c.health), onIsle: R.on(c.x, c.z), dTarget: Math.round(d), wrecked: c.wrecked > 0, y: +c.y.toFixed(1), x: Math.round(c.x), z: Math.round(c.z) }; };
  });
  const info = await page.evaluate(() => { const g = window.__game, R = g.Rumble, k = {}; R.items.forEach((i) => k[i.kind] = (k[i.kind] || 0) + 1);
    const rk = {}; R.ramps.forEach((q) => rk[q.k] = (rk[q.k] || 0) + 1); return { ramps: R.ramps.length, rk, items: R.items.length, k, megas: R.megas.length, road: !!R.road, roadLen: R.road ? Math.round(R.road.len) : 0 }; });
  console.log(JSON.stringify(info));
  ok(info.megas === 2 && info.road, 'two mega ramps (there and back) and a road to the first (' + info.roadLen + ' m)');
  ok(info.ramps >= 40 && info.rk.kick && info.rk.table && info.rk.whoops, info.ramps + ' ramps: kickers, tabletops and whoops');
  ok(info.items >= 500 && Object.keys(info.k).length === 6, info.items + ' things to smash, six kinds');
  /* the jump there: at full speed, and from a slow roll-in; both make it */
  const fast = await page.evaluate(() => window.__jump('to Rumble Rock', 30)); console.log(JSON.stringify(fast));
  ok(fast.jumped && fast.onIsle && fast.dTarget < 120, 'the mega jump lands you on Rumble Rock (' + fast.dTarget + ' m from the mark, peak ' + fast.maxY + ' m)');
  ok(fast.health >= 95 && !fast.wrecked, 'and the landing ramp takes the hit (health ' + fast.health + ')');
  if (OUT) { await page.evaluate(() => { const g = window.__game; g.Cam.view = 2; window.__run(5); }); await page.screenshot({ path: path.join(OUT, 'rumble_landed.jpg'), quality: 85 }); }
  const slow = await page.evaluate(() => window.__jump('to Rumble Rock', 0, 0)); console.log(JSON.stringify(slow));
  ok(slow.jumped && slow.onIsle, 'from a standing start up the run-up it still makes it (' + slow.dTarget + ' m from the mark)');
  /* and back */
  const back = await page.evaluate(() => window.__jump('to the main island', 25)); console.log(JSON.stringify(back));
  ok(back.jumped && !back.onIsle && back.dTarget < 120 && back.health >= 95 && back.y > 1, 'the island\'s mega ramp takes you back to the main island (' + back.dTarget + ' m from the mark)');
  /* ground: mud is slippery, ramps are ramps */
  const gnd = await page.evaluate(() => { const g = window.__game, R = g.Rumble, RU = g.RUMBLE, o = {}; let mud = null;
    for (let i = 0; i < 4000 && !mud; i++) { const a = i * 2.39996, d = Math.sqrt(i / 4000) * RU.R * 0.8, x = RU.X + Math.cos(a) * d, z = RU.Z + Math.sin(a) * d; if (R.mudW(x - RU.X, z - RU.Z) > 0.8 && !R.rampAt(x, z, 2)) mud = { x, z }; }
    g.groundAt(mud.x, mud.z, o); const mu = o.mu, mudK = o.mud;
    const q = R.ramps.find((r) => r.k === 'kick'), sx = q.x + q.ux * (q.len - 0.5), sz = q.z + q.uz * (q.len - 0.5); g.groundAt(sx, sz, o); const kick = o.h - g.terrainHeight(sx, sz);
    const s2 = q.x + q.ux * 2, z2 = q.z + q.uz * 2; g.groundAt(s2, z2, o); const low = o.h - g.terrainHeight(s2, z2);
    return { mu: +mu.toFixed(2), mudK: +(mudK || 0).toFixed(2), kick: +kick.toFixed(2), qh: +q.h.toFixed(2), low: +low.toFixed(2) }; });
  console.log(JSON.stringify(gnd));
  ok(gnd.mu < 0.6 && gnd.mudK > 0.5, 'the mud is slippery (grip ' + gnd.mu + ')');
  ok(gnd.kick > gnd.qh * 0.8 && gnd.low < gnd.qh * 0.3, 'a kicker rises from the ground to its lip (' + gnd.low + ' → ' + gnd.kick + ' m)');
  /* smash: drive into a barrel pile */
  const sm = await page.evaluate(() => { const g = window.__game, R = g.Rumble, c = g.car; R.build();
    const it = R.items.find((i) => i.alive && i.kind === 'barrel' && !R.rampAt(i.x, i.z, 10)); const a = 0.6, x = it.x - Math.sin(a) * 14, z = it.z - Math.cos(a) * 14; const n0 = R.smashed || 0;
    for (const o of R.items) if (o !== it && o.alive && Math.abs(Math.cos(a) * (o.x - it.x) - Math.sin(a) * (o.z - it.z)) < 2.5 && Math.sin(a) * (o.x - x) + Math.cos(a) * (o.z - z) > 0) { o.alive = false; }   /* (a clear path to it) */
    g.spawnAt(x, z, a); c.vx = Math.sin(a) * 15; c.vz = Math.cos(a) * 15; c.speed = 15; for (let i = 0; i < 40; i++) window.__run(1);
    const P = g.Timber.P; return { alive: it.alive, smashed: (R.smashed || 0) - n0, bits: P.reduce((s, L) => s + L.filter((p) => p.live).length, 0), speed: +Math.abs(c.speed).toFixed(1) }; });
  console.log(JSON.stringify(sm));
  ok(!sm.alive && sm.smashed >= 1 && sm.bits > 3 && sm.speed > 8, 'a barrel bursts when you hit it and you carry on (' + sm.bits + ' pieces, ' + sm.speed + ' m/s)');
  if (OUT) { await page.evaluate(() => { const g = window.__game, R = g.Rumble, c = g.car, q = R.ramps.find((r) => r.k === 'table'); g.spawnAt(q.x - q.ux * 25 + q.uz * 12, q.z - q.uz * 25 - q.ux * 12, Math.atan2(q.ux, q.uz) - 0.4); g.Cam.view = 2; window.__run(30); });
    await page.screenshot({ path: path.join(OUT, 'rumble_ramps.jpg'), quality: 85 });
    await page.evaluate(() => { const g = window.__game, R = g.Rumble, m = R.megas[0]; g.spawnAt(m.run.x + m.ux * 20, m.run.z + m.uz * 20, Math.atan2(m.ux, m.uz)); window.__run(30); });
    await page.screenshot({ path: path.join(OUT, 'rumble_mega.jpg'), quality: 85 }); }
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
