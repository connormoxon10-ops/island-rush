/* ================= GHOST CARS: race your own best =================
   Your best run on each rally stage, each racetrack lap and the drag strip is recorded (where the car was, ten times a second) and kept in the
   save. Next time you run it, a see-through copy of the car that set it drives alongside, exactly as you did, and a readout says how far up or
   down on it you are (+0.42 behind, -0.30 ahead), measured where you are on the road. Beat it and the new run becomes the ghost.
   Settings › World › Ghost car turns them off. */
const Ghost = { rec: null, best: null, key: '', mesh: null, mat: null, el: null, lastK: -1, gap: 0, show: false, hz: 10 };
const GHOST_MAX = 14;   /* how many runs are kept (the oldest is dropped) */

Ghost.on = function () { return save.set.ghost !== false; };
Ghost.S = function () { if (!save.ghost) save.ghost = {}; return save.ghost; };
/* which timed run is going on, and its clock: { key, t (s since the start), label } or null */
Ghost.ctx = function () {
  if (Rally.on && Rally.phase === 'run') return { key: 'rally:' + RY.stage, t: Rally.clock, label: 'stage' };
  if (Drag.on && Drag.phase === 'run' && Drag.clock >= Drag.tGreen) return { key: 'drag:' + save.car, t: Drag.clock - Drag.tGreen, label: 'run' };
  if (Race.on && Race.phase === 'run' && Race.me && !Race.me.fin) { const me = Race.me, k = Math.max(0, me.k), t0 = me.cross[k] != null ? me.cross[k] : 0; return { key: 'lap:' + (Track.name || 'track'), t: Race.clock - t0, label: 'lap', lap: k }; }
  return null;
};
/* every frame of play */
Ghost.tick = function (dt) {
  const C = Ghost.ctx();
  /* a run just ended: was it a best? */
  if (!C && Ghost.rec) Ghost.end();
  if (!C) { Ghost.hide(); return; }
  if (Ghost.rec && (Ghost.rec.key !== C.key || (C.lap != null && C.lap !== Ghost.rec.lap))) Ghost.end(C);
  if (!Ghost.rec) Ghost.begin(C);
  const R = Ghost.rec; if (C.t >= R.next) { R.next = C.t + 1 / Ghost.hz; R.p.push(+C.t.toFixed(2), +car.x.toFixed(1), +car.y.toFixed(2), +car.z.toFixed(1), +car.yaw.toFixed(3)); }
  Ghost.drive(C);
};
Ghost.begin = function (C) {
  Ghost.rec = { key: C.key, lap: C.lap, car: save.car, p: [], next: 0, t0: C.t };
  const B = Ghost.S()[C.key]; Ghost.best = Ghost.on() && B && B.p && B.p.length > 10 ? B : null; Ghost.key = C.key; Ghost.i = 0; Ghost.gap = 0;
  if (Ghost.best) Ghost.build(B.car); else Ghost.hide();
};
/* the run is over: C is the next one (a new lap) or null; the finish time comes from the mode */
Ghost.end = function (C) {
  const R = Ghost.rec; Ghost.rec = null; if (!R || R.p.length < 50) return;
  let t = null;
  if (R.key.startsWith('rally:') && Rally.on && Rally.phase === 'done') t = Rally.clock + (Rally.penalty || 0);
  else if (R.key.startsWith('drag:') && Drag.me && Drag.me.tFin >= 0 && !Drag.me.foul) t = Drag.me.tFin - Drag.tGreen;
  else if (R.key.startsWith('lap:') && Race.me && R.lap != null) { const me = Race.me, k = R.lap + 1; if (me.cross[k] != null) t = me.cross[k] - (me.cross[R.lap] != null ? me.cross[R.lap] : 0); }
  if (!(t > 0)) return;
  const G = Ghost.S(), B = G[R.key];
  if (!B || t < B.t) {
    G[R.key] = { t: +t.toFixed(3), car: R.car, p: R.p, at: Date.now() };
    const keys = Object.keys(G); if (keys.length > GHOST_MAX) { keys.sort((a, b) => (G[a].at || 0) - (G[b].at || 0)); delete G[keys[0]]; }
    writeSave(); if (B) UI.toast('👻 New best ' + (R.key.startsWith('lap:') ? 'lap' : 'run') + ': ' + t.toFixed(2) + ' s (' + (t - B.t).toFixed(2) + ') · that is your ghost now', 'good'); else UI.toast('👻 Ghost saved: race it next time', 'info');
  }
};
/* the see-through car */
Ghost.build = function (id) {
  if (Ghost.mesh && Ghost.mesh.userData.gid === id) { Ghost.mesh.visible = true; return; }
  Ghost.hide(true); const d = CAR_BY_ID[id] || CUR;
  if (!Ghost.mat) Ghost.mat = new THREE.MeshStandardMaterial({ color: 0x8fdcff, emissive: new THREE.Color(0x2a6a9a), emissiveIntensity: 0.6, roughness: 0.3, transparent: true, opacity: 0.32, depthWrite: false });
  const g = buildCarModel(d, 0x8fdcff, {}); const S = g.userData.wrec && g.userData.wrec.S; wheelsRemove(g);
  g.traverse((o) => { if (o.isMesh) { o.material = Ghost.mat; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 4; } });
  if (S) { const cyl = new THREE.CylinderGeometry(1, 1, 1, 18).rotateZ(Math.PI / 2); for (const w of S.wheels) { const m = new THREE.Mesh(cyl, Ghost.mat); m.scale.set(w.w, w.r, w.r); m.position.set(w.x, w.r, w.z); m.renderOrder = 4; g.add(m); } }
  g.userData.gid = id; g.userData.rig = null; Ghost.mesh = g; scene.add(g);
};
Ghost.hide = function (dispose) {
  if (!Ghost.mesh) return; if (!dispose) { Ghost.mesh.visible = false; if (Ghost.el) Ghost.el.hidden = true; return; }
  scene.remove(Ghost.mesh); Ghost.mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); Ghost.mesh = null; if (Ghost.el) Ghost.el.hidden = true;
};
/* where the ghost was at time t, and how far ahead or behind you are */
Ghost.drive = function (C) {
  const B = Ghost.best, m = Ghost.mesh; if (!B || !m) return; const P = B.p, n = P.length / 5;
  let i = Ghost.i; while (i < n - 2 && P[(i + 1) * 5] <= C.t) i++; while (i > 0 && P[i * 5] > C.t) i--; Ghost.i = i;
  const a = i * 5, b = Math.min(n - 1, i + 1) * 5, k = P[b] > P[a] ? clamp((C.t - P[a]) / (P[b] - P[a]), 0, 1) : 0;
  if (C.t > P[(n - 1) * 5] + 2) { m.visible = false; } else { m.visible = true; m.position.set(lerp(P[a + 1], P[b + 1], k), lerp(P[a + 2], P[b + 2], k), lerp(P[a + 3], P[b + 3], k)); m.rotation.set(0, P[a + 4] + angDiff(P[a + 4], P[b + 4]) * k, 0); }
  /* the gap: the ghost's time at the point on its line nearest to you */
  let bj = -1, bd = 1e18; const j0 = Math.max(0, (Ghost.gi || 0) - 30), j1 = Math.min(n - 1, (Ghost.gi || 0) + 60);
  for (let j = j0; j <= j1; j++) { const dx = P[j * 5 + 1] - car.x, dz = P[j * 5 + 3] - car.z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; bj = j; } }
  if (bd > 40 * 40) for (let j = 0; j < n; j++) { const dx = P[j * 5 + 1] - car.x, dz = P[j * 5 + 3] - car.z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; bj = j; } }
  if (bj >= 0) { Ghost.gi = bj; Ghost.gap = C.t - P[bj * 5]; }
  Ghost.hud(C);
};
Ghost.hud = function (C) {
  if (!Ghost.el) { const st = document.createElement('style'); st.textContent = '#ghost{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:31;background:rgba(8,12,20,.72);border-radius:10px;padding:4px 12px;font:700 20px Rajdhani,system-ui,sans-serif;color:#fff;pointer-events:none;letter-spacing:.03em}#ghost small{font-size:12px;color:#9fd8ff;margin-right:6px;font-weight:600}#ghost.ahead b{color:#3fd06a}#ghost.behind b{color:#ff5a4a}';
    document.head.appendChild(st); Ghost.el = document.createElement('div'); Ghost.el.id = 'ghost'; document.body.appendChild(Ghost.el); }
  const g = Ghost.gap, h = '<small>👻 best ' + Ghost.best.t.toFixed(2) + '</small><b>' + (g >= 0 ? '+' : '−') + Math.abs(g).toFixed(2) + '</b>';
  Ghost.el.hidden = false; Ghost.el.className = g < 0 ? 'ahead' : 'behind'; if (Ghost.el.innerHTML !== h) Ghost.el.innerHTML = h;
};
