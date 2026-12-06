/* The dance clubs are gone. Every town still has its venue (the pub / range / fair / putting / curling / tackle shop / pool hall), but the dance
   club that stood on the next lot is gone and an ordinary building stands there; no club interiors, no dance or show game, no club markers.
   usage: node tests/noclubs.js */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 480, height: 300 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const r = await page.evaluate(() => { const g = window.__game, V = g.Ven; g.App.start(); window.requestAnimationFrame = () => 0; let now = performance.now(); g.frame(now += 33);
    const names = V.all.map((S) => S.D.name), clubs = V.all.filter((S) => S.club).length, games = Object.keys(V.games).sort().join(',');
    /* the lot next to each venue: a building stands there (the old club lot was the next half of the same block) */
    let built = 0; for (const S of V.sites) { const sh = (S.T.cell - 14) / 2, x = S.lx0 + sh + S.ls / 2, z = S.lz0 + S.ls / 2; g.spawnAt(x, z - 40, 0); g.loadAround(x, z, 3); for (let k = 0; k < 30; k++) g.frame(now += 33); let hit = 0; for (let dx = -6; dx <= 6; dx += 3) for (let dz = -6; dz <= 6; dz += 3) if (g.solidHit(x + dx, S.y + 2, z + dz, 0.2)) hit++; if (hit) built++; }
    const ints = (g.Bld && g.Bld.fixed ? g.Bld.fixed : []).filter((L) => L.kind === 'club').length;
    return { n: V.all.length, sites: V.sites.length, names, clubs, games, built, ints }; });
  console.log(JSON.stringify(r));
  ok(r.n === r.sites && r.clubs === 0 && !r.names.some((n) => /Siren|Mirage|Barn Burner|Flamingo|Neon Heron|Zenith|Snowdrift/.test(n)), 'no dance clubs: ' + r.n + ' venues (' + r.names.join(', ') + ')');
  ok(!/dance|show/.test(r.games), 'no dance or show game (' + r.games + ')');
  ok(r.built === r.sites, 'an ordinary building stands where each club was (' + r.built + ' of ' + r.sites + ')');
  ok(r.ints === 0, 'no club interiors');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
