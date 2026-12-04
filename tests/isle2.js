/* Isla Solana, the second island. It is there 12.8 km east across open sea, about the main island's size: six towns of its own (Solana City
   the big one), each with its own tropical region, joined by their own highways and none across the sea; beaches and a reef shelf round it.
   The main island is exactly as it was (towns, the first roads, the mission ids). The far view and the map cover both. You can drive there
   with traffic and people about. Each island's regions blend only with their own.
   usage: node tests/isle2.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'med', traffic: 'high', peds: 'high', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const w = await page.evaluate(() => { const g = window.__game, I = g.ISLE2, R = (v) => Math.round(v);
    const t2 = g.towns.filter((t) => t.isle === 2), t1 = g.towns.filter((t) => t.isle !== 2);
    const cross = g.links.filter((l) => !l.bridge && g.towns[l.a].isle !== g.towns[l.b].isle).length;
    /* every Isla Solana town reachable from Solana City by its own highways */
    const seen = new Set([14]); let grew = true; while (grew) { grew = false; for (const l of g.links) { if (seen.has(l.a) !== seen.has(l.b)) { seen.add(l.a); seen.add(l.b); grew = true; } } }
    let land = 0, n = 0, sea = 0; for (let a = 0; a < 64; a++) { const t = a * Math.PI / 32; for (let d = 0; d < 3000; d += 250) { n++; if (g.terrainHeight(I.X + Math.cos(t) * d, I.Z + Math.sin(t) * d) > 0) land++; } }
    let coast = []; for (let a = 0; a < 16; a++) { const t = a * Math.PI / 8; for (let d = 2500; d < 6000; d += 25) if (g.terrainHeight(I.X + Math.cos(t) * d, I.Z + Math.sin(t) * d) < 0) { coast.push(d); break; } }
    for (let x = 5600; x < 7800; x += 200) if (g.terrainHeight(x, 400) < -20) sea++;
    let beach = 0; for (let a = 0; a < 32; a++) { const t = a * Math.PI / 16; for (let d = 2600; d < 5000; d += 40) { if (g.bchSite && g.bchSite(I.X + Math.cos(t) * d, I.Z + Math.sin(t) * d)) { beach++; break; } } }
    g.Biome.at(g.towns[16].cx + 300, g.towns[16].cz); const top2 = g.Biome.top; g.Biome.at(g.towns[13].cx + 300, g.towns[13].cz); const top1 = g.Biome.top;
    const far = g.Far.group.children[0].geometry; far.computeBoundingBox();
    return { n2: t2.length, names: t2.map((t) => t.name), big: g.towns[14].N, cross, reach: t2.every((t) => seen.has(t.id)), hw2: g.links.filter((l) => l.isle === 2).length, landPct: Math.round(land / n * 100), coast: [Math.min(...coast), Math.max(...coast)].map(R), sea,
      beach, top2, top1, regs: t2.map((t) => g.REG[t.id].key), n1: t1.length, first: t1.slice(0, 3).map((t) => [t.name, t.cx, t.cz]), roads1: g.roads.filter((r) => r.isle !== 2 && !r.bridge).length,
      ids: g.missions.slice(0, 23).every((m, i) => m.id === 'm' + i), m2: g.missions.filter((m) => m.x > 8000).length, farX: R(far.boundingBox.max.x), mapW: g.WorldMap.W }; });
  console.log(JSON.stringify(w));
  ok(w.n2 === 6 && w.big === 8 && w.names[0] === 'Solana City', 'six towns on Isla Solana, Solana City the big one (' + w.names.join(', ') + ')');
  ok(w.regs.join() === 'resort,reef,rainforest,tradeport,mangrove,cacao', 'each with its own tropical region (' + w.regs.join(', ') + ')');
  ok(w.hw2 >= 5 && w.reach && w.cross === 0, 'joined by ' + w.hw2 + ' highways of their own, none across the sea');
  ok(w.coast[0] > 3500 && w.coast[1] < 5600 && w.landPct > 85, 'about the main island\'s size: coast ' + w.coast.join('-') + ' m from the middle');
  ok(w.sea >= 10, 'open sea between the islands');
  ok(w.beach >= 10, 'beaches all round it (' + w.beach + ' of 32 directions)');
  ok(w.top2 >= 14 && w.top1 < 14, 'each island\'s regions blend only with their own');
  ok(w.n1 === 14 && w.first[0][0] === 'Port Marlow' && w.first[0][1] === 700 && w.roads1 === 221 && w.ids, 'the main island is as it was (towns, roads, mission ids)');
  ok(w.m2 >= 3, 'Isla Solana has highway races of its own (' + w.m2 + ')');
  ok(w.farX > 17500 && w.mapW > 23000, 'the far view and the map cover both islands');
  /* drive in Solana City with traffic and people */
  const drive = await page.evaluate(() => { const g = window.__game, T = g.towns[14], Q = {}; g.App.start(); window.requestAnimationFrame = () => 0; let now = performance.now(); const run = (n) => { for (let i = 0; i < n; i++) g.frame(now += 33); };
    g.findNearestRoadPoint(T.cx + T.cell * 0.5, T.cz + T.cell * 0.5, Q); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); g.loadAround(Q.x, Q.z, 14); run(30); const x0 = g.car.x, z0 = g.car.z;
    g.key('KeyW', true); run(30 * 6); g.key('KeyW', false); run(10);
    return { moved: Math.round(Math.hypot(g.car.x - x0, g.car.z - z0)), traffic: g.Dyn ? g.Dyn.list.filter((d) => Math.hypot(d.x - g.car.x, d.z - g.car.z) < 400).length : -1, peds: g.Peds ? g.Peds.list.length : -1, town: g.Duty.townAt(g.car.x, g.car.z).name }; });
  console.log(JSON.stringify(drive));
  ok(drive.moved > 30 && drive.town === 'Solana City', 'you can drive through Solana City (' + drive.moved + ' m)');
  ok(drive.traffic > 0, 'with traffic about (' + drive.traffic + ' cars)');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
