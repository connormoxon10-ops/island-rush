/* Automatic graphics. The decisions, fed made-up frame costs: a slow machine steps down until it keeps up, a fast one is tried a level up
   and kept there only if it still has room. Then for real: a fresh player on this (software-rendered, so very slow) test machine drives for
   half a minute and is put on Low with a message. Choosing a level by hand turns Auto off; an old save with Hyper chosen keeps Hyper.
   usage: node tests/autoq.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); }; const logs = [];
  const open = async (saveObj) => {
    const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
    page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.addInitScript((s) => { try { if (s) localStorage.setItem('island-rush-v1', JSON.stringify(s)); else localStorage.removeItem('island-rush-v1'); } catch (e) { /* ignore */ } }, saveObj);
    await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
    await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 900000 });
    await page.evaluate(() => { const g = window.__game; window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } };
      window.__toasts = []; const t0 = g.UI.toast; g.UI.toast = (m, k) => { window.__toasts.push(m); return t0.call(g.UI, m, k); }; });
    return page;
  };
  /* the rules, with made-up timings */
  const p1 = await open({ set: { quality: 'low', traffic: 'off', peds: 'off' } });
  const rules = await p1.evaluate(() => { const g = window.__game, A = g.AutoQ, S = g.save.set, out = {};
    const run = (start, seq) => { S.quality = start; g.applyQuality(); A.start(true); const path = [start]; for (const ms of seq) { if (A.st === 'off') break; A.smp = Array(60).fill(ms); A.decide(); path.push(S.quality + (A.st === 'off' ? '.' : '')); } return path.join(' > '); };
    out.slow = run('high', [26, 23, 12]); out.ok = run('high', [12]); out.fast = run('high', [5, 9]); out.fastBut = run('high', [5, 18]); out.lowEnd = run('med', [40, 30]); out.roomy = run('low', [5, 6, 13]);
    return out; });
  console.log(JSON.stringify(rules));
  ok(rules.slow === 'high > med > low > low.', 'too slow at High: steps down to Medium, then Low (' + rules.slow + ')');
  ok(rules.ok === 'high > high.', 'keeps up at High with room to spare but not lots: stays on High (' + rules.ok + ')');
  ok(rules.fast === 'high > hyper > hyper.', 'lots of room at High: tries Hyper and keeps it when it still runs well (' + rules.fast + ')');
  ok(rules.fastBut === 'high > hyper > high.', 'tries Hyper, which is too heavy: goes back to High (' + rules.fastBut + ')');
  ok(rules.roomy === 'low > med > high > high.', 'a fast machine on Low climbs to High and stops there (' + rules.roomy + ')');
  await p1.close();

  /* for real: a fresh player, this slow test machine */
  const p2 = await open(null);
  const real = await p2.evaluate(() => { const g = window.__game, A = g.AutoQ, S = g.save.set, out = { autoq: S.autoq, q0: S.quality }; g.App.start(); const T = g.towns[6], Q = {}; g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, Q); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); g.loadAround(Q.x, Q.z, 30);
    let n = 0; while (A.st !== 'off' && n++ < 30 * 120) { window.__run(1); }
    out.st = A.st; out.q = S.quality; out.pick = S.autoPick; out.last = A.last; out.secs = Math.round(n / 30); out.toast = window.__toasts.find((t) => /Graphics set to/.test(t)) || null;
    out.saved = JSON.parse(localStorage.getItem('island-rush-v1')).set.autoPick; return out; });
  console.log(JSON.stringify(real));
  ok(real.autoq === true && ['low', 'med', 'high'].includes(real.q0), 'a new player starts on Auto, from the first-boot guess for this device (' + real.q0 + ')');
  ok(real.st === 'off' && real.q === 'low' && real.pick === 'low' && real.saved === 'low' && real.toast, 'on this slow machine it settles on Low after ' + real.secs + ' s of driving and says so ("' + real.toast + '"), and remembers it');
  /* settings: choosing a level turns Auto off; Auto again re-measures */
  const set = await p2.evaluate(() => { const g = window.__game, S = g.save.set, out = {}; g.save.set.quality = 'med'; g.App.onSetting('quality'); out.hand = { autoq: S.autoq, q: S.quality };
    S.quality = 'auto'; g.App.onSetting('quality'); out.again = { autoq: S.autoq, q: S.quality, st: g.AutoQ.st }; return out; });
  console.log(JSON.stringify(set));
  ok(set.hand.autoq === false && set.hand.q === 'med', 'picking Medium by hand turns Auto off');
  ok(set.again.autoq === true && set.again.st !== 'off', 'picking Auto again measures again');
  await p2.close();
  /* an old save with Hyper chosen by hand keeps Hyper */
  const p3 = await open({ money: 100, set: { quality: 'hyper', traffic: 'off' } });
  const old = await p3.evaluate(() => { const g = window.__game; return { autoq: g.save.set.autoq, q: g.save.set.quality }; });
  ok(old.autoq === false && old.q === 'hyper', 'an older save that chose Hyper keeps it (Auto off)');
  await p3.close();
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
