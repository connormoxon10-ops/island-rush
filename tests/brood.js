/* The Brood: unlocked by clearing the derelict station; a living body drawn over the Anomaly's skeleton that physically reshapes into each form
   (2 eel, 3 plane, 4 boat, 5 anglerfish, 6 jellyfish, 7 crab, 8 squid, 9 octopus, 0 pufferfish), 3 s a change, cracking sounds, goo spit.
   usage: node tests/brood.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, orbit: { bio: true, liv: 'bio', sta: { won: true, cp: 0 } }, set: { quality: 'low', traffic: 'low', peds: 'low', suits: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const run = (n) => page.evaluate((n) => { const g = window.__game; for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }, n);
  const shot = async (name, far) => { if (!OUT) return; const img = await page.evaluate((far) => { const g = window.__game, c = g.car, cam = g.camera; g.Cam.hold = true; const wp = new THREE.Vector3(); c.body.getWorldPosition(wp); const d = far || 9, a = c.yaw + 0.75;
      cam.position.set(wp.x + Math.sin(a) * d, wp.y + 3.2 + d * 0.15, wp.z + Math.cos(a) * d); cam.lookAt(wp.x, wp.y + 1.4, wp.z); cam.updateMatrixWorld(); g.renderNow(); g.Cam.hold = false; return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }, far);
    fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  const own = await page.evaluate(() => !!window.__game.save.owned.brood);
  ok(own, 'clearing the station (a won save) puts the Brood in your garage');
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 13; g.applyCar('brood', true);
    const x = g.GAR.ox || 0, z = g.GAR.oz || 0; g.loadAround(x, z, 60); g.spawnAt(x, z, 0); g.Cam.view = 2; for (let i = 0; i < 90; i++) { window.__now += 33; g.frame(window.__now); } g.Wanted.stars = 0; });
  const a = await page.evaluate(() => { const g = window.__game, U = g.car.ext.userData, K = U.br; let shown = 0; for (const o of g.car.ext.children) if (o.visible && o !== (K && K.root) && o.name !== 'afShield') shown++;
    const d = g.CARS.find((q) => q.id === 'brood'), an = g.CARS.find((q) => q.id === 'anomaly'); return { body: !!K, shown, mine: g.AF.mine(), brood: g.AF.brood(), faster: d.t.Tmax > an.t.Tmax && d.t.cd < an.t.cd, name: d.name, paintBio: !!U.bio }; });
  console.log(JSON.stringify(a)); ok(a.body && a.shown === 0 && a.mine && a.brood && !a.paintBio, 'The Brood drives with its living body; the Anomaly\'s model is hidden (and the Bio-shell paint isn\'t applied to it)');
  ok(a.faster, 'a bit faster than the Anomaly');
  await shot('brood_car');
  const tk = await page.evaluate(() => { const g = window.__game, c = g.car, A = g.AF; c.health = 100; for (let i = 0; i < 3; i++) { window.__now += 33; g.frame(window.__now); } c.health -= 30; for (let i = 0; i < 2; i++) { window.__now += 33; g.frame(window.__now); } const sh = c.ext.userData.afShield; return { hp: +c.health.toFixed(1), field: A.shOn, shield: !!(sh && sh.visible), bar: !!(document.getElementById('afBar') && !document.getElementById('afBar').hidden) }; });
  console.log(JSON.stringify(tk)); ok(!tk.field && !tk.shield && tk.hp > 85 && tk.hp < 95, 'no force field: it just shrugs off most of a hit (30 damage → ' + (100 - tk.hp).toFixed(1) + ')');
  /* each land/air form: 3 s to change, the shape numbers land where they should */
  const forms = [['Digit2', 'eel', 'hh'], ['Digit6', 'jelly', 'ss'], ['Digit7', 'crab', 'mkh'], ['Digit8', 'squid', 'hbh'], ['Digit9', 'octo', 'sph'], ['Digit0', 'puffer', 'blh']];
  for (const [key, form, bl] of forms) {
    const r = await page.evaluate(([key, form, bl]) => { const g = window.__game, A = g.AF, K = g.car.ext.userData.br; g.key('Digit1', true); g.key('Digit1', false); let n = 0; while ((A.hh + A.ss + A.mkh + A.hbh + A.sph + A.blh) > 0.001 && n < 200) { window.__now += 33; g.frame(window.__now); n++; }
      const c0 = g.BR.cracks || 0; g.key(key, true); g.key(key, false); let half = -1, midSee = 0; n = 0; while (A[bl] < 0.999 && n < 220) { window.__now += 33; g.frame(window.__now); n++; if (half < 0 && A[bl] >= 0.5) { half = n; midSee = K.skin.opacity; } }
      for (let i = 0; i < 20; i++) { window.__now += 33; g.frame(window.__now); }
      let stung = null; if (form === 'jelly') { const q = g.Peds.list.find((p2) => p2.state === 'walk' && !p2.cop); if (q) { const s0 = A.stings || 0; for (let i = 0; i < 20; i++) { q.x = g.car.x + 0.8; q.z = g.car.z; window.__now += 33; g.frame(window.__now); if (q.state === 'down') break; } stung = q.state === 'down' && (A.stings || 0) > s0; } }
      const st = A.brSt || {}, l = K.limbs, vis = (i) => l[i].root.visible; return { t: +(n / 30).toFixed(1), form: st.form, k: st.k, midSee: +midSee.toFixed(2), crack: (g.BR.cracks || 0) > c0, tail: +(l[0].segs.filter((s) => s.m.visible).length), legs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(vis).length, spikes: K.spikes.filter((q) => q.m.visible).length, bell: K.skin.opacity < 0.7, stung }; }, [key, form, bl]);
    console.log(form, JSON.stringify(r)); await shot('brood_' + form, form === 'eel' ? 12 : 10);
    const shape = form === 'eel' ? r.tail >= 15 : form === 'jelly' ? r.legs === 12 && r.bell : form === 'crab' ? r.legs === 12 : form === 'squid' ? r.legs === 10 : form === 'octo' ? r.legs === 8 : r.spikes > 60;
    if (form === 'jelly') ok(r.stung, '6: the jellyfish stings a person under it (knocked down)');
    ok(r.form === form && r.k >= 0.999 && r.t >= 2.6 && r.t <= 3.4 && r.midSee < 0.6 && r.crack && shape, key.slice(5) + ': it reshapes into the ' + form + ' in ' + r.t + ' s (skin see-through midway, cracking sounds)');
  }
  /* a frame mid-change, for the record */
  await page.evaluate(() => { const g = window.__game, A = g.AF; g.key('Digit1', true); g.key('Digit1', false); let n = 0; while (A.blh > 0.001 && n < 200) { window.__now += 33; g.frame(window.__now); n++; } g.key('Digit7', true); g.key('Digit7', false); for (let i = 0; i < 45; i++) { window.__now += 33; g.frame(window.__now); } }); await shot('brood_mid_crab');
  /* the plane (manta wings) */
  const pl = await page.evaluate(() => { const g = window.__game, A = g.AF; g.key('Digit1', true); g.key('Digit1', false); let n = 0; while (A.mkh > 0.001 && n < 200) { window.__now += 33; g.frame(window.__now); n++; } g.key('Digit3', true); g.key('Digit3', false); for (let i = 0; i < 130; i++) { window.__now += 33; g.frame(window.__now); } const st = A.brSt || {}, K = g.car.ext.userData.br; return { form: st.form, k: +(st.k || 0).toFixed(2), wing: +K.fins[0].scale.x.toFixed(2), fly: A.fly }; });
  console.log(JSON.stringify(pl)); ok(pl.form === 'plane' && pl.k > 0.95 && pl.wing > 1.8 && pl.fly, '3: its side fins spread into manta wings and it flies'); await shot('brood_plane', 12);
  /* goo spit */
  const sp = await page.evaluate(() => { const g = window.__game, A = g.AF; const n0 = A.bolts.length; A.rel = 0; A.shoot(new THREE.Vector3(g.car.x, g.car.y + 1, g.car.z), new THREE.Vector3(0, 0, 1)); const B = A.bolts[A.bolts.length - 1]; return { more: A.bolts.length > n0, goo: B && B.mesh.geometry.type === 'SphereGeometry' }; });
  ok(sp.more && sp.goo, 'it spits goo instead of bolts');
  /* the sea: the boat, then the anglerfish */
  const sea = await page.evaluate(() => { const g = window.__game, A = g.AF, c = g.car; A.land(); for (let i = 0; i < 10; i++) { window.__now += 33; g.frame(window.__now); } let x = c.x, z = c.z; for (let i = 0; i < 400 && g.terrainHeight(x, z) > -6; i++) x += 12; if (g.terrainHeight(x, z) > -6) return null; g.loadAround(x, z, 30); c.x = x; c.z = z; c.y = 0.3; c.vx = c.vz = 0;
    g.key('Digit4', true); g.key('Digit4', false); let n = 0; while (A.bh < 0.999 && n < 200) { window.__now += 33; g.frame(window.__now); n++; } const b = (A.brSt || {}).form; g.key('Digit5', true); g.key('Digit5', false); n = 0; while (A.sbh < 0.999 && n < 260) { window.__now += 33; g.frame(window.__now); n++; } for (let i = 0; i < 20; i++) { window.__now += 33; g.frame(window.__now); }
    const K = g.car.ext.userData.br; return { boat: b, form: (A.brSt || {}).form, jaw: K.jaw.visible, lure: K.limbs[13].root.visible, bulb: K.limbs[13].bulb.visible }; });
  console.log(JSON.stringify(sea)); ok(sea && sea.boat === 'boat', '4 at sea: the boat, fins dipped as paddles'); ok(sea && sea.form === 'angler' && sea.jaw && sea.lure && sea.bulb, '5: it becomes the anglerfish, jaw, teeth and glowing lure'); await shot('brood_angler');
  /* back on land: in every form, too much damage makes it come apart and reform, and a hard hit splatters it */
  await page.evaluate(() => { const g = window.__game, c = g.car, A = g.AF; A.land(); A.bt = false; A.sb = false; c.x = g.GAR.ox || 0; c.z = g.GAR.oz || 0; g.loadAround(c.x, c.z, 40); g.spawnAt(c.x, c.z, 0); for (let i = 0; i < 30; i++) { window.__now += 33; g.frame(window.__now); } });
  for (const [key, bl, form] of [['Digit1', null, 'car'], ['Digit2', 'hh', 'eel'], ['Digit3', 'k', 'plane'], ['Digit6', 'ss', 'jelly'], ['Digit7', 'mkh', 'crab'], ['Digit8', 'hbh', 'squid'], ['Digit9', 'sph', 'octo'], ['Digit0', 'blh', 'puffer']]) {
    const r = await page.evaluate(([key, bl, form]) => { const g = window.__game, c = g.car, A = g.AF, B = g.BR, step = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } };
      const form1 = () => { g.key(key, true); g.key(key, false); let n = 0; while (bl && A[bl] < 0.999 && n < 200) { step(1); n++; } step(5); };
      form1(); const f0 = (A.brSt || {}).form; c.health = 0; A.hp0 = 0; step(2); const K = B.K(), dying = !!K.die, wreck = c.wrecked; let n = 0, amal = 0, puddle = 1; while (K.die && n < 400) { step(1); n++; if (K.die && K.die.t > 2.8 && K.die.t < 3.4) amal = K.limbs.filter((L) => L.root.visible).length; if (K.die && K.die.t > 6 && K.die.t < 6.2) puddle = K.core.geometry.boundingSphere ? 0 : 0; }
      const back = { t: +(n / 30).toFixed(1), hp: c.health, form: (A.brSt || {}).form, wreck: c.wrecked };
      form1(); const s0 = B.splats || 0, x0 = c.x; B.startSplat(c, 15); const sp = !!K.spl, hid = !K.root.visible; n = 0; while (K.spl && n < 200) { step(1); n++; } return { f0, dying, wreck, amal, back, splat: (B.splats || 0) > s0 && sp && hid, st: +(n / 30).toFixed(1), shown: K.root.visible, moved: +Math.abs(c.x - x0).toFixed(2) }; }, [key, bl, form]);
    console.log(form, JSON.stringify(r)); ok(r.f0 === form && r.dying && r.wreck <= 0 && r.amal >= 12 && r.back.t > 9.5 && r.back.t < 11 && r.back.hp === 100 && r.back.form === 'car' && r.back.wreck <= 0, form + ': too much damage: it comes apart (a mass of ' + r.amal + ' limbs), melts, and reforms in ' + r.back.t + ' s, never wrecked');
    ok(r.splat && r.st > 3 && r.st < 3.8 && r.shown, form + ': a hard hit splatters it into liquid, and it pulls itself back together in ' + r.st + ' s'); }
  /* a real crash: into a building at speed */
  const rc = await page.evaluate(() => { const g = window.__game, c = g.car, A = g.AF, B = g.BR; g.key('Digit1', true); g.key('Digit1', false); for (let i = 0; i < 100; i++) { window.__now += 33; g.frame(window.__now); } let best = null;
    for (const ch of g.Chunks.map.values()) if (ch.cols) for (const b of ch.cols.b) { const x = b[0] - 30, z = (b[1] + b[3]) / 2, gh = g.terrainHeight(x, z); if (b[3] - b[1] < 8 || b[4] - gh < 4 || Math.abs(gh - g.terrainHeight(b[0] - 1, z)) > 0.5) continue; const d = Math.hypot(x - c.x, z - c.z); if (!best || d < best.d) best = { x, z, d, b }; }
    if (!best) return null; g.spawnAt(best.x, best.z, Math.PI / 2); for (let i = 0; i < 5; i++) { window.__now += 33; g.frame(window.__now); } const s0 = B.splats || 0; c.speed = 30; c.vx = 30; c.vz = 0; g.key('KeyW', true); let n = 0; while ((B.splats || 0) === s0 && n < 90) { window.__now += 33; g.frame(window.__now); n++; } g.key('KeyW', false);
    const K = B.K(); return { splat: (B.splats || 0) > s0, n, drops: !!(B.drops && B.drops.visible), hidden: !K.root.visible, wrecked: c.wrecked }; });
  console.log(JSON.stringify(rc)); await shot('brood_splat', 8); ok(rc && rc.splat && rc.drops && rc.hidden && rc.wrecked <= 0, 'ramming a building at speed: it splatters across the wall and the road');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
