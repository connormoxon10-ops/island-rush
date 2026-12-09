/* What's new. Every time the game is opened a card comes up over the loading screen with the latest update.
   - it is there while the island is still loading, with the update's title and what's in it; older updates folded underneath
   - it stays up over the title screen until you put it away; Enter puts it away (and does not start the game)
   - the ✕, "Let's go", Escape and a click outside the card each put it away
   - it comes up again the next time the game is opened
   - with the password lock, it waits underneath it and is there once you unlock
   usage: node tests/news.js ; env OUT=dir for a picture */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } }); const logs = [];
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { window.__noAdapt = true; window.__newsTest = true; if (sessionStorage.getItem('gateTest')) window.__gateTest = true; try { if (!localStorage.getItem('island-rush-v1')) localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const url = 'file://' + path.resolve(__dirname, '../dist/test.html');
  const open = async (gate) => { const page = await ctx.newPage(); page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600))); if (gate) await page.addInitScript(() => { sessionStorage.setItem('gateTest', '1'); window.__gateTest = true; });
    await page.goto(url); return page; };
  const st = (page) => page.evaluate(() => { const el = document.getElementById('news'), g = window.__game; return { up: !!el && !el.classList.contains('out'), mode: g ? g.App.mode : 'boot', title: el ? el.querySelector('h2').textContent : '', items: el ? el.querySelectorAll('.nCard > .nList li').length : 0, older: el ? el.querySelectorAll('details.nOld').length : 0, olderOpen: el ? !!el.querySelector('details[open]') : false }; });
  /* 1: while loading */
  let page = await open(false);
  await page.waitForSelector('#news', { timeout: 120000 }); const s0 = await st(page); const loading = await page.evaluate(() => !document.getElementById('loading').hidden || !window.__ready);
  console.log(JSON.stringify(s0));
  ok(s0.up && loading, 'the card comes up while the island is still loading');
  ok(/Ravine Update/.test(s0.title) && s0.items >= 3 && s0.older >= 3 && !s0.olderOpen, '"' + s0.title + '": ' + s0.items + ' things new, older updates folded underneath');
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 }); await page.waitForTimeout(400);
  const s1 = await st(page); ok(s1.up && s1.mode === 'title', 'it stays up over the title screen until you put it away');
  if (OUT) await page.screenshot({ path: path.join(OUT, 'news.png') });
  await page.keyboard.press('Enter'); await page.waitForTimeout(500); const s2 = await st(page);
  ok(!s2.up && s2.mode === 'title', 'Enter puts it away (and does not start the game)');
  await page.keyboard.press('Enter'); await page.waitForTimeout(500); const s3 = await st(page); ok(s3.mode === 'play', 'then Enter starts the game as usual');
  await page.close();
  /* 2: again next time, and each way of closing it */
  for (const how of ['x', 'go', 'esc', 'outside']) {
    page = await open(false); await page.waitForSelector('#news', { timeout: 120000 }); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
    const a = await st(page);
    if (how === 'x') await page.click('#news .nX'); else if (how === 'go') await page.click('#news .nGo'); else if (how === 'esc') await page.keyboard.press('Escape'); else await page.mouse.click(10, 300);
    await page.waitForTimeout(500); const b = await st(page);
    ok(a.up && !b.up, 'opened again it comes up again, and ' + { x: 'the ✕', go: '"Let\'s go"', esc: 'Escape', outside: 'a click outside' }[how] + ' puts it away');
    await page.close();
  }
  /* 3: under the password lock */
  page = await open(true); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 }); await page.waitForTimeout(300);
  const g0 = await page.evaluate(() => { const gt = document.getElementById('gate'), n = document.getElementById('news'); return { gate: !!gt && !gt.classList.contains('gone'), news: !!n, zG: gt ? +getComputedStyle(gt).zIndex : 0, zN: n ? +getComputedStyle(n).zIndex : 0 }; });
  ok(g0.gate && g0.news && g0.zG > g0.zN, 'with the password lock up, the card waits underneath it');
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown']) { await page.keyboard.press(k); await page.waitForTimeout(60); } await page.waitForTimeout(1300);
  const g1 = await st(page); ok(g1.up, 'and is there once you unlock');
  await page.close();
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
