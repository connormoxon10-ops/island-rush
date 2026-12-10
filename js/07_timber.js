/* ================= TIMBER: trees shatter (on Rumble Rock) =================
   On the off-road island, hit a tree hard enough and it breaks (everywhere else a tree is still a wall), like the plank gates on the rally stages:
   - the trunk snaps off just above the ground and leaves a stump;
   - logs tumble away with the car's momentum, splinters spray from the break and the canopy bursts into falling clumps of leaves;
   - the car carries on, a little slower (more for a big tree).
   How hard: the speed you are closing on the trunk must beat 9 m/s plus 9 m/s for every metre of trunk radius. A sapling goes at about 35 km/h;
   a big oak needs well over 50. Slower than that, a tree is still a wall.
   The tree itself is part of its chunk's merged geometry: its wood above the cut is folded down onto the stump and its leaves are folded away,
   using the vertex ranges recorded when the chunk baked it (04_solids.js timberRec). Its collider is switched off. Broken trees stay broken for
   the rest of the session, even if their chunk is rebuilt. The debris is three instanced meshes with a little physics of its own. */
const TIMB = { MIN: 9, PER_R: 9, CUT: 0.32, LOGS: 48, SPL: 260, LEAF: 200, LIFE: 5.5, G: 9.81 };
const Timber = { inst: null, P: [], smashed: 0, _v: new THREE.Vector3() };

/* after a chunk is built: point each recorded tree at the meshes it ended up in, and its collider at it */
Timber.chunk = function (ch) {
  for (const r of ch.trees || []) { r.mw = r.gw && r.gw.out; r.mf = r.gf && r.gf.out; r.gw = r.gf = null; if (r.mw && r.col) r.col.tr = r; }
};

/* the car meets a tree trunk: shatter it if it is closing fast enough (returns true, and the car is not stopped) */
Timber.hit = function (c, r, nx, nz) {
  if (r.dead || c !== car || !(Rumble.s && Rumble.on(r.x, r.z))) return false;   /* only on Rumble Rock, the off-road island (08_rumble.js) */
  const vn = -(c.vx * nx + c.vz * nz), need = AF.mk ? 0.5 : TIMB.MIN + r.r * TIMB.PER_R; if (vn < need) return false;   /* The Anomaly's mech walks straight through them */
  Timber.smash(r, c.vx, c.vz);
  const loss = clamp(0.08 + r.r * 0.3, 0.08, 0.35); c.vx *= 1 - loss; c.vz *= 1 - loss; c.speed *= 1 - loss;
  return true;
};

