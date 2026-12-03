/* Seasons. Winter: snow on the temperate hills and down to the sea in the north, snowy pines, bare brown oaks, rain turned to snow, the
   Winter Rally Cup; switching to autumn rebuilds the world with gold and red oaks and straw grass; spring puts blossom on some trees; the warm
   south does not change. Summer: the Beach Festival on the sand at Cape Harlow, its sprint, and fireworks after dark. Auto follows the date.
   usage: node tests/seasons.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); }; const logs = [];
  const open = async (season) => {
    const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.addInitScript((s) => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ set: { quality: 'med', traffic: 'off', peds: 'off', cycle: 0, season: s } })); } catch (e) { /* ignore */ } }, season);
    await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
    await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
    await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 13; });
    return page;
  };
  const shot = async (page, n, src) => { if (!OUT) return; const u = await page.evaluate((s) => { const g = window.__game; window.__now += 33; g.frame(window.__now); const v = (0, eval)(s)(g); const cam = g.camera; cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }, src); fs.writeFileSync(path.join(OUT, 'season_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  /* the colour Season.ground gives a flat temperate hillside, a northern field and a desert flat */
  const ground = (page) => page.evaluate(() => { const g = window.__game, S = g.Season, C = g.THREE_.Color, out = {};
    const at = (ti, h) => { const T = g.towns[ti], c = new C(0.3, 0.5, 0.2); S.ground(T.cx + 400, T.cz + 400, h, 0.05, c, 0); return [+c.r.toFixed(2), +c.g.toFixed(2), +c.b.toFixed(2)]; };
    out.hill = at(6, 70); out.north = at(11, 10); out.desert = at(1, 70); return out; });

  /* ---- winter ---- */
  let p = await open('winter');
  const w = await page_eval(p, () => { const g = window.__game, S = g.Season, T = g.towns[6], out = { kind: S.kind };
    const cp = (t) => (t ? Object.assign({}, t) : t), oak = cp(S.tree('oak', T.cx + 300, 40, T.cz + 300)), pine = cp(S.tree('pine', g.towns[11].cx + 300, 20, g.towns[11].cz + 300)), palm = cp(S.tree('palm', g.towns[3].cx + 200, 5, g.towns[3].cz + 200));   /* (it hands back one shared object) */
    out.oak = [oak.r, oak.g, oak.b].map((v) => +v.toFixed(2)); out.pine = pine.kind; out.palm = [palm.kind, palm.r]; out.grassNorth = S.tree('grass', g.towns[11].cx + 300, 40, g.towns[11].cz + 300);
    out.rally = (g.missions.find((m) => m.id === 'sw1') || {}).title || null; out.fest = !!S.fest;
    const A = { rainA: 0.8, snowA: 0, rain: 0.8, snow: 0 }; g.Pl.x = T.cx; g.Pl.z = T.cz; S.wx(A); out.snowFromRain = +A.snowA.toFixed(2); out.rainLeft = +A.rainA.toFixed(2); return out; });
  const wg = await ground(p);
  console.log(JSON.stringify(w), JSON.stringify(wg));
  ok(w.kind === 'winter', 'the season can be set to winter');
  ok(wg.hill[0] > 0.8 && wg.hill[2] > 0.8, 'snow on the temperate hills (' + wg.hill + ')');
  ok(wg.north[0] > 0.8, 'snow down to the low ground in the north (' + wg.north + ')');
  ok(wg.desert[0] < 0.4, 'the desert is untouched (' + wg.desert + ')');
  ok(w.pine === 'snowpine' && w.oak[0] < 0.9 && w.grassNorth === null, 'pines carry snow, oaks are bare and brown, grass is buried in the north');
  ok(w.palm[0] === 'palm' && w.palm[1] === 1, 'the tropical palms are as they were');
  ok(w.snowFromRain > 0.6 && w.rainLeft < 0.2, 'rain falls as snow in a temperate winter');
  ok(w.rally && /Winter Rally Cup/.test(w.rally), 'the seasonal event: ' + w.rally);
  await p.evaluate(() => { const g = window.__game, T = g.towns[0], Q = {}; g.findNearestRoadPoint(T.cx + 300, T.cz + 200, Q); g.loadAround(Q.x, Q.z, 30); g.spawnAt(Q.x, Q.z, 0); window.__run(30); });
  await shot(p, 'winter_harbour', '(g) => { const c = g.car; return [c.x, c.y + 40, c.z - 60, c.x, c.y, c.z + 120]; }');
  await p.evaluate(() => { const g = window.__game, T = g.towns[11], Q = {}; g.findNearestRoadPoint(T.cx + 200, T.cz + 200, Q); g.loadAround(Q.x, Q.z, 30); g.spawnAt(Q.x, Q.z, 0); window.__run(30); });
  await shot(p, 'winter_north', '(g) => { const c = g.car; return [c.x, c.y + 25, c.z - 40, c.x, c.y, c.z + 100]; }');
  /* ---- switch to autumn ---- */
  const au = await page_eval(p, () => { const g = window.__game, S = g.Season; g.save.set.season = 'autumn'; g.App.onSetting('season'); window.__run(20); const T = g.towns[5], n = { autumn: 0, oak: 0 };
    for (let i = 0; i < 200; i++) { const t = S.tree('oak', T.cx + (i % 20) * 31, 30, T.cz + Math.floor(i / 20) * 37); n[t.kind === 'autumn' ? 'autumn' : 'oak']++; } return { kind: S.kind, n, chunks: g.Chunks.map.size }; });
  const ag = await ground(p);
  console.log(JSON.stringify(au), JSON.stringify(ag));
  ok(au.kind === 'autumn' && au.chunks > 10, 'switching to autumn rebuilds the world round you (' + au.chunks + ' pieces)');
  ok(au.n.autumn > 120, 'most oaks turn gold and red (' + au.n.autumn + ' of 200)');
  ok(ag.hill[0] > 0.4 && ag.hill[2] < 0.3, 'the grass goes to straw (' + ag.hill + ')');
  await p.evaluate(() => { const g = window.__game, T = g.towns[5], Q = {}; g.findNearestRoadPoint(T.cx + 300, T.cz + 300, Q); g.loadAround(Q.x, Q.z, 30); g.spawnAt(Q.x, Q.z, 0); window.__run(30); });
  await shot(p, 'autumn_lakes', '(g) => { const c = g.car; return [c.x, c.y + 18, c.z - 30, c.x, c.y, c.z + 80]; }');
  const sp = await page_eval(p, () => { const g = window.__game, S = g.Season; g.save.set.season = 'spring'; g.App.onSetting('season'); window.__run(10); const T = g.towns[2]; let bl = 0; for (let i = 0; i < 200; i++) { const t = S.tree('oak', T.cx + (i % 20) * 31, 30, T.cz + Math.floor(i / 20) * 37); if (t.r > 1.3) bl++; } return { kind: S.kind, bl }; });
  ok(sp.kind === 'spring' && sp.bl > 20 && sp.bl < 100, 'spring: blossom on some of the trees (' + sp.bl + ' of 200)');
  await p.close();

  /* ---- summer: the festival ---- */
  p = await open('summer');
  const su = await page_eval(p, () => { const g = window.__game, S = g.Season, F = S.fest; return { kind: S.kind, fest: !!F, at: F ? [Math.round(F.x), Math.round(F.z), +F.h.toFixed(1)] : null, sprint: (g.missions.find((m) => m.id === 'ss1') || {}).title || null, rally: !!g.missions.find((m) => m.id === 'sw1') }; });
  console.log(JSON.stringify(su));
  ok(su.fest && su.at[2] > 0.5 && su.at[2] < 3, 'summer: the Beach Festival is set up on the sand at Cape Harlow (' + su.at + ')');
  ok(su.sprint && !su.rally, 'its event: ' + su.sprint + ' (and no winter rally)');
  const fw = await page_eval(p, () => { const g = window.__game, F = g.Season.fest; g.App.tod = 22; const Q = {}; g.findNearestRoadPoint(F.x, F.z, Q); g.loadAround(Q.x, Q.z, 30); g.spawnAt(Q.x, Q.z, 0); window.__run(30 * 5); const P = g.Part.spark; let live = 0; for (let i = 0; i < P.n; i++) if (P.life[i] > 0) live++; return { live, rockets: g.Season.fw.length }; });
  ok(fw.live > 20, 'fireworks over the festival after dark (' + fw.live + ' sparks alight)');
  await shot(p, 'festival_night', '(g) => { const F = g.Season.fest, s = Math.sin(F.yaw), c = Math.cos(F.yaw); return [F.x + s * 26 + c * 8, F.h + 6, F.z + c * 26 - s * 8, F.x - s * 6, F.h + 8, F.z - c * 6]; }');
  await p.evaluate(() => { const g = window.__game; g.App.tod = 16; window.__run(5); });
  await shot(p, 'festival_day', '(g) => { const F = g.Season.fest, s = Math.sin(F.yaw), c = Math.cos(F.yaw); return [F.x + s * 22 + c * 10, F.h + 5, F.z + c * 22 - s * 10, F.x - s * 4, F.h + 3, F.z - c * 4]; }');
  const auto = await page_eval(p, () => { const g = window.__game; g.save.set.season = 'auto'; const m = new Date().getMonth(); return { pick: g.Season.pick(), m }; });
  ok(auto.pick === (auto.m === 11 || auto.m < 2 ? 'winter' : auto.m < 5 ? 'spring' : auto.m < 8 ? 'summer' : 'autumn'), 'Auto follows today\'s date (' + auto.pick + ')');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
  async function page_eval(pg, fn) { return pg.evaluate(fn); }
})();
