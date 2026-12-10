/* ================= PEDESTRIANS =================
   Walkers roam the town sidewalks on a corner graph (4 sidewalk corners per intersection, joined by sidewalk edges and
   crosswalks). Bodies are 10 InstancedMeshes (one draw each) animated on the CPU with a small joint hierarchy.
   Traffic stops for people on a crossing, people wait for gaps, dodge a fast car, and get bowled over (then get up) if hit. */
const Peds = { list: [], mesh: {}, group: null, spawnT: 0, hitCool: 0, ready: false, cap: 60 };
const PED_OFF = 7.9;
const PSKIN = [0xf3cfb3, 0xe8b894, 0xd29a6a, 0xb07a4f, 0x8a5a3a, 0x5e3b27].map(lc);
const PSHIRT = [0xc0392b, 0x2e6fa8, 0x3d8b5b, 0xe0b43a, 0xece9e0, 0x2b2f36, 0x8e5ba8, 0xe07a2f, 0x5aa6a6, 0xa9a9a0, 0xd96b8c, 0x4b5d3a, 0x1f3a5f, 0x7a1f2b].map(lc);
const PPANTS = [0x23262d, 0x3a4a63, 0x5b5348, 0x7a6a50, 0x2f3f2f, 0x55565b, 0x1d3557, 0x8a8a84].map(lc);
const PHAIR = [0x1b1511, 0x2e2018, 0x4a3524, 0x7a5a30, 0xb08a4a, 0x9a9a98, 0x0d0d0d, 0x6a3a22].map(lc);
const PSHOE = [0x15151a, 0x2a1d14, 0xe6e6e6, 0x3a3f4a, 0x7a2a22].map(lc);
const _pw = new THREE.Color(1, 1, 1), _pc = new THREE.Color();
const _pM = new THREE.Matrix4(), _pR = new THREE.Matrix4(), _pH = new THREE.Matrix4(), _pT = new THREE.Matrix4(), _pU = new THREE.Matrix4(), _pF = new THREE.Matrix4(), _pZ = new THREE.Matrix4().makeScale(0, 0, 0);
const _pE = new THREE.Euler(), _pQ = new THREE.Quaternion(), _pV = new THREE.Vector3(), _pS = new THREE.Vector3();
const _pr = { x: 0, z: 0 };

function initPeds() { Peds.group = new THREE.Group(); Peds.ready = true; }   /* every person is a Human (06_human.js), made when first drawn */

