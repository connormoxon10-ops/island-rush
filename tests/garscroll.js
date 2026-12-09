/* The garage keeps your place: picking a paint or buying an upgrade redraws the page without jumping back to the top.
   Opening the page again (or another page) still starts at the top. usage: node tests/garscroll.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 500)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 900000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const r = await page.evaluate(async () => {
    const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; g.key('Escape', true); g.key('Escape', false);
    const tab = document.querySelector('[data-tab=garage]') || [...document.querySelectorAll('button')].find((b) => /^Garage$/.test(b.textContent.trim())); tab.click();
    const p = document.getElementById('pane'), out = { scrolls: p.scrollHeight > p.clientHeight + 50 };
    const sw = p.querySelectorAll('[data-act=paint]'), target = sw[sw.length - 1]; target.scrollIntoView(); const y0 = p.scrollTop; out.y0 = y0;
    target.click(); out.afterPaint = p.scrollTop;
    const buy = p.querySelector('[data-act=buy]'); if (buy) { buy.scrollIntoView(); const y1 = p.scrollTop; buy.click(); out.y1 = y1; out.afterBuy = p.scrollTop; }
    document.querySelector('[data-tab=garage]').click(); out.reopen = p.scrollTop;
    p.scrollTop = 400; g.UI.closeMenu(); g.UI.openMenu('garage'); out.menu = p.scrollTop; return out;
  });
  console.log(JSON.stringify(r));
  ok(r.scrolls && r.y0 > 50 && Math.abs(r.afterPaint - r.y0) < 2, 'picking a paint keeps your place (' + r.y0 + ' → ' + r.afterPaint + ')');
  ok(r.y1 == null || (r.y1 > 0 && Math.abs(r.afterBuy - r.y1) < 2), 'buying an upgrade keeps your place (' + r.y1 + ' → ' + r.afterBuy + ')');
  ok(r.reopen === 0 && r.menu === 0, 'opening the page again, or the menu, starts at the top');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
