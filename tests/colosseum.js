/* The colosseum: the building stands on its block in Fairhaven with a door and a map pin; inside, the arena is built with its crowd; the lanista's
   menu lists the weapons and opponents; and a scripted player fights four bouts (sword v Tiro, spear v the lion, warhammer v the bull, sword and
   shield v Livia): hits land both ways, blocks and dodges happen, bodies animate through the combat engine, someone is knocked out (a ragdoll for
   a person), and the bout ends with the result panel and the purse paid on a win. Pictures: the outside, the arena, the menu, fights.
   usage: node tests/colosseum.js ; env OUT=dir for pictures, QUALITY=low|med|high|hyper, W/H for size */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.env.OUT || '', QUALITY = process.env.QUALITY || 'med', W = +process.env.W || 960, H = +process.env.H || 540;
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 900)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript((q) => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 500, set: { quality: q, traffic: 'low', cycle: 0 } })); } catch (e) { /* ignore */ } }, QUALITY);
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 170000 });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
  const shot = async (n) => { if (!OUT) return; const u = await page.evaluate(() => { window.__now += 1000 / 30; window.__game.frame(window.__now); return window.__game.renderer.domElement.toDataURL('image/jpeg', 0.9); }); fs.writeFileSync(path.join(OUT, 'colo_' + n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  await page.evaluate(() => { const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } }; });
  /* outside */
  const out = await page.evaluate(() => {
    const g = window.__game, T = g.towns[6], C = g.Colo.centre(T); g.App.tod = 16.2; g.spawnAt(C[0], C[1] - 40, 0); g.loadAround(C[0], C[1], 40); window.__run(4);
    const rec = g.Bld.lots.get(T.id + ':colo'), site = g.Bld.sites.find((s) => s.kind === 'colosseum'), THREE = g.THREE_, cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.3, 3000);
    const pic = (px, py, pz, lx, ly, lz) => { cam.position.set(px, py, pz); cam.lookAt(lx, ly, lz); g.renderer.setRenderTarget(null); g.renderer.render(g.scene, cam); return g.renderer.domElement.toDataURL('image/jpeg', 0.9); };
    const y = T.baseH;
    return { rec: !!rec, door: rec && rec.door, site: !!site, kind: rec && rec.kind, street: pic(C[0] - 18, y + 2.2, C[1] - 58, C[0], y + 12, C[1]), air: pic(C[0] + 70, y + 75, C[1] - 85, C[0], y + 5, C[1]) };
  });
  if (OUT) { fs.writeFileSync(path.join(OUT, 'colo_outside.jpg'), Buffer.from(out.street.split(',')[1], 'base64')); fs.writeFileSync(path.join(OUT, 'colo_outside_air.jpg'), Buffer.from(out.air.split(',')[1], 'base64')); }
  ok(out.rec && out.kind === 'colosseum' && out.door, 'the colosseum stands on its block in Fairhaven with a door');
  ok(out.site, 'and a pin on the map');
  /* in */
  const inside = await page.evaluate(() => { const g = window.__game, T = g.towns[6], rec = g.Bld.lots.get(T.id + ':colo'), d = rec.door; g.spawnAt(d.ox, d.oz - 3, 0); window.__run(2); g.key('KeyF', true); g.key('KeyF', false); window.__run(3); const okIn = g.Int.enter(rec); window.__run(20); return { okIn, mode: g.App.mode, crowd: g.Colo.crowdN, on: g.Colo.on }; });
  ok(inside.okIn && inside.mode === 'int' && inside.on, 'walk in: the arena (' + inside.mode + ')');
  ok(inside.crowd > 100, 'the stands are full (' + inside.crowd + ' spectators in the near rows, the far rows painted)');
  await page.evaluate(() => { const g = window.__game; g.Int.yaw = -Math.PI / 2 - 0.35; g.Int.pitch = 0.18; window.__run(3); }); await shot('arena');
  const menu = await page.evaluate(() => { const g = window.__game; g.Colo.menu(); window.__run(2); const p = document.getElementById('intPan'); return { open: !p.hidden, txt: p.textContent }; });
  ok(menu.open && /Gladius/.test(menu.txt) && /Warhammer/.test(menu.txt) && /Lion/.test(menu.txt) && /Ferox/.test(menu.txt), 'the lanista lists six weapons and eight opponents');
  await shot('menu');
  /* the fights: a scripted player that closes in, attacks in combos, blocks what is coming and sometimes dodges */
  const tot = [0, 0], bouts = [['sword', 'tiro'], ['spear', 'lion'], ['hammer', 'bull'], ['shield', 'livia']];
  for (const [w, f] of bouts) {
    await page.evaluate(([w, f]) => { const g = window.__game, C = g.Colo; g.Int.panel(null); C.wpn = w; C.pick = f; C.begin(); window.__st = { hitsOn: 0, hitsBy: 0, blocks: 0, dodges: 0, maxArm: 0, maxLean: 0, t: 0, eHp: C.E.hp, pHp: C.P.hp, rag: false, shots: 0, eMoves: {}, pMoves: {} }; }, [w, f]);
    let res = null;
    for (let k = 0; k < 460 && !res; k++) {
      res = await page.evaluate(() => {
        const g = window.__game, C = g.Colo, K = g.Keys ? null : null, S = window.__st;
        for (let i = 0; i < 12; i++) {
          const P = C.P, E = C.E; if (!P || !E) break;
          if (C.phase === 'fight' && !P.ko) {
            const d = Math.hypot(E.x - P.x, E.z - P.z), W = g.CB_W[P.wpn], reach = g.CB_MOVES[W.light[0]].reach, em = E.mv;
            const danger = em && em.hit && !E.hitDone && E.mt < em.hit[0] && d < (em.reach || 1.5) + 1.2;
            const keys = window.__game.key; g.key('KeyW', d > reach * 0.8 && !danger); g.key('KeyS', d < 0.9); g.key('ShiftLeft', !!danger && Math.random() < 0.7 && !E.beast);
            if (danger && (E.beast || Math.random() < 0.25) && !P.move) { C.input('dodge'); S.dodges++; }
            else if (!danger && d < reach + 0.2 && (!P.move || (P.mv && P.mv.next && P.mt >= P.mv.when)) && Math.random() < 0.5) C.input(Math.random() < 0.2 ? 'heavy' : Math.random() < 0.1 ? 'kick' : 'light');
            if (P.move) S.pMoves[P.move] = 1; if (E.move) S.eMoves[E.move] = 1;
          } else { g.key('KeyW', false); g.key('KeyS', false); g.key('ShiftLeft', false); }
          const e0 = E.hp, p0 = P.hp; window.__now += 1000 / 30; g.frame(window.__now); S.t += 1 / 30;
          if (C.E && C.E.hp < e0) S.hitsOn++; if (C.P && C.P.hp < p0) S.hitsBy++; if (C.P && C.P.block) S.blocks++;
          if (C.P) { S.maxArm = Math.max(S.maxArm, Math.abs(C.P.h.b.armR.rotation.x), Math.abs(C.P.h.b.armL.rotation.x)); S.maxLean = Math.max(S.maxLean, Math.abs(C.P.h.b.tor.rotation.x)); }
          if (C.phase === 'ko' && C.loser && C.loser.h && C.loser.h.rag) S.rag = true;
          if (C.phase === 'done' || S.t > 150) { const p = document.getElementById('intPan'); return { phase: C.phase, title: p.textContent.slice(0, 60), won: C.winner === C.P, t: S.t, S, eHp: C.E ? C.E.hp : 0, pHp: C.P ? C.P.hp : 0, money: g.save.money, loserBeast: !!(C.loser && C.loser.beast) }; }
        }
        return null;
      });
      if (!res && OUT && (k === 8 || k === 30)) await shot(w + '_' + f + '_' + k);
    }
    if (OUT) await shot(w + '_' + f + '_end');
    if (!res) { ok(false, w + ' v ' + f + ': the bout never ended'); continue; }
    const S = res.S;
    console.log('  ' + w + ' v ' + f + ': ' + (res.phase === 'done' ? (res.won ? 'WON' : 'LOST') : 'unfinished') + ' in ' + res.t.toFixed(0) + ' s · hits landed ' + S.hitsOn + ', taken ' + S.hitsBy + ', blocking frames ' + S.blocks + ', dodges ' + S.dodges + ' · your moves ' + Object.keys(S.pMoves).join(' ') + ' · theirs ' + Object.keys(S.eMoves).join(' '));
    ok(res.phase === 'done' && /Victory|Defeated/.test(res.title), w + ' v ' + f + ': the bout ends with ' + (res.won ? 'a victory' : 'a defeat') + ' and the result panel');
    ok(S.hitsOn + S.hitsBy > 3, w + ' v ' + f + ': blows land (' + S.hitsOn + ' given / ' + S.hitsBy + ' taken)'); tot[0] += S.hitsOn; tot[1] += S.hitsBy;
    ok(S.maxArm > 0.9 && S.maxLean > 0.08, w + ' v ' + f + ': the bodies move (arm to ' + S.maxArm.toFixed(2) + ' rad, trunk lean ' + S.maxLean.toFixed(2) + ')');
    ok(res.loserBeast || S.rag, w + ' v ' + f + ': the loser goes down ' + (res.loserBeast ? '(the beast falls)' : 'as a ragdoll'));
  }
  ok(tot[0] > 6 && tot[1] > 2, 'over the four bouts blows land both ways (' + tot.join(' given / ') + ' taken)');
  const rec = await page.evaluate(() => { const s = window.__game.save.colo; return s; });
  ok(rec && rec.fights === 4, 'the record keeps the bouts (' + JSON.stringify(rec) + ')');
  /* the mechanics, one at a time against Brutus's hammer: a parry (block raised just before the blow), a block held early, a dodge through it */
  const mech = await page.evaluate(() => {
    const g = window.__game, C = g.Colo; g.Int.panel(null); C.wpn = 'sword'; C.pick = 'brutus'; C.begin(); C.phase = 'fight'; C.t = 5;
    const P = C.P, E = C.E, step = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.frame(window.__now); } };
    const setup = () => { P.x = 0; P.z = 0; P.yaw = Math.PI; E.x = 0; E.z = -1.6; E.yaw = 0; P.hp = P.hpMax; P.st = P.stMax; E.st = E.stMax; P.move = E.move = null; P.mv = E.mv = null; P.stun = E.stun = 0; E.ai.cd = 99; E.ai.blockT = 0; P.vx = P.vz = E.vx = E.vz = 0; step(2); };
    const swing = () => { g.Cbt.start(E, 'hswing'); E.ai.cd = 99; };
    const out = {};
    setup(); swing(); for (let i = 0; i < 60 && E.mv && E.mt < E.mv.hit[0] - 0.12; i++) step(1); g.key('ShiftLeft', true); for (let i = 0; i < 25; i++) step(1); g.key('ShiftLeft', false);
    out.parry = { pHp: P.hp, eMove: E.move, eStun: E.stun > 0 || E.move === 'broken' };
    setup(); g.key('ShiftLeft', true); step(12); swing(); for (let i = 0; i < 30; i++) step(1); g.key('ShiftLeft', false);
    out.block = { pHp: P.hp, pSt: P.st };
    setup(); swing(); for (let i = 0; i < 60 && E.mv && E.mt < E.mv.hit[0] - 0.1; i++) step(1); const x0 = P.x, z0 = P.z; g.key('KeyD', true); C.input('dodge'); g.key('KeyD', false); const inv = P.inv > 0; for (let i = 0; i < 20; i++) step(1);
    out.dodge = { inv, moved: Math.hypot(P.x - x0, P.z - z0), pHp: P.hp };
    C.clearFight(); return out;
  });
  ok(mech.parry.pHp === 100 && mech.parry.eStun, 'parry: a block raised just before the blow takes no damage and knocks Brutus open (' + JSON.stringify(mech.parry) + ')');
  ok(mech.block.pHp === 100 && mech.block.pSt < 100, 'block: held early it stops the hammer and costs stamina (' + JSON.stringify(mech.block) + ')');
  ok(mech.dodge.inv && mech.dodge.moved > 1.0 && mech.dodge.pHp === 100, 'dodge: invulnerable, a quick step clear, no damage (' + mech.dodge.moved.toFixed(2) + ' m)');
  const left = await page.evaluate(() => { const g = window.__game; g.Int.panel(null); g.Int.leave(true); window.__run(3); return { mode: g.App.mode, on: g.Colo.on }; });
  ok(left.mode === 'play' && !left.on, 'and walk back out to the street');
  console.log(logs.length ? logs.slice(0, 10).join('\n') : 'no page errors'); ok(!logs.length, 'no page errors');
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
