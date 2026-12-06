/* ================= THE SOLANA GATEWAY: the bridge to Isla Solana =================
   One highway from Neo Haven, on the main island's east coast, to Solana City across the strait. Over the water it is a deck, not a causeway:
   it climbs from the beaches to 52 m for the shipping channel on a long gentle curve, carried on twin piers, and its main span (980 m) hangs
   from two white inverted-Y pylons 192 m high on fans of stay cables. Steel parapets both sides (you can't drive off), lamps every 60 m,
   welcome gantries at both ends. At night the cables glow, the pylons are floodlit and their red aviation lights blink. A container ship
   works its way up and down the strait under the main span.
   The first time you drive onto it the game plays it like a film: letterbox bars, the title, a swell of music, and the camera cuts between
   shots (alongside you at the parapet, a drone out over the water, down from the top of a pylon, up from the sea, ahead of you, then the
   island ahead) while you keep driving. Settings › World › Bridge cinematic: the first crossing, every crossing, or never. C skips it.
   Hooks: Bridge.plan (02_world.js genWorld, after Isla Solana's roads), the deck as ground (groundAt) with the sea left under it
   (terrainHeight), Bridge.cols (chunk colliders: the pylons and the deck for aircraft), Bridge.tick (the parapets, the crossing),
   Bridge.cam (the cinematic), Bridge.build (the structure, at boot). */
const BRIDGE = { HW: 7.5, TOP: 52, GRADE: 0.042, PIER: 84, PY: 192, MAIN: 980, DEPTH: 3.2 };
const Bridge = { r: null, i0: 0, i1: 0, s0: 0, s1: 0, L: 0, py: [], group: null, built: false, cine: null, ship: null, beacons: [], lights: [], dk: 0, on: false, was: false, ui: null };

