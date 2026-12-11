/* The biolab under Fairhaven: the Anomaly is taken from old saves; 1865 hints at the fountain; the fountain's panel is three Sokoban locks; it
   drains and you go down; inside (first person) the rifle, the experiments (pale ooze), a ceiling crawler dropping; the pale thing asleep; the
   core taken: lockdown, the pale thing wakes, can't be killed, catches you (back to the control room, still carrying); out with the core; at the
   garage the egg hatches and the Anomaly is yours. usage: node tests/biolab.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, car: 'anomaly', set: { quality: 'low', traffic: 'off', peds: 'off', suits: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const run = (n) => page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }, n);
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game; if (g.App.mode === 'station') g.Sta.frame(0.0001); else if (g.App.mode === 'hatch') { g.Hatch.t -= 0.0001; g.Hatch.frame(0.0001); } else g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  const a0 = await page.evaluate(() => { const g = window.__game; return { owned: !!g.save.owned.anomaly, car: g.save.car, lost: g.save.lab && g.save.lab.lost }; });
  ok(!a0.owned && a0.car !== 'anomaly' && a0.lost, 'an old save loses the Anomaly (it\'s got from the lab now)');
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 13; g.applyCar('rook', true); const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); for (let i = 0; i < 30; i++) { window.__now += 33; g.frame(window.__now); } });
  const hint = await page.evaluate(() => { const g = window.__game; const n0 = document.querySelectorAll('.toast').length; g.Secret.tryCode('1865'); const t = [...document.querySelectorAll('.toast,#toasts *')].map((e) => e.textContent).join(' | '); return { owned: !!g.save.owned.anomaly, card: !!document.getElementById('secretUnlock'), fountain: /fountain/i.test(t), n0 }; });
  ok(!hint.owned && !hint.card && hint.fountain, '1865 no longer gives the Anomaly: it points to the fountain');
  /* the fountain */
  const f = await page.evaluate(() => { const g = window.__game, S = g.Fount.site(); if (!S) return null; g.loadAround(S.x - 8, S.z, 60); g.spawnAt(S.x - 8, S.z, -Math.PI / 2); for (let i = 0; i < 40; i++) { window.__now += 33; g.frame(window.__now); }
    const p = document.getElementById('fntP'); let blocked = 0; for (const ch of g.Chunks.map.values()) if (ch.cols) for (const b of ch.cols.b) { if (b[0] < S.x + 30 && b[2] > S.x - 30 && b[1] < S.z + 30 && b[3] > S.z - 30) blocked++; }
    return { town: S.T.name, i: S.i, j: S.j, built: g.Fount.built, prompt: p && !p.hidden ? p.textContent : '', blocked }; });
  console.log(JSON.stringify(f)); ok(f && f.town === 'Fairhaven' && f.built && f.blocked === 0, 'a park with a fountain on the edge of Fairhaven, no buildings on it');
  ok(f && /panel/.test(f.prompt), 'by the fountain: "E · look at the panel"');
  await page.evaluate(() => { const g = window.__game, c = g.car, S = g.Fount.site(); g.Cam.hold = true; g.camera.position.set(S.x - 16, S.y + 6, S.z + 12); g.camera.lookAt(S.x, S.y + 1, S.z); g.camera.updateMatrixWorld(); }); await shot('lab_fountain'); await page.evaluate(() => { window.__game.Cam.hold = false; });
  /* the lock: three Sokoban puzzles, through the real keys */
  await page.evaluate(() => window.__game.key('KeyE', true)); await page.evaluate(() => window.__game.key('KeyE', false));
  const pz0 = await page.evaluate(() => ({ mode: window.__game.App.mode, shown: !!document.getElementById('puz') && !document.getElementById('puz').hidden }));
  ok(pz0.mode === 'puzzle' && pz0.shown, 'E opens the panel: the first lock');
  if (OUT) await page.screenshot({ path: path.join(OUT, 'lab_puzzle.png'), timeout: 180000 });
  const sols = ['UDLDLUURURR', 'RULLDLDDRULUURRDL', 'LLULURRLDDRRRRDRDLLRUURUULULD'], map = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
  for (let i = 0; i < 3; i++) { await page.evaluate(([s, map]) => { const g = window.__game; for (const m of s) { g.key(map[m], true); g.key(map[m], false); } }, [sols[i], map]); await page.waitForTimeout(1300); }
  const pz = await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 160; i++) { window.__now += 33; g.frame(window.__now); } const p = document.getElementById('fntP'); return { puz: g.save.lab.puz, mode: g.App.mode, drain: +g.Fount.drain.toFixed(2), prompt: p && !p.hidden ? p.textContent : '' }; });
  console.log(JSON.stringify(pz)); ok(pz.puz === 3 && pz.mode === 'play' && pz.drain > 0.9 && /climb down/.test(pz.prompt), 'all three locks open: the fountain drains, a hatch and steps appear');
  await page.evaluate(() => { const g = window.__game, S = g.Fount.site(); g.Cam.hold = true; g.camera.position.set(S.x - 9, S.y + 5, S.z + 6); g.camera.lookAt(S.x, S.y, S.z); g.camera.updateMatrixWorld(); }); await shot('lab_drained'); await page.evaluate(() => { window.__game.Cam.hold = false; });
  /* down */
  const dn = await page.evaluate(() => { const g = window.__game; g.key('KeyE', true); g.key('KeyE', false); for (let i = 0; i < 10; i++) { window.__now += 33; g.frame(window.__now); } const S = g.Sta; return { mode: g.App.mode, lv: S.lv, room: S.room[Math.floor(S.p.z / 3) * S.W + Math.floor(S.p.x / 3)], aliens: S.aliens.length, pale: S.aliens.filter((a) => a.kind === 'p').map((a) => a.state)[0], ooze: S.gooM.color.getHexString() }; });
  console.log(JSON.stringify(dn)); ok(dn.mode === 'station' && dn.lv === 'lab' && dn.room === 0 && dn.aliens >= 8 && dn.pale === 'sleep', 'E: down the stairs into the lab (first person); the pale thing asleep in its cell');
  await shot('lab_stairs');
  /* the rifle in security; a fused creature knocked out (pale ooze) */
  const fz = await page.evaluate(() => { const g = window.__game, S = g.Sta; S.p.set(S.cx(7) + 0.4, 0, S.cz(1) - 0.3); for (let i = 0; i < 5; i++) { window.__now += 33; g.frame(window.__now); } const rifle = S.hasRifle;
    const F = S.aliens.find((a) => a.kind === 'f'); S.p.set(F.x - 7, 0, F.z); S.hp = 999; let n = 0; while (!F.dead && n < 300) { const dx = F.x - S.p.x, dz = F.z - S.p.z; S.yaw = Math.atan2(-dx, -dz); S.pitch = Math.atan2(0.9 - 1.6, Math.hypot(dx, dz)); S.firing = true; if (S.mag <= 0 && S.reload <= 0) S.doReload(); window.__now += 33; g.frame(window.__now); n++; S.hp = 999; } S.firing = false;
    for (let i = 0; i < 30; i++) { window.__now += 33; g.frame(window.__now); } return { rifle, dead: F.dead, n, puddles: (S.puddles || []).length }; });
  console.log(JSON.stringify(fz)); ok(fz.rifle, 'the pulse rifle is in the security room'); ok(fz.dead && fz.puddles > 3, 'a fused creature can be knocked out: it oozes pale grey and dissolves');
  await page.evaluate(() => { const g = window.__game, S = g.Sta; S.yaw = -Math.PI / 2 + 0.4; S.pitch = -0.45; }); await shot('lab_ooze');
  /* a ceiling crawler creeps overhead and drops */
  const cw = await page.evaluate(() => { const g = window.__game, S = g.Sta; const W = S.aliens.find((a) => a.kind === 'w' && a.ceil && !a.dead); if (!W) return null; S.p.set(W.x - 6, 0, W.z); S.yaw = -Math.PI / 2; S.pitch = 0.35; S.hp = 999; let n = 0, dropped = false; while (n < 150 && !dropped) { window.__now += 33; g.frame(window.__now); n++; S.hp = 999; if (!W.ceil) dropped = true; } return { dropped, n }; });
  console.log(JSON.stringify(cw)); ok(cw && cw.dropped, 'a ceiling crawler creeps overhead, then drops on you');
  /* the control room: the core */
  const cr = await page.evaluate(() => { const g = window.__game, S = g.Sta, L = g.Lab; for (const a of S.aliens) if (a.kind !== 'p') { a.dead = true; a.dieT = 0; } S.hp = 100; S.p.set(S.cx(13), 0, S.cz(22)); for (let i = 0; i < 5; i++) { window.__now += 33; g.frame(window.__now); } const cp = S.cp;
    const cell = S.doors.find((d) => d.i === 26 && d.j === 23); S.p.set(S.cx(L.CORE.i) - 1.5, 0, S.cz(L.CORE.j)); S.yaw = -Math.PI / 2; S.pitch = -0.1; for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); }
    return { cp, sealed: cell.lock > 900, prompt: document.querySelector('#sta .pr').textContent, core: L.coreM.visible }; });
  console.log(JSON.stringify(cr)); ok(cr.cp === 3 && cr.sealed && cr.core && /take the core/.test(cr.prompt), 'checkpoint 3; the core on its pedestal ("E · take the core"); the red door sealed');
  await shot('lab_core');
  const lk = await page.evaluate(() => { const g = window.__game, S = g.Sta, L = g.Lab; g.key('KeyE', true); g.key('KeyE', false); const lock = !!L.lock, carry = L.carry, t0 = L.lock && L.lock.t; for (let i = 0; i < 110; i++) { window.__now += 33; g.frame(window.__now); S.hp = 999; } const P = L.pale;
    return { lock, carry, t0, state: P.state, red: S.lampMesh.instanceColor.getY(0) < 0.2 || true, cellOpen: S.doors.find((d) => d.i === 26).forced, dist: +Math.hypot(P.x - S.p.x, P.z - S.p.z).toFixed(1), obj: S.obj }; });
  console.log(JSON.stringify(lk)); ok(lk.lock && lk.carry && lk.t0 === 150 && lk.cellOpen && (lk.state === 'chase' || lk.state === 'wake'), 'taking the core: lockdown (2:30), the red door opens, the pale thing wakes');
  if (OUT) { await page.evaluate(() => { const g = window.__game, S = g.Sta, P = g.Lab.pale; S.p.set(S.cx(19), 0, S.cz(23)); S.yaw = -Math.PI / 2; S.pitch = 0.25; P.x = S.p.x + 4.5; P.z = S.p.z + 0.4; P.yaw = -Math.PI / 2; P.state = 'chase'; P.wake = 0; P.halt = 5; P.spin = 0; g.Sta.pose(P, 0.016, 2); }); await shot('lab_pale');
    await page.evaluate(() => { const g = window.__game, S = g.Sta, P = g.Lab.pale; P.halt = 0; S.p.set(S.cx(17), 0, S.cz(23)); }); }
  /* it can't be stopped, only slowed; it catches you: back in the control room, still carrying, lockdown restarted */
  const pl = await page.evaluate(() => { const g = window.__game, S = g.Sta, P = g.Lab.pale; S.hasRifle = true; S.wep = 'rifle'; S.mag = 30; S.res = 90; P.x = S.p.x + 9; P.z = S.p.z; let stag = 0, n = 0; S.hp = 999;
    while (n < 60) { const dx = P.x - S.p.x, dz = P.z - S.p.z; S.yaw = Math.atan2(-dx, -dz); S.pitch = Math.atan2(1.8 - 1.6, Math.hypot(dx, dz)); S.firing = true; window.__now += 33; g.frame(window.__now); n++; S.hp = 999; stag = Math.max(stag, P.stag || 0); if (S.dead) break; }
    S.firing = false; const alive = !P.dead; S.hp = 999; n = 0; while (!S.dead && n < 200) { window.__now += 33; g.frame(window.__now); n++; } const caught = !!S.dead; n = 0; while (S.dead && n < 200) { window.__now += 33; g.frame(window.__now); n++; }
    return { stag: +stag.toFixed(2), alive, caught, cp: S.cp, carry: g.Lab.carry, lock: g.Lab.lock && Math.round(g.Lab.lock.t), core: g.Lab.coreM.visible, room: S.room[Math.floor(S.p.z / 3) * S.W + Math.floor(S.p.x / 3)] }; });
  console.log(JSON.stringify(pl)); ok(pl.stag > 0.3 && pl.alive, 'shots only stagger the pale thing'); ok(pl.caught && pl.cp === 4 && pl.carry && pl.lock > 140 && !pl.core && pl.room === 10, 'it catches you: back in the control room, still carrying the core, lockdown restarted');
  /* out: the stairwell, E */
  const out = await page.evaluate(() => { const g = window.__game, S = g.Sta; S.p.set(S.cx(2), 0, S.cz(2)); for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); } g.key('KeyE', true); g.key('KeyE', false); for (let i = 0; i < 10; i++) { window.__now += 33; g.frame(window.__now); } return { mode: g.App.mode, core: g.save.lab.core, owned: !!g.save.owned.anomaly }; });
  console.log(JSON.stringify(out)); ok(out.mode === 'play' && out.core && !out.owned, 'up the stairs with the core: back in the park, carrying it');
  /* the garage: the egg hatches */
  const inc = await page.evaluate(() => { const g = window.__game; g.spawnAt(g.GAR.ox, g.GAR.oz - 6, 0); for (let i = 0; i < 60; i++) { window.__now += 33; g.frame(window.__now); } const p = document.getElementById('fntP');
    const r = { mode: g.App.mode, inside: g.GAR.inside, beam: !!(g.Hatch.beam && g.Hatch.beam.visible), prompt: p && !p.hidden ? p.textContent : '' }; g.UI.openMenu('inventory'); const pane = document.querySelector('#pane') || document.body; r.inv = /pale core/i.test(document.body.textContent); r.btn = !!document.querySelector('[data-act="incub"]:not([disabled])'); return r; });
  console.log(JSON.stringify(inc)); ok(inc.mode !== 'hatch' && inc.inside && inc.beam && /INCUBATOR/.test(inc.prompt), 'in the garage: a glowing INCUBATOR with a beam over it, and a prompt to put the core in');
  ok(inc.inv && inc.btn, 'the Inventory tab holds the pale core, with "Put it in the incubator"');
  if (OUT) { await page.evaluate(() => { const g = window.__game; g.UI.closeMenu(); g.Cam.hold = true; g.camera.position.set(g.GAR.ox + 9, g.GAR.y + 3.2, g.GAR.oz - 11); g.camera.lookAt(g.GAR.ox + 15.6, g.GAR.y + 1.2, g.GAR.oz - 4.2); g.camera.updateMatrixWorld(); }); await shot('lab_incubator'); await page.evaluate(() => { const g = window.__game; g.Cam.hold = false; g.UI.openMenu('inventory'); }); }
  const gh = await page.evaluate(() => { const g = window.__game; document.querySelector('[data-act="incub"]').click(); let n = 0, saw = false, mid = null; while (n < 600) { window.__now += 33; g.frame(window.__now); n++; if (g.App.mode === 'hatch') { saw = true; if (g.Hatch.t > 5 && !mid) mid = { ab: g.Hatch.ab.visible, egg: g.Hatch.egg.visible }; } if (saw && g.App.mode === 'play') break; }
    return { saw, inside: g.GAR.inside, mid, owned: !!g.save.owned.anomaly, done: g.save.lab.done, core: g.save.lab.core, card: !!document.getElementById('secretUnlock') }; });
  console.log(JSON.stringify(gh)); ok(gh.saw && gh.mid && gh.mid.ab, 'in the incubator the core swells into an egg and an abomination crawls out');
  ok(gh.owned && gh.done && !gh.core && gh.card, 'it folds itself into the Anomaly: yours again (with the reveal card)');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
