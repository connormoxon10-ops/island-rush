/* The running animation and on-foot movement. Measured on the player's own body while running in third person on an open highway:
   - a runner's cadence (about 170-195 steps a minute at full speed), longer strides than a walk
   - a flight phase: moments where neither foot is on the ground
   - planted feet stay planted (the ankle of the stance foot barely moves over the ground while the body passes at 5.6 m/s)
   - the heel kicks up behind and the knee drives forward in the swing; the elbows are bent near a right angle
   - the hips sink at mid-stance and rise in flight
   - one footstep sound per foot contact
   - GDQuest-style movement: speed builds over a moment, stops quicker, turns face the new direction; jump has rising, top and falling poses, and the
     knees give on landing
   - walking is still a walk (no flight, feet down most of the time)
   usage: node tests/run.js ; env OUT=dir for a side-view filmstrip */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 480 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 16.7; g.frame(window.__now); } }; g.App.tod = 13;
    const r = g.roads.find((q) => !q.bridge && q.isle !== 2 && q.kind === 'hw' && q.len > 1500) || g.roads[0], q = {}; g.roadPoint(r, r.len * 0.5, q); g.spawnAt(q.x, q.z, Math.atan2(q.tx, q.tz)); g.loadAround(q.x, q.z, 6); window.__run(10);
    g.key('KeyF', true); g.key('KeyF', false); window.__run(5); g.Foot.tp = true; g.Foot.yaw = Math.atan2(q.tx, q.tz); g.Foot.x += q.tz * 2.2; g.Foot.z -= q.tx * 2.2; window.__run(5);
    /* measure the body over n frames: ankles over the ground, stance-foot slip, hip height, knee and elbow angles, footstep sounds */
    window.__gait = (n) => { const F = g.Foot, P = F.ped, b = P.hu.b, V = new THREE.Vector3(), W = new THREE.Vector3(), out = { n, air: 0, slip: [], hipLo: 9, hipHi: -9, kneeMax: 0, thighMax: 0, elb: [], down: 0, steps: 0, ph0: P.ph };
      const snd = g.Snd.foot; g.Snd.foot = function () { out.steps++; return snd.apply(this, arguments); };
      const prev = [null, null];
      for (let i = 0; i < n; i++) { window.__run(1); const gh = F.y + 0.04; let down = 0;
        [b.footL, b.footR].forEach((ft, k) => { ft.getWorldPosition(V); const h = V.y - gh, on = h < 0.076 * (P.app.s || 1) + 0.035;
          if (on) { down++; if (prev[k]) out.slip.push(Math.hypot(V.x - prev[k].x, V.z - prev[k].z) / 0.0167); prev[k] = V.clone(); } else prev[k] = null; });
        if (!down && !F.air) out.air++; if (down) out.down++;
        b.hips.getWorldPosition(W); const hh = W.y - gh; out.hipLo = Math.min(out.hipLo, hh); out.hipHi = Math.max(out.hipHi, hh);
        out.kneeMax = Math.max(out.kneeMax, b.knL.rotation.x, b.knR.rotation.x); out.thighMax = Math.max(out.thighMax, -b.legL.rotation.x, -b.legR.rotation.x); out.elb.push(-b.elL.rotation.x, -b.elR.rotation.x); }
      g.Snd.foot = snd; out.cycles = (P.ph - out.ph0) / (2 * Math.PI); out.v = P.v; out.slip.sort((a, c) => a - c);
      const med = out.slip[Math.floor(out.slip.length / 2)] || 0, elb = out.elb.reduce((a, c) => a + c, 0) / out.elb.length;
      return { cad: Math.round(out.cycles * 2 / (n * 0.0167) * 60), stride: +(out.v / (out.cycles / (n * 0.0167)) / 2).toFixed(2), flight: +(out.air / n).toFixed(2), down: +(out.down / n).toFixed(2), slip: +med.toFixed(2), v: +out.v.toFixed(2),
        hipSwing: +(out.hipHi - out.hipLo).toFixed(3), kneeMax: +out.kneeMax.toFixed(2), thighMax: +out.thighMax.toFixed(2), elbow: +elb.toFixed(2), steps: out.steps, contacts: Math.round(out.cycles * 2) }; }; });
  /* walking */
  const walk = await page.evaluate(() => { const g = window.__game; g.key('KeyW', true); window.__run(80); return window.__gait(150); }); console.log('walk', JSON.stringify(walk));
  ok(walk.flight < 0.08 && walk.down > 0.92 && walk.cad > 95 && walk.cad < 160, 'walking is still a walk: a foot down ' + Math.round(walk.down * 100) + '% of the time, ' + walk.cad + ' steps a minute');
  /* starting a run: speed builds over a moment */
  const acc = await page.evaluate(() => { const g = window.__game, F = g.Foot; let n = 0; g.key('ShiftLeft', true); while (F.speed < 5.5 && n < 120) { window.__run(1); n++; } return +(n * 0.0167).toFixed(2); });
  ok(acc > 0.2 && acc < 0.6, 'from a walk to a full run takes a moment (' + acc + ' s), not an instant');
  const run = await page.evaluate(() => { window.__run(40); return window.__gait(160); }); console.log('run ', JSON.stringify(run));
  ok(run.cad >= 165 && run.cad <= 200, 'a runner\'s cadence: ' + run.cad + ' steps a minute at ' + run.v + ' m/s');
  ok(run.stride > walk.stride * 1.8 && run.stride > 1.5, 'long running strides: ' + run.stride + ' m a step (walking ' + walk.stride + ' m)');
  ok(run.flight > 0.12, 'a flight phase: neither foot down ' + Math.round(run.flight * 100) + '% of the time');
  ok(run.slip < 1.2, 'planted feet stay planted: the stance ankle moves ' + run.slip + ' m/s over the ground while the body runs at ' + run.v);
  ok(run.kneeMax > 1.5 && run.thighMax > 0.7, 'the heel kicks up (knee to ' + Math.round(run.kneeMax * 57.3) + '°) and the knee drives forward (thigh to ' + Math.round(run.thighMax * 57.3) + '°)');
  ok(run.elbow > 1.2 && run.elbow < 1.8, 'running arms bent near a right angle (mean elbow ' + Math.round(run.elbow * 57.3) + '°)');
  ok(run.hipSwing > 0.04 && run.hipSwing < 0.16, 'the hips sink and rise through the stride (' + Math.round(run.hipSwing * 100) + ' cm)');
  ok(Math.abs(run.steps - run.contacts) <= 1 && Math.abs(walk.steps - walk.contacts) <= 1, 'one footstep sound per foot contact (run ' + run.steps + '/' + run.contacts + ', walk ' + walk.steps + '/' + walk.contacts + ')');
  if (OUT) for (let i = 0; i < 8; i++) { await page.evaluate(() => { const g = window.__game, F = g.Foot, s = Math.sin(F.body), c = Math.cos(F.body), cam = g.camera; window.__run(2); cam.position.set(F.x + c * 2.4, F.y + 0.95, F.z - s * 2.4); cam.lookAt(F.x, F.y + 0.9, F.z); cam.updateMatrixWorld(); g.renderNow(); }); await page.screenshot({ path: path.join(OUT, 'run_' + i + '.png'), clip: { x: 200, y: 30, width: 240, height: 420 } }); }
  /* turning: the body swings round to face the new direction quickly; the velocity follows */
  const turn = await page.evaluate(() => { const g = window.__game, F = g.Foot, b0 = F.body; g.key('KeyW', false); g.key('KeyD', true); let n = 0, face = -1, vel = -1;
    for (; n < 90; n++) { window.__run(1); const want = F.dir; if (face < 0 && Math.abs(((F.body - want + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) < 0.2) face = n; const vd = Math.atan2(F.vx, F.vz); if (vel < 0 && Math.abs(((vd - want + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) < 0.2) vel = n; if (face >= 0 && vel >= 0) break; }
    g.key('KeyD', false); g.key('KeyW', true); window.__run(40); return { face: +(face * 0.0167).toFixed(2), vel: +(vel * 0.0167).toFixed(2), turned: Math.abs(F.body - b0) > 0.5 }; });
  ok(turn.face > 0 && turn.face < 0.4 && turn.vel >= turn.face, 'a cut to the side: the body faces the new way in ' + turn.face + ' s, the momentum follows in ' + turn.vel + ' s');
  /* jumping */
  const jump = await page.evaluate(() => { const g = window.__game, F = g.Foot, b = F.ped.hu.b; g.key('Space', true); window.__run(2); g.key('Space', false); const up = [], dn = []; let land = 0, n = 0;
    while (n++ < 120) { window.__run(1); if (F.air && F.vy > 1.5) up.push(-b.legL.rotation.x); if (F.air && F.vy < -1.5) dn.push(b.armL.rotation.z); if (!F.air && n > 5) { window.__run(3); land = b.knL.rotation.x + b.knR.rotation.x; break; } }
    const av = (a) => a.reduce((s, c) => s + c, 0) / Math.max(1, a.length); return { kneeUp: +av(up).toFixed(2), armsOut: +(-av(dn)).toFixed(2), land: +land.toFixed(2), n }; });
  console.log('jump', JSON.stringify(jump));
  ok(jump.kneeUp > 0.8, 'rising from a jump the lead knee drives up (thigh ' + Math.round(jump.kneeUp * 57.3) + '°)');
  ok(jump.armsOut > 0.5, 'falling, the arms come out for balance (' + Math.round(jump.armsOut * 57.3) + '°)');
  ok(jump.land > 0.6, 'and the knees give as you land');
  /* stopping */
  const stop = await page.evaluate(() => { const g = window.__game, F = g.Foot; window.__run(40); g.key('KeyW', false); g.key('ShiftLeft', false); let n = 0; while (F.speed > 0.01 && n < 120) { window.__run(1); n++; } window.__run(30); return { t: +(n * 0.0167).toFixed(2), state: F.ped.state }; });
  ok(stop.t > 0.15 && stop.t < 0.5 && stop.state === 'stand', 'letting go from a full run you stop in ' + stop.t + ' s and stand');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
