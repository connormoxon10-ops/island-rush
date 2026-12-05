/* Skydiving, wingsuits and base jumps.
   - the Drop Zone at the airfield: the beam and prompt; E takes you up to 1,300 m (first jump free)
   - freefall reaches a terminal speed of about 200 km/h; W (head-down) goes faster and moves you across the ground
   - the wingsuit glides better than 2 to 1
   - Space opens the canopy: it slows you to a gentle sink with forward speed; A/D turn it
   - a flared landing near the target is a stand-up landing and pays for the distance to the bullseye
   - bailing out of a plane in flight puts you in freefall (the plane goes back to its stand)
   - walking off the Solana Gateway's deck is a base jump
   - no parachute: the ground kills you; into the sea under a canopy you swim ashore
   usage: node tests/para.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 5000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.evaluate(() => { const g = window.__game; g.renderNow(); }); await page.screenshot({ path: path.join(OUT, 'para_' + n + '.jpg'), quality: 85 }); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 14;
    window.__sec = (s) => window.__run(Math.round(s / 0.033)); });
  /* the drop zone */
  const dz = await page.evaluate(async () => { const g = window.__game, P = g.Para; window.__run(5); const D = P.dz; if (!D) return { none: true }; g.spawnAt(D.x + 5, D.z + 3, 0); g.loadAround(D.x, D.z, 6); window.__run(10);
    const near = P.near, pr = document.getElementById('prompt') ? document.getElementById('prompt').textContent : '', m0 = g.save.money; g.key('KeyE', true); g.key('KeyE', false);
    await new Promise((r) => setTimeout(r, 1100)); window.__run(3); return { near, pr, on: P.on, agl: Math.round(P.p ? P.p.agl : 0), fee: m0 - g.save.money, mode: P.mode }; });
  console.log(JSON.stringify(dz));
  ok(dz.near && /Drop Zone/.test(dz.pr), 'the Drop Zone at the airfield: "' + dz.pr + '"');
  ok(dz.on && dz.agl > 1150 && dz.agl < 1450 && dz.fee === 0 && dz.mode === 'free', 'E takes you up: freefall from ' + dz.agl + ' m, first jump free');
  /* freefall: terminal speed */
  const ff = await page.evaluate(() => { const g = window.__game, P = g.Para; window.__sec(12); const a = { vy: -P.p.vy, hv: Math.hypot(P.p.vx, P.p.vz) }; g.key('KeyW', true); window.__sec(5); const b = { vy: -P.p.vy, hv: Math.hypot(P.p.vx, P.p.vz) }; g.key('KeyW', false); window.__sec(1); return { a, b, agl: Math.round(P.p.agl) }; });
  console.log(JSON.stringify(ff));
  ok(ff.a.vy > 50 && ff.a.vy < 58, 'freefall settles at a terminal ' + Math.round(ff.a.vy * 3.6) + ' km/h');
  ok(ff.b.vy > 64 && ff.b.hv > 15, 'W: head-down, faster (' + Math.round(ff.b.vy * 3.6) + ' km/h) and tracking across the ground at ' + Math.round(ff.b.hv * 3.6) + ' km/h');
  await pic('freefall');
  /* wingsuit */
  const ws = await page.evaluate(() => { const g = window.__game, P = g.Para; g.key('KeyE', true); g.key('KeyE', false); window.__sec(7); return { mode: P.mode, glide: +(Math.hypot(P.p.vx, P.p.vz) / Math.max(0.1, -P.p.vy)).toFixed(2), hv: Math.round(Math.hypot(P.p.vx, P.p.vz) * 3.6), agl: Math.round(P.p.agl) }; });
  console.log(JSON.stringify(ws));
  ok(ws.mode === 'wing' && ws.glide > 2.0, 'E spreads the wingsuit: gliding ' + ws.glide + ' to 1 at ' + ws.hv + ' km/h');
  await pic('wingsuit');
  /* the canopy */
  const cp = await page.evaluate(() => { const g = window.__game, P = g.Para; g.key('Space', true); g.key('Space', false); window.__sec(0.5); const op = P.open; window.__sec(4.5); const a = { vy: -P.p.vy, hv: Math.hypot(P.p.vx, P.p.vz), y0: P.p.yaw };
    g.key('KeyD', true); window.__sec(2); g.key('KeyD', false); const turned = P.p.yaw - a.y0; window.__sec(1); return { mode: P.mode, op: +op.toFixed(2), vy: +a.vy.toFixed(1), hv: +a.hv.toFixed(1), turned: +turned.toFixed(2), agl: Math.round(P.p.agl) }; });
  console.log(JSON.stringify(cp));
  ok(cp.mode === 'canopy' && cp.op < 0.5 && cp.vy > 4 && cp.vy < 9 && cp.hv > 9, 'Space opens the canopy: it inflates, then sinks ' + cp.vy + ' m/s with ' + cp.hv + ' m/s forward');
  ok(cp.turned > 0.8, 'A/D pull the toggles: a ' + Math.round(cp.turned * 57.3) + '° turn in two seconds');
  await pic('canopy');
  /* fly it down onto the target and flare */
  const ld = await page.evaluate(() => { const g = window.__game, P = g.Para, D = P.dz, p = P.p; let n = 0;
    /* (a test pilot: put the canopy 120 m up and upwind of the target, heading for it, then steer for it and flare at 4 m) */
    const back = 120 / 7 * 13; p.yaw = 0.6; p.x = D.x - Math.sin(0.6) * back; p.z = D.z - Math.cos(0.6) * back; p.y = D.h + 120; p.vx = Math.sin(0.6) * 13; p.vz = Math.cos(0.6) * 13; p.vy = -7; g.loadAround(D.x, D.z, 8);
    while (P.on && n++ < 1200) { const want = Math.atan2(D.x - p.x, D.z - p.z), d = ((want - p.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      g.key('KeyA', d < -0.05 && p.agl > 8); g.key('KeyD', d > 0.05 && p.agl > 8); g.key('KeyS', p.agl < 3.4); window.__run(1); }
    g.key('KeyS', false); g.key('KeyA', false); g.key('KeyD', false); window.__run(20); const L = P.last; return { on: P.on, how: L && L.how, why: L && L.why, vs: L && L.vs, hv: L && L.hv, d: L ? +Math.hypot(L.x - D.x, L.z - D.z).toFixed(1) : -1, foot: g.Foot.on, banner: (document.querySelector('#banner') || {}).textContent || '' }; });
  console.log(JSON.stringify(ld));
  ok(!ld.on && ld.foot && ld.how === 'stand', 'a flared landing: ' + ld.why + ', on your feet');
  ok(ld.d < 40, 'near the target (' + ld.d + ' m), paid by the distance');
  await pic('landed');
  /* bailing out of a plane */
  const bail = await page.evaluate(() => { const g = window.__game, F = g.Fly, P0 = F.planes.find((q) => !q.spec.blimp) || F.planes[0]; if (!P0) return { none: true };
    g.Foot.x = P0.x + 3; g.Foot.z = P0.z; F.board(P0); const P = F.p; if (!P) return { boarded: false };
    P.y += 500; P.gnd = false; P.agl = 500; P.vx = 40; P.vz = 0; P.vy = 0; window.__run(2); P.y = Math.max(P.y, g.terrainHeight(P.x, P.z) + 500); P.gnd = false; P.agl = 500;
    g.key('KeyF', true); g.key('KeyF', false); window.__run(2); const r = { on: g.Para.on, fly: F.on, how: g.Para.how, hv: Math.round(Math.hypot(g.Para.p.vx, g.Para.p.vz)), home: Math.round(Math.hypot(P0.x - P0.home.x, P0.z - P0.home.z)) };
    g.key('Space', true); g.key('Space', false); window.__sec(3); return r; });
  console.log(JSON.stringify(bail));
  ok(bail.on && !bail.fly && bail.how === 'bail' && bail.hv > 25 && bail.home < 2, 'F in a plane 500 m up: you jump, carrying its speed (' + bail.hv + ' m/s), and the plane goes back to its stand');
  /* a base jump off the bridge */
  const base = await page.evaluate(() => { const g = window.__game, P = g.Para, B = g.Bridge, q = {}; if (P.on) { P.p.y = P.p.y; } window.__sec(0.1);
    if (P.on) { P.finish(P.p.x, g.terrainHeight(P.p.x, P.p.z), P.p.z, 'stand', 'test'); } window.__run(5);
    g.roadPoint(B.r, (B.s0 + B.s1) / 2 - 200, q); const nx = -q.tz, nz = q.tx; g.loadAround(q.x, q.z, 6); const F = g.Foot; F.x = q.x + nx * 7; F.z = q.z + nz * 7; F.y = q.h; F.state = 'walk'; F.air = false; F.vx = F.vz = F.vy = 0; F.yaw = Math.atan2(nx, nz); window.__run(3);
    g.key('KeyW', true); let n = 0; while (!P.on && n++ < 200) { window.__run(1); if (n === 40) { g.key('Space', true); window.__run(2); g.key('Space', false); } } g.key('KeyW', false); const r = { on: P.on, how: P.how, deck: Math.round(q.h), agl: P.on ? Math.round(P.p.agl) : -1 };
    g.key('Space', true); g.key('Space', false); let k = 0; while (P.on && k++ < 1500) window.__run(1); window.__run(10); r.land = P.last && P.last.how; r.why = P.last && P.last.why; r.foot = g.Foot.on; r.wx = g.Foot.x; r.water = (() => { const o = {}; g.groundAt ? 0 : 0; return 0; })(); return r; });
  console.log(JSON.stringify(base));
  ok(base.on && base.how === 'base' && base.agl > 25, 'a jump over the parapet of the Solana Gateway (' + base.deck + ' m up): a base jump');
  ok(base.land === 'swim' && base.foot, 'into the sea under the canopy: ' + base.why);
  /* no parachute */
  const splat = await page.evaluate(() => { const g = window.__game, P = g.Para, D = P.dz; g.Vit.hp = 100; P.start(D.x + 60, D.h + 300, D.z + 60, 0, 0, 0, 0, 'test'); let n = 0; while (P.on && n++ < 1500) window.__run(1); window.__run(5); return { how: P.last && P.last.how, why: P.last && P.last.why, dead: g.Vit.dead }; });
  console.log(JSON.stringify(splat));
  ok(splat.how === 'dead' && splat.dead, 'no parachute: ' + splat.why + ' · WASTED');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
