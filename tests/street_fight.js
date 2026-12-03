/* Street fighting on the combat engine: on foot in third person you throw a jab-cross-hook combo, a heavy and a kick at someone; the blows land
   (heavies count double), their body takes them in the springs, they square up and fight back with the same moves, and once it is over both
   bodies blend back into walking.   usage: node tests/street_fight.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 900)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ set: { quality: 'low', traffic: 'off', peds: 'low', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 170000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (n) => { if (!OUT) return; const u = await page.evaluate(() => { window.__now += 1000 / 30; window.__game.frame(window.__now); return window.__game.renderer.domElement.toDataURL('image/jpeg', 0.9); }); fs.writeFileSync(path.join(OUT, 'street_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => {
    const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } };
    const T = g.towns[6], P = {}; g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, P); g.spawnAt(P.x + P.tz * 9.5, P.z - P.tx * 9.5, 0); g.loadAround(P.x, P.z, 20); g.App.tod = 12; window.__run(4);
    g.key('KeyF', true); g.key('KeyF', false); window.__run(20); g.Foot.tp = true; window.__run(10);
  });
  const st = await page.evaluate(() => {
    const g = window.__game, F = g.Foot, L = g.Peds.list.filter((p) => p.hu && p.state !== 'down');
    if (!F.on || !L.length) return { on: F.on, n: L.length };
    const p = L[0]; p.x = F.x + Math.sin(F.yaw) * 1.05; p.z = F.z + Math.cos(F.yaw) * 1.05; p.y = F.y; p.state = 'stand'; p.v = 0; p.yaw = F.yaw + Math.PI; p.keep = true; p.own = true; window.__p = p;
    window.__run(3); return { on: F.on, n: L.length };
  });
  ok(st.on && st.n > 0, 'on foot in town with people about (' + st.n + ')');
  const r = await page.evaluate(() => {
    const g = window.__game, F = g.Foot, p = window.__p, Fi = g.Fight, out = { mine: {}, theirs: {}, hp0: null, hits: 0, arm: 0, tw: 0, theirArm: 0, cbMe: false, cbThem: false, taken: 0 };
    let close = true; const face = () => { if (close) { p.x = F.x + Math.sin(F.yaw) * 1.0; p.z = F.z + Math.cos(F.yaw) * 1.0; if (p.state === 'accuse') { p.backT = 0; p.callT = 99; } } F.yaw = Math.atan2(p.x - F.x, p.z - F.z); };
    const track = (n) => { for (let i = 0; i < n; i++) { face(); const hp = p.hp; window.__run(1); if (p.hp != null && hp != null && p.hp < hp) out.hits += hp - p.hp; const C = F.ped.cb; if (C) { out.cbMe = true; if (C.move) out.mine[C.move] = 1; const b = F.ped.hu.b; out.arm = Math.max(out.arm, Math.abs(b.armL.rotation.x), Math.abs(b.armR.rotation.x)); out.tw = Math.max(out.tw, Math.abs(b.chest.rotation.y)); } if (p.cb) { out.cbThem = true; if (p.cb.move) out.theirs[p.cb.move] = 1; out.theirArm = Math.max(out.theirArm, Math.abs(p.hu.b.armR.rotation.x), Math.abs(p.hu.b.armL.rotation.x)); } } };
    g.Vit.st = 100; p.hp = 99;
    /* the combo: three presses in rhythm, then a heavy and a kick */
    for (const k of ['light', 'light', 'light']) { Fi.punch(k); track(6); }
    track(10); p.hp = Math.max(p.hp, 50); Fi.punch('heavy'); track(22); g.Vit.st = 100; Fi.punch('kick'); track(22);
    out.hitsAfter = out.hits; close = false;
    /* they square up and fight back */
    p.hp = 6; p.state = 'fight'; p.own = true; p.fcool = 0; p.stun = 0; const t0 = Fi.taken; F.hitCool = 0; g.Vit.hp = 100;
    for (let i = 0; i < 6; i++) { p.x = F.x + Math.sin(F.yaw) * 1.0; p.z = F.z + Math.cos(F.yaw) * 1.0; track(15); if (F.state !== 'walk') break; }
    out.taken = Fi.taken + (F.state !== 'walk' ? 3 : 0) - t0;
    return out;
  });
  console.log('  you: ' + Object.keys(r.mine).join(' ') + ' · them: ' + Object.keys(r.theirs).join(' ') + ' · hits landed ' + r.hits + ' · blows taken ' + r.taken);
  ok(r.cbMe && r.mine.jab && r.mine.cross && r.mine.hook, 'jab, cross and hook chain into a combo');
  ok(r.mine.haymaker || r.mine.upper, 'a heavy: haymaker or uppercut');
  ok(r.mine.fkick || r.mine.rkick, 'a kick');
  ok(r.hitsAfter >= 4, 'the blows land (' + r.hitsAfter + ' hits counted, heavies double)');
  ok(r.arm > 1.3 && r.tw > 0.15, 'your body throws them: arm to ' + r.arm.toFixed(2) + ' rad, chest turns ' + r.tw.toFixed(2));
  ok(r.cbThem && (r.theirs.hurt || r.theirs.stagger), 'they take the blows in the body (' + Object.keys(r.theirs).join(' ') + ')');
  ok(Object.keys(r.theirs).some((k) => ['jab', 'cross', 'hook', 'haymaker', 'upper', 'fkick', 'rkick'].includes(k)) && r.theirArm > 1.2, 'and fight back with the same moves');
  await shot('fight');
  const calm = await page.evaluate(() => { const g = window.__game, F = g.Foot, p = window.__p; g.Fight.calm(p); window.__run(200); return { me: !!F.ped.cb, them: !!p.cb, blend: !!F.ped.hu.from || F.ped.hu.blendT > 0 }; });
  ok(!calm.me && !calm.them, 'when it is over both bodies go back to walking');
  console.log(logs.length ? logs.slice(0, 10).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
