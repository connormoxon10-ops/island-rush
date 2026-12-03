/* Pictures of the colosseum through the real renderer and post chain: the outside from the street and from the air, the arena, and fights
   caught mid-move (sword and shield against Ferox, the lion's pounce, Brutus's hammer, a knockout, the crowd on its feet).
   usage: QUALITY=hyper OUT=dir node tests/colo_shots.js ; W, H for size */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || __dirname, QUALITY = process.env.QUALITY || 'high', W = +process.env.W || 1280, H = +process.env.H || 720;
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 800)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript((q) => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ set: { quality: q, traffic: 'low', cycle: 0, hud: true } })); } catch (e) { /* ignore */ } }, QUALITY);
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 170000 });
  const save = (n, u) => { fs.writeFileSync(path.join(OUT, n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); console.log('saved', n); };
  const resize = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => window.dispatchEvent(new Event('resize'))); };
  await page.evaluate(() => { const g = window.__game; window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.Cam.hold = true; window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } };
    document.querySelectorAll('#menu, #title, #ui').forEach((e) => { e.style.display = 'none'; }); });
  /* outside, on the title screen's renderer (the camera is ours) */
  for (const [n, tod, c, l] of [['colo_street', 16.6, [-26, 2.0, -70], [0, 13, 0]], ['colo_air', 10.5, [85, 70, -95], [0, 4, 0]], ['colo_dusk', 19.2, [-6, 2.2, -74], [0, 12, 0]]]) {
    await resize(192, 108);
    await page.evaluate(([tod, c, l]) => { const g = window.__game, T = g.towns[6], C = g.Colo.centre(T), y = T.baseH; g.spawnAt(C[0] + 60, C[1] - 60, 0); g.loadAround(C[0], C[1], 40); g.App.tod = tod; g.App.time = 50;
      window.__place = () => { const cam = g.camera; cam.position.set(C[0] + c[0], y + c[1], C[1] + c[2]); cam.lookAt(C[0] + l[0], y + l[1], C[1] + l[2]); cam.fov = 55; cam.updateProjectionMatrix(); };
      for (let i = 0; i < 14; i++) { window.__place(); window.__now += 1000 / 30; g.App.time = 50; g.frame(window.__now); } if (g.Q().probe) g.Env.probe(); else g.Env.refresh(); }, [tod, c, l]);
    await resize(W, H);
    save(n, await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 2; i++) { window.__place(); window.__now += 1000 / 30; g.frame(window.__now); } return g.renderer.domElement.toDataURL('image/jpeg', 0.92); }));
  }
  if (process.env.ONLY === 'outside') { await browser.close(); process.exit(0); }
  /* inside */
  await resize(192, 108);
  await page.evaluate(() => { const g = window.__game, T = g.towns[6]; g.Cam.hold = false; g.App.start(); g.App.tod = 15.5; window.__run(3); const rec = g.Bld.lots.get(T.id + ':colo'); g.Int.enter(rec); window.__run(10); if (g.Q().probe) g.Env.probe(); });
  await resize(W, H);
  save('arena_gate', await page.evaluate(() => { const g = window.__game; g.Int.yaw = -Math.PI / 2 - 0.25; g.Int.pitch = 0.12; window.__run(3); return g.renderer.domElement.toDataURL('image/jpeg', 0.92); }));
  /* fights: skip the walk-out, put the fighters where we want them, play a move to a chosen moment, and look from a chosen place */
  const fight = async (name, wpn, foe, setup) => {
    await page.evaluate(([wpn, foe]) => { const g = window.__game, C = g.Colo; g.Int.panel(null); C.wpn = wpn; C.pick = foe; C.begin(); C.phase = 'fight'; C.t = 5; C.hype = 0.9; const E = C.E; if (E.ai) E.ai.cd = 99; E.cd = 99; window.__run(2); }, [wpn, foe]);
    const u = await page.evaluate(setup); save(name, u);
  };
  const common = `const g = window.__game, C = g.Colo, P = C.P, E = C.E, run = window.__run; P.x = 1.0; P.z = 0; P.yaw = -Math.PI / 2; E.x = -1.0; E.z = 0; E.yaw = Math.PI / 2; P.vx = P.vz = E.vx = E.vz = 0; if (E.ai) E.ai.cd = 99; E.cd = 99;
    const camAt = (px, py, pz, lx, ly, lz) => { g.Int.busy.cam = (cam) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); cam.fov = 50; cam.updateProjectionMatrix(); }; };
    const to = (F, mv, t) => { g.Cbt.start(F, mv); while (F.mt < t && F.mv) { run(1); F.x = F === P ? 1.0 : -1.0; } };`;
  await fight('fight_ferox', 'sword', 'ferox', new Function(common + `P.x = 1.1; camAt(0.2, 1.5, 3.4, 0, 1.2, 0); run(8); E.block = true; to(P, 'overhead', 0.38); E.ai.blockT = 1; run(1); return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  await fight('fight_ferox_thrust', 'spear', 'ferox', new Function(common + `P.x = 2.2; camAt(-0.6, 1.6, -3.6, 0.4, 1.2, 0); run(8); to(P, 'lunge', 0.47); return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  await fight('fight_lion', 'spear', 'lion', new Function(common + `E.x = -4.5; camAt(0.5, 1.4, 4.2, -1.5, 1.0, 0); run(6); E.cd = 99; C.beastStart(E, 'pounce'); for (let i = 0; i < 16; i++) { run(1); P.x = 1.0; } return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  await fight('fight_brutus', 'axe', 'brutus', new Function(common + `E.x = -1.4; camAt(1.6, 1.3, 3.2, -0.5, 1.4, 0); run(8); to(E, 'slam', 0.36); return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  await fight('fight_bull', 'hammer', 'bull', new Function(common + `E.x = -5; camAt(2.5, 1.0, 4.0, -2, 1.0, 0); run(6); C.beastStart(E, 'charge'); for (let i = 0; i < 12; i++) run(1); P.x = 1.0; P.z = 0; g.Cbt.start(P, 'dodge', [-1, 0]); for (let i = 0; i < 5; i++) run(1); return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  await fight('fight_fists', 'fists', 'livia', new Function(common + `P.x = 0.7; E.x = -0.7; camAt(0.0, 1.55, 2.4, 0, 1.3, 0); run(8); to(P, 'hook', 0.21); return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  await fight('fight_ko', 'sword', 'cassius', new Function(common + `camAt(3.2, 1.8, 3.6, -0.8, 0.6, 0); run(6); E.hp = 1; to(P, 'overhead', 0.5); for (let i = 0; i < 40; i++) run(1); return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  await fight('fight_win', 'shield', 'cassius', new Function(common + `run(4); E.hp = 1; to(P, 'thrust', 0.3); for (let i = 0; i < 70; i++) run(1); g.Int.busy && (g.Int.busy.cam = (cam) => { cam.position.set(P.x + 3.5, 1.6, P.z + 2.8); cam.lookAt(P.x - 1, 2.6, P.z); cam.fov = 60; cam.updateProjectionMatrix(); }); run(2); return g.renderer.domElement.toDataURL('image/jpeg', 0.92);`));
  console.log(logs.length ? logs.slice(0, 10).join('\n') : 'no page errors');
  await browser.close(); process.exit(logs.length ? 1 : 0);
})();