/* ---------- sidewalk graph ---------- */
function pedNodePos(T, n, p, out) { out.x = T.x0 + n.i * T.cell + n.sx * PED_OFF + p.jx; out.z = T.z0 + n.j * T.cell + n.sz * PED_OFF + p.jz; }
function pedEdges(T, n) {
  const N = T.N, r = [], j2 = n.j + n.sz, i2 = n.i + n.sx;
  r.push({ i: n.i, j: n.j, sx: -n.sx, sz: n.sz, cross: 1 }, { i: n.i, j: n.j, sx: n.sx, sz: -n.sz, cross: 1 });
  if (j2 >= 0 && j2 <= N) r.push({ i: n.i, j: j2, sx: n.sx, sz: -n.sz, cross: 0 });
  if (i2 >= 0 && i2 <= N) r.push({ i: i2, j: n.j, sx: -n.sx, sz: n.sz, cross: 0 });
  return r;
}
function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = clamp(t, 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
/* is the crosswalk (a to b) free of moving or parked vehicles over the next few seconds? */
function pedCrossClear(ax, az, bx, bz) {
  const test = (x, z, vx, vz) => {
    if (Math.abs(x - ax) > 60 && Math.abs(z - az) > 60) return true;
    const sp = Math.hypot(vx, vz);
    if (sp < 0.4) return distSeg(x, z, ax, az, bx, bz) > 3.4;
    for (let t = 0; t <= 3.2; t += 0.8) if (distSeg(x + vx * t, z + vz * t, ax, az, bx, bz) < 3.6) return false;
    return true;
  };
  if (!test(car.x, car.z, car.vx, car.vz)) return false;
  for (const d of Dyn.list) if (!test(d.x, d.z, d.vx, d.vz)) return false;
  return true;
}

function pedPickEdge(p) {
  const T = p.T, edges = pedEdges(T, p.a); let best = null, tot = 0;
  for (const e of edges) { if (p.prev && e.i === p.prev.i && e.j === p.prev.j && e.sx === p.prev.sx && e.sz === p.prev.sz) continue; e.w = e.cross ? 0.75 : 1.4; tot += e.w; }
  let r = Math.random() * tot;
  for (const e of edges) { if (e.w == null) continue; r -= e.w; if (r <= 0) { best = e; break; } }
  if (!best) best = edges.find((e) => e.w != null) || edges[0];
  return best;
}
function pedNext(p) {
  const e = pedPickEdge(p);
  p.next = e; p.crossing = !!e.cross; p.state = 'walk'; p.wait = 0;
  pedNodePos(p.T, e, p, _pr); p.tx = _pr.x; p.tz = _pr.z;
  if (e.cross) {
    pedNodePos(p.T, p.a, p, _pr); p.cax = _pr.x; p.caz = _pr.z;
    if (!pedCrossClear(p.cax, p.caz, p.tx, p.tz)) { p.state = 'wait'; p.wait = 0; }
  } else if (Math.random() < 0.09) { p.state = 'stand'; p.wait = 1.5 + Math.random() * 4; p.phone = Math.random() < 0.6; }
}
function pedArrive(p) {
  p.prev = p.a; p.a = p.next; p.crossing = false; p.onRoad = false; pedNext(p);
}
function pedLook() { /* colours are written per frame in writePed (parts are compacted per frame) */ }
const PGLASS = new THREE.Color(0.02, 0.02, 0.026);
/* hats: dome sphere + brim disc, positions in head space */
const HAT = {
  cap: { y: 0.125, z: -0.004, rx: -0.12, sx: 1.03, sy: 1.0, sz: 1.1, br: [0.078, 0.062], by: 0.168, bz: 0.104 },
  beanie: { y: 0.11, z: 0, rx: -0.05, sx: 1.08, sy: 1.22, sz: 1.12 },
  hard: { y: 0.125, z: 0, rx: 0, sx: 1.06, sy: 1.08, sz: 1.12, br: [0.1, 0.09], by: 0.15, bz: 0.092 },
  straw: { y: 0.135, z: 0, rx: 0, sx: 1.0, sy: 0.72, sz: 1.06, br: [0.24, 0.24], by: 0.158, bz: 0 },
  cowboy: { y: 0.142, z: 0, rx: 0, sx: 0.98, sy: 0.88, sz: 1.04, br: [0.215, 0.2], by: 0.158, bz: 0.01 },
  top: { y: 0.15, z: 0, rx: 0, sx: 0.9, sy: 1.5, sz: 0.95, br: [0.17, 0.17], by: 0.158, bz: 0 }
};
let _RL = null;
function pedRegionLook(p) {
  const a = p.app, T = p.T, ri = T ? towns.indexOf(T) : -1; if (ri < 0) return; const key = REG[ri % REG.length].key, r = Math.random;
  if (!_RL) { const f = (arr) => arr.map(lc); _RL = {
    hv: f([0xf08a1c, 0xe8d21c, 0xf2f2f2, 0xd8d8d0]), work: f([0x3a4a63, 0x4a5058, 0x6a5a48, 0x2b2f36]), hardc: f([0xe8d21c, 0xf08a1c, 0xf2f2f2, 0xd33a2a]),
    dsh: f([0xe6dcc0, 0xd9c49a, 0xf0ece0, 0xc9a574, 0x9a7a4a, 0xb4452b]), dpa: f([0x8a7a5a, 0xb09a72, 0x5b5348, 0x6a5a40]), straw: f([0xd9c27a, 0xe8d49a, 0xc9a85a]), cow: f([0x6a4a2c, 0x3a2a1c, 0xc9a574, 0x8a5a38]),
    fsh: f([0xb4452b, 0x3d6b3a, 0xc9a574, 0x2e5a8a, 0xd9c38a, 0x8a3a2b]), fpa: f([0x3a4a63, 0x4a5a78, 0x6a5a48]), capc: f([0x3d6b3a, 0xb4452b, 0x2e5a8a, 0xd8d8d0, 0x2b2f36]),
    bsh: f([0x2fc4c0, 0xff7a6a, 0xf5d04a, 0xf5f0e6, 0xff5a9a, 0x5ac26a, 0x8a5be0]), spa: f([0xf0e6d0, 0x2e6fa8, 0xf5f0e6, 0xe9b44a]), sun: f([0xf5ecd0, 0xff9a8a, 0xf5f0e6, 0x2fc4c0]),
    ajk: f([0xd33a2a, 0x2e6fa8, 0xf2f2f2, 0xf0a21c, 0x2a2f36, 0x3d8b5b, 0xe0e4ea]), apa: f([0x23262d, 0x2f3b4f, 0x4a4f5a]), bea: f([0xd33a2a, 0x2e6fa8, 0xf2f2f2, 0x2a2f36, 0xf0a21c, 0x7a2f8a]),
    lfl: f([0xb4452b, 0x3d6b3a, 0x2e5a8a, 0x6a4a2c, 0x3a3f3a, 0x8a3a2b]), lpa: f([0x3a4a63, 0x4a5058, 0x5b5348, 0x2f3f2f]), lcap: f([0x3d6b3a, 0x2b2f36, 0x6a4a2c, 0xb4452b]),
    cs: f([0x1f2430, 0x2a2f3a, 0x38404f, 0x16181d, 0x4a4f5a, 0x6a7280]), cw: f([0xf2f2f2, 0xdfe6ee, 0xc9d8e8]), cpa: f([0x1d1f26, 0x2a2f3a, 0x38404f]), cpt: f([0xf0d9c9, 0xd9e6f0, 0xf4f4f4, 0xff8a7a, 0xcfe0ff]) }; }
  const R = _RL, pk = (arr) => arr[(r() * arr.length) | 0], hat = (k, arr, bc) => { a.hat = { k, c: pk(arr), bc: bc || null }; };
  a.hat = null; a.glasses = false; a.shorts = false; a.glassC = null;
  if (key === 'harbor') { if (r() < 0.65) a.shirt = pk(R.hv); a.pants = pk(R.work); a.sleeve = true; if (r() < 0.38) hat('hard', R.hardc); else if (r() < 0.2) hat('cap', R.capc); }
  else if (key === 'desert') { a.shirt = pk(R.dsh); a.pants = pk(R.dpa); if (r() < 0.45) hat(r() < 0.5 ? 'straw' : 'cowboy', r() < 0.5 ? R.straw : R.cow); a.glasses = r() < 0.4; a.sleeve = r() < 0.6; }
  else if (key === 'farm') { a.shirt = pk(R.fsh); a.pants = pk(R.fpa); a.sleeve = true; if (r() < 0.4) { if (r() < 0.5) hat('cowboy', R.cow); else hat('cap', R.capc); } }
  else if (key === 'tropic') { a.shirt = pk(R.bsh); a.sleeve = r() < 0.25; a.shorts = r() < 0.6; a.pants = a.shorts ? pk(R.spa) : a.pants; a.glasses = r() < 0.5; if (r() < 0.3) hat('straw', R.sun); a.shoe = PSHOE[2]; }
  else if (key === 'alpine') { a.shirt = pk(R.ajk); a.pants = pk(R.apa); a.sleeve = true; if (r() < 0.55) hat('beanie', R.bea); a.glasses = r() < 0.25; a.glassC = a.glasses ? lc(0xff9a2a) : null; }
  else if (key === 'lake') { a.shirt = pk(R.lfl); a.pants = pk(R.lpa); a.sleeve = true; if (r() < 0.3) { if (r() < 0.5) hat('beanie', R.bea); else hat('cap', R.lcap); } }
  else if (key === 'city') { const suit = r() < 0.55; if (suit) { a.shirt = pk(R.cs); a.pants = a.shirt; a.sleeve = true; } else { a.shirt = pk(R.cpt); a.pants = pk(R.cpa); } a.glasses = r() < 0.3; a.shoe = PSHOE[0]; a.bag = !a.kid && r() < 0.4; }
  if (a.kid) { a.hat = a.hat && a.hat.k !== 'hard' ? a.hat : null; a.glasses = false; }
  if (a.old && !a.kid && r() < 0.3) a.glasses = true;
  if (a.skirt) a.shorts = false;
  if (key === 'tropic' || key === 'desert') a.sun = r() < 0.6;
}
const PHAIR_GREY = [0x9a9a98, 0xb8b8b4, 0xd0d0cc].map(lc);
function pedRandomLook() {
  const R = Math.random, r = (a) => a[(R() * a.length) | 0];
  const kid = R() < 0.09, old = !kid && R() < 0.13, fem = R() < 0.5, grey = old && R() < 0.7;
  let hst, t = R();
  if (kid) hst = t < 0.4 ? 'short' : t < 0.7 ? 'pony' : t < 0.88 ? 'curly' : 'long';
  else if (fem) hst = t < 0.28 ? 'long' : t < 0.46 ? 'pony' : t < 0.58 ? 'bun' : t < 0.82 ? 'short' : 'curly';
  else hst = t < 0.5 ? 'short' : t < 0.64 ? 'buzz' : t < 0.76 ? 'curly' : t < 0.84 + (old ? 0.1 : 0) ? 'bald' : t < 0.93 ? 'long' : t < 0.97 ? 'pony' : 'bun';
  const a = {
    s: kid ? 0.62 + R() * 0.12 : fem ? 0.88 + R() * 0.1 : 0.94 + R() * 0.1, hs: kid ? 1.26 : 1, skin: r(PSKIN), hair: grey ? r(PHAIR_GREY) : r(PHAIR), shirt: r(PSHIRT), pants: r(PPANTS), shoe: r(PSHOE),
    sleeve: R() < 0.4, bag: !kid && R() < 0.3 || kid && R() < 0.5, bagc: r(PSHIRT), kid, stout: (fem ? 0.9 : 0.94) + R() * (old ? 0.2 : 0.14),
    fem: !kid && fem || kid && R() < 0.5, hst, beard: !kid && !fem && hst !== 'bald' && R() < (old ? 0.34 : 0.2) || (!kid && !fem && hst === 'bald' && R() < 0.3), old,
    skirt: 0, tights: R() < 0.4, coat: !kid && R() < 0.13, shorts: false, glasses: !kid && R() < (old ? 0.38 : 0.1), glassC: null, sun: R() < 0.3, hat: null
  };
  if (a.fem && !kid && R() < 0.36) { a.skirt = R() < 0.4 ? 2 : 1; a.coat = false; if (a.skirt === 2) a.shirt = r(PSHIRT); }
  if (kid && a.fem && R() < 0.45) a.skirt = 1;
  if (a.coat) a.sleeve = true;
  return a;
}

/* ---------- spawning ---------- */
const _pf = { x: 0, z: 0 };
function pedFocus() { if (devOn('free')) { _pf.x = Dev.fx; _pf.z = Dev.fz; } else { _pf.x = Pl.x; _pf.z = Pl.z; } return _pf; }
function pedInView(x, z) {
  const dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz); if (d < 4) return true;
  const fx = -Math.sin(camera.rotation.y), fz = -Math.cos(camera.rotation.y); return (dx * fx + dz * fz) / d > 0.35 && d < 125;
}
function pedPlace(p, initial) {
  const f = pedFocus();
  for (let tries = 0; tries < 16; tries++) {
    let T = null, bd = 1e9;
    for (const t of towns) { const d = Math.max(Math.abs(f.x - t.cx), Math.abs(f.z - t.cz)) - t.half; if (d < 150 && d < bd) { bd = d; T = t; } }
    if (!T) return false;
    const N = T.N, fi = (f.x - T.x0) / T.cell, fj = (f.z - T.z0) / T.cell;
    const i = clamp(Math.round(fi + (Math.random() - 0.5) * 3.6), 0, N), j = clamp(Math.round(fj + (Math.random() - 0.5) * 3.6), 0, N);
    const a = { i, j, sx: Math.random() < 0.5 ? -1 : 1, sz: Math.random() < 0.5 ? -1 : 1 };
    const walk = pedEdges(T, a).filter((e) => !e.cross), e = walk.length && Math.random() < 0.85 ? walk[(Math.random() * walk.length) | 0] : pedEdges(T, a)[0];
    p.jx = (Math.random() - 0.5) * 0.7; p.jz = (Math.random() - 0.5) * 0.7;
    pedNodePos(T, a, p, _pr); const ax = _pr.x, az = _pr.z; pedNodePos(T, e, p, _pr);
    const t = Math.random(), x = ax + (_pr.x - ax) * t, z = az + (_pr.z - az) * t, d = Math.hypot(x - f.x, z - f.z);
    if (d < (initial ? 12 : 30) || d > (initial ? 135 : 140)) continue;
    if (!initial && pedInView(x, z)) continue;
    p.T = T; p.a = a; p.prev = null; p.x = x; p.z = z; p.y = T.baseH + 0.1; p.next = e; p.crossing = false; p.onRoad = false;
    pedNext(p); if (p.state === 'wait') { p.state = 'walk'; } p.yaw = Math.atan2(p.tx - p.x, p.tz - p.z);
    return true;
  }
  return false;
}
function pedSpawn(initial) {
  const p = { app: pedRandomLook(), x: 0, z: 0, y: 0, yaw: 0, v: 0, vt: 1.15 + Math.random() * 0.5, ph: Math.random() * TAU, state: 'walk', wait: 0, tilt: 0, jx: 0, jz: 0, t: 0, vx: 0, vz: 0, vy: 0, spin: 0, phone: false, runner: Math.random() < 0.07, onRoad: false, seed: Math.random() * 20, fleeT: 0 };
  if (p.runner) p.vt = 2.7 + Math.random() * 0.8;
  if (p.app.old) { p.runner = false; p.vt = 0.85 + Math.random() * 0.25; }
  p.pw = !p.app.kid && !p.runner && Math.random() < 0.07;
  if (!pedPlace(p, initial)) return false;
  pedRegionLook(p); Rel.adopt(p); Peds.list.push(p); return true;
}
function pedRespawn(p, i) {
  Fight.clear(p); Rel.release(p); p.pers = null; p.reg = null; p.wave = 0; p.gz = p.gp = 0; p.app = pedRandomLook(); p.runner = Math.random() < 0.07; p.vt = p.runner ? 2.7 + Math.random() * 0.8 : 1.15 + Math.random() * 0.5;
  if (p.app.old) { p.runner = false; p.vt = 0.85 + Math.random() * 0.25; } p.pw = !p.app.kid && !p.runner && Math.random() < 0.07;
  p.state = 'walk'; p.tilt = 0; p.v = 0;
  if (pedPlace(p, false)) { pedRegionLook(p); Rel.adopt(p); return true; } p.state = 'gone'; return false;
}

