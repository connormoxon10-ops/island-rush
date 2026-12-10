/* ================= FORT BASTION: the military base island =================
   An island out to sea south-east of the main island, between it and Isla Solana, that holds a fortified military base. You cannot land on it:
   its air defences shoot down anything that flies low over it (unless it's one of its own helicopters), and there is nowhere to put a plane
   down. Fly over it high and bail out (F above 60 m), and come down under your parachute (08_para.js).
   On the island:
   - a level plateau inside a fence with eight watchtowers and a gate: the headquarters with its flags, four barracks, the mess hall, a parade
     ground, the motor pool with its tank yard, a hangar, two helipads and a control tower, a fuel farm, ammunition bunkers, four anti-aircraft
     guns, containers, sandbags, barriers and floodlights; a radar dome, a turning radar dish and a lattice comms mast on the rocky ridge;
   - a road down from the gate to the harbour: a concrete apron, a pier, a boathouse, a dockside crane, two moored patrol boats, and the barge
     and its tug (the tank's way out: 08_bastank.js); two coastal gun bunkers on the cliffs.
   The guards are in 08_basguard.js, the helicopters in 08_basheli.js, the tank and the barge run in 08_bastank.js.
   Everything solid is put into the chunks' colliders as they are built (Bastion.chunk), so cars, people and aircraft all hit it. */
const BASTION = { X: 6300, Z: 3500, R: 650, H: 14, FENCE: 300, APRON: 2.4, NAME: 'Fort Bastion', ISLE: 'Bastion Island', AA_AGL: 160, AA_T: 5 };
const Bastion = { s: null, built: false, group: null, boxes: [], cyls: [], near: false, aaT: 0, warnT: 0, onIsle: false, said: false, dish: null, lights: [] };

/* ---------- the layout (local metres: u east, v south, from the island's middle) ---------- */
const BS_L = {
  hq: [-30, -95, 46, 24, 9.5], mess: [62, -38, 30, 20, 6.5], hangar: [135, 112, 52, 40, 14], shed: [-130, 72, 64, 26, 9], tower: [205, 70, 7, 7, 17],
  barracks: [[90, -185], [90, -160], [90, -135], [90, -110]], pads: [[100, 32], [170, 32]], fuel: [[-195, -62], [-195, -36], [-169, -62], [-169, -36]],
  bunkers: [[-205, -165], [-175, -180], [-145, -192]], aa: [[-205, 195], [195, -205], [205, 200], [-210, -200]], yard: [-130, 118, 80, 42],
  conts: [[-60, 178, 0], [-42, 178, 1], [-60, 181, 2, 1], [40, 186, 3], [58, 186, 0], [76, 186, 1], [40, 189, 2, 1], [-20, 218, 3], [-2, 218, 0], [-20, 221, 1, 1], [150, -60, 2], [150, -56, 0, 1], [168, -60, 1]],
  radar: [395, -40], dish: [360, 50], mast: [330, -150], gate: -300, cguns: [[-505, -170], [-505, 170]],
  parade: [-60, -38, 70, 36], tents: [[-110, -130], [-90, -130], [-70, -130], [-110, -150], [-90, -150]], trucks: [[-160, 118, 1.57], [-145, 118, 1.57], [-100, 118, 1.57], [10, 60, 0], [-250, 10, 0]]
};
/* the harbour (local u of the apron's west edge, and its extent) */
const BS_HB = { u0: -BASTION.R - 40, u1: -BASTION.R + 95, v0: -80, v1: 80, pierV: -70, bargeU: -BASTION.R - 70, bargeV: 10 };

Bastion.plan = function () { Bastion.s = { x: BASTION.X, z: BASTION.Z }; Bastion.layout(); };
/* the island's edge, warped */
Bastion.edge = (u, v) => Math.hypot(u * 0.95, v * 1.08) + noise2(u * 0.003 + 11, v * 0.003 - 4) * 90 + noise2(u * 0.012, v * 0.012) * 18;
Bastion.raw = function (x, z) {
  const u = x - BASTION.X, v = z - BASTION.Z, R = BASTION.R, re = Bastion.edge(u, v);
  if (re > R + 650) return -24;
  let h = BASTION.H + noise2(u * 0.02, v * 0.02) * 0.25;
  /* the ridge in the east, rocky hills */
  const rg = sstep(310, 430, u + noise2(v * 0.01, 3) * 30); h += rg * (14 + fbm(u * 0.006 + 2, v * 0.006 - 7, 3) * 16 + Math.max(0, 1 - Math.abs(v + 60) / 260) * 14);
  /* outside the fence it rolls a little */
  const out = sstep(BASTION.FENCE + 20, BASTION.FENCE + 90, Math.hypot(u, v)); h += out * (fbm(u * 0.01 - 3, v * 0.01 + 1, 2) * 4);
  /* cliffs down to a rocky shore all round */
  h = lerp(h, 1.2 + noise2(u * 0.05, v * 0.05) * 0.6, sstep(R - 160, R - 70, re));
  const shelf = lerp(-3, -24, sstep(R + 20, R + 450, re)); h = lerp(h, shelf, sstep(R - 40, R + 30, re));
  return h;
};
/* the harbour cut into the west shore, the road down to it, the base plateau levelled */
Bastion.shape = function (x, z, h) {
  const u = x - BASTION.X, v = z - BASTION.Z; if (Math.abs(u) > BASTION.R + 900 || Math.abs(v) > BASTION.R + 900) return h;
  const w0 = 1 - sstep(BASTION.R + 500, BASTION.R + 850, Math.hypot(u, v)); if (w0 > 0) h = Math.max(h, lerp(h, Bastion.raw(x, z), w0));
  const fr = Math.hypot(u, v); if (fr < BASTION.FENCE + 40) h = lerp(h, BASTION.H, 1 - sstep(BASTION.FENCE + 10, BASTION.FENCE + 40, fr));
  /* the road: from the gate down to the apron, 12 m wide */
  const ru0 = BASTION.FENCE + 10, ru1 = BS_HB.u1 + BASTION.R - BASTION.R; const g0 = -ru0, g1 = BS_HB.u1;
  if (u < g0 + 10 && u > g1 - 10 && Math.abs(v) < 26) { const t = clamp((g0 - u) / (g0 - g1), 0, 1), rh = lerp(BASTION.H, BASTION.APRON, sm01(t)), w = 1 - sstep(7, 24, Math.abs(v)); h = lerp(h, rh, w); }
  /* the apron: flat concrete; past its west edge, deep water for the barge */
  if (u > BS_HB.u0 - 300 && u < BS_HB.u1 + 40 && v > BS_HB.v0 - 60 && v < BS_HB.v1 + 60) {
    const inA = (1 - sstep(BS_HB.u1, BS_HB.u1 + 30, u)) * (1 - sstep(0, 40, Math.max(BS_HB.v0 - v, v - BS_HB.v1)));
    if (u >= BS_HB.u0) h = lerp(h, BASTION.APRON, inA);
    else { const sea = (1 - sstep(0, 50, Math.max(BS_HB.v0 - v, v - BS_HB.v1))) * sstep(0, 8, BS_HB.u0 - u); h = lerp(h, Math.min(h, -7), sea); if (u > BS_HB.u0 - 4) h = Math.min(h, BASTION.APRON - (BS_HB.u0 - u) * 2.4); }
  }
  return Suit.shape(u, v, h);   /* the TEMPEST vault's pit (08_suit.js) */
};
Bastion.on = function (x, z) { return Bastion.s && Bastion.edge(x - BASTION.X, z - BASTION.Z) < BASTION.R - 50; };
Bastion.inside = function (x, z) { return Math.hypot(x - BASTION.X, z - BASTION.Z) < BASTION.FENCE; };
Bastion.ground = function (x, z, o) {
  const u = x - BASTION.X, v = z - BASTION.Z; if (Math.abs(u) > BASTION.R + 60 || Math.abs(v) > BASTION.R + 60) return;
  if (Bastion.paved(u, v)) { o.mu = 1; o.rr = 0.012; o.rough = 0.02; o.road = true; o.water = false; }
};
/* concrete and tarmac: inside the fence's roads and pads, the road down, the apron */
Bastion.paved = function (u, v) {
  if (u >= BS_HB.u0 && u <= BS_HB.u1 && v >= BS_HB.v0 && v <= BS_HB.v1) return true;
  if (u >= SV.u0 - 1 && u <= SV.room[1] && v >= SV.v0 - 1 && v <= SV.v1 + 1) return true;   /* the vault's pit */
  if (u < -BASTION.FENCE + 12 && u > BS_HB.u1 - 4 && Math.abs(v) < 7) return true;
  const r = Math.hypot(u, v); if (r > BASTION.FENCE - 4) return false;
  if (Math.abs(v) < 7 || Math.abs(u - 20) < 6 || Math.abs(v + 60) < 6) return true;   /* the main roads */
  for (const p of BS_L.pads) if (Math.hypot(u - p[0], v - p[1]) < 13) return true;
  const Y = BS_L.yard; if (Math.abs(u - Y[0]) < Y[2] / 2 && Math.abs(v - Y[1]) < Y[3] / 2) return true;
  const Pq = BS_L.parade; if (Math.abs(u - Pq[0]) < Pq[2] / 2 && Math.abs(v - Pq[1]) < Pq[3] / 2) return true;
  if (Math.abs(u - 135) < 30 && v > 88 && v < 150) return true;
  return false;
};
const BS_TAR = lc(0x34373b), BS_CON = lc(0x8d8b84), BS_LINE = lc(0xd9c94a), BS_DIRT = lc(0x7a6a52), BS_ROCK = lc(0x6b665e), BS_GRASS = lc(0x5f6b44), BS_WHITE = lc(0xe8e8e2);
Bastion.tint = function (x, z, h, slope, c) {
  const u = x - BASTION.X, v = z - BASTION.Z; if (Math.abs(u) > BASTION.R + 80 || Math.abs(v) > BASTION.R + 80 || h < 0.6) return;
  const k = 1 - sstep(BASTION.R - 150, BASTION.R - 70, Bastion.edge(u, v));
  if (k > 0) { c.lerp(BS_GRASS, 0.55 * k); c.lerp(BS_ROCK, sstep(0.3, 0.6, slope) * k); }
  const r = Math.hypot(u, v); if (r < BASTION.FENCE + 4) c.lerp(BS_DIRT, 0.88 * (0.8 + 0.2 * noise2(x * 0.05, z * 0.05)));
  if (Bastion.paved(u, v)) {
    const ap = u >= BS_HB.u0 && u <= BS_HB.u1, pad = BS_L.pads.some((p) => Math.hypot(u - p[0], v - p[1]) < 13);
    c.copy(ap || pad || (Math.abs(u - BS_L.yard[0]) < 40 && Math.abs(v - BS_L.yard[1]) < 23) ? BS_CON : BS_TAR); c.multiplyScalar(0.94 + 0.06 * noise2(x * 0.3, z * 0.3));
    void pad;
  }
};
Bastion.clearTree = function (x, z) {
  const u = x - BASTION.X, v = z - BASTION.Z; if (Math.abs(u) > BASTION.R + 60 || Math.abs(v) > BASTION.R + 60) return false;
  if (Math.hypot(u, v) < BASTION.FENCE + 25) return true; if (u < -BASTION.FENCE + 30 && u > BS_HB.u0 - 30 && Math.abs(v) < BS_HB.v1 + 30) return true;
  if (Math.hypot(u - BS_L.radar[0], v - BS_L.radar[1]) < 30 || Math.hypot(u - BS_L.dish[0], v - BS_L.dish[1]) < 22 || Math.hypot(u - BS_L.mast[0], v - BS_L.mast[1]) < 20) return true;
  for (const g of BS_L.cguns) if (Math.hypot(u - g[0], v - g[1]) < 25) return true;
  return false;
};

