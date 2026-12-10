/* ================= ZOMBIE NIGHT =================
   Every so often, when night falls, the dead rise. Survive until dawn.
   When: at 22:00 on one night in four (the first night after you get this update is a sure thing), or any time from the phone's ZOMBIE NIGHT app.
   The night: four minutes of real time, the clock running on to 04:00, then dawn. The streets empty (everyone is hiding), a green fog rolls in,
   a siren wails, and the dead claw their way up out of the ground around you, more and more as the night goes on:
     WALKERS  slow, shambling, arms out, a dragging foot
     RUNNERS  sprint at you, arms flailing
     BRUTES   big and slow, hit hard and take a lot of stopping
   They come for you wherever you are. On foot they bite (keep moving); at a car that has stopped they pound on it and wreck it. Run them down
   (fast enough and they stay down), or fight: punches and kicks knock them back and finish them. A body crumbles to ash after a few seconds.
   Dawn: the rest burn away in the sunrise and you are paid for surviving and for every one you put down. Get WASTED and the night ends for you.
   Each zombie is a full Human (the pedestrian bodies and gait, 07_peds.js) with a zombie look and pose, posed alongside the pedestrians. */
const ZOM = { LEN: 240, MAXN: 30, R0: 18, R1: 48, BITE: 8, PAY: 5000, KILL: 100, CHANCE: 0.25 };
const Zom = { on: false, list: [], left: 0, kills: 0, spawnT: 0, groanT: 0, sirenT: 0, prevTod: null, hud: null, prevPunch: -1, startTod: 22 };
const _zg = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false }, _zfog = lc(0x16210f);

Zom.S = function () { if (save.zom) return save.zom; let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.zom; } catch (e) { r = null; } save.zom = { nights: (r && r.nights | 0) || 0, survived: (r && r.survived | 0) || 0, best: (r && r.best | 0) || 0, first: !!(r && r.first) }; return save.zom; };

/* ---------- a zombie's look: a pedestrian gone grey-green, clothes filthy and dark ---------- */
const ZSKIN = [0x8fa37a, 0x7d8f6c, 0x9aa48a, 0x6f7f62].map(lc), _zc = new THREE.Color(), _zd = new THREE.Color(0x2e221c);
function zomLook(kind) {
  const a = pedRandomLook(); a.kid = false; a.old = false; a.hat = null; a.glasses = false; a.sun = false; a.bag = false; a.phone = false;
  a.skin = ZSKIN[(Math.random() * ZSKIN.length) | 0]; const dirty = (c, k) => _zc.copy(c).lerp(_zd, k).clone();
  a.shirt = dirty(a.shirt, 0.55); a.pants = dirty(a.pants, 0.45); if (a.sleeve === false) a.sleeve = true; a.hair = dirty(a.hair, 0.3); a.shoe = dirty(a.shoe, 0.5);
  if (kind === 'brute') { a.stout = 1.35; a.s = 1.12; } else a.stout = Math.min(a.stout || 1, 1.05);
  return a;
}

/* ---------- starting and ending ---------- */
Zom.start = function () {
  if (Zom.on || App.mode !== 'play') return; const S = Zom.S(); S.nights++; S.first = true; writeSave();
  Zom.on = true; Zom.left = ZOM.LEN; Zom.kills = 0; Zom.spawnT = 1.5; Zom.groanT = 2; Zom.sirenT = 4; Zom.list = []; App.tod = Zom.startTod;
  document.body.classList.add('zom'); Zom.ui(true); if (Peds.list) for (const p of Peds.list) if (!p.keep) p.state = 'gone';
  UI.banner('ZOMBIE NIGHT', 'The dead are rising · survive until dawn · run them down or fight them off'); Snd.fail();
};
Zom.end = function (survived) {
  if (!Zom.on) return; Zom.on = false; const S = Zom.S();
  for (const z of Zom.list) if (z.state !== 'dead') Zom.kill(z, 0, 0, true);
  const pay = survived ? ZOM.PAY + Zom.kills * ZOM.KILL : Zom.kills * Math.round(ZOM.KILL / 2); save.money += pay; if (survived) S.survived++; if (Zom.kills > S.best) S.best = Zom.kills; writeSave();
  if (survived) { App.tod = 5.7; UI.banner('DAWN', 'You survived Zombie Night · ' + Zom.kills + ' put down · +' + money(pay)); Snd.win(); }
  else UI.toast('Zombie Night is over for you · ' + Zom.kills + ' put down' + (pay ? ' · +' + money(pay) : ''), 'bad');
  document.body.classList.remove('zom'); Zom.ui(false);
};