/* ---------- the plan: one road, gate to gate, the deck between the beaches ---------- */
Bridge.plan = function () {
  const A = towns[13], B = towns[14]; if (!A || !B || B.isle !== 2) return;
  const ga = gateFor(A, B), gb = gateFor(B, A), P1 = { x: ga.x + ga.ox * 50, z: ga.z + ga.oz * 50 }, P2 = { x: gb.x + gb.ox * 50, z: gb.z + gb.oz * 50 };
  const dx = P2.x - P1.x, dz = P2.z - P1.z, D = Math.hypot(dx, dz), tx = dx / D, tz = dz / D, nx = -tz, nz = tx;
  /* where the sea starts and ends along the line between the gates */
  let a0 = -1, a1 = -1; for (let s = 0; s <= D; s += 10) { const h = terrainNoRoad(P1.x + tx * s, P1.z + tz * s); if (h < 1.6) { if (a0 < 0) a0 = s; a1 = s; } }
  if (a0 < 0) return; a0 = Math.max(60, a0 - 160); a1 = Math.min(D - 60, a1 + 160);   /* the abutments, up the beach */
  const span = a1 - a0, bow = span * 0.045;   /* a long, gentle curve over the water */
  const raw = [{ x: ga.x, z: ga.z }];
  for (let s = 0; s <= D + 0.1; s += 30) { const u = clamp((s - a0) / span, 0, 1), off = Math.sin(Math.PI * u) * bow; raw.push({ x: P1.x + tx * s + nx * off, z: P1.z + tz * s + nz * off, s }); }
  raw.push({ x: gb.x, z: gb.z });
  const pts = resample(raw, 30), N = pts.length, h = new Float32Array(N), cum = [0];
  for (let i = 1; i < N; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  /* which points are deck: the stretch between the abutments (measured along the straight line) */
  let i0 = -1, i1 = -1; for (let i = 0; i < N; i++) { const s = (pts[i].x - P1.x) * tx + (pts[i].z - P1.z) * tz; if (s >= a0 && i0 < 0) i0 = i; if (s <= a1) i1 = i; }
  for (let i = 0; i < N; i++) h[i] = terrainNoRoad(pts[i].x, pts[i].z);
  /* the land either side: smoothed like any highway, to the towns' own level at the gates */
  for (let pass = 0; pass < 6; pass++) { const t = Float32Array.from(h); for (let i = 2; i < N - 2; i++) if (i < i0 - 1 || i > i1 + 1) h[i] = (t[i - 2] + 2 * t[i - 1] + 3 * t[i] + 2 * t[i + 1] + t[i + 2]) / 9; }
  for (let i = 0; i < Math.min(8, N); i++) { const w = i / 8; h[i] = lerp(A.baseH, h[i], w); h[N - 1 - i] = lerp(B.baseH, h[N - 1 - i], w); }
  h[0] = A.baseH; h[N - 1] = B.baseH;
  /* the deck: up from each abutment at 4.2 % to the channel height, rounded over the top */
  const hA = Math.max(4, h[i0]), hB = Math.max(4, h[i1]), L = cum[i1] - cum[i0];
  for (let i = i0; i <= i1; i++) { const s = cum[i] - cum[i0]; h[i] = Math.min(BRIDGE.TOP, hA + BRIDGE.GRADE * s, hB + BRIDGE.GRADE * (L - s)); }
  for (let pass = 0; pass < 8; pass++) { const t = Float32Array.from(h); for (let i = i0 + 1; i < i1; i++) h[i] = (t[i - 1] + 2 * t[i] + t[i + 1]) / 4; }
  const maxStep = 0.075 * 30; for (let pass = 0; pass < 3; pass++) { for (let i = 1; i < N - 1; i++) h[i] = clamp(h[i], h[i - 1] - maxStep, h[i - 1] + maxStep); for (let i = N - 2; i > 0; i--) h[i] = clamp(h[i], h[i + 1] - maxStep, h[i + 1] + maxStep); }
  for (let i = 0; i < N; i++) pts[i].h = Math.max(h[i], 2.4);
  pts[0].h = A.baseH; pts[N - 1].h = B.baseH;
  const seg0 = segs.length, r = addRoad('hw', pts, BRIDGE.HW, { a: 13, b: 14, gateA: ga, gateB: gb, name: 'The Solana Gateway', isle: 0, bridge: true, i0, i1 });
  for (let k = seg0; k < segs.length; k++) if (segs[k].i >= i0 && segs[k].i < i1) segs[k].deck = true;
  links.push({ a: 13, b: 14, d: D, isle: 0, used: true, road: r.id, len: r.len, bridge: true });
  Bridge.r = r; Bridge.i0 = i0; Bridge.i1 = i1; Bridge.s0 = r.cum[i0]; Bridge.s1 = r.cum[i1]; Bridge.L = Bridge.s1 - Bridge.s0;
  /* the pylons, either side of the middle of the deck */
  const mid = (Bridge.s0 + Bridge.s1) / 2; Bridge.py = [mid - BRIDGE.MAIN / 2, mid + BRIDGE.MAIN / 2].map((s) => { const q = {}; roadPoint(r, s, q); return { s, x: q.x, z: q.z, h: q.h, tx: q.tx, tz: q.tz }; });
};
Bridge.isDeck = (si) => si >= 0 && segs[si].deck === true;

/* ---------- the deck as ground: on it (within the parapets) you are on the road surface, whatever is underneath ---------- */
Bridge.ground = function (o) {
  o.h = NR.h + 0.13; o.mu = 1.0; o.rr = 0.015; o.rough = 0.02; o.road = true; o.water = false;
};

/* ---------- colliders: the pylons' legs and mast, and the deck girder (for aircraft) ---------- */
Bridge.cols = function (ch) {
  if (!Bridge.r) return; const b = ch.cols.b, x0 = ch.x0, z0 = ch.z0, x1 = x0 + CHUNK, z1 = z0 + CHUNK;
  for (let i = b.length - 1; i >= 0; i--) if (b[i].br) b.splice(i, 1);
  const add = (ax, az, bx, bz, yt, yb) => { if (bx < x0 || ax > x1 || bz < z0 || az > z1) return; const o = [ax, az, bx, bz, yt, yb, 0, 0, 0]; o.br = true; b.push(o); };
  for (const P of Bridge.py) { for (const sd of [-1, 1]) { const lx = P.x + -P.tz * sd * (BRIDGE.HW + 3.6), lz = P.z + P.tx * sd * (BRIDGE.HW + 3.6); add(lx - 1.8, lz - 1.8, lx + 1.8, lz + 1.8, P.h + 70, -24);   /* (the legs, where they pass the deck: clear of the parapets) */ } add(P.x - 2.4, P.z - 2.4, P.x + 2.4, P.z + 2.4, BRIDGE.PY, P.h + 70); }
  const r = Bridge.r; for (let i = Bridge.i0; i < Bridge.i1; i++) { const p = r.pts[i], q = r.pts[i + 1]; add(Math.min(p.x, q.x) - 2, Math.min(p.z, q.z) - 2, Math.max(p.x, q.x) + 2, Math.max(p.z, q.z) + 2, Math.min(p.h, q.h) - 0.6, Math.min(p.h, q.h) - BRIDGE.DEPTH); }
};

/* ---------- every frame of play: the parapets, and whether you are crossing ---------- */
const _brQ = {};
Bridge.tick = function (dt) {
  if (!Bridge.r) return; if (!Bridge.built) Bridge.build(); Bridge.anim(dt);
  const x = Pl.x, z = Pl.z; nearestRoad(x, z); const on = NR.seg >= 0 && Bridge.isDeck(NR.seg) && Pl.y > NR.h - 3;
  /* the parapets: nothing goes over the side */
  if (on && !Fly.on && !Boat.on) {
    const lim = BRIDGE.HW + 0.35, si = NR.seg, s = segs[si];
    if (NR.d > lim) {
      const l = Math.sqrt(s.dx * s.dx + s.dz * s.dz) || 1, tx = s.dx / l, tz = s.dz / l, nx = -tz, nz = tx, side = Math.sign((x - s.ax) * nx + (z - s.az) * nz) || 1, push = NR.d - lim;
      if (Foot.on) { if (!Foot.air) { Foot.x -= nx * side * push; Foot.z -= nz * side * push; } }   /* (on foot, a jump vaults it: a base jump, 08_para.js) */
      else { car.x -= nx * side * push; car.z -= nz * side * push; const vn = car.vx * nx + car.vz * nz; if (vn * side > 0) { car.vx -= nx * vn * 1.4; car.vz -= nz * vn * 1.4; if (Math.abs(vn) > 4) { Snd.ok && Snd.crash(Math.abs(vn) * 0.6); for (let k = 0; k < 6; k++) emit(Part.spark, car.x + nx * side * 1, car.y + 0.6, car.z + nz * side * 1, (Math.random() - 0.5) * 6 + car.vx * 0.3, Math.random() * 3, (Math.random() - 0.5) * 6 + car.vz * 0.3, 0.4, 0.12, 0, 1, 0.8, 0.4, 1, 9); } } }
    }
  }
  /* the crossing: where along the deck, and the cinematic */
  Bridge.on = on && !Foot.on && !Fly.on && !Boat.on;
  if (Bridge.on) { const u = clamp((Bridge.r.cum[segs[NR.seg].i] + NR.t * (Bridge.r.cum[segs[NR.seg].i + 1] - Bridge.r.cum[segs[NR.seg].i]) - Bridge.s0) / Bridge.L, 0, 1); Bridge.u = u;
    if (!Bridge.was) { Bridge.was = true; Bridge.dir = u < 0.5 ? 1 : -1; const S = Bridge.S(), m = save.set.bridgecam || 'first'; if (!Bridge.cine && (m === 'always' || (m === 'first' && !S.n))) Bridge.startCine(); }
    if (Bridge.cine) Bridge.cine.u = Bridge.dir > 0 ? u : 1 - u;
  } else if (Bridge.was && !on) {
    Bridge.was = false; const S = Bridge.S(), end = Bridge.dir > 0 ? Bridge.u > 0.9 : Bridge.u < 0.1;
    if (end) { S.n++; Daily.ev('bridge'); writeSave(); if (Bridge.dir > 0 && S.n === 1 && !Bridge.cine) UI.toast('🌴 Welcome to Isla Solana', 'good'); }
    if (Bridge.cine) Bridge.endCine(end && Bridge.dir > 0);
  }
};
Bridge.S = function () {
  if (save.bridge) return save.bridge; let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.bridge; } catch (e) { r = null; }
  save.bridge = { n: Math.max(0, (r && +r.n) | 0) }; return save.bridge;
};

