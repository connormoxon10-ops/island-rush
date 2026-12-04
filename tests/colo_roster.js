/* Colosseum: the fight HUD and the bigger roster. The lanista lists all eighteen opponents, easiest first. Each of the ten new ones walks out,
   fights (left alone, you get hit), and the HUD shows both fighters' health and stamina big and labelled with numbers, a bar over the
   opponent's head, the damage just taken lingering on the bar, a pulsing warning at low health, and EXHAUSTED when stamina runs out.
   usage: node tests/colo_roster.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 900)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 500, set: { quality: 'med', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.evaluate(() => { window.__now += 33; window.__game.frame(window.__now); }); await page.screenshot({ path: path.join(OUT, 'roster_' + n + '.jpg'), quality: 88 }); };
  const enter = () => page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } };
    const T = g.towns[6], C0 = g.Colo.centre(T); g.spawnAt(C0[0], C0[1] - 40, 0); g.loadAround(C0[0], C0[1], 40); window.__run(4); const rec = g.Bld.lots.get(T.id + ':colo'), d = rec.door; g.spawnAt(d.ox, d.oz - 3, 0); window.__run(2); g.key('KeyF', true); g.key('KeyF', false); window.__run(3); g.Int.enter(rec); window.__run(20); });
  await enter();
  const menu = await page.evaluate(() => { const g = window.__game; g.Colo.menu(); window.__run(2); const bs = [...document.querySelectorAll('#intPan .coF')]; return { n: bs.length, names: bs.map((b) => b.querySelector('b').textContent), stars: bs.map((b) => (b.querySelector('em').textContent.match(/★/g) || []).length - (b.querySelector('em span') ? b.querySelector('em span').textContent.length : 0)) }; });
  console.log(JSON.stringify(menu));
  ok(menu.n === 18, 'the lanista lists 18 opponents (' + menu.names.join(', ') + ')');
  ok(menu.stars.every((s, i) => i === 0 || s >= menu.stars[i - 1]), 'easiest first');
  await pic('menu');
  /* the warnings */
  const warn = await page.evaluate(() => { const g = window.__game, C = g.Colo; C.pick = 'flamma'; C.begin(); let n = 0; while (C.phase !== 'fight' && n++ < 300) window.__run(1);
    C.E.hp -= 40; g.Int.busy.hud(); const lag = document.createElement('div'); window.__run(1); lag.innerHTML = g.Int.busy.hud(); const chunk = parseFloat(lag.querySelector('.coSide.r .coBar.hp b').style.width) - parseFloat(lag.querySelector('.coSide.r .coBar.hp i').style.width);
    window.__run(60); lag.innerHTML = g.Int.busy.hud(); const chunk2 = parseFloat(lag.querySelector('.coSide.r .coBar.hp b').style.width) - parseFloat(lag.querySelector('.coSide.r .coBar.hp i').style.width);
    C.P.hp = 12; C.P.st = 3; const h = g.Int.busy.hud(); return { chunk: +chunk.toFixed(1), chunk2: +chunk2.toFixed(1), low: /coBar hp low/.test(h), out: /EXHAUSTED/.test(h) }; });
  console.log(JSON.stringify(warn));
  ok(warn.chunk > 10 && warn.chunk2 < 1, 'a hit leaves the damage showing on the bar for a moment (' + warn.chunk + '%), then it drains away');
  ok(warn.low && warn.out, 'low health pulses red, and EXHAUSTED shows when stamina runs out');
  await pic('warnings');
  await page.evaluate(() => { const C = window.__game.Colo; C.clearFight(); C.phase = null; window.__run(3); });
  const NEW = ['gaius', 'priscus', 'vera', 'lioness', 'nyx', 'otho', 'aurochs', 'cavebear', 'flamma', 'spartacus'];
  for (const id of NEW) {
    if (id === 'nyx') { await page.reload(); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 }); await enter(); }   /* (a fresh page halfway: ten arenas' worth of fighters is a lot for the test browser) */
    const r = await page.evaluate((id) => { const g = window.__game, C = g.Colo; g.Int.panel(null); C.wpn = 'sword'; C.pick = id; C.begin(); let n = 0; while (C.phase !== 'fight' && n++ < 300) window.__run(1);
      const hp0 = C.P.hp, moves = {}; for (let i = 0; i < 30 * 32 && C.phase === 'fight' && C.P.hp > 30 && !(C.P.hp < hp0 && Object.keys(moves).length); i++) { window.__run(1); if (C.E.move) moves[C.E.move] = 1; } const hud = document.getElementById('intHud').innerHTML;
      return { phase: C.phase, moves: Object.keys(moves), name: C.E.name, beast: !!C.E.beast, hit: Math.round(hp0 - C.P.hp), hp: /HEALTH/.test(hud) && (hud.match(/HEALTH/g) || []).length === 2, st: (hud.match(/STAMINA/g) || []).length, over: /coOver/.test(hud), nums: /\d+ \/ 100/.test(hud) }; }, id);
    ok((r.hit > 0 || r.moves.length > 0) && r.hp && r.st === (r.beast ? 1 : 2) && r.over && r.nums, r.name + ' fights (' + (r.moves.join(' ') || 'no attacks') + ', ' + r.hit + ' damage to you), with both health bars, ' + (r.beast ? 'your' : 'both') + ' stamina bar' + (r.beast ? '' : 's') + ', numbers and the bar over its head');
    if (id === 'otho' || id === 'aurochs') await pic('fight_' + id);
    await page.evaluate(() => { const C = window.__game.Colo; C.clearFight(); C.phase = null; window.__run(3); });
  }
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
