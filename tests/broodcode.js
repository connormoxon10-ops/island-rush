/* Settings > Enter code: typing "brood" (any case, spaces ignored) gives you the Brood with its own reveal card; "1865" still gives the Anomaly.
   usage: node tests/broodcode.js ; env OUT=dir for a still */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 640 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); for (let i = 0; i < 30; i++) { window.__now += 33; g.frame(window.__now); } g.UI.openMenu('settings'); });
  const box = await page.evaluate(() => { const i = document.getElementById('sCode'); return i ? i.getAttribute('inputmode') : null; });
  ok(box === 'text', 'the code box takes letters (a normal keyboard on phones)');
  /* a wrong word does nothing */
  await page.fill('#sCode', 'banana'); await page.press('#sCode', 'Enter');
  ok(await page.evaluate(() => !window.__game.save.owned.brood), 'a wrong word does nothing');
  /* "Brood" through the real box */
  await page.fill('#sCode', ' Brood '); await page.press('#sCode', 'Enter'); await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const el = document.getElementById('secretUnlock'); return { owned: !!window.__game.save.owned.brood, card: !!el, title: el ? /THE BROOD/.test(el.textContent) : false }; });
  console.log(JSON.stringify(r)); ok(r.owned && r.card && r.title, 'typing "Brood" unlocks it, with its own reveal card');
  if (OUT) await page.screenshot({ path: path.join(OUT, 'brood_code.png'), timeout: 180000 });
  await page.click('#secDrive'); await page.waitForTimeout(200);
  const d = await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 10; i++) { window.__now += 33; g.frame(window.__now); } return { car: g.CUR && g.CUR.id, saved: JSON.parse(localStorage.getItem('island-rush-v1') || '{}').owned || {} }; });
  ok(d.car === 'brood' && d.saved.brood, '"Drive it" puts you in the Brood, and it\'s saved');
  /* again: already yours; and the Anomaly's code still works */
  const again = await page.evaluate(() => { const g = window.__game; g.Secret.tryCode('BROOD'); const a = !!document.getElementById('secretUnlock'); g.Secret.tryCode('1865'); const el = document.getElementById('secretUnlock'); return { again: a, anomaly: !!g.save.owned.anomaly && !!el && /THE ANOMALY/.test(el.textContent) }; });
  ok(!again.again && again.anomaly, 'typing it again just says it\'s yours; 1865 still unlocks the Anomaly');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
