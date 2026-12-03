/* Playing with a gamepad (a fake one: navigator.getGamepads is replaced by a pad the test presses). The title screen, the pause menu
   (open with Start, move with the D-pad, back out with B, and it does not flicker shut), driving (triggers, get out on D-pad up, right-stick
   look that springs back), on foot (Start, the phone on D-pad left, worked with the D-pad and A), and an interior panel driven by the pad.
   usage: node tests/gamepad.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => {
    window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 5000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ }
    const btn = () => ({ pressed: false, value: 0 }); const pad = { id: 'Test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 };
    window.__pad = pad; navigator.getGamepads = () => [pad, null, null, null];
    window.__hold = (i, on) => { pad.buttons[i].pressed = !!on; pad.buttons[i].value = on ? 1 : 0; };
  });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } };
    window.__tap = (i, n) => { window.__hold(i, true); window.__run(2); window.__hold(i, false); window.__run(n || 3); };
    window.__focus = () => { const f = document.querySelector('.padf'); return f ? (f.id || '') + '|' + (f.textContent || '').trim().slice(0, 30) : null; }; });

  /* title: a focused button, A starts */
  const title = await page.evaluate(() => { const g = window.__game; window.__run(3); const f0 = window.__focus(); window.__tap(0, 10); return { f0, mode: g.App.mode }; });
  console.log(JSON.stringify(title));
  ok(title.mode !== 'title', 'title screen: a button is highlighted (' + title.f0 + ') and A presses it (now in ' + title.mode + ')');
  await page.evaluate(() => { const g = window.__game; if (g.App.mode !== 'play') { if (g.App.mode === 'title') g.App.start(); else for (let k = 0; k < 4 && g.App.mode !== 'play'; k++) window.__tap(1, 5); } window.__run(5); });

  /* Start opens the pause menu, it stays open, the D-pad moves the focus, B closes it and it stays closed */
  const pause = await page.evaluate(() => { const g = window.__game, out = {}; window.__run(3); window.__tap(9, 2); out.open = g.App.mode; window.__run(10); out.still = g.App.mode; out.f0 = window.__focus();
    window.__tap(13, 2); out.f1 = window.__focus(); window.__tap(15, 2); out.f2 = window.__focus(); window.__tap(1, 2); out.closed = g.App.mode; window.__run(10); out.stays = g.App.mode; return out; });
  console.log(JSON.stringify(pause));
  ok(pause.open === 'pause' && pause.still === 'pause', 'Start opens the pause menu and it stays open (no flicker)');
  ok(pause.f0 && (pause.f1 !== pause.f0 || pause.f2 !== pause.f0), 'the D-pad moves the highlight between buttons (' + pause.f0 + ' -> ' + pause.f1 + ' -> ' + pause.f2 + ')');
  ok(pause.closed === 'play' && pause.stays === 'play', 'B backs out to the game, which stays running');

  /* driving: RT accelerates, the right stick looks round and springs back, D-pad up gets you out */
  const drive = await page.evaluate(() => { const g = window.__game, P = window.__pad, out = {}; const T = g.towns[6], Q = {}; g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, Q); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); window.__run(5);
    window.__hold(7, true); window.__run(45); out.kmh = Math.round(g.car.kmh); window.__hold(7, false); window.__hold(6, true); window.__run(60); window.__hold(6, false); out.after = Math.round(g.car.kmh);
    P.axes[2] = 1; window.__run(20); out.look = +g.Cam.lookYaw.toFixed(2); P.axes[2] = 0; window.__run(40); out.back = +g.Cam.lookYaw.toFixed(2);
    window.__tap(12, 8); out.foot = g.Foot.on; return out; });
  console.log(JSON.stringify(drive));
  ok(drive.kmh > 20 && drive.after < drive.kmh, 'RT drives (' + drive.kmh + ' km/h), LT brakes (' + drive.after + ')');
  ok(Math.abs(drive.look) > 1 && Math.abs(drive.back) < Math.abs(drive.look) * 0.3, 'the right stick looks round from the car (' + drive.look + ' rad) and springs back when let go (' + drive.back + ')');
  ok(drive.foot, 'D-pad up gets out of the car');

  /* on foot: the phone on D-pad left, worked by the pad, closed with B */
  const phone = await page.evaluate(() => { const g = window.__game, out = {}; window.__run(5); window.__tap(14, 4); const ph = document.getElementById('phone'); out.open = ph && !ph.hidden; out.menu = g.Pad && g.Pad.menu; out.f0 = window.__focus();
    window.__tap(13, 2); out.f1 = window.__focus(); out.foot = g.Foot.on; window.__tap(1, 4); out.closed = ph && ph.hidden; return out; });
  console.log(JSON.stringify(phone));
  ok(phone.open && phone.f0, 'D-pad left opens the phone with a button highlighted (' + phone.f0 + ')');
  ok(phone.foot, 'moving round the phone with the D-pad does not get you into the car');
  ok(phone.closed, 'B puts the phone away');

  /* an interior panel: the pad picks the second button */
  const pan = await page.evaluate(() => { const g = window.__game, I = g.Int, out = {}; const S = g.Bld.sites.find((s) => s.kind === 'resto' && s.T === g.towns[6]) || g.Bld.sites[0]; g.loadAround(S.x, S.z, 6); const rec = g.Bld.lots.get(S.key); if (!rec || !I.enter(rec)) return { none: true }; window.__run(10);
    window.__picked = -1; I.panel({ title: 'Pad test', body: '<p>Pick one</p>', btns: [['First', () => { window.__picked = 0; }, true], ['Second', () => { window.__picked = 1; }]] }); window.__run(3); out.f0 = window.__focus();
    window.__tap(15, 2); out.f1 = window.__focus(); window.__tap(0, 3); out.picked = window.__picked; out.mode = g.App.mode; I.panel(null); I.leave(true); window.__run(3); return out; });
  console.log(JSON.stringify(pan));
  ok(!pan.none && pan.picked === 1, 'an interior panel: the highlight starts on ' + pan.f0 + ', D-pad right moves to ' + pan.f1 + ', A picks it');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