/* ---------- the cinematic ---------- */
const BRIDGE_SHOTS = [
  { u: 0.0, k: 'track' }, { u: 0.17, k: 'drone' }, { u: 0.36, k: 'pylon' }, { u: 0.53, k: 'sea' }, { u: 0.7, k: 'front' }, { u: 0.85, k: 'reveal' }
];
Bridge.startCine = function () {
  Bridge.UI(); const C = Bridge.cine = { t: 0, u: 0, shot: -1, cut: true, p: new THREE.Vector3(), l: new THREE.Vector3(), titled: 0 };
  document.body.classList.add('brCine'); Bridge.title('THE SOLANA GATEWAY', 'Neo Haven → Isla Solana · ' + (Bridge.L / 1000).toFixed(1) + ' km over the strait', 'C to skip');
  Bridge.music(0); return C;
};
Bridge.endCine = function (arrived) {
  if (!Bridge.cine) return; Bridge.cine = null; document.body.classList.remove('brCine'); Bridge.title('', '', ''); Cam.snap = true;
  if (arrived && Bridge.S().n === 1) UI.toast('🌴 Welcome to Isla Solana', 'good');
};
Bridge.key = function (code) { if (Bridge.cine && code === 'KeyC') { Bridge.endCine(false); return true; } return false; };
Bridge.title = function (a, b, c) { const U = Bridge.ui; if (!U) return; U.t.textContent = a; U.s.textContent = b; U.k.textContent = c; U.box.classList.toggle('on', !!a); };
Bridge.music = function (which) {
  if (!Snd.ok) return; const t = Snd.ctx.currentTime, ch = which ? [261.6, 329.6, 392, 523.3, 659.3, 784] : [196, 246.9, 293.7, 392, 493.9];
  ch.forEach((f, i) => { Snd.tone(t + i * 0.12, f, 3.2 - i * 0.2, 'sawtooth', 0.035, 1600 + i * 300, 0.4); Snd.tone(t + i * 0.12, f / 2, 3.4, 'triangle', 0.05, 900, 0.5); });
  Snd.tone(t + 0.6, ch[ch.length - 1] * 2, 2.4, 'sine', 0.03, 5000, 0.8);
};
const _brT = new THREE.Vector3(), _brN = new THREE.Vector3();
Bridge.cam = function (dt) {
  const C = Bridge.cine; if (!C) return; C.t += dt;
  let k = 0; for (let i = 0; i < BRIDGE_SHOTS.length; i++) if (C.u >= BRIDGE_SHOTS[i].u) k = i; if (k !== C.shot) { C.shot = k; C.cut = true; C.st = 0; }
  C.st = (C.st || 0) + dt;
  if (C.u > 0.86 && C.titled < 2) { C.titled = 2; Bridge.title('ISLA SOLANA', 'Six towns · white beaches · one volcano · welcome to paradise', ''); Bridge.music(1); }
  else if (C.t > 5.5 && C.titled < 1) { C.titled = 1; Bridge.title('', '', ''); }
  const shot = BRIDGE_SHOTS[k].k, cx = car.x, cy = car.y, cz = car.z, dir = Bridge.dir || 1;
  nearestRoad(cx, cz); const sg = segs[Math.max(0, NR.seg)], sl = Math.hypot(sg.dx, sg.dz) || 1; _brT.set(sg.dx / sl * dir, 0, sg.dz / sl * dir); _brN.set(-_brT.z, 0, _brT.x);
  const P = Bridge.py.reduce((a, b) => (Math.hypot(b.x - cx, b.z - cz) < Math.hypot(a.x - cx, a.z - cz) ? b : a)), T = _brT, N = _brN, s = C.st, p = C.p, l = C.l;
  const want = (px, py, pz, lx, ly, lz) => { if (C.cut) { p.set(px, py, pz); l.set(lx, ly, lz); C.cut = false; } else { const a = 1 - Math.exp(-dt * 3.5); p.x += (px - p.x) * a; p.y += (py - p.y) * a; p.z += (pz - p.z) * a; l.x += (lx - l.x) * a; l.y += (ly - l.y) * a; l.z += (lz - l.z) * a; } };
  if (shot === 'track') want(cx + N.x * (BRIDGE.HW + 2.6) + T.x * (9 - s * 0.5), cy + 3.4, cz + N.z * (BRIDGE.HW + 2.6) + T.z * (9 - s * 0.5), cx - N.x * 1.5, cy + 0.7, cz - N.z * 1.5);   /* just outside the parapet, looking down over it at you */
  else if (shot === 'drone') want(cx - N.x * 130 - T.x * (60 - s * 6), cy + 48 + s * 2, cz - N.z * 130 - T.z * (60 - s * 6), cx + T.x * 40, cy + 8, cz + T.z * 40);
  else if (shot === 'pylon') want(P.x + N.x * 3, BRIDGE.PY - 4, P.z + N.z * 3, cx, cy, cz);
  else if (shot === 'sea') want(cx + N.x * (BRIDGE.HW + 26) + T.x * 70, 2.2, cz + N.z * (BRIDGE.HW + 26) + T.z * 70, cx, cy + 1.5, cz);
  else if (shot === 'front') want(cx + T.x * 34 + N.x * 3, cy + 2.4, cz + T.z * 34 + N.z * 3, cx, cy + 1, cz);
  else want(cx - T.x * 24, cy + 9, cz - T.z * 24, cx + T.x * 500, cy + 30, cz + T.z * 500);
  camera.position.copy(p); camera.lookAt(l); camera.updateMatrixWorld();
};

