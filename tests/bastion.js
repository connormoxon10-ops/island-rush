/* Fort Bastion, the military base island: the base is built with its solids; low aircraft are shot down; sneaking (crouched) keeps you unseen
   where standing gets you spotted; spotted, the guards raise the alarm and shoot, and you are knocked out (no death); a takedown from behind;
   a helicopter's lock broken with E, flown to the airport and registered; the tank taken from the yard, driven onto the barge, the voyage
   under fire (the player shoots back), the beach, and the tank delivered to the garage.
   usage: node tests/bastion.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name, fn, a) => { if (!OUT) return; const u = await page.evaluate(fn, a); fs.writeFileSync(path.join(OUT, name), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 14;
    window.__foot = (x, z, yaw) => { const g = window.__game; g.spawnAt(x, z, yaw || 0); g.loadAround(x, z, 60); window.__run(8); g.key('KeyF', true); window.__run(2); g.key('KeyF', false); window.__run(4); return g.Foot.on; }; });
  /* the base */
  const info = await page.evaluate(() => { const g = window.__game, B = g.BASTION; g.spawnAt(B.X, B.Z + 30, 0); g.loadAround(B.X, B.Z, 60); window.__run(20);
    const o = {}; g.groundAt(B.X + 20, B.Z + 100, o); let boxes = 0; for (const ch of g.Chunks.map.values()) boxes += ch.cols.b.length;
    return { built: g.Bastion.built, h: +g.terrainHeight(B.X, B.Z).toFixed(1), sea: +g.terrainHeight(B.X - B.R - 400, B.Z).toFixed(1), boxes, nBox: g.Bastion.boxes.length, guards: g.Guards.list.length, helis: g.Heli.list.length, tank: !!g.Tank.yard }; });
  console.log(JSON.stringify(info));
  ok(info.built && info.h > 10 && info.sea < -5, 'Fort Bastion stands on its island (' + info.h + ' m up, sea all round)');
  ok(info.nBox > 150 && info.boxes > 100, info.nBox + ' solid buildings, walls and props, in the chunks\' colliders');
  ok(info.guards >= 24 && info.helis === 2 && info.tank, info.guards + ' guards, two helicopters and the tank');
  await shot('bastion_over.jpg', (o) => { const g = window.__game, B = g.BASTION; window.__now += 33; g.frame(window.__now); const c = g.camera; c.position.set(B.X - 330, 130, B.Z + 260); c.lookAt(B.X, 10, B.Z); c.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); });
  /* the air defences */
  const aa = await page.evaluate(() => { const g = window.__game, B = g.BASTION, P = g.Fly.planes.find((q) => q.id === 'sparrow'); g.spawnAt(P.x + 4, P.z, 0); window.__run(5); g.key('KeyF', true); window.__run(2); g.key('KeyF', false); window.__run(3); g.key('KeyF', true); window.__run(2); g.key('KeyF', false); window.__run(3);
    if (!g.Fly.on) return { board: false }; const Q = g.Fly.p; Q.x = B.X; Q.z = B.Z; Q.y = B.H + 70; Q.vx = 40; Q.vz = 0; Q.vy = 0; Q.gnd = false; Q.gt = 0; let f = 0; for (; f < 300 && g.Fly.on && Q.st !== 'wreck'; f++) { Q.y = B.H + 70; Q.vy = 0; window.__run(1); }
    const r = { board: true, shot: Q.st === 'wreck' || !g.Fly.on, secs: f / 30 }; window.__run(200); return r; });
  console.log(JSON.stringify(aa));
  ok(aa.board && aa.shot && aa.secs < 8, 'a plane flying low over the base is shot down (' + aa.secs.toFixed(1) + ' s)');
  /* sneaking vs standing in front of the HQ guards */
  const sn = await page.evaluate(() => { const g = window.__game, B = g.BASTION, G = g.Guards, q = G.list[2]; window.__foot(q.x, q.z + 34, Math.PI); const r = {};
    for (const mode of ['sneak', 'stand']) { G.reset(); g.Vit.hp = 100; g.Foot.sneakT = mode === 'sneak'; g.Foot.x = q.home.x + 2; g.Foot.z = q.home.z + 34; let mx = 0; for (let i = 0; i < 240; i++) { window.__run(1); mx = Math.max(mx, G.sus); if (G.alarm > 0.5) break; } r[mode] = { sus: +mx.toFixed(2), alarm: G.alarm > 0.5 }; }
    g.Foot.sneakT = false; return r; });
  console.log(JSON.stringify(sn));
  ok(!sn.sneak.alarm && sn.sneak.sus < 0.7, 'crouched (sneaking) 34 m in front of two guards, you go unseen (eye ' + sn.sneak.sus + ')');
  ok(sn.stand.alarm, 'standing there, you\'re spotted and the alarm goes up');
  const ko = await page.evaluate(() => { const g = window.__game; let f = 0; for (; f < 30 * 40 && !g.Vit.dead; f++) window.__run(1); const r = { dead: g.Vit.dead, why: g.Vit.why, secs: f / 30 };
    g.Vit.dead = false; g.Vit.hp = 100; g.Vit.deadT = 0; if (g.Vit.black) g.Vit.black.style.opacity = '0'; g.Guards.reset(); return r; });   /* (back on your feet here: the hospital has its own tests) */
  console.log(JSON.stringify(ko));
  ok(ko.dead && /Knocked out/.test(ko.why || ''), 'they open fire and knock you out (' + ko.secs.toFixed(0) + ' s): "' + ko.why + '"');
  /* a takedown from behind */
  const td = await page.evaluate(() => { const g = window.__game, G = g.Guards, q = G.list.find((x) => x.r.kind === 'post' && x.r.y === g.BASTION.H && x.id > 3); G.reset(); g.Foot.sneakT = true;
    g.Foot.x = q.x - Math.sin(q.yaw) * 1.3; g.Foot.z = q.z - Math.cos(q.yaw) * 1.3; window.__run(3); const near = G.near === q; g.key('KeyE', true); window.__run(1); g.key('KeyE', false); window.__run(20); g.Foot.sneakT = false; return { near, mode: q.mode, alarm: G.alarm }; });
  console.log(JSON.stringify(td));
  ok(td.near && td.mode === 'down', 'sneak up behind a guard and E: a takedown knocks him out');
  if (OUT) { await page.evaluate(() => { const g = window.__game; g.Foot.sneakT = true; g.key('KeyW', true); window.__run(25); g.key('KeyW', false); });
    await shot('bastion_sneak.jpg', () => { const g = window.__game, F = g.Foot, c = g.camera; window.__now += 33; g.frame(window.__now); c.position.set(F.x + 3, F.y + 1.6, F.z + 2.5); c.lookAt(F.x, F.y + 0.7, F.z); c.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); });
    await page.evaluate(() => { window.__game.Foot.sneakT = false; }); }
  /* a helicopter: break the lock, fly it home, register it */
  if (OUT) for (const k of [0, 1]) await shot('bastion_heli' + k + '.jpg', (k) => { const g = window.__game, P = g.Heli.list[k], c = g.camera; window.__now += 33; g.frame(window.__now); c.position.set(P.x + 9, P.y + 2.5, P.z + 7); c.lookAt(P.x, P.y, P.z); c.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }, k);
  const he = await page.evaluate(() => { const g = window.__game, P = g.Heli.list[1]; g.Dev.god = true; g.save.set.dev = true; window.__foot(P.x + 12, P.z, 0); g.Foot.x = P.x + 3; g.Foot.z = P.z + 0.5; window.__run(3);
    const locked0 = P.locked; g.key('KeyF', true); window.__run(1); g.key('KeyF', false); window.__run(3); const refused = !g.Fly.on;
    g.key('KeyE', true); window.__run(175); g.key('KeyE', false); const unlocked = !P.locked; g.key('KeyF', true); window.__run(1); g.key('KeyF', false); window.__run(3); const flying = g.Fly.on && g.Fly.p === P;
    const A = g.Air.s; if (flying) { P.x = A.cx - 215; P.z = A.cz + 60; P.y = g.terrainHeight(P.x, P.z) + P.spec.cgY + 3; P.vx = P.vz = P.vy = 0; P.thr = 0.25; window.__run(240); }
    /* rockets: up a bit, fire a pair */
    let rk = 0; if (g.Fly.on) { P.y += 40; P.gnd = false; P.st = 'flying'; window.__run(2); const n0 = g.Tank.shells.length; g.key('KeyB', true); window.__run(1); g.key('KeyB', false); window.__run(10); g.key('KeyB', true); window.__run(1); g.key('KeyB', false); rk = g.Tank.shells.filter((s) => s.rk).length + (g.Tank.shells.length < n0 ? 0 : 0); window.__run(120); }
    g.Dev.god = false; return { locked0, refused, unlocked, flying, rk, reg: g.Heli.registered('hornet'), saved: !!(g.save.bastion && g.save.bastion.reg.hornet) }; });
  console.log(JSON.stringify(he));
  ok(he.locked0 && he.refused, 'the Hornet is locked down: F won\'t get you in');
  ok(he.unlocked && he.flying, 'hold E to break the lock, then F and it\'s yours to fly');
  ok(he.reg && he.saved, 'landed at the airport, it\'s registered and saved');
  ok(he.rk >= 2, 'B fires rockets from its pods (' + he.rk + ' in the air)');
  await page.evaluate(() => { const g = window.__game; if (g.Fly.on) { g.Fly.end(); } window.__run(10); });
  /* the tank and the barge */
  const tk = await page.evaluate(() => { const g = window.__game, T = g.Tank, Y = T.yardPos(); window.__foot(Y.x + 8, Y.z + 4, 0); g.Foot.x = Y.x + 3; g.Foot.z = Y.z + 1; window.__run(3); const near = T.near;
    g.key('KeyF', true); window.__run(1); g.key('KeyF', false); window.__run(5); const r = { near, mine: T.mine(), alarm: g.Guards.alarm > 0.5 };
    const B = T.barge, sn = Math.sin(B.yaw), cs = Math.cos(B.yaw); g.spawnAt(B.x + sn * 4, B.z + cs * 4, B.yaw + Math.PI); window.__run(30); r.aboard = T.mis; window.__run(140); r.sail = T.mis; r.boats = T.boats.length; return r; });
  console.log(JSON.stringify(tk));
  ok(tk.near && tk.mine && tk.alarm, 'F at the yard: in the Bulwark MBT, and the base is alerted');
  ok(tk.aboard === 'aboard' && tk.sail === 'sail' && tk.boats === 3, 'stopped on the barge\'s deck, it casts off; three patrol boats give chase');
  if (OUT) await shot('bastion_tank.jpg', () => { const g = window.__game, c = g.car, cam = g.camera; window.__now += 33; g.frame(window.__now); cam.position.set(c.x + 12, c.y + 6, c.z + 14); cam.lookAt(c.x, c.y + 1, c.z); cam.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); });
  const vy = await page.evaluate(() => { const g = window.__game, T = g.Tank, c = g.car, R0 = g.renderer.render; g.renderer.render = function () {}; let f = 0, shells = 0;
    for (; f < 30 * 220 && T.mis === 'sail'; f++) { const b = T.boats.filter((q) => q.hp > 0).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))[0]; if (b) T.aimY = Math.atan2(b.x - c.x, b.z - c.z); if (f % 30 === 0 && b) { g.key('KeyB', true); shells++; } window.__run(1); if (f % 30 === 0) g.key('KeyB', false); }
    const r = { mis: T.mis, sunk: T.boats.length === 0 || T.boats.every((b) => b.hp <= 0), health: Math.round(c.health), secs: f / 30, shells };
    g.key('KeyW', true); for (let k = 0; k < 30 * 25 && T.mis === 'beached'; k++) window.__run(1); g.key('KeyW', false); r.ashore = T.mis; r.ownedAshore = !!g.save.owned.tank;
    /* the tracks run: the links move round as it drives */
    const pr = g.Wheels.recs.filter((q) => q.player && q.obj.parent && q.obj.userData.trk).pop(), U = pr ? pr.obj.userData : null; g.Cam.view = 2; const off0 = U && U.trk ? U.trk[0].off : null; g.key('KeyW', true); window.__run(20); g.key('KeyW', false); r.trk = U && U.trk ? +(U.trk[0].off - off0).toFixed(2) : null;
    /* home: into the garage */
    g.spawnAt(g.GAR.ox, g.GAR.oz + 12, Math.PI); window.__run(10); g.key('KeyW', true); for (let k = 0; k < 30 * 12 && T.mis === 'home'; k++) window.__run(1); g.key('KeyW', false); g.renderer.render = R0;
    r.end = T.mis; r.inside = g.GAR.inside; r.owned = !!g.save.owned.tank; r.car = g.CUR.id; return r; });
  console.log(JSON.stringify(vy));
  ok(vy.mis === 'beached' && vy.health > 0, 'the barge gets across under fire and runs up on a beach (' + vy.secs.toFixed(0) + ' s, armour ' + vy.health + ')');
  ok(vy.sunk, 'shooting back (with the gun laying itself) sinks the patrol boats (' + vy.shells + ' shells)');
  ok(vy.ashore === 'home' && !vy.ownedAshore, 'driven off onto the beach: now take it home (not registered yet)');
  ok(vy.trk != null && Math.abs(vy.trk) > 0.5, 'the tracks run round as it drives (' + vy.trk + ' m of track moved)');
  ok(vy.end === 'done' && vy.owned && vy.car === 'tank', 'driven into your garage, it\'s registered and stays yours');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
