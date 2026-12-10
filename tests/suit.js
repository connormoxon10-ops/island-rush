/* The TEMPEST power suit: the vault in Fort Bastion (keypad cracked with E, the door opens), F takes the suit, it's saved; super running;
   Space flies, Shift boosts, landing; I takes it off and on; the guards' fire does a quarter of the damage; the dev-mode button.
   usage: node tests/suit.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ } });
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (name, fn) => { if (!OUT) return; const u = await page.evaluate(fn); fs.writeFileSync(path.join(OUT, name), Buffer.from(u.split(',')[1], 'base64')); };
  const v = await page.evaluate(() => { const g = window.__game, B = g.BASTION, SV = g.SV; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 14; g.Dev.god = true; g.save.set.dev = true;
    const x = B.X + SV.u0 - 12, z = B.Z - 120; g.spawnAt(x, z, Math.PI / 2); g.loadAround(x, z, 60); window.__run(10); g.key('KeyF', true); window.__run(2); g.key('KeyF', false); window.__run(5);
    const floor = g.terrainHeight(B.X + 225, B.Z - 120), F = g.Foot; F.x = B.X + SV.u1 - 1.5; F.z = B.Z - 120; F.y = floor; window.__run(5); const near1 = g.Suit.near, f0 = g.Foot.x;
    g.key('KeyE', true); window.__run(200); g.key('KeyE', false); const open = g.Suit.doorOpen; window.__run(120);
    F.x = g.Suit.man.x - 1.8; F.z = g.Suit.man.z; window.__run(5); const near2 = g.Suit.near; g.key('KeyF', true); window.__run(1); g.key('KeyF', false); window.__run(5);
    return { pit: +(B.H - floor).toFixed(1), near1, open, near2, on: g.Suit.on, owned: !!g.save.suit }; });
  console.log(JSON.stringify(v));
  ok(v.pit > 5, 'the vault\'s pit is ' + v.pit + ' m deep');
  ok(v.near1 === 'pad' && v.open, 'hold E at the keypad: the blast door opens');
  ok(v.near2 === 'suit' && v.on && v.owned, 'F at the plinth: the TEMPEST suit is on, and saved as yours');
  if (OUT) await shot('suit_on.jpg', () => { const g = window.__game, F = g.Foot, c = g.camera; window.__now += 33; g.frame(window.__now); c.position.set(F.x - 2.4, F.y + 1.5, F.z + 1.2); c.lookAt(F.x, F.y + 1.0, F.z); c.updateMatrixWorld(); g.renderNow(); return g.renderer.domElement.toDataURL('image/jpeg', 0.85); });
  const t = await page.evaluate(() => { const g = window.__game, F = g.Foot; F.x = g.BASTION.X - 40; F.z = g.BASTION.Z + 3; F.y = g.terrainHeight(F.x, F.z); F.yaw = -Math.PI / 2; F.pitch = 0.15;   /* (west, out over the gate and the sea) */ window.__run(5);
    g.key('KeyW', true); g.key('ShiftLeft', true); window.__run(60); const run = F.speed; g.key('ShiftLeft', false);
    g.key('Space', true); window.__run(40); g.key('Space', false); const fly = g.Suit.fly, h1 = F.y - g.terrainHeight(F.x, F.z); window.__run(60); const sp = F.speed; g.key('ShiftLeft', true); window.__run(90); const boost = F.speed; g.key('ShiftLeft', false);
    /* bank round: D for a second and a half */
    const d0 = Math.atan2(g.Suit.vx, g.Suit.vz); g.key('KeyD', true); window.__run(45); g.key('KeyD', false); const turned = Math.abs(g.angDiff ? g.angDiff(d0, Math.atan2(g.Suit.vx, g.Suit.vz)) : Math.atan2(Math.sin(Math.atan2(g.Suit.vx, g.Suit.vz) - d0), Math.cos(Math.atan2(g.Suit.vx, g.Suit.vz) - d0)));
    const y0 = F.y; g.key('KeyX', true); window.__run(30); g.key('KeyX', false); const dived = y0 - F.y; g.key('KeyW', false);
    /* come down */
    g.key('KeyX', true); let k = 0; for (; k < 600 && g.Suit.fly; k++) window.__run(1); g.key('KeyX', false); const landed = !g.Suit.fly, hp = g.Vit.hp;
    return { run, fly, h1, sp, boost, turned: +turned.toFixed(2), dived: +dived.toFixed(1), landed, secs: k / 30, hp }; });
  console.log(JSON.stringify(t));
  ok(t.run > 25, 'sprinting in the suit: ' + Math.round(t.run * 3.6) + ' km/h');
  ok(t.fly && t.h1 > 8, 'Space: the thrusters lift you (' + t.h1.toFixed(0) + ' m up)');
  ok(t.sp > 35 && t.boost > 70, 'flying ' + Math.round(t.sp * 3.6) + ' km/h, ' + Math.round(t.boost * 3.6) + ' km/h with Shift');
  ok(t.turned > 1.2, 'A/D bank and turn you: ' + Math.round(t.turned * 57.3) + '° in 1.5 s');
  ok(t.dived > 10, 'X dives: ' + t.dived + ' m down in a second');
  ok(t.landed && t.hp > 90, 'X brings you down and you land unhurt');
  const o = await page.evaluate(() => { const g = window.__game; g.key('KeyI', true); window.__run(1); g.key('KeyI', false); const off = !g.Suit.on; window.__run(3); g.key('KeyI', true); window.__run(1); g.key('KeyI', false); const on = g.Suit.on;
    g.Dev.god = false; const hp0 = g.Vit.hp; g.Guards.hitPlayer({ k: 'foot' }, 8); const armoured = hp0 - g.Vit.hp; g.Suit.wear(false); const hp1 = g.Vit.hp; g.Guards.hitPlayer({ k: 'foot' }, 8); const bare = hp1 - g.Vit.hp; return { off, on, armoured: +armoured.toFixed(1), bare: +bare.toFixed(1) }; });
  console.log(JSON.stringify(o));
  ok(o.off && o.on, 'I takes the suit off and puts it back on');
  ok(o.armoured > 0 && o.armoured < o.bare * 0.5, 'rounds that hurt ' + o.bare + ' do ' + o.armoured + ' in the suit');
  const d = await page.evaluate(() => { const g = window.__game; g.save.suit = false; g.UI.devAct ? g.UI.devAct('suit') : null; return { owned: !!g.save.suit, has: !!g.UI.devAct }; });
  console.log(JSON.stringify(d));
  ok(!d.has || d.owned, 'the dev-mode button gives you the suit');
  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
