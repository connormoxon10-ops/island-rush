/* Saves keep what the newer features store: the businesses you own (and their tills), the dive sites' finds, your ghost runs, and the car to
   give back after an emergency shift. A save holding all four is loaded; they are all there, and they survive being written back.
   usage: node tests/savekeep.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('island-rush-v1', JSON.stringify({ money: 5000, owned: { rook: true, amb: true }, car: 'rook', dutyPrev: 'rook',
    set: { quality: 'low', traffic: 'off', peds: 'off' }, biz: { own: { '3:1:2:0:1': { till: 1234, at: 99 } }, earned: 4321 }, dive: { found: { 'w0:chest': true, 'w0:p1': true }, dives: 3, earned: 2600 },
    ghost: { 'drag:rook': { car: 'rook', p: [0, 1, 2, 3, 0.1], t: 12.5 } } })); } } catch (e) { /* ignore */ } });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const load = async () => { await page.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
    return page.evaluate(() => { const s = window.__game.save; return { biz: s.biz, dive: s.dive, ghost: s.ghost, prev: s.dutyPrev }; }); };
  const a = await load(); console.log(JSON.stringify(a));
  ok(a.biz && a.biz.own['3:1:2:0:1'] && a.biz.own['3:1:2:0:1'].till === 1234 && a.biz.earned === 4321, 'the businesses you own load, tills and all');
  ok(a.dive && a.dive.found['w0:chest'] && a.dive.dives === 3, 'what you found diving loads');
  ok(a.ghost && a.ghost['drag:rook'] && a.ghost['drag:rook'].t === 12.5, 'your ghost runs load');
  ok(a.prev === 'rook', 'the car to give back after a shift loads');
  await page.evaluate(() => { window.__game.save.money += 1; localStorage.setItem('island-rush-v1', JSON.stringify(window.__game.save)); });
  const b = await load(); console.log(JSON.stringify({ own: b.biz && Object.keys(b.biz.own), found: b.dive && Object.keys(b.dive.found), ghost: b.ghost && Object.keys(b.ghost) }));
  ok(b.biz && b.biz.own['3:1:2:0:1'] && b.dive && b.dive.found['w0:p1'] && b.ghost && b.ghost['drag:rook'], 'and they are still there after the save is written back and loaded again');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
