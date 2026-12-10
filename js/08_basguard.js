/* ================= FORT BASTION'S GUARDS =================
   Soldiers in helmets, vests and camouflage, carrying rifles: some walk patrol routes round the base and the harbour, some stand their posts
   (the gate, the headquarters, the motor pool, the helipads, the quay) and one watches from each fence tower.
   They see in a cone in front of them, out to about 45 m by day (less at night unless a searchlight is on you), and they hear you close by
   if you run. Buildings, containers and walls block their sight; the chain-link fence doesn't. Crouch (N, or hold Ctrl) and you are much
   harder to see and silent; standing still in cover is safest.
   Seen for long enough (the eye at the top of the screen fills), a guard raises the ALARM: everyone near runs to where you were seen and
   opens fire when they have a line on you. There's no blood and nobody dies: their rounds knock you down, and when you've taken too many you
   are KNOCKED OUT and wake up in hospital. If they lose you they search, then go back to their posts.
   Sneak up behind a guard who hasn't seen you and press E: a takedown knocks him out for a couple of minutes. A guard who finds one of
   his mates on the ground raises the alarm. */
const BSG = { RANGE: 45, FOV: 1.05, FOV_ALERT: 1.9, HEAR_RUN: 14, HEAR_WALK: 5, SEE_T: 1.6, FIRE_R: 70, DMG: 7, DOWN_T: 140, LOSE_T: 14, SEARCH_T: 28 };
const Guards = { list: [], built: false, alarm: 0, alarmT: 0, sus: 0, eye: null, near: null, sirenT: 0, shots: [], lastSeen: null, active: false };