/* ---------- behaviour ---------- */
const _pcp = [0, 0];
function pedHit(p, c) {
  if (p.cop) { if (Peds.hitCool <= 0) { Peds.hitCool = 1.6; Police.copRunOver(p, c); } return; }
  const k = clamp(Math.abs(c.speed) / 14, 0.3, 1.5); const was = p.called; Fight.clear(p); if (was) p.keep = true;
  p.state = 'down'; p.t = 0; p.air = true; p.vx = c.vx * 0.7 + (Math.random() - 0.5) * 2; p.vz = c.vz * 0.7 + (Math.random() - 0.5) * 2; p.vy = 2.6 + k * 2.6;
  p.spin = (Math.random() < 0.5 ? -1 : 1) * (4 + k * 3); p.tilt = 0; p.crossing = false; p.onRoad = false;
  if (Peds.hitCool <= 0) {
    Peds.hitCool = 1.6; Snd.crash(7 + k * 6); Cam.shake = Math.max(Cam.shake, 0.7); if (p.reg) Rel.hurt(p.reg.id, 35, 'you hit them with your car', 1800);
    if (!devOn('god')) { const sue = save.set.suits !== 'off'; const fee = sue ? 0 : Math.min(75, save.money); save.money -= fee; UI.toast('Careful! You hit a pedestrian' + (fee ? ' · fee ' + money(fee) : ''), 'bad'); if (sue) Court.file(p, c); if (Math.abs(c.speed) > 16 && Math.random() < 0.6) Wanted.crime('Hit and run', 1); } else UI.toast('Pedestrian hit', 'bad');
  }
}
function pedTrim(want) {
  const L = Peds.list; let mid = false;
  for (let i = L.length - 1; i >= 0 && L.length > want; i--) { if (L[i].keep) continue; Rel.release(L[i]); L.splice(i, 1); if (i < L.length) mid = true; }
  if (mid) L.forEach((p, i) => pedLook(p, i));
}
function pedReattach(p) {
  const T = p.T, i = clamp(Math.round((p.x - T.x0) / T.cell), 0, T.N), j = clamp(Math.round((p.z - T.z0) / T.cell), 0, T.N);
  p.a = { i, j, sx: p.x > T.x0 + i * T.cell ? 1 : -1, sz: p.z > T.z0 + j * T.cell ? 1 : -1 }; p.prev = null; p.crossing = false; p.onRoad = false; pedNext(p);
  if (p.state === 'wait') p.state = 'walk';
}
function updatePeds(dt) {
  if (!Peds.ready) return;
  const c = car, f = pedFocus(), setting = save.set.peds || 'high';
  Peds.hitCool -= dt; Peds.dt = dt;
  const want = Zom.on ? 0 : Math.min(Peds.cap - 4, Math.round((Q.ped || 50) * (setting === 'off' ? 0 : setting === 'low' ? 0.4 : 1) * Biome.atm.peds));
  Peds.spawnT -= dt;
  if (Peds.list.length < want && Peds.spawnT <= 0) { for (let k = 0; k < 2 && Peds.list.length < want; k++) pedSpawn(false); Peds.spawnT = 0.12; }
  if (Peds.list.length > want) pedTrim(want);
  const cs = Math.sin(c.yaw), cc = Math.cos(c.yaw), sp = Math.abs(c.speed), hl = CUR.hl;
  let recycled = 0;
  for (let i = 0; i < Peds.list.length; i++) {
    const p = Peds.list[i];
    const dxf = p.x - f.x, dzf = p.z - f.z;
    if (p.state === 'gone' || (dxf * dxf + dzf * dzf > 165 * 165 && !p.keep)) { if (recycled < 2 && Peds.spawnT <= 0.1) { recycled++; pedRespawn(p, i); } else if (p.state === 'gone') pedRespawn(p, i); if (p.state === 'gone') continue; }
    const dxc = p.x - c.x, dzc = p.z - c.z, dc2 = dxc * dxc + dzc * dzc;
    /* a fast car bearing down: run sideways out of its path */
    if ((p.state === 'walk' || p.state === 'stand' || p.state === 'wait') && sp > 5 && dc2 < 30 * 30) {
      const fwd = dxc * c.vx + dzc * c.vz, along = fwd / sp, lat = (dxc * cc - dzc * cs);
      if (along > -1 && along < 4 + sp * 0.9 && Math.abs(lat) < 2.4 + hl * 0.1) {
        p.state = 'flee'; p.fleeT = 1.3 + Math.random() * 0.4; const sg = Math.abs(lat) < 0.3 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(lat);
        p.fx = cc * sg; p.fz = -cs * sg; p.crossing = false; p.onRoad = false; p.yaw = Math.atan2(p.fx, p.fz);
      }
    }
    let vTarget = 0;
    if (p.state === 'walk') {
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.45) { pedArrive(p); }
      else {
        vTarget = p.vt * (p.crossing ? 1.15 : 1); const want = Math.atan2(dx, dz); p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * 7);
        if (p.crossing) { p.onRoad = d > 0.8 && distSeg(p.x, p.z, p.cax, p.caz, p.tx, p.tz) < 0.7 && Math.hypot(p.x - p.cax, p.z - p.caz) > 0.8; }
      }
    } else if (p.state === 'wait') {
      p.wait += dt; p.yaw += angDiff(p.yaw, Math.atan2(p.tx - p.x, p.tz - p.z)) * Math.min(1, dt * 5);
      if (pedCrossClear(p.cax, p.caz, p.tx, p.tz) || p.wait > 9) { p.state = 'walk'; }
    } else if (p.state === 'stand') {
      p.wait -= dt; if (p.wait <= 0) p.state = 'walk';
    } else if (p.state === 'talk') {
      p.yaw += angDiff(p.yaw, Math.atan2(Pl.x - p.x, Pl.z - p.z)) * Math.min(1, dt * 6);
    } else if (p.state === 'follow') {
      const tx = car.x + cc * 1.9, tz = car.z - cs * 1.9, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); p.yaw += angDiff(p.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); vTarget = d > 0.7 ? 1.9 : 0; p.crossing = false; p.onRoad = false;
    } else if (p.state === 'flee') {
      p.fleeT -= dt; p.x += p.fx * 3.9 * dt; p.z += p.fz * 3.9 * dt; vTarget = 3.9; if (p.fleeT <= 0) pedReattach(p);
    } else if (p.state === 'down') {
      p.t += dt;
      if (p.air) {
        p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= 9.8 * dt; p.tilt += p.spin * dt;
        const g0 = p.T.baseH + 0.1; if (p.vy < 0 && p.y <= g0 + 0.12) { p.air = false; p.y = g0 + 0.12; p.vx *= 0.5; p.vz *= 0.5; p.lieT = p.tilt < 0 ? -1.5 : 1.5; p.tilt = p.lieT + Math.round((p.tilt - p.lieT) / TAU) * TAU; }
      } else {
        const k = Math.exp(-3.2 * dt); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.z += p.vz * dt;
        p.tilt += (p.lieT - p.tilt) * Math.min(1, dt * 9);
        if (p.t > 4.2 && !p.patient) { p.state = 'rise'; p.t = 0; }   /* an ambulance call's patient stays down (08_duty.js) */
      }
    } else if (p.state === 'rise') {
      p.t += dt; p.tilt += (0 - p.tilt) * Math.min(1, dt * 4.5); p.y += ((p.T.baseH + 0.1) - p.y) * Math.min(1, dt * 6);
      if (p.t > 0.9 && p.report) { p.tilt = 0; p.y = p.T.baseH + 0.1; Fight.afterRise(p); }
      else if (p.t > 0.9) { p.tilt = 0; p.y = p.T.baseH + 0.1; p.fleeT = 2.2; p.state = 'flee'; const a = Math.atan2(p.x - c.x, p.z - c.z); p.fx = Math.sin(a); p.fz = Math.cos(a); p.yaw = a; }
    } else if (p.own) { Fight.pedUpdate(p, dt); }
    /* blocking: slide round vehicles instead of walking through them */
    if (p.state !== 'down' && p.state !== 'rise') {
      if (dc2 < 36 && c.y < p.y + 1.8 && c.y + 1.6 > p.y) {   /* only a car at their height: one flying (or jumping) over them doesn't touch them */
        for (let k = 0; k < 3; k++) {
          const px = c.x + cs * CIRC[k][0], pz = c.z + cc * CIRC[k][0], ex = p.x - px, ez = p.z - pz, rr = CIRC[k][1] + 0.32, d2 = ex * ex + ez * ez;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 0.01;
            if (sp > 2.2 && p.state !== 'flee' || sp > 6) { pedHit(p, c); break; }
            p.x += ex / d * (rr - d); p.z += ez / d * (rr - d);
          }
        }
      }
      if (p.state !== 'down') for (const d of Dyn.list) {
        const dx = p.x - d.x, dz = p.z - d.z; if (dx * dx + dz * dz > 25) continue;
        const ds = Math.sin(d.yaw), dco = Math.cos(d.yaw);
        for (let k = 0; k < 3; k++) { const qx = d.x + ds * _cs[k], qz = d.z + dco * _cs[k], ex = p.x - qx, ez = p.z - qz, rr = 1.25, d2 = ex * ex + ez * ez; if (d2 < rr * rr) { const dd = Math.sqrt(d2) || 0.01; p.x += ex / dd * (rr - dd); p.z += ez / dd * (rr - dd); } }
      }
    }
    if (p.state === 'walk' || p.state === 'flee' || p.state === 'follow') {
      p.v += (vTarget - p.v) * Math.min(1, dt * 6);
      if (p.state === 'walk' || p.state === 'follow') { p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; }
    } else if (p.state !== 'down' && !p.own) p.v += (0 - p.v) * Math.min(1, dt * 8);
    if (p.state !== 'down' && p.state !== 'rise' && !p.own) p.y = p.T.baseH + (p.crossing && p.onRoad ? 0.12 : 0.09);
    if (p.wave > 0) p.wave -= dt;
    /* gait phase advances with distance covered */
    p.ph += TAU * p.v / pedCyc(p.v, p.app) * dt;
  }
  /* separate people who are walking into each other */
  const L = Peds.list;
  for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.state !== 'walk' && a.state !== 'stand') continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz < 0.3 && (b.state === 'walk' || b.state === 'stand')) { const d = Math.sqrt(dx * dx + dz * dz) || 0.05, k = (0.55 - d) * 0.5; a.x -= dx / d * k; a.z -= dz / d * k; b.x += dx / d * k; b.z += dz / d * k; } } }
  if (Foot.on) for (const p of L) { if (p.state === 'down' || p.state === 'rise' || p.state === 'talk' || p.state === 'gone') continue; const dx = p.x - Foot.x, dz = p.z - Foot.z, d2 = dx * dx + dz * dz; if (d2 < 0.5 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (0.72 - d) * 0.6; p.x += dx / d * k; p.z += dz / d * k; } }
  Beach.update(dt); writePeds(App.time);
}