/* ---------- the structure ---------- */
Bridge.build = function () {
  if (Bridge.built || !Bridge.r) return; Bridge.built = true;
  const r = Bridge.r, P = r.pts, HW = BRIDGE.HW, g = new GB(0, 0, false), gl = new GB(0, 0, false);
  const W = { r: 0.9, g: 0.9, b: 0.88 }, GIR = { r: 0.55, g: 0.6, b: 0.66 }, STEEL = { r: 0.72, g: 0.75, b: 0.78 }, PAR = { r: 0.82, g: 0.84, b: 0.86 }, GOLD = { r: 0.95, g: 0.75, b: 0.3 }, CAB = { r: 0.92, g: 0.94, b: 0.96 };
  const beam = (ax, ay, az, bx, by, bz, w, d, c) => {   /* a box from a to b: its length along a-b, its width (w) kept level, its depth (d) square to both */
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1; _brE.set(dx / L, dy / L, dz / L);
    if (Math.abs(_brE.y) > 0.98) _brX.set(1, 0, 0); else _brX.set(-_brE.z, 0, _brE.x).normalize();   /* level, across the beam */
    _brZ.crossVectors(_brX, _brE).normalize(); _m4.makeBasis(_brX.multiplyScalar(w), _brE.multiplyScalar(L), _brZ.multiplyScalar(d)); _m4.setPosition((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    g.geo(BRIDGE_BOX(), _m4, c, 0.15); };
  const at = (i, lat, dy) => { const p = P[i], q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], tx = q.x - o.x, tz = q.z - o.z, l = Math.hypot(tx, tz) || 1; return [p.x - tz / l * lat, p.h + (dy || 0), p.z + tx / l * lat]; };
  /* the deck girder and the parapets, segment by segment */
  for (let i = Bridge.i0; i < Bridge.i1; i++) {
    for (const [lat, y0, y1, w, c] of [[0, -BRIDGE.DEPTH, 0.05, HW * 2 + 2.4, GIR], [HW + 0.55, 0.05, 1.15, 0.35, PAR], [-(HW + 0.55), 0.05, 1.15, 0.35, PAR], [HW + 0.55, 1.15, 1.3, 0.5, STEEL], [-(HW + 0.55), 1.15, 1.3, 0.5, STEEL]]) {
      const a = at(i, lat, (y0 + y1) / 2), b = at(i + 1, lat, (y0 + y1) / 2); beam(a[0], a[1], a[2], b[0], b[1], b[2], w, y1 - y0, c);
    }
  }
  /* piers (not under the main span), twin columns on a footing */
  const sMid = (Bridge.s0 + Bridge.s1) / 2;
  for (let s = Bridge.s0 + BRIDGE.PIER / 2; s < Bridge.s1; s += BRIDGE.PIER) {
    if (Math.abs(s - sMid) < BRIDGE.MAIN / 2 + 20) continue; const q = {}; roadPoint(r, s, q); const gnd = terrainNoRoad(q.x, q.z); if (q.h - gnd < 6) continue;
    for (const sd of [-1, 1]) { const x = q.x - q.tz * sd * (HW - 2), z = q.z + q.tx * sd * (HW - 2); beam(x, Math.max(-24, gnd) - 1, z, x, q.h - BRIDGE.DEPTH, z, 2.6, 2.6, W); }
    beam(q.x + q.tz * (HW + 1), q.h - BRIDGE.DEPTH - 1.2, q.z - q.tx * (HW + 1), q.x - q.tz * (HW + 1), q.h - BRIDGE.DEPTH - 1.2, q.z + q.tx * (HW + 1), 2.2, 2.4, W);
  }
  /* the pylons: inverted Y, the legs either side of the deck meeting above it, then the mast; a cross-beam under the deck; gold crown */
  const cables = [];
  for (const Py of Bridge.py) {
    const nx = -Py.tz, nz = Py.tx, ap = [Py.x, Py.h + 72, Py.z];
    for (const sd of [-1, 1]) { const fx = Py.x + nx * sd * (HW + 9), fz = Py.z + nz * sd * (HW + 9); beam(fx, -24, fz, fx, 1.5, fz, 9, 9, W); beam(fx, 1, fz, ap[0], ap[1], ap[2], 4.4, 5.2, W); }
    beam(Py.x + nx * (HW + 5), Py.h - BRIDGE.DEPTH - 1.5, Py.z + nz * (HW + 5), Py.x - nx * (HW + 5), Py.h - BRIDGE.DEPTH - 1.5, Py.z - nz * (HW + 5), 3, 3.4, W);
    beam(ap[0], ap[1] - 2, ap[2], Py.x, BRIDGE.PY - 6, Py.z, 4.6, 5.4, W); beam(Py.x, BRIDGE.PY - 6, Py.z, Py.x, BRIDGE.PY, Py.z, 3.2, 3.8, GOLD);
    /* the stays: a fan to each side of the deck, forward and back */
    for (const sd of [-1, 1]) for (const fw of [-1, 1]) for (let k = 1; k <= 15; k++) {
      const ds = k * 30, q = {}; roadPoint(r, Py.s + fw * ds, q); const ex = q.x - q.tz * sd * (HW + 1.1), ez = q.z + q.tx * sd * (HW + 1.1), ay = BRIDGE.PY - 14 - (15 - k) * 4.2;
      cables.push([Py.x + nx * sd * 0.9, ay, Py.z + nz * sd * 0.9, ex, q.h + 1.3, ez]);
    }
  }
  for (const c of cables) beam(c[0], c[1], c[2], c[3], c[4], c[5], 0.32, 0.32, CAB);
  /* lamps every 60 m, alternate sides */
  const lampHeads = []; let side = 1;
  for (let s = Bridge.s0 + 30; s < Bridge.s1; s += 60) { const q = {}; roadPoint(r, s, q); side = -side; const x = q.x - q.tz * side * (HW + 0.6), z = q.z + q.tx * side * (HW + 0.6); beam(x, q.h + 1.3, z, x, q.h + 10, z, 0.25, 0.25, STEEL); const ex = x + q.tz * side * 1.6, ez = z - q.tx * side * 1.6; beam(x, q.h + 10, z, ex, q.h + 10.2, ez, 0.18, 0.18, STEEL); lampHeads.push([ex, q.h + 9.95, ez]); }
  /* the welcome gantries at both ends */
  for (const [end, text, sub] of [[Bridge.i0 + 2, 'WELCOME TO ISLA SOLANA', 'Solana City 4 km · the beaches'], [Bridge.i1 - 2, 'NEO HAVEN · THE MAIN ISLAND', 'Welcome home']]) {
    const a = at(end, HW + 1.6, 0), b = at(end, -(HW + 1.6), 0); for (const p of [a, b]) beam(p[0], p[1], p[2], p[0], p[1] + 8.2, p[2], 0.6, 0.6, STEEL); beam(a[0], a[1] + 8, a[2], b[0], b[1] + 8, b[2], 0.7, 0.9, STEEL);
    Bridge.sign(text, sub, (a[0] + b[0]) / 2, a[1] + 6.4, (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, end > Bridge.i1 - 5);
  }
  const grp = Bridge.group = new THREE.Group(); grp.name = 'bridge';
  const m = g.mesh(MAT.prop, true, true); m.frustumCulled = false; grp.add(m);
  /* night: glowing cable strings, lamp heads, floodlights on the pylons, blinking red aviation lights */
  const lm = Bridge.lightMat = new THREE.LineBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0, fog: true });
  const lp = new Float32Array(cables.length * 6); cables.forEach((c, i) => lp.set(c, i * 6)); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const ls = new THREE.LineSegments(lg, lm); ls.frustumCulled = false; grp.add(ls);
  const hm = Bridge.headMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.25 }), hg = new THREE.BoxGeometry(0.9, 0.25, 0.6);
  const heads = new THREE.InstancedMesh(hg, hm, lampHeads.length); lampHeads.forEach((p, i) => { _m4.makeTranslation(p[0], p[1], p[2]); heads.setMatrixAt(i, _m4); }); heads.frustumCulled = false; grp.add(heads);
  const bm = Bridge.beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2020 }), bg = new THREE.SphereGeometry(1.1, 10, 8);
  for (const Py of Bridge.py) { const b0 = new THREE.Mesh(bg, bm); b0.position.set(Py.x, BRIDGE.PY + 1.2, Py.z); grp.add(b0); }
  const fm = Bridge.floodMat = new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const Py of Bridge.py) { const cone = new THREE.Mesh(new THREE.ConeGeometry(16, 150, 20, 1, true), fm); cone.position.set(Py.x, Py.h + 60, Py.z); cone.rotation.x = Math.PI; grp.add(cone); }
  Bridge.ship = Bridge.makeShip(); grp.add(Bridge.ship);
  scene.add(grp);
};
let _brBox = null; const BRIDGE_BOX = () => _brBox || (_brBox = ni(new THREE.BoxGeometry(1, 1, 1)));
const _brE = new THREE.Vector3(), _brX = new THREE.Vector3(), _brZ = new THREE.Vector3();
Bridge.sign = function (text, sub, x, y, z, yaw, flip) {
  const c = mkCanvas(1024, 192), g = c.getContext('2d'); g.fillStyle = '#0d5c46'; g.fillRect(0, 0, 1024, 192); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 172);
  g.fillStyle = '#fff'; g.font = 'bold 76px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 78); g.font = '40px Arial, sans-serif'; g.fillStyle = '#ffd860'; g.fillText(sub, 512, 148);
  const t = canvasTex(c, true, false), m = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 2.55), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = yaw + (flip ? Math.PI : 0); (Bridge.signs = Bridge.signs || []).push(m);
  if (Bridge.group) Bridge.group.add(m); else Bridge._pend = (Bridge._pend || []).concat([m]);
};
/* the container ship, working up and down the strait under the main span */
Bridge.makeShip = function () {
  const g = new GB(0, 0, false), cols = [[0.85, 0.2, 0.15], [0.15, 0.4, 0.75], [0.9, 0.7, 0.15], [0.2, 0.6, 0.35], [0.85, 0.85, 0.85]];
  g.box(-7, -3, -55, 7, 4, 55, 0.12, 0.14, 0.18); g.box(-6.5, 4, 40, 6.5, 18, 52, 0.95, 0.95, 0.95); g.box(-2, 18, 46, 2, 26, 48, 0.85, 0.2, 0.15);
  for (let row = -45; row < 36; row += 6.5) for (let k = -2; k <= 2; k++) for (let l = 0; l < 2 + ((row * 7 + k * 3) & 1); l++) { const c = cols[Math.floor(Math.abs(row * 3 + k * 5 + l)) % cols.length]; g.box(k * 2.6 - 1.2, 4 + l * 2.6, row, k * 2.6 + 1.2, 6.5 + l * 2.6, row + 6, c[0], c[1], c[2]); }
  const m = g.mesh(MAT.prop, true, true); m.frustumCulled = false; Bridge.shipT = 0; if (Bridge._pend && Bridge.group) { for (const s of Bridge._pend) Bridge.group.add(s); Bridge._pend = null; } return m;
};
Bridge.anim = function (dt) {
  if (!Bridge.built) return; const n = env.night || 0, lamp = env.lampOn || 0;
  if (Bridge.lightMat) Bridge.lightMat.opacity = 0.85 * lamp; if (Bridge.headMat) Bridge.headMat.opacity = 0.25 + 0.75 * lamp; if (Bridge.floodMat) Bridge.floodMat.opacity = 0.09 * n;
  if (Bridge.beaconMat) Bridge.beaconMat.color.setHex((App.time % 1.6) < 0.35 ? 0xff2a2a : 0x3a0808);
  /* the ship: 3 km up the strait and back, under the middle of the main span */
  const S = Bridge.ship; if (S && Bridge.py.length) { Bridge.shipT += dt; const P0 = Bridge.py[0], P1 = Bridge.py[1], mx = (P0.x + P1.x) / 2, mz = (P0.z + P1.z) / 2, tx = (P1.x - P0.x) / BRIDGE.MAIN, tz = (P1.z - P0.z) / BRIDGE.MAIN, nx = -tz, nz = tx;
    const per = 1000, ph = (Bridge.shipT % per) / per, fwd = ph < 0.5, k = fwd ? ph * 2 : 2 - ph * 2, d = (k - 0.5) * 3000;
    S.position.set(mx + nx * d + tx * 60, 0, mz + nz * d + tz * 60); S.rotation.y = Math.atan2(nx, nz) + (fwd ? 0 : Math.PI); S.updateMatrix(); }
};