/* ---------- the roster: posts and patrol loops, in Fort Bastion's local metres ---------- */
Guards.plan = function () {
  const F = BASTION.FENCE, H = BASTION.H, A = BASTION.APRON, L = BS_L, G = [];
  const post = (u, v, yaw, y) => G.push({ kind: 'post', u, v, yaw, y: y == null ? H : y });
  const patrol = (pts, y) => G.push({ kind: 'patrol', pts, y: y == null ? H : y });
  post(-F + 6, 13, -Math.PI / 2); post(-F + 6, -13, -Math.PI / 2);                          /* the gate */
  post(L.hq[0] - 5, L.hq[1] + L.hq[3] / 2 + 3, 0); post(L.hq[0] + 5, L.hq[1] + L.hq[3] / 2 + 3, 0);   /* the HQ door */
  post(SV.u0 - 5, SV.v0 - 4, -Math.PI / 2); post(SV.u0 - 5, SV.v1 + 4, -Math.PI / 2);   /* the TEMPEST vault's ramp (08_suit.js) */
  post(L.shed[0] - 25, L.shed[1] + 20, 0.3); post(L.yard[0] + 30, L.yard[1] + 10, -1.2);        /* the motor pool */
  for (const p of L.pads) post(p[0] + 14, p[1] - 8, -2.2);                                       /* the helipads */
  post(BS_HB.u0 + 12, -20, -Math.PI / 2, A); post(BS_HB.u0 + 30, 30, -1.3, A);                    /* the quay */
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; G.push({ kind: 'tower', u: Math.cos(a) * F, v: Math.sin(a) * F, yaw: Math.atan2(Math.cos(a), Math.sin(a)), y: H + 8.3 }); }
  /* patrols */
  patrol([[-260, 20], [-40, 20], [-40, 60], [-260, 60]]);                                     /* the motor pool road */
  patrol([[-80, -70], [40, -70], [40, -125], [-80, -125]]);                                    /* round the HQ */
  patrol([[60, -90], [120, -90], [120, -200], [60, -200]]);                                    /* the barracks */
  patrol([[70, 10], [200, 10], [200, 70], [70, 70]]);                                          /* the pads */
  patrol([[-170, 95], [-90, 95], [-90, 145], [-170, 145]]);                                    /* the tank yard */
  patrol([[-220, -20], [-150, -20], [-150, -90], [-220, -90]]);                                /* the fuel farm */
  const ring = []; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; ring.push([Math.cos(a) * (F - 22), Math.sin(a) * (F - 22)]); } patrol(ring);
  const ring2 = ring.slice().reverse().map((p) => [p[0] * 0.9, p[1] * 0.9]); patrol(ring2);
  patrol([[BS_HB.u0 + 15, -60], [BS_HB.u0 + 15, 60], [BS_HB.u1 - 20, 60], [BS_HB.u1 - 20, -60]], A);   /* the harbour */
  patrol([[-F - 10, 15], [BS_HB.u1 + 10, 15], [BS_HB.u1 + 10, -15], [-F - 10, -15]]);                /* the road down */
  Guards.roster = G;
};
const BSG_CAMO = [0x5a6340, 0x4d5536, 0x6b6448].map(lc), BSG_SKIN = [0, 1, 2, 3, 4, 5];
Guards.make = function (r, i) {
  const rnd = mulberry32(900 + i * 17), skin = PSKIN[BSG_SKIN[Math.floor(rnd() * 6)]], top = BSG_CAMO[Math.floor(rnd() * 3)], fem = rnd() < 0.15;
  const app = { s: 0.97 + rnd() * 0.08, hs: 1, skin, hair: PHAIR[Math.floor(rnd() * 3)], shirt: top, pants: BSG_CAMO[1], shoe: PSHOE[0], sleeve: true, bag: false, bagc: PSHOE[0], kid: false, stout: 1.0 + rnd() * 0.08,
    hat: { k: 'helmet', c: lc(0x4a5233) }, glasses: false, glassC: null, shorts: false, fem, hst: fem ? 'pony' : 'short', beard: !fem && rnd() < 0.25, old: false, skirt: 0, tights: false, coat: false };
  const X = BASTION.X, Z = BASTION.Z, p0 = r.kind === 'patrol' ? r.pts[0] : [r.u, r.v];
  return { r, app, x: X + p0[0], z: Z + p0[1], y: r.y, yaw: r.yaw || 0, v: 0, ph: rnd() * TAU, state: 'stand', seed: 50 + i * 3.1, tilt: 0, t: 0, vx: 0, vz: 0, vy: 0, spin: 0, phone: false, air: false, lieT: 0, wave: 0, jump: false,
    rifle: 1, aim: 0, mode: r.kind === 'patrol' ? 'patrol' : 'post', wi: 1, see: 0, downT: 0, fireT: 1 + rnd(), burst: 0, lookT: 0, lookA: 0, id: i, gy: r.y, home: { x: X + p0[0], z: Z + p0[1], yaw: r.yaw || 0 } };
};
Guards.build = function () { if (Guards.built || !Bastion.s) return; Guards.built = true; Guards.plan(); Guards.list = Guards.roster.map((r, i) => Guards.make(r, i)); Guards.hud(); };
/* the eye: how close you are to being seen */
Guards.hud = function () {
  const d = document.createElement('div'); d.id = 'bsEye'; d.style.cssText = 'position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:30;pointer-events:none;font:700 14px Rajdhani,sans-serif;color:#fff;text-shadow:0 1px 3px #000;display:none;text-align:center';
  d.innerHTML = '<div class="t">👁</div><div style="width:120px;height:7px;background:rgba(0,0,0,.55);border-radius:4px;overflow:hidden;margin-top:2px"><div class="b" style="height:100%;width:0;background:#ffd23a"></div></div>';
  document.body.appendChild(d); Guards.eye = d;
};