/* ---------- breaking one ---------- */
Timber.smash = function (r, vx, vz) {
  r.dead = true; (timberGone.set || (timberGone.set = new Set())).add(r.key); Timber.smashed++;
  r.col[4] = r.col[3] - 50; if (r.can) r.can[3] = r.can[2];   /* no more trunk or canopy to hit */
  const cut = r.y + TIMB.CUT; let wood = [0.36, 0.26, 0.17], leaf = [0.22, 0.42, 0.16];
  /* the wood: everything above the cut folds down onto it, drawn in to the trunk's width (a flat stump) */
  if (r.mw) {
    const A = r.mw.geometry.attributes.position, p = A.array, C = r.mw.geometry.attributes.color, R = r.r * 1.05; let n = 0, cr = 0, cg = 0, cb = 0;
    for (let i = r.w0; i < r.w1; i++) {
      const k = i * 3; if (p[k + 1] <= cut) continue;
      if (C && n < 40) { cr += C.array[k]; cg += C.array[k + 1]; cb += C.array[k + 2]; n++; }
      const dx = p[k] - r.lx, dz = p[k + 2] - r.lz, d = Math.hypot(dx, dz); p[k + 1] = cut; if (d > R) { p[k] = r.lx + dx / d * R; p[k + 2] = r.lz + dz / d * R; }
    }
    if (n) wood = Timber.tone(cr / n, cg / n, cb / n, 0.34); A.needsUpdate = true;
  }
  /* the leaves: folded away to a point inside the stump */
  if (r.mf) {
    const A = r.mf.geometry.attributes.position, p = A.array, C = r.mf.geometry.attributes.color; let n = 0, cr = 0, cg = 0, cb = 0;
    for (let i = r.f0; i < r.f1; i++) { const k = i * 3; if (C && n < 60 && (i & 3) === 0) { cr += C.array[k]; cg += C.array[k + 1]; cb += C.array[k + 2]; n++; } p[k] = r.lx; p[k + 1] = cut - 0.5; p[k + 2] = r.lz; }
    if (n) leaf = Timber.tone(cr / n, cg / n, cb / n, 0.3); A.needsUpdate = true;
  }
  /* the debris */
  Timber.init(); const H = Math.max(1.5, r.top - TIMB.CUT), rnd = Math.random, sp = Math.hypot(vx, vz) || 1, ux = vx / sp, uz = vz / sp;
  const nLogs = H > 9 ? 3 : H > 4 ? 2 : 1;
  for (let i = 0; i < nLogs; i++) {
    const L = H / nLogs, y = cut + L * (i + 0.5), f = 0.45 + 0.25 * (i / nLogs) + rnd() * 0.15;
    Timber.add(0, r.x + (rnd() - 0.5) * 0.3, y, r.z + (rnd() - 0.5) * 0.3, vx * f + (rnd() - 0.5) * 2, 2 + rnd() * 3 + i * 1.2, vz * f + (rnd() - 0.5) * 2, r.r * 2, L, r.r * 2, wood, 1, 0.5, ux, uz);
  }
  const nS = Math.round(12 + r.r * 30);
  for (let i = 0; i < nS; i++) {
    const a = rnd() * TAU, s = 3 + rnd() * 7, l = 0.25 + rnd() * 0.7;
    Timber.add(1, r.x + Math.cos(a) * r.r, cut + 0.2 + rnd() * 1.2, r.z + Math.sin(a) * r.r, vx * 0.55 + Math.cos(a) * s, 2 + rnd() * 6, vz * 0.55 + Math.sin(a) * s, 0.06, l, 0.03 + rnd() * 0.03, [wood[0] * 1.3, wood[1] * 1.25, wood[2] * 1.2], 0.6, 1);
  }
  const nL = r.f1 > r.f0 ? (r.can ? 16 : 6) : 0, cy = r.can ? (r.can[2] + r.col[4]) * 0.5 : r.y + r.top * 0.7, cR = r.can ? Math.max(1, r.can[4] || r.can[5] || 1.5) : 1;
  for (let i = 0; i < nL; i++) {
    const a = rnd() * TAU, d = rnd() * cR, s = 1 + rnd() * 3.5, sz = 0.5 + rnd() * 0.8;
    Timber.add(2, r.x + Math.cos(a) * d, cy + (rnd() - 0.5) * 2, r.z + Math.sin(a) * d, vx * 0.35 + Math.cos(a) * s, 1 + rnd() * 3, vz * 0.35 + Math.sin(a) * s, sz, sz * 0.8, sz, [leaf[0] * (0.85 + rnd() * 0.3), leaf[1] * (0.85 + rnd() * 0.3), leaf[2]], 0, 1.5);
  }
  for (let i = 0; i < 8; i++) emit(Part.smoke, r.x, cut + 0.3, r.z, (rnd() - 0.5) * 3 + vx * 0.1, 1 + rnd() * 1.5, (rnd() - 0.5) * 3 + vz * 0.1, 1.2, 1.6, 2.4, 0.55, 0.47, 0.36, 0.5, 0);
  /* the crack */
  if (Snd.ok) { const t = Snd.ctx.currentTime, v = clamp(0.4 + r.r, 0.4, 1); Snd.noiseHit(t, 0.12, 0.9 * v, 900, 5000, Snd.sfx); Snd.noiseHit(t + 0.02, 0.45, 0.6 * v, 80, 700, Snd.sfx); Snd.tone(t, 70, 0.3, 'triangle', 0.35 * v, 300, 0.004, Snd.sfx); }
  Cam.shake = Math.max(Cam.shake, 0.6 + r.r * 1.5);
};

