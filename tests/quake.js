/* Earthquakes. When one is due it starts on its own: a rumble, then the ground heaves (the camera shakes, a parked car is thrown about),
   walls crack, and buildings round you come down one after another, the bigger the quake the more; nobody is sued; a banner says what it did;
   the city's crews rebuild them. With earthquakes turned off in Settings, none comes when one is due.
   usage: node tests/quake.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 50000, set: { quality: 'med', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (n, fn) => { if (!OUT) return; const u = await page.evaluate((src) => { const g = window.__game; window.__now += 33; g.frame(window.__now); const v = (0, eval)(src)(g); g.camera.position.set(v[0], v[1], v[2]); g.camera.lookAt(v[3], v[4], v[5]); g.camera.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }, fn); fs.writeFileSync(path.join(OUT, 'quake_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 15;
    window.__toasts = []; const t0 = g.UI.toast; g.UI.toast = (m, k) => { window.__toasts.push(m); return t0.call(g.UI, m, k); };
    const T = g.towns.find((t) => /city/i.test(t.name)) || g.towns[0], Q = {}; window.__T = T; g.findNearestRoadPoint(T.cx + T.cell * 0.5, T.cz + T.cell * 0.5, Q); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); g.loadAround(Q.x, Q.z, 30); window.__run(20); });

  /* turned off: when one is due, nothing */
  const off = await page.evaluate(() => { const g = window.__game, S = g.Ruin.S(); g.save.set.quake = false; S.qnext = S.clock; window.__run(60); const st = g.Quake.st; g.save.set.quake = true; return { st, next: S.qnext > S.clock }; });
  ok(off.st === 'off' && off.next, 'with earthquakes off in Settings, none comes when one is due');

  /* due: it starts on its own */
  const q = await page.evaluate(() => { const g = window.__game, S = g.Ruin.S(), c = g.car; S.qnext = S.clock; window.__run(3); const out = { st: g.Quake.st };
    g.Quake.st = 'off'; g.Quake.start(6.9); const n0 = Object.keys(S.lots).length, m0 = g.BDmg.marks.length; let shake = 0, moved = 0, n = 0; const x0 = c.x, z0 = c.z; window.__shake = 0;
    while (g.Quake.st !== 'off' && n++ < 30 * 40) { window.__run(1); shake = Math.max(shake, g.Cam.shake); moved = Math.max(moved, Math.hypot(c.x - x0, c.z - z0)); if (n === 30 * 6) window.__mid = true; }
    window.__run(120); const L = Object.keys(S.lots).map((k) => S.lots[k]);
    return Object.assign(out, { secs: Math.round(n / 30), shake: +shake.toFixed(2), moved: +moved.toFixed(2), down: L.length - n0, by: [...new Set(L.map((e) => e.by + ':' + e.st))], cracks: g.BDmg.marks.length - m0, toast: window.__toasts.find((t) => /earthquake/i.test(t) && /Magnitude/.test(t)) || null, banner: window.__toasts.some((t) => /EARTHQUAKE/.test(t)), mode: g.App.mode }); });
  console.log(JSON.stringify(q));
  ok(q.st === 'fore' && q.banner, 'when one is due it starts on its own, with a warning');
  ok(q.shake > 1.5 && q.moved > 0.4, 'the ground heaves: the camera shakes (' + q.shake + ') and the car is thrown about (' + q.moved + ' m)');
  ok(q.down >= 5, 'buildings round you come down (' + q.down + ' at magnitude 6.9)');
  ok(q.cracks >= 2, 'walls crack (' + q.cracks + ')');
  ok(q.by.length === 1 && q.by[0] === 'quake:city' && q.mode === 'play', 'nobody is sued: the city rebuilds them (' + q.by.join(',') + ')');
  ok(!!q.toast, 'and a banner says what it did ("' + q.toast + '")');
  await shot('after', '(g) => { const S = g.Ruin.S(), E = S.lots[Object.keys(S.lots)[0]], y = g.terrainHeight(E.x, E.z); return [E.x + 35, y + 30, E.z - 45, E.x, y + 2, E.z]; }');
  const fix = await page.evaluate(() => { const g = window.__game, S = g.Ruin.S(); for (const k in S.lots) S.lots[k].fixAt = S.clock; window.__run(30 * 9); return Object.keys(S.lots).length; });
  ok(fix === 0, 'a few minutes on, city crews have rebuilt them all');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