/* ---------- seeing ---------- */
/* is the straight line from (ax, ay, az) to (bx, by, bz) blocked by a building, a container or a wall? (2D slab test against Fort Bastion's boxes) */
Guards.blocked = function (ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dz = bz - az, lo = Math.min(ay, by);
  for (const B of Bastion.boxes) {
    if (B.see || B[4] < lo + 0.3) continue; if (Math.max(ax, bx) < B[0] || Math.min(ax, bx) > B[2] || Math.max(az, bz) < B[1] || Math.min(az, bz) > B[3]) continue;
    let t0 = 0, t1 = 1; const sl = (p, d, mn, mx) => { if (Math.abs(d) < 1e-9) return p >= mn && p <= mx; let a = (mn - p) / d, b = (mx - p) / d; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); return t0 <= t1; };
    if (sl(ax, dx, B[0], B[2]) && sl(az, dz, B[1], B[3]) && t1 > 0.02 && t0 < 0.98) { const yy = lerp(ay, by, (t0 + t1) / 2); if (B[4] > yy && B[5] < yy) return true; }
  }
  return false;
};
/* where the player is and what they are in */
Guards.target = function () {
  if (Foot.on) return { x: Foot.x, y: Foot.y + (Foot.sneak ? 0.75 : 1.3), z: Foot.z, k: 'foot', sneak: !!Foot.sneak, run: Foot.speed > 3.5, v: Foot.speed };
  if (Fly.on && Fly.p) return { x: Fly.p.x, y: Fly.p.y, z: Fly.p.z, k: 'air', sneak: false, run: true, v: Fly.p.speed || 0 };
  if (Para.on && Para.p) return { x: Para.p.x, y: Para.p.y, z: Para.p.z, k: 'para', sneak: false, run: false, v: 0 };
  return { x: car.x, y: car.y + 1.4, z: car.z, k: 'car', sneak: false, run: true, v: Math.abs(car.speed) };
};
/* how much guard g sees of the player this frame: 0 (not at all) to about 2 (in plain sight, close) */
Guards.sight = function (g, T, night) {
  const dx = T.x - g.x, dz = T.z - g.z, d = Math.hypot(dx, dz), ey = g.y + (g.r.kind === 'tower' ? 1.9 : 1.6); if (d > 130) return 0;
  const lit = Bastion.lights.some((Lt) => Lt.mesh && Lt.mesh.visible && Math.abs(angDiff(Lt.mesh.rotation.y, Math.atan2(T.x - BASTION.X - Lt.u, T.z - BASTION.Z - Lt.v))) < 0.12);
  let range = BSG.RANGE * (night && !lit ? 0.55 : 1) * (T.sneak ? 0.5 : T.run ? 1.25 : 1) * (g.mode === 'alert' || g.mode === 'search' ? 1.5 : 1) * (T.k === 'car' || T.k === 'air' ? 2.2 : 1) * (g.r.kind === 'tower' ? 1.3 : 1);
  if (T.k === 'foot' && T.v < 0.3) range *= 0.8;
  const fov = g.mode === 'alert' ? BSG.FOV_ALERT : BSG.FOV, rel = Math.abs(angDiff(g.yaw + (g.lookA || 0), Math.atan2(dx, dz)));
  let s = 0;
  if (d < range && rel < fov && !Guards.blocked(g.x, ey, g.z, T.x, T.y, T.z)) s = clamp(1.6 * (1 - d / range) + 0.35, 0, 2) * (rel < fov * 0.5 ? 1 : 0.6);
  const hear = T.k === 'foot' ? (T.sneak ? 0 : T.run ? BSG.HEAR_RUN : BSG.HEAR_WALK * (T.v > 0.3 ? 1 : 0)) : T.k === 'car' ? 40 : 0;
  if (d < hear) s = Math.max(s, 0.6);
  return s;
};

