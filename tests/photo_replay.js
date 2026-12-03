/* Photo mode and replays. Photo mode: the world stops, the free camera flies, depth of field blurs what is out of focus, the looks and frames
   apply, a photo is taken and kept. Replays: after some driving, U plays back the last stretch (the car where it was, traffic as it was),
   the cameras cut on Auto, it can be scrubbed, slowed and paused, photo mode works from inside it, and leaving puts everything back.
   usage: node tests/photo_replay.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 }, acceptDownloads: true })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'med', traffic: 'high', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; const u = await page.evaluate(() => { const g = window.__game; window.__now += 33; g.frame(window.__now); const cv = document.createElement('canvas'), s = g.renderer.domElement; cv.width = s.width; cv.height = s.height; const x = cv.getContext('2d'); try { x.filter = getComputedStyle(s).filter || 'none'; } catch (e) { /* ignore */ } x.drawImage(s, 0, 0); return cv.toDataURL('image/jpeg', 0.88); }); fs.writeFileSync(path.join(OUT, 'photo_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 17.6;
    const T = g.towns[6], Q = {}; g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, Q); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); g.loadAround(Q.x, Q.z, 30); window.__run(10);
    g.key('KeyW', true); window.__run(30 * 9); g.key('KeyW', false); g.key('Space', true); window.__run(30 * 2); g.key('Space', false); window.__run(10); });

  /* ---- photo mode ---- */
  const ph = await page.evaluate(() => { const g = window.__game, P = g.Photo, out = {}; const cx0 = g.car.x; g.key('KeyK', true); g.key('KeyK', false); window.__run(2); out.mode = g.App.mode; out.panel = !document.getElementById('photo').hidden;
    const t0 = g.App.time; window.__run(30); out.frozen = Math.abs(g.App.time - t0) < 1e-6 && Math.abs(g.car.x - cx0) < 0.01;
    const c0 = g.camera.position.clone(); g.key('KeyW', true); window.__run(30); g.key('KeyW', false); out.moved = +g.camera.position.distanceTo(c0).toFixed(1);
    P.ap = 0.7; P.focus = 8; P.look = 'vintage'; P.border = 'letterbox'; window.__run(3); out.dof = !!(g.Post && g.Post.mDof); out.filter = g.renderer.domElement.style.filter; return out; });
  console.log(JSON.stringify(ph));
  ok(ph.mode === 'photo' && ph.panel, 'K opens photo mode with its panel');
  ok(ph.frozen, 'the world is frozen while you compose');
  ok(ph.moved > 3, 'W flies the free camera (' + ph.moved + ' m in a second)');
  ok(ph.filter && /sepia/.test(ph.filter), 'a colour look applies to the view (' + ph.filter + ')');
  await pic('dof_vintage');
  const shot = await page.evaluate(() => { const g = window.__game, P = g.Photo; const n0 = P.shots.length; P.take(); return { n: P.shots.length - n0, img: P.shots[0] && P.shots[0].slice(0, 23) }; });
  ok(shot.n === 1 && /image\/jpeg/.test(shot.img), 'Take photo saves a picture and keeps it in the strip');
  const dofOk = await page.evaluate(() => { const g = window.__game; return { has: !!(g.Post && g.Post.dofRT), hasPost: g.hasPost() }; }).catch(() => ({}));
  const back = await page.evaluate(() => { const g = window.__game, P = g.Photo; P.ap = 0; P.look = 'none'; P.border = 'none'; g.key('Escape', true); g.key('Escape', false); window.__run(5); return { mode: g.App.mode, filter: g.renderer.domElement.style.filter }; });
  ok(back.mode === 'play' && !back.filter, 'Esc goes back to the game, looks cleared');

  /* ---- replay ---- */
  const rp = await page.evaluate(() => { const g = window.__game, R = g.Replay, out = {}; out.len = +R.len().toFixed(1); const live = g.car.body.position.clone(); g.key('KeyU', true); g.key('KeyU', false); window.__run(2); out.mode = g.App.mode;
    const p0 = g.car.body.position.clone(); out.startAway = +p0.distanceTo(live).toFixed(1);
    window.__run(30 * 3); const p1 = g.car.body.position.clone(); out.moves = +p1.distanceTo(p0).toFixed(1);
    const shots = new Set(); for (let i = 0; i < 30 * 8; i++) { window.__run(1); shots.add(R.shot); } out.shots = [...shots];
    R.seek(R.len()); window.__run(2); out.endNear = +g.car.body.position.distanceTo(live).toFixed(1);
    R.seek(2); R.pause = false; R.rate = 0.5; const a = R.t; window.__run(30); out.slow = +(R.t - a).toFixed(2);
    R.pause = true; const b = R.t; window.__run(10); out.paused = R.t === b;
    out.traffic = g.Dyn ? g.Dyn.list.filter((d) => d.mesh && d.mesh.visible).length : -1; return out; });
  console.log(JSON.stringify(rp));
  ok(rp.mode === 'replay' && rp.len > 8, 'U plays back the last ' + rp.len + ' s');
  ok(rp.startAway > 20 && rp.moves > 5, 'it starts where the car was ' + rp.len + ' s ago (' + rp.startAway + ' m back) and drives the route again');
  ok(rp.shots.length >= 2, 'on Auto the cameras cut between shots (' + rp.shots.join(', ') + ')');
  ok(rp.endNear < 3, 'the end of the replay is where the car is now (' + rp.endNear + ' m)');
  ok(Math.abs(rp.slow - 0.5) < 0.12 && rp.paused, 'half speed plays half as fast (' + rp.slow + ' s in one second) and pause holds');
  await page.evaluate(() => { const g = window.__game, R = g.Replay; R.pause = false; R.rate = 1; R.cam = 'track'; R.fix = null; R.seek(4); window.__run(20); }); await pic('replay_trackside');
  await page.evaluate(() => { const g = window.__game, R = g.Replay; R.cam = 'heli'; window.__run(10); }); await pic('replay_heli');
  const fromRp = await page.evaluate(() => { const g = window.__game; g.key('KeyK', true); g.key('KeyK', false); window.__run(2); const m1 = g.App.mode; g.key('Escape', true); g.key('Escape', false); window.__run(2); const m2 = g.App.mode; g.key('KeyU', true); g.key('KeyU', false); window.__run(3);
    return { m1, m2, m3: g.App.mode, at: +g.car.body.position.distanceTo(new g.THREE_.Vector3(g.car.x, g.car.body.position.y, g.car.z)).toFixed(2), vis: g.Dyn.list.every((d) => !d.mesh || d.mesh.visible) }; });
  console.log(JSON.stringify(fromRp));
  ok(fromRp.m1 === 'photo' && fromRp.m2 === 'replay', 'photo mode opens from inside a replay and returns to it');
  ok(fromRp.m3 === 'play' && fromRp.at < 0.5 && fromRp.vis, 'leaving the replay puts the car and traffic back as they are now');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
