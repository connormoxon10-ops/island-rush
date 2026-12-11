/* The derelict station: dock in orbit and press E to board; scares spawn crawlers, the blaster and rifle knock them out in a spray of goo;
   getting caught drags you into the dark and back to the checkpoint; locked doors hold the hunter; the queen's sacs, then the reactor vent;
   the win unlocks the Bio-shell livery (kept through a reload of the save). usage: node tests/anomstation.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, set: { quality: 'low', traffic: 'low', peds: 'low', suits: 'off', cycle: 0 } })); } } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const run = (n) => page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }, n);
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game; if (g.App.mode === 'station') g.Sta.frame(0.0001); else if (g.App.mode === 'space') g.Orbit.frame(0.0001); else g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  const boot = () => page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 13; g.applyCar('anomaly', true);
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); g.Cam.view = 2; for (let i = 0; i < 60; i++) { window.__now += 33; g.frame(window.__now); } g.Wanted.stars = 0; });
  await boot();
  /* up to orbit in the jet, dock, E */
  await page.evaluate(() => { const g = window.__game; g.key('Digit3', true); g.key('Digit3', false); }); await run(80);
  const bd = await page.evaluate(() => { const g = window.__game, O = g.Orbit, A = g.AF, c = g.car; c.y = 1990; A.spd = 150; c.vy = 50; g.key('Space', true); let n = 0; while (g.App.mode === 'play' && n < 200) { window.__now += 33; g.frame(window.__now); n++; } g.key('Space', false);
    const port = O.portAt(new THREE.Vector3()), ax = new THREE.Vector3(0, 0, 1).applyQuaternion(O.station.quaternion); O.p.copy(port).addScaledVector(ax, 20); O.v.copy(ax).multiplyScalar(-8); n = 0; while (!O.docked && n < 200) { window.__now += 33; g.frame(window.__now); n++; }
    g.key('KeyE', true); g.key('KeyE', false); for (let i = 0; i < 20; i++) { window.__now += 33; g.frame(window.__now); }
    const S = g.Sta; return { docked: O.docked, mode: g.App.mode, room: S.room[Math.floor(S.p.z / 3) * S.W + Math.floor(S.p.x / 3)], lurk: S.aliens.length, hud: !document.getElementById('sta').hidden, hp: S.hp, wep: S.wep }; });
  console.log(JSON.stringify(bd)); ok(bd.docked && bd.mode === 'station' && bd.room === 0 && bd.hud, 'docked, E boards the station: first person in the airlock');
  ok(bd.lurk >= 5 && bd.hp === 100 && bd.wep === 'blaster', 'aliens lurk inside (' + bd.lurk + '); you start with the arm blaster');
  await shot('st_airlock');
  /* hall A: the lights die and a crawler comes; blast it: goo */
  const ha = await page.evaluate(() => { const g = window.__game, S = g.Sta; S.p.set(S.cx(8), 0, S.cz(2)); S.yaw = -Math.PI / 2; let n = 0; const n0 = S.aliens.length; for (let i = 0; i < 4; i++) { window.__now += 33; g.frame(window.__now); }
    const a = S.aliens[S.aliens.length - 1], spawned = S.aliens.length > n0, bo = S.blackout; for (let i = 0; i < 25; i++) { window.__now += 33; g.frame(window.__now); }
    let blobs = 0; while (!a.dead && n < 200) { const dx = a.x - S.p.x, dz = a.z - S.p.z; S.yaw = Math.atan2(-dx, -dz); S.pitch = Math.atan2(0.35 - 1.6, Math.hypot(dx, dz)); S.firing = true; window.__now += 33; g.frame(window.__now); n++; blobs = Math.max(blobs, S.blobs.length); }
    S.firing = false; for (let i = 0; i < 40; i++) { window.__now += 33; g.frame(window.__now); } return { spawned, blackout: +bo.toFixed(1), dead: a.dead, n, blobs, puddles: (S.puddles || []).length, kills: S.kills | 0, hp: S.hp }; });
  console.log(JSON.stringify(ha)); ok(ha.spawned && ha.blackout > 1, 'hall A: the lights die and a crawler comes for you');
  ok(ha.dead && ha.blobs > 10 && ha.puddles > 5, 'the blaster knocks it out: it spews green goo (' + ha.blobs + ' blobs, ' + ha.puddles + ' puddles)');
  await page.evaluate(() => { const g = window.__game, S = g.Sta; S.yaw = -Math.PI / 2 + 0.3; S.pitch = -0.5; }); await shot('st_goo');
  /* get caught: dragged into the dark, back at the checkpoint */
  const ct = await page.evaluate(() => { const g = window.__game, S = g.Sta; S.hp = 8; const a = S.spawn('c', S.p.x - 1.2, S.p.z, { state: 'chase' }); let n = 0, dead = false, t = 0, low = 9; while (n < 200) { window.__now += 33; g.frame(window.__now); n++; if (S.dead) { dead = true; t = S.dead.t; low = Math.min(low, g.camera.position.y); } else if (dead) break; }
    void a; return { dead, t: +t.toFixed(1), low: +low.toFixed(2), hp: S.hp, cp: S.cp, room: S.room[Math.floor(S.p.z / 3) * S.W + Math.floor(S.p.x / 3)] }; });
  console.log(JSON.stringify(ct)); ok(ct.dead && ct.low < 0.5 && ct.t > 3, 'caught: knocked flat and dragged into the dark');
  ok(ct.hp === 100 && ct.room === 0, 'then back at the last checkpoint with full health');
  /* the rifle in the armory, checkpoint 1 on the way */
  const rf = await page.evaluate(() => { const g = window.__game, S = g.Sta; for (const a of S.aliens) a.dead = true; const go = (i, j) => { S.p.set(S.cx(i), 0, S.cz(j)); for (let k = 0; k < 3; k++) { window.__now += 33; g.frame(window.__now); } };
    go(15, 8); const cp = S.cp; go(10, 12); go(6, 12); go(5, 12); const has = S.hasRifle, wep = S.wep; S.yaw = 0; S.pitch = 0; S.firing = true; for (let i = 0; i < 10; i++) { window.__now += 33; g.frame(window.__now); } S.firing = false; return { cp, has, wep, mag: S.mag, armory: S.aliens.filter((a) => !a.dead).length }; });
  console.log(JSON.stringify(rf)); ok(rf.cp === 1, 'checkpoint 1 at hall B'); ok(rf.has && rf.wep === 'rifle' && rf.mag < 30, 'the pulse rifle from the armory fires (mag ' + rf.mag + '/30)'); ok(rf.armory >= 2, 'picking it up wakes crawlers in the armory vents');
  await run(20); await shot('st_armory');
  /* the long hall: the hunter drops in behind; run through the door and lock it */
  const hu = await page.evaluate(() => { const g = window.__game, S = g.Sta; for (const a of S.aliens) if (a.kind === 'c') { a.dead = true; a.dieT = 0; } S.hp = 100; S.p.set(S.cx(23), 0, S.cz(12)); S.yaw = Math.PI / 2; for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); }
    const H = S.hunter; if (!H) return null; S.p.set(S.cx(25) - 0.4, 0, S.cz(12)); for (let i = 0; i < 30; i++) { window.__now += 33; g.frame(window.__now); }
    g.key('KeyE', true); g.key('KeyE', false); const d = S.doors.find((q) => q.i === 24); const locked = d.lock > 0; let minX = 99, n = 0; for (n = 0; n < 150; n++) { window.__now += 33; g.frame(window.__now); minX = Math.min(minX, S.cx(24) - H.x); }
    return { spawned: true, state: H.state, locked, bang: +d.bang.toFixed(1), stayed: H.x < S.cx(24) - 0.3, hp: S.hp, dead: !!S.dead }; });
  console.log(JSON.stringify(hu)); ok(hu && hu.spawned, 'the long hall: the hunter drops in behind you');
  ok(hu && hu.locked && hu.stayed && hu.bang > 1 && !hu.dead, 'E locks the door: the hunter bangs on it but can\'t get through (yet)');
  await page.evaluate(() => { const g = window.__game, S = g.Sta, H = S.hunter; S.p.set(H.x + 6, 0, H.z); const d = S.doors.find((q) => q.i === 24); d.lock = 0; d.open = 1; S.yaw = Math.atan2(-(H.x - S.p.x), -(H.z - S.p.z)); S.pitch = 0.08; H.state = 'stalk'; }); await run(2); await shot('st_hunter');
  /* the queen: sacs, then the vent */
  const q = await page.evaluate(() => { const g = window.__game, S = g.Sta; if (S.hunter) { S.hunter.state = 'retreat'; S.hunter.y = 9; } for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); }
    S.p.set(S.cx(16), 0, S.cz(21)); for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); } const cp = S.cp; S.p.set(S.cx(10), 0, S.cz(21)); for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); }
    const Q = S.queen; if (!Q) return { cp, queen: false }; const sealed = S.doors.find((d) => d.i === 13).lock > 900; S.hp = 999; let shots = 0;
    for (const s of Q.sacs) { let k = 0; while (s.hp > 0 && k < 30) { Q.m.updateMatrixWorld(true); const w = s.m.getWorldPosition(new THREE.Vector3()), dx = w.x - S.p.x, dz = w.z - S.p.z; S.yaw = Math.atan2(-dx, -dz); S.pitch = Math.atan2(w.y - 1.6, Math.hypot(dx, dz)); g.camera.position.set(S.p.x, 1.6, S.p.z); g.camera.rotation.set(S.pitch, S.yaw, 0, 'YXZ'); S.shoot(50, 0, 0xffffff); shots++; k++; window.__now += 33; g.frame(window.__now); S.hp = 999; } }
    const phase = Q.phase, armed = S.ventArmed; let w = 0; while (!Q.onVent && w < 600) { window.__now += 33; g.frame(window.__now); S.hp = 999; w++; } const onVent = !!Q.onVent, wt = +(w / 30).toFixed(1); for (let i = 0; i < 60; i++) { window.__now += 33; g.frame(window.__now); S.hp = 999; } const stays = Math.hypot(Q.x - S.cx(S.VENT.i), Q.z - S.cz(S.VENT.j)) < 0.5; S.p.set(S.cx(S.CONSOLE.i) + 0.4, 0, S.cz(S.CONSOLE.j)); S.ventT = 0; S.use(); const vented = Q.vented;
    for (let i = 0; i < 80; i++) { window.__now += 33; g.frame(window.__now); S.hp = 999; } const sv = g.save.orbit; return { cp, queen: true, sealed, shots, phase, armed, onVent, wt, stays, vented, won: sv.sta.won, bio: sv.bio, liv: sv.liv, money: g.save.money }; });
  console.log(JSON.stringify(q)); ok(q.cp === 3 && q.queen && q.sealed, 'checkpoint 3, then the core: the queen wakes and the door seals');
  ok(q.phase === 2 && q.armed, 'shooting her five sacs enrages her and arms the reactor vent (' + q.shots + ' shots)');
  ok(q.onVent && q.stays, 'with her sacs gone she crawls onto the reactor vent by herself and stays there (' + q.wt + ' s)');
  ok(q.vented && q.won && q.bio && q.liv === 'bio', 'on the vent, the switch blows her out: station cleared, Bio-shell livery unlocked');
  await shot('st_win');
  /* out through the airlock: the Anomaly wears it */
  const lv = await page.evaluate(() => { const g = window.__game, S = g.Sta; S.p.set(S.cx(2), 0, S.cz(2)); for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); } g.key('KeyE', true); g.key('KeyE', false); for (let i = 0; i < 20; i++) { window.__now += 33; g.frame(window.__now); }
    const m = g.car.ext.userData.paint; return { mode: g.App.mode, bio: !!g.car.ext.userData.bio, dark: m.color.r < 0.1, emis: m.emissive.r }; });
  console.log(JSON.stringify(lv)); ok(lv.mode === 'space' && lv.bio && lv.dark, 'E at the airlock: back in orbit, and the Anomaly wears the Bio-shell');
  await page.evaluate(() => { const g = window.__game, O = g.Orbit; O.undock(); for (let i = 0; i < 40; i++) { window.__now += 33; g.frame(window.__now); } }); await shot('st_livery');
  /* the livery survives a reload of the save */
  await page.evaluate(() => { const g = window.__game; g.writeSave ? g.writeSave() : 0; }); await page.reload({ timeout: 600000 }); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 }); await boot(); await run(10);
  const rl = await page.evaluate(() => { const g = window.__game, o = g.save.orbit || {}; return { bio: o.bio, liv: o.liv, won: o.sta && o.sta.won, on: !!g.car.ext.userData.bio }; });
  console.log(JSON.stringify(rl)); ok(rl.bio && rl.liv === 'bio' && rl.won && rl.on, 'after a reload: still won, still wearing the Bio-shell');
  await page.evaluate(() => { const g = window.__game, c = g.car; g.Cam.hold = true; g.camera.position.set(c.x + 5, c.y + 2.5, c.z + 5); g.camera.lookAt(c.x, c.y + 1, c.z); }); await shot('st_livery_island');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