/* ---------- every frame ---------- */
Guards.update = function (dt) {
  if (!Bastion.s) return; const d0 = Math.hypot(Pl.x - BASTION.X, Pl.z - BASTION.Z);
  if (d0 < BASTION.R + 1500 && !Guards.built) Guards.build();
  if (!Guards.built) return;
  Guards.active = d0 < BASTION.R + 300 && App.mode === 'play' && !Vit.dead;
  if (d0 > BASTION.R + 2500 && (Guards.alarm > 0 || Guards.list.some((g) => g.mode !== 'patrol' && g.mode !== 'post'))) Guards.reset();
  if (!Guards.active) { Guards.eye.style.display = 'none'; return; }
  const T = Guards.target(), night = (App.tod || 12) < 6.5 || (App.tod || 12) > 19.5; let worst = 0, near = null, nd = 1e9;
  for (const g of Guards.list) {
    g.t += dt;
    if (g.mode === 'down') { g.downT -= dt; g.state = 'down'; g.v = 0; if (g.downT <= 0) { g.mode = 'search'; g.searchT = BSG.SEARCH_T; g.state = 'stand'; g.tilt = 0; g.lieT = 0; } continue; }
    /* sight and suspicion */
    const s = Guards.sight(g, T, night);
    if (s > 0) { g.see = Math.min(1.2, g.see + s * dt / BSG.SEE_T); g.lastT = 0; g.last = { x: T.x, z: T.z }; } else { g.see = Math.max(0, g.see - dt * 0.18); g.lastT = (g.lastT || 0) + dt; }
    if (g.see >= 1 && g.mode !== 'alert') Guards.raise(g, T);
    if (g.mode !== 'alert') worst = Math.max(worst, g.see);
    /* a mate on the ground */
    if (g.mode === 'patrol' || g.mode === 'post') for (const o of Guards.list) if (o !== g && o.mode === 'down' && !o.found && Math.hypot(o.x - g.x, o.z - g.z) < 18 && !Guards.blocked(g.x, g.y + 1.6, g.z, o.x, o.y + 0.3, o.z)) { o.found = true; UI.toast('A guard found his mate on the ground', 'bad'); Guards.raise(g, { x: o.x, z: o.z }); break; }
    Guards.think(g, T, s, dt);
    /* the takedown: from behind, close, unseen */
    if (Foot.on && g.mode !== 'alert' && g.r.kind !== 'tower') { const dx = Foot.x - g.x, dz = Foot.z - g.z, dd = Math.hypot(dx, dz); if (dd < 1.9 && Math.abs(angDiff(g.yaw, Math.atan2(dx, dz))) > 1.9 && Math.abs(Foot.y - g.y) < 1 && dd < nd) { nd = dd; near = g; } }
  }
  Guards.near = near;
  /* the alarm: everyone alerted shares the last sighting; it dies down when nobody has seen you for a while */
  const alerted = Guards.list.filter((g) => g.mode === 'alert'); Guards.alarm = alerted.length ? 1 : Math.max(0, Guards.alarm - dt * 0.1);
  if (alerted.length) { const fresh = alerted.reduce((a, g) => (g.lastT < a.lastT ? g : a), alerted[0]); if (fresh.lastT < 1) Guards.lastSeen = fresh.last; }
  if (Guards.alarm > 0.5) { Guards.sirenT -= dt; if (Guards.sirenT <= 0 && Snd.ok) { Guards.sirenT = 1.6; const t = Snd.ctx.currentTime; Snd.tone(t, 520, 0.8, 'sawtooth', 0.05, 1800, 0.05, Snd.sfx); Snd.tone(t + 0.8, 760, 0.8, 'sawtooth', 0.05, 1800, 0.05, Snd.sfx); } }
  /* the eye on the HUD */
  const e = Guards.eye; Guards.sus = worst;
  if (worst > 0.02 || Guards.alarm > 0.5) { e.style.display = 'block'; const al = Guards.alarm > 0.5, b = e.querySelector('.b'); b.style.width = (al ? 100 : Math.round(worst * 100)) + '%'; b.style.background = al ? '#ff3b2e' : worst > 0.6 ? '#ff9a2a' : '#ffd23a'; e.querySelector('.t').textContent = al ? '🚨 ALARM · they are shooting' : worst > 0.6 ? '👁 They\'ve nearly seen you' : '👁 Someone is looking'; }
  else e.style.display = 'none';
  Guards.tracers(dt);
};
Guards.raise = function (g, T) {
  const fresh = Guards.alarm < 0.5; g.mode = 'alert'; g.see = 1; g.last = { x: T.x, z: T.z }; g.lastT = 0; g.fireT = 0.6 + Math.random() * 0.5;
  for (const o of Guards.list) if (o !== g && o.mode !== 'down' && Math.hypot(o.x - g.x, o.z - g.z) < 220) { o.mode = 'alert'; o.last = { x: T.x, z: T.z }; o.lastT = 0.5; o.fireT = 1 + Math.random(); }
  if (fresh) { UI.banner('The guards are onto you · get out of sight', 'SPOTTED!'); if (Snd.ok) Snd.beep(1200, 0.2); }
};
Guards.reset = function () {
  Guards.alarm = 0; Guards.lastSeen = null;
  for (const g of Guards.list) { g.mode = g.r.kind === 'patrol' ? 'patrol' : 'post'; g.see = 0; g.x = g.home.x; g.z = g.home.z; g.yaw = g.home.yaw; g.aim = 0; g.state = 'stand'; g.found = false; g.downT = 0; g.wi = 1; g.tilt = 0; }
};
/* moving and acting */
Guards.think = function (g, T, s, dt) {
  const X = BASTION.X, Z = BASTION.Z; let tx = null, tz = null, run = false;
  if (g.mode === 'patrol') { const P = g.r.pts[g.wi % g.r.pts.length]; tx = X + P[0]; tz = Z + P[1]; if (Math.hypot(tx - g.x, tz - g.z) < 1.5) { g.wi++; g.pause = 1.5 + Math.random() * 2; } }
  else if (g.mode === 'post') { g.lookT -= dt; if (g.lookT <= 0) { g.lookT = 3 + Math.random() * 4; g.lookTo = (Math.random() - 0.5) * 1.6; } g.lookA = (g.lookA || 0) + ((g.lookTo || 0) - (g.lookA || 0)) * Math.min(1, dt * 1.5); if (Math.hypot(g.home.x - g.x, g.home.z - g.z) > 1.5) { tx = g.home.x; tz = g.home.z; } else g.yaw += angDiff(g.yaw, g.home.yaw) * Math.min(1, dt * 2); }
  else if (g.mode === 'search') { g.searchT -= dt; if (g.searchT <= 0) { g.mode = g.r.kind === 'patrol' ? 'patrol' : 'post'; } else if (g.last && Math.hypot(g.last.x - g.x, g.last.z - g.z) > 3) { tx = g.last.x; tz = g.last.z; } else { g.lookA = Math.sin(g.t * 1.3) * 1.2; } }
  else if (g.mode === 'alert') {
    const L = g.lastT < 0.5 ? g.last : Guards.lastSeen || g.last, dd = L ? Math.hypot(L.x - g.x, L.z - g.z) : 0, sees = s > 0.25 && T.k !== 'para';
    if (g.lastT > BSG.LOSE_T) { g.mode = 'search'; g.searchT = BSG.SEARCH_T; g.aim = 0; }
    else if (sees && dd < BSG.FIRE_R) { g.yaw += angDiff(g.yaw, Math.atan2(T.x - g.x, T.z - g.z)) * Math.min(1, dt * 8); g.aim = Math.min(1, g.aim + dt * 4); Guards.fire(g, T, dt); }
    else if (L && dd > 6) { tx = L.x; tz = L.z; run = true; g.aim = Math.max(0, g.aim - dt * 2); }
  }
  if (g.r.kind === 'tower') { tx = null; if (g.mode !== 'alert') { g.lookA = Math.sin(g.t * 0.4 + g.id) * 1.3; } }
  if (g.pause > 0) { g.pause -= dt; tx = null; }
  if (tx != null) {
    const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz), sp = run ? 4.6 : 1.45, want = Math.atan2(dx, dz);
    g.yaw += angDiff(g.yaw, want) * Math.min(1, dt * 5); const go = Math.min(sp, d / Math.max(dt, 1e-3)) * Math.max(0, Math.cos(angDiff(g.yaw, want)));
    let nx = g.x + Math.sin(g.yaw) * go * dt, nz = g.z + Math.cos(g.yaw) * go * dt;
    if (footBlockedAt(nx, nz)) { const side = g.id % 2 ? 1 : -1; nx = g.x + Math.sin(g.yaw + side * 1.2) * go * dt; nz = g.z + Math.cos(g.yaw + side * 1.2) * go * dt; if (footBlockedAt(nx, nz)) { nx = g.x; nz = g.z; if (g.mode === 'patrol') g.wi++; } }
    g.x = nx; g.z = nz; g.v += (go - g.v) * Math.min(1, dt * 8); g.state = g.v > 0.25 ? 'walk' : 'stand';
  } else { g.v *= Math.max(0, 1 - dt * 8); g.state = 'stand'; }
  if (g.r.kind !== 'tower') { groundAt(g.x, g.z, _bgG); g.y += (_bgG.h - g.y) * Math.min(1, dt * 12); }
  g.ph += TAU * g.v / pedCyc(Math.max(g.v, 0.3), g.app) * dt;
};
const _bgG = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false };
/* shooting: short bursts; the closer and slower you are, the more of them hit. Nobody bleeds: hits knock you about and wear you down */
Guards.fire = function (g, T, dt) {
  g.fireT -= dt; if (g.fireT > 0) return;
  if (g.burst <= 0) g.burst = 3 + Math.floor(Math.random() * 3);
  g.burst--; g.fireT = g.burst > 0 ? 0.11 : 0.7 + Math.random() * 0.8;
  const d = Math.hypot(T.x - g.x, T.z - g.z), mz = g.y + 1.45, s = Math.sin(g.yaw), c = Math.cos(g.yaw), mx = g.x + s * 0.75 + c * 0.12, mzz = g.z + c * 0.75 - s * 0.12;
  const pHit = clamp(0.55 - d / 140 - (T.sneak ? 0.15 : 0) - Math.min(0.25, T.v * 0.03), 0.06, 0.55) * (T.k === 'car' ? 1.6 : 1) * (T.k === 'air' ? 0.8 : 1), hit = Math.random() < pHit;
  const miss = hit ? 0.2 : 1.2 + d * 0.04, ex = T.x + (Math.random() - 0.5) * miss * 2, ey = T.y + (Math.random() - 0.5) * miss, ez = T.z + (Math.random() - 0.5) * miss * 2;
  Guards.shots.push({ a: [mx, mz, mzz], b: [ex, ey, ez], t: 0.05 });
  emit(Part.fire, mx, mz, mzz, 0, 0, 0, 0.06, 0.5, 1.5, 1, 0.8, 0.4, 1, 0);
  if (Snd.ok && Math.hypot(g.x - Pl.x, g.z - Pl.z) < 160) { const t = Snd.ctx.currentTime, k = clamp(1 - d / 160, 0.15, 1); Snd.noiseHit(t, 0.07, 0.35 * k, 400, 5000, Snd.sfx); Snd.noiseHit(t, 0.25, 0.12 * k, 60, 600, Snd.sfx); }
  if (hit) Guards.hitPlayer(T, BSG.DMG); else emit(Part.smoke, ex, Math.max(ey - 1, terrainHeight(ex, ez) + 0.1), ez, 0, 1, 0, 0.6, 0.3, 0.8, 0.5, 0.45, 0.38, 0.6, 0.2);
};
Guards.hitPlayer = function (T, dmg) {
  if (T.k === 'foot' && Suit.on) dmg *= SUIT.ARMOUR;   /* the powered suit shrugs most of it off */
  if (T.k === 'foot') { Vit.hurt(dmg, 'Knocked out by Fort Bastion\'s guards'); Cam.shake = Math.max(Cam.shake, 0.4); }
  else if (T.k === 'car') { if (Tank.mine()) Tank.hit(dmg * 0.15, 'rifle'); else { car.health -= dmg * 0.5; if (car.health <= 0) { car.wrecked = 3; Vit.hurt(100, 'Knocked out by Fort Bastion\'s guards'); } } }
  else if (T.k === 'air' && Fly.p) { Fly.p.bdmg = (Fly.p.bdmg || 0) + dmg * 0.25; if (Fly.p.bdmg > 100) Fly.crash('Shot down by Fort Bastion\'s guards', false); }
  if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.05, 0.4, 2000, 8000, Snd.sfx);
};
/* tracer streaks */
const _bgLM = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85 });
Guards.tracers = function (dt) {
  if (!Guards.line) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 6), 3)); Guards.line = new THREE.LineSegments(g, _bgLM); Guards.line.frustumCulled = false; scene.add(Guards.line); }
  const A = Guards.line.geometry.attributes.position.array; let n = 0;
  for (const s of Guards.shots) { s.t -= dt; if (s.t <= 0 || n >= 64) continue; const k = 0.35 + Math.random() * 0.3; for (let i = 0; i < 3; i++) { A[n * 6 + i] = lerp(s.a[i], s.b[i], k - 0.3); A[n * 6 + 3 + i] = lerp(s.a[i], s.b[i], Math.min(1, k + 0.3)); } n++; }
  Guards.shots = Guards.shots.filter((s) => s.t > 0); Guards.line.geometry.setDrawRange(0, n * 2); Guards.line.geometry.attributes.position.needsUpdate = true; Guards.line.visible = n > 0;
};
/* E: a takedown */
Guards.key = function (code) {
  if ((code === 'KeyE' || code === 'Enter') && Guards.near && Foot.on) { Guards.takedown(Guards.near); return true; }
  return false;
};
Guards.takedown = function (g) {
  g.mode = 'down'; g.downT = BSG.DOWN_T; g.state = 'down'; g.found = false; g.vx = Math.sin(Foot.yaw) * 1.5; g.vz = Math.cos(Foot.yaw) * 1.5; g.vy = 1; g.see = 0; g.aim = 0; Guards.near = null;
  Fight.punch && Fight.punch(); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.12, 0.5, 100, 1200, Snd.sfx); UI.toast('Takedown · he\'ll be out for a couple of minutes', 'good');
};
Guards.prompt = function (pr) {
  if (!Guards.near || !Foot.on) return false; const h = (TouchIn.on ? '<em>TAP</em> ' : '<em>E</em> ') + 'Takedown · knock the guard out quietly';
  if (pr._h !== h) { pr._h = h; pr.innerHTML = h; } pr.hidden = false; return true;
};