/* ---------- pose ---------- */
const pfr = (x) => x - Math.floor(x);
function pedSpec(a, seed) {
  return { kid: a.kid, fem: a.fem, old: a.old, s: a.s, hs: a.hs, stout: a.stout, skin: a.skin, hair: a.hair, shirt: a.shirt, pants: a.pants, shoe: a.shoe, sleeve: a.sleeve, shorts: a.shorts, skirt: a.skirt, tights: a.tights, coat: a.coat,
    hst: a.hst, beard: a.beard, glasses: a.glasses, glassC: a.glassC, sun: a.sun, hat: a.hat && HU_HAT[a.hat.k] ? a.hat : null, bag: a.bag, bagc: a.bagc, swim: !!a.swim, seed };
}
/* the Human for a pedestrian: made on first sight, remade when their look changes */
function pedHuman(p) {
  const a = p.app; let h = p.hu;
  if (h && (h.dead || h.app !== a && Human.sig(a) !== h.sig || (++h.chk > 120 && (h.chk = 0, Human.sig(a) !== h.sig)))) { if (!h.dead) { Human.dispose(h); HU.live.delete(h); } h = null; }
  if (!h) { h = p.hu = Human.make(pedSpec(a, p.seed || 0)); h.sig = Human.sig(a); h.chk = 0; h.gy = p.y; h.ps = null; Peds.group.add(h.root); HU.live.add(h); }
  h.app = a; return h;
}
/* people nobody can see this frame: not in view, not in the mirror, and their shadow can't reach the view either. They keep walking (the
   simulation is untouched), their body just isn't posed and drawn until it matters, and one who has never been seen never gets a body built */
/* The test runs twice: once in writePeds (with last frame's camera, so it only defers) and again by pedLate just before rendering, with this frame's
   camera and mirror; anyone who has come into view by then is posed after all, so nobody is ever drawn a frame stale. */