/* ---------- solids: boxes and cylinders in world metres, handed to the chunks as they are built ---------- */
/* box: [x0, z0, x1, z1, yTop, yBottom]; a rotated footprint is boxed by its bounds */
Bastion.addBox = function (u, v, w, d, y0, y1, yaw) {
  const x = BASTION.X + u, z = BASTION.Z + v; if (yaw) { const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), W = w * c + d * s, D = w * s + d * c; w = W; d = D; }
  Bastion.boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, y1, y0]);
};
Bastion.addCyl = function (u, v, r, y0, y1) { Bastion.cyls.push([BASTION.X + u, BASTION.Z + v, r, y0, y1, 0, 2]); };
Bastion.chunk = function (ch) {
  if (!Bastion.s) return; const x0 = ch.x0, z0 = ch.z0, x1 = x0 + CHUNK, z1 = z0 + CHUNK;
  if (x1 < BASTION.X - BASTION.R - 300 || x0 > BASTION.X + BASTION.R + 300 || z1 < BASTION.Z - BASTION.R - 300 || z0 > BASTION.Z + BASTION.R + 300) return;
  for (const b of Bastion.boxes) if (b[2] > x0 && b[0] < x1 && b[3] > z0 && b[1] < z1) ch.cols.b.push([b[0], b[1], b[2], b[3], b[4], b[5], 0, 0, 0]);
  for (const c of Bastion.cyls) if (c[0] + c[2] > x0 && c[0] - c[2] < x1 && c[1] + c[2] > z0 && c[1] - c[2] < z1) ch.cols.c.push(c.slice());
};
/* the solid layout: built once at planning, before any chunk */
Bastion.layout = function () {
  const H = BASTION.H, L = BS_L, B = (u, v, w, d, h, yaw, y0) => Bastion.addBox(u, v, w, d, (y0 || H), (y0 || H) + h, yaw);
  Suit.layout();
  B(L.hq[0], L.hq[1], L.hq[2], L.hq[3], L.hq[4]); B(L.mess[0], L.mess[1], L.mess[2], L.mess[3], L.mess[4]);
  for (const b of L.barracks) B(b[0], b[1], 34, 12, 5.2);
  /* the motor pool shed: back and side walls and the roof (open to the yard) */
  const S = L.shed; B(S[0], S[1] - S[3] / 2 + 0.4, S[2], 0.8, S[4]); B(S[0] - S[2] / 2 + 0.4, S[1], 0.8, S[3], S[4]); B(S[0] + S[2] / 2 - 0.4, S[1], 0.8, S[3], S[4]);
  for (let k = -2; k <= 2; k++) Bastion.addCyl(S[0] + k * 14, S[1] + S[3] / 2 - 0.5, 0.35, H, H + S[4]);
  /* the hangar: walls, open at the front (south) */
  const G = L.hangar; B(G[0], G[1] - G[3] / 2 + 0.5, G[2], 1, G[4]); B(G[0] - G[2] / 2 + 0.5, G[1], 1, G[3], G[4]); B(G[0] + G[2] / 2 - 0.5, G[1], 1, G[3], G[4]);
  B(L.tower[0], L.tower[1], L.tower[2], L.tower[3], L.tower[4]);
  for (const f of L.fuel) Bastion.addCyl(f[0], f[1], 6.5, H, H + 9);
  for (const b of L.bunkers) B(b[0], b[1], 16, 12, 4.5);
  for (const a of L.aa) Bastion.addCyl(a[0], a[1], 4.5, H, H + 1.3);
  for (const c of L.conts) B(c[0], c[1], 12.2, 2.5, 2.6, 0, H + (c[3] ? 2.6 : 0));
  for (const t of L.tents) B(t[0], t[1], 8, 5, 3);
  for (const t of L.trucks) B(t[0], t[1], 2.6, 7, 3, t[2]);
  /* filler on a grid: anywhere that's not road, pad, yard or an existing building */
  const F = BASTION.FENCE; Bastion.fill = []; const rnd = mulberry32(7171), occ = [];
  const oc = (u, v, w, d) => occ.push([u - w / 2 - 4, v - d / 2 - 4, u + w / 2 + 4, v + d / 2 + 4]);
  oc(L.hq[0], L.hq[1] + 8, L.hq[2], L.hq[3] + 30); oc(L.mess[0], L.mess[1], L.mess[2], L.mess[3]); oc(L.hangar[0], L.hangar[1] + 10, L.hangar[2] + 20, L.hangar[3] + 20); oc(L.shed[0], L.shed[1], L.shed[2], L.shed[3]); oc(L.tower[0], L.tower[1], 12, 12);
  for (const b of L.barracks) oc(b[0], b[1], 36, 14); for (const p of L.pads) oc(p[0], p[1], 30, 30); for (const f of L.fuel) oc(f[0], f[1], 16, 16); for (const b of L.bunkers) oc(b[0], b[1], 20, 18); for (const a of L.aa) oc(a[0], a[1], 12, 12);
  oc(222, -120, 58, 26);   /* the TEMPEST vault (08_suit.js) */
  oc(L.yard[0], L.yard[1], L.yard[2], L.yard[3]); oc(L.parade[0], L.parade[1] - 6, L.parade[2], L.parade[3] + 16); for (const c of L.conts) oc(c[0], c[1], 13, 4); for (const t of L.tents) oc(t[0], t[1], 9, 6); for (const t of L.trucks) oc(t[0], t[1], 8, 8);
  const free = (u, v, w, d) => { if (Math.hypot(u, v) > F - 25 - Math.max(w, d) / 2) return false; if (Math.abs(v) < d / 2 + 12 || Math.abs(u - 20) < w / 2 + 12 || (Math.abs(v + 60) < d / 2 + 12 && u > -205 && u < 255)) return false;
    for (const o of occ) if (u + w / 2 > o[0] && u - w / 2 < o[2] && v + d / 2 > o[1] && v - d / 2 < o[3]) return false; return true; };
  for (let gu = -F + 30; gu < F - 30; gu += 34) for (let gv = -F + 30; gv < F - 30; gv += 30) { const t = rnd(), k = t < 0.25 ? 0 : t < 0.45 ? 1 : t < 0.62 ? 2 : t < 0.85 ? 3 : 4;
    const w = [24, 14, 14, 4, 14][k], d = [14, 8, 9, 3, 1.1][k], h = [7, 3.4, 4.5, 2, 1][k], u = gu + (rnd() - 0.5) * 6, v = gv + (rnd() - 0.5) * 6; if (!free(u, v, w, d)) continue; Bastion.fill.push([k, u, v, w, d, h, 0]); oc(u, v, w, d);
    if (k < 3) B(u, v, w, d, h + 0.5); else B(u, v, w, d, k === 3 ? 2.2 : 1); }
  /* the fence: eight straight runs with a tower at each corner, a gate in the west */
  for (let k = 0; k < 8; k++) { const a0 = (k + 0.5) / 8 * TAU, a1 = (k + 1.5) / 8 * TAU, ua = Math.cos(a0) * F, va = Math.sin(a0) * F, ub = Math.cos(a1) * F, vb = Math.sin(a1) * F;
    const n = Math.ceil(Math.hypot(ub - ua, vb - va) / 4); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, uu = lerp(ua, ub, t), vv = lerp(va, vb, t); if (uu < -F * 0.9 && Math.abs(vv) < 9) continue; Bastion.addBox(uu, vv, 4.2, 4.2, H, H + 3.4); Bastion.boxes[Bastion.boxes.length - 1].see = true; }
    Bastion.addCyl(Math.cos(a0) * F, Math.sin(a0) * F, 2.4, H, H + 9.5); }
  /* the ridge: radar, dish, mast */
  const rh = (u, v) => Bastion.raw(BASTION.X + u, BASTION.Z + v);
  Bastion.addCyl(L.radar[0], L.radar[1], 10, rh(L.radar[0], L.radar[1]) - 1, rh(L.radar[0], L.radar[1]) + 14); Bastion.addCyl(L.dish[0], L.dish[1], 1.2, rh(L.dish[0], L.dish[1]), rh(L.dish[0], L.dish[1]) + 12);
  Bastion.addCyl(L.mast[0], L.mast[1], 3, rh(L.mast[0], L.mast[1]), rh(L.mast[0], L.mast[1]) + 45);
  for (const g of L.cguns) Bastion.addBox(g[0], g[1], 14, 14, rh(g[0], g[1]) - 1, rh(g[0], g[1]) + 4);
  /* the harbour: the boathouse, the crane legs, the pier's bollards */
  const ux = BS_HB.u1 - 25; Bastion.addBox(ux, -52, 30, 18, BASTION.APRON, BASTION.APRON + 8);
  for (const [cu, cv] of [[BS_HB.u0 + 14, 38], [BS_HB.u0 + 14, 54], [BS_HB.u0 + 30, 38], [BS_HB.u0 + 30, 54]]) Bastion.addCyl(cu, cv, 0.6, BASTION.APRON, BASTION.APRON + 22);
  Bastion.addBox(BS_HB.u0 + 70, 62, 12.2, 2.5, BASTION.APRON, BASTION.APRON + 5.2); Bastion.addBox(BS_HB.u0 + 70, 67, 12.2, 2.5, BASTION.APRON, BASTION.APRON + 2.6);
};