/* ---------- drawing: posed with the pedestrians (writePeds), with a helmet, a vest and a rifle ---------- */
Guards.pose = function (time, dt) {
  if (!Guards.built) return; const cx = camera.position.x, cz = camera.position.z;
  for (const g of Guards.list) {
    const d2 = (g.x - cx) ** 2 + (g.z - cz) ** 2; if (d2 > 170 * 170) { if (g.hu) g.hu.seen = HU.frame; continue; }
    if (g.mode === 'down') { if (!g.hu || !g.hu.rag) g.air = false; g.state = 'down'; pedPose(g, time, dt, false, d2 > 780); if (g.hu && g.hu.rag) g.hu.rag.gy = g.y - 0.02; }
    else pedPose(g, time, dt, false, d2 > 780);
    if (g.hu && g.kitOn !== g.hu) Guards.kit(g);
    if (g.gun) { const k = g.aim; g.gun.position.set(lerp(0.06, 0.12, k), lerp(-0.12, 0.2, k), lerp(0.24, 0.3, k)); g.gun.rotation.set(lerp(-0.9, -0.08, k), lerp(0.55, 0.05, k), lerp(-0.4, 0, k)); g.gun.visible = g.mode !== 'down'; }
  }
};
let _bgKit = null;
Guards.kit = function (g) {
  if (!_bgKit) {
    const OL = lc(0x3d4529), OLD = lc(0x2c3220), BLK = lc(0x15161a), GM = lc(0x2a2c30), BOX = ni(new THREE.BoxGeometry(1, 1, 1)), CY = ni(new THREE.CylinderGeometry(1, 1, 1, 8)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
    const v = new GB(0, 0, false), put = (gb, g2, x, y, z, w, h, d, c, rx) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx || 0, 0, 0)), S.set(w, h, d)); gb.geo(g2, M, c, 0); };
    /* the plate carrier: front and back plates, side straps, magazine pouches, a radio */
    put(v, BOX, 0, -0.06, 0.03, 0.34, 0.36, 0.27, OL); for (let i = 0; i < 3; i++) put(v, BOX, -0.09 + i * 0.09, -0.16, 0.175, 0.075, 0.12, 0.05, OLD); put(v, BOX, 0.13, 0.04, -0.12, 0.07, 0.14, 0.05, BLK); put(v, CY, 0.13, 0.16, -0.12, 0.006, 0.18, 0.006, BLK);
    put(v, BOX, 0, 0.12, 0.155, 0.22, 0.06, 0.02, OLD);
    /* the rifle: stock, receiver, magazine, handguard, barrel, sight */
    const r = new GB(0, 0, false); put(r, BOX, 0, 0, -0.2, 0.05, 0.11, 0.22, GM); put(r, BOX, 0, 0.01, 0.05, 0.055, 0.08, 0.3, BLK); put(r, BOX, 0, -0.09, 0.08, 0.04, 0.14, 0.06, GM, 0.25); put(r, BOX, 0, -0.06, -0.02, 0.035, 0.1, 0.04, BLK, -0.3);
    put(r, BOX, 0, 0.01, 0.3, 0.055, 0.065, 0.22, OLD); put(r, CY, 0, 0.012, 0.5, 0.011, 0.24, 0.011, BLK, Math.PI / 2); put(r, BOX, 0, 0.07, 0.06, 0.03, 0.04, 0.1, BLK);
    _bgKit = { vest: v.mesh(MAT.prop, true, false).geometry, rifle: r.mesh(MAT.prop, true, false).geometry };
  }
  const b = g.hu.b, vest = new THREE.Mesh(_bgKit.vest, MAT.prop), gun = new THREE.Mesh(_bgKit.rifle, MAT.prop); vest.castShadow = gun.castShadow = true;
  b.chest.add(vest); b.chest.add(gun); g.gun = gun; g.kitOn = g.hu;
};
