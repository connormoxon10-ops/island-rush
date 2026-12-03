/* The pause menu's tabs. From the map, clicking each other tab really shows that tab's page. A save with a stolen car whose record went
   missing still draws the garage. And if a page ever fails to draw, it says so instead of leaving the previous page (the map) up.
   usage: node tests/menutabs.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 5000, set: { quality: 'low', traffic: 'off', peds: 'off' } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); for (let i = 0; i < 5; i++) g.frame(performance.now()); });
  const click = async (tab) => { const r = await page.evaluate((t) => { const b = document.querySelector('[data-tab="' + t + '"]'); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, tab); await page.mouse.click(r[0], r[1]); await page.waitForTimeout(300);
    return page.evaluate(() => ({ tab: window.__game.App.tab, map: !!document.getElementById('fmap'), txt: document.querySelector('#menu').textContent.replace(/\s+/g, ' ') })); };
  const tabs = await page.evaluate(() => { window.__game.UI.openMenu('map'); return [...document.querySelectorAll('[data-tab]')].map((b) => b.dataset.tab); });
  const all = [...new Set(tabs)].filter((t) => t !== 'map'); const bad = [];
  for (const t of all) { await page.evaluate(() => window.__game.UI.tabTo('map')); const r = await click(t); if (r.tab !== t || r.map) bad.push(t); }
  ok(all.length >= 6 && !bad.length, 'from the map, every tab opens its own page (' + all.join(', ') + ')' + (bad.length ? ' · stuck: ' + bad.join(', ') : ''));
  /* a stolen car kept, then its record lost */
  const lost = await page.evaluate(() => { const g = window.__game, s = g.save; const id = 'j77'; s.stolen[id] = { vi: 0, c: 0, v: 900, tok: 2, cls: 0 }; s.owned[id] = true; try { g.Jack.reg(id, s.stolen[id]); } catch (e) { return { regErr: String(e) }; } delete s.stolen[id]; g.UI.tabTo('map'); return { reg: !!g.CAR_BY_ID[id] }; });
  const lg = await click('garage'); console.log(JSON.stringify(lost));
  ok(lg.tab === 'garage' && !lg.map && /Cars/.test(lg.txt) && !/could not be drawn/.test(lg.txt), 'a stolen car whose record went missing no longer stops the garage drawing');
  /* any page that throws says so */
  const err = await page.evaluate(() => { const g = window.__game, w = g.Jack.worth; g.Jack.worth = () => { throw new Error('test fault'); }; g.UI.tabTo('map'); return true; });
  const eg = await click('garage'); await page.evaluate(() => { /* put it back */ });
  ok(eg.tab === 'garage' && !eg.map && /could not be drawn/.test(eg.txt) && /test fault/.test(eg.txt), 'a page that fails to draw says so, and why, instead of leaving the map up');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