/* the colour baked into the chunk is darkened by its shading: lift it to a believable brightness for the debris */
Timber.tone = function (r, g, b, want) { const m = Math.max(r, g, b, 1e-3), k = Math.max(1, want / m); return [Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k)]; };
/* ---------- debris: logs (0), splinters (1), leaf clumps (2) ---------- */
Timber.init = function () {
  if (Timber.inst) return; const mk = (geo, n, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0;   /* (the colours first: three sizes them by the count at the time) */ m.matrixAutoUpdate = false; scene.add(m); return m; };
  const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), leaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
  Timber.inst = [mk(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), TIMB.LOGS, wood), mk(new THREE.BoxGeometry(1, 1, 1), TIMB.SPL, wood), mk(new THREE.IcosahedronGeometry(0.5, 0), TIMB.LEAF, leaf)];
  Timber.cap = [TIMB.LOGS, TIMB.SPL, TIMB.LEAF]; Timber.next = [0, 0, 0]; Timber.P = [[], [], []];
};
/* k kind, position, velocity, size (sx along the log's width, sy its length), colour, bounce, drag; a log starts lying across its path */
Timber.add = function (k, x, y, z, vx, vy, vz, sx, sy, sz, col, bounce, drag, ux, uz) {
  const L = Timber.P[k], cap = Timber.cap[k]; let p;
  if (L.length < cap) { p = { slot: L.length }; L.push(p); } else { p = L[Timber.next[k]]; Timber.next[k] = (Timber.next[k] + 1) % cap; }
  const q = new THREE.Quaternion(); if (k === 0) q.setFromAxisAngle(Timber._v.set(uz || 0, 0, -(ux || 1)).normalize(), -0.4 - Math.random() * 0.5); else q.setFromEuler(new THREE.Euler(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU));
  Object.assign(p, { k, x, y, z, vx, vy, vz, sx, sy, sz, q, w: new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8).multiplyScalar(k === 0 ? 0.35 : 1), t: 0, life: TIMB.LIFE * (0.8 + Math.random() * 0.4), bounce, drag, live: true });
  Timber.inst[k].setColorAt(p.slot, new THREE.Color(col[0], col[1], col[2])); Timber.inst[k].instanceColor.needsUpdate = true;
  Timber.inst[k].count = Math.max(Timber.inst[k].count, L.length);
};
const _tbM = new THREE.Matrix4(), _tbP = new THREE.Vector3(), _tbS = new THREE.Vector3(), _tbQ = new THREE.Quaternion(), _tbG = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false, loose: 0 };
Timber.update = function (dt) {
  if (!Timber.inst || dt <= 0) return; dt = Math.min(dt, 0.05);
  for (let k = 0; k < 3; k++) {
    const L = Timber.P[k], M = Timber.inst[k]; let any = false;
    for (const p of L) {
      if (!p.live) continue; any = true; p.t += dt;
      if (p.t > p.life) { p.live = false; _tbM.makeScale(0, 0, 0); M.setMatrixAt(p.slot, _tbM); continue; }
      const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * (k === 2 ? dr : 1) - TIMB.G * dt * (k === 2 ? 0.35 : 1);
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const sp = p.w.length(); if (sp > 1e-4) { _tbQ.setFromAxisAngle(Timber._v.copy(p.w).divideScalar(sp), sp * dt); p.q.premultiply(_tbQ); }
      groundAt(p.x, p.z, _tbG); const half = k === 0 ? p.sx * 0.5 : k === 2 ? p.sy * 0.3 : 0.03, floor = (_tbG.water ? Math.max(_tbG.h, 0) : _tbG.h) + half;
      if (p.y < floor) { p.y = floor; if (p.vy < 0) p.vy = -p.vy * p.bounce; p.vx *= 0.55; p.vz *= 0.55; p.w.multiplyScalar(0.55); if (Math.abs(p.vy) < 0.6) p.vy = 0; if (k === 0) p.w.y *= 0.3; }
      const fade = clamp((p.life - p.t) / 0.7, 0, 1);
      _tbS.set(p.sx * fade, p.sy * fade, p.sz * fade); _tbP.set(p.x, p.y, p.z); _tbM.compose(_tbP, p.q, _tbS); M.setMatrixAt(p.slot, _tbM);
    }
    M.instanceMatrix.needsUpdate = true; M.visible = any;
  }
};
