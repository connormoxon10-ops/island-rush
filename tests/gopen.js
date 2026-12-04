/* The grand opening of Isla Solana. The first time you play after the update the celebration banner comes up (title, confetti, the gift),
   and the Solana Sunburst is yours (gift-only: no dealer sells it), painted in its sunset fade with magenta underglow. "Drive there now" puts
   you in it at the Neo Haven end of the Solana Gateway with a ribbon across the deck; driving through it opens the bridge with fireworks.
   Grand Opening Week: the first crossing pays $25,000 once, the chip counts the week down, and the Gateway Grand Prix pays double.
   Next time you play, no banner. The main island's mission ids are as they were.
   usage: node tests/gopen.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
const snap = async (pg, o) => { try { await pg.screenshot(Object.assign({ timeout: 120000 }, o)); } catch (e) { console.log('(picture skipped: ' + String(e.message).split('\n')[0] + ')'); } };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }); let page = await ctx.newPage(); const logs = [];
  const hook = (p) => { p.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600))); };
  hook(page); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { window.__noAdapt = true; window.__gopenTest = true; try { if (!localStorage.getItem('island-rush-v1')) localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  const boot = async () => { await page.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
    await page.evaluate(() => { const g = window.__game; g.App.start(); g.Cam.view = 2; window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 15; }); };
  await boot();
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const ban = await page.evaluate(() => { const g = window.__game; window.__run(60); const el = document.getElementById('goBan');
    return { el: !!el, mode: g.App.mode, title: el ? el.querySelector('h1').textContent : '', gift: el ? el.querySelector('.goGift h2').textContent : '', owned: !!g.save.owned.sunburst, glow: (g.save.cos.car.sunburst || {}).glow, mag: !!g.save.cos.own['glow:mag'],
      dealer: g.CARS.filter((d) => !d.stolen && !d.prize && !d.kit && d.price > 0).some((d) => d.id === 'sunburst'), money: g.save.money }; });
  console.log(JSON.stringify(ban));
  ok(ban.el && ban.mode === 'gopen' && /ISLA SOLANA IS OPEN/.test(ban.title.replace(/ /g, ' ')), 'first play after the update: the celebration banner ("' + ban.title.replace(/ /g, ' ') + '")');
  ok(ban.gift === 'Solana Sunburst' && ban.owned && ban.glow === 'glow:mag' && ban.mag && !ban.dealer, 'the gift: the Solana Sunburst is yours, with magenta underglow, and no dealer sells it');
  if (OUT) { await page.waitForTimeout(3200); await snap(page, { path: path.join(OUT, 'gopen_banner.jpg'), quality: 85 }); }
  await page.click('#goBan .go1', { force: true });
  const go = await page.evaluate(() => { const g = window.__game, B = g.Bridge, q = {}; window.__run(10); g.roadPoint(B.r, B.s0, q);
    const cols = g.car.ext.userData.dm.P.geometry.attributes.color, pos = g.car.ext.userData.dm.P.geometry.attributes.position; let fr = [0, 0, 0, 0], rr = [0, 0, 0, 0], hl = g.car.ext.userData.hl;
    for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i), a = z > hl * 0.7 ? fr : z < -hl * 0.7 ? rr : null; if (a) { a[0] += cols.getX(i); a[1] += cols.getY(i); a[2] += cols.getZ(i); a[3]++; } }
    const avg = (a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]].map((v) => Math.round(v * 100) / 100);
    return { mode: g.App.mode, gone: !document.getElementById('goBan') || document.getElementById('goBan').classList.contains('out'), car: g.save.car, d: Math.round(Math.hypot(g.car.x - q.x, g.car.z - q.z)), cer: !!g.GOpen.cer, rib: !!(g.GOpen.rib && g.GOpen.rib.visible), front: avg(fr), rear: avg(rr), white: g.car.ext.userData.paint.color.getHex() }; });
  console.log(JSON.stringify(go));
  ok(go.mode === 'play' && go.gone && go.car === 'sunburst' && go.d < 400 && go.cer && go.rib, '"Drive there now": in the Sunburst at the Neo Haven end of the bridge, the ribbon across the deck (' + go.d + ' m from the water)');
  ok(go.front[0] > go.front[2] + 0.2 && go.rear[2] > go.rear[0] + 0.1 && go.white === 0xffffff, 'the paint: hot pink at the nose ' + go.front + ', turquoise at the tail ' + go.rear);
  if (OUT) { await page.evaluate(() => { const g = window.__game, c = g.car, s = Math.sin(c.yaw), k = Math.cos(c.yaw); g.camera.position.set(c.x + k * 4.6 + s * 1.5, c.y + 1.6, c.z - s * 4.6 + k * 1.5); g.camera.lookAt(c.x, c.y + 0.6, c.z); g.camera.updateMatrixWorld(); g.renderNow(); }); await snap(page, { path: path.join(OUT, 'gopen_car_side.jpg'), quality: 88 });
    await page.evaluate(() => { const g = window.__game, c = g.car, s = Math.sin(c.yaw), k = Math.cos(c.yaw); g.camera.position.set(c.x + s * 5 + k * 3, c.y + 2.4, c.z + k * 5 - s * 3); g.camera.lookAt(c.x, c.y + 0.5, c.z); g.camera.updateMatrixWorld(); g.renderNow(); }); await snap(page, { path: path.join(OUT, 'gopen_car_front.jpg'), quality: 88 }); }
  /* drive through the ribbon */
  const cut = await page.evaluate(() => { const g = window.__game, G = g.GOpen; let fw = 0, t = 0; g.key('KeyW', true);
    for (let i = 0; i < 900 && !(G.cer && G.cer.cut); i++) { window.__run(1); if (g.car.speed * 3.6 > 70) g.key('KeyW', false); else g.key('KeyW', true); t = i; }
    g.key('KeyW', false); window.__run(20); fw = G.fw.length; window.__run(60); return { cut: !!(G.cer && G.cer.cut), saved: G.S().cut, rib: !!(G.rib && G.rib.visible), fw, t }; });
  console.log(JSON.stringify(cut));
  ok(cut.cut && cut.saved && !cut.rib && cut.fw > 0, 'driving through the ribbon opens the bridge: the ribbon goes, fireworks go up (' + cut.fw + ' shells)');
  if (OUT) { await page.evaluate(() => { const g = window.__game, P = g.Bridge.py[0]; g.App.tod = 21.5; for (let i = 0; i < 4; i++) g.GOpen.burst(P.x + (i - 1.5) * 60, 200 + i * 15, P.z, 2); window.__run(70); const c = g.car; g.camera.position.set(c.x - Math.sin(c.yaw) * 30, c.y + 18, c.z - Math.cos(c.yaw) * 30); g.camera.lookAt(P.x, 160, P.z); g.camera.updateMatrixWorld(); g.renderNow(); }); await snap(page, { path: path.join(OUT, 'gopen_fireworks.jpg'), quality: 85 }); }
  /* Grand Opening Week */
  const wk = await page.evaluate(() => { const g = window.__game; if (g.Bridge.cine) g.Bridge.endCine();   /* (the crossing film hides the chip while it plays) */
    const m0 = g.save.money; g.App.tod = 15; g.Bridge.S().n = Math.max(1, g.Bridge.S().n); window.__run(40); const m1 = g.save.money; window.__run(40); const chip = document.getElementById('goChip');
    const gp = g.missions.find((m) => m.id === 'gateway'); return { bonus: m1 - m0, again: g.save.money - m1, chip: chip && !chip.hidden ? chip.textContent : '', week: g.GOpen.week(), gp: gp ? gp.title : '', gpRoad: gp ? !!gp.road.bridge : false, ids: g.missions.slice(0, 23).every((m, i) => m.id === 'm' + i) }; });
  console.log(JSON.stringify(wk));
  ok(wk.bonus === 25000 && wk.again === 0, 'Grand Opening Week: your first crossing pays $25,000, once');
  ok(wk.week && /GRAND OPENING WEEK/.test(wk.chip) && /\dd /.test(wk.chip), 'the week\'s chip counts it down ("' + wk.chip + '")');
  ok(/Gateway Grand Prix/.test(wk.gp) && wk.gpRoad && wk.ids, 'the Gateway Grand Prix races over the bridge; the main island\'s mission ids are as they were');
  const dbl = await page.evaluate(() => { const g = window.__game, d = g.missions.find((m) => m.id === 'gateway'); let got = 0; const r0 = g.UI.result; g.UI.result = (ok, t, lines, rw) => { got = rw; }; try { g.startMission(d); g.endMission(true, 'WON', [], 1000); } finally { g.UI.result = r0; } return got; });
  ok(dbl >= 2000, 'and in the week it pays double (' + dbl + ' for a 1,000 win)');
  if (OUT) { await snap(page, { path: path.join(OUT, 'gopen_chip.jpg'), quality: 80 }); }
  /* next time: no banner */
  await page.evaluate(() => { try { window.__game.writeSave && window.__game.writeSave(); } catch (e) { /* ignore */ } });
  page = await ctx.newPage(); hook(page); await boot();
  const again = await page.evaluate(() => { const g = window.__game; window.__run(80); return { ban: !!document.getElementById('goBan'), mode: g.App.mode, owned: !!g.save.owned.sunburst, cut: g.GOpen.S().cut, bonus: g.GOpen.S().bonus }; });
  console.log(JSON.stringify(again));
  ok(!again.ban && again.mode === 'play' && again.owned && again.cut && again.bonus, 'next time you play: no banner, and the Sunburst, the opened bridge and the bonus are remembered');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
