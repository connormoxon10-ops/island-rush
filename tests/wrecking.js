/* Knocking buildings down. A house driven into at 80 km/h is damaged but stands; at 160 it comes down: the walls pancake, the dust rolls out,
   a heap of rubble is left, its collision and door are gone. The city's notice of claim follows. "Later" leaves a claim chip; E at the site
   brings the notice back; "Rebuild it yourself" runs the quick-time jobs (one botched on purpose: a fine for wasted materials), each one
   raising the building a stage, and at the end it stands again, solid, and the case is closed. A tower flown into by an aircraft comes down
   too, and so does any aircraft that so much as touches one; paying the claim has the city's crews rebuild it. A ruin survives the chunk being thrown away and built again, and the save.
   usage: node tests/wrecking.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 900000, set: { quality: 'med', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.evaluate(() => { const g = window.__game; window.__now += 33; g.frame(window.__now); }); await page.screenshot({ path: path.join(OUT, 'wreck_' + n + '.jpg'), quality: 85 }); };
  const shot = async (n, fn) => { if (!OUT) return; const u = await page.evaluate((src) => { const g = window.__game; window.__now += 33; g.frame(window.__now); const v = (0, eval)(src)(g); g.camera.position.set(v[0], v[1], v[2]); g.camera.lookAt(v[3], v[4], v[5]); g.camera.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }, fn); fs.writeFileSync(path.join(OUT, 'wreck_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 14;
    window.__top = (L) => { let t = -1e9; for (const S of g.Ruin.verts(L)) for (let n = 0; n < S.I.length; n++) t = Math.max(t, S.A.array[S.I[n] + 1]); return +(t - L.y).toFixed(2); };
    window.__heal = () => { const c = g.car; c.health = 100; c.wrecked = 0; g.Vit.hp = 100; g.Vit.dead = false; }; });

  /* ---- a house with a clear run at its -z wall ---- */
  const find = await page.evaluate(() => { const g = window.__game;
    for (const T of g.towns) { g.loadAround(T.cx, T.cz, 14);
      for (const ch of g.Chunks.map.values()) for (const L of ch.lots || []) {
        if (L.rec.cat !== 'house' || L.rec.down) continue; const o = L.boxes.reduce((a, b) => ((b[2] - b[0]) * (b[3] - b[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? b : a)); if (o[2] - o[0] < 8) continue;
        const x = (o[0] + o[2]) / 2, gh = g.terrainHeight(x, o[1] - 1.5); if (Math.abs(o[5] - gh) > 1.2) continue;
        let clear = true; for (let d = 2; d < 40 && clear; d += 1) for (const dx of [-1.6, 0, 1.6]) if (g.solidHit(x + dx, g.terrainHeight(x + dx, o[1] - d) + 0.8, o[1] - d, 0.3)) { clear = false; break; }
        if (clear) { window.__L = L; window.__o = o; return { town: T.name, name: L.rec.name, top: +L.top.toFixed(1), hp: Math.round(g.Ruin.hp(L)) }; } } }
    return null; });
  console.log(JSON.stringify(find)); if (!find) { ok(false, 'found a house to drive into'); await browser.close(); process.exit(1); }
  const crash = (kmh) => page.evaluate((kmh) => { const g = window.__game, c = g.car, o = window.__o, x = (o[0] + o[2]) / 2; window.__heal(); g.spawnAt(x, o[1] - 30, 0); window.__run(3); c.vx = 0; c.vz = kmh / 3.6; c.speed = c.vz;
    for (let i = 0; i < 90; i++) { window.__run(1); if (window.__L.rec.down) { window.__run(16); window.__mid = window.__top(window.__L); break; } if (c.z > o[1] - 1 || Math.abs(c.speed) < 1) break; } window.__run(4); window.__heal(); return { dmg: Math.round(window.__L.rec.dmg || 0), down: !!window.__L.rec.down }; }, kmh);
  const c80 = await crash(80); console.log(JSON.stringify(c80));
  ok(c80.dmg > 20 && !c80.down, 'at 80 km/h the house is damaged (' + c80.dmg + ' of ' + find.hp + ') but stands');
  const c160 = await crash(160); console.log(JSON.stringify(c160));
  ok(c160.down, 'at 160 km/h it comes down');
  const mid = await page.evaluate(() => window.__mid);
  await shot('falling', '(g) => { const R = window.__L.rec, x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2; return [x + 26, window.__L.y + 12, z - 30, x, window.__L.y + 3, z]; }');
  const after = await page.evaluate(() => { const g = window.__game, L = window.__L, R = L.rec, x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2; window.__run(90);
    return { top: window.__top(L), pile: !!L.rub && L.rub.scale.y > 0.9, solid: g.solidHit(x, L.y + 2, z, 0.2), carStop: g.Ruin.S().lots[L.key], door: g.Bld.near === R }; });
  console.log(JSON.stringify({ mid, top: after.top, pile: after.pile, solid: after.solid }));
  ok(mid < find.top && after.top < 1.2, 'the walls pancake (' + find.top + ' m -> ' + mid + ' m partway -> ' + after.top + ' m)');
  ok(after.pile, 'a heap of rubble is left where it stood');
  ok(after.solid === 0, 'and nothing solid: you can drive across the lot');
  await shot('rubble', '(g) => { const R = window.__L.rec, x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2; return [x + 18, window.__L.y + 7, z - 20, x, window.__L.y + 1, z]; }');

  /* ---- the claim ---- */
  const notice = await page.evaluate(() => { const g = window.__game; g.car.vx = g.car.vz = 0; g.car.speed = 0; let n = 0; while (g.App.mode === 'play' && n++ < 300) window.__run(1); const E = g.Ruin.S().lots[window.__L.key];
    return { mode: g.App.mode, after: n, txt: document.getElementById('ruinCard').textContent, claim: E.claim, st: E.st }; });
  console.log(JSON.stringify({ mode: notice.mode, after: notice.after, claim: notice.claim }));
  ok(notice.mode === 'ruin' && /Notice of claim/.test(notice.txt) && notice.claim > 2000, 'the city serves a notice of claim (' + notice.claim + ') ' + Math.round(notice.after / 30) + ' s later');
  await pic('notice');
  const later = await page.evaluate(() => { const g = window.__game; g.key('Escape', true); g.key('Escape', false); window.__run(20); const chip = document.getElementById('ruinChip'); return { mode: g.App.mode, chip: !chip.hidden && chip.textContent, near: g.Ruin.near }; });
  ok(later.mode === 'play' && /City of/.test(later.chip || ''), 'Later: back to the game, with the claim on screen ("' + later.chip + '")');
  const reopen = await page.evaluate(() => { const g = window.__game, R = window.__L.rec; g.spawnAt((R.x0 + R.x1) / 2, R.z0 - 14, 0); window.__run(20); g.key('KeyE', true); g.key('KeyE', false); window.__run(2); return g.App.mode; });
  ok(reopen === 'ruin', 'E at the site brings the notice back');

  /* ---- rebuild it yourself ---- */
  const rb = await page.evaluate(() => { const g = window.__game, R = g.Ruin, L = window.__L, m0 = g.save.money; g.key('Digit1', true); g.key('Digit1', false); window.__run(2); const out = { mode: g.App.mode, kinds: [], tops: [], botched: false };
    let n = 0, lastStage = -1, botch = true;
    while (g.App.mode === 'rebuild' && n++ < 30 * 120) {
      const q = R.q; if (q && q.st === 'go') {
        if (out.kinds[out.kinds.length - 1] !== q.kind || R.run.E.stage !== lastStage) { if (R.run.E.stage !== lastStage) out.tops.push(window.__top(L)); lastStage = R.run.E.stage; out.kinds.push(q.kind); }
        const press = (k) => { g.key(k, true); g.key(k, false); };
        if (botch) { /* the first job: do nothing and let it fail (every job fails if left alone) */ }
        else if (q.kind === 'pour') { if (Math.abs(q.x - q.c) < q.w / 8) press('Space'); }
        else if (q.kind === 'hoist') press('Space');
        else if (q.kind === 'rivet') press(q.seq[q.i]);
        else if (q.kind === 'level') { g.Keys.ArrowLeft = q.x + q.v * 0.4 > 0.05; g.Keys.ArrowRight = q.x + q.v * 0.4 < -0.05; }
        else if (q.kind === 'drop' && q.now) press('Space');
      }
      if (botch && R.q && R.q.st === 'bad') { botch = false; out.botched = true; }
      window.__run(1);
    }
    g.Keys.ArrowLeft = g.Keys.ArrowRight = false; window.__run(40);
    const x = (L.rec.x0 + L.rec.x1) / 2, z = (L.rec.z0 + L.rec.z1) / 2;
    return Object.assign(out, { end: g.App.mode, top: window.__top(L), down: !!L.rec.down, pile: !!L.rub, solid: g.solidHit(x, L.y + 2, z, 0.2), entry: !!g.Ruin.S().lots[L.key], paid: m0 - g.save.money, fines: g.Ruin.S().fines, rebuilt: g.Ruin.S().rebuilt, secs: Math.round(n / 30) }); });
  console.log(JSON.stringify(rb));
  ok(rb.mode === 'rebuild' && rb.kinds.length >= 3, 'Rebuild it yourself: the jobs come one after another (' + rb.kinds.join(', ') + ')');
  ok(rb.tops.length >= 3 && rb.tops.every((t, i) => i === 0 || t > rb.tops[i - 1]), 'each job done raises it another stage (' + rb.tops.join(' -> ') + ' m)');
  ok(rb.botched && rb.fines > 0 && rb.paid === rb.fines, 'a botched job is wasted materials, paid at the end (' + rb.paid + ')');
  ok(rb.end === 'play' && !rb.down && !rb.pile && !rb.entry && Math.abs(rb.top - find.top) < 0.05, 'finished: it stands again as it was (' + rb.top + ' m) and the case is closed');
  ok(rb.solid === 3 && rb.rebuilt === 1, 'and it is solid again');
  await shot('rebuilt', '(g) => { const R = window.__L.rec, x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2; return [x + 18, window.__L.y + 7, z - 20, x, window.__L.y + 3, z]; }');

  /* ---- any aircraft touching one, however slowly, brings it down ---- */
  const touch = await page.evaluate(() => { const g = window.__game; let L = null;
    for (const ch of g.Chunks.map.values()) for (const Q of ch.lots || []) if (Q !== window.__L && Q.rec.cat !== 'tower' && !Q.rec.down) { L = Q; break; }
    if (!L) return null; const o = L.boxes[0]; g.BDmg.planeHit(o, (o[0] + o[2]) / 2, o[5] + 2, o[1], 4, false); window.__run(150); const S = g.Ruin.S(), E = S.lots[L.key];
    while (g.App.mode !== 'play') { g.key('Escape', true); g.key('Escape', false); window.__run(2); } if (E) { E.st = 'city'; E.fixAt = S.clock; window.__run(30 * 8); }
    return { name: L.rec.name, down: !!E, claim: E && E.claim }; });
  console.log(JSON.stringify(touch));
  ok(touch && touch.down && touch.claim > 0, 'a plane touching a building at 15 km/h still brings it down (' + (touch && touch.name) + ')');

  /* ---- an aircraft into a tower; pay, and the city rebuilds it ---- */
  const tw = await page.evaluate(() => { const g = window.__game; let L = null;
    for (const T of g.towns) { g.loadAround(T.cx, T.cz, 14); for (const ch of g.Chunks.map.values()) for (const Q of ch.lots || []) if (Q.rec.cat === 'tower' && !Q.rec.down) { L = Q; break; } if (L) break; }
    if (!L) return null; window.__T = L; const o = L.boxes.reduce((a, b) => (b[4] > a[4] ? b : a)); window.__heal(); window.__run(2);
    g.BDmg.planeHit(o, (o[0] + o[2]) / 2, o[4] - 6, o[1], 62, true); window.__run(150); const E = g.Ruin.S().lots[L.key];
    return { name: L.rec.name, h: +L.top.toFixed(1), down: !!L.rec.down, top: window.__top(L), claim: E && E.claim, air: E && E.air }; });
  console.log(JSON.stringify(tw));
  ok(tw && tw.down && tw.top < 3 && tw.air, 'an aircraft brings a ' + (tw && tw.h) + ' m tower down (' + (tw && tw.name) + ')');
  await shot('tower', '(g) => { const L = window.__T, R = L.rec, x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2; return [x + 45, L.y + 20, z - 50, x, L.y + 2, z]; }');
  const pay = await page.evaluate(() => { const g = window.__game, L = window.__T, S = g.Ruin.S(); let n = 0; while (g.App.mode === 'play' && n++ < 400) window.__run(1); const m0 = g.save.money, mode = g.App.mode;
    g.key('Digit2', true); g.key('Digit2', false); window.__run(3); const E = S.lots[L.key], paid = m0 - g.save.money; E.fixAt = S.clock; window.__run(30 * 9);
    return { mode, paid, back: !L.rec.down && !S.lots[L.key], top: window.__top(L) }; });
  console.log(JSON.stringify(pay));
  ok(pay.mode === 'ruin' && pay.paid === tw.claim, 'paying the claim (' + pay.paid + ')');
  ok(pay.back && Math.abs(pay.top - tw.h) < 0.5, 'has the city rebuild it');

  /* ---- a ruin outlives its chunk, and is in the save ---- */
  const keep = await page.evaluate(() => { const g = window.__game, c = g.car, o = window.__o, x = (o[0] + o[2]) / 2, key = window.__L.key; window.__heal(); g.spawnAt(x, o[1] - 30, 0); window.__run(3); c.vx = 0; c.vz = 60; c.speed = 60;
    for (let i = 0; i < 90; i++) { window.__run(1); if (c.z > o[1] - 1 || Math.abs(c.speed) < 1) break; } window.__run(120); window.__heal(); while (g.App.mode !== 'play') { g.key('Escape', true); g.key('Escape', false); window.__run(2); }
    const ch = window.__L.ch; g.Chunks.group.remove(ch.group); g.Chunks.map.delete(ch.key); g.Chunks.dirty = true; g.loadAround(x, o[1], 30); const L2 = g.Ruin.lotAt(key);
    const saved = JSON.parse(localStorage.getItem('island-rush-v1')).ruin; return { fresh: L2 !== window.__L, down: L2 && !!L2.rec.down, top: L2 && window.__top(L2), pile: L2 && !!L2.rub, saved: !!(saved && saved.lots[key]) }; });
  console.log(JSON.stringify(keep));
  ok(keep.fresh && keep.down && keep.top < 1.2 && keep.pile, 'a ruin is still a ruin when its chunk is built again');
  ok(keep.saved, 'and it is in the save');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
