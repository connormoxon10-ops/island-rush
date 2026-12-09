/* Split-screen racing at the circuit.
   - the race office lobby has a Split screen ▸ page: laps, AI rivals, player 2's car, the gamepad seat, and both players' controls
   - starting it puts the two players on the front row (and any rivals behind) and splits the screen: two different pictures, top and bottom
   - the lights hold both cars; after GO, W drives player 1 only and the up arrow player 2 only
   - a gamepad goes to the seat picked in the lobby (two pads: one each), and its trigger drives that player's car
   - Enter puts player 2 back on the track, R player 1
   - laps and places are tracked for both; when both finish the results name the winner and the head-to-head record counts it
   - Rematch starts it again; Quit puts everything back (no bots, the old camera view, no split)
   usage: node tests/split.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => {
    window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ }
    const btn = () => ({ pressed: false, value: 0 }); const mk = (i) => ({ id: 'Test pad ' + i, index: i, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 });
    window.__pads = [mk(0), mk(1)]; window.__npads = 0; navigator.getGamepads = () => [0, 1, 2, 3].map((i) => (i < window.__npads ? window.__pads[i] : null));
    window.__hold = (p, i, on) => { const b = window.__pads[p].buttons[i]; b.pressed = !!on; b.value = on ? 1 : 0; };
  });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.screenshot({ path: path.join(OUT, 'split_' + n + '.jpg'), quality: 85, timeout: 120000 }); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 14;
    /* drive without drawing (the same step the game runs each frame) */
    window.__sim = (n) => { for (let i = 0; i < n; i++) g.stepSim(1 / 30); }; });

  /* the lobby */
  const lob = await page.evaluate(() => { const g = window.__game, S = g.Split; g.App.mode = 'rlobby'; g.UI.setMode('rlobby'); g.Race.paint(); const foot = document.getElementById('rlFoot') || document.querySelector('#rl'), hasBtn = !!document.querySelector('[data-act=split]');
    document.querySelector('[data-act=split]').click(); const body = document.querySelector('#rl').textContent, car0 = S.car2().name;
    document.querySelector('[data-sp="c+"]').click(); const car1 = S.car2().name; document.querySelector('[data-sp="c-"]').click();
    document.querySelector('[data-k=riv] [data-v="2"]').click(); document.querySelector('[data-k=laps] [data-v="1"]').click();
    return { hasBtn, lobby: S.lobby, title: /Split-screen race/.test(body), keys: /W A S D/.test(body) && /Arrow keys/.test(body), car0, car1, back: S.car2().name, riv: S.cfg.riv, laps: S.cfg.laps }; });
  console.log(JSON.stringify(lob));
  ok(lob.hasBtn && lob.lobby && lob.title && lob.keys, 'the race office has a Split screen page with both players\' controls');
  ok(lob.car0 !== lob.car1 && lob.back === lob.car0 && lob.riv === 2 && lob.laps === 1, 'player 2 picks a car (' + lob.car0 + ' → ' + lob.car1 + '), 1 lap, 2 AI rivals');

  /* start */
  /* both cars stock: give player 1 maxed upgrades and a car of their own first, and check none of it comes to the race */
  const fair0 = await page.evaluate(() => { const g = window.__game, S = g.Split; Object.assign(g.save.up, { eng: 5, tire: 5, nit: 4 }); const before = g.save.car; document.querySelector('[data-sp="p+"]').click(); const pick = S.car1();
    return { before, pick: pick.id, pickName: pick.name, lobbyShows: document.querySelector('#rl').textContent.includes('P1 · ' + pick.name), upTmax: g.tune.Tmax }; });
  const st = await page.evaluate(() => { const g = window.__game, S = g.Split; document.querySelector('[data-sp=start]').click(); window.__run(3);
    const [p1, p2] = S.pl; return { on: S.on, mode: g.App.mode, bots: g.Bots.list.length, human: !!S.b2.human, view: g.Cam.view, split: document.body.classList.contains('split'), hud: !document.getElementById('spHud').hidden,
      gap: +Math.hypot(p1.c.x - p2.c.x, p1.c.z - p2.c.z).toFixed(1), pos: [p1.pos, p2.pos], hold: S.hold }; });
  console.log(JSON.stringify(st));
  ok(st.on && st.mode === 'play' && st.bots === 3 && st.human && st.split && st.hud, 'the race starts: player 2\'s car and two rivals on the grid, the split HUD up');
  const fair = await page.evaluate(() => { const g = window.__game, t = g.tune, d = g.CUR; return { cur: d.id, Tmax: t.Tmax, stockT: d.t.Tmax, mu: t.mu, stockMu: d.t.mu, nit: t.nitroMax, car: g.save.car, p2T: g.Split.b2.T.Tmax, p2def: g.Split.b2.def.t.Tmax }; });
  console.log(JSON.stringify({ fair0, fair }));
  ok(fair0.lobbyShows && fair.cur === fair0.pick && fair.Tmax === fair.stockT && fair.mu === fair.stockMu && fair.nit === 100, 'player 1 races the stock ' + fair0.pickName + ' picked in the lobby, with maxed upgrades owned: stock torque, grip and nitro (' + fair.Tmax + ', ' + fair.mu + ', ' + fair.nit + ')');
  ok(fair.p2T === fair.p2def && fair.car === fair0.before, 'player 2 is stock too, and player 1\'s own car stays their car in the save');
  ok(st.gap > 3 && st.gap < 9 && st.view === 2, 'the two players share the front row (' + st.gap + ' m apart), player 1 in the chase view');
  /* the picture: two different halves, with a seam */
  const shot = await page.evaluate(() => { const g = window.__game; window.__run(1); const cv = document.getElementById('gl'), w = 160, h = 90, c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const x = c2.getContext('2d'); x.drawImage(cv, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data; let diff = 0, lumT = 0, lumB = 0; for (let y = 0; y < h / 2; y++) for (let i = 0; i < w; i++) { const a = (y * w + i) * 4, b = ((y + h / 2) * w + i) * 4; diff += Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]); lumT += d[a] + d[a + 1] + d[a + 2]; lumB += d[b] + d[b + 1] + d[b + 2]; }
    const n = w * h / 2; return { diff: +(diff / n / 3).toFixed(1), top: +(lumT / n / 3).toFixed(0), bot: +(lumB / n / 3).toFixed(0), cam2: g.Split.cam2.position.toArray().map((v) => +v.toFixed(1)), cam1: g.camera.position.toArray().map((v) => +v.toFixed(1)) }; });
  console.log(JSON.stringify(shot)); await pic('grid');
  ok(shot.top > 20 && shot.bot > 20 && shot.diff > 6, 'the screen is split: both halves drawn, and they differ (mean difference ' + shot.diff + ')');
  ok(Math.hypot(shot.cam1[0] - shot.cam2[0], shot.cam1[2] - shot.cam2[2]) > 2, 'each half has its own camera behind its own car');

  /* the lights hold both cars, then W drives player 1 only and the up arrow player 2 only */
  const go = await page.evaluate(() => { const g = window.__game, S = g.Split, [p1, p2] = S.pl; g.key('KeyW', true); g.key('ArrowUp', true); window.__sim(60); const held = [Math.abs(p1.c.speed), Math.abs(p2.c.speed)];
    g.key('KeyW', false); g.key('ArrowUp', false); let n = 0; while (S.hold && n++ < 400) window.__sim(1); window.__sim(30);
    const x1 = p1.c.x, z1 = p1.c.z, x2 = p2.c.x, z2 = p2.c.z; g.key('ArrowUp', true); window.__sim(45); const thr = [+p1.c.thr.toFixed(2), +p2.c.thr.toFixed(2)]; g.key('ArrowUp', false); const arrowOnly = [+Math.abs(p1.c.speed).toFixed(1), +Math.abs(p2.c.speed).toFixed(1)], p1moved = +Math.hypot(p1.c.x - x1, p1.c.z - z1).toFixed(1), p2moved = +Math.hypot(p2.c.x - x2, p2.c.z - z2).toFixed(1);
    g.key('KeyW', true); window.__sim(60); g.key('KeyW', false); const wOnly = [+Math.abs(p1.c.speed).toFixed(1), +Math.abs(p2.c.speed).toFixed(1)];
    return { held: held.map((v) => +v.toFixed(2)), phase: S.phase, thr, arrowOnly, p1moved, p2moved, wOnly }; });
  console.log(JSON.stringify(go));
  ok(go.held[0] < 0.5 && go.held[1] < 0.5, 'during the lights neither car moves, gas or not');
  ok(go.phase === 'run' && go.thr[1] > 0.95 && go.thr[0] < 0.05 && go.p2moved > 4 && go.p1moved < 1, 'after GO the up arrow drives player 2 (' + go.p2moved + ' m in 1.5 s) and not player 1 (' + go.p1moved + ' m)');
  ok(go.wOnly[0] > 4, 'W drives player 1 (' + go.wOnly[0] + ' m/s)');

  /* gamepads */
  const pad = await page.evaluate(() => { const g = window.__game, S = g.Split, [p1, p2] = S.pl; window.__npads = 1; S.cfg.pad = 1; const one = [S.pad(0), S.pad(1) && S.pad(1).id]; S.cfg.pad = 0; const one0 = [S.pad(0) && S.pad(0).id, S.pad(1)]; S.cfg.pad = 1;
    window.__npads = 2; const two = [S.pad(0).id, S.pad(1).id];
    S.reset(1); p2.c.vx = p2.c.vz = p2.c.speed = 0; window.__sim(20); const v0 = Math.abs(p2.c.speed), x0 = p2.c.x, z0 = p2.c.z; window.__hold(1, 7, true); window.__sim(45); const thr = p2.c.thr, thr1 = p1.c.thr; window.__hold(1, 7, false); const v1 = Math.abs(p2.c.speed), moved = Math.hypot(p2.c.x - x0, p2.c.z - z0); window.__npads = 0;
    return { one, one0, two, v0: +v0.toFixed(1), v1: +v1.toFixed(1), thr: +thr.toFixed(2), thr1: +thr1.toFixed(2), moved: +moved.toFixed(1) }; });
  console.log(JSON.stringify(pad));
  ok(pad.one[0] === null && pad.one[1] === 'Test pad 0' && pad.one0[0] === 'Test pad 0' && pad.one0[1] === null, 'one gamepad goes to the seat picked in the lobby');
  ok(pad.two[0] === 'Test pad 0' && pad.two[1] === 'Test pad 1' && pad.thr > 0.95 && pad.thr1 < 0.05 && pad.moved > 4, 'two gamepads: one each, and pad 2\'s trigger drives player 2 only (' + pad.moved + ' m)');

  /* back on the track */
  const rs = await page.evaluate(() => { const g = window.__game, S = g.Split, [p1, p2] = S.pl; const T = g.Track; p2.c.x -= T.nx[p2.idx] * 30; p2.c.z -= T.nz[p2.idx] * 30; p2.c.vx = p2.c.vz = 0; window.__sim(1); const off = Math.abs(p2.l);
    g.key('Enter', true); g.key('Enter', false); window.__sim(2); const on = Math.abs(p2.l); p1.c.x += T.nx[p1.idx] * 30; p1.c.z += T.nz[p1.idx] * 30; window.__sim(1); const off1 = Math.abs(p1.l); g.key('KeyR', true); g.key('KeyR', false); window.__sim(2);
    return { off: +off.toFixed(1), on: +on.toFixed(1), off1: +off1.toFixed(1), on1: +Math.abs(p1.l).toFixed(1) }; });
  console.log(JSON.stringify(rs));
  ok(rs.off > 5 && rs.on < 4.5, 'Enter puts player 2 back on the track (' + rs.off + ' → ' + rs.on + ' m off the line)');
  ok(rs.off1 > 5 && rs.on1 < 4.5, 'R puts player 1 back on the track (' + rs.off1 + ' → ' + rs.on1 + ' m)');
  await page.evaluate(() => window.__run(2)); await pic('run');

  /* the finish: player 1 first, player 2 a little later */
  const fin = await page.evaluate(() => { const g = window.__game, S = g.Split, [p1, p2] = S.pl, L = g.Track.L, R0 = Object.assign({}, S.S());
    p1.prog = Math.max(p1.prog, 0); p2.prog = Math.max(p2.prog, 0); window.__sim(2); p1.prog = L + 1; window.__sim(1); const f1 = p1.fin, w1 = document.querySelector('#spHud .sph.a .spm').textContent; window.__sim(45); p2.prog = L + 1; window.__sim(1);
    let n = 0; while (!S.res && n++ < 200) window.__sim(1); const res = document.getElementById('rres'); return { f1, w1, f2: p2.fin, res: !res.hidden, head: (res.querySelector('h2') || {}).textContent, rows: res.querySelectorAll('tbody tr').length, p1w: S.S().p1 - R0.p1, races: S.S().races, t1: +p1.tFin.toFixed(1), t2: +p2.tFin.toFixed(1) }; });
  console.log(JSON.stringify(fin));
  ok(fin.f1 && /WINNER/.test(fin.w1) && fin.f2 && fin.t2 > fin.t1, 'player 1 crosses the line first ("' + fin.w1 + '"), player 2 after');
  ok(fin.res && fin.head === 'PLAYER 1 WINS' && fin.rows === 4 && fin.p1w === 1, 'the results: "' + fin.head + '", all four cars listed, the head-to-head counts it');
  await page.evaluate(() => window.__run(1)); await pic('results');
  /* rematch, then quit */
  const again = await page.evaluate(() => { const g = window.__game, S = g.Split; document.querySelector('#rres [data-sp=again]').click(); window.__run(2); const a = { on: S.on, phase: S.phase, bots: g.Bots.list.length, res: !document.getElementById('rres').hidden, races: S.S().races };
    document.querySelector('#spHud [data-sp=quit]').click(); window.__run(2); return { a, on: S.on, bots: g.Bots.list.length, split: document.body.classList.contains('split'), hud: document.getElementById('spHud').hidden, view: g.Cam.view, botsOn: g.Bots.on }; });
  console.log(JSON.stringify(again));
  ok(again.a.on && again.a.phase === 'grid' && again.a.bots === 3 && !again.a.res, 'Rematch lines everyone up again');
  const back = await page.evaluate(() => { const g = window.__game; return { cur: g.CUR.id, car: g.save.car, Tmax: g.tune.Tmax, stockT: g.CUR.t.Tmax, stock: g.tune.stock }; });
  ok(back.cur === fair0.before && back.car === fair0.before && !back.stock && back.Tmax > back.stockT, 'afterwards player 1 is back in their own car with their upgrades (' + back.cur + ')');
  ok(!again.on && again.bots === 0 && !again.split && again.hud && !again.botsOn, 'Quit puts it all away: no second car, no split, the old camera view (' + again.view + ')');
  /* the record survives a save written before the lobby is opened */
  const keep = await page.evaluate(() => { const g = window.__game; g.writeSave && g.writeSave(); const s = JSON.parse(localStorage.getItem('island-rush-v1')); return s && s.split; });
  ok(keep && keep.p1 >= 1 && keep.races >= 2, 'the head-to-head record is saved (' + JSON.stringify(keep) + ')');

  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
