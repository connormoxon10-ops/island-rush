/* Gorge Trail: the long dirt track through Isla Solana's ravines. Checks the course (a long loop on Isla Solana, a road to its start, three
   gorges with rock walls, five ravines, no wall on the trail), that a ravine can be jumped at speed and swallows you if you are slow, then a
   race against five rivals (E at the orange beam; the player on an autopilot through the gamepad; the rivals must jump the ravines on their
   own) and a time trial (blue beam), finishing both for a place, a prize and a medal, and your own car back afterwards.
   usage: node tests/gorge.js ; env OUT=dir for pictures, SECS=n race seconds to watch (default 100) */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '', SECS = +(process.env.SECS || 100);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name) => { if (!OUT) return; await page.evaluate(() => { const g = window.__game; window.__now += 33; g.frame(window.__now); }); await page.screenshot({ path: path.join(OUT, name), quality: 85 }); };
  const info = await page.evaluate(() => {
    const g = window.__game, Gq = g.Gorge, S = Gq.s; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.Cam.view = 2; g.App.tod = 13;
    window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } };
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })) }; navigator.getGamepads = () => [pad]; window.__pad = pad;
    /* the autopilot: follow the course, flat out on the ravine run-ups */
    window.__drive = (idx) => { const c = g.car, i = (idx + Math.round(Math.max(6, Math.abs(c.speed) * 0.35))) % S.n, dx = S.px[i] - c.x, dz = S.pz[i] - c.z, err = Math.atan2(Math.sin(Math.atan2(dx, dz) - c.yaw), Math.cos(Math.atan2(dx, dz) - c.yaw));
      const k = Math.abs(S.k[(idx + 10) % S.n]), rav = S.ravs.some((R) => { const d = (R.i - idx + S.n) % S.n; return d < 70; }), vt = rav ? 32 : k > 0.004 ? Math.min(36, Math.sqrt(0.6 * 9.81 / k)) : 36;
      pad.axes[0] = Math.max(-1, Math.min(1, -err * 2.2)); pad.buttons[7].value = Math.abs(c.speed) < vt ? 1 : 0.2; pad.buttons[6].value = Math.abs(c.speed) > vt + 5 ? 0.6 : 0; };
    if (!S) return { none: true };
    const o = {}; let maxStep = 0; for (let i = 0; i < S.n; i++) { if (S.ravs.some((R) => Math.abs(((i - R.i + S.n + S.n / 2) % S.n) - S.n / 2) < 14)) continue; const a = g.terrainHeight(S.px[i], S.pz[i]), b = g.terrainHeight(S.px[(i + 1) % S.n], S.pz[(i + 1) % S.n]); maxStep = Math.max(maxStep, Math.abs(b - a) / S.ds); }
    let onIsle = 0; for (let i = 0; i < S.n; i += 50) if (((S.px[i] - g.ISLE2.X) ** 2 + (S.pz[i] - g.ISLE2.Z) ** 2) < (S.px[i] ** 2 + S.pz[i] ** 2)) onIsle++;
    const walls = S.gorges.map((q) => { const i = q.i, h = g.terrainHeight(S.px[i], S.pz[i]); let lo = 1e9; for (const sd of [-1, 1]) { const x = S.px[i] + S.tz[i] * sd * 18, z = S.pz[i] - S.tx[i] * sd * 18; lo = Math.min(lo, g.terrainHeight(x, z) - h); } return +lo.toFixed(1); });
    const ravs = S.ravs.map((R) => +(R.base - g.terrainHeight(R.x, R.z)).toFixed(1)), spans = S.ravs.map((R) => +R.span.toFixed(1));
    g.groundAt(S.px[100], S.pz[100], o);
    let mapOk = true; try { Gq.drawFull(document.createElement('canvas').getContext('2d'), 1); } catch (e) { mapOk = String(e); }
    const road = Gq.road && Gq.road.pts[0], rd = road ? Math.hypot(road.x - S.ox, road.z - S.oz) : 1e9;
    return { L: Math.round(S.L), onIsle: onIsle / Math.ceil(S.n / 50), maxStep: +maxStep.toFixed(2), walls, ravs, spans, mu: +o.mu.toFixed(2), mapOk, rd: Math.round(rd), car: g.save.car };
  });
  console.log(JSON.stringify(info));
  ok(!info.none && info.L > 9000, 'a long loop: ' + info.L + ' m');
  ok(info.onIsle === 1, 'all of it on Isla Solana');
  ok(info.rd < 40, 'a road leads to the start (' + info.rd + ' m from the beams)');
  ok(info.walls.length === 3 && info.walls.every((w) => w > 9), 'three gorges with rock walls ' + info.walls.join(', ') + ' m high');
  ok(info.ravs.length === 5 && info.ravs.every((d) => d > 10), 'five ravines across the trail, ' + info.ravs.join(', ') + ' m deep, ' + info.spans.join(', ') + ' m wide');
  ok(info.maxStep < 0.2, 'no wall on the trail itself (steepest ' + Math.round(info.maxStep * 100) + ' %)');
  ok(info.mu > 0.6 && info.mu < 0.85, 'hard dirt (grip ' + info.mu + ')');
  ok(info.mapOk === true, 'it draws on the map');
  /* jump a ravine; then try it slow */
  const jump = await page.evaluate(() => { const g = window.__game, S = g.Gorge.s, c = g.car, R = S.ravs[0], res = {};
    for (const v of [30, 9]) { const i = (R.i - (v < 20 ? 22 : 60) + S.n) % S.n; g.spawnAt(S.px[i], S.pz[i], Math.atan2(S.tx[i], S.tz[i])); c.vx = S.tx[i] * v; c.vz = S.tz[i] * v; c.speed = v; let idx = i, lo = 1e9;
      for (let f = 0; f < 260; f++) { window.__drive(idx); if (v < 20) { window.__pad.buttons[7].value = Math.abs(c.speed) < 9 ? 0.7 : 0; window.__pad.buttons[6].value = 0; } window.__run(1); idx = g.Gorge.locate(c.x, c.z, idx); lo = Math.min(lo, c.y - R.base); }
      res[v] = { past: ((idx - R.i + S.n) % S.n) < S.n / 2 && ((idx - R.i + S.n) % S.n) > 15, lo: +lo.toFixed(1) }; }
    window.__pad.buttons[7].value = 0; window.__pad.axes[0] = 0; return res; });
  console.log(JSON.stringify(jump));
  ok(jump[30].past && jump[30].lo > -2, 'at 108 km/h you jump ' + 'the first ravine');
  ok(!jump[9].past && jump[9].lo < -5, 'at 32 km/h you drop into it (' + jump[9].lo + ' m)');
  /* the race */
  const st = await page.evaluate(() => { const g = window.__game, Gq = g.Gorge, S = Gq.s, c = g.car; g.spawnAt(S.ox, S.oz, 0); for (let i = 0; i < 10; i++) { c.vx = c.vz = 0; window.__run(1); }
    const near = Gq.near; Gq.key('KeyE'); return { near, on: Gq.on, car: g.save.car, bots: Gq.bots.length }; });
  console.log(JSON.stringify(st));
  ok(st.near === 'race' && st.on && st.car === 'ridge' && st.bots === 5, 'E at the orange beam: a lent Ridgeback RS on the grid with ' + st.bots + ' rivals');
  await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 130 && g.Gorge.phase === 'grid'; i++) window.__run(1); });
  await shot('gorge_start.jpg');
  const race = await page.evaluate((secs) => { const g = window.__game, Gq = g.Gorge, S = Gq.s, R0 = g.renderer.render; g.renderer.render = function () {};
    let f = 0; for (; f < secs * 30 && Gq.on; f++) { window.__drive(Gq.me.idx); window.__run(1); }
    g.renderer.render = R0; return { secs: f / 30, me: Math.round(Gq.me.prog * S.ds), meResets: Gq.me.resets, bots: Gq.bots.map((b) => ({ n: b.name, m: Math.round(b.prog * S.ds), r: b.resets })), ravsBy: S.ravs.map((R) => (R.i - S.start + S.n) % S.n * S.ds | 0) }; }, SECS);
  console.log(JSON.stringify(race));
  const passed = (m) => race.ravsBy.filter((r) => r < m).length, botR = race.bots.reduce((s, b) => s + b.r, 0), botJ = race.bots.reduce((s, b) => s + passed(b.m), 0);
  ok(race.bots.every((b) => b.m > 1500), 'the rivals race on: ' + race.bots.map((b) => b.m).join(', ') + ' m in ' + race.secs + ' s');
  ok(botJ >= 5 && botR <= botJ, 'and jump the ravines themselves (' + botJ + ' ravines passed, ' + botR + ' falls)');
  ok(passed(race.me) >= 1 && race.meResets <= 1, 'the player gets over ' + passed(race.me) + ' ravine(s) (' + race.meResets + ' falls)');
  await shot('gorge_race.jpg');
  /* to the line: put everyone near the end and drive over it */
  const fin = await page.evaluate(() => { const g = window.__game, Gq = g.Gorge, S = Gq.s, c = g.car, i = (S.start - 30 + S.n) % S.n; g.spawnAt(S.px[i], S.pz[i], Math.atan2(S.tx[i], S.tz[i])); c.vx = S.tx[i] * 20; c.vz = S.tz[i] * 20; c.speed = 20; Gq.me.idx = i; Gq.me.prog = S.n - 30;
    let f = 0; for (; f < 300 && !Gq.res; f++) { window.__drive(Gq.me.idx); window.__run(1); } const res = Gq.res; for (let k = 0; k < 200 && Gq.on; k++) window.__run(1);
    window.__pad.buttons[7].value = 0; window.__pad.axes[0] = 0; return { res, on: Gq.on, car: g.save.car, money: g.getMoney() }; });
  console.log(JSON.stringify(fin));
  ok(fin.res && fin.res.pos >= 1 && fin.res.prize > 0, 'over the line: P' + (fin.res && fin.res.pos) + ', ' + (fin.res && fin.res.prize));
  ok(!fin.on && fin.car !== 'ridge', 'and your own car back afterwards (' + fin.car + ')');
  /* the time trial */
  const tt = await page.evaluate(() => { const g = window.__game, Gq = g.Gorge, S = Gq.s, c = g.car; g.spawnAt(S.bx, S.bz, 0); for (let i = 0; i < 10; i++) { c.vx = c.vz = 0; window.__run(1); }
    const near = Gq.near; Gq.key('KeyE'); const bots = Gq.bots.length; for (let i = 0; i < 130 && Gq.phase === 'grid'; i++) window.__run(1);
    const md = Gq.medals(), i = (S.start - 30 + S.n) % S.n; g.spawnAt(S.px[i], S.pz[i], Math.atan2(S.tx[i], S.tz[i])); c.vx = S.tx[i] * 20; c.vz = S.tz[i] * 20; c.speed = 20; Gq.me.idx = i; Gq.me.prog = S.n - 30; Gq.t = md[1] - 5;   /* (as if a silver run) */
    const m0 = g.getMoney(); for (let f = 0; f < 300 && !Gq.res; f++) { window.__drive(Gq.me.idx); window.__run(1); } const res = Gq.res; for (let k = 0; k < 200 && Gq.on; k++) window.__run(1);
    return { near, bots, res, paid: g.getMoney() - m0, on: Gq.on, md: md.map((x) => Math.round(x)) }; });
  console.log(JSON.stringify(tt));
  ok(tt.near === 'trial' && tt.bots === 0, 'E at the blue beam: a solo time trial');
  ok(tt.res && tt.res.medal === 2 && tt.paid === 4500 && !tt.on, 'a silver time pays bronze + silver (' + tt.paid + '); medals at ' + tt.md.join(' / ') + ' s');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
