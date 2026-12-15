/* The track builder (08_trackb.js): from the race office, a Polytrack-style editor on a grid in the sky; place, undo, share codes; drive the
   track in your own car (the jump, checkpoints, a loop you're carried round, boosters), the finish sets the author time and medals, your best
   run comes back as a ghost; tracks are kept in the save; back to the race office.  usage: node tests/trackb.js ; env OUT=dir for stills */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 640 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; if (sessionStorage.getItem('tbk')) return; sessionStorage.setItem('tbk', 1); try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', suits: 'off', cycle: 0 } })); localStorage.removeItem('island-rush-tb-ghosts'); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name) => { if (!OUT) return; const img = await page.evaluate(() => { const g = window.__game; g.TB.frame(0.0001); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(img.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; window.__run(5); });
  /* the race office has the button */
  const op = await page.evaluate(() => { const g = window.__game; g.Race.near = true; g.Race.open(); const b = document.querySelector('[data-act="tb"]'); if (!b) return { btn: false }; b.click(); window.__run(5); return { btn: true, mode: g.App.mode, st: g.TB.st(), ui: !document.getElementById('tb').hidden, pal: document.querySelectorAll('#tbPal [data-p]').length, hud: getComputedStyle(document.getElementById('hud')).display }; });
  console.log(JSON.stringify(op)); ok(op.btn && op.mode === 'tb' && op.ui, 'the race office has "Track builder ▸": it opens the builder');
  ok(op.st.pieces > 30 && op.pal === 18, 'it starts with the sample track, and every piece in the palette (road, hills, stunts, scenery)'); ok(op.hud === 'none', 'the island\'s HUD is out of the way');
  await shot('tb_edit');
  /* editing: place, refuse an overlap, undo */
  const ed = await page.evaluate(() => { const g = window.__game, D = g.TB.dbg, n0 = g.TB.st().pieces, a = D.place({ t: 'tree', i: 20, k: 20, h: 0, r: 0 }), b = D.place({ t: 'tree', i: 20, k: 20, h: 0, r: 0 }), n1 = g.TB.st().pieces; D.undo(); return { n0, n1, a, b, n2: g.TB.st().pieces }; });
  console.log(JSON.stringify(ed)); ok(ed.a && !ed.b && ed.n1 === ed.n0 + 1 && ed.n2 === ed.n0, 'place a piece; the same cell is refused; undo takes it back');
  /* clicking on the grid places the chosen piece */
  const ck = await page.evaluate(() => { const g = window.__game; document.querySelector('#tbPal [data-p="block"]').click(); return g.TB.st().pieces; });
  await page.mouse.move(900, 520); await page.evaluate(() => window.__run(2)); await page.mouse.down(); await page.mouse.up(); const ck2 = await page.evaluate(() => window.__game.TB.st().pieces);
  ok(ck2 === ck + 1, 'pick Block in the palette and click the grid: it\'s placed'); await page.evaluate(() => window.__game.TB.dbg.undo());
  /* share codes */
  const sc = await page.evaluate(() => { const g = window.__game, D = g.TB.dbg, c = D.code(), p = D.parse(c); return { c: c.slice(0, 4), n: p && p.pcs.length, st: g.TB.st().pieces, bad: D.parse('nonsense') }; });
  ok(sc.c === 'IR1:' && sc.n === sc.st && sc.bad === null, 'the share code holds the whole track (and a bad code is refused)');
  /* driving it in your own car */
  const d1 = await page.evaluate(() => { const g = window.__game, T = g.TB; T.dbg.startDrive(); window.__run(3); const s0 = T.st(); g.Keys.KeyW = true; window.__run(120); const s1 = T.st(); return { s0, s1, car: !!document.querySelector('#tbHud:not([hidden])') }; });
  console.log(JSON.stringify(d1.s1)); ok(d1.s0.mode === 'drive' && d1.s1.car.p[2] > 60 && d1.s1.run.t > 2, 'test drive: your car on the start; hold W and the clock runs as you go');
  await shot('tb_drive');
  const d2 = await page.evaluate(() => { const g = window.__game, T = g.TB; window.__run(60); return T.st(); }); console.log(JSON.stringify(d2.run)); ok(d2.run.cps >= 1, 'over the jump and through the first checkpoint');
  /* the loop: carried round it */
  const lp = await page.evaluate(() => { const g = window.__game, T = g.TB; T.dbg.setCar([22, 0, 160], Math.PI / 2, 34); let gd = 0, top = 0; for (let i = 0; i < 40; i++) { window.__run(1); const s = T.st(); if (s.car.guided) gd++; top = Math.max(top, s.car.p[1]); } return { gd, top, s: T.st() }; });
  console.log(JSON.stringify({ gd: lp.gd, top: lp.top })); ok(lp.gd > 5 && lp.top > 12, 'into the loop at speed: carried round it, upside down at the top (' + lp.top.toFixed(1) + ' m up)');
  await shot('tb_loop');
  /* the finish: author time and medals, saved; a ghost next time */
  const fn = await page.evaluate(() => { const g = window.__game, T = g.TB; g.Keys.KeyW = false; T.dbg.setCar([100, 0, 118], Math.PI, 25); window.__run(40); const s = T.st(); const tr = g.save.tracks.find((t) => t.id === s.cur); return { s, best: tr && tr.best, author: tr && tr.author, res: !document.getElementById('tbRes').hidden, med: document.querySelectorAll('#tbRMed .got').length }; });
  console.log(JSON.stringify(fn)); ok(fn.s.run.done && fn.res && fn.best > 0 && fn.author === fn.best && fn.med === 4, 'cross the finish: the first time sets the author time and every medal; saved with the track');
  await shot('tb_finish');
  const gh = await page.evaluate(() => { const g = window.__game, T = g.TB; T.dbg.startDrive(); g.Keys.KeyW = true; window.__run(20); g.Keys.KeyW = false; let vis = false; g.scene.traverse(() => {}); return { ghosts: Object.keys(JSON.parse(localStorage.getItem('island-rush-tb-ghosts') || '{}')).length }; });
  ok(gh.ghosts === 1, 'your best run is kept as a ghost to race next time');
  /* back to the race office */
  const ex = await page.evaluate(() => { const g = window.__game, T = g.TB; g.TB.key('Escape'); g.TB.key('Escape'); window.__run(5); return { mode: g.App.mode, on: T.st().on, tracks: g.save.tracks.length, enc: g.renderer.outputEncoding }; });
  console.log(JSON.stringify(ex)); ok(ex.mode === 'rlobby' && !ex.on && ex.tracks >= 1, 'Esc twice: back out to the race office, with your track saved');
  /* rename it: the times stay; and they're all still there after a reload */
  await page.evaluate(() => { const g = window.__game; g.Race.open(); document.querySelector('[data-act="tb"]').click(); const n = document.getElementById('tbName'); n.value = 'My Sky Circuit'; n.dispatchEvent(new Event('change')); g.TB.dbg.startDrive(); g.TB.dbg.toEdit(); g.TB.close(); });
  await page.evaluate(() => { localStorage.setItem('island-rush-v1', JSON.stringify(window.__game.save)); });
  await page.reload(); await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  const rl = await page.evaluate(() => { const g = window.__game, t = g.save.tracks; return { n: t.length, name: t[0] && t[0].n, best: t[0] && t[0].best, author: t[0] && t[0].author, ghosts: Object.keys(JSON.parse(localStorage.getItem('island-rush-tb-ghosts') || '{}')).length }; });
  console.log(JSON.stringify(rl)); ok(rl.n === 1 && rl.name === 'My Sky Circuit' && rl.best > 0 && rl.author > 0 && rl.ghosts === 1, 'renamed, it keeps its times; the track, times and ghost survive a reload');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
