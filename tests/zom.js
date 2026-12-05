/* Zombie Night.
   - the phone's ZOMBIE NIGHT app starts it: the banner, the countdown, the clock at 22:00, the green night, the streets empty
   - the dead claw their way up out of the ground around you and come for you
   - standing still on foot, you get bitten
   - punches put them down; a car driven through them puts them down for good
   - dawn: the rest burn away, you are paid for surviving and for each one put down, the morning comes
   - scheduled: at 22:00 the first night after the update it happens on its own
   usage: node tests/zom.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'high', cycle: 1 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.screenshot({ path: path.join(OUT, 'zom_' + n + '.jpg'), quality: 85, timeout: 120000 }); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 14; window.__run(5);
    const T = g.towns[0]; g.spawnAt(T.cx, T.cz, 0); g.loadAround(T.cx, T.cz, 10); window.__run(60); });
  /* the scheduled night: the clock reaching 22:00 */
  const sch = await page.evaluate(() => { const g = window.__game; g.App.tod = 21.999; window.__run(30); const on = g.Zom.on; if (on) g.Zom.end(false); window.__run(5); return { on, peds: g.Peds.list.length }; });
  ok(sch.on, 'at 22:00 on the first night after the update, Zombie Night begins on its own');
  /* from the phone */
  const st = await page.evaluate(() => { const g = window.__game; window.__run(60); const p0 = g.Peds.list.length; g.Phone.toggle(true); g.Phone.go('zombie'); const btn = document.querySelector('[data-zom="start"]'); const had = !!btn; if (btn) btn.click(); window.__run(5);
    const hud = document.getElementById('zomHud'); return { had, on: g.Zom.on, hud: hud && !hud.hidden ? hud.textContent : '', tod: +g.App.tod.toFixed(2), p0, v: document.body.classList.contains('zom') }; });
  console.log(JSON.stringify(st));
  ok(st.had && st.on && /ZOMBIE NIGHT/.test(st.hud) && st.tod >= 22 && st.v, 'the phone app starts it: "' + st.hud + '"');
  /* on foot; they rise and come */
  const come = await page.evaluate(() => { const g = window.__game, Z = g.Zom; g.key('KeyF', true); g.key('KeyF', false); window.__run(10); const F = g.Foot; g.Vit.hp = 100;
    window.__run(150); const peds = g.Peds.list.filter((p) => p.state !== 'gone').length; const live = Z.list.filter((z) => z.state !== 'dead'); const d0 = live.map((z) => Math.hypot(z.x - F.x, z.z - F.z)); const emerged = Z.list.filter((z) => z.state === 'chase').length;
    window.__run(120); const d1 = live.map((z) => Math.hypot(z.x - F.x, z.z - F.z)); const av = (a) => a.reduce((s, c) => s + c, 0) / Math.max(1, a.length);
    return { n: live.length, emerged, kinds: [...new Set(live.map((z) => z.kind))].join(','), d0: Math.round(av(d0)), d1: Math.round(av(d1)), peds, foot: F.on }; });
  console.log(JSON.stringify(come));
  ok(come.n >= 6 && come.emerged >= 4, come.n + ' of the dead have risen around you (' + come.kinds + ')');
  ok(come.d1 < come.d0 - 3, 'and they come for you (on average ' + come.d0 + ' m away, then ' + come.d1 + ' m)');
  ok(come.peds === 0, 'the streets are empty: everyone is hiding');
  if (OUT) { await page.evaluate(() => { const g = window.__game, F = g.Foot, Z = g.Zom, z = Z.list.filter((q) => q.state === 'chase').sort((a, b) => Math.hypot(a.x - F.x, a.z - F.z) - Math.hypot(b.x - F.x, b.z - F.z))[0]; if (z) { const cam = g.camera; cam.position.set(F.x + (F.x - z.x) * 0.25 + 1.2, F.y + 2.2, F.z + (F.z - z.z) * 0.25 + 1.2); cam.lookAt(z.x, z.y + 1.2, z.z); cam.updateMatrixWorld(); g.renderNow(); } }); await pic('horde'); }
  /* bitten */
  const bite = await page.evaluate(() => { const g = window.__game, F = g.Foot, Z = g.Zom; g.Vit.hp = 100; const z = Z.list.find((q) => q.state === 'chase'); if (z) { z.x = F.x + Math.sin(F.body) * 0.9; z.z = F.z + Math.cos(F.body) * 0.9; } window.__run(60); return { hp: Math.round(g.Vit.hp), why: g.Vit.last }; });
  ok(bite.hp < 100 && /bite|brute/i.test(bite.why), 'stand still and they bite (health ' + bite.hp + ')');
  /* punched down */
  const pun = await page.evaluate(() => { const g = window.__game, F = g.Foot, Z = g.Zom; g.Vit.hp = 100; g.Vit.st = 100; const k0 = Z.kills; const z = Z.list.find((q) => q.state === 'chase' && q.kind !== 'brute'); if (!z) return { none: true };
    for (const o of Z.list) if (o !== z && o.state !== 'dead') { o.x += 40; o.z += 40; }
    let n = 0; while (z.state !== 'dead' && n++ < 12) { z.x = F.x + Math.sin(F.body) * 1.0; z.z = F.z + Math.cos(F.body) * 1.0; z.state = 'chase'; g.Fight.cool = 0; g.Vit.st = 100; g.Fight.punch('heavy'); window.__run(14); }
    return { dead: z.state === 'dead', punches: n, kills: Z.kills - k0 }; });
  console.log(JSON.stringify(pun));
  ok(pun.dead && pun.kills === 1, 'punches put one down for good (' + pun.punches + ' punches)');
  /* run down */
  const car = await page.evaluate(() => { const g = window.__game, Z = g.Zom, c = g.car; g.Foot.board(true); window.__run(5); const k0 = Z.kills; const z = Z.list.find((q) => q.state === 'chase'); if (!z) return { none: true };
    z.x = c.x + Math.sin(c.yaw) * 8; z.z = c.z + Math.cos(c.yaw) * 8; z.state = 'chase'; z.hp = Math.min(z.hp, 100); c.vx = Math.sin(c.yaw) * 16; c.vz = Math.cos(c.yaw) * 16; c.speed = 16; let n = 0; g.key('KeyW', true);
    while (z.state !== 'dead' && n++ < 40) window.__run(1); g.key('KeyW', false); window.__run(20); return { dead: z.state === 'dead', kills: Z.kills - k0 }; });
  console.log(JSON.stringify(car));
  ok(car.dead && car.kills === 1, 'driven through at speed, one goes down for good');
  if (OUT) { await page.evaluate(() => { const g = window.__game; window.__run(3); g.renderNow(); }); await pic('drive'); }
  /* dawn */
  const dawn = await page.evaluate(() => { const g = window.__game, Z = g.Zom; const m0 = g.save.money, k = Z.kills; Z.left = 0.5; window.__run(30); const live = Z.list.filter((z) => z.state !== 'dead').length; window.__run(240);
    return { on: Z.on, tod: +g.App.tod.toFixed(1), paid: g.save.money - m0, k, live, left: Z.list.length, hud: (document.getElementById('zomHud') || {}).hidden, banner: (document.querySelector('#banner') || {}).textContent || '', S: g.save.zom }; });
  console.log(JSON.stringify(dawn));
  ok(!dawn.on && dawn.tod > 5 && dawn.tod < 7 && dawn.live === 0, 'dawn: the night ends at ' + dawn.tod + ' and the rest burn away');
  ok(dawn.paid === 5000 + dawn.k * 100 && dawn.S.survived >= 1, 'paid for surviving and for each one put down (' + dawn.paid + ')');
  ok(dawn.left === 0 && dawn.hud !== false, 'the bodies crumble to ash and the HUD goes');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
