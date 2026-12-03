/* ================= MORE LIFE: small birds, deer on the roads at night, dolphins =================
   - Small birds (pigeons in the towns, sparrows and finches in the country) peck about in little flocks on the pavements, squares and fields.
     Come at them in a car, or run at them on foot, and the whole flock bursts up in a clatter of wings, wheels away and settles again further on.
     Drawn as three instanced meshes (bodies, left wings, right wings), so a sky full of them costs three draw calls.
   - At night, driving the country roads through the woods and fields, now and then deer step out of the trees ahead and cross. Caught in the
     headlights their eyes shine, and one may stop dead in the road and stare before it bolts. Slow down.
   - Out at sea in a boat, a pod of dolphins comes to ride along beside you: they keep pace, surface, and leap clear of the water in arcs. */
const Birds = { list: [], flocks: [], mBody: null, mL: null, mR: null, N: 160, t: 0, spawnT: 0 };
const Deer = { t: 30, eyes: null };
const Dolph = { pod: [], t: 40, grp: null };
const _bwlM = new THREE.Matrix4(), _bwlQ = new THREE.Quaternion(), _bwlE = new THREE.Euler(), _bwlS = new THREE.Vector3(), _bwlP = new THREE.Vector3(), _bwlC = new THREE.Color();

/* ---------- small birds ---------- */
Birds.init = function () {
  if (Birds.mBody) return;
  const body = new THREE.SphereGeometry(0.5, 8, 6); body.scale(0.16, 0.13, 0.3); body.translate(0, 0.07, 0);
  const head = new THREE.SphereGeometry(0.5, 7, 5); head.scale(0.1, 0.1, 0.11); head.translate(0, 0.14, 0.13);
  const bg = THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeBufferGeometries([body, head]) : body;
  const wL = new THREE.BoxGeometry(0.2, 0.012, 0.12); wL.translate(-0.1, 0, 0); const wR = new THREE.BoxGeometry(0.2, 0.012, 0.12); wR.translate(0.1, 0, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  Birds.mBody = new THREE.InstancedMesh(bg, mat, Birds.N); Birds.mL = new THREE.InstancedMesh(wL, mat, Birds.N); Birds.mR = new THREE.InstancedMesh(wR, mat, Birds.N);
  for (const m of [Birds.mBody, Birds.mL, Birds.mR]) { m.count = 0; m.frustumCulled = false; m.castShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
};
/* a flock of n on the ground at (x, z) */
Birds.flock = function (x, z, n, town) {
  Birds.init(); if (Birds.list.length + n > Birds.N) return null;
  const F = { x, z, st: 'ground', t: 0, town, vx: 0, vz: 0, home: null }, pal = town ? [0x5a5e66, 0x6a6e78, 0x4a4c52, 0x8a8a90] : [0x7a5a3a, 0x8a6a46, 0x6a6458, 0xa08a5a];
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.random() * 3.2, b = { F, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: 0, yaw: Math.random() * TAU, ph: Math.random() * TAU, peck: Math.random() * 2, vy: 0, ox: Math.cos(a) * d, oz: Math.sin(a) * d, oy: Math.random() * 2, s: 0.8 + Math.random() * 0.4, col: pal[(Math.random() * pal.length) | 0] }; b.y = terrainHeight(b.x, b.z); Birds.list.push(b); }
  Birds.flocks.push(F); return F;
};
/* somewhere for a flock: a pavement or square in a town, or a field in the country, not on a road, not in the sea */
Birds.spot = function (x, z) {
  const h = terrainHeight(x, z); if (h < 0.6) return null; if (findNearestRoadPoint(x, z, _np) && _np.dist < 5) return null;
  if (solidHit(x, h + 0.3, z, 0.6)) return null; return { x, z, town: !!townAt(x, z, 20) };
};
Birds.update = function (dt) {
  if (!Birds.mBody && !(App.mode === 'play')) return; Birds.t += dt;
  const px = Pl.x, pz = Pl.z, cs = Math.abs(car.speed), foot = Foot.on;
  /* new flocks out ahead, old ones gone when far */
  Birds.spawnT -= dt; if (Birds.spawnT <= 0 && App.mode === 'play' && !Fly.on && !Boat.on && !Rally.on && !Drag.on && !Derby.on) { Birds.spawnT = 1.2;
    for (let i = Birds.flocks.length - 1; i >= 0; i--) { const F = Birds.flocks[i]; if (Math.hypot(F.x - px, F.z - pz) > 260) Birds.drop(F); }
    if (Birds.flocks.length < 6) { const a = Math.random() * TAU, d = 60 + Math.random() * 100, s = Birds.spot(px + Math.cos(a) * d, pz + Math.sin(a) * d); if (s) Birds.flock(s.x, s.z, 6 + ((Math.random() * 10) | 0), s.town); } }
  if (!Birds.mBody) return;
  /* the flocks: a threat sends them up; in the air they wheel away and come down again */
  for (const F of Birds.flocks) {
    F.t += dt; const dx = F.x - px, dz = F.z - pz, d = Math.hypot(dx, dz) || 1;
    const scare = F.st === 'ground' && ((!foot && cs > 4 && d < 14 + cs * 0.9) || (foot && d < 4.5 + (Foot.state === 'run' ? 4 : 0)));
    if (scare) { F.st = 'up'; F.t = 0; F.vx = dx / d * 7 + (Math.random() - 0.5) * 4; F.vz = dz / d * 7 + (Math.random() - 0.5) * 4; F.alt = 6 + Math.random() * 8; if (Snd.ok && Snd.noiseHit && d < 60) Snd.noiseHit(Snd.ctx.currentTime, 0.5, 0.12 * (1 - d / 60), 1800, 6000, Snd.sfx); }
    if (F.st === 'up') {   /* climb away, curving, then look for somewhere to land */
      const turn = Math.sin(F.t * 0.9 + F.x) * 0.6 * dt, c = Math.cos(turn), s = Math.sin(turn), vx = F.vx * c - F.vz * s; F.vz = F.vx * s + F.vz * c; F.vx = vx;
      F.x += F.vx * dt; F.z += F.vz * dt; if (F.t > 5 + Math.random() * 0.02) { const L = Birds.spot(F.x + F.vx * 3, F.z + F.vz * 3); if (L && Math.hypot(L.x - px, L.z - pz) > 25) { F.st = 'down'; F.tx = L.x; F.tz = L.z; } else if (F.t > 14) F.st = 'gone'; }
    } else if (F.st === 'down') { const ex = F.tx - F.x, ez = F.tz - F.z, el = Math.hypot(ex, ez); if (el < 0.8) { F.st = 'ground'; F.t = 0; } else { const sp = Math.min(8, el * 1.2); F.x += ex / el * sp * dt; F.z += ez / el * sp * dt; } }
  }
  for (let i = Birds.flocks.length - 1; i >= 0; i--) if (Birds.flocks[i].st === 'gone') Birds.drop(Birds.flocks[i]);
  /* each bird: on the ground pecking and hopping, or flying in loose formation round the flock's centre */
  const B = Birds.list; let n = 0;
  for (const b of B) {
    const F = b.F, g = terrainHeight(b.x, b.z); b.ph += dt;
    if (F.st === 'ground') { const tx = F.x + b.ox, tz = F.z + b.oz; b.x += (tx - b.x) * Math.min(1, dt * 3); b.z += (tz - b.z) * Math.min(1, dt * 3); b.y += (g - b.y) * Math.min(1, dt * 6); b.flap = 0;
      b.peck -= dt; if (b.peck < 0) { b.peck = 0.6 + Math.random() * 2.2; if (Math.random() < 0.35) { b.ox += (Math.random() - 0.5) * 0.8; b.oz += (Math.random() - 0.5) * 0.8; b.yaw = Math.random() * TAU; } } }
    else { const ty = (F.st === 'down' ? Math.max(g, terrainHeight(F.x, F.z) + Math.min(F.alt || 8, Math.hypot(F.tx - F.x, F.tz - F.z) * 0.4)) : g + (F.alt || 8) * Math.min(1, F.t * 0.6)) + b.oy;
      const tx = F.x + b.ox * 1.6 + Math.sin(b.ph * 1.3) * 0.8, tz = F.z + b.oz * 1.6 + Math.cos(b.ph * 1.1) * 0.8; const vx = (tx - b.x) * 4, vz = (tz - b.z) * 4;
      b.x += vx * dt; b.z += vz * dt; b.y += (ty - b.y) * Math.min(1, dt * 2.5); if (vx * vx + vz * vz > 0.5) b.yaw = Math.atan2(vx, vz); b.flap = 1; }
    if (n >= Birds.N) break;
    const pk = F.st === 'ground' && b.peck < 0.25 ? 0.6 : 0, hop = F.st === 'ground' && b.peck > 1.8 ? Math.abs(Math.sin(b.ph * 14)) * 0.05 : 0;
    _bwlE.set(pk, b.yaw, 0, 'YXZ'); _bwlQ.setFromEuler(_bwlE); _bwlS.setScalar(b.s); _bwlP.set(b.x, b.y + hop, b.z); _bwlM.compose(_bwlP, _bwlQ, _bwlS); Birds.mBody.setMatrixAt(n, _bwlM); _bwlC.setHex(b.col); Birds.mBody.setColorAt(n, _bwlC);
    const fl = b.flap ? Math.sin(b.ph * 26) * 0.9 : -0.15;
    for (const [m, sgn] of [[Birds.mL, 1], [Birds.mR, -1]]) { _bwlE.set(pk, b.yaw, sgn * fl, 'YXZ'); _bwlQ.setFromEuler(_bwlE); _bwlP.set(b.x, b.y + hop + 0.1 * b.s, b.z); _bwlM.compose(_bwlP, _bwlQ, _bwlS); m.setMatrixAt(n, _bwlM); m.setColorAt(n, _bwlC); }
    n++;
  }
  for (const m of [Birds.mBody, Birds.mL, Birds.mR]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = n > 0 && !Rally.on && !Drag.on && !Derby.on; }
};
Birds.drop = function (F) { Birds.flocks.splice(Birds.flocks.indexOf(F), 1); Birds.list = Birds.list.filter((b) => b.F !== F); };

/* ---------- deer crossing at night ---------- */
const DEER_ZONES = { lake: 1, farm: 1, alpine: 0.8, tundra: 0.6, vineyard: 0.5, harbor: 0.3 };
Deer.night = function () { return App.tod > 19.5 || App.tod < 5.5; };
Deer.update = function (dt) {
  if (App.mode !== 'play' || Foot.on || Fly.on || Boat.on || Rally.on || Drag.on || Derby.on || Race.on || !Wild.grp) return;
  Deer.t -= dt; if (Deer.t > 0) return; Deer.t = 25 + Math.random() * 45;
  if (!Deer.night() || Math.abs(car.speed) < 8) return;
  /* out of town, on a road, in deer country */
  if (townAt(car.x, car.z, 60) || !findNearestRoadPoint(car.x, car.z, _np) || _np.dist > 6) return;
  Biome.at(car.x, car.z); const R = Biome.top >= 0 ? Biome.reg(Biome.top) : null, w = R ? DEER_ZONES[R.key] || 0 : 0; if (Math.random() > w) return;
  Deer.cross();
};
/* deer step out 70 to 100 m ahead and cross the road */
Deer.cross = function () {
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw), ahead = 70 + Math.random() * 30, ax = car.x + s * ahead, az = car.z + c * ahead;
  if (!findNearestRoadPoint(ax, az, _np) || _np.dist > 20) return null;
  const rx = _np.tz, rz = -_np.tx, side = Math.random() < 0.5 ? -1 : 1, off = 12, n = 1 + ((Math.random() * 3) | 0);
  const L = Wild.spawn('deer', _np.x + rx * side * off, _np.z + rz * side * off, n); if (!L.length) return null;
  L.forEach((A, i) => { A.x = _np.x + rx * side * (off + i * 2.5) + _np.tx * (i - 1) * 1.5; A.z = _np.z + rz * side * (off + i * 2.5) + _np.tz * (i - 1) * 1.5; A.cross = { x: _np.x - rx * side * 16, z: _np.z - rz * side * 16, rx: _np.x, rz: _np.z, stare: Math.random() < 0.55 && i === 0, delay: i * 1.1 };
    A.st = 'walk'; A.t = 20; A.tx = A.cross.x; A.tz = A.cross.z; A.yaw = Math.atan2(A.tx - A.x, A.tz - A.z); A.y = terrainHeight(A.x, A.z); A.root.position.set(A.x, A.y, A.z); Deer.eyesOn(A); });
  return L;
};
/* eye-shine: two little lights at the front of the head, seen in the headlights */
Deer.eyesOn = function (A) {
  if (!Deer.eyes) { Deer.eyes = { g: new THREE.SphereGeometry(0.035, 6, 4), m: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 1, 0.7).multiplyScalar(2.2), toneMapped: false }) }; }
  const s = A.s || 1; for (const x of [-0.07, 0.07]) { const e = new THREE.Mesh(Deer.eyes.g, Deer.eyes.m); e.position.set(x, 1.22, 0.98); A.root.add(e); }
};
/* called from Wild.update for a crossing deer: walk across, maybe freeze in the road, bolt when the car is close */
Deer.step = function (A, dt, dd, cs) {
  const C = A.cross; if (!C) return false;
  if (C.delay > 0) { C.delay -= dt; A.vt = 0; return true; }
  const onRoad = Math.hypot(A.x - C.rx, A.z - C.rz) < 4;
  if (C.stare && onRoad && !C.stared) { C.stared = true; C.hold = 1.2 + Math.random() * 1.2; A.yaw = Math.atan2(car.x - A.x, car.z - A.z); }
  if (C.hold > 0) { C.hold -= dt; A.vt = 0; if (dd < 18 && cs > 3) C.hold = 0; return true; }
  A.st = dd < 30 && cs > 3 ? 'flee' : 'walk'; A.tx = C.x; A.tz = C.z; A.fx = C.x; A.fz = C.z; A.vt = A.st === 'flee' ? A.K.run : A.K.walk * 1.4;
  if (Math.hypot(A.x - C.x, A.z - C.z) < 2) { A.cross = null; A.st = 'idle'; A.t = 3; A.ax = A.x; A.az = A.z; }
  return true;
};

