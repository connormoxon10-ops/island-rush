/* Diving. Six wreck sites off the coast with buoys; stopping a boat over one and pressing E goes over the side; under water the light and fog
   change, you swim, the wreck is there with coral and weed, fish school about; the chest and the pearls are collected once each and paid for;
   the air runs out and you are hauled back aboard; E at the boat climbs out; too shallow or still moving and you cannot dive.
   usage: node tests/dive.js ; env OUT=dir for pictures */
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
  const pic = async (n, setup) => { if (!OUT) return; const u = await page.evaluate((s) => { const g = window.__game; if (s) (0, eval)(s)(g); window.__now += 33; g.frame(window.__now); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }, setup || ''); fs.writeFileSync(path.join(OUT, 'dive_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 12.5; });

  const set = await page.evaluate(() => { const g = window.__game, D = g.Dive, Bt = g.Boat; const S = D.findSites(); const P = Bt.boats[0]; if (!P) return { noBoat: true };
    g.Foot.on = true; g.Foot.x = P.x + 2; g.Foot.z = P.z; Bt.board(P); window.__run(3);
    /* too shallow at the marina */
    const m0 = D.can(); const s = S[0]; P.x = s.x + 6; P.z = s.z + 4; P.vx = P.vz = 0; P.speed = 0; window.__run(10);
    return { n: S.length, depths: S.map((q) => Math.round(q.h)), names: S.map((q) => q.name), shallow: m0, buoys: D.bg ? D.bg.children.length : 0, can: D.can() }; });
  console.log(JSON.stringify(set));
  ok(set.n === 6 && set.depths.every((h) => h <= -9 && h >= -25), 'six wreck sites in 9 to 24 m of water: ' + set.names.join(', '));
  ok(set.buoys === 6, 'an orange buoy over each');
  ok(set.shallow === false && set.can === true, 'no diving from the marina shallows; over a wreck, stopped, you can');
  await pic('buoy', '(g) => { const P = g.Boat.p, s = g.Dive.sites[0], c = g.camera; window.__now += 33; g.frame(window.__now); }');
  const go = await page.evaluate(() => { const g = window.__game, D = g.Dive, out = {}; const fog0 = g.scene.fog.density; g.key('KeyE', true); g.key('KeyE', false); window.__run(5); out.mode = g.App.mode; out.fog = +(g.scene.fog.density / fog0).toFixed(1); const fc = g.scene.fog.color; out.blue = fc.b > fc.r * 1.5;
    const p0 = [D.x, D.y, D.z]; D.pitch = -0.6; g.key('KeyW', true); window.__run(60); g.key('KeyW', false); out.swum = +Math.hypot(D.x - p0[0], D.z - p0[2]).toFixed(1); out.down = +(p0[1] - D.y).toFixed(1);
    g.key('Space', true); window.__run(45); g.key('Space', false); out.up = +(D.y - (p0[1] - out.down)).toFixed(1); out.fish = D.fish ? D.fish.m.count : 0; out.wreck = !!D.grp; return out; });
  console.log(JSON.stringify(go));
  ok(go.mode === 'dive', 'E goes over the side');
  ok(go.fog > 5 && go.blue, 'under water the light turns blue-green and thick (fog x' + go.fog + ')');
  ok(go.swum > 2 && go.down > 0.5 && go.up > 0.3, 'swimming: forward and down where you look (' + go.swum + ' m, ' + go.down + ' m down), Space rises');
  ok(go.fish > 30 && go.wreck, 'fish school about (' + go.fish + '), and the wreck is there');
  await pic('wreck', '(g) => { const D = g.Dive, s = D.sites[0]; D.x = s.x - Math.sin(s.yaw) * 16 + Math.cos(s.yaw) * 6; D.z = s.z - Math.cos(s.yaw) * 16 - Math.sin(s.yaw) * 6; D.y = s.h + 5; D.yaw = Math.atan2(s.x - D.x, s.z - D.z) + Math.PI; D.pitch = -0.25; }');
  const take = await page.evaluate(() => { const g = window.__game, D = g.Dive, out = {}; const m0 = g.save.money, items = D.items.slice(); out.items = items.map((i) => i.kind); const ch = items.find((i) => i.kind === 'chest'), pe = items.find((i) => i.kind === 'pearl');
    window.__chest = ch && { x: ch.x, y: ch.y, z: ch.z };
    if (ch) { D.x = ch.x; D.y = ch.y + 0.5; D.z = ch.z; window.__run(2); } if (pe) { D.x = pe.x; D.y = pe.y + 0.3; D.z = pe.z; window.__run(2); }
    out.paid = g.save.money - m0; out.val = (ch ? ch.val : 0) + (pe ? pe.val : 0); out.found = Object.keys(g.save.dive.found).length; out.left = D.items.length; return out; });
  console.log(JSON.stringify(take));
  ok(take.items.includes('chest') && take.items.filter((k) => k === 'pearl').length >= 4, 'a chest and pearls to find (' + take.items.length + ')');
  ok(take.paid === take.val && take.found === 2 && take.left === take.items.length - 2, 'swimming into the chest and a pearl collects them: ' + take.paid);
  const air = await page.evaluate(() => { const g = window.__game, D = g.Dive; D.o2 = 0.15; window.__run(3); const warned = D.warned; D.o2 = 0.0001; window.__run(3); return { warned, mode: g.App.mode, boat: g.Boat.on }; });
  console.log(JSON.stringify(air));
  ok(air.warned && air.mode === 'play' && air.boat, 'the air runs low (warning), then out: hauled back aboard the boat');
  const again = await page.evaluate(() => { const g = window.__game, D = g.Dive; const c0 = Object.keys(g.save.dive.found).length; D.start(); window.__run(3); const still = D.items.filter((i) => i.kind === 'pearl').length; D.x = D.boat.x + 2; D.z = D.boat.z; D.y = -1; window.__run(2); g.key('KeyE', true); g.key('KeyE', false); window.__run(3); return { still, mode: g.App.mode, kept: c0 }; });
  console.log(JSON.stringify(again));
  ok(again.mode === 'play' && again.still >= 4, 'diving again: what you took is gone, the rest still there; E at the boat climbs aboard');
  const moving = await page.evaluate(() => { const g = window.__game, P = g.Boat.p; P.speed = 6; const can = g.Dive.can(); P.speed = 0; return can; });
  ok(moving === false, 'no diving from a moving boat');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