const PedV = { f: new THREE.Frustum(), f2: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(), d: new THREE.Vector3(), mir: false, skip: [], t: 0, dt: 0, off: false };
function pedViewSetup() {
  camera.updateMatrixWorld(); PedV.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); PedV.f.setFromProjectionMatrix(PedV.m);
  PedV.mir = !!(Mirror.rt && Q.mirror && Cam.view === 0 && !Foot.on && App.mode === 'play' && Mirror.cam);
  if (PedV.mir) {   /* where renderMirror will put the mirror camera this frame */
    const mc = Mirror.cam; mc.position.set(car.x, car.y + 1.3 + CUR.dy, car.z); mc.rotation.set(0.02, car.yaw, 0, 'YXZ'); mc.updateMatrixWorld();
    PedV.m.multiplyMatrices(mc.projectionMatrix, mc.matrixWorldInverse); PedV.f2.setFromProjectionMatrix(PedV.m);
  }
  /* the shadow-casting light: the sun by day, the moon (placed opposite it, a little raised) by night */
  const sd = env.sunDir; if (sd.y > 0.02) PedV.d.copy(sd); else PedV.d.set(-sd.x, -sd.y + 0.17, -sd.z).normalize();
}
function pedUnseen(p, d2) {
  if (PedV.off || d2 < 100 || p.own || p.cb || p.keep || p.cop || !(p.state === 'walk' || p.state === 'wait' || p.state === 'stand')) return false;
  const S = PedV.s, d = PedV.d, L = Math.min(30, 3 / Math.max(0.1, d.y));   /* the shadow of a 3 m figure reaches at most L metres away */
  for (let k = 0; k <= 3; k++) { S.center.set(p.x - d.x * L * k / 3, (p.y || 0) + 0.95 - d.y * L * k / 3, p.z - d.z * L * k / 3); S.radius = 1.3 + (k ? L / 6 : 0); if (PedV.f.intersectsSphere(S) || (PedV.mir && PedV.f2.intersectsSphere(S))) return false; }
  return true;
}
function pedLate() {
  const sk = PedV.skip; if (!sk.length) return;
  pedViewSetup(); const cx = camera.position.x, cz = camera.position.z;
  for (const p of sk) {
    if (Peds.list.indexOf(p) < 0) continue; const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (pedUnseen(p, d2)) continue;
    if (p.hu && p.hu.hid) { p.hu.root.visible = true; p.hu.hid = false; }
    pedPose(p, PedV.t, PedV.dt, false, d2 > 780);
  }
  sk.length = 0;
}
function writePeds(time) {
  const L = Peds.list, n = L.length, av = Foot.on && Foot.ped && !Bust.on ? 1 : 0, cx = camera.position.x, cz = camera.position.z, dt = Math.min(Peds.dt || 0.016, 0.05); HU.frame = (HU.frame || 0) + 1;
  pedViewSetup(); PedV.skip.length = 0; PedV.t = time; PedV.dt = dt;
  for (let i = 0; i < n; i++) {
    const p = L[i]; if (Bust.on && p.cop) continue; const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz, h = p.hu;
    if (pedUnseen(p, d2)) { if (h) { h.seen = HU.frame; h.root.position.set(p.x, p.y, p.z); h.root.rotation.y = p.yaw; h.root.visible = false; h.hid = true; } PedV.skip.push(p); continue; }
    if (h && h.hid) { h.root.visible = true; h.hid = false; }
    pedPose(p, time, dt, false, d2 > 780);
  }
  if (av) pedPose(Foot.ped, time, dt, !Foot.tp, false);
  Beach.pose(time, dt);   /* the people on the beaches */
  Zom.pose(time, dt); Guards.pose(time, dt); Suit.pose(time, dt);   /* and on a zombie night, the dead (14_zom.js) */
  for (const h of HU.live) if (h.seen !== HU.frame) { Human.dispose(h); h.dead = true; HU.live.delete(h); }   /* whoever was not drawn this frame has left */
}
/* one leg of the walk at phase f (0 = heel strike): the ankle is carried back along the ground through stance (so the foot is planted, not sliding), peels off heel first,
   swings forward clear of the ground, and the thigh and knee angles are solved to reach it from a hip joint at height hj. D = metres per full stride, rn = 0 walk .. 1 run */
const _pl = { th: 0, bn: 0, pit: 0, top: 0 };
/* how much of a run the gait is at speed v: a walk up to 2.6 m/s, a full run from 3.6 */
function pedRunK(v) { return clamp((v - 2.6) / 1.0, 0, 1); }
/* metres covered per full gait cycle (two steps) at speed v: walking, cadence rises with speed as well as stride; running, the cadence is a runner's
   (about 170 steps a minute at a jog, 185 at 5.6 m/s) and the stride makes up the rest. Old people take shorter steps */
function pedCyc(v, a) { const w = 1.3 + Math.max(0, v - 1.4) * 0.6, r = v / (1.25 + 0.05 * v); return lerp(w, r, sm01(pedRunK(v))) * (a && a.old ? 0.82 : 1) * (a ? a.s || 1 : 1); }
/* the share of a running cycle each foot is on the ground: about a third at a jog, a fifth at a sprint (a leg can only sweep so far under the hips) */
function pedRunFs(D) { return clamp(0.78 / D, 0.22, 0.42); }
/* a Catmull-Rom curve through five evenly spaced keys, for the running foot's swing */
function pedSpl(K, w) { const t = clamp(w, 0, 1) * 4, i = Math.min(3, Math.floor(t)), u = t - i, p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(4, i + 2)];
  return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); }
/* airborne poses: thigh L, knee L, thigh R, knee R, arm L, arm R, elbow L, elbow R, spread, lean, toes (rising, at the top, falling) */
const _pjR = [1.15, 1.75, -0.35, 0.6, -0.5, 1.25, 0.8, 1.3, 0.2, 0.12, 0.35], _pjA = [0.9, 1.5, 0.45, 1.2, 0.3, 0.45, 0.7, 0.8, 0.7, 0.14, 0.2], _pjF = [0.45, 0.4, 0.25, 0.35, 0.25, 0.25, 0.45, 0.45, 0.95, 0.04, -0.1];
const _rkx = new Float32Array(5), _rky = new Float32Array(5), _rkp = new Float32Array(5);
/* D = metres per cycle in the leg's own (unscaled) space: the stance foot is carried back exactly that far times the stance fraction, so it does not slide */
function pedLeg(f, D, rn, hj, o) {
  const fs = 0.62, S = D * fs, xF = 0.44 * S, xB = -0.56 * S; let x, y, pit, gnd = f < fs;
  if (f < fs) { const u = f / fs, off = sm01(clamp((u - 0.62) / 0.38, 0, 1)); x = lerp(xF, xB, u); y = 0.076 + 0.085 * off; pit = -0.24 * (1 - sm01(clamp(u / 0.16, 0, 1))) + 0.62 * off; }
  else { const w = (f - fs) / (1 - fs); x = lerp(xB, xF, sm01(w)); y = 0.076 + 0.085 * (1 - w) * (1 - w) + 0.07 * Math.sin(Math.PI * w); pit = lerp(0.62, -0.24, sm01(clamp(w * 1.25, 0, 1))); }
  if (rn > 0) {
    /* the run: the foot lands just ahead of the hips and is swept back under them (planted), the heel peels up and the toes push off; then the heel
       kicks up behind, the knee drives forward and high, the shin reaches out, and the foot is pulled back down to land. Harder runs kick higher */
    const rs = pedRunFs(D), SR = D * rs, rF = Math.min(0.3, 0.4 * SR), rB = rF - SR, kk = clamp((D - 1.9) / 1.8, 0, 1), lift = lerp(0.2, 0.42, kk); let xr, yr, pr;
    if (f < rs) { const u = f / rs, off = sm01(clamp((u - 0.45) / 0.55, 0, 1)); xr = lerp(rF, rB, u); yr = 0.076 + 0.09 * off; pr = -0.12 * (1 - sm01(clamp(u / 0.2, 0, 1))) + 0.75 * off; }
    else {
      const w = (f - rs) / (1 - rs);
      _rkx[0] = rB; _rkx[1] = rB * 0.8 - 0.06; _rkx[2] = -0.02; _rkx[3] = rF + 0.1; _rkx[4] = rF;
      _rky[0] = 0.166; _rky[1] = 0.166 + lift * 0.95; _rky[2] = 0.166 + lift; _rky[3] = 0.1 + lift * 0.45; _rky[4] = 0.076;
      _rkp[0] = 0.75; _rkp[1] = 0.55; _rkp[2] = 0.15; _rkp[3] = -0.18; _rkp[4] = -0.12;
      xr = pedSpl(_rkx, w); yr = Math.max(0.076, pedSpl(_rky, w)); pr = pedSpl(_rkp, w);
    }
    x = lerp(x, xr, rn); y = lerp(y, yr, rn); pit = lerp(pit, pr, rn); gnd = rn < 0.5 ? gnd : f < rs;
  }
  o.top = gnd ? y + Math.sqrt(Math.max(0.01, 0.737 - x * x)) : 9;      /* the highest the hip can ride over this foot while it is on the ground */
  const dy = hj - y, d = Math.min(Math.hypot(x, dy), 0.8585), bn = Math.PI - Math.acos(clamp(1 - d * d / 0.3698, -1, 1));
  o.th = Math.atan2(x, dy) + bn / 2; o.bn = bn; o.pit = pit; return o;
}
/* one person: a foot-planting gait with pelvis sway and counter-rotating shoulders, breathing, blinking, weight shifts, idle habits, mood body language, eye contact,
   speech, then secondary motion; a ragdoll when knocked down, blended back into the animation as they get up */
