/* The grappling hook.
   - on foot the crosshair shows; aimed at a tall building it turns green; B fires, the hook flies out and catches
   - held, the winch reels you up the wall; at the top you climb over the edge onto the roof
   - let go of B and the rope locks: you swing as a pendulum, never further from the anchor than the rope's length
   - Space lets go with a kick upward; B lets go and you fly on with your speed
   - a car can be hooked: it tows you along the road
   - aimed at the sky: nothing to hook
   - getting back in the car cuts the rope
   usage: node tests/grap.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; await page.screenshot({ path: path.join(OUT, 'grap_' + n + '.jpg'), quality: 85, timeout: 120000 }); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 14; window.__run(5); });
  /* find a tall building with open ground in front of it, and stand there facing it in third person */
  const set = await page.evaluate(() => { const g = window.__game, T = g.towns[0]; g.spawnAt(T.cx, T.cz, 0); g.loadAround(T.cx, T.cz, 12); window.__run(3); g.key('KeyF', true); g.key('KeyF', false); window.__run(5); g.Foot.tp = true;
    let best = null; for (const ch of g.Chunks.map ? g.Chunks.map.values() : []) for (const o of ch.cols.b) { const h = o[4] - o[5]; if (h < 14 || h > 32 || o[4] - g.terrainHeight((o[0] + o[2]) / 2, (o[1] + o[3]) / 2) < 14) continue;
      const cx = (o[0] + o[2]) / 2, cz = (o[1] + o[3]) / 2, d = Math.hypot(cx - T.cx, cz - T.cz); if (d > 400) continue;
      for (const [nx, nz, ex, ez] of [[1, 0, o[2], cz], [-1, 0, o[0], cz], [0, 1, cx, o[3]], [0, -1, cx, o[1]]]) { const px = ex + nx * 22, pz = ez + nz * 22; if (g.footBlockedAt ? g.footBlockedAt(px, pz) : false) continue; let clear = true; for (let k = 2; k < 22; k += 2) if (g.solidHit(ex + nx * k, g.terrainHeight(ex + nx * k, ez + nz * k) + 1.5, ez + nz * k, 0.4)) clear = false;
        if (clear && (!best || h > best.h)) best = { o, h, px, pz, yaw: Math.atan2(-nx, -nz), ex, ez }; } }
    if (!best) return { none: true }; const F = g.Foot; F.x = best.px; F.z = best.pz; F.y = g.terrainHeight(best.px, best.pz); F.yaw = F.body = best.yaw; F.pitch = 0.35; F.vx = F.vz = F.vy = 0; F.air = false; window.__run(10);
    window.__B = best; return { h: Math.round(best.h), top: Math.round(best.o[4]) }; });
  console.log(JSON.stringify(set));
  ok(!set.none, 'a ' + set.h + ' m building to climb');
  const aim = await page.evaluate(() => { const g = window.__game, F = g.Foot, B = window.__B; let n = 0;
    /* (aim for the top edge, as you would to get onto the roof: tilt up until the crosshair is just under the roofline) */
    for (let p = 0.2; p < 1.45; p += 0.03) { F.pitch = p; g.Grap.aimT = 0; window.__run(1); const a = g.Grap.aim; if (a && a.y > B.o[4] - 2.6) break; } const x = document.getElementById('grapX'); return { aim: !!g.Grap.aim, d: g.Grap.aim ? Math.round(g.Grap.aim.d) : -1, show: x && x.classList.contains('show'), green: x && x.classList.contains('ok') }; });
  ok(aim.show && aim.aim && aim.green, 'aimed at its wall the crosshair turns green (' + aim.d + ' m away)');
  await pic('aim');
  const reel = await page.evaluate(() => { const g = window.__game, F = g.Foot, G = g.Grap, B = window.__B; g.key('KeyB', true); let n = 0, fly = false; while (!G.on && n++ < 60) { window.__run(1); fly = fly || !!G.fly; } const at = G.on; const y0 = F.y; let maxY = F.y; n = 0;
    while (n++ < 300 && (G.on || F.air)) { window.__run(1); maxY = Math.max(maxY, F.y); } g.key('KeyB', false); window.__run(30); return { fly, at, rose: Math.round(maxY - y0), hp: Math.round(g.Vit.hp), y: +F.y.toFixed(1), roof: +B.o[4].toFixed(1), on: G.on, air: F.air }; });
  console.log(JSON.stringify(reel));
  ok(reel.fly && reel.at, 'B fires the hook: it flies out and catches');
  ok(reel.rose > 10 && Math.abs(reel.y - reel.roof) < 1.2 && !reel.air && reel.hp >= 99, 'holding B reels you up the wall and over the edge, unhurt: standing on the roof (' + reel.y + ' m, roof ' + reel.roof + ')');
  await page.evaluate(() => { const g = window.__game, F = g.Foot, cam = g.camera; cam.position.set(F.x + 10, F.y + 6, F.z + 10); cam.lookAt(F.x, F.y + 1, F.z); cam.updateMatrixWorld(); g.renderNow(); }); await pic('roof');
  /* a swing: hook something high from the ground at a distance, let go of B so the rope locks, and swing */
  const sw = await page.evaluate(() => { const g = window.__game, F = g.Foot, G = g.Grap, B = window.__B; F.x = B.px; F.z = B.pz; F.y = g.terrainHeight(F.x, F.z); F.air = false; F.vx = F.vy = F.vz = 0; window.__run(5);
    /* (straight to the rope: an anchor 20 m up the wall and 14 m out, so you swing in toward it) */
    G.build(); G.attach({ x: B.ex, y: B.o[4] - 2, z: B.ez, v: null, d: 20 }); const L = G.L; let maxD = 0, minH = 1e9, maxSp = 0, n = 0; F.vy = 0;
    F.y = B.o[4] - 14; F.x = B.ex + (B.px - B.ex) * 0.9; F.z = B.ez + (B.pz - B.ez) * 0.9; F.air = true; F.vx = F.vz = F.vy = 0; G.L = Math.hypot(F.x - B.ex, F.y + 1.2 - (B.o[4] - 2), F.z - B.ez);
    const L2 = G.L; while (n++ < 90 && G.on) { window.__run(1); if (!G.on) break; const A = G.anchor(); maxD = Math.max(maxD, Math.hypot(A.x - F.x, A.y - (F.y + 1.2), A.z - F.z)); maxSp = Math.max(maxSp, Math.hypot(F.vx, F.vy, F.vz)); }
    void L; return { L: +L2.toFixed(1), maxD: +maxD.toFixed(2), maxSp: +maxSp.toFixed(1), on: G.on, air: F.air }; });
  console.log(JSON.stringify(sw));
  ok(sw.maxD <= sw.L + 0.25 && sw.maxSp > 4, 'the rope locks: you swing (' + sw.maxSp + ' m/s) and never go further than its ' + sw.L + ' m');
  const rel = await page.evaluate(() => { const g = window.__game, F = g.Foot, G = g.Grap; const was = G.on; const vy0 = F.vy; g.key('Space', true); g.key('Space', false); window.__run(1); return { was, off: !G.on, kick: +(F.vy - vy0).toFixed(1) }; });
  ok(rel.was && rel.off && rel.kick > 3, 'Space lets go with a kick upward (+' + rel.kick + ' m/s)');
  /* towed by a car */
  const tow = await page.evaluate(() => { const g = window.__game, F = g.Foot, G = g.Grap; window.__run(20); if (g.Para.on) g.Para.finish(F.x, g.terrainHeight(F.x, F.z), F.z, 'stand', 'test'); window.__run(20); const r = g.roads.find((q) => !q.bridge && q.isle !== 2 && q.kind === 'hw' && q.len > 1500) || g.roads[0], q = {}; g.roadPoint(r, r.len * 0.5, q); g.loadAround(q.x, q.z, 6);
    F.x = q.x - q.tx * 12; F.z = q.z - q.tz * 12; F.y = q.h; F.air = false; F.vx = F.vy = F.vz = 0; window.__run(3);
    const cv = { x: q.x, y: q.h, z: q.z, yaw: Math.atan2(q.tx, q.tz), v: 14, vx: q.tx * 14, vz: q.tz * 14 }; G.build(); G.attach({ x: cv.x - q.tx * 2, y: cv.y + 0.9, z: cv.z - q.tz * 2, v: cv, d: 10 });
    const x0 = F.x, z0 = F.z; for (let i = 0; i < 60; i++) { cv.x += cv.vx * 0.033; cv.z += cv.vz * 0.033; window.__run(1); }
    const moved = Math.hypot(F.x - x0, F.z - z0), sp = Math.hypot(F.vx, F.vz); G.release(false); return { moved: Math.round(moved), sp: +sp.toFixed(1) }; });
  console.log(JSON.stringify(tow));
  ok(tow.moved > 15 && tow.sp > 8, 'hook a car and it tows you along the road (' + tow.moved + ' m in 2 s, ' + tow.sp + ' m/s)');
  /* the sky: nothing to hook */
  const sky = await page.evaluate(() => { const g = window.__game, F = g.Foot, G = g.Grap; F.vx = F.vz = 0; window.__run(20); F.pitch = -1.3; window.__run(4); const t0 = document.querySelectorAll('.toast').length; g.key('KeyB', true); g.key('KeyB', false); window.__run(2); return { on: G.on || !!G.fly, toast: [...document.querySelectorAll('.toast, #toasts *')].map((e) => e.textContent).join('|').slice(-120) }; });
  ok(!sky.on && /Nothing to hook/.test(sky.toast), 'aimed at the sky: nothing to hook');
  /* back in the car cuts it */
  const cut = await page.evaluate(() => { const g = window.__game, F = g.Foot, G = g.Grap; G.attach({ x: F.x, y: F.y + 10, z: F.z + 5, v: null, d: 11 }); const was = G.on; g.Foot.board(true); window.__run(2); return { was, off: !G.on, rope: G.rope.visible }; });
  ok(cut.was && cut.off && !cut.rope, 'getting back in the car cuts the rope');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
