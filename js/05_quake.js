/* ================= EARTHQUAKES =================
   Every so often (somewhere between twenty and fifty minutes of play; Settings › World › Earthquakes turns them off) the island shakes.
   A low rumble comes first, then the ground heaves for ten to twenty seconds depending on the magnitude: the camera shakes, cars are thrown
   about, walls crack, and buildings round you come down one after another (the bigger the quake, the more: four at magnitude 5.6, a dozen at
   7.2), favouring the ones you can see. It is nobody's fault, so nobody is sued: the city's crews rebuild them over the next few minutes
   (07_ruin.js does the falling and the rebuilding). A banner says how big it was and what it did. */
const Quake = { st: 'off', t: 0, dur: 0, mag: 0, list: [], down: 0, amp: 0, ph: 0, rumbleT: 0 };

Quake.tick = function (dt) {
  const S = Ruin.S(); if (!S.qnext) S.qnext = S.clock + 1200 + Math.random() * 1200;
  if (Quake.st === 'off') {
    if (save.set.quake === false) { if (S.clock > S.qnext) S.qnext = S.clock + 1200 + Math.random() * 1200; return; }
    if (S.clock > S.qnext && App.mode === 'play' && !Race.on && !Rally.on && !Derby.on && !Drag.on && !Mi && !Ruin.anims.length && car.wrecked <= 0) Quake.start();
    return;
  }
  Quake.t += dt; const t = Quake.t, M = Quake.mag;
  if (Quake.st === 'fore') {   /* the rumble before it hits */
    Quake.amp = 0.12 * Math.min(1, t / 2); if (t > 2.6) { Quake.st = 'main'; Quake.t = 0; UI.toast('⚠ EARTHQUAKE', 'bad'); Quake.boom(1); }
  } else {
    const D = Quake.dur; Quake.amp = Math.min(1, t / 1.2) * Math.max(0, Math.min(1, (D - t) / 3)) * (0.75 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 0.9));
    /* the buildings, on their cue */
    for (const q of Quake.list) if (!q.done && t >= q.at) { q.done = true; if (!q.L.rec.down && Chunks.map.get(q.L.ch.key) === q.L.ch) { const a = Math.random() * TAU; Ruin.fall(q.L, 'quake', Math.cos(a), Math.sin(a)); Quake.down++; } }
    /* cracks opening in walls that stay up */
    if (Math.random() < dt * 3 * Quake.amp) Quake.crack();
    Quake.rumbleT -= dt; if (Quake.rumbleT <= 0) { Quake.rumbleT = 1.4; Quake.boom(Quake.amp); }
    if (t >= D) Quake.end();
  }
  /* the ground moving: the camera, and the car thrown about on its springs */
  const A = Quake.amp * (0.6 + (M - 5) * 0.45); Quake.ph += dt;
  if (App.mode === 'play' && !Fly.on) {
    Cam.shake = Math.max(Cam.shake, A * 2.2);
    if (!Foot.on && !Boat.on && car.wrecked <= 0) { const n1 = noise2(Quake.ph * 2.7, 3.1), n2 = noise2(Quake.ph * 2.9, 8.4); car.vx += n1 * A * 4 * dt; car.vz += n2 * A * 4 * dt; car.yaw += noise2(Quake.ph * 1.7, 5.5) * A * 0.5 * dt; }
  }
};
Quake.start = function (mag) {
  const S = Ruin.S(); Quake.mag = mag || 5.6 + Math.random() * 1.6; Quake.st = 'fore'; Quake.t = 0; Quake.dur = 9 + (Quake.mag - 5) * 5; Quake.down = 0; Quake.rumbleT = 0;
  S.qnext = S.clock + 1200 + Math.random() * 1800;
  /* which buildings: ordinary ones in the streets round you (not the one you are in or next to), the ones in view first */
  const n = Math.round((Quake.mag - 5) * 4.5) + 2, cand = [], fx = Math.sin(Cam.chaseYaw || car.yaw), fz = Math.cos(Cam.chaseYaw || car.yaw);
  for (const ch of Chunks.map.values()) for (const L of ch.lots || []) {
    if (L.rec.down || Ruin.S().lots[L.key]) continue; const R = L.rec, x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2, dx = x - Pl.x, dz = z - Pl.z, d = Math.hypot(dx, dz);
    if (d < 35 || d > 480) continue; const look = (dx * fx + dz * fz) / (d || 1);
    cand.push({ L, s: look + Math.random() * 0.8 - d / 900 + Math.min(L.top, 40) / 80 });
  }
  cand.sort((a, b) => b.s - a.s); Quake.list = cand.slice(0, n).map((c, i) => ({ L: c.L, at: 1.2 + (i + Math.random() * 0.8) * (Quake.dur - 4) / Math.max(1, n), done: false }));
  if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 3, 0.5, 0, 90, Snd.sfx);
};
Quake.boom = function (k) { if (!Snd.ok || k < 0.05) return; const t = Snd.ctx.currentTime; Snd.noiseHit(t, 1.8, 0.9 * k, 0, 110, Snd.sfx); Snd.noiseHit(t + 0.1, 1.2, 0.35 * k, 60, 400, Snd.sfx); };
Quake.crack = function () {
  const ccx = Math.floor(Pl.x / CHUNK), ccz = Math.floor(Pl.z / CHUNK), ch = Chunks.get(ccx + ((Math.random() * 3) | 0) - 1, ccz + ((Math.random() * 3) | 0) - 1); if (!ch || !ch.cols.b.length) return;
  const o = ch.cols.b[(Math.random() * ch.cols.b.length) | 0]; if (o[4] - o[5] < 4 || o.yt0 != null) return;
  const f = (Math.random() * 4) | 0, x = f === 0 ? o[0] : f === 1 ? o[2] : o[0] + Math.random() * (o[2] - o[0]), z = f === 2 ? o[1] : f === 3 ? o[3] : o[1] + Math.random() * (o[3] - o[1]);
  BDmg.mark(o, x, o[5] + 1 + Math.random() * (o[4] - o[5] - 2), z, 0.3 + Math.random() * 0.4, 'crack');
};
Quake.end = function () {
  const S = Ruin.S(); S.quakes = (S.quakes || 0) + 1; Quake.st = 'off'; Quake.amp = 0;
  UI.toast('Magnitude ' + Quake.mag.toFixed(1) + ' earthquake · ' + (Quake.down ? Quake.down + ' building' + (Quake.down > 1 ? 's' : '') + ' down · city crews will rebuild ' + (Quake.down > 1 ? 'them' : 'it') : 'no buildings down'), Quake.down ? 'bad' : 'info');
};