function pedPose(p, time, dt, hideHead, far) {
  const a = p.app, h = pedHuman(p), b = h.b, s = a.s, st = p.state, sd = p.seed, pers = p.pers, mood = pers ? pers.mood : ''; h.seen = HU.frame; Human.lod(h, far);
  /* knocked down: the ragdoll has the body */
  if (st === 'down') {
    if (!h.rag) { h.root.position.set(p.x, p.y, p.z); h.root.rotation.set(0, p.yaw || 0, 0); h.gy = p.y; }   /* start the body where the person is (yours may just have been made, at the middle of the map) */
    if (!h.rag) Human.ragStart(h, (p.avatar ? Foot.vx : p.vx) || 0, (p.avatar ? Foot.vy : p.vy) || 2.5, (p.avatar ? Foot.vz : p.vz) || 0, h.gy - 0.02);
    if (p.avatar && h.rag && !h.rag.gf) footRag(h.rag);   /* you: real ground, walls, and a long slide when thrown from a vehicle (07_foot.js) */
    Human.ragStep(h, dt); Human.ragApply(h); const R = h.rag;
    if (!p.avatar) { p.x = (R.p[0].x + R.p[1].x) / 2; p.z = (R.p[0].z + R.p[1].z) / 2; }
    b.head.scale.setScalar(hideHead ? 0.001 : a.hs || 1); b.lidL.quaternion.setFromAxisAngle(HU_LAX[0], h.lidA); b.lidR.quaternion.setFromAxisAngle(HU_LAX[1], h.lidA); b.jaw.rotation.x = 0.06; if (!far) Human.physics(h, dt); return;
  }
  if (h.rag) { Human.ragEnd(h); h.blendT = 0; }
  h.gy = p.y;
  const moving = st === 'walk' || st === 'flee' || st === 'follow' || st === 'chase' || st === 'fight';
  const wlk = moving ? clamp(p.v / 1.1, 0, 1) : 0, rn = moving ? sm01(pedRunK(p.v)) : 0, ph = p.ph, sp1 = Math.sin(ph), cp1 = Math.cos(ph);
  const sw = 0.7 + 0.8 * pfr(sd * 3.77), asw = 0.75 + 0.5 * pfr(sd * 7.13), slouch = 0.025 * pfr(sd * 5.1) + (a.old ? 0.1 : 0), old = a.old ? 0.8 : 1;
  const armA = wlk * 0.5 * asw * old, elb = 0.18 + wlk * 0.08;
  let lean = wlk * (0.04 + 0.13 * rn) + slouch * (0.4 + 0.6 * wlk) * (1 - 0.5 * rn), twist = 0, nod = 0, hx = 0, roll = 0, gyaw = 0, gpit = 0, hroll = 0, bounce = 0, jaw = 0;
  const psi = 0.09 * wlk * (1 + 0.5 * rn) * sw;
  let hipYaw = psi * sp1, torYaw = -2.1 * psi * sp1;
  hx = 0.02 * sw * wlk * cp1 * (1 - 0.5 * rn); roll = 0.04 * sw * wlk * cp1;
  /* legs: solved from planted feet while moving */
  let thL = 0, thR = 0, bnL = 0.03, bnR = 0.03, toL = 0, toR = 0, yHipG = -1;
  if (wlk > 0) {
    const D = pedCyc(p.v, a) / s * (0.6 + 0.4 * wlk), fL = pfr(ph / TAU - 0.25), fR = pfr(fL + 0.5);
    /* the hips: walking, they vault highest over the planted leg; running, they sink lowest at mid-stance and fly highest between steps, when
       neither foot is down */
    const rs = pedRunFs(D); let hj = lerp(0.916 + 0.019 * Math.cos(2 * TAU * (fL - 0.31)), 0.885 - 0.04 * Math.cos(2 * TAU * (fL - rs / 2)), rn);
    pedLeg(fL, D, rn, hj, _pl); const tA = _pl.top; pedLeg(fR, D, rn, hj, _pl); hj = Math.min(hj, tA, _pl.top);
    pedLeg(fL, D, rn, hj, _pl); thL = _pl.th * wlk; bnL = lerp(0.03, _pl.bn, wlk); toL = _pl.pit * wlk;
    pedLeg(fR, D, rn, hj, _pl); thR = _pl.th * wlk; bnR = lerp(0.03, _pl.bn, wlk); toR = _pl.pit * wlk; yHipG = lerp(0.936, hj, wlk) + 0.02;
  }
  let aL = -armA * sp1, aR = armA * sp1, eL = elb + wlk * 0.45 * Math.max(0, -sp1) * armA, eR = elb + wlk * 0.45 * Math.max(0, sp1) * armA, spread = 0.05 + 0.02 * wlk, eyL = 0, eyR = 0, wrL = 0.12, wrR = 0.12;
  if (rn > 0) {
    /* running arms: elbows held near a right angle, swinging from the shoulder opposite the legs (a little further back than forward), closing as
       the hand comes up and across toward the middle, opening as it drives back past the hip */
    const ra = 0.62 * asw * old, fl = -sp1, fr = sp1;
    aL = lerp(aL, -0.06 + ra * 0.9 * fl, rn); aR = lerp(aR, -0.06 + ra * 0.9 * fr, rn); eL = lerp(eL, 1.5 + 0.42 * fl, rn); eR = lerp(eR, 1.5 + 0.42 * fr, rn);
    eyL = 0.28 * Math.max(0, fl) * rn; eyR = -0.28 * Math.max(0, fr) * rn; wrL = wrR = 0.12 + 0.12 * rn; spread = lerp(spread, 0.1, rn);
  }
  const still = st === 'stand' || st === 'wait' || st === 'talk' || st === 'accuse' || st === 'arrest' || st === 'rise' || (st === 'fight' && p.v < 0.8);
  if (still) {
    const br = Math.sin(time * 1.9 + sd), ws = Math.sin(time * 0.37 + sd * 2.1) * (st === 'talk' ? 0.6 : 1), wl = Math.max(0, ws), wr_ = Math.max(0, -ws);
    lean = 0.02 + br * 0.012 + slouch * 0.6; hipYaw = torYaw = 0; hx = 0.022 * ws; roll = 0.03 * ws; thL = 0.07 * wl; thR = 0.07 * wr_; bnL = 0.03 + 0.22 * wl; bnR = 0.03 + 0.22 * wr_; toL = toR = 0; yHipG = -1;
    aL = 0.04 + 0.03 * br; aR = 0.04 - 0.03 * br; eL = eR = 0.2 + 0.05 * br; spread = 0.06;
    if ((st === 'stand' || st === 'wait') && !p.phone) {
      /* idle habits: every ~10 s a different one fades in and out */
      const tt = time + sd * 37, slot = Math.floor(tt / 10), u = tt / 10 - slot, kind = Math.floor(pfr(Math.sin(slot * 12.9898 + sd * 78.233) * 43758.5453) * 8), e = sm01(clamp(Math.min(u / 0.12, (1 - u) / 0.15), 0, 1)), M2 = (c, t) => c + (t - c) * e;
      if (kind === 1) gyaw += 0.95 * Math.sin(u * TAU * 1.4) * e;
      else if (kind === 2) { aL = M2(aL, 0.95); eL = M2(eL, 2.0); nod = M2(nod, 0.3); wrL = M2(wrL, 0.5); }
      else if (kind === 3) { aL = M2(aL, 0.35); aR = M2(aR, 0.38); eL = M2(eL, 1.95); eR = M2(eR, 2.05); eyL = M2(eyL, 1.2); eyR = M2(eyR, -1.2); spread = M2(spread, 0.0); lean = M2(lean, 0.03); }
      else if (kind === 4) { aL = M2(aL, -0.3); aR = M2(aR, -0.3); eL = M2(eL, 0.65); eR = M2(eR, 0.65); eyL = M2(eyL, 0.55); eyR = M2(eyR, -0.55); spread = M2(spread, 0.08); }
      else if (kind === 5) { aR = M2(aR, -0.15); eR = M2(eR, 1.5); eyR = M2(eyR, -1.15); spread = M2(spread, 0.5); hx += 0.012 * e; }
      else if (kind === 6) { aR = M2(aR, 2.25); eR = M2(eR, 2.0 + 0.22 * Math.sin(time * 9)); spread = M2(spread, 0.25); hroll += 0.12 * e; }
      else if (kind === 7) { hroll += 0.16 * e * Math.sin(u * TAU * 0.8); gpit -= 0.22 * e; }
    }
    if (st === 'wait') { gyaw += 0.7 * Math.sin(time * 1.3 + sd) * 0.8; }
    if (st === 'talk') {
      const sp = p.spk || 0, g = 0.3 + 0.7 * sp, bt = Math.sin(time * 3.4 + sd);
      jaw = sp * 0.11 * (0.5 + 0.5 * Math.sin(time * 11.3 + sd)) * (0.55 + 0.45 * Math.sin(time * 6.1 + sd * 3));
      aR = 0.45 + g * 0.5 * (0.5 + 0.5 * Math.sin(time * 2.3 + sd)); eR = 1.05 + g * 0.45 * Math.sin(time * 3.1 + sd); aL = 0.1 + g * 0.32 * Math.max(0, Math.sin(time * 1.7 + sd * 2)); eL = 0.3 + g * 0.9 * Math.max(0, Math.sin(time * 1.7 + sd * 2)); nod = 0.03 + sp * 0.1 * bt; spread = 0.09 + g * 0.1; wrR = 0.2;
      if (mood === 'grumpy') { aL = 0.35; aR = 0.38; eL = 1.95; eR = 2.05; eyL = 1.2; eyR = -1.2; spread = 0; nod = -0.05 + sp * 0.05 * bt; gpit -= 0.06; }
      else if (mood === 'shy') { aL = 0.3; aR = 0.3; eL = 1.4; eR = 1.45; eyL = 0.95; eyR = -0.95; spread = 0.02; gpit += 0.22; gyaw += 0.25 * Math.sin(time * 0.6 + sd); lean = 0.05; hroll += 0.07; }
      else if (mood === 'busy') { aL = 0.9 * Math.max(0, Math.sin(time * 0.35 + sd)) ** 4; eL = 0.3 + 1.7 * Math.max(0, Math.sin(time * 0.35 + sd)) ** 4; thR = 0.12 * Math.max(0, Math.sin(time * 6)); bnR = 0.1; }
      else if (mood === 'sporty') { bounce = 0.012 * Math.abs(Math.sin(time * 5 + sd)); aL = 0.35 + 0.2 * Math.sin(time * 5 + sd); eL = 1.2; }
      else if (mood === 'dreamy') { gpit -= 0.24; hroll += 0.14; nod = 0; }
      else if (mood === 'kid') { bounce = 0.008 * Math.abs(Math.sin(time * 4 + sd)); hx = 0.035 * Math.sin(time * 1.3 + sd); }
      else if (mood === 'chatty') { aL = 0.55 + 0.4 * Math.sin(time * 3.7 + sd); eL = 0.9 + 0.5 * Math.sin(time * 4.3 + sd); }
    }
    else if (p.phone && st === 'stand') { aR = 0.95; eR = 1.55; nod = 0.38; lean = 0.07; aL = 0.0; wrR = 0.3; }
    else if (st === 'accuse') { if (!p.called) { aR = 0.95; eR = 1.55; nod = 0.3; lean = 0.05; aL = 1.45; eL = 0.12; wrR = 0.3; } else { aL = 1.5 + 0.1 * Math.sin(time * 9 + sd); eL = 0.1; aR = 0.9; eR = 1.5; nod = 0.12 * Math.sin(time * 7 + sd); lean = 0.08; jaw = 0.08 * (0.5 + 0.5 * Math.sin(time * 12 + sd)); } }
    else if (st === 'arrest') { aL = 0.18; aR = 0.18; eL = 0.7; eR = 0.7; lean = 0.03; }
    else if (st === 'fight') { aL = 0.5; aR = 0.5; eL = 1.75; eR = 1.75; lean = 0.1 + 0.03 * br; spread = 0.12; bnL = bnR = 0.22; thL = 0.18; thR = -0.1; }
  } else if (p.pw && st === 'walk') { aR = 0.95; eR = 1.55; nod = 0.34; lean += 0.05; wrR = 0.3; gpit += 0.1; }
  if (p.jump) {
    /* in the air, by which way you are going: rising, the lead knee drives up with the opposite arm and the push-off leg trails, toes pointed; at the
       top both legs tuck; falling, the legs reach down for the ground and the arms come out for balance */
    const k = clamp((p.vy == null ? 0 : p.vy) / 4.5, -1, 1), J = k >= 0 ? _pjR : _pjF, m = Math.abs(k), Q = (i) => lerp(_pjA[i], J[i], m);
    thL = Q(0); bnL = Q(1); thR = Q(2); bnR = Q(3); aL = Q(4); aR = Q(5); eL = Q(6); eR = Q(7); spread = Q(8); lean = Q(9); toL = toR = Q(10);
    twist = 0; hipYaw = torYaw = roll = hx = 0; yHipG = -1;
  }
  /* on a grappling rope: the hooking arm reaches up along it; reeling, both hands are on it; swinging, the other arm balances */
  if (p.hook) { const H = p.hook; aR = clamp(Math.PI / 2 + H.ang, 0.2, 3.4); eR = 0.1; spread = clamp(0.12 + Math.abs(H.lat) * 0.8, 0.1, 0.9); if (H.reel) { aL = aR - 0.18; eL = 0.4; } else { aL = 0.95; eL = 1.05; } eyL = eyR = 0; }
  /* a zombie: arms out, head lolling, lurching (14_zom.js) */
  if (p.zom) { const o = _zo; o.aL = aL; o.aR = aR; o.eL = eL; o.eR = eR; o.spread = spread; o.wrL = wrL; o.wrR = wrR; o.lean = lean; o.hroll = hroll; o.nod = nod; o.gyaw = gyaw; zomPose(p, time, sd, sp1, o);
    aL = o.aL; aR = o.aR; eL = o.eL; eR = o.eR; spread = o.spread; wrL = o.wrL; wrR = o.wrR; lean = o.lean; hroll = o.hroll; nod = o.nod; gyaw = o.gyaw; eyL = eyR = 0; if (p.kind === 'walker') { thR *= 0.55; toR -= 0.25; } }
  /* a soldier's rifle (08_basguard.js): carried at the low ready, or up and aimed */
  if (p.rifle && st !== 'down') { const k = clamp(p.aim || 0, 0, 1); aR = lerp(0.55, 1.3, k); eR = lerp(1.3, 0.75, k); eyR = lerp(-0.25, -0.35, k); aL = lerp(0.9, 1.45, k); eL = lerp(1.35, 0.3, k); eyL = lerp(0.75, 0.55, k); spread = lerp(0.1, 0.18, k); wrL = wrR = 0.2; }
  /* landing: the knees and hips give under the impact and straighten again */
  if (p.land > 0.01 && !p.jump) { const c = clamp(p.land * 3.2, 0, 0.75); thL += c * 0.55; thR += c * 0.55; bnL += c * 1.1; bnR += c * 1.1; lean += c * 0.35; if (yHipG > 0) yHipG -= c * 0.17; }
  /* crouched, sneaking: hips and knees deeply bent, the body low and leaning forward, arms drawn in, head up to look ahead (07_foot.js) */
  if (p.crouch > 0.01 && !p.jump) { const c = p.crouch; thL += c * 0.8; thR += c * 0.8; bnL += c * 1.45; bnR += c * 1.45; lean += c * 0.55; nod -= c * 0.4; toL -= c * 0.25; toR -= c * 0.25;
    aL = lerp(aL, 0.45 + aL * 0.4, c); aR = lerp(aR, 0.45 + aR * 0.4, c); eL = lerp(eL, 1.25, c); eR = lerp(eR, 1.25, c); spread = lerp(spread, 0.16, c); if (yHipG > 0) yHipG -= c * 0.34; }
  /* flying in the powered suit: legs together and straight, arms back along the sides, palms down (08_suit.js) */
  if (p.suitFly) { thL = thR = 0.06; bnL = bnR = 0.08; aL = aR = -0.32; eL = eR = 0.12; spread = 0.22; lean = 0; }
  if (p.wave > 0) { aR = 2.75; eR = 0.35 + 0.5 * Math.sin(time * 10); eyR = 0; spread = 0.2; }
  if (p.pn > 0) {
    /* punch: rest -> guard -> strike -> hold -> back; the other fist stays up, the torso twists into it */
    const u = p.pn, sdd = p.hand ? 1 : 0, aP = sdd ? aR : aL, eP = sdd ? eR : eL;
    let a2, e2, ex = 0;
    if (u < 0.2) { const k = sm01(u / 0.2); a2 = lerp(aP, 0.35, k); e2 = lerp(eP, 1.9, k); }
    else if (u < 0.4) { const k = sm01((u - 0.2) / 0.2); a2 = lerp(0.35, 1.55, k); e2 = lerp(1.9, 0.1, k); ex = k; }
    else if (u < 0.55) { a2 = 1.55; e2 = 0.1; ex = 1; }
    else { const k = sm01((u - 0.55) / 0.45); a2 = lerp(1.55, aP, k); e2 = lerp(0.1, eP, k); ex = 1 - k; }
    const guard = sm01(Math.min(1, u / 0.2, (1 - u) / 0.3)), oa = lerp(sdd ? aL : aR, 0.45, guard), oe = lerp(sdd ? eL : eR, 1.8, guard);
    eyL = eyR = 0;
    if (sdd) { aR = a2; eR = e2; aL = oa; eL = oe; } else { aL = a2; eL = e2; aR = oa; eR = oe; }
    twist += (sdd ? -0.42 : 0.42) * ex; lean += 0.12 * ex; spread = Math.min(spread, 0.1);
  }
  /* eye contact: people near the player glance at them (regulars who know you always do) */
  if (!p.avatar && !far && !hideHead) {
    let ty = 0, tp = 0;
    const dxp = Pl.x - p.x, dzp = Pl.z - p.z, d2 = dxp * dxp + dzp * dzp;
    if (st !== 'talk' && d2 < 110 && d2 > 0.5) {
      const friend = p.reg && Rel.knows(p.reg.id), look = friend || (pfr(sd * 1.7) < 0.55 && pfr((time + sd * 13) / 6.5) < 0.55), rel = angDiff(p.yaw, Math.atan2(dxp, dzp));
      if (look && Math.abs(rel) < 2.0) { ty = clamp(rel, -1.0, 1.0); tp = -0.04; }
    }
    p.gz = (p.gz || 0) + (ty - (p.gz || 0)) * Math.min(1, dt * 5); p.gp = (p.gp || 0) + (tp - (p.gp || 0)) * Math.min(1, dt * 5);
    gyaw += p.gz; gpit += p.gp;
  }
  /* the body leans into its own acceleration and into a turn */
  { const acc = (p.v - (h.v0 == null ? p.v : h.v0)) / dt, wy = angDiff(h.y0 == null ? p.yaw : h.y0, p.yaw) / dt; h.v0 = p.v; h.y0 = p.yaw; h.acc = (h.acc || 0) + (clamp(acc, -6, 6) - (h.acc || 0)) * Math.min(1, dt * 4); h.wy = (h.wy || 0) + (clamp(wy, -4, 4) - (h.wy || 0)) * Math.min(1, dt * 5);
    if (moving) { lean += clamp(h.acc * 0.035, -0.1, 0.14); roll += clamp(h.wy * p.v * 0.022, -0.12, 0.12); } }
  /* upper-body targets are eased, so a change of gesture or state never snaps */
  const U = h.pt || (h.pt = new Float32Array(16)); U[0] = aL; U[1] = aR; U[2] = eL; U[3] = eR; U[4] = eyL; U[5] = eyR; U[6] = wrL; U[7] = wrR; U[8] = spread; U[9] = lean; U[10] = nod; U[11] = gyaw; U[12] = gpit; U[13] = hroll; U[14] = twist; U[15] = jaw;
  if (!h.ps) h.ps = Float32Array.from(U); else { const k = Math.min(1, dt * (16 + 30 * rn)), S = h.ps; for (let i = 0; i < 16; i++) S[i] += (U[i] - S[i]) * (i === 15 ? Math.min(1, dt * 30) : k); }
  { const S = h.ps; aL = S[0]; aR = S[1]; eL = S[2]; eR = S[3]; eyL = S[4]; eyR = S[5]; wrL = S[6]; wrR = S[7]; spread = S[8]; lean = S[9]; nod = S[10]; gyaw = S[11]; gpit = S[12]; hroll = S[13]; twist = S[14]; jaw = S[15]; }
  /* hips sit as low as the straightest leg allows, so feet plant on the ground */
  const dL = 0.43 * Math.cos(thL) + 0.43 * Math.cos(thL - bnL) + 0.076, dR = 0.43 * Math.cos(thR) + 0.43 * Math.cos(thR - bnR) + 0.076, yHip = (yHipG > 0 ? yHipG : Math.max(dL, dR) + 0.016) + bounce;
  h.root.position.set(p.x, p.y, p.z); h.root.rotation.set(0, p.yaw, 0); h.root.scale.set(s * a.stout, s, s);
  b.hips.position.set(hx, yHip, 0); b.hips.rotation.set(0, hipYaw - twist * 0.5, roll);
  b.tor.position.set(-hx * 0.4, 0.085, 0); b.tor.rotation.set(lean * 0.55, (torYaw + twist) * 0.45, -roll * 0.35); b.chest.rotation.set(lean * 0.45, (torYaw + twist) * 0.55, -roll * 0.25);
  const hy = gyaw - (hipYaw + torYaw + twist * 0.5) * 0.85, hp = nod - lean * 0.7 + gpit, hr = hroll - roll * 0.3;
  b.neck.rotation.set(hp * 0.35, hy * 0.35, hr * 0.4); b.head.rotation.set(hp * 0.65, hy * 0.65, hr * 0.6); b.head.scale.setScalar(hideHead ? 0.001 : a.hs || 1); b.jaw.rotation.x = jaw;
  b.armL.rotation.set(-aL, 0, -spread); b.elL.rotation.set(-eL, eyL, 0); b.handL.rotation.set(-wrL, 0, -0.04);
  b.armR.rotation.set(-aR, 0, spread); b.elR.rotation.set(-eR, eyR, 0); b.handR.rotation.set(-wrR, 0, 0.04);
  /* the legs undo the pelvis's turn, tilt and sideways sway, so a planted foot stays where it was put while the hips move over it */
  const lyw = -(hipYaw - twist * 0.5), lz = -roll - hx / 0.86;
  b.legL.rotation.set(-thL, lyw, -0.03 + lz); b.knL.rotation.set(bnL, 0, 0); b.footL.rotation.set(thL - bnL + toL, -0.1, 0);
  b.legR.rotation.set(-thR, lyw, 0.03 + lz); b.knR.rotation.set(bnR, 0, 0); b.footR.rotation.set(thR - bnR + toR, 0.1, 0);
  if (p.cb) Fight.cbPose(p, h, dt, time);   /* in a fight the combat engine has the body (07_combat.js, 07_fight.js) */
  Human.alive(h, dt, time, sd);
  if (h.from) { h.blendT += dt; Human.blend(h, sm01(Math.min(1, h.blendT / 0.9))); }
  if (!far) Human.physics(h, dt);
}