/* ---------- what you see ---------- */
const _bsM = new THREE.Matrix4(), _bsQ = new THREE.Quaternion(), _bsE = new THREE.Euler(0, 0, 0, 'YXZ'), _bsV = new THREE.Vector3(), _bsS = new THREE.Vector3(), _bsC = new THREE.Color();
Bastion.build = function () {
  if (Bastion.built || !Bastion.s) return; Bastion.built = true;
  const X = BASTION.X, Z = BASTION.Z, H = BASTION.H, L = BS_L, gb = new GB(X, Z, false), gl = new GB(X, Z, false);
  const BOX = ni(new THREE.BoxGeometry(1, 1, 1)), CYL = ni(new THREE.CylinderGeometry(1, 1, 1, 16, 1)), CYL8 = ni(new THREE.CylinderGeometry(1, 1, 1, 8, 1)), SPH = ni(new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI / 2)), CONE = ni(new THREE.ConeGeometry(1, 1, 12));
  const col = (hex) => lc(hex);
  /* put a unit shape at local (u, y, v), size (w, h, d), turned yaw */
  const put = (g, u, y, v, w, h, d, c, yaw, rx, rz, tgt) => { _bsM.compose(_bsV.set(X + u, y, Z + v), _bsQ.setFromEuler(_bsE.set(rx || 0, yaw || 0, rz || 0)), _bsS.set(w, h, d)); (tgt || gb).geo(g, _bsM, c, 0); };
  const box = (u, y, v, w, h, d, c, yaw, tgt) => put(BOX, u, y + h / 2, v, w, h, d, c, yaw, 0, 0, tgt);
  const cyl = (u, y, v, r, h, c, seg8, tgt) => put(seg8 ? CYL8 : CYL, u, y + h / 2, v, r, h, r, c, 0, 0, 0, tgt);
  const rod = (a, b, r, c) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); _bsV.set(dx / l, dy / l, dz / l); _bsQ.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _bsV); _bsM.compose(new THREE.Vector3(X + (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Z + (a[2] + b[2]) / 2), _bsQ, _bsS.set(r, l, r)); gb.geo(CYL8, _bsM, c, 0); };
  const CONC = col(0xb7b2a6), CONC2 = col(0x9c978b), CONCD = col(0x6f6b63), OLIVE = col(0x55603a), OLIVED = col(0x3d4529), TAN = col(0xb59f72), STEEL = col(0x7d8389), STEELD = col(0x41464b), WIN = col(0x1d2a33), ROOF = col(0x50534f), RED = col(0xb3241f), WHITE = col(0xeeeeea), SAND = col(0xc2ad7e), SANDD = col(0xa18e62), BLK = col(0x16171a), YEL = col(0xe6b800), RUST = col(0x7a4a2a), GLASS = col(0x6f8fa3), LAMP = col(0xfff3c4);
  const rh = (u, v) => Bastion.raw(X + u, Z + v);
  /* a building: walls, a parapet, rows of windows, doors, roof units */
  const bld = (u, v, w, d, h, wall, floors, opts) => {
    opts = opts || {}; box(u, H, v, w, h, d, wall); box(u, H + h, v, w + 0.3, 0.5, d + 0.3, CONC2);
    box(u, H, v, w + 0.4, 0.6, d + 0.4, CONCD);   /* plinth */
    const fl = floors || 1, fh = h / fl;
    for (let f = 0; f < fl; f++) { const y = H + f * fh + fh * 0.42, n = Math.floor(w / 4.2);
      for (let i = 0; i < n; i++) { const x = u - w / 2 + (i + 0.5) * w / n; if (opts.door && f === 0 && i === Math.floor(n / 2)) continue; for (const s of [-1, 1]) { box(x, y, v + s * (d / 2 + 0.02), 1.8, 1.35, 0.08, WIN); box(x, y - 0.14, v + s * (d / 2 + 0.12), 2.1, 0.12, 0.24, CONC2); } }
      const m = Math.floor(d / 4.2); for (let i = 0; i < m; i++) { const z = v - d / 2 + (i + 0.5) * d / m; for (const s of [-1, 1]) box(u + s * (w / 2 + 0.02), y, z, 0.08, 1.35, 1.8, WIN); } }
    if (opts.door) for (const s of opts.door) { box(u, H, v + s * (d / 2 + 0.05), 3.2, 3.0, 0.12, STEELD); box(u, H + 3.0, v + s * (d / 2 + 1.2), 5, 0.22, 2.6, CONC2); box(u, H - 0.1, v + s * (d / 2 + 1.6), 6, 0.25, 3.2, CONC); }
    for (let i = 0; i < Math.max(1, Math.floor(w / 14)); i++) { const x = u - w / 2 + 5 + i * 13; box(x, H + h, v - d / 4, 2.4, 1.3, 1.8, STEEL); box(x, H + h + 1.3, v - d / 4, 1.6, 0.1, 1.2, STEELD); }   /* air-con units */
    if (opts.sign) Bastion.signBoard(opts.sign, u, H + h - 1.2, v + (opts.sv || 1) * (d / 2 + 0.1), opts.sv === -1 ? Math.PI : 0, Math.min(w * 0.6, 14));
  };
  /* HQ: two floors, a portico, three flag poles */
  bld(L.hq[0], L.hq[1], L.hq[2], L.hq[3], L.hq[4], CONC, 2, { door: [1], sign: 'FORT BASTION · HEADQUARTERS', sv: 1 });
  for (let i = -1; i <= 1; i++) { const u = L.hq[0] + i * 9, v = L.hq[1] + L.hq[3] / 2 + 16; cyl(u, H, v, 0.12, 14, WHITE); cyl(u, H, v, 0.5, 0.5, CONCD); Bastion.flag(u, H + 12.6, v, i === 0 ? 0 : i < 0 ? 1 : 2); }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box(L.hq[0] + s * (6 + k * 3.2), H, L.hq[1] + L.hq[3] / 2 + 6, 1.2, 0.5, 1.2, col(0x6c7a45));   /* planters */
  bld(L.mess[0], L.mess[1], L.mess[2], L.mess[3], L.mess[4], CONC2, 1, { door: [1, -1], sign: 'MESS HALL' });
  for (const b of L.barracks) { bld(b[0], b[1], 34, 12, 5.2, col(0xa9a38f), 1, { door: [1] }); box(b[0], H + 5.2, b[1], 35, 0.8, 13, ROOF); }
  /* the motor pool shed: steel portal frame, corrugated walls, open to the yard */
  { const S = L.shed, w = S[2], d = S[3], h = S[4];
    box(S[0], H, S[1] - d / 2 + 0.4, w, h, 0.8, OLIVE); box(S[0] - w / 2 + 0.4, H, S[1], 0.8, h, d, OLIVE); box(S[0] + w / 2 - 0.4, H, S[1], 0.8, h, d, OLIVE);
    for (let k = 0; k < 16; k++) box(S[0] - w / 2 + 2 + k * (w - 4) / 15, H + 0.3, S[1] - d / 2 - 0.05, 0.12, h - 0.6, 0.12, OLIVED);   /* ribs */
    put(BOX, S[0], H + h + 1.2, S[1] - d / 4, w + 1, 0.3, d / 2 + 1.4, ROOF, 0, -0.18); put(BOX, S[0], H + h + 1.2, S[1] + d / 4, w + 1, 0.3, d / 2 + 1.4, ROOF, 0, 0.18);
    for (let k = -2; k <= 2; k++) { cyl(S[0] + k * 14, H, S[1] + d / 2 - 0.5, 0.35, h, STEELD, true); box(S[0] + k * 14, H + h - 0.6, S[1], 0.4, 0.6, d, STEELD); }
    Bastion.signBoard('MOTOR POOL · 3RD ARMOURED', S[0], H + h + 1.0, S[1] + d / 2 + 0.6, 0, 18);
    for (let k = 0; k < 4; k++) { box(S[0] - 22 + k * 11, H, S[1] - 6, 3, 1.6, 1.2, STEEL); box(S[0] - 22 + k * 11, H + 1.6, S[1] - 6, 3.2, 0.1, 1.4, STEELD); }   /* workbenches */
    for (let k = 0; k < 6; k++) cyl(S[0] + 26, H, S[1] - 8 + k * 1.3, 0.32, 0.95, k % 2 ? OLIVED : RUST);   /* oil drums */ }
  /* the tank yard: painted bays and jersey barriers */
  { const Y = L.yard; for (let k = 0; k < 14; k++) for (const s of [-1, 1]) box(Y[0] - Y[2] / 2 + 3 + k * (Y[2] - 6) / 13, H, Y[1] + s * (Y[3] / 2 + 0.6), 2.6, 0.9, 0.6, CONC2);
    for (let k = 0; k < 4; k++) box(Y[0] - 30 + k * 20, H + 0.01, Y[1], 0.25, 0.02, Y[3] - 6, YEL); }
  /* the hangar: barrel roof, ribs, open front, a big door slid aside */
  { const G = L.hangar, w = G[2], d = G[3], h = G[4], N = 14;
    for (let i = 0; i < N; i++) { const a0 = Math.PI * i / N, a1 = Math.PI * (i + 1) / N, x0 = -Math.cos(a0) * w / 2, y0 = Math.sin(a0) * (h - 6) + 6, x1 = -Math.cos(a1) * w / 2, y1 = Math.sin(a1) * (h - 6) + 6;
      gb.quadA([X + G[0] + x0, H + y0, Z + G[1] - d / 2], [X + G[0] + x1, H + y1, Z + G[1] - d / 2], [X + G[0] + x1, H + y1, Z + G[1] + d / 2], [X + G[0] + x0, H + y0, Z + G[1] + d / 2], -(x0 + x1) / w, 1, 0, OLIVE.r * (0.9 + 0.1 * (i % 2)), OLIVE.g * (0.9 + 0.1 * (i % 2)), OLIVE.b * (0.9 + 0.1 * (i % 2))); }
    box(G[0] - w / 2 + 0.5, H, G[1], 1, 6, d, OLIVED); box(G[0] + w / 2 - 0.5, H, G[1], 1, 6, d, OLIVED); box(G[0], H, G[1] - d / 2 + 0.5, w, h, 1, OLIVED);
    box(G[0] + w / 2 + 8, H, G[1] + d / 2 - 1, 16, 11, 0.8, STEEL); Bastion.signBoard('HANGAR 2 · AVIATION', G[0], H + h - 2, G[1] + d / 2 + 0.2, 0, 16); }
  /* helipads: raised concrete rims and lights */
  for (const p of L.pads) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; cyl(p[0] + Math.cos(a) * 12, H, p[1] + Math.sin(a) * 12, 0.18, 0.25, k % 2 ? YEL : WHITE, true); }
  /* the control tower: shaft, glass cab, antennae */
  { const T = L.tower; box(T[0], H, T[1], T[2], T[4], T[3], CONC); box(T[0], H + T[4], T[1], T[2] + 3, 3.2, T[3] + 3, GLASS); box(T[0], H + T[4] - 0.3, T[1], T[2] + 3.6, 0.3, T[3] + 3.6, CONC2); box(T[0], H + T[4] + 3.2, T[1], T[2] + 3.6, 0.4, T[3] + 3.6, CONC2);
    cyl(T[0] + 2, H + T[4] + 3.6, T[1], 0.06, 6, STEEL, true); cyl(T[0] - 2, H + T[4] + 3.6, T[1] + 1, 0.06, 4, STEEL, true); put(SPH, T[0], H + T[4] + 3.6, T[1] - 2, 1.2, 1.2, 1.2, WHITE); }
  /* fuel farm: tanks in a bund wall, ladders, pipes */
  for (const f of L.fuel) { cyl(f[0], H, f[1], 6.5, 9, col(0xcfd1c9)); put(SPH, f[0], H + 9, f[1], 6.5, 1.2, 6.5, col(0xbfc1b9)); for (let k = 0; k < 8; k++) box(f[0] + 6.6, H + 0.5 + k * 1.05, f[1], 0.1, 0.06, 0.8, STEELD); Bastion.decal(f[0], H + 5, f[1] + 6.55, 'JP-8', RED); }
  { const fx = L.fuel[0][0] + 15, fz = L.fuel[0][1] + 15; for (const [a, b, c, d] of [[-305, -90, -235, -90], [-305, -20, -235, -20], [-305, -90, -305, -20], [-235, -90, -235, -20]]) { const len = Math.hypot(c - a, d - b); box((a + c) / 2, H, (b + d) / 2, Math.max(0.6, Math.abs(c - a)), 1.2, Math.max(0.6, Math.abs(d - b)), CONC2); } rod([-270, H + 1.2, -55], [-200, H + 1.2, -55], 0.25, STEEL); void fx; void fz; }
  /* ammunition bunkers: earth mounds with steel doors */
  for (const b of L.bunkers) { put(SPH, b[0], H, b[1], 9, 5.5, 7, col(0x5f6b44)); box(b[0], H, b[1] + 6.2, 3.6, 3.2, 0.5, STEELD); box(b[0], H + 3.2, b[1] + 6.4, 5.4, 0.5, 1.2, CONC); Bastion.decal(b[0], H + 2.2, b[1] + 6.47, 'AMMO', YEL); }
  /* AA guns: sandbag rings, a turntable and twin barrels */
  for (const a of L.aa) { for (let k = 0; k < 16; k++) { const t = k / 16 * TAU; put(BOX, a[0] + Math.cos(t) * 4.5, H + 0.45, a[1] + Math.sin(t) * 4.5, 1.9, 0.9, 0.9, k % 2 ? SAND : SANDD, -t); put(BOX, a[0] + Math.cos(t + 0.2) * 4.5, H + 1.2, a[1] + Math.sin(t + 0.2) * 4.5, 1.8, 0.6, 0.85, k % 2 ? SANDD : SAND, -t - 0.2); }
    cyl(a[0], H, a[1], 1.6, 0.6, OLIVED); box(a[0], H + 0.6, a[1], 2.2, 1.0, 1.8, OLIVE); const yaw = Math.atan2(-a[0], -a[1]);
    for (const s of [-0.35, 0.35]) { const dx = Math.sin(yaw), dz = Math.cos(yaw), px = Math.cos(yaw) * s, pz = -Math.sin(yaw) * s; rod([a[0] + px, H + 1.5, a[1] + pz], [a[0] + px + dx * 4.2, H + 4.4, a[1] + pz + dz * 4.2], 0.09, STEELD); } box(a[0], H + 1.6, a[1], 1.6, 0.6, 1.4, OLIVED, yaw); }
  /* containers */
  const CC = [col(0x8a3a2b), col(0x2f5d8a), col(0x55603a), col(0xb08a3a)];
  for (const c of L.conts) { const y = H + (c[3] ? 2.6 : 0), cc = CC[c[2] % CC.length]; box(c[0], y, c[1], 12.2, 2.6, 2.44, cc); for (let k = 0; k < 20; k++) box(c[0] - 6 + 0.3 + k * 0.6, y + 0.1, c[1] - 1.24, 0.08, 2.4, 0.06, _bsC.copy(cc).multiplyScalar(0.8)); box(c[0] + 6.12, y + 0.1, c[1], 0.06, 2.4, 2.3, _bsC.copy(cc).multiplyScalar(0.7)); }
  /* the parade ground: a saluting dais and a flag */
  { const Pq = L.parade; box(Pq[0], H, Pq[1] - Pq[3] / 2 - 5, 14, 1.0, 5, CONC2); for (let k = 0; k < 4; k++) box(Pq[0] - 6 + k * 4, H + 1, Pq[1] - Pq[3] / 2 - 6.8, 0.06, 1.0, 0.06, STEEL); cyl(Pq[0], H, Pq[1] - Pq[3] / 2 - 10, 0.14, 16, WHITE); Bastion.flag(Pq[0], H + 14.6, Pq[1] - Pq[3] / 2 - 10, 0); }
  /* the fence: posts, chain-link panels (dark, see-through enough), barbed wire, corner towers with searchlights; the gate */
  const F = BASTION.FENCE;
  for (let k = 0; k < 8; k++) {
    const a0 = (k + 0.5) / 8 * TAU, a1 = (k + 1.5) / 8 * TAU, ua = Math.cos(a0) * F, va = Math.sin(a0) * F, ub = Math.cos(a1) * F, vb = Math.sin(a1) * F, len = Math.hypot(ub - ua, vb - va), n = Math.ceil(len / 3.2), yaw = Math.atan2(ub - ua, vb - va) + Math.PI / 2;
    for (let i = 0; i <= n; i++) { const t = i / n, uu = lerp(ua, ub, t), vv = lerp(va, vb, t); if (uu < -F * 0.9 && Math.abs(vv) < 8) continue; cyl(uu, H, vv, 0.06, 3.4, STEELD, true); put(BOX, uu, H + 3.5, vv, 0.05, 0.05, 0.6, STEELD, yaw, 0.6); }
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, uu = lerp(ua, ub, t), vv = lerp(va, vb, t); if (uu < -F * 0.9 && Math.abs(vv) < 9) continue; put(BOX, uu, H + 1.65, vv, len / n, 3.1, 0.03, col(0x62676b), yaw + Math.PI / 2, 0, 0, gl); for (const y of [3.55, 3.75]) put(BOX, uu, H + y, vv, len / n, 0.025, 0.025, STEEL, yaw + Math.PI / 2); }
    /* the corner tower */
    const tu = ua, tv = va; for (const [du, dv] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) rod([tu + du, H, tv + dv], [tu + du * 0.7, H + 8, tv + dv * 0.7], 0.14, OLIVED);
    box(tu, H + 8, tv, 4.4, 0.3, 4.4, OLIVED); for (const [du, dv, w, d] of [[0, -2.1, 4.4, 0.2], [0, 2.1, 4.4, 0.2], [-2.1, 0, 0.2, 4.4], [2.1, 0, 0.2, 4.4]]) box(tu + du, H + 8.3, tv + dv, w, 1.1, d, OLIVE);
    for (const [du, dv] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) cyl(tu + du, H + 8.3, tv + dv, 0.1, 2.3, OLIVED, true); put(BOX, tu, H + 10.8, tv, 5.2, 0.3, 5.2, ROOF, 0.785);
    Bastion.lights.push({ u: tu, v: tv, y: H + 9.6, a: a0 + Math.PI, ph: k }); cyl(tu, H + 9.3, tv, 0.35, 0.5, STEELD, true);
  }
  { const gu = -F; box(gu + 1, H, -9, 1.6, 4.6, 1.6, CONCD); box(gu + 1, H, 9, 1.6, 4.6, 1.6, CONCD); box(gu + 1, H + 4.6, 0, 1.4, 0.8, 19.6, CONCD); Bastion.signBoard('FORT BASTION · RESTRICTED AREA', gu - 0.4, H + 5.1, 0, -Math.PI / 2, 14);
    box(gu + 8, H, -12, 4, 3, 3.2, CONC2); box(gu + 8, H + 1.2, -10.35, 3, 1.1, 0.06, WIN); box(gu + 8, H + 3, -12, 4.6, 0.3, 3.8, ROOF);   /* the gate hut */
    put(BOX, gu + 3, H + 1.05, -4, 0.15, 0.15, 7.6, RED, 0, 0, 0); for (let k = 0; k < 4; k++) put(BOX, gu + 3, H + 1.05, -6.8 + k * 1.9, 0.17, 0.17, 0.9, WHITE); cyl(gu + 3, H, -8, 0.25, 1.1, STEELD, true);   /* the barrier arm */
    for (let k = 0; k < 6; k++) box(gu - 20 - k * 6, H - (k * 6) / (BASTION.FENCE - BS_HB.u1 - BASTION.R) * 0, (k % 2 ? 5 : -5), 2.4, 0.9, 0.6, CONC2); }
  /* sandbag nests by the gate and the HQ */
  for (const [u, v, a] of [[-F + 18, 16, 0], [-F + 18, -22, 0], [L.hq[0] + 30, L.hq[1] + 22, 1.2], [L.shed[0] + 40, L.shed[1] + 40, -0.6]]) for (let k = 0; k < 9; k++) { const t = a + (k - 4) * 0.26; put(BOX, u + Math.cos(t) * 3, H + 0.4 + (k % 2) * 0.02, v + Math.sin(t) * 3, 1.0, 0.8, 0.55, k % 2 ? SAND : SANDD, -t + Math.PI / 2); put(BOX, u + Math.cos(t) * 3, H + 1.1, v + Math.sin(t) * 3, 0.95, 0.55, 0.5, k % 2 ? SANDD : SAND, -t + Math.PI / 2); }
  /* floodlight poles along the roads */
  for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) { const u = k * 55, v = s * 9; if (Math.hypot(u, v) > F - 15) continue; cyl(u, H, v, 0.12, 9, STEELD, true); box(u, H + 9, v - s * 0.8, 0.4, 0.2, 1.8, STEELD); box(u, H + 8.85, v - s * 1.4, 0.5, 0.12, 0.6, LAMP, 0, gl); }
  /* the ridge: radar dome on a block, a turning dish, the comms mast */
  { const [ru, rv] = L.radar, y = rh(ru, rv); box(ru, y - 2, rv, 14, 7, 14, CONC); put(SPH, ru, y + 5, rv, 9.5, 9.5, 9.5, col(0xeeeeee)); cyl(ru, y + 5, rv, 9.6, 0.4, CONC2); box(ru, y - 2, rv + 7.1, 2.4, 2.8, 0.2, STEELD); }
  { const [du, dv] = L.dish, y = rh(du, dv); for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) rod([du + a, y - 1, dv + b], [du + a * 0.3, y + 10, dv + b * 0.3], 0.16, STEELD); box(du, y + 10, dv, 1.6, 0.8, 1.6, STEEL);
    const dish = new THREE.Group(), dg = new GB(0, 0, false); _bsM.compose(_bsV.set(0, 2.5, 0.4), _bsQ.setFromEuler(_bsE.set(-0.25, 0, 0)), _bsS.set(9, 3.2, 1)); dg.geo(BOX, _bsM, col(0xdcdcd6), 0);
    for (let k = -4; k <= 4; k++) { _bsM.compose(_bsV.set(k * 1.05, 2.5, -0.15), _bsQ.setFromEuler(_bsE.set(-0.25, 0, 0)), _bsS.set(0.08, 3.1, 0.25)); dg.geo(BOX, _bsM, col(0x8a8d90), 0); }
    _bsM.compose(_bsV.set(0, 1, 0), _bsQ.identity(), _bsS.set(0.5, 2, 0.5)); dg.geo(CYL8, _bsM, col(0x5a5f64), 0);
    const dm = dg.mesh(MAT.prop, true, true); dish.add(dm); dish.position.set(X + du, y + 10.8, Z + dv); Bastion.dish = dish; }
  { const [mu, mv] = L.mast, y = rh(mu, mv), Hm = 45, N = 15;
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, b = (k + 1) / 3 * TAU; rod([mu + Math.cos(a) * 2.6, y, mv + Math.sin(a) * 2.6], [mu + Math.cos(a) * 0.5, y + Hm, mv + Math.sin(a) * 0.5], 0.1, RED);
      for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, r0 = lerp(2.6, 0.5, t0), r1 = lerp(2.6, 0.5, t1); rod([mu + Math.cos(a) * r0, y + Hm * t0, mv + Math.sin(a) * r0], [mu + Math.cos(b) * r1, y + Hm * t1, mv + Math.sin(b) * r1], 0.04, i % 2 ? WHITE : RED); } }
    for (const h of [18, 30, 40]) { cyl(mu + 1, y + h, mv, 0.35, 1.6, WHITE); } cyl(mu, y + Hm, mv, 0.05, 4, STEEL, true); box(mu - 4, y, mv - 4, 5, 3, 4, CONC2); }
  /* coastal gun bunkers on the cliffs: a concrete casemate with a long barrel out to sea */
  for (const g of L.cguns) { const y = rh(g[0], g[1]); box(g[0], y - 1, g[1], 14, 5, 14, CONC2); box(g[0], y + 4, g[1], 16, 0.8, 16, CONCD); box(g[0] - 7.2, y + 1, g[1], 0.6, 2, 5, BLK);
    rod([g[0] - 6, y + 2, g[1]], [g[0] - 18, y + 2.6, g[1]], 0.32, STEELD); cyl(g[0] - 18, y + 2.3, g[1], 0.42, 0.6, STEELD); for (let k = 0; k < 10; k++) put(BOX, g[0] - 9 + k * 2, y + 4.8, g[1] + 7.6, 1.9, 0.6, 0.9, k % 2 ? SAND : SANDD); }
  /* ---- the harbour ---- */
  { const A = BASTION.APRON, u0 = BS_HB.u0, u1 = BS_HB.u1;
    /* quay edge: a concrete lip with fenders and bollards */
    box(u0 - 0.6, -2, 0, 1.2, A + 2.3, BS_HB.v1 - BS_HB.v0, CONCD); for (let v = BS_HB.v0 + 6; v < BS_HB.v1; v += 12) { cyl(u0 + 1.2, A, v, 0.35, 0.8, BLK); box(u0 - 1.3, A - 2.2, v, 0.5, 2.2, 1.6, BLK); }
    /* the pier, north side, out to sea on piles */
    const pv = BS_HB.pierV; box(u0 - 70, A - 0.4, pv, 140, 0.5, 8, col(0x6e665a)); for (let k = 0; k < 15; k++) for (const s of [-1, 1]) cyl(u0 - 140 + k * 10, -6, pv + s * 3.5, 0.35, 8.2, col(0x3a3530), true); for (let k = 0; k < 14; k++) cyl(u0 - 135 + k * 10, A + 0.1, pv + 3.6, 0.25, 0.6, BLK);
    /* the boathouse */
    { const Hs = BASTION.H; BASTION.H = A; bld(u1 - 25, -52, 30, 18, 8, col(0x8f8470), 1, { door: [1] }); BASTION.H = Hs; }
    /* the crane: four legs, a girder and a hook */
    for (const [cu, cv] of [[u0 + 14, 38], [u0 + 14, 54], [u0 + 30, 38], [u0 + 30, 54]]) cyl(cu, A, cv, 0.6, 22, YEL, true); box(u0 + 22, A + 22, 46, 22, 1.4, 18, YEL); box(u0 - 10, A + 23.4, 46, 60, 1.2, 1.6, YEL); box(u0 - 10, A + 18, 46, 0.08, 5, 0.08, STEELD); box(u0 + 18, A + 23.4, 46, 5, 3, 4, col(0xc9ccc9));
    /* containers on the apron, a fuel bowser, oil drums, a guard hut */
    for (const [cu, cv, c, up] of [[u0 + 70, 62, 0, 0], [u0 + 70, 67, 1, 0], [u0 + 70, 62, 2, 1], [u0 + 88, 64, 3, 0]]) { const y = A + (up ? 2.6 : 0), cc = CC[c]; box(cu, y, cv, 12.2, 2.6, 2.44, cc); for (let k = 0; k < 20; k++) box(cu - 6 + 0.3 + k * 0.6, y + 0.1, cv - 1.24, 0.08, 2.4, 0.06, _bsC.copy(cc).multiplyScalar(0.8)); }
    box(u1 - 20, A, 40, 4, 3, 3.2, CONC2); box(u1 - 20, A + 1.2, 41.65, 3, 1.1, 0.06, WIN); box(u1 - 20, A + 3, 40, 4.6, 0.3, 3.8, ROOF);
    for (let k = 0; k < 8; k++) cyl(u0 + 45 + (k % 4) * 1.3, A, 72 + Math.floor(k / 4) * 1.3, 0.32, 0.95, k % 3 ? OLIVED : RUST);
    Bastion.signBoard('FORT BASTION · NAVAL BASIN', u1 - 25, A + 6.5, -52 + 9.2, 0, 14);
    for (let v = BS_HB.v0 + 2; v < BS_HB.v1 - 2; v += 4) box(u0 + 3, A + 0.02, v, 0.3, 0.02, 2.4, YEL);   /* the quay's edge line */
    for (const v of [-60, -20, 20, 60]) { cyl(u0 + 20, A, v, 0.12, 9, STEELD, true); box(u0 + 20, A + 9, v, 1.8, 0.2, 0.4, STEELD); }
    /* two patrol boats moored at the pier */
    for (const [bu, bv] of [[u0 - 40, BS_HB.pierV - 8], [u0 - 80, BS_HB.pierV - 8]]) Bastion.patrolBoat(gb, X + bu, Z + bv, Math.PI / 2, false);
  }
  /* road markings, helipad circles and H, the parade ground's border (geometry: the ground is too coarse to paint them) */
  { const Y0 = H + 0.03, LINEc = col(0xd9c94a), WHc = col(0xe8e8e2);
    for (let u = -F + 14; u < F - 10; u += 8) if (Math.abs(u - 20) > 8) box(u, Y0, 0, 4, 0.02, 0.2, LINEc);
    for (let v = -F + 14; v < F - 10; v += 8) if (Math.abs(v) > 8 && Math.abs(v + 60) > 8 && Math.hypot(20, v) < F - 10) box(20, Y0, v, 0.2, 0.02, 4, LINEc);
    for (let u = -200; u < 250; u += 8) if (Math.abs(u - 20) > 8) box(u, Y0, -60, 4, 0.02, 0.2, LINEc);
    for (let u = -F + 14; u < F - 10; u += 2) for (const s of [-1, 1]) box(u, Y0, s * 6.6, 1.4, 0.02, 0.15, WHc);
    for (const p of L.pads) { for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; put(BOX, p[0] + Math.cos(a) * 10.5, Y0 + 0.01, p[1] + Math.sin(a) * 10.5, 1.7, 0.02, 0.35, WHc, -a + Math.PI / 2); }
      box(p[0] - 2.2, Y0, p[1], 0.8, 0.02, 7, WHc); box(p[0] + 2.2, Y0, p[1], 0.8, 0.02, 7, WHc); box(p[0], Y0, p[1], 3.6, 0.02, 0.8, WHc); }
    const Pq = L.parade; for (const s of [-1, 1]) { box(Pq[0], Y0, Pq[1] + s * (Pq[3] / 2 - 1.5), Pq[2] - 3, 0.02, 0.25, WHc); box(Pq[0] + s * (Pq[2] / 2 - 1.5), Y0, Pq[1], 0.25, 0.02, Pq[3] - 3, WHc); } }
  /* tents in rows: ridge roofs, guy ropes' pegs, an open flap */
  for (const t of L.tents) { const [u, v] = t; box(u, H, v, 8, 1.6, 5, OLIVED); put(BOX, u, H + 2.25, v - 1.35, 8.3, 0.12, 3.1, OLIVE, 0, 0.62); put(BOX, u, H + 2.25, v + 1.35, 8.3, 0.12, 3.1, OLIVE, 0, -0.62);
    for (const s of [-1, 1]) gb.triA([X + u + s * 4, H + 1.6, Z + v - 2.5], [X + u + s * 4, H + 3.05, Z + v], [X + u + s * 4, H + 1.6, Z + v + 2.5], s, 0, 0, OLIVED.r, OLIVED.g, OLIVED.b); box(u, H, v + 2.52, 1.4, 1.5, 0.05, BLK); }
  /* the rest of the base: workshops, stores, prefab offices, Quonset huts, crate stacks and HESCO walls, on a grid round what's already there */
  for (const f of Bastion.fill) {
    const [k, u, v, w, d, h, yaw] = f;
    if (k === 0) { put(BOX, u, H + h / 2, v, w, h, d, OLIVE, yaw); for (let i = 0; i < Math.floor(w / 1.2); i++) put(BOX, u + Math.cos(yaw) * (-w / 2 + 0.6 + i * 1.2), H + h / 2, v - Math.sin(yaw) * (-w / 2 + 0.6 + i * 1.2), 0.1, h - 0.2, d + 0.08, OLIVED, yaw); put(BOX, u, H + h + 0.5, v, w + 0.6, 0.3, d + 0.6, ROOF, yaw); put(BOX, u + Math.sin(yaw) * (d / 2 + 0.04), H + 2, v + Math.cos(yaw) * (d / 2 + 0.04), 4, 4, 0.1, STEELD, yaw); }
    else if (k === 1) { put(BOX, u, H + h / 2 + 0.3, v, w, h, d, col(0xd9d6cc), yaw); put(BOX, u, H + 0.15, v, w + 0.2, 0.3, d + 0.2, CONCD, yaw); for (let i = 0; i < 3; i++) put(BOX, u + Math.cos(yaw) * (-w / 3 + i * w / 3), H + 2, v - Math.sin(yaw) * (-w / 3 + i * w / 3) + 0, 1.3, 1, d + 0.06, WIN, yaw); put(BOX, u, H + h + 0.35, v, w + 0.4, 0.15, d + 0.4, STEEL, yaw); }
    else if (k === 2) { for (let i = 0; i < 10; i++) { const a0 = Math.PI * i / 10, a1 = Math.PI * (i + 1) / 10, x0 = -Math.cos(a0) * d / 2, y0 = Math.sin(a0) * h, x1 = -Math.cos(a1) * d / 2, y1 = Math.sin(a1) * h, cy = Math.cos(yaw), sy = Math.sin(yaw), P = (xx, yy, zz) => [X + u + cy * zz + sy * xx, H + yy, Z + v - sy * zz + cy * xx];
        gb.quadA(P(x0, y0, -w / 2), P(x1, y1, -w / 2), P(x1, y1, w / 2), P(x0, y0, w / 2), -(x0 + x1) / d * cy, 1, (x0 + x1) / d * sy, OLIVE.r * (i % 2 ? 0.92 : 1), OLIVE.g * (i % 2 ? 0.92 : 1), OLIVE.b * (i % 2 ? 0.92 : 1)); }
      put(BOX, u + Math.cos(yaw) * (w / 2), H + h * 0.45, v - Math.sin(yaw) * (w / 2), 0.2, h * 0.9, d * 0.9, CONC2, yaw); put(BOX, u + Math.cos(yaw) * (w / 2 + 0.05), H + 1.2, v - Math.sin(yaw) * (w / 2 + 0.05), 0.1, 2.4, 1.6, STEELD, yaw); }
    else if (k === 3) { for (let i = 0; i < 6; i++) { const ox = (i % 3 - 1) * 1.25, oy = Math.floor(i / 3) * 1.1; put(BOX, u + Math.cos(yaw) * ox, H + 0.55 + oy, v - Math.sin(yaw) * ox, 1.15, 1.05, 1.15, i % 2 ? col(0x6b5a3a) : col(0x5a4a2e), yaw); } put(BOX, u, H + 0.07, v + 2, 1.2, 0.14, 1.0, col(0x7a6a4a), yaw); }
    else { const n = Math.round(w / 1.1); for (let i = 0; i < n; i++) put(BOX, u + Math.cos(yaw) * (-w / 2 + 0.55 + i * 1.1), H + 0.5, v - Math.sin(yaw) * (-w / 2 + 0.55 + i * 1.1), 1.05, 1.0, 1.05, i % 2 ? SAND : SANDD, yaw); }
  }
  /* parked army trucks and jeeps (real car models in olive) */
  for (const [u, v, yaw] of L.trucks) { const def = CAR_BY_ID[Math.abs(u) % 3 < 1 ? 'overland' : 'hauler'] || CAR_BY_ID.hauler; if (!def) continue; const cm = buildCarModel(def, 0x55603a, { lod: 1 }); cm.position.set(X + u, H, Z + v); cm.rotation.y = yaw; Bastion.extra.push(cm); }
  const m = gb.mesh(MAT.prop, true, true); m.position.set(X, 0, Z);
  const fm = gl.mesh(MAT.prop, false, false); fm.position.set(X, 0, Z); fm.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const grp = Bastion.group = new THREE.Group(); grp.name = 'bastion'; grp.add(m, fm); if (Bastion.dish) grp.add(Bastion.dish);
  for (const o of Bastion.extra) grp.add(o); Bastion.extra.length = 0; scene.add(grp);
  /* searchlight beams on the towers (swing at night) */
  const bm = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), cg = new THREE.ConeGeometry(6, 60, 16, 1, true); cg.translate(0, -30, 0); cg.rotateX(-Math.PI / 2);
  for (const Lt of Bastion.lights) { const c = new THREE.Mesh(cg, bm); c.position.set(X + Lt.u, Lt.y, Z + Lt.v); c.visible = false; grp.add(c); Lt.mesh = c; }
};
Bastion.extra = [];
/* a flag on a pole (cloth that waves) */
Bastion.flags = [];
Bastion.flag = function (u, y, v, kind) {
  const c = mkCanvas(128, 80), g = c.getContext('2d');
  if (kind === 0) { g.fillStyle = '#3d4a2a'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#e6b800'; g.beginPath(); g.moveTo(64, 10); g.lineTo(84, 40); g.lineTo(64, 70); g.lineTo(44, 40); g.closePath(); g.fill(); g.fillStyle = '#3d4a2a'; g.fillRect(58, 30, 12, 20); }
  else if (kind === 1) { g.fillStyle = '#1f3d7a'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#fff'; g.fillRect(0, 34, 128, 12); g.fillRect(40, 0, 12, 80); }
  else { g.fillStyle = '#7a1f1f'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#f2f2f2'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('3rd', 64, 52); }
  const geo = new THREE.PlaneGeometry(3, 1.9, 8, 3); geo.translate(1.5, 0, 0); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: canvasTex(c, true, false), side: THREE.DoubleSide, roughness: 0.9 }));
  m.position.set(BASTION.X + u, y, BASTION.Z + v); Bastion.extra.push(m); Bastion.flags.push({ m, base: Float32Array.from(geo.attributes.position.array), ph: u * 0.3 });
};
Bastion.signBoard = function (txt, u, y, v, yaw, w) {
  const c = mkCanvas(1024, 128), g = c.getContext('2d'); g.fillStyle = '#20251a'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#e6b800'; g.lineWidth = 8; g.strokeRect(6, 6, 1012, 116);
  g.fillStyle = '#f2efe4'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, 66, 980);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 8), new THREE.MeshStandardMaterial({ map: canvasTex(c, true, false), roughness: 0.8 })); m.position.set(BASTION.X + u, y, BASTION.Z + v); m.rotation.y = yaw || 0; Bastion.extra.push(m);
};
Bastion.decal = function (u, y, v, txt, colr) {
  const c = mkCanvas(256, 96), g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 256, 96); g.fillStyle = '#' + colr.clone().convertLinearToSRGB().getHexString(); g.font = 'bold 72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 50);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(c, true, false), transparent: true, depthWrite: false })); m.position.set(BASTION.X + u, y, BASTION.Z + v); Bastion.extra.push(m);
};
/* a grey patrol boat: hull, wheelhouse, a gun on the bow, radar mast (also used by the barge chase: 08_bastank.js) */
Bastion.patrolBoat = function (gb, x, z, yaw, local) {
  const BOX = ni(new THREE.BoxGeometry(1, 1, 1)), CYL = ni(new THREE.CylinderGeometry(1, 1, 1, 10, 1)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3();
  const s = Math.sin(yaw), c = Math.cos(yaw), put = (g, lx, ly, lz, w, h, d, colr, ry, rx) => { M.compose(V.set(x + c * lx + s * lz, ly, z - s * lx + c * lz), Q.setFromEuler(E.set(rx || 0, yaw + (ry || 0), 0)), S.set(w, h, d)); gb.geo(g, M, colr, 0); };
  const GR = lc(0x6d757c), GRD = lc(0x4a5157), RED = lc(0x7a2a24), BLK = lc(0x141619), WIN = lc(0x1b2731), WH = lc(0xe8e8e4);
  for (let k = 0; k < 8; k++) { const t = k / 7, len = 16, zz = -len / 2 + t * len, w = 4.4 * (t > 0.6 ? 1 - (t - 0.6) * 1.6 : 1); put(BOX, 0, 0.9, zz, Math.max(0.6, w), 1.8, len / 7 + 0.05, GR); put(BOX, 0, 0.1, zz, Math.max(0.5, w * 0.9), 0.4, len / 7 + 0.05, RED); }
  put(BOX, 0, 1.85, -1, 4.2, 0.12, 13, GRD); put(BOX, 0, 2.9, -1.5, 3, 2.1, 4.6, GR); put(BOX, 0, 3.2, 0.82, 2.8, 0.7, 0.05, WIN); for (const sd of [-1, 1]) put(BOX, sd * 1.51, 3.2, -1.5, 0.05, 0.7, 3.8, WIN);
  put(BOX, 0, 4.1, -1.5, 3.2, 0.25, 4.8, GRD); put(CYL, 0, 5.4, -2, 0.08, 2.6, 0.08, BLK); put(BOX, 0, 6.4, -2, 1.6, 0.12, 0.3, BLK);
  put(CYL, 0, 2.3, 4.4, 0.6, 0.6, 0.6, GRD); put(BOX, 0, 2.7, 5.4, 0.14, 0.14, 2.2, BLK, 0, -0.1); put(BOX, 0, 2.3, -7.6, 3.4, 0.5, 0.4, WH);
  void local;
};

/* ---------- every frame ---------- */
Bastion.update = function (dt) {
  if (!Bastion.s) return; const px = Pl.x, pz = Pl.z, d = Math.hypot(px - BASTION.X, pz - BASTION.Z);
  if (d < BASTION.R + 2500 && !Bastion.built) Bastion.build();
  if (!Bastion.built) return;
  if (Bastion.dish) { Bastion.dish.rotation.y += dt * 0.9; Bastion.dish.updateMatrix(); }
  const night = (App.tod || 12) < 6.5 || (App.tod || 12) > 19;
  for (const Lt of Bastion.lights) if (Lt.mesh) { Lt.mesh.visible = night && d < 1800; if (Lt.mesh.visible) { Lt.mesh.rotation.set(-0.45, Lt.a + Math.sin(App.time * 0.35 + Lt.ph) * 0.9, 0, 'YXZ'); } }
  if (d < 900) for (const f of Bastion.flags) { const P = f.m.geometry.attributes.position, A = P.array, B = f.base; for (let i = 0; i < A.length; i += 3) { const xx = B[i]; A[i + 2] = Math.sin(xx * 2.2 - App.time * 5 + f.ph) * 0.18 * (xx / 3); } P.needsUpdate = true; }
  /* arriving: a banner */
  const on = Bastion.on(px, pz); if (on && !Bastion.onIsle && App.mode === 'play' && !Fly.on) UI.banner('Military base · restricted · stay low and out of sight', BASTION.NAME.toUpperCase()); Bastion.onIsle = on;
  /* the air defences: anything flying low over the island (that isn't one of its own helicopters) is shot down */
  if (Fly.on && Fly.p && !Fly.p.base && d < BASTION.R + 450) {
    const agl = Fly.p.agl || 0;
    if (agl < BASTION.AA_AGL || Fly.p.gnd) {
      Bastion.aaT += dt; Bastion.warnT -= dt;
      if (Bastion.warnT <= 0) { Bastion.warnT = 1.2; UI.toast('⚠ RADAR LOCK · Fort Bastion air defences · climb above ' + BASTION.AA_AGL + ' m or leave', 'bad'); if (Snd.ok) Snd.beep(1400, 0.12); }
      if (Bastion.aaT > 0.8) Bastion.flak(Fly.p, dt);
      if (Bastion.aaT > BASTION.AA_T || Fly.p.gnd) { Bastion.aaT = 0; Fly.crash('Shot down by Fort Bastion\'s air defences', false); }
    } else Bastion.aaT = Math.max(0, Bastion.aaT - dt * 2);
  } else Bastion.aaT = 0;
};
/* flak bursts round a low aircraft */
Bastion.flak = function (P, dt) {
  if (Math.random() > dt * 6) return; const a = Math.random() * TAU, r = 8 + Math.random() * 25, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, y = P.y + (Math.random() - 0.3) * 15;
  for (let i = 0; i < 6; i++) emit(Part.smoke, x, y, z, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.2, 2.5, 4, 0.12, 0.12, 0.12, 0.85, -0.3);
  emit(Part.fire, x, y, z, 0, 0, 0, 0.25, 4, 6, 1, 0.7, 0.3, 1, 0);
  if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.25, 0.4, 80, 900, Snd.sfx);
};
/* the map: the island's name */
Bastion.drawFull = function (g, k) {
  if (!Bastion.s) return; const s = FM.toScreen(BASTION.X, BASTION.Z); g.save(); g.font = '700 ' + Math.round(13 * k) + 'px Rajdhani, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 3.5 * k; g.fillStyle = '#ff6a5a'; g.strokeText('⛔ ' + BASTION.NAME.toUpperCase(), s[0], s[1]); g.fillText('⛔ ' + BASTION.NAME.toUpperCase(), s[0], s[1]);
  g.font = '600 ' + Math.round(10 * k) + 'px Rajdhani, sans-serif'; g.fillStyle = '#ffd2cc'; g.strokeText('restricted airspace · parachute in', s[0], s[1] + 14 * k); g.fillText('restricted airspace · parachute in', s[0], s[1] + 14 * k); g.restore();
};
