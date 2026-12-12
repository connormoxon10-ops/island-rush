/* The pale thing's quicktimes (15_secretpale.js, 15_secretlab.js): when it lands on the Anomaly's roof you mash Space; win and you throw it off
   (it gets stronger), lose and it pulls you out, flings you and drags you into the dark, and you come to by the road with it watching you.
   On foot it grabs you from behind and you wake in a tank in the biolab: mash to break the glass (too slow: black out, try again), then the
   lockdown escape, and out at the fountain where the Anomaly is parked. All from the Dev tab, which also sets its spawn rate.
   usage: node tests/paleqte.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, owned: { anomaly: true }, lab: { done: true }, car: 'anomaly', set: { quality: 'low', traffic: 'off', peds: 'off', suits: 'off', cycle: 0, dev: true } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game; if (g.App.mode === 'station') g.Sta.frame(0.0001); else g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); g.save.set.dev = true; window.requestAnimationFrame = () => 0; window.__now = performance.now(); g.App.tod = 22; window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } };
    window.__go = (view) => { const P = g.Pale; P.stop(); P.cool = 1e9; g.Cam.view = view; const x = g.Air.s.cx - 420, z = g.Air.s.cz - 30; if (g.Foot.on) g.Foot.board(true); g.loadAround(x, z, 60); g.spawnAt(x, z, Math.PI / 2); g.car.lights = true; window.__run(10); g.key('KeyW', true); window.__run(60); g.key('KeyW', false); };
    window.__until = (fn, n) => { let i = 0; for (; i < n; i++) { window.__run(1); if (fn()) break; } return i; };
    window.__dev = (id) => { g.UI.openMenu('dev'); const b = document.querySelector('[data-id="pale:' + id + '"]'); if (!b) return false; b.click(); if (g.App.mode === 'pause') g.UI.closeMenu(); return true; }; });
  /* the Dev tab has it */
  const dv = await page.evaluate(() => { const g = window.__game; g.UI.openMenu('dev'); const r = { slider: !!document.getElementById('dPale'), btns: [...document.querySelectorAll('[data-id^="pale:"]')].map((b) => b.dataset.id.slice(5)) }; g.UI.closeMenu(); return r; });
  console.log(JSON.stringify(dv)); ok(dv.slider && ['peek', 'stand', 'roof', 'roadA', 'roadL', 'chase', 'qte', 'jump', 'grab', 'tube', 'outA', 'outW', 'outL', 'reset'].every((k) => dv.btns.includes(k)), 'the Dev tab has a pale thing section: spawn rate, every scare, forced outcomes, reset');
  /* 1. roof quicktime: mash Space and throw it off */
  const q1 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__go(2); const hp = g.car.health; window.__dev('qte'); const n = window.__until(() => P.st().ph === 'qte', 200); return { n, s: P.st(), hp }; });
  console.log(JSON.stringify(q1.s)); ok(q1.s.ph === 'qte', 'it lands on the roof and the quicktime starts');
  const ui = await page.evaluate(() => { window.__run(3); const e = document.getElementById('paleQte'); return e && e.style.display !== 'none'; }); ok(ui, 'MASH SPACE, with your bar and its bar');
  await page.evaluate(() => window.__run(8)); await shot('qte_tp');
  for (let k = 0; k < 40; k++) { await page.keyboard.press('Space'); await page.evaluate(() => window.__run(1)); if (await page.evaluate(() => window.__game.Pale.st().ph !== 'qte')) break; }
  const w1 = await page.evaluate(() => { const g = window.__game, P = g.Pale; return { s: P.st(), hp: g.car.health, hand: g.car.hand }; });
  console.log(JSON.stringify(w1.s)); ok(w1.s.ph === 'thrown' && w1.s.esc === 1, 'mash fast enough and you throw it off (it will be stronger next time)'); ok(w1.hp === q1.hp, 'mashing Space didn\'t hurt the car');
  await page.evaluate(() => window.__run(90));
  /* 2. roof quicktime, first person, lost: pulled out, flung, dragged into the dark; you come to by the road and it's watching */
  const q2 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__m0 = g.App.mode; window.__dev('outL'); window.__go(0); window.__dev('qte'); window.__until(() => P.st().ph === 'qte', 200); window.__run(10); return P.st(); });
  ok(q2.ph === 'qte', 'first person: the quicktime again'); await shot('qte_fp');
  const c2 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__until(() => g.App.mode === 'pale', 400); const m = g.App.mode; window.__run(45); return { m, s: P.st() }; });
  console.log(JSON.stringify(c2)); ok(c2.m === 'pale' && c2.s.cut === 'roof', 'too slow: it pulls you out through the window');
  await shot('cut_pull');
  await page.evaluate(() => window.__run(60)); await shot('cut_drag');
  const wk = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__until(() => g.App.mode === 'play', 200); window.__run(60); return { mode: g.App.mode, foot: g.Foot.on, st: g.Foot.state, s: P.st(), car: Math.hypot(g.Foot.x - g.car.x, g.Foot.z - g.car.z) }; });
  console.log(JSON.stringify(wk)); ok(wk.mode === 'play' && wk.foot && wk.s.mode === 'wake' && wk.s.body && wk.car < 25, 'you come to by the road, near the Anomaly, and it is watching you from the trees');
  await shot('wake');
  const wk2 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__run(260); return P.st(); }); ok(!wk2.on, '...then it bounds away');
  /* 3. on foot: it grabs you from behind and you wake in a tank in the biolab */
  const g3 = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__dev('outA'); if (!g.Foot.on) { g.car.speed = 0; g.Foot.exit(); } window.__run(5); g.Cam.view = 2; g.Foot.tp = true; window.__dev('grab'); window.__run(20); return { mode: g.App.mode, s: P.st() }; });
  console.log(JSON.stringify(g3)); ok(g3.mode === 'pale' && g3.s.cut === 'grab', 'on foot: it takes you from behind');
  await shot('grab_tp');
  const lab = await page.evaluate(() => { const g = window.__game; window.__until(() => g.App.mode === 'station', 200); window.__run(20); return { mode: g.App.mode, lv: g.Sta.lv, tube: !!g.Lab.tube, cap: g.Lab.captive, ui: document.getElementById('paleQte').style.display }; });
  console.log(JSON.stringify(lab)); ok(lab.mode === 'station' && lab.lv === 'lab' && lab.tube && lab.cap, 'you wake in a tank in the biolab, under fluid');
  await shot('tube');
  /* too slow in the tank: you black out and come to for another go */
  const pass = await page.evaluate(() => { const g = window.__game, L = g.Lab; window.__dev('outL'); let out = false; for (let i = 0; i < 300 && !out; i++) { window.__run(1); if (L.tube && L.tube.out > 0) out = true; } window.__dev('outA'); window.__run(80); return { out, tube: !!L.tube, air: L.tube && L.tube.air }; });
  console.log(JSON.stringify(pass)); ok(pass.out && pass.tube && pass.air > 0.9, 'too slow: the fluid fills it, you black out, and come to in the tank for another go');
  for (let k = 0; k < 40; k++) { await page.keyboard.press('Space'); await page.evaluate(() => window.__run(1)); if (await page.evaluate(() => !window.__game.Lab.tube)) break; }
  const br = await page.evaluate(() => { const g = window.__game, L = g.Lab; window.__run(100); return { tube: !!L.tube, lock: !!L.lock, pale: L.pale && L.pale.state }; });
  console.log(JSON.stringify(br)); ok(!br.tube && br.lock && (br.pale === 'chase' || br.pale === 'wake'), 'mash and the glass breaks: lockdown, and the pale thing is loose');
  await shot('lockdown');
  const ex = await page.evaluate(() => { const g = window.__game, S = g.Sta; for (const a of S.aliens) if (a.kind !== 'p') a.dead = true; S.p.set(S.cx(2), 0, S.cz(2)); window.__run(3); g.key('KeyE', true); g.key('KeyE', false); window.__run(10); const F = g.Fount.site();
    return { mode: g.App.mode, cap: g.Lab.captive, foot: g.Foot.on, fountain: Math.hypot(g.Foot.x - F.x, g.Foot.z - F.z), carF: Math.hypot(g.car.x - F.x, g.car.z - F.z) }; });
  console.log(JSON.stringify(ex)); ok(ex.mode === 'play' && !ex.cap && ex.foot && ex.fountain < 15 && ex.carF < 25, 'up the stairs: out at the fountain, with the Anomaly parked beside it');
  await shot('fountain');
  /* 4. the spawn rate: off means never; turned up, it comes for you soon */
  const rt = await page.evaluate(() => { const g = window.__game, P = g.Pale; window.__go(2); const s0 = P.st().sightings; g.Dev.paleRate = 0; P.stop(); P.cool = 5; window.__run(400); const off = P.st().sightings - s0; g.Dev.paleRate = 10; P.stop(); P.cool = 30; let on = 0, seen = ''; for (let i = 0; i < 150 && !on; i++) { window.__run(1); if (P.st().on || P.st().cut) { on = 1; seen = P.st().mode || P.st().cut; } } return { off, on, seen, foot: g.Foot.on, dev: g.save.set.dev, rate: g.Dev.paleRate }; });
  console.log(JSON.stringify(rt)); ok(rt.off === 0 && rt.on === 1, 'spawn rate: off stops it; turned up, it comes for you within seconds');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
