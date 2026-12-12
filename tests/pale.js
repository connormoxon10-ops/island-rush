/* The pale thing out in the world (15_secretpale.js): only while driving the Anomaly on the ground. It peeks round a tree (fingers first, then the
   head), snaps away when you come close or look straight at it, peeks once more from the other side upside down; it peeks round building
   corners; it stands half behind a far tree; the rare jump scare (a flash, then nothing). Never in another car or on foot.
   usage: node tests/pale.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, car: 'anomaly', set: { quality: 'low', traffic: 'off', peds: 'off', suits: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game; g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 22; window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; });
  /* find a stretch of road with trees ahead, and force a peek there */
  const site = await page.evaluate(() => { const g = window.__game, P = g.Pale; P.cool = 1e9;
    for (let k = 0; k < 40; k++) { const T = g.towns[k % g.towns.length], a = k * 2.4, r = 250 + (k % 5) * 160, cx = T.x0 + T.N * T.cell / 2, cz = T.z0 + T.N * T.cell / 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; g.loadAround(x, z, 140); g.spawnAt(x, z, a * 1.7); g.car.lights = true; window.__run(20);
      for (let yaw = 0; yaw < 6.28; yaw += 0.5) { g.spawnAt(x, z, yaw); window.__run(4); if (P.force('peek')) return { k, x, z, kind: P.st().kind }; } }
    return null; });
  console.log(JSON.stringify(site)); ok(site, 'driving the Anomaly: it finds cover ahead to peek from');
  if (!site) { console.log(logs.join('\n')); await browser.close(); process.exit(1); }
  const a = await page.evaluate(() => { const g = window.__game, P = g.Pale; g.car.speed = 0; window.__run(Math.round(2.2 / 0.033)); const s1 = P.st(); window.__run(Math.round(4 / 0.033)); const s2 = P.st(); const C = g.camera.position; return { s1, s2, d: s2.head ? Math.hypot(s2.head[0] - C.x, s2.head[2] - C.z) : 0 }; });
  console.log(JSON.stringify(a)); ok(a.s1.on && a.s1.fingers >= 3 && !a.s1.head, 'first the fingers curl round the edge, one at a time');
  ok(a.s2.on && a.s2.head && a.d > 12 && a.d < 55, 'then the head slides out, ahead and off to the side (' + Math.round(a.d) + ' m)');
  await shot('pale_peek');
  if (OUT) { await page.evaluate(() => { const g = window.__game, P = g.Pale, h = P.st().head; g.Cam.hold = true; const C = g.camera.position, dx = h[0] - C.x, dz = h[2] - C.z, d = Math.hypot(dx, dz); g.camera.position.set(h[0] - dx / d * 5, h[1] + 0.3, h[2] - dz / d * 5); g.camera.lookAt(h[0], h[1], h[2]); g.camera.updateMatrixWorld(); window.__fzp = true; }); await shot('pale_peek_close'); await page.evaluate(() => { window.__game.Cam.hold = false; }); }
  /* look straight at it: it snaps away, then peeks once from the other side, low and upside down */
  const lk = await page.evaluate(() => { const g = window.__game, P = g.Pale; g.Cam.hold = true; let n = 0; while (P.st().rt == null && n < 60) { const h = P.st().head; if (h) { g.camera.lookAt(h[0], h[1], h[2]); g.camera.updateMatrixWorld(); } window.__run(1); n++; }
    const rt = P.st().rt; let low = null; for (let i = 0; i < 60; i++) { window.__run(1); const s = P.st(); if (s.head && s.lt - s.rt > 1.4 && s.lt - s.rt < 2.6) { low = s.head; break; } } g.Cam.hold = false; window.__run(60); return { rt, n, low, after: P.st().on }; });
  console.log(JSON.stringify(lk)); ok(lk.rt != null && lk.n < 40, 'look straight at it for a moment and it snaps back out of sight');
  ok(site.kind !== 'tree' || lk.low, 'then peeks once more from the other side, low down'); ok(!lk.after, '...and is gone');
  /* coming close makes it hide too */
  const cl = await page.evaluate(() => { const g = window.__game, P = g.Pale; P.cool = 1e9; let got = null; for (let yaw = 0; yaw < 6.28 && !got; yaw += 0.4) { g.spawnAt(g.car.x, g.car.z, yaw); window.__run(3); if (P.force('peek')) got = true; } if (!got) return null;
    window.__run(120); const s = P.st(); const h = s.head || [g.car.x, 0, g.car.z]; g.car.x = h[0] + 4; g.car.z = h[2] + 4; window.__run(4); return { rt: P.st().rt, on: P.st().on }; });
  console.log(JSON.stringify(cl)); ok(cl && (cl.rt != null || !cl.on), 'drive right up to it and it hides before you get there');
  /* far off across a field, half behind a tree */
  const st = await page.evaluate(() => { const g = window.__game, P = g.Pale; P.stop(); P.cool = 1e9; let got = false; for (let k = 0; k < 40 && !got; k++) { const T = g.towns[k % g.towns.length], a = k * 2.1, r = 300 + (k % 4) * 150; const x = T.x0 + T.N * T.cell / 2 + Math.cos(a) * r, z = T.z0 + T.N * T.cell / 2 + Math.sin(a) * r; g.loadAround(x, z, 160); for (let yaw = 0; yaw < 6.28 && !got; yaw += 0.6) { g.spawnAt(x, z, yaw); window.__run(3); got = P.force('stand'); } }
    if (!got) return null; g.car.speed = 0; window.__run(90); return P.st(); });
  console.log(JSON.stringify(st)); ok(st && st.on && st.body && st.mode === 'stand', 'sometimes it stands half behind a tree far off across a field');
  await shot('pale_stand');
  if (OUT && st) { await page.evaluate(() => { const g = window.__game, P = g.Pale, h = P.st().head; g.Cam.hold = true; const C = g.camera.position, dx = h[0] - C.x, dz = h[2] - C.z, d = Math.hypot(dx, dz); g.camera.position.set(h[0] - dx / d * 9, h[1] - 0.8, h[2] - dz / d * 9); g.camera.lookAt(h[0], h[1] - 1.3, h[2]); g.camera.updateMatrixWorld(); }); await shot('pale_stand_close'); await page.evaluate(() => { window.__game.Cam.hold = false; }); }
  /* the rare jump scare, when you've stopped: a flash, the face right there, then nothing */
  const js = await page.evaluate(() => { const g = window.__game, P = g.Pale; P.stop(); g.car.speed = 0; const okF = P.force('jump'); window.__run(8); const s = P.st(), f = +document.getElementById('paleFlash').style.opacity; return { okF, s, f, hp: g.car.health }; });
  console.log(JSON.stringify(js)); ok(js.okF && js.s.on && js.s.mode === 'jump' && js.s.body, 'the rare jump scare: it is suddenly right in front of you');
  await shot('pale_jump');
  const js2 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__run(30); return { on: P.st().on, hp: g.car.health }; });
  ok(!js2.on && js2.hp === js.hp, '...then it is gone, and nothing is harmed');
  /* never in another car, on foot, or flying */
  const no = await page.evaluate(() => { const g = window.__game, P = g.Pale, r = {}; P.stop(); g.applyCar('rook', true); g.save.car = 'rook'; P.cool = 0; window.__run(30); r.rook = P.st().on || P.force('peek');
    g.applyCar('anomaly', true); g.save.car = 'anomaly'; P.stop(); g.Foot.enter && g.Foot.enter(); r.footOn = g.Foot.on; P.cool = 0; window.__run(30); r.foot = g.Foot.on ? (P.st().on || P.force('peek')) : 'n/a'; return r; });
  console.log(JSON.stringify(no)); ok(!no.rook, 'never while driving any other car'); ok(no.foot === false || no.foot === 'n/a', 'never on foot');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
