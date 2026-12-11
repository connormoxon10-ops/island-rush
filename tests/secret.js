/* The Anomaly, the secret car: every number is double the best of the rest; it's hidden until the code 1865 is entered (the Settings menu's "Enter code" box, or typed in your garage); typed out on the street it
   does nothing; the reveal and confetti show; DRIVE IT puts you in it; it's
   saved; it goes fast. usage: node tests/secret.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const SEQ = ['Digit1', 'Digit8', 'Digit6', 'Digit5'];
  const st = await page.evaluate(() => { const g = window.__game, A = g.CAR_BY_ID.anomaly, oth = g.CARS.filter((d) => !g.ANOM.is(d.id));   /* (the Brood is the Anomaly grown alive) */
    const mx = (f) => Math.max(...oth.map(f)); return { pw: A.t.Tmax / A.p.m / mx((d) => d.t.Tmax / d.p.m), mu: A.t.mu / mx((d) => d.t.mu), brk: A.t.brk / mx((d) => d.t.brk), spd: A.stats.spd / mx((d) => (d.stats ? d.stats.spd : 0)), hdl: A.stats.hdl / mx((d) => (d.stats ? d.stats.hdl : 0)), owned: !!g.save.owned.anomaly }; });
  console.log(JSON.stringify(st));
  ok(Math.abs(st.pw - 2) < 0.01 && Math.abs(st.mu - 2) < 0.01 && Math.abs(st.brk - 2) < 0.01 && st.spd === 2 && st.hdl === 2, 'every number is double the best of every other car (power/weight, grip, brakes, stats)');
  ok(!st.owned, 'it starts locked');
  const out = await page.evaluate((SEQ) => { const g = window.__game; g.App.start(); window.requestAnimationFrame = (f) => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; window.__run(5);
    for (const k of SEQ) { g.key(k, true); g.key(k, false); } window.__run(2); return { owned: !!g.save.owned.anomaly, shown: !!document.getElementById('secretUnlock') }; }, SEQ);
  ok(!out.owned && !out.shown, 'typed out on the street, the code does nothing');
  /* the Settings menu: an "Enter code" box at the bottom; a wrong code does nothing, 1865 points to the biolab (tests/biolab.js has the real way); the reveal */
  const inG = await page.evaluate(() => { const g = window.__game; g.UI.openMenu('settings'); const btn = document.querySelector('[data-act="code"]'), inp = document.getElementById('sCode');
    const r = { btn: !!btn, inp: !!inp, last: false }; if (!btn || !inp) return r; const secs = [...document.querySelectorAll('.sect')]; r.last = secs.length && secs[secs.length - 1].textContent === 'Enter code';
    inp.value = '1234'; btn.click(); r.wrong = !!g.save.owned.anomaly || !!document.getElementById('secretUnlock');
    document.getElementById('sCode').value = '1865'; document.querySelector('[data-act="code"]').click(); r.hint = !g.save.owned.anomaly && !document.getElementById('secretUnlock') && /fountain/i.test(document.body.textContent);
    g.UI.closeMenu(); g.Secret.unlock(); const el = document.getElementById('secretUnlock');
    r.owned = !!g.save.owned.anomaly; r.shown = !!el; r.text = el ? el.innerText.slice(0, 60) : ''; r.conf = !!g.Secret.conf; return r; });
  console.log(JSON.stringify(inG));
  ok(inG.btn && inG.inp && inG.last, 'Settings ends with an "Enter code" box and button');
  ok(!inG.wrong, 'a wrong code does nothing');
  ok(inG.hint, '1865 now only hints at the biolab under the Fairhaven fountain');
  ok(inG.owned, 'got from the lab, it\'s yours (and saved)');
  ok(inG.shown && /SECRET UNLOCKED/.test(inG.text) && inG.conf, 'a full-screen reveal with confetti');
  if (OUT) { await page.evaluate(() => { const c = window.__game.Secret.conf; if (c) c.stop = true; }); await page.evaluate(() => { const c = document.querySelector('canvas[style*="9001"]'); }); await page.screenshot({ path: path.join(OUT, 'secret_unlock.jpg'), quality: 85 }); }
  const dr = await page.evaluate(() => { const g = window.__game; document.getElementById('secDrive').click(); window.__run(5); const cur = g.CUR.id, gone = !document.getElementById('secretUnlock');
    g.spawnAt(g.Air.s.cx - 300, g.Air.s.cz - 30, Math.PI / 2); g.Cam.view = 2; window.__run(10); g.key('KeyW', true); window.__run(90); const v3 = g.car.speed; g.key('KeyW', false); return { cur, gone, v3: +v3.toFixed(1) }; });
  console.log(JSON.stringify(dr));
  ok(dr.cur === 'anomaly' && dr.gone, 'DRIVE IT: you\'re in The Anomaly');
  ok(dr.v3 > 30, 'and it goes: ' + Math.round(dr.v3 * 3.6) + ' km/h after 3 s');
  if (OUT) await page.evaluate(() => { const g = window.__game, c = g.car, cam = g.camera; window.__now += 33; g.frame(window.__now); cam.position.set(c.x + 5, c.y + 2.2, c.z + 5); cam.lookAt(c.x, c.y + 0.8, c.z); cam.updateMatrixWorld(); g.renderNow(); window.__u = g.renderer.domElement.toDataURL('image/jpeg', 0.85); }).then(async () => fs.writeFileSync(path.join(OUT, 'secret_car.jpg'), Buffer.from((await page.evaluate(() => window.__u)).split(',')[1], 'base64')));
  const again = await page.evaluate(() => { const g = window.__game; g.Secret.unlock(); return !document.getElementById('secretUnlock'); });
  ok(again, 'typing it again just says it\'s already yours');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
