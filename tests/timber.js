/* Trees shatter on Rumble Rock (and only there): a car closing on a trunk fast enough breaks it (logs, splinters, leaves; a stump left; the car carries on, slower);
   too slow and it is still a wall; a big tree needs more speed than a small one; broken trees stay broken when their chunk is rebuilt.
   usage: node tests/timber.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); g.save.set.dev = true; g.Dev.god = true;   /* (so the rams never put the driver in hospital) */ window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 13; g.Cam.view = 2;
    /* a lone tree out in the country: a recorded tree with open ground 30 m behind it along some line */
    window.__pick = (rmin, rmax, off) => { const g = window.__game, T = g.Chunks; let best = null;
      for (const ch of [...T.map.values()]) for (const r of ch.trees || []) {
        if (r.dead || !r.mw || r.r < rmin || r.r > rmax || g.Rumble.on(r.x, r.z) === !!off) continue; const crowd = ch.trees.some((o) => o !== r && Math.hypot(o.x - r.x, o.z - r.z) < 9); if (crowd) continue; best = r; break; }
      return best; };
    /* set the car 25 m from the tree, aimed at it, at speed v; drive 2.5 s; report */
    window.__ram = (r, v, side) => { const g = window.__game, c = g.car; let a = side || 0, ok = false;
      for (let tries = 0; tries < 16 && !ok; tries++, a += Math.PI / 8) { const x = r.x - Math.sin(a) * 25, z = r.z - Math.cos(a) * 25; ok = true; for (let d = 3; d < 22; d += 1.5) { const px = r.x - Math.sin(a) * d, pz = r.z - Math.cos(a) * d; if (g.solidHit && g.solidHit(px, g.terrainHeight(px, pz) + 1, pz, 1.4)) { ok = false; break; } } if (ok) { g.spawnAt(x, z, a); } }
      a -= Math.PI / 8; const T = g.Chunks; for (const ch of T.map.values()) { for (const o of ch.cols.c) { if (o === r.col) continue; const t = Math.sin(a) * (r.x - o[0]) + Math.cos(a) * (r.z - o[1]), l = Math.abs(Math.cos(a) * (r.x - o[0]) - Math.sin(a) * (r.z - o[1])); if (t > -4 && t < 30 && l < 4) o[4] = o[3] - 50; } for (const o of ch.cols.b) { const cx = (o[0] + o[2]) / 2, cz = (o[1] + o[3]) / 2, t = Math.sin(a) * (r.x - cx) + Math.cos(a) * (r.z - cz), l = Math.abs(Math.cos(a) * (r.x - cx) - Math.sin(a) * (r.z - cz)); if (t > -4 && t < 30 && l < 8) o[4] = o[5] - 50; } }   /* (clear anything else in the way, so this is about the tree) */
      g.spawnAt(r.x - Math.sin(a) * 12, r.z - Math.cos(a) * 12, a); c.vx = Math.sin(a) * v; c.vz = Math.cos(a) * v; c.speed = v; let minD = 99;
      for (let i = 0; i < 70; i++) { window.__run(1); minD = Math.min(minD, Math.hypot(c.x - r.x, c.z - r.z)); }
      return { dead: r.dead, minD: +minD.toFixed(1), speed: +Math.abs(c.speed).toFixed(1), past: Math.sin(a) * (c.x - r.x) + Math.cos(a) * (c.z - r.z) > 2 }; };
  });
  /* trees only shatter on Rumble Rock: first one on the main island, which must stay a wall */
  const main = await page.evaluate(() => { const r = window.__pick(0.15, 0.6, true); if (!r) return null; const o = window.__ram(r, 24); return Object.assign(o, { r: r.r }); });
  console.log(JSON.stringify(main)); ok(main && !main.dead && !main.past, 'off Rumble Rock a tree is a wall even at 86 km/h');
  /* then go to the island (the rest of the test is there) */
  await page.evaluate(() => { const g = window.__game, RU = g.RUMBLE; g.spawnAt(RU.X - 200, RU.Z + 300, 0); for (let i = 0; i < 6; i++) { g.loadAround && g.loadAround(g.car.x, g.car.z, true); window.__run(10); } });
  const info = await page.evaluate(() => { const g = window.__game, T = g.Chunks; let n = 0, ok = 0, empty = 0; for (const ch of T.map.values()) for (const r of ch.trees || []) if (r.w1 === r.w0) empty++;  for (const ch of [...T.map.values()]) for (const r of ch.trees || []) { n++; if (r.mw && r.col && r.col.tr === r) ok++; } return { n, ok, empty }; });
  console.log(JSON.stringify(info)); ok(info.n > 50 && info.ok / info.n > 0.95, 'the chunks record their trees and where they were baked (' + info.ok + ' of ' + info.n + ')');
  /* slow: a wall */
  const slow = await page.evaluate(() => { const r = window.__pick(0.15, 0.6); if (!r) return null; const o = window.__ram(r, 6); return Object.assign(o, { r: r.r }); });
  console.log(JSON.stringify(slow)); ok(slow && !slow.dead && !slow.past, 'at 22 km/h a tree is still a wall (trunk ' + (slow && slow.r.toFixed(2)) + ' m)');
  /* fast: it shatters */
  const fast = await page.evaluate(() => { const g = window.__game, r = window.__pick(0.15, 0.6); if (!r) return null; const top0 = r.col[4], before = g.Timber.smashed, wn = r.w1 - r.w0, fn = r.f1 - r.f0, kind = r.kind;
    const o = window.__ram(r, 24); const A = r.mw.geometry.attributes.position.array; let hi = -1e9; for (let i = r.w0; i < r.w1; i++) hi = Math.max(hi, A[i * 3 + 1]);
    let leafHi = -1e9; if (r.mf) { const F = r.mf.geometry.attributes.position.array; for (let i = r.f0; i < r.f1; i++) leafHi = Math.max(leafHi, F[i * 3 + 1]); }
    const P = g.Timber.P; return Object.assign(o, { r: r.r, top0: +top0.toFixed(1), stump: +(hi - r.y).toFixed(2), leafUp: +(leafHi - r.y).toFixed(2), logs: P[0].filter((p) => p.live).length, spl: P[1].filter((p) => p.live).length, leaves: P[2].filter((p) => p.live).length, n: g.Timber.smashed - before, wn, fn, kind, key: r.key, x: r.x, z: r.z }); });
  console.log(JSON.stringify(fast));
  ok(fast && fast.dead && fast.past && fast.speed > 12, 'at 86 km/h it shatters and the car carries on (' + (fast && fast.speed) + ' m/s after)');
  ok(fast && fast.stump < 0.4 && fast.leafUp < 0 && fast.logs >= 1 && fast.spl > 10 && (fast.leaves > 4 || fast.fn === 0), 'a stump is left (' + (fast && fast.stump) + ' m); logs, splinters and leaves fly (' + (fast && [fast.logs, fast.spl, fast.leaves].join(' / ')) + ')');
  if (OUT) { const r2 = await page.evaluate(() => window.__pick(0.25, 0.6)); await page.evaluate(() => { const g = window.__game, r = window.__pick(0.25, 0.6); g.Cam.view = 2; window.__ram2 = r; const c = g.car; let a = 0.3; g.spawnAt(r.x - Math.sin(a) * 12, r.z - Math.cos(a) * 12, a); c.vx = Math.sin(a) * 25; c.vz = Math.cos(a) * 25; c.speed = 25; for (let i = 0; i < 60 && !r.dead; i++) window.__run(1); window.__run(4); });
    await page.screenshot({ path: path.join(OUT, 'timber_smash.jpg'), quality: 85 }); }
  /* a big tree needs more */
  const big = await page.evaluate(() => { const r = window.__pick(0.65, 3); if (!r) return { none: true }; const a = window.__ram(r, 13); const b = r.dead ? null : window.__ram(r, 26); return { r: +r.r.toFixed(2), at13: a.dead, at26: r.dead }; });
  console.log(JSON.stringify(big)); ok(big.none || (!big.at13 && big.at26), 'a big trunk (' + big.r + ' m) holds at 47 km/h but breaks at 94');
  /* debris settles and goes */
  const gone = await page.evaluate(() => { const g = window.__game, L = g.Rumble.megas[0].land; g.spawnAt(L.x + L.ux * 80, L.z + L.uz * 80, 0); window.__run(260);   /* (parked on the clear landing deck) */ const P = window.__game.Timber.P; const n = P.reduce((s, L) => s + L.filter((p) => p.live).length, 0); return n; });
  ok(gone === 0, 'the debris settles and is cleared away after a few seconds');
  /* rebuilt chunk: still broken */
  const re = await page.evaluate((f) => { const g = window.__game; g.spawnAt(f.x + 5000, f.z + 5000, 0); window.__run(30); g.spawnAt(f.x - 30, f.z - 30, 0.7); window.__run(30);
    const T = g.Chunks; for (const ch of [...T.map.values()]) for (const r of ch.trees || []) if (r.key === f.key) return { back: true }; return { back: false }; }, fast);
  ok(!re.back, 'it stays broken when its chunk is rebuilt');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
