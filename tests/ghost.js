/* Ghost cars, on the drag strip (the straightest test): a first run is saved as the ghost; the next run has a see-through car beside you
   driving the saved run, with a readout of the gap (ahead when you launch quicker); a faster run becomes the new ghost, a slower one does not;
   the ghost is in the save; the setting turns it off.   usage: node tests/ghost.js ; env OUT=dir for a picture */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ set: { quality: 'low', traffic: 'off', peds: 'off' } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(async () => {
    const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }; navigator.getGamepads = () => [pad];
    g.App.mode = 'rlobby'; g.Drag.tier = 0; await g.Drag.start();
    /* one run with the throttle going down `delay` s after green; the ghost is ticked as the frame loop would */
    window.__drag = (delay, probe) => { const D = g.Drag, G = g.Ghost, car = g.car, dt = 1 / 60; let n = 0, mid = null;
      while (D.phase !== 'done' && n < 60 * 60) { const go = D.phase === 'run' && D.clock >= D.tGreen + delay; const al = Math.atan2((g.DG.X0 - g.DG.LANE) - car.x, 25) - car.yaw;
        pad.axes[0] = -Math.max(-1, Math.min(1, al * 4)); pad.buttons[7].value = go && D.me.tFin < 0 ? 1 : 0; pad.buttons[6].value = D.me.tFin >= 0 ? 0.8 : 0;
        g.stepSim(dt); G.tick(dt); n++;
        if (probe && !mid && D.me.tBeam >= 0 && car.z - g.DG.Z0 > 150) mid = { vis: !!(G.mesh && G.mesh.visible), dz: G.mesh ? +(G.mesh.position.z - car.z).toFixed(1) : null, dx: G.mesh ? +(G.mesh.position.x - car.x).toFixed(1) : null, gap: +G.gap.toFixed(2), hud: G.el ? G.el.textContent : '' }; }
      G.tick(dt); const B = g.save.ghost && g.save.ghost['drag:' + g.save.car]; return { et: +(D.me.tFin - D.tGreen).toFixed(3), best: B ? B.t : null, pts: B ? B.p.length / 5 : 0, mid }; };
  });
  const r1 = await page.evaluate(() => window.__drag(0.8));
  console.log(JSON.stringify(r1));
  ok(r1.best && Math.abs(r1.best - r1.et) < 0.02 && r1.pts > 20, 'a first run is kept as the ghost (' + r1.best + ' s, ' + r1.pts + ' points)');
  const r2 = await page.evaluate(() => { const g = window.__game; g.Drag.again(); return window.__drag(0.05, true); });
  console.log(JSON.stringify(r2));
  ok(r2.mid && r2.mid.vis, 'the next run has the ghost car on the strip');
  ok(r2.mid && r2.mid.gap < -0.3 && r2.mid.dz < 0, 'launching sooner you are ahead of it (' + (r2.mid && r2.mid.gap) + ' s, the ghost ' + (r2.mid && -r2.mid.dz) + ' m behind) and the readout says so ("' + (r2.mid && r2.mid.hud) + '")');
  ok(r2.best === r2.et && r2.et < r1.et, 'the faster run becomes the ghost (' + r1.et + ' -> ' + r2.et + ')');
  const r3 = await page.evaluate(() => { const g = window.__game; g.Drag.again(); return window.__drag(1.2, true); });
  console.log(JSON.stringify(r3));
  ok(r3.mid && r3.mid.gap > 0.5, 'on a slow run you are behind it (+' + (r3.mid && r3.mid.gap) + ' s)');
  ok(r3.best === r2.et, 'a slower run does not replace the ghost');
  if (OUT) { const u = await page.evaluate(() => { const g = window.__game, D = g.Drag, G = g.Ghost; D.again(); const pad = navigator.getGamepads()[0]; let n = 0; while (D.phase !== 'run' || D.clock < D.tGreen + 1.4) { pad.buttons[7].value = D.phase === 'run' && D.clock >= D.tGreen + 0.6 ? 1 : 0; g.stepSim(1 / 60); G.tick(1 / 60); if (++n > 3000) break; }
    const c = g.car, cam = g.camera; window.__now = (window.__now || performance.now()) + 33; g.frame(window.__now); cam.position.set(c.x - 7, c.y + 3, c.z + 14); cam.lookAt(c.x - 2, c.y + 0.8, c.z + 4); cam.updateMatrixWorld(); g.renderer.render(g.scene, cam); return g.renderer.domElement.toDataURL('image/jpeg', 0.9); });
    fs.writeFileSync(path.join(OUT, 'ghost_drag.jpg'), Buffer.from(u.split(',')[1], 'base64')); }
  const off = await page.evaluate(() => { const g = window.__game; g.save.set.ghost = false; g.Drag.again(); const r = window.__drag(0.3, true); g.save.set.ghost = true; return r; });
  ok(off.mid && !off.mid.vis, 'with the ghost turned off in Settings there is none');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
