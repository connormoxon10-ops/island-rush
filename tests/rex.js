/* The surprise: something got out of the Paleo Lab.
   - the lab is in a clearing beside a road outside Verdance: a hut you can't drive through, a broken fence, an egg, footprints
   - a minute or so into a session the news breaks once: a banner, and a waypoint to the lab
   - near the lab the ground shakes, then a T. rex bursts out behind you and roars; the chip counts the distance
   - sitting still in the car: it runs you down and bites, throwing the car and hurting it
   - get far enough away and hold it: it gives up and you are paid; it goes back to the lab and won't come again for a while
   - the mirror line, on foot it knocks you flat and leaves you be, and it never starts during a race
   usage: node tests/rex.js ; env OUT=dir for pictures */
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
  const pic = async (n) => { if (!OUT) return; await page.screenshot({ path: path.join(OUT, 'rex_' + n + '.jpg'), quality: 85, timeout: 120000 }); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 11;
    window.__sim = (n) => { for (let i = 0; i < n; i++) g.stepSim(1 / 30); };
    /* park the car on the road at distance d from the lab, pointing away from it along the road */
    window.__at = (d) => { const g = window.__game, A = g.Rex.s; let best = null, bd = 1e9; for (const r of g.roads) for (const p of r.pts) { const e = Math.abs(Math.hypot(p.x - A.cx, p.z - A.cz) - d); if (e < bd) { bd = e; best = p; } }
      const yaw = Math.atan2(best.x - A.cx, best.z - A.cz); g.loadAround(best.x, best.z, 10); g.spawnAt(best.x, best.z, yaw); return best; }; });

  /* the lab */
  const lab = await page.evaluate(() => { const g = window.__game, R = g.Rex, A = R.s; if (!A) return { none: true }; const T = g.towns.find((t) => t.name === A.town);
    R.cool = 1e6; window.__at(60); window.__run(4); const hx = (R.hut.x0 + R.hut.x1) / 2, hz = (R.hut.z0 + R.hut.z1) / 2;
    return { town: A.town, d: Math.round(Math.hypot(A.cx - T.cx, A.cz - T.cz)), built: R.built, hutSolid: !!g.solidHit && !!g.solidHit(hx, R.hut.top - 1.5, hz, 0.3), props: R.props ? R.props.children.length : 0 }; });
  console.log(JSON.stringify(lab));
  ok(!lab.none && lab.town === 'Verdance' && lab.d > 550 && lab.d < 1200, 'the Paleo Lab is ' + lab.d + ' m outside ' + lab.town);
  ok(lab.built && lab.props > 40 && lab.hutSolid, 'its hut (solid), fence, egg and footprints are built (' + lab.props + ' pieces)');

  /* the news */
  const news = await page.evaluate(() => { const g = window.__game, R = g.Rex, S = R.S(); window.__at(1400); window.__sim(5); R.teaseT = g.REX.TEASE - 0.5; window.__sim(30);
    return { told: S.told, banner: document.getElementById('banner').textContent, wp: g.Waypoint.on && Math.hypot(g.Waypoint.x - R.s.cx, g.Waypoint.z - R.s.cz) < 1, st: R.st }; });
  console.log(JSON.stringify(news));
  ok(news.told && /BREAKING/.test(news.banner) && /Paleo Lab/.test(news.banner) && news.wp && news.st === 'off', 'the news breaks once, with a waypoint to the lab: "' + news.banner + '"');

  /* never during a race */
  const race = await page.evaluate(() => { const g = window.__game, R = g.Rex; window.__at(70); g.Race.on = true; const f = R.free(); g.Race.on = false; return { f, free: R.free(), st: R.st }; });
  ok(!race.f && race.free && race.st === 'off', 'it never wakes during a race');

  /* waking it */
  const wake = await page.evaluate(() => { const g = window.__game, R = g.Rex; R.cool = 0; window.__sim(20); const st1 = R.st; let n = 0, shake = 0; while (R.st === 'rumble' && n++ < 300) { window.__sim(1); shake = Math.max(shake, g.Cam.shake); }
    const P = g.car, d = Math.hypot(R.x - P.x, R.z - P.z), behind = Math.sin(P.yaw) * (R.x - P.x) + Math.cos(P.yaw) * (R.z - P.z);
    window.__sim(2); return { st1, st: R.st, shake: +shake.toFixed(2), vis: R.g.visible, d: Math.round(d), behind: Math.round(behind), banner: document.getElementById('banner').textContent, chip: !document.getElementById('rexChip').hidden, met: R.S().met }; });
  console.log(JSON.stringify(wake));
  ok(wake.st1 === 'rumble' && wake.shake > 1, 'near the lab the ground starts to shake (camera shake ' + wake.shake + ')');
  ok(wake.vis && (wake.st === 'roar' || wake.st === 'chase') && wake.d > 30 && wake.d < 60 && wake.behind < 0 && /RUN/.test(wake.banner) && wake.chip, 'then it bursts out ' + wake.d + ' m behind you and roars: "' + wake.banner + '"');
  await page.evaluate(() => { const g = window.__game, R = g.Rex; g.Cam.view = 2; window.__sim(25); window.__run(2); }); await pic('burst');

  /* sitting still: it runs you down */
  const bite = await page.evaluate(() => { const g = window.__game, R = g.Rex, c = g.car, hp = c.health; let n = 0, vmax = 0; g.Cam.view = 0; const tb = document.getElementById('toasts');
    let mirror = false; while (R.bites === 0 && n++ < 900) { window.__sim(1); vmax = Math.max(vmax, R.v); if (/closer than they appear/.test(tb.textContent)) mirror = true; }
    const vy = c.vy, air = c.air; window.__sim(4); g.Cam.view = 2; window.__run(1);
    return { t: +(n / 30).toFixed(1), bites: R.bites, st: R.st, hit: +(hp - c.health).toFixed(0), vy: +vy.toFixed(1), air, vmax: +vmax.toFixed(1), mirror }; });
  console.log(JSON.stringify(bite)); await pic('bite');
  ok(bite.bites === 1 && bite.st === 'bite' && bite.hit >= 15 && bite.vy > 3, 'a parked car is run down in ' + bite.t + ' s and bitten: thrown (' + bite.vy + ' m/s up) and hurt (−' + bite.hit + ')');
  ok(bite.mirror, 'and the mirror reminds you that objects in it are closer than they appear');

  /* getting away */
  const esc = await page.evaluate(() => { const g = window.__game, R = g.Rex, S = R.S(), m0 = g.save.money, e0 = S.esc; window.__sim(60); let vtop = 0;
    R.chaseT = Math.max(R.chaseT, 12);   /* (as if it had been after you for a while: a getaway in the first few seconds is not paid) */
    const A = R.s, P = window.__at(Math.hypot(R.x - A.cx, R.z - A.cz) + 340); let n = 0; while (R.st === 'chase' && n++ < 600) { window.__sim(1); vtop = Math.max(vtop, R.v); g.car.vx = g.car.vz = 0; }
    const st = R.st, paid = g.save.money - m0, banner = document.getElementById('banner').textContent; n = 0; while (R.st !== 'off' && n++ < 600) window.__sim(1);
    return { st, paid, banner, esc: S.esc - e0, after: R.st, cool: Math.round(R.cool), vis: R.g.visible, vtop: +vtop.toFixed(1), chip: !document.getElementById('rexChip').hidden }; });
  console.log(JSON.stringify(esc));
  ok(esc.st === 'leave' && esc.paid === 2500 && esc.esc === 1 && /ESCAPED/.test(esc.banner), 'far enough away for long enough: it gives up, ' + esc.paid + ' for the escape');
  ok(esc.vtop > 20 && esc.vtop < 30, 'its top speed is about ' + Math.round(esc.vtop * 3.6) + ' km/h: a car on the road gets away, a parked one does not');
  ok(esc.after === 'off' && !esc.vis && esc.cool > 200 && !esc.chip, 'it goes back to the lab and won\'t come again for ' + esc.cool + ' s');

  /* on foot */
  const foot = await page.evaluate(() => { const g = window.__game, R = g.Rex; R.cool = 0; window.__at(70); window.__sim(3); g.key('KeyF', true); g.key('KeyF', false); window.__sim(10); const on = g.Foot.on; const hp0 = g.Vit ? g.Vit.hp : 0;
    let n = 0, vmax = 0, down = false; while (n++ < 1500 && R.st !== 'leave') { window.__sim(1); if (R.st === 'chase') vmax = Math.max(vmax, R.v); if (g.Foot.state === 'down') down = true; }
    return { on, st: R.st, down, vmax: +vmax.toFixed(1), t: +(n / 30).toFixed(1) }; });
  console.log(JSON.stringify(foot));
  ok(foot.on && foot.down && foot.st === 'leave' && foot.vmax <= 6.4 * 1.2, 'on foot it is slower (' + foot.vmax + ' m/s), knocks you flat, and leaves you be');

  const keep = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('island-rush-v1')); return s && s.rex; });
  ok(keep && keep.told && keep.met >= 2 && keep.esc === 1 && keep.bit >= 2, 'the record is saved (' + JSON.stringify(keep) + ')');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
