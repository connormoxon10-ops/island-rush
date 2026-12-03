/* The business empire. Walking into a restaurant: the owner's desk is by the door with the business for sale; buying it; the till filling
   while you play; upgrades raising the takings and the till; emptying the till; a manager banking it; busy nights and repair bills; the phone's
   Business app (what you own, what is for sale nearby, GPS); and the lot surviving a reload.   usage: node tests/business.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }); let page = await ctx.newPage(); const logs = [];
  const hook = (p) => { p.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600))); };
  hook(page); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { window.__noAdapt = true; try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('island-rush-v1', JSON.stringify({ money: 200000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; window.__run(5); });

  const desk = await page.evaluate(() => { const g = window.__game, I = g.Int, Z = g.Biz; g.Bld.prep(); const S = g.Bld.sites.find((s) => s.kind === 'resto' && s.T === g.towns[6]); g.loadAround(S.x, S.z, 6); const rec = g.Bld.lots.get(S.key); if (!rec || !I.enter(rec)) return { none: true }; window.__run(5);
    const a = I.acts.find((q) => /for sale|your business/i.test(typeof q.label === 'function' ? q.label() : q.label)); const lab = a ? a.label() : null; if (a) a.fn(); window.__run(2);
    const pan = document.getElementById('intPan').textContent; window.__key = S.key; return { lab, pan: pan.slice(0, 400), price: Z.price(S) }; });
  console.log(JSON.stringify(desk));
  ok(desk.lab && /for sale/.test(desk.lab) && /Buy it/.test(desk.pan), 'walking into a restaurant: the owner\'s desk by the door, for sale at ' + desk.price);
  const run = await page.evaluate(() => { const g = window.__game, Z = g.Biz, k = window.__key, S = Z.site(k), out = {}; const m0 = g.save.money; Z.buy(k); out.paid = m0 - g.save.money; const o = Z.S().own[k]; out.owned = !!o;
    const realRand = Math.random; Z.evT = 1e9;   /* no surprises while we measure */
    for (let i = 0; i < 60; i++) Z.tick(1); out.till1 = Math.round(o.till); out.rate = Math.round(Z.rate(S, o));
    Z.up(k, 0); out.rate2 = Math.round(Z.rate(S, o)); const cap0 = Math.round(Z.cap(S, o)); Z.up(k, 2); out.capUp = Math.round(Z.cap(S, o)) > cap0;
    for (let i = 0; i < 3600; i++) Z.tick(1); out.capped = Math.abs(o.till - Z.cap(S, o)) < 1;
    const m1 = g.save.money; const n = Z.collect(k); out.took = g.save.money - m1; out.n = n; out.empty = o.till === 0;
    Z.hire(k); const m2 = g.save.money; for (let i = 0; i < 61; i++) Z.tick(1); out.banked = g.save.money - m2; out.expect = Math.floor(Z.rate(S, o) * 0.9);   /* one minute's takings, less the manager's tenth */
    Math.random = () => 0.1; Z.event(); out.boom = o.boom > 0; out.rateBoom = Math.round(Z.rate(S, o)); o.boom = 0;
    Math.random = () => 0.99; const m3 = g.save.money; Z.event(); out.bill = m3 - g.save.money; Math.random = realRand;
    return out; });
  console.log(JSON.stringify(run));
  ok(run.owned && run.paid === desk.price, 'buying it takes ' + run.paid);
  ok(Math.abs(run.till1 - run.rate) <= 2, 'a minute of play fills the till by its rate (' + run.till1 + ' of ' + run.rate + ' a minute)');
  ok(Math.abs(run.rate2 - run.rate * 1.3) <= 2 && run.capUp, 'a refit raises the takings 30% (' + run.rate + ' -> ' + run.rate2 + '), a bigger till holds more');
  ok(run.capped, 'the till stops filling when it is full');
  ok(run.took === run.n && run.took > 0 && run.empty, 'emptying the till pays ' + run.took);
  ok(run.banked > 0 && Math.abs(run.banked - run.expect) <= 3, 'a manager banks the takings each minute, keeping a tenth (' + run.banked + ')');
  ok(run.boom && run.rateBoom >= run.rate2 * 2 - 2, 'a busy night doubles the takings');
  ok(run.bill > 0, 'a burst pipe costs ' + run.bill);
  await page.evaluate(() => { const g = window.__game; g.Int.panel(null); g.Int.leave(true); window.__run(3); });
  const ph = await page.evaluate(() => { const g = window.__game; g.Phone.toggle(true); g.Phone.go('biz'); const t = document.getElementById('phone').textContent; const b = document.querySelector('#phone [data-biz^="gps:"]:not([data-biz$="' + window.__key + '"])'); if (b) b.click(); return { t: t.slice(0, 300), way: g.Waypoint ? g.Waypoint.on : null, open: g.Phone.open }; }).catch((e) => ({ err: String(e) }));
  console.log(JSON.stringify(ph));
  ok(/1 owned/.test(ph.t) && /For sale nearby/i.test(ph.t), 'the phone\'s Business app lists what you own and what is for sale nearby');
  await page.evaluate(() => { const g = window.__game; g.writeSave ? g.writeSave() : 0; window.__run(1); });
  const persisted = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('island-rush-v1')); return !!(s.biz && s.biz.own && s.biz.own[window.__key] && s.biz.own[window.__key].mgr); });
  ok(persisted, 'your businesses are kept in the save');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