/* ---------- each frame ---------- */
Zom.update = function (dt) {
  /* the schedule: one night in four at 22:00 (the first one after the update for sure) */
  if (!Zom.on) { const t = App.tod; if (Zom.prevTod != null && save.set.cycle && Zom.prevTod < 22 && t >= 22 && App.mode === 'play' && !Mi && !Race.on && !Rally.on && !Derby.on && !Drag.on) { const S = Zom.S(); if (!S.first || Math.random() < ZOM.CHANCE) Zom.start(); } Zom.prevTod = t; Zom.tidy(dt); return; }
  Zom.prevTod = App.tod;
  if (Vit.dead) { Zom.end(false); return; }
  Zom.left -= dt; const prog = 1 - Zom.left / ZOM.LEN; App.tod = (Zom.startTod + 6 * clamp(prog, 0, 1)) % 24;
  if (Zom.left <= 0) { Zom.end(true); return; }
  /* the siren at the start, groans through the night */
  if (Zom.sirenT > 0) { Zom.sirenT -= dt; Snd.loopSet('zsiren', 420 + 260 * (0.5 + 0.5 * Math.sin(App.time * 1.6)), 0.05 * Math.min(1, Zom.sirenT), 'sawtooth', 1400); }
  Zom.groanT -= dt; if (Zom.groanT <= 0 && Snd.ok) { Zom.groanT = 0.9 + Math.random() * 1.6; const live = Zom.list.filter((z) => z.state !== 'dead'); if (live.length) { const z = live[(Math.random() * live.length) | 0], d = Math.hypot(z.x - Pl.x, z.z - Pl.z), v = 0.09 * clamp(1 - d / 60, 0, 1); if (v > 0.005) { const t = Snd.ctx.currentTime, f = z.kind === 'brute' ? 62 : 85 + Math.random() * 40; Snd.tone(t, f, 0.9, 'sawtooth', v, 380, 0.15); Snd.tone(t + 0.05, f * 1.5, 0.7, 'sawtooth', v * 0.4, 500, 0.2); } } }
  /* more of them as the night goes on */
  const live = Zom.list.reduce((n, z) => n + (z.state !== 'dead' ? 1 : 0), 0), want = Math.round(8 + (ZOM.MAXN - 8) * prog);
  Zom.spawnT -= dt; if (live < want && Zom.spawnT <= 0) { Zom.spawnT = 0.7; Zom.spawn(); }
  /* your punches */
  if (Foot.on && Fight.t >= 0 && Fight.t < Zom.prevPunch) Zom.punch(); if (Foot.on && Fight.t >= 0 && Zom.prevPunch < 0) Zom.punch(); Zom.prevPunch = Foot.on ? Fight.t : -1;
  for (const z of Zom.list) Zom.step(z, dt);
  Zom.tidy(dt); Zom.hudTick();
};
/* up out of the ground somewhere around you, behind you if possible, never in the sea or inside a building */
Zom.spawn = function () {
  camera.getWorldDirection(_zv); for (let k = 0; k < 14; k++) {
    const a = Math.random() * TAU, r = ZOM.R0 + Math.random() * (ZOM.R1 - ZOM.R0), x = Pl.x + Math.sin(a) * r, z = Pl.z + Math.cos(a) * r;
    if (k < 9 && (Math.sin(a) * _zv.x + Math.cos(a) * _zv.z) > 0.35) continue;
    groundAt(x, z, _zg); if (_zg.water || footBlockedAt(x, z) || Math.abs(_zg.h - Pl.y) > 12) continue;
    const roll = Math.random(), kind = roll < 0.14 ? 'brute' : roll < 0.45 ? 'runner' : 'walker';
    const zz = { zom: true, kind, app: zomLook(kind), x, y: _zg.h - 1.8, z, gy: _zg.h, yaw: Math.atan2(Pl.x - x, Pl.z - z), v: 0, ph: Math.random() * TAU, state: 'emerge', t: 0, seed: Math.random() * 20, hp: kind === 'brute' ? 260 : kind === 'runner' ? 70 : 100,
      vt: kind === 'runner' ? 4.3 + Math.random() * 0.6 : kind === 'brute' ? 1.1 : 1.0 + Math.random() * 0.5, atk: 0, atkT: 0.6, vx: 0, vz: 0, vy: 0, tilt: 0, spin: 0 };
    Zom.list.push(zz); for (let i = 0; i < 6; i++) emit(Part.smoke, x + (Math.random() - 0.5), _zg.h + 0.1, z + (Math.random() - 0.5), (Math.random() - 0.5), 0.6, (Math.random() - 0.5), 1.2, 0.6, 1.2, 0.32, 0.27, 0.2, 0.6, -0.2);
    return true;
  }
  return false;
};
const _zv = new THREE.Vector3(), _zo = {};
Zom.step = function (z, dt) {
  z.t += dt; if (z.atk > 0) z.atk = Math.max(0, z.atk - dt * 2.2);
  if (z.state === 'dead') return;
  if (z.state === 'emerge') { groundAt(z.x, z.z, _zg); z.gy = _zg.h; const e = Math.min(1, z.t / 1.5); z.y = z.gy - (1 - sm01(e)) * 1.8; z.yaw += angDiff(z.yaw, Math.atan2(Pl.x - z.x, Pl.z - z.z)) * Math.min(1, dt * 3); if (e >= 1) { z.state = 'chase'; z.t = 0; } return; }
  if (z.state === 'down') { if (!z.air) { if (z.t > 2.4) { z.state = 'rise'; z.t = 0; } } else { z.x += z.vx * dt; z.z += z.vz * dt; } return; }
  if (z.state === 'rise') { if (z.t > 0.9) { z.state = 'chase'; z.t = 0; } return; }
  /* chasing you */
  const tx = Pl.x, tz = Pl.z, dx = tx - z.x, dz = tz - z.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
  z.yaw += angDiff(z.yaw, want) * Math.min(1, dt * (z.kind === 'runner' ? 6 : 2.5));
  const reach = Foot.on ? 1.05 : 2.6, close = d < reach;
  const vT = close ? 0 : z.vt * (z.kind === 'walker' ? 0.85 + 0.25 * Math.max(0, Math.sin(z.ph)) : 1);   /* (walkers lurch, dragging a foot) */
  z.v += (vT - z.v) * Math.min(1, dt * 4);
  let nx = z.x + Math.sin(z.yaw) * z.v * dt, nz = z.z + Math.cos(z.yaw) * z.v * dt;
  if (footBlockedAt(nx, nz)) { const s = (z.seed % 2 < 1 ? 1 : -1); for (const a of [0.8, -0.8, 1.6, -1.6]) { const yy = z.yaw + a * s, qx = z.x + Math.sin(yy) * z.v * dt, qz = z.z + Math.cos(yy) * z.v * dt; if (!footBlockedAt(qx, qz)) { nx = qx; nz = qz; break; } else { nx = z.x; nz = z.z; } } }
  z.x = nx; z.z = nz;
  /* keep apart from each other */
  for (const o of Zom.list) { if (o === z || o.state === 'dead' || o.state === 'emerge') continue; const ex = z.x - o.x, ez = z.z - o.z, e2 = ex * ex + ez * ez; if (e2 < 0.45 && e2 > 1e-6) { const e = Math.sqrt(e2), k = (0.67 - e) * 0.5; z.x += ex / e * k; z.z += ez / e * k; } }
  groundAt(z.x, z.z, _zg); z.gy = _zg.h; z.y = _zg.h + 0.09; z.ph += TAU * z.v / pedCyc(Math.max(0.3, z.v), z.app) * dt;
  /* the attack: a bite on foot, pounding on a stopped car */
  z.atkT -= dt;
  if (close && z.atkT <= 0) {
    z.atkT = z.kind === 'runner' ? 0.9 : 1.3; z.atk = 1;
    if (Foot.on && Foot.state === 'walk' && Math.abs(Foot.y - z.y) < 1.5) { Vit.hurt(ZOM.BITE * (z.kind === 'brute' ? 2 : 1), z.kind === 'brute' ? 'Mauled by a brute' : 'Zombie bite'); Snd.punch && Snd.punch(); }
    else if (!Foot.on && !Fly.on && !Boat.on && !Para.on && Math.abs(car.speed) < 4) { car.health = Math.max(0, car.health - (z.kind === 'brute' ? 4 : 1.5)); Snd.crash(3 + (z.kind === 'brute' ? 4 : 0)); Cam.shake = Math.max(Cam.shake, 0.25); }
  }
  /* run down by your car: fast enough and they stay down */
  if (!Foot.on && !Fly.on && !Boat.on && car.y < (z.gy || 0) + 1.9 && car.y + 1.6 > (z.gy || 0)) { const sp = Math.abs(car.speed); if (sp > 3.5) { const s = Math.sin(car.yaw), c = Math.cos(car.yaw); for (let k = 0; k < 3; k++) { const qx = car.x + s * CIRC[k][0], qz = car.z + c * CIRC[k][0], ex = z.x - qx, ez = z.z - qz, rr = CIRC[k][1] + 0.35; if (ex * ex + ez * ez < rr * rr) { Zom.hitBy(z, car.vx, car.vz, sp * 14); break; } } } }
};
Zom.hitBy = function (z, vx, vz, dmg) {
  z.hp -= dmg; Snd.crash(6 + Math.min(10, dmg / 30)); Cam.shake = Math.max(Cam.shake, 0.5);
  for (let i = 0; i < 8; i++) emit(Part.spark, z.x, z.gy + 1, z.z, vx * 0.2 + (Math.random() - 0.5) * 4, 2 + Math.random() * 3, vz * 0.2 + (Math.random() - 0.5) * 4, 0.5, 0.3, 0, 0.35, 0.05, 0.04, 1, 9);
  if (z.hp <= 0) Zom.kill(z, vx, vz, false); else { z.state = 'down'; z.t = 0; z.air = false; z.vx = vx * 0.5; z.vz = vz * 0.5; z.vy = 2.5; }
};
Zom.kill = function (z, vx, vz, dawn) { if (z.state === 'dead') return; if (!dawn) { Zom.kills++; Daily.ev('zombie'); } z.state = 'dead'; z.dawn = !!dawn; z.t = 0; z.vx = vx * 0.6 || (Math.random() - 0.5) * 2; z.vz = vz * 0.6 || (Math.random() - 0.5) * 2; z.vy = 2 + Math.hypot(vx, vz) * 0.15; };
/* your punch: whoever is in front of you, within reach */
Zom.punch = function () {
  const F = Foot, s = Math.sin(F.body), c = Math.cos(F.body), heavy = Fight.heavy || false;
  for (const z of Zom.list) { if (z.state !== 'chase' && z.state !== 'rise') continue; const dx = z.x - F.x, dz = z.z - F.z, d = Math.hypot(dx, dz); if (d > 1.55 || (dx * s + dz * c) / (d || 1) < 0.45) continue;
    Zom.hitBy(z, s * 5, c * 5, (heavy ? 55 : 38) * (z.kind === 'brute' ? 0.7 : 1)); break; }
};
/* the dead crumble to ash; at dawn they all go up in smoke */
Zom.tidy = function (dt) {
  for (let i = Zom.list.length - 1; i >= 0; i--) { const z = Zom.list[i]; if (z.state !== 'dead') continue;
    if (z.t > (z.dawn ? 1.2 : 4) && Math.random() < dt * 20) emit(Part.smoke, z.x + (Math.random() - 0.5), z.gy + 0.3, z.z + (Math.random() - 0.5), (Math.random() - 0.5) * 0.5, 0.8, (Math.random() - 0.5) * 0.5, 1.5, 0.7, 1.5, 0.22, 0.2, 0.18, 0.7, -0.3);
    if (z.t > (z.dawn ? 3 : 6)) { if (z.hu) { Human.dispose(z.hu); HU.live.delete(z.hu); z.hu.dead = true; } Zom.list.splice(i, 1); } else z.t += 0; }
  if (!Zom.on) for (const z of Zom.list) z.t += dt;
};
/* posed alongside the pedestrians (writePeds calls this before it clears away bodies nobody drew) */
Zom.pose = function (time, dt) {
  if (!Zom.list.length) return; const cx = camera.position.x, cz = camera.position.z;
  for (const z of Zom.list) {
    const d2 = (z.x - cx) ** 2 + (z.z - cz) ** 2; if (d2 > 160 * 160) { if (z.hu) z.hu.seen = HU.frame; continue; }
    if (z.state === 'dead' || z.state === 'down') { const was = z.state, p = z; p.state = 'down'; if (!p.hu || !p.hu.rag) p.air = false; pedPose(p, time, dt, false, d2 > 780); if (p.hu && p.hu.rag) { p.hu.rag.gy = z.gy - 0.02; } p.state = was; continue; }
    const st = z.state; z.state = st === 'chase' ? 'chase' : 'stand'; pedPose(z, time, dt, false, d2 > 780); z.state = st;
    if (z.hu && z.eyesOn !== z.hu) Zom.eyes(z);
  }
};
/* faint glowing eyes, so you can pick them out in the dark */
const _zeG = new THREE.SphereGeometry(0.012, 6, 4), _zeM = new THREE.MeshBasicMaterial({ color: 0xc8ff4a });
Zom.eyes = function (z) { const hd = z.hu.b.head; for (const sx of [-1, 1]) { const e = new THREE.Mesh(_zeG, _zeM); e.position.set(sx * 0.032, 0.122, 0.08); hd.add(e); } z.eyesOn = z.hu; };
/* the zombie body language, applied inside pedPose (07_peds.js) */
function zomPose(p, time, sd, sp1, o) {
  const run = p.kind === 'runner' && p.v > 2;
  o.aL = 1.3 + 0.18 * Math.sin(time * 2.1 + sd); o.aR = 1.2 + 0.2 * Math.sin(time * 1.7 + sd * 2); o.eL = 0.22; o.eR = 0.34; o.spread = 0.14; o.wrL = o.wrR = -0.25;
  o.lean += 0.2; o.hroll += 0.3 * Math.sin(sd * 3.1) + 0.08 * Math.sin(time * 1.3 + sd); o.nod += 0.22; o.gyaw += 0.12 * Math.sin(time * 0.9 + sd);
  if (run) { o.aL = 0.4 + 1.2 * Math.max(0, -sp1); o.aR = 0.4 + 1.2 * Math.max(0, sp1); o.eL = o.eR = 0.8; o.lean += 0.12; o.spread = 0.3; }
  if (p.state === 'emerge') { const e = Math.min(1, p.t / 1.5); o.aL = o.aR = 2.6 - e * 1.2; o.eL = o.eR = 0.4; o.spread = 0.35; o.lean = 0.35 * (1 - e); }
  if (p.atk > 0) { const u = 1 - p.atk; o.aR = lerp(o.aR, 2.3, Math.sin(u * Math.PI)); o.eR = lerp(o.eR, 0.1, Math.sin(u * Math.PI)); o.aL = lerp(o.aL, 1.9, Math.sin(u * Math.PI) * 0.7); o.lean += 0.15 * Math.sin(u * Math.PI); o.nod += 0.2 * Math.sin(u * Math.PI); }
}

