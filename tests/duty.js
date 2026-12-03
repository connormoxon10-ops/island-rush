/* Emergency shifts. The phone's Dispatch app; an ambulance shift (a call, the patient on the corner, loading, the drive to hospital and the
   fare); a tow shift (the broken-down car, hooking it on, towing it behind and dropping it at a garage); a fire shift (the burning building
   and putting every flame out with the cannon); lights that flash only with the siren on; traffic pulling over; and getting your own car
   back when the shift ends (also after reloading a save made mid-shift).   usage: node tests/duty.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, car: 'kestrel', owned: { rook: true, kestrel: true }, set: { quality: 'low', traffic: 'off', peds: 'high', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 300000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const pic = async (n) => { if (!OUT) return; const u = await page.evaluate(() => { const g = window.__game; window.__now += 33; g.frame(window.__now); return g.renderer.domElement.toDataURL('image/jpeg', 0.88); }); fs.writeFileSync(path.join(OUT, 'duty_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  /* the vehicle from a front three-quarter view, lights on */
  const vpic = async (n) => { if (!OUT) return; const u = await page.evaluate(() => { const g = window.__game, c = g.car; c.siren = true; g.Cam.view = 2; window.__run(5); const s = Math.sin(c.yaw), co = Math.cos(c.yaw), cam = g.camera;
    window.__now += 33; g.frame(window.__now); cam.position.set(c.x + s * 8 + co * 5.5, c.y + 2.6, c.z + co * 8 - s * 5.5); cam.lookAt(c.x, c.y + 1.3, c.z); cam.updateMatrixWorld(); g.renderNow();
    return g.renderer.domElement.toDataURL('image/jpeg', 0.9); }); fs.writeFileSync(path.join(OUT, 'duty_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; g.App.tod = 13;
    const T = g.towns[6], Q = {}; g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, Q); g.spawnAt(Q.x, Q.z, Math.atan2(Q.tx, Q.tz)); window.__run(10);
    /* drive somewhere by teleport: onto the road nearest (x, z), facing along it */
    window.__go = (x, z, back) => { const R = {}; g.findNearestRoadPoint(x, z, R); g.loadAround(R.x, R.z, 6); g.spawnAt(R.x, R.z, Math.atan2(R.tx, R.tz) + (back ? Math.PI : 0)); window.__run(3); return R; };
    window.__goExact = (x, z, yaw) => { g.loadAround(x, z, 6); g.spawnAt(x, z, yaw); window.__run(3); }; });

  /* the phone */
  const ph = await page.evaluate(() => { const g = window.__game; g.Phone.toggle(true); g.Phone.go('dispatch'); const t = document.getElementById('phone').textContent; g.Phone.toggle(false); return t; });
  ok(/Ambulance/.test(ph) && /Fire engine/.test(ph) && /Tow truck/.test(ph), 'the phone has a Dispatch app offering ambulance, fire and tow shifts');

  /* ---- ambulance ---- */
  const amb = await page.evaluate(() => { const g = window.__game, D = g.Duty, out = {}; out.start = D.start('amb'); out.car = g.save.car; window.__run(30 * 4); const C = D.call; if (!C) return { ...out, noCall: true };
    out.label = C.label; out.siren = g.car.siren; out.gps = !!(D.tg && Math.hypot(D.tg.x - C.x, D.tg.z - C.z) < 1);
    const L = g.car.ext ? g.car.ext.userData.svcL : null; out.lamps = L ? L.length : -1;
    /* drive to the corner */
    window.__go(C.x, C.z); window.__run(10); out.patient = !!(C.who && C.who.state === 'down');
    const p = C.who; if (p) { window.__goExact(p.x + Math.cos(g.car.yaw) * 4, p.z - Math.sin(g.car.yaw) * 4, g.car.yaw); }
    window.__run(30 * 4); out.ph1 = C.ph; out.dest = C.dest && C.dest.name; out.cond0 = Math.round(C.cond);
    const m0 = g.save.money; if (C.dest) { window.__go(C.x, C.z); window.__run(10); window.__goExact(C.x, C.z, g.car.yaw); window.__run(30); }
    out.paid = g.save.money - m0; out.callNow = !!D.call; out.done = D.done; return out; });
  console.log(JSON.stringify(amb));
  ok(amb.start && amb.car === 'svc_amb' && amb.lamps > 6, 'starting an ambulance shift puts you in the ambulance (light bar fitted)');
  ok(!amb.noCall && amb.siren && amb.gps, 'a call comes in ("' + amb.label + '") with the siren on and the GPS on it');
  ok(amb.patient, 'at the corner someone is lying on the pavement');
  ok(amb.ph1 === 'ride' && amb.dest, 'stopping beside them loads them; the run to ' + amb.dest + ' starts');
  ok(amb.paid > 150 && amb.done === 1, 'delivered at the hospital: paid ' + amb.paid);
  await vpic('ambulance');
  const flash = await page.evaluate(() => { const g = window.__game, L = g.car.ext.userData.svcL, seen = new Set(); g.car.siren = true; g.Cam.view = 2;   /* (the outside of the car is not drawn from the cockpit) */ for (let i = 0; i < 24; i++) { window.__run(1); seen.add(L.map((m) => m.material.toneMapped ? 0 : 1).join('')); } g.car.siren = false; window.__run(2); const off = L.every((m) => m.material.toneMapped); return { patterns: seen.size, off }; });
  ok(flash.patterns >= 3 && flash.off, 'the light bar flashes in a pattern with the siren on (' + flash.patterns + ' states) and goes dark with it off');
  const yl = await page.evaluate(() => { const g = window.__game, D = g.Duty, c = g.car; c.siren = true; const s = Math.sin(c.yaw), co = Math.cos(c.yaw); c.vx = s * 15; c.vz = co * 15;
    const d = { x: c.x + s * 25, z: c.z + co * 25, dx: s, dz: co }; const r = D.yieldFor(d); c.vx = c.vz = 0; c.siren = false; return r; });
  ok(yl === 1, 'a car 25 m ahead going the same way pulls over for the lights');
  const end1 = await page.evaluate(() => { const g = window.__game, D = g.Duty; D.end(); window.__run(4); return { car: g.save.car, on: D.on }; });
  ok(end1.car === 'kestrel' && !end1.on, 'ending the shift gives you your own car back');

  /* ---- tow ---- */
  const tow = await page.evaluate(() => { const g = window.__game, D = g.Duty, out = {}; D.start('tow'); window.__run(30 * 4); const C = D.call; if (!C) return { noCall: true };
    out.label = C.label; out.mesh = !!C.mesh;
    /* stop just in front of it, facing away (the wheel-lift towards it) */
    const back = g.CUR ? 0 : 0, hl = 3.05; window.__goExact(C.cx + Math.sin(C.yaw) * (C.hl + hl + 1.5), C.cz + Math.cos(C.yaw) * (C.hl + hl + 1.5), C.yaw);
    window.__run(30 * 3); out.ph1 = C.ph; out.dest = C.dest && C.dest.name;
    /* drive a little: the car follows behind */
    const m = C.mesh; g.key('KeyW', true); window.__run(30); g.key('KeyW', false); window.__run(10); const c = g.car, bx = c.x - Math.sin(c.yaw) * 6.3, bz = c.z - Math.cos(c.yaw) * 6.3; out.follow = m ? +Math.hypot(m.position.x - bx, m.position.z - bz).toFixed(1) : -1;
    const m0 = g.save.money; if (C.dest) { window.__go(C.x, C.z); window.__run(5); window.__goExact(C.x, C.z, g.car.yaw); window.__run(30); }
    out.paid = g.save.money - m0; out.meshGone = !C.mesh; return out; });
  console.log(JSON.stringify(tow));
  ok(!tow.noCall && tow.mesh, 'a tow call: a broken-down car on the kerb ("' + tow.label + '")');
  ok(tow.ph1 === 'haul' && tow.dest, 'stopping with the wheel-lift at it hooks it on; off to ' + tow.dest);
  ok(tow.follow >= 0 && tow.follow < 2.5, 'it rides behind the truck on the lift (' + tow.follow + ' m from where it should be)');
  ok(tow.paid > 100 && tow.meshGone, 'dropped at the garage: paid ' + tow.paid);
  await vpic('tow');
  await page.evaluate(() => { const g = window.__game; g.Duty.end(true); window.__run(4); });

  /* ---- fire ---- */
  const fire = await page.evaluate(() => { const g = window.__game, D = g.Duty, out = {}; D.start('fire'); window.__run(30 * 4); let C = D.call; if (!C) return { noCall: true };
    out.label = C.label; window.__go(C.x, C.z); window.__run(20); C = D.call; out.pts = C ? C.pts.length : 0; if (!C) return out;
    window.__goExact(C.x, C.z, Math.atan2(C.pts[0].x - C.x, C.pts[0].z - C.z)); window.__run(5);
    /* aim the cannon at each flame in turn and hold Space */
    const cam = g.camera, burn0 = C.burn; let n = 0; g.key('Space', true);
    while (D.call === C && n++ < 30 * 40) { const p = C.pts.find((q) => q.hp > 0); if (!p) break; cam.position.set(g.car.x, g.car.y + 3.2, g.car.z); cam.lookAt(p.x, p.y + 1.5 + Math.hypot(p.x - g.car.x, p.z - g.car.z) * 0.06, p.z); cam.updateMatrixWorld(); window.__run(1); }
    window.__run(3); g.key('Space', false); out.secs = Math.round(n / 30); out.out = D.call !== C; out.done = D.done; out.earned = D.earned; return out; });
  console.log(JSON.stringify(fire));
  ok(!fire.noCall && fire.pts >= 1, 'a fire call: flames on a building (' + fire.pts + ') ("' + fire.label + '")');
  ok(fire.out && fire.earned > 200, 'aiming the water cannon at each flame puts the fire out in ' + fire.secs + ' s: paid ' + fire.earned);
  await vpic('fire');
  await page.evaluate(() => { const g = window.__game; g.Duty.end(true); window.__run(4); });

  /* a save made mid-shift comes back in your own car */
  const rs = await page.evaluate(() => { const g = window.__game, S = g.save; S.dutyPrev = 'kestrel'; S.car = 'svc_fire'; g.Duty.restore(); return S.car; });
  ok(rs === 'kestrel', 'reloading a save made mid-shift puts you back in your own car');
  console.log(logs.length ? logs.slice(0, 8).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
