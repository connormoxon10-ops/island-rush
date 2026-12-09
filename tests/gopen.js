/* The Ravine Run, the Ironback, and the end of the grand opening.
   - the first time you play after the update the featured banner shows the Ravine Run and its prize; the Isla Solana celebration and its gift are gone
   - "Race it now" takes you to the race office with the rally lobby open on the Ravine Run, which shows the prize
   - the stage has its five ravines (the Maw the widest), and it builds and starts like any other stage
   - before it is won the Ironback is nowhere in the garage and nobody can buy it; losing says what it takes; beating it (gold, or 1st against Pro
     rivals) gives it to you once, and then it is in the garage, olive drab, lifted, and drivable
   - the Sunburst can no longer be had (a player who has one keeps it); Grand Opening Week is over
   - next time you play: no banner
   usage: node tests/gopen.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
const snap = async (pg, o) => { if (!OUT) return; try { await pg.screenshot(Object.assign({ timeout: 120000 }, o)); } catch (e) { console.log('(picture skipped: ' + String(e.message).split('\n')[0] + ')'); } };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }); let page = await ctx.newPage(); const logs = [];
  const hook = (p) => { p.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600))); };
  hook(page); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { window.__noAdapt = true; window.__gopenTest = true; try { if (!localStorage.getItem('island-rush-v1')) localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, gopen: { seen: true }, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  const boot = async () => { await page.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
    await page.evaluate(() => { const g = window.__game; g.App.start(); g.Cam.view = 2; window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 15; }); };
  await boot();
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

  /* the banner */
  const ban = await page.evaluate(() => { const g = window.__game; window.__run(60); const el = document.getElementById('goBan');
    return { el: !!el, mode: g.App.mode, title: el ? el.querySelector('h1').textContent.replace(/ /g, ' ') : '', prize: el ? el.querySelector('.goGift h2').textContent : '', text: el ? el.textContent : '', sun: !!g.save.owned.sunburst, iron: !!g.save.owned.ironback, week: g.GOpen.week() }; });
  console.log(JSON.stringify({ title: ban.title, prize: ban.prize, mode: ban.mode })); await snap(page, { path: OUT + '/ravine_banner.jpg', quality: 80 });
  ok(ban.el && ban.mode === 'gopen' && ban.title === 'THE RAVINE RUN' && ban.prize === 'Ironback' && /WIN IT/.test(ban.text), 'first play after the update: the banner features the Ravine Run and its prize ("' + ban.title + '")');
  ok(!/ISLA SOLANA|Sunburst/i.test(ban.text) && !ban.sun && !ban.iron && !ban.week, 'the Isla Solana celebration is gone: no Sunburst given, no Grand Opening Week');

  /* "Race it now" */
  const go = await page.evaluate(() => { const g = window.__game; document.querySelector('[data-go=now]').click(); window.__run(2); const R = g.RY_STAGES[g.save.rally.stage];
    return { mode: g.App.mode, lobby: g.Rally.lobby, stage: R && R.id, title: document.getElementById('rlTitle') ? document.getElementById('rlTitle').textContent : '', prize: document.querySelector('#rl').textContent.includes('Ironback') }; });
  console.log(JSON.stringify(go));
  ok(go.mode === 'rlobby' && go.lobby && go.stage === 'ravines' && go.title === 'Ravine Run' && go.prize, '"Race it now": the rally lobby at the race office, open on the Ravine Run, which shows the prize');
  await snap(page, { path: OUT + '/ravine_lobby.jpg', quality: 80 });

  /* the stage */
  const st = await page.evaluate(async () => { const g = window.__game, i = g.Ravine.idx(); g.RY.use(i); const rav = g.RY_FEATS.filter((f) => f.k === 'ravine');
    return { n: rav.length, names: rav.map((f) => f.name), maw: (rav.find((f) => f.name === 'The Maw') || {}).span, widest: Math.max(...g.RY_STAGES.slice(0, i).map((s, k) => { g.RY.use(k); return Math.max(0, ...g.RY_FEATS.filter((f) => f.k === 'ravine').map((f) => f.span)); })) }; });
  console.log(JSON.stringify(st));
  ok(st.n === 5 && st.maw > st.widest, 'the Ravine Run has five ravines (' + st.names.join(', ') + '); the Maw is the widest on the island (' + st.maw + ' m vs ' + st.widest + ')');
  const run = await page.evaluate(async () => { const g = window.__game; await g.Rally.start(); let n = 0; while (!g.Rally.on && n++ < 50) await new Promise((r) => setTimeout(r, 200)); window.__run(5); return { on: g.Rally.on, name: g.RY.name, rav: (g.RY.ravines || []).length }; });
  ok(run.on && run.name === 'Ravine Run' && run.rav === 5, 'it builds and starts like any other stage (' + run.rav + ' ravines on the road)');
  if (OUT) { await page.evaluate(() => window.__run(30)); await snap(page, { path: OUT + '/ravine_stage.jpg', quality: 80 }); }

  /* the prize */
  const pz = await page.evaluate(() => { const g = window.__game, R = g.Ravine, out = {};
    const garage = () => { g.UI.openMenu ? 0 : 0; return g.CARS.filter((d) => (!d.stolen && !d.exclusive) || g.save.owned[d.id]).map((d) => d.id); };
    out.hiddenBefore = !garage().includes('ironback') && !garage().includes('sunburst'); out.forSale = g.CARS.some((d) => d.id === 'ironback' && d.price > 0);
    out.lose = R.finish(1, 2, 3); out.lose2 = R.finish(2, 1, 1); out.notYet = !g.save.owned.ironback;
    out.win = R.finish(0, 1, 2); out.owned = !!g.save.owned.ironback; out.again = R.finish(3, 1, 3); out.listed = garage().includes('ironback');
    g.Rally.exit ? g.Rally.exit() : 0; return out; });
  console.log(JSON.stringify(pz));
  ok(pz.hiddenBefore && !pz.forSale, 'before it is won, the Ironback (and the Sunburst) are nowhere in the garage, and no dealer sells it');
  ok(pz.notYet && /Pro or Elite/.test(pz.lose) && /Pro or Elite/.test(pz.lose2), 'second place, or a win against Rookies, doesn\'t win it, and says what does');
  ok(pz.owned && /Ironback is yours/.test(pz.win) && pz.again === '' && pz.listed, 'first against Pro rivals wins it, once; then it is in the garage');
  const drive = await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 40 && g.App.mode !== 'play'; i++) { try { g.Rally.leave && g.Rally.leave(); } catch (e) { /* ignore */ } try { g.Race.leave(); } catch (e) { /* ignore */ } g.UI.setMode('play'); }
    g.applyCar('ironback', true); window.__run(5); g.key('KeyW', true); window.__run(60); g.key('KeyW', false); const c = g.car, hex = g.car.ext.userData.cosV ? null : null;
    let col = null; g.car.ext.traverse((o) => { if (!col && o.isMesh && o.material && o.material.color && o.material.userData && o.material.userData.paint) col = o.material.color.getHexString(); });
    return { cur: g.CUR.id, speed: Math.abs(c.speed), clear: g.CUR.body.y0, tyre: g.CUR.body.wr, curColor: (g.curColor ? g.curColor('ironback') : 0).toString(16) }; });
  console.log(JSON.stringify(drive)); await snap(page, { path: OUT + '/ravine_ironback.jpg', quality: 80 });
  ok(drive.cur === 'ironback' && drive.speed > 8 && drive.clear >= 1.2 && drive.tyre >= 0.6, 'the Ironback drives (' + drive.speed.toFixed(1) + ' m/s after 2 s), lifted on big tyres');

  /* next time */
  page = await ctx.newPage(); hook(page); await boot();
  const again = await page.evaluate(() => { const g = window.__game; window.__run(60); return { ban: !!document.getElementById('goBan'), mode: g.App.mode, iron: !!g.save.owned.ironback }; });
  ok(!again.ban && again.mode === 'play' && again.iron, 'next time you play: no banner, and the Ironback is still yours');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
