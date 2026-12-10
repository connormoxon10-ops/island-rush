/* The Anomaly's jet mode, force field and nose turret: no wheels; X takes off (wings out, it rises), W thrust, A/D turn, Space climbs, Z dives, X sets down on land;
   the turret follows the aim and fires bolts with B; crashes crack the shield (not the car), enough of them shatter it into shards, it rebuilds after 30 s;
   gunfire is taken by the shield too; flown into the ground, the shield takes it; once shattered the car takes more; the FF bar sits above the health bar.
   The turret knocks a person down (no blood) and blows a car up after three hits; flying over someone doesn't hit them.
   H shapeshifts it into the hypercar: wheels out and flat, faster, no force field; H changes it back.
   usage: node tests/anomfly.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name, fn) => { if (!OUT) return; const u = await page.evaluate(fn); fs.writeFileSync(path.join(OUT, name), Buffer.from(u.split(',')[1], 'base64')); };
  const chase = () => { const g = window.__game; window.__now += 33; g.frame(window.__now); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); };
  const side = () => { const g = window.__game, c = g.car, cam = g.camera; window.__now += 33; g.frame(window.__now); g.Cam.hold = true; cam.position.set(c.x + Math.sin(c.yaw + 0.9) * 9, c.y + 3.2, c.z + Math.cos(c.yaw + 0.9) * 9); cam.lookAt(c.x, c.y + 1.4, c.z); cam.updateMatrixWorld(); g.renderNow(); g.Cam.hold = false; return g.renderer.domElement.toDataURL('image/jpeg', 0.85); };

  const a = await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 13;
    g.applyCar('anomaly', true); const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.loadAround(x, z, 40); g.spawnAt(x, z, Math.PI / 2); g.Cam.view = 2; window.__run(20);
    let wheels = 0; for (const k in g.Wheels.sets) wheels += g.Wheels.sets[k].n; const sh = g.car.body ? null : null; void sh;
    const P = g.AF.grp && g.AF.grp.userData.parts; return { cur: g.CUR.id, wheels, nw: !!g.CAR_BY_ID.anomaly.body.noWheels, parts: P ? ['tur', 'gun', 'wL', 'wR'].every((n) => P[n]) : false, shield: !!(g.AF.grp && g.AF.grp.userData.afShield), hud: (() => { const f = document.getElementById('ffM'), h = document.getElementById('hpM'); return !!f && !f.hidden && f.nextElementSibling === h; })() }; });
  console.log(JSON.stringify(a));
  ok(a.cur === 'anomaly' && a.nw && a.wheels === 0, 'The Anomaly has no wheels at all (0 drawn)');
  ok(a.parts, 'it has a nose turret and folding wings');
  ok(a.shield && a.hud, 'it wears a force field, with its bar just above the health bar');
  await shot('anom_car.jpg', side);

  const f = await page.evaluate(() => { const g = window.__game, c = g.car, gh0 = g.terrainHeight(c.x, c.z); g.key('KeyX', true); g.key('KeyX', false); window.__run(45);
    const r = { mode: g.AF.mode, k: +g.AF.k.toFixed(2), up: +(c.y - gh0).toFixed(1) }; g.key('KeyW', true); window.__run(150); r.spd = Math.round(g.AF.spd * 3.6); r.alt1 = +(c.y - Math.max(g.terrainHeight(c.x, c.z), 0)).toFixed(1);
    const y0 = c.yaw; g.key('KeyA', true); window.__run(45); g.key('KeyA', false); r.turn = Math.round((c.yaw - y0) * 57.3); r.bank = +g.AF.bank.toFixed(2); window.__run(20);
    const h0 = c.y; g.key('Space', true); window.__run(60); g.key('Space', false); r.climb = +(c.y - h0).toFixed(1); window.__run(30); const h1 = c.y; g.key('KeyZ', true); window.__run(30); g.key('KeyZ', false); r.dive = +(h1 - c.y).toFixed(1); window.__run(20);
    return r; });
  console.log(JSON.stringify(f));
  ok(f.mode === 'fly' && f.k === 1 && f.up > 4, 'X: the wings slide out and it lifts off (' + f.up + ' m up)');
  ok(f.spd > 380, 'W: thrust to ' + f.spd + ' km/h');
  ok(f.turn > 40 && f.bank > 0.3, 'A: banks (' + f.bank + ') and turns ' + f.turn + '°');
  ok(f.climb > 20 && f.dive > 15, 'Space climbs ' + f.climb + ' m, Z dives ' + f.dive + ' m');
  await shot('anom_jet_chase.jpg', chase);
  await shot('anom_jet_side.jpg', side);

  const t = await page.evaluate(() => { const g = window.__game, A = g.AF; g.Cam.lookYaw = 0.9; g.Cam.dragging = true; window.__run(20); const tY = +A.tY.toFixed(2); g.Cam.dragging = false; g.Cam.lookYaw = 0; window.__run(20);
    g.key('KeyB', true); window.__run(1); const n1 = A.bolts.length; window.__run(8); const n2 = A.bolts.length; g.key('KeyB', false); window.__run(70); return { tY, back: +A.tY.toFixed(2), n1, n2, after: A.bolts.length }; });
  console.log(JSON.stringify(t));
  ok(Math.abs(t.tY - 0.9) < 0.1 && Math.abs(t.back) < 0.1, 'the turret turns to where you aim (' + t.tY + ' rad) and back');
  ok(t.n1 >= 1 && t.n2 > t.n1 && t.after === 0, 'B fires bolts while held (' + t.n2 + ' in flight), and they burst or fade');

  /* flown into the ground: the shield takes it, the car doesn't */
  const gnd = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; c.health = 100; g.key('KeyW', true); g.key('KeyZ', true); let n = 0; while (n < 400 && A.sh >= 100) { window.__run(1); n++; } g.key('KeyZ', false); g.key('KeyW', false); window.__run(5);
    return { sh: Math.round(A.sh), hp: Math.round(c.health), fly: A.fly, n }; });
  console.log(JSON.stringify(gnd));
  ok(gnd.sh < 100 && gnd.hp === 100 && gnd.fly, 'dived into the ground: the force field takes it (' + gnd.sh + '%), the car is untouched, still flying');

  const l = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.key('KeyS', true); window.__run(90); g.key('KeyS', false); g.key('KeyX', true); g.key('KeyX', false); const m = A.mode; let n = 0; while (A.fly && n < 600) { window.__run(1); n++; } window.__run(40);
    return { m, mode: A.mode, air: c.air, k: +A.k.toFixed(2), s: +(n / 30).toFixed(1), gap: +(c.y - g.terrainHeight(c.x, c.z)).toFixed(2) }; });
  console.log(JSON.stringify(l));
  ok(l.m === 'down' && l.mode === 'car' && !l.air && l.k === 0 && Math.abs(l.gap) < 0.6, 'X sets it down (' + l.s + ' s) and it folds back into a car');

  const s = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.AF.restore(''); window.__run(5); c.health = 100; const sh0 = A.sh;
    c.cx = c.x + Math.sin(c.yaw) * 3; c.cz = c.z + Math.cos(c.yaw) * 3; const took = A.absorb(c, 22); window.__run(3);
    const px = A.cv.getContext('2d').getImageData(0, 0, A.cv.width, A.cv.height).data; let lit = 0; for (let i = 0; i < px.length; i += 16) if (px[i] > 100) lit++;
    const r = { took, d1: Math.round(sh0 - A.sh), hp: Math.round(c.health), lit, col: A.mat.uniforms.uCol.value.toArray().map((v) => +v.toFixed(2)) };
    c.health -= 10; window.__run(2); r.gun = Math.round(c.health); r.d2 = Math.round(sh0 - A.sh); return r; });
  console.log(JSON.stringify(s));
  ok(s.took && s.d1 > 20 && s.hp === 100 && s.lit > 200, 'a crash cracks the force field where it hit (-' + s.d1 + '%), the car takes nothing');
  ok(s.gun === 100 && s.d2 > s.d1, 'gunfire is taken by the force field too');
  await shot('anom_cracked.jpg', side);
  const sh = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; let hits = 0; while (A.shOn && hits < 20) { c.cx = c.x + (Math.random() - 0.5) * 4; c.cz = c.z + (Math.random() - 0.5) * 6; A.absorb(c, 18); hits++; window.__run(4); }
    const r = { hits, on: A.shOn, shards: A.shards.reduce((n, q) => n + q.list.length, 0), vis: A.grp.userData.afShield.visible }; window.__run(8); r.taken = A.absorb(c, 20); c.health = 100; window.__run(2); c.health -= 10; window.__run(2); r.hp = +c.health.toFixed(1); r.bar = document.getElementById('ffM').classList.contains('down'); return r; });
  console.log(JSON.stringify(sh));
  ok(!sh.on && sh.shards > 50 && !sh.vis, 'enough hits and it shatters into ' + sh.shards + ' shards (' + sh.hits + ' more hits)');
  ok(!sh.taken && sh.hp === 84 && sh.bar, 'with it down the car takes the hits, and more of them (a 10-point hit took ' + (100 - sh.hp) + '); the bar shows it down');
  await shot('anom_shatter.jpg', side);
  const rg = await page.evaluate(() => { const g = window.__game, A = g.AF; g.car.health = 100; window.__run(960); return { on: A.shOn, sh: A.sh, vis: A.grp.userData.afShield.visible }; });
  ok(rg.on && rg.sh === 100 && rg.vis, 'it rebuilds itself after 30 s');

  /* the turret against the town: a person knocked down (no blood: they get up again), a car blown up after three hits */
  const tw = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.save.set.peds = 'high'; g.save.set.traffic = 'high'; g.Wanted.stars = 0;
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); window.__run(240);
    const p = g.Peds.list.find((q) => q.state === 'walk' && !q.cop); const r = { peds: g.Peds.list.length, cars: g.Dyn.list.length };
    if (p) { g.spawnAt(p.x - 18, p.z, Math.PI / 2); g.Peds.list.forEach((q) => { if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 25) q.state = 'gone'; }); window.__run(3); p.v = 0; p.state = 'stand'; c.y = g.terrainHeight(c.x, c.z);
      let n = 0; g.key('KeyB', true); while (p.state !== 'down' && n < 60) { p.x = c.x + 18; p.z = c.z; window.__run(1); n++; } g.key('KeyB', false); r.ped = p.state; r.stars = g.Wanted.stars; window.__run(60); r.blood = 0; }
    /* flown low over someone: their hitbox is only as tall as a person, so nothing happens */
    const q = g.Peds.list.find((o) => o.state === 'walk' && !o.cop); if (q) { g.key('KeyX', true); g.key('KeyX', false); window.__run(50); let hit = false; for (let i = 0; i < 40; i++) { q.x = c.x; q.z = c.z; q.state = q.state === 'down' ? 'down' : 'stand'; window.__run(1); if (q.state === 'down') hit = true; } r.over = !hit; r.overH = +(c.y - q.y).toFixed(1); g.AF.land(); g.spawnAt(c.x, c.z, 0); window.__run(5); }
    const d = g.Dyn.list.find((q) => !q.free); if (d) { let hits = 0; for (let i = 0; i < 3; i++) { g.AF.boom(d.x, d.y + 0.8, d.z, false, { vx: 1, vz: 0 }); hits++; window.__run(2); }
      r.dead = !!d.afDead; r.free = !!d.free; window.__run(40); r.burn = g.AF.burning.length; let dark = 0, tot = 0; d.mesh.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { tot++; if (o.material === g.AF.CHAR) dark++; } }); r.char = tot ? +(dark / tot).toFixed(2) : 0; }
    return r; });
  console.log(JSON.stringify(tw));
  ok(tw.ped === 'down' && tw.stars > 0, 'a bolt knocks a person off their feet (they go down, no blood) and the police want you');
  ok(tw.over, 'flying over someone (' + tw.overH + ' m above them) doesn\'t hit them');
  ok(tw.dead && tw.free && tw.burn > 0 && tw.char > 0.8, 'three hits blow a car up: it\'s wrecked, burning and charred');
  await shot('anom_town.jpg', side);
  /* the hypercar: H shapeshifts it; faster than The Anomaly's own car form; the wheels flip flat; no force field */
  const hy = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.Wanted.stars = 0; g.save.set.traffic = 'off'; g.save.set.peds = 'off';
    const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.loadAround(x, z, 40); const run = (n) => { g.spawnAt(x, z, Math.PI / 2); window.__run(10); g.key('KeyW', true); window.__run(n); g.key('KeyW', false); return c.speed; };
    const v0 = run(150), r = {}; g.spawnAt(x, z, Math.PI / 2); window.__run(5); g.key('KeyH', true); g.key('KeyH', false); window.__run(50); r.hy = A.hy; r.hh = A.hh;
    const P = A.grp.userData.parts; r.tilt = +Math.abs(P.wt0.rotation.z).toFixed(2); r.wheels = P.wt0.visible && P.wt3.visible; r.ring = P.ring.visible; r.shield = A.grp.userData.afShield.visible; r.bar = document.getElementById('ffM').hidden;
    r.v1 = run(150); r.v0 = v0; c.health = 100; r.abs = A.absorb(c, 20); r.Tk = +(g.tune.Tmax / A.hyB.Tmax).toFixed(2);
    g.key('KeyH', true); g.key('KeyH', false); window.__run(50); r.back = !A.hy && A.hh === 0 && !A.hyB; r.shield2 = A.grp.userData.afShield.visible;
    return r; });
  console.log(JSON.stringify(hy));
  ok(hy.hy && hy.hh === 1 && hy.wheels && hy.tilt > 1.5 && !hy.ring, 'H: it shapeshifts into the hypercar, its hover wheels out and flipped flat');
  ok(hy.v1 > hy.v0 * 1.05, 'the hypercar is faster: ' + Math.round(hy.v1 * 3.6) + ' km/h after 5 s, against ' + Math.round(hy.v0 * 3.6));
  ok(!hy.shield && hy.bar && !hy.abs, 'no force field in hypercar form (crashes reach the car)');
  ok(hy.back && hy.shield2, 'H again: back to The Anomaly, force field up');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
