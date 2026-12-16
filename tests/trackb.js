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
  const sp = await page.evaluate(() => { const g = window.__game, v = new THREE.Vector3(50, 0, 50).project(g.TB.dbg.cam()); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await page.mouse.move(sp[0], sp[1]); await page.evaluate(() => window.__run(2)); await page.mouse.down(); await page.mouse.up(); const ck2 = await page.evaluate(() => window.__game.TB.st().pieces);
  if (ck2 !== ck + 1) console.log('click dbg', await page.evaluate(() => { const T = window.__game.TB; return JSON.stringify({ tool: T.tool, piece: T.piece, lvl: T.lvl, stat: document.getElementById('tbStat').textContent, tip: document.getElementById('tbTip').textContent }); }));
  ok(ck2 === ck + 1, 'pick Block in the palette and click the grid: it\'s placed'); await page.evaluate(() => window.__game.TB.dbg.undo());
  /* share codes */
  const sc = await page.evaluate(() => { const g = window.__game, D = g.TB.dbg, c = D.code(), p = D.parse(c); return { c: c.slice(0, 4), n: p && p.pcs.length, st: g.TB.st().pieces, bad: D.parse('nonsense') }; });
  ok(sc.c === 'IR1:' && sc.n === sc.st && sc.bad === null, 'the share code holds the whole track (and a bad code is refused)');
  /* pieces join up: the jump ramp ends a whole height step up; a piece put against a slope's or ramp's end comes in at its height; nothing can be put through a slope */
  const mj = await page.evaluate(() => { const g = window.__game, T = g.TB, D = T.dbg, n0 = T.st().pieces; D.place({ t: 'up', i: 20, k: 0, h: 0, r: 0 }); const m1 = D.matchH('ramp', 20, 1, 0); D.place({ t: 'ramp', i: 20, k: 1, h: m1, r: 0 });
    const rb = D.built().find((b) => b.pc.t === 'ramp' && b.pc.i === 20), rise = rb.wp[rb.wp.length - 1].p.y - rb.wp[0].p.y, m2 = D.matchH('straight', 20, 2, 0), m3 = D.matchH('up', 21, 5, 0), through = D.fits({ t: 'block', i: 20, k: 0, h: 1, r: 0 });
    D.undo(); D.undo(); return { m1, m2, m3, rise, through, back: T.st().pieces === n0 }; });
  console.log(JSON.stringify(mj)); ok(mj.m1 === 1 && mj.m2 === 2 && mj.m3 === null && Math.abs(mj.rise - 2.5) < 0.01 && !mj.through && mj.back, 'a slope then a jump ramp then a straight join up: each comes in at the height the last one ends at (the ramp now ends a whole step up); nothing can be put through a slope');
  const ep = await page.evaluate(() => { const g = window.__game; document.querySelector('#tbPal [data-p="straight"]').click(); const v = new THREE.Vector3(0, 5, 67).project(g.TB.dbg.cam()); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  await page.mouse.move(ep[0], ep[1]); const es = await page.evaluate(() => { window.__run(2); return { mh: window.__game.TB.mh, stat: document.getElementById('tbStat').textContent }; });
  ok(es.mh === 2 && /matched/.test(es.stat), 'point at the end of the jump ramp up in the air: the next straight snaps on there, at its height (' + es.stat.split(' · ')[1] + ')');
  /* the move tool: click a piece to pick it up, then the arrow keys move it, R turns it, E lifts it; it won't go where something is; undo puts it back */
  const mv = await page.evaluate(() => { const g = window.__game, T = g.TB, D = T.dbg; D.orbit.yaw = 0; D.setTool('move'); window.__run(1); const v = new THREE.Vector3(20, 4.6, 30).project(D.cam()); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  await page.mouse.move(mv[0], mv[1]); await page.evaluate(() => window.__run(1)); await page.mouse.down(); await page.mouse.up();
  const mv2 = await page.evaluate(() => { const g = window.__game, T = g.TB, p = T.sel, o = p && { ...p }, a = []; if (!p) return { sel: false };
    for (const k of ['ArrowRight', 'ArrowUp', 'KeyE', 'KeyR']) { T.key(k); a.push([p.i, p.k, p.h, p.r].join(',')); }
    T.key('ArrowDown'); T.key('ArrowLeft'); T.key('KeyQ'); const s1 = [p.i, p.k, p.h, p.r].join(','); T.key('ArrowLeft'); T.key('ArrowLeft'); const blocked = [p.i, p.k].join(',');
    for (let n = 0; n < 8; n++) T.dbg.undo(); const back = [p.i, p.k, p.h, p.r].join(','); T.key('Escape'); T.dbg.setTool('place'); return { sel: true, t: p.t, o: [o.i, o.k, o.h, o.r].join(','), a, s1, blocked, back, still: T.st().on }; });
  console.log(JSON.stringify(mv2)); ok(mv2.sel && mv2.t === 'tree' && mv2.a.join(' ') === '3,3,0,0 3,2,0,0 3,2,1,0 3,2,1,1' && mv2.s1 === '2,3,0,1' && mv2.blocked === '1,3' && mv2.back === mv2.o && mv2.still, 'Move tool: click the tree to pick it up; arrows move it a cell (as you look), E lifts it, R turns it; it stops at the road; undo puts it all back');
  /* driving it in your own car */
  const d1 = await page.evaluate(() => { const g = window.__game, T = g.TB; T.dbg.startDrive(); window.__run(3); const s0 = T.st(); g.Keys.KeyW = true; window.__run(120); const s1 = T.st(); return { s0, s1, car: !!document.querySelector('#tbHud:not([hidden])') }; });
  console.log(JSON.stringify(d1.s1)); ok(d1.s0.mode === 'drive' && d1.s1.car.p[2] > 60 && d1.s1.run.t > 2, 'test drive: your car on the start; hold W and the clock runs as you go');
  await shot('tb_drive');
  const d2 = await page.evaluate(() => { const g = window.__game, T = g.TB; window.__run(60); return T.st(); }); console.log(JSON.stringify(d2.run)); ok(d2.run.cps >= 1, 'over the jump and through the first checkpoint');
  /* off the road: real ground, grassy and slow */
  const gr = await page.evaluate(() => { const g = window.__game, T = g.TB; T.dbg.setCar([40, 0, 40], 0, 45); g.Keys.KeyW = true; window.__run(90); const s = T.st(); g.Keys.KeyW = false; return s.car; });
  console.log(JSON.stringify(gr)); ok(gr.ground && gr.grass && Math.abs(gr.p[1] + 0.12) < 0.05 && gr.v < 25, 'drive off the road and you\'re on grass, not falling: you can drive on it, but slowly (' + (gr.v * 3.6).toFixed(0) + ' km/h flat out)');
  await shot('tb_grass');
  /* solid things: a wall, a tree, a pillar, the side of a slope; head on you bounce off, at an angle you slide along */
  const co = await page.evaluate(() => { const g = window.__game, T = g.TB, D = T.dbg, K = g.Keys, r = {}; K.KeyW = true;
    const go = (p, yaw, v, n) => { D.setCar(p, yaw, v); window.__run(n); return T.st().car; };
    r.wall = go([110, -0.12, 70], 0, 20, 60).p[2]; r.tree = go([20, -0.12, 16], 0, 15, 45).p[2]; r.pillar = go([12, -0.12, 47.5], -Math.PI / 2, 15, 45).p[0]; r.slope = go([12, -0.12, 43.5], -Math.PI / 2, 15, 45).p[0];
    const sl = go([100, -0.12, 77], 1.0, 18, 30); r.slide = { z: sl.p[2], x: sl.p[0], v: sl.v, yaw: sl.yaw }; K.KeyW = false; r.solids = D.solids(); return r; });
  console.log(JSON.stringify(co)); ok(co.wall < 83.9 && co.tree < 29.4 && co.pillar > 0.6 && co.slope > 4 && co.solids > 50, 'solid: you stop at the wall, a tree, a pillar under raised road, the side of a slope (not through them)');
  ok(co.slide.z < 84 && co.slide.x > 108 && co.slide.v > 4 && Math.abs(co.slide.yaw - Math.PI / 2) < 0.2, 'hit the wall at an angle and you slide along it');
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
  /* a whole lap with no cheating: an autopilot that only presses keys (steers at a point ahead, lifts and brakes for the turns) */
  const ap = await page.evaluate(() => { const g = window.__game, T = g.TB; T.dbg.startDrive(); window.__run(2);
    const B = T.dbg.built().filter((b) => b.wp), route = [], used = new Set(); let end = null, cur = B.find((b) => b.pc.t === 'start');
    while (cur) { used.add(cur); let w = cur.wp; if (end && w[w.length - 1].p.distanceTo(end) < w[0].p.distanceTo(end)) w = w.slice().reverse(); for (const s of w) route.push(s.p.clone()); end = w[w.length - 1].p;
      cur = B.filter((b) => !used.has(b)).map((b) => [b, Math.min(b.wp[0].p.distanceTo(end), b.wp[b.wp.length - 1].p.distanceTo(end))]).filter((x) => x[1] < 25).sort((a, b) => a[1] - b[1])[0]; cur = cur && cur[0]; }
    let idx = 0, falls = 0; const K = g.Keys;
    for (let f = 0; f < 1200; f++) { const s = T.st(); if (s.run.done) break; const c = s.car, p = new THREE.Vector3(...c.p); if (c.p[1] < -5) falls++;
      let bi = idx, bd = 1e9; for (let i = idx; i < Math.min(route.length, idx + 60); i++) { const d = route[i].distanceTo(p); if (d < bd) { bd = d; bi = i; } } idx = bi;
      let j = idx, acc = 0; while (j < route.length - 1 && acc < 6 + Math.abs(c.v) * 0.15) { acc += route[j + 1].distanceTo(route[j]); j++; } const tg = route[j]; let d = Math.atan2(tg.x - p.x, tg.z - p.z) - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      let k2 = idx, a2 = 0, kap = 0; while (k2 < route.length - 3 && a2 < 30) { const u = route[k2 + 1].clone().sub(route[k2]), w2 = route[k2 + 2].clone().sub(route[k2 + 1]), l = u.length(); u.y = 0; w2.y = 0; if (u.length() > 0.1 && w2.length() > 0.1) kap = Math.max(kap, u.angleTo(w2) / Math.max(0.5, l)); a2 += l; k2++; }
      const R = 1 / Math.max(kap, 1e-3); let vt = 60; for (let it = 0; it < 6; it++) vt = R * 2.4 * 1.15 / (1 + vt / 90); vt = Math.max(12, vt * 0.9);
      K.KeyA = d > 0.03; K.KeyD = d < -0.03; K.KeyW = c.v < vt; K.KeyS = c.v > vt + 3; window.__run(1); }
    for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) K[k] = false; const s = T.st(); return { done: s.run.done, t: s.run.t, cps: s.run.cps, falls }; });
  console.log(JSON.stringify(ap)); ok(ap.done && ap.cps === 2 && ap.falls === 0 && ap.t < 25, 'a whole lap of the sample by keys alone (round both turns, the jump, the booster, the loop, the banked turn): ' + ap.t.toFixed(2) + ' s');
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
