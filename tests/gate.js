/* The password gate. When the page opens a lock screen is up, and the game can't be started past it (Enter, the title's start). Wrong
   passwords are refused: other arrows, the right arrows in the wrong order, any other key; each one says "Wrong password" and clears.
   Up, up, down, down on the arrow keys opens it, and then the game starts as normal. The lock's on-screen arrow buttons work the same, and
   it asks again when the page is opened again.
   usage: node tests/gate.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }); const logs = [];
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { window.__noAdapt = true; window.__gateTest = true; try { if (!localStorage.getItem('island-rush-v1')) localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const open = async () => { const page = await ctx.newPage(); page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
    await page.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 }); return page; };
  const st = (page) => page.evaluate(() => { const g = window.__game, el = document.getElementById('gate'); return { lock: g.Gate.lock, shown: !!el && !el.classList.contains('gone'), mode: g.App.mode, msg: el ? el.querySelector('.gMsg').textContent : '', slots: el ? [...el.querySelectorAll('.gSlots span')].map((s) => s.textContent).join('') : '' }; });
  const keys = async (page, ks) => { for (const k of ks) { await page.keyboard.press(k); await page.waitForTimeout(60); } await page.waitForTimeout(300); };
  let page = await open();
  const s0 = await st(page); console.log(JSON.stringify(s0));
  ok(s0.lock && s0.shown && s0.mode === 'title', 'when the page opens, the lock screen is up over the title');
  if (OUT) await page.screenshot({ path: path.join(OUT, 'gate_locked.png') });
  await keys(page, ['Enter', 'Space']); await page.evaluate(() => window.__game.App.start()); const s1 = await st(page);
  ok(s1.lock && s1.mode === 'title', 'Enter, Space and the title\'s start do not get past it');
  const tries = [['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp'], ['ArrowUp', 'ArrowDown', 'ArrowUp', 'ArrowDown'], ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'], ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowUp'], ['KeyW', 'KeyW', 'KeyS', 'KeyS']];
  for (const t of tries) { await keys(page, t); const s = await st(page); ok(s.lock && s.mode === 'title' && s.msg === 'Wrong password' && s.slots === '', 'wrong password refused: ' + t.join(' ')); }
  await keys(page, ['ArrowUp', 'ArrowUp']); const half = await st(page);
  ok(half.slots === '↑↑' && half.lock, 'each arrow lights a slot (' + half.slots + ')');
  if (OUT) await page.screenshot({ path: path.join(OUT, 'gate_half.png') });
  await keys(page, ['ArrowDown', 'ArrowDown']); await page.waitForTimeout(1200); const s2 = await st(page); console.log(JSON.stringify(s2));
  ok(!s2.lock && !s2.shown && s2.mode === 'title', 'up, up, down, down opens it, and the title is there');
  await page.keyboard.press('Enter'); await page.waitForTimeout(400); const s3 = await st(page);
  ok(s3.mode === 'play', 'and then the game starts as normal');
  await page.close();
  /* again, with the lock's own buttons, after a wrong try */
  page = await open(); const s4 = await st(page); ok(s4.lock && s4.shown, 'opening the page again: locked again');
  const tap = async (k) => { await page.click('#gate [data-k=' + k + ']'); await page.waitForTimeout(60); };
  for (const k of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown']) await tap(k); await page.waitForTimeout(300); const s5 = await st(page);
  ok(s5.lock && s5.msg === 'Wrong password', 'the on-screen arrows refuse a wrong password too');
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown']) await tap(k); await page.waitForTimeout(1200); const s6 = await st(page);
  ok(!s6.lock && !s6.shown, 'and open it with up, up, down, down');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