/* ---------- the letterbox and title cards ---------- */
Bridge.UI = function () {
  if (Bridge.ui) return; const st = document.createElement('style');
  st.textContent = '#brBars:before,#brBars:after{content:"";position:fixed;left:0;right:0;height:0;background:#000;z-index:30;transition:height .9s cubic-bezier(.2,.8,.2,1);pointer-events:none}#brBars:before{top:0}#brBars:after{bottom:0}' +
    'body.brCine #brBars:before,body.brCine #brBars:after{height:11vh}body.brCine #hud,body.brCine #phBtn,body.brCine #touch .tBtn{opacity:0;transition:opacity .6s}' +
    '#brTitle{position:fixed;left:0;right:0;bottom:13vh;z-index:31;text-align:center;color:#fff;pointer-events:none;opacity:0;transform:translateY(14px);transition:opacity 1s,transform 1.2s cubic-bezier(.2,.8,.2,1);text-shadow:0 2px 18px rgba(0,0,0,.6)}' +
    '#brTitle.on{opacity:1;transform:none}#brTitle b{display:block;font:900 clamp(30px,6.4vw,78px)/1 Georgia,serif;letter-spacing:.14em}#brTitle span{display:block;margin-top:10px;font-size:clamp(13px,1.8vw,20px);letter-spacing:.2em;text-transform:uppercase;opacity:.9}#brTitle i{display:block;margin-top:14px;font-style:normal;font-size:12px;opacity:.6}';
  document.head.appendChild(st); const bars = document.createElement('div'); bars.id = 'brBars'; document.body.appendChild(bars);
  const box = document.createElement('div'); box.id = 'brTitle'; box.innerHTML = '<b></b><span></span><i></i>'; document.body.appendChild(box);
  Bridge.ui = { box, t: box.querySelector('b'), s: box.querySelector('span'), k: box.querySelector('i') };
};