/* ---------- the night's look and the HUD ---------- */
Zom.fog = function () { if (!Zom.on || !scene.fog) return; scene.fog.color.lerp(_zfog, 0.55); scene.fog.density *= 1.35; };
Zom.ui = function (on) {
  let el = document.getElementById('zomHud');
  if (!el && on) {
    el = document.createElement('div'); el.id = 'zomHud'; document.body.appendChild(el); const v = document.createElement('div'); v.id = 'zomV'; document.body.appendChild(v);
    const st = document.createElement('style'); st.textContent = '#zomHud{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:12;background:rgba(20,30,14,.82);border:1px solid #6f9a4a;color:#c8f29a;font-family:var(--ui);font-weight:700;letter-spacing:.06em;padding:6px 16px;border-radius:16px;white-space:nowrap;pointer-events:none;text-shadow:0 0 8px rgba(120,220,60,.5)}#zomHud b{color:#fff}#zomV{position:fixed;inset:0;pointer-events:none;z-index:3;display:none;background:radial-gradient(ellipse at center,transparent 45%,rgba(30,60,10,.45) 100%)}body.zom #zomV{display:block}';
    document.head.appendChild(st);
  }
  if (el) el.hidden = !on;
};
Zom.hudTick = function () { const el = document.getElementById('zomHud'); if (!el) return; const s = Math.max(0, Math.ceil(Zom.left)), live = Zom.list.filter((z) => z.state !== 'dead').length;
  const h = '🧟 ZOMBIE NIGHT · <b>' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '</b> TO DAWN · <b>' + Zom.kills + '</b> DOWN · ' + live + ' AROUND'; if (el._h !== h) { el._h = h; el.innerHTML = h; } };
/* the phone app */
Zom.phoneHtml = function () {
  const S = Zom.S(); let h = '<p class="ph-empty" style="margin:0 0 8px">' + (Zom.on ? 'It’s happening. Survive until dawn: ' + Math.ceil(Zom.left) + ' s · ' + Zom.kills + ' put down.' : 'One night in four at 22:00 the dead rise. Or don’t wait.') + '</p>';
  if (!Zom.on) h += '<button type="button" class="ph-row" data-zom="start"><span class="ph-av s">🧟</span><span><b>Start Zombie Night now</b><small>Four minutes until dawn · ' + money(ZOM.PAY) + ' for surviving + ' + money(ZOM.KILL) + ' a kill</small></span></button>';
  h += '<p class="ph-empty" style="margin:8px 0 0">Nights ' + S.nights + ' · survived ' + S.survived + ' · best ' + S.best + ' put down</p>'; return h;
};
Zom.phoneAct = function (a) { if (a === 'start') { Phone.toggle(false); Zom.start(); } };
