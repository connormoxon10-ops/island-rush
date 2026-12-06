/* Daily challenges.
   - each date has its three (easy, medium, hard), the same every time for that date, different on other days
   - real play counts: driving on the highway adds distance and top speed; game events (a collectible, a zombie put down) count
   - a challenge done pays and says so; all three done grows the streak and pays the streak bonus
   - the next day: three new ones, the streak carries on if you finish them; miss a day and it starts again
   - the phone's Daily app shows them, their progress and the streak
   usage: node tests/daily.js ; env OUT=dir for a picture */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 520 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.Daily.today = '2026-12-06'; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; window.__run(5); });
  const pick = await page.evaluate(() => { const g = window.__game, D = g.Daily, P = g.DAILY_POOL, S = D.S(); const a = D.pick('2026-12-06'), b = D.pick('2026-12-06'), others = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map((d) => D.pick(d).join());
    return { day: S.day, ids: S.ids, same: a.join() === b.join() && a.join() === S.ids.join(), tiers: S.ids.map((id) => P.find((c) => c.id === id).t), varies: new Set([a.join()].concat(others)).size }; });
  console.log(JSON.stringify(pick));
  ok(pick.day === '2026-12-06' && pick.same && pick.tiers.join() === '0,1,2', 'the day\'s three: ' + pick.ids.join(', ') + ' (easy, medium, hard), the same every time for that date');
  ok(pick.varies >= 4, 'and different on other days (' + pick.varies + ' different sets in 5 days)');
  /* (for the rest, a known three) */
  const drive = await page.evaluate(() => { const g = window.__game, D = g.Daily, S = D.S(); S.ids = ['drive10', 'spd220', 'zom25']; S.prog = [0, 0, 0]; S.done = [false, false, false];
    const r = g.roads.find((q) => !q.bridge && q.isle !== 2 && q.kind === 'hw' && q.len > 1500), q = {}; g.roadPoint(r, r.len * 0.3, q); g.spawnAt(q.x, q.z, Math.atan2(q.tx, q.tz)); g.loadAround(q.x, q.z, 6); window.__run(5);
    g.key('KeyW', true); window.__run(240); g.key('KeyW', false); return { km: +S.prog[0].toFixed(3), top: Math.round(S.prog[1]) }; });
  console.log(JSON.stringify(drive));
  ok(drive.km > 0.1 && drive.top > 60, 'driving counts: ' + drive.km + ' km and a top speed of ' + drive.top + ' km/h so far');
  const ev = await page.evaluate(() => { const g = window.__game, D = g.Daily, S = D.S(); const m0 = g.save.money; for (let i = 0; i < 5; i++) g.Zom.kill({ state: 'chase' }, 0, 0, false); const z = S.prog[2];
    D.ev('driveKm', 20); window.__run(2); const ban = (document.querySelector('#banner') || {}).textContent || ''; return { z, done0: S.done[0], paid: g.save.money - m0, ban }; });
  console.log(JSON.stringify(ev));
  ok(ev.z === 5, 'game events count: 5 zombies put down');
  ok(ev.done0 && ev.paid === 600 && /DAILY CHALLENGE/.test(ev.ban), 'a challenge done pays (+$600) and says so: "' + ev.ban + '"');
  const all = await page.evaluate(() => { const g = window.__game, D = g.Daily, S = D.S(); const m0 = g.save.money; D.ev('topSpeed', 230); D.ev('zombie', 30); window.__run(2); return { all: S.all, streak: S.streak, paid: g.save.money - m0, ban: (document.querySelector('#banner') || {}).textContent || '' }; });
  console.log(JSON.stringify(all));
  ok(all.all && all.streak === 1 && all.paid === 1500 + 4000 + 1000, 'all three done: a 1-day streak and its bonus (+$' + all.paid + ' with the last two)');
  if (OUT) { await page.evaluate(() => { const g = window.__game; g.Phone.toggle(true); g.Phone.go('daily'); }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, 'daily_done.png') }); await page.evaluate(() => window.__game.Phone.toggle(false)); }
  const next = await page.evaluate(() => { const g = window.__game, D = g.Daily, S = D.S(); D.today = '2026-12-07'; D.chkT = 0; window.__run(2); const r1 = { day: S.day, prog: S.prog.join(), streak: S.streak, ids: S.ids.join() };
    const m0 = g.save.money; for (let i = 0; i < 3; i++) D.complete(i); r1.streak2 = S.streak; r1.bonus = g.save.money - m0 - D.defs().reduce((s, c) => s + c.pay, 0);
    D.today = '2026-12-09'; D.chkT = 0; window.__run(2); r1.after = S.streak; return r1; });
  console.log(JSON.stringify(next));
  ok(next.day === '2026-12-07' && next.prog === '0,0,0' && next.streak === 1, 'the next day: three new ones (' + next.ids + '), the streak waiting');
  ok(next.streak2 === 2 && next.bonus === 2000, 'finish them: a 2-day streak, bonus $2,000');
  ok(next.after === 0, 'miss a day and the streak starts again');
  const ph = await page.evaluate(() => { const g = window.__game; g.Phone.toggle(true); g.Phone.go('daily'); const el = document.querySelectorAll('.dly'); const top = document.querySelector('.dly-top'); const r = { rows: el.length, top: top ? top.textContent : '', bars: document.querySelectorAll('.dly-b em').length }; return r; });
  if (OUT) { await page.waitForTimeout(300); await page.screenshot({ path: path.join(OUT, 'daily.png') }); }
  ok(ph.rows === 3 && ph.bars === 3 && /streak/.test(ph.top) && /New ones in/.test(ph.top), 'the phone\'s Daily app: three challenges with progress bars, the streak and the time to the next ones');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