/* ---------- dolphins ---------- */
function dolphModel() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const grey = new THREE.MeshStandardMaterial({ color: 0x48545e, roughness: 0.3, metalness: 0.05 }), belly = new THREE.MeshStandardMaterial({ color: 0xaeb4ba, roughness: 0.35 });
  const sph = new THREE.SphereGeometry(0.5, 16, 10), add = (geo, m, x, y, z, sx, sy, sz, rx, ry, rz, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx || 0, ry || 0, rz || 0); (p || body).add(o); return o; };
  add(sph, grey, 0, 0, 0, 0.62, 0.56, 2.2); add(sph, belly, 0, -0.08, 0.15, 0.5, 0.38, 1.7);
  add(sph, grey, 0, 0.02, 1.12, 0.36, 0.3, 0.55); add(new THREE.CylinderGeometry(0.06, 0.1, 0.4, 10), grey, 0, -0.03, 1.48, 1, 1, 1, Math.PI / 2);   /* melon and beak */
  add(new THREE.ConeGeometry(0.2, 0.5, 4), grey, 0, 0.36, -0.05, 0.35, 1, 1, -0.5);   /* dorsal fin */
  for (const s of [-1, 1]) add(sph, grey, s * 0.3, -0.15, 0.45, 0.35, 0.05, 0.18, 0, s * 0.5, s * 0.4);   /* flippers */
  const tail = new THREE.Group(); tail.position.set(0, 0, -1.0); body.add(tail); add(sph, grey, 0, 0, -0.35, 0.28, 0.26, 0.9, 0, 0, 0, tail);
  for (const s of [-1, 1]) add(sph, grey, s * 0.22, 0, -0.78, 0.38, 0.04, 0.16, 0, s * 0.6, 0, tail);   /* flukes */
  g.userData.body = body; g.userData.tail = tail; g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); return g;
}
Dolph.update = function (dt) {
  const P = Boat.on ? Boat.p : null;
  if (!P) { if (Dolph.pod.length) Dolph.clear(); return; }
  Dolph.t -= dt; const deep = terrainHeight(P.x, P.z) < -7;
  if (!Dolph.pod.length) { if (Dolph.t <= 0 && deep) { Dolph.t = 60 + Math.random() * 60; if (Math.random() < 0.75) Dolph.spawn(P); } return; }
  const sp = Math.max(P.speed || 0, 3), sy = Math.sin(P.yaw), cy = Math.cos(P.yaw); let far = 0;
  for (const D of Dolph.pod) {
    D.age += dt; const leave = D.age > D.life || !deep;
    const tx = P.x + sy * D.ahead + cy * D.side, tz = P.z + cy * D.ahead - sy * D.side;
    const ex = (leave ? D.x + Math.sin(D.yaw) * 30 : tx) - D.x, ez = (leave ? D.z + Math.cos(D.yaw) * 30 : tz) - D.z, el = Math.hypot(ex, ez) || 1, v = leave ? 9 : clamp(el * 0.8 + sp * 0.9, 2, 16);
    D.x += ex / el * v * dt; D.z += ez / el * v * dt; D.yaw += angDiff(D.yaw, Math.atan2(ex, ez)) * Math.min(1, dt * 2.5);
    /* swim just under, surface to breathe, now and then leap */
    D.jt -= dt; let y = -0.35 + 0.18 * Math.sin(D.age * 1.7 + D.ph), pitch = -0.12 * Math.cos(D.age * 1.7 + D.ph);
    if (D.leap) { D.leap.t += dt; const u = D.leap.t / D.leap.d; if (u >= 1) { Dolph.splash(D.x, D.z, 10); D.leap = null; D.jt = 2.5 + Math.random() * 5; } else { y = -0.5 + D.leap.h * Math.sin(Math.PI * u); pitch = -Math.cos(Math.PI * u) * 0.9; } }
    else if (D.jt <= 0 && !leave) { D.leap = { t: 0, d: 1.1 + Math.random() * 0.4, h: 1.6 + Math.random() * 1.2 }; Dolph.splash(D.x, D.z, 6); }
    D.g.position.set(D.x, y, D.z); D.g.rotation.set(0, D.yaw, 0); D.g.userData.body.rotation.x = pitch; D.g.userData.tail.rotation.x = Math.sin(D.age * 9 + D.ph) * 0.35;
    if (leave && Math.hypot(D.x - P.x, D.z - P.z) > 120) far++;
  }
  if (far === Dolph.pod.length) Dolph.clear();
};
Dolph.spawn = function (P) {
  if (!Dolph.grp) { Dolph.grp = new THREE.Group(); scene.add(Dolph.grp); }
  const n = 2 + ((Math.random() * 3) | 0), sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  for (let i = 0; i < n; i++) { const side = (i % 2 ? -1 : 1) * (4 + Math.random() * 5), ahead = -6 + Math.random() * 16, g = dolphModel(), s = 0.9 + Math.random() * 0.25; g.scale.setScalar(s);
    const D = { g, side, ahead, x: P.x + sy * (ahead - 40) + cy * side * 3, z: P.z + cy * (ahead - 40) - sy * side * 3, yaw: P.yaw, age: 0, life: 50 + Math.random() * 40, jt: 1 + Math.random() * 4, ph: Math.random() * TAU, leap: null };
    Dolph.grp.add(g); Dolph.pod.push(D); }
  if (App.mode === 'play') UI.toast('🐬 Dolphins!', 'info');
};
Dolph.splash = function (x, z, n) { for (let i = 0; i < n; i++) emit(Part.smoke, x + (Math.random() - 0.5), 0.2, z + (Math.random() - 0.5), (Math.random() - 0.5) * 3, 2 + Math.random() * 3, (Math.random() - 0.5) * 3, 0.9, 0.5, 1.6, 0.9, 0.94, 1, 0.6, 7); };
Dolph.clear = function () { for (const D of Dolph.pod) { Dolph.grp.remove(D.g); D.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } Dolph.pod.length = 0; };
