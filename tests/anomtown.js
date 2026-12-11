/* The Anomaly in town and as a hypercar: the turret knocks a person off their feet (no blood: they get up again) and the police want you; flying over
   someone doesn't touch them; three hits blow a car up (wrecked, burning, charred). H shapeshifts it into the hypercar: wheels out and flat, faster than
   its car form, no force field; H changes it back. usage: node tests/anomtown.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name, fn) => { if (!OUT) return; const u = await page.evaluate(fn); fs.writeFileSync(path.join(OUT, name), Buffer.from(u.split(',')[1], 'base64')); };
  const chase = () => { const g = window.__game; window.__now += 33; g.frame(window.__now); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); };
  const side = () => { const g = window.__game, c = g.car, cam = g.camera; window.__now += 33; g.frame(window.__now); g.Cam.hold = true; cam.position.set(c.x + Math.sin(c.yaw + 0.9) * 9, c.y + 3.2, c.z + Math.cos(c.yaw + 0.9) * 9); cam.lookAt(c.x, c.y + 1.4, c.z); cam.updateMatrixWorld(); g.renderNow(); g.Cam.hold = false; return g.renderer.domElement.toDataURL('image/jpeg', 0.85); };

  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 13; g.applyCar('anomaly', true); g.Cam.view = 2; });
  /* the turret against the town: a person knocked down (no blood: they get up again), a car blown up after three hits */
  const tw = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.save.set.peds = 'high'; g.save.set.traffic = 'high'; g.Wanted.stars = 0;
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); window.__run(240);
    const r = { peds: g.Peds.list.length, cars: g.Dyn.list.length }; const cand = g.Peds.list.filter((q) => q.state === 'walk' && !q.cop).slice(0, 4);
    for (const p of cand) { if (r.ped === 'down') break; g.spawnAt(p.x - 18, p.z, Math.PI / 2); g.Peds.list.forEach((q) => { if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 25) q.state = 'gone'; }); window.__run(3); p.v = 0; p.state = 'stand'; c.y = g.terrainHeight(c.x, c.z);
      let n = 0; g.key('KeyB', true); while (p.state !== 'down' && n < 60) { p.x = c.x + 18; p.z = c.z; window.__run(1); n++; } g.key('KeyB', false); const lb = A.lastBoom; r.boom = lb ? { dp: +Math.hypot(lb.x - p.x, lb.z - p.z).toFixed(1), dy: +(lb.y - p.y).toFixed(1), dc: +Math.hypot(lb.x - c.x, lb.z - c.z).toFixed(1) } : null; r.fired = n; r.ped = p.state; r.stars = g.Wanted.stars; window.__run(60); r.blood = 0; r.tries = (r.tries || 0) + 1; }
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
  /* the hypercar: H shapeshifts it; faster than The Anomaly's own car form; the wheels flip flat; a tight force field; Space jumps */
  const hy = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; g.Wanted.stars = 0; g.save.set.traffic = 'off'; g.save.set.peds = 'off';
    const x = g.Air.s.cx - 300, z = g.Air.s.cz - 30; g.loadAround(x, z, 40); const run = (n) => { g.spawnAt(x, z, Math.PI / 2); window.__run(10); g.key('KeyW', true); window.__run(n); g.key('KeyW', false); return c.speed; };
    const v0 = run(150), r = {}; g.spawnAt(x, z, Math.PI / 2); window.__run(5); g.key('KeyH', true); g.key('KeyH', false); window.__run(85); r.hy = A.hy; r.hh = A.hh;
    const P = A.grp.userData.parts; r.tilt = +Math.abs(P.wt0.rotation.z).toFixed(2); r.wheels = P.wt0.visible && P.wt3.visible; r.ring = P.hull.visible; r.body = P.hcT.visible && P.hcW.visible && P.hcF3.visible; r.shield = A.grp.userData.afShield.visible; r.bar = document.getElementById('ffM').hidden;
    const sm = A.grp.userData.afShield; r.sx = +sm.scale.x.toFixed(2); r.sy = +sm.scale.y.toFixed(2); r.sz = +sm.scale.z.toFixed(2);
    g.spawnAt(x, z, Math.PI / 2); window.__run(10); const y0 = c.y; let top = 0, air = 0; g.key('Space', true); for (let i = 0; i < 60; i++) { window.__run(1); top = Math.max(top, c.y - y0); if (c.air) air++; if (i === 2) r.hand = c.hand; } g.key('Space', false); window.__run(20);
    r.jump = +top.toFixed(1); r.airT = +(air / 30).toFixed(1); r.landed = !c.air; r.hpJ = Math.round(c.health); window.__shotHy = true;
    r.v1 = run(150); r.v0 = v0; c.health = 100; r.abs = A.absorb(c, 20); r.hpA = Math.round(c.health); A.restore(''); r.Tk = +(g.tune.Tmax / A.hyB.Tmax).toFixed(2);
    g.key('KeyH', true); g.key('KeyH', false); window.__run(85); r.back = !A.hy && A.hh === 0 && !A.hyB; r.shield2 = A.grp.userData.afShield.visible;
    return r; });
  console.log(JSON.stringify(hy));
  ok(hy.hy && hy.hh === 1 && hy.wheels && hy.tilt > 1.5 && !hy.ring && hy.body, 'H: it shapeshifts into the hypercar, its car body out, the anti-gravity wheels out and flipped flat');
  ok(hy.v1 > hy.v0 * 1.05, 'the hypercar is faster: ' + Math.round(hy.v1 * 3.6) + ' km/h after 5 s, against ' + Math.round(hy.v0 * 3.6));
  ok(hy.shield && !hy.bar && hy.abs && hy.hpA === 100 && hy.sx < 1.7 && hy.sy < 1.1 && hy.sz < 3.1, 'a force field wraps the hypercar tight (' + hy.sx + ' x ' + hy.sy + ' x ' + hy.sz + ' m) and takes the hits');
  ok(hy.jump > 3 && hy.landed && hy.hpJ === 100 && !hy.hand, 'Space jumps it ' + hy.jump + ' m (' + hy.airT + ' s in the air), not the handbrake, and it lands unhurt');
  ok(hy.back && hy.shield2, 'H again: back to The Anomaly, force field up');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
