/* ================= FORT BASTION'S TANK, AND THE ESCAPE BY BARGE =================
   The BULWARK MBT stands in the motor pool's tank yard. On foot, walk up and press F to climb in (the engine starting brings the guards). It
   drives like a very heavy, slow 4x4; its turret and gun are yours:
     - drag the view (mouse or right stick) and the turret follows where you look; J and L turn it too, I and O raise and lower the gun;
       it works wherever you drive the tank once it's yours
     - B (or a click) fires the main gun: a shell that flies on a real arc and bursts where it lands. Near a target the gun lays itself
       (a little aim assist), so you can hit patrol boats. Bursts knock guards down (nobody dies) and wreck boats and gun bunkers.
   The way off the island is the landing barge at the harbour quay: drive down the road from the gate, out across the apron and up its
   ramp, and stop on the deck. It casts off and runs for the main island's coast with you aboard, and the base comes after you: three
   patrol boats chase and circle you, firing machine guns and cannon, and the two coastal guns on the cliffs shell you while you're in range.
   Fight back from the deck. The barge runs up on a beach on the main island: drive off and take it home. Drive it into your garage and
   it's registered: yours for good, parked in a bay with the rest of your cars. Swap to another car before then and it's lost.
   The tracks run: the links go round the loop and the road wheels, the sprocket and the idler roll with them, each side at its own speed in a turn.
   If the tank is knocked out, you're knocked out with it and wake in hospital; the tank goes back to the yard. */
const TANK = { ID: 'tank', V0: 150, RELOAD: 2.6, SAIL: 17, DECK: 2.4, BL: 34, BW: 12, BOATS: 3, MG: 0.35, CAN: 5, CG: 6, ASSIST: 0.2 };
const Tank = { built: false, yard: null, near: false, mis: 'idle', prev: null, barge: null, boats: [], shells: [], rel: 0, aimY: 0, aimP: 0.04, turY: 0, gunP: 0, cg: [], t: 0, msgT: 0 };

/* ---------- the car ---------- */
(function tankCar() {
  if (CAR_BY_ID[TANK.ID]) return;
  const d = { id: TANK.ID, name: 'Bulwark MBT', cls: 'Stolen · main battle tank', price: 0, paint: 3, olive: 0x55603a, dy: 1.3, snd: { f: 0.32, lp: 0.4 }, dial: 120, rank: 0, exclusive: true, stolenBase: true,
    blurb: 'Taken from Fort Bastion under fire. A main battle tank: a sloped steel glacis, six road wheels a side under armoured skirts, an angular turret with a long smoothbore gun, a commander\'s cupola and machine gun, smoke launchers. Slow, unstoppable, and the gun works (B or click to fire, J/L or drag to turn the turret).',
    p: { crawl: 1.3, m: 6200, a: 2.2, b: 2.2, Iz: 21000, rw: 0.42, fd: 7.6, gears: [4.2, 2.8, 1.9, 1.4, 1.1], idle: 650, red: 2900, track: 2.9, cgh: 0.85, rd: 0.4, awd: true, rsf: 0.5, ab: 0.5, cf: 9.5, cr: 9.5 },
    t: { Tmax: 3600, mu: 1.25, cd: 3.4, brk: 1.4, off: 1.05, cl: 0 }, stats: { spd: 2, acc: 3, hdl: 2, off: 10 },
    body: { susp: 0.12, L: 7.4, W: 3.5, H: 0.7, C: 0.6, wr: 0.05, y0: 0.85, tw: 0.04, rim: [0.1, 0.11, 0.09], rimStyle: 'steel', tire: 'knobby', custom: 'tank' } };
  CARS.push(d); CAR_BY_ID[d.id] = d; const b = d.body; d.top = b.y0 + b.H + 0.1 + b.C; d.hl = b.L / 2;
})();
/* the body: hull, tracks and running gear, skirts, the engine deck; the turret and the gun are parts the rig turns */
function tankRig(S, gP, gG, gT, gD, gLt, tl, lod) {
  const K = carKit(lod), WH = K.WH, BLK = [0.012, 0.012, 0.014], DK = [0.035, 0.037, 0.03], STL = [0.08, 0.085, 0.08], GUN = [0.06, 0.065, 0.06], OD = [0.6, 0.62, 0.58], GL = [1, 1, 1];
  const L2 = 3.7, TX = 1.42, TW = 0.62;
  /* the running gear turns: each road wheel, the sprocket (rear) and the idler (front) is a part that spins (the rig below), with bolts and
     spokes so you can see it go; the track links are drawn by the rig too, running round the loop as the tank moves */
  for (const sx of [-1, 1]) {
    const x = sx * TX, sd = sx < 0 ? 'L' : 'R';
    for (let i = 0; i < 6; i++) { const z = -2.6 + i * 1.04, W = S.part('rw' + sd + i, [x, 0.44, z]); K.drum(W.D, x, 0.44, z, 0.38, TW * 0.9, DK, 'x'); K.drum(W.T, x + sx * 0.3, 0.44, z, 0.25, 0.04, OD, 'x'); K.drum(W.T, x + sx * 0.33, 0.44, z, 0.07, 0.05, STL, 'x');
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; K.blk(W.D, x + sx * 0.33, 0.44 + Math.sin(a) * 0.16, z + Math.cos(a) * 0.16, 0.04, 0.05, 0.05, STL); K.blk(W.D, x + sx * 0.325, 0.44 + Math.sin(a + 0.52) * 0.3, z + Math.cos(a + 0.52) * 0.3, 0.03, 0.08, 0.05, DK, a); } }
    for (const z of [-1.6, 0, 1.6]) { const W = S.part('rr' + sd + (z + 2), [x, 0.9, z]); K.drum(W.D, x, 0.9, z, 0.1, TW * 0.6, STL, 'x'); K.blk(W.D, x + sx * 0.19, 0.9, z + 0.06, 0.02, 0.03, 0.03, DK); }
    { const W = S.part('sp' + sd, [x, 0.55, -L2 + 0.5]); K.drum(W.D, x, 0.55, -L2 + 0.5, 0.42, TW * 0.9, STL, 'x'); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; K.blk(W.D, x, 0.55 + Math.sin(a) * 0.45, -L2 + 0.5 + Math.cos(a) * 0.45, TW * 0.5, 0.1, 0.1, STL, -a); K.blk(W.D, x + sx * 0.3, 0.55 + Math.sin(a) * 0.24, -L2 + 0.5 + Math.cos(a) * 0.24, 0.04, 0.06, 0.06, DK); } }
    { const W = S.part('id' + sd, [x, 0.55, L2 - 0.5]); K.drum(W.D, x, 0.55, L2 - 0.5, 0.36, TW * 0.9, STL, 'x'); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; K.blk(W.D, x + sx * 0.3, 0.55 + Math.sin(a) * 0.2, L2 - 0.5 + Math.cos(a) * 0.2, 0.04, 0.09, 0.09, DK); } }
    /* the armoured side skirt over the top run, in panels */
    for (let i = 0; i < 6; i++) { const z = -2.9 + i * 1.18; K.blk(gP, sx * (TX + TW / 2 + 0.03), 0.92, z, 0.06, 0.5, 1.15, WH); K.blk(gT, sx * (TX + TW / 2 + 0.065), 0.68, z + 0.55, 0.01, 0.04, 0.04, STL); }
  }
  /* the hull: a sloped glacis, the driver's hatch and periscopes, fenders over the tracks, the engine deck with grilles, tow hooks, lights */
  K.blk(gP, 0, 1.05, 0, 2.3, 0.85, 6.4, WH); K.blk(gP, 0, 1.3, 3.25, 2.3, 0.18, 1.0, WH, -0.95); K.blk(gP, 0, 0.75, 3.35, 2.3, 0.18, 0.7, WH, 0.6);
  for (const sx of [-1, 1]) K.blk(gP, sx * TX, 1.2, 0, TW + 0.12, 0.06, 7.2, WH);
  K.blk(gP, 0, 1.48, 2.2, 2.2, 0.06, 1.1, WH); K.drum(gD, -0.55, 1.53, 2.55, 0.32, 0.06, DK, 'y'); for (const dx of [-0.25, 0, 0.25]) K.blk(gG, -0.55 + dx, 1.6, 2.86, 0.14, 0.07, 0.02, GL);
  K.blk(gP, 0, 1.5, -2.2, 2.3, 0.05, 2.6, WH); for (let k = 0; k < 9; k++) K.blk(gD, 0, 1.53, -3.1 + k * 0.2, 1.6, 0.02, 0.08, BLK);
  for (const sx of [-1, 1]) { K.blk(gD, sx * 0.8, 0.95, 3.72, 0.2, 0.2, 0.15, STL); K.drum(gLt, sx * 0.95, 1.35, 3.55, 0.09, 0.08, GL, 'z'); K.blk(gD, sx * 0.85, 0.95, -3.72, 0.2, 0.2, 0.15, STL); K.blk(tl, sx * 0.95, 1.3, -3.68, 0.14, 0.08, 0.02, GL); }
  for (const sx of [-1, 1]) for (const z of [-2.6, -1.8]) { K.drum(gD, sx * 1.0, 1.66, z, 0.2, 0.8, OD.map((v) => v * 0.5), 'z'); }   /* fuel drums on the back */
  K.blk(gD, 0, 1.7, -3.4, 1.8, 0.3, 0.4, DK);   /* the stowage bin */
  /* ---- the turret (a part that turns) ---- */
  const tur = S.part('tur', [0, 1.55, -0.2]), T = tur;
  K.blk(T.P, 0, 1.92, -0.3, 2.5, 0.72, 2.9, WH); K.blk(T.P, 0, 2.3, -0.4, 2.2, 0.08, 2.8, WH);
  for (const sx of [-1, 1]) { K.blk(T.P, sx * 0.85, 1.9, 1.35, 0.9, 0.7, 0.9, WH, 0, sx * 0.55); K.blk(T.P, sx * 1.28, 1.92, -0.3, 0.12, 0.74, 2.8, WH, 0, 0, sx * 0.12); }
  K.blk(T.P, 0, 1.95, -2.05, 2.3, 0.6, 0.7, WH); for (let k = 0; k < 5; k++) K.blk(T.D, -1.0 + k * 0.5, 2.05, -2.45, 0.04, 0.5, 0.04, STL); K.blk(T.D, 0, 2.3, -2.45, 2.2, 0.04, 0.04, STL);   /* the bustle and its rack */
  /* commander's cupola with periscopes, a hatch, a machine gun on a mount; the loader's hatch; sight boxes; smoke launchers; antennas */
  K.drum(T.D, 0.55, 2.45, -0.6, 0.42, 0.22, DK, 'y'); K.drum(T.P, 0.55, 2.6, -0.6, 0.38, 0.06, WH, 'y'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; K.blk(T.G, 0.55 + Math.cos(a) * 0.4, 2.48, -0.6 + Math.sin(a) * 0.4, 0.1, 0.07, 0.06, GL, 0, -a); }
  K.tube(T.D, [0.55, 2.7, -0.4], [0.55, 2.78, 0.6], 0.035, GUN); K.blk(T.D, 0.55, 2.72, -0.35, 0.1, 0.14, 0.3, GUN); K.blk(T.D, 0.6, 2.66, -0.3, 0.08, 0.1, 0.2, [0.25, 0.22, 0.1]);
  K.drum(T.D, -0.6, 2.38, -0.5, 0.36, 0.06, DK, 'y'); K.blk(T.D, -0.75, 2.5, 0.7, 0.45, 0.32, 0.5, DK); K.blk(T.G, -0.75, 2.52, 0.96, 0.32, 0.16, 0.02, GL);
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) K.tube(T.D, [sx * 1.25, 2.12 + k * 0.08, 0.9], [sx * (1.4 + k * 0.02), 2.2 + k * 0.08, 1.2], 0.045, DK);
  for (const [x, z, h] of [[-1.0, -1.9, 2.4], [1.0, -1.9, 2.0]]) { K.tube(T.D, [x, 2.3, z], [x, 2.3 + h, z - 0.1], 0.012, BLK); K.drum(T.D, x, 2.3, z, 0.05, 0.08, BLK, 'y'); }
  /* ---- the gun (a part inside the turret that elevates) ---- */
  const gn = S.part('gun', [0, 2.0, 1.25], 'tur'), Gp = gn;
  K.blk(Gp.P, 0, 2.0, 1.45, 0.75, 0.62, 0.55, WH); K.blk(Gp.D, 0, 2.0, 1.75, 0.5, 0.45, 0.2, DK);
  K.drum(Gp.P, 0, 2.0, 3.2, 0.11, 3.0, WH, 'z'); K.drum(Gp.P, 0, 2.0, 3.25, 0.16, 0.8, WH, 'z'); K.drum(Gp.P, 0, 2.0, 5.3, 0.095, 1.4, WH, 'z'); K.drum(Gp.D, 0, 2.0, 6.02, 0.12, 0.08, DK, 'z');
  K.done();
  const lod0 = lod;
  return function (grp, sus, cs, dt) {
    const P = grp.userData.parts; if (!P) return; const me = cs === car && CUR && CUR.id === TANK.ID; P.tur.rotation.y = me ? Tank.turY : grp.userData.turY || 0; P.gun.rotation.x = -(me ? Tank.gunP : 0);
    /* the tracks: each side runs at the hull's speed, plus or minus its share of the turn; the links go round, the wheels roll on them */
    const U = grp.userData, v = me ? car.speed : (U.v || 0), w = me ? (car.w || 0) : 0; dt = dt || 0;
    if (!U.trk) U.trk = tankTracks(grp, lod0);
    for (const T of U.trk) { const vs = v - T.sx * w * TX; T.off = (T.off - vs * dt) % TANK_TRK.P; if (T.off < 0) T.off += TANK_TRK.P; tankTrackPose(T); const roll = -T.off / 0.38, rs = -T.off / 0.42;
      for (let i = 0; i < 6; i++) { const q = P['rw' + T.sd + i]; if (q) q.rotation.x = roll; } for (const z of [-1.6, 0, 1.6]) { const q = P['rr' + T.sd + (z + 2)]; if (q) q.rotation.x = -T.off / 0.1; }
      if (P['sp' + T.sd]) P['sp' + T.sd].rotation.x = rs; if (P['id' + T.sd]) P['id' + T.sd].rotation.x = -T.off / 0.36; }
  };
}
/* the track loop: along the ground to the front, up round the idler, back along the top, down round the sprocket (local metres) */
const TANK_TRK = (() => { const Z0 = 3.2, R = 0.49, YC = 0.55, Ls = Z0 * 2, Lc = Math.PI * R, P = 2 * Ls + 2 * Lc;
  const at = (s, o) => { s = ((s % P) + P) % P;
    if (s < Ls) { o.z = -Z0 + s; o.y = YC - R; o.a = 0; } else if (s < Ls + Lc) { const t = (s - Ls) / R; o.z = Z0 + Math.sin(t) * R; o.y = YC - Math.cos(t) * R; o.a = t; }
    else if (s < 2 * Ls + Lc) { o.z = Z0 - (s - Ls - Lc); o.y = YC + R; o.a = Math.PI; } else { const t = (s - 2 * Ls - Lc) / R; o.z = -Z0 - Math.sin(t) * R; o.y = YC + Math.cos(t) * R; o.a = Math.PI + t; } return o; };
  return { P, N: 82, at, X: 1.42, W: 0.62 }; })();
let _tkLinkGeo = null; const _tkM = new THREE.Matrix4(), _tkQ = new THREE.Quaternion(), _tkE = new THREE.Euler(), _tkV = new THREE.Vector3(), _tkS = new THREE.Vector3(1, 1, 1), _tkO = { z: 0, y: 0, a: 0 };
function tankTracks(grp, lod) {
  if (!_tkLinkGeo) { const gb = new GB(0, 0, false), BX = ni(new THREE.BoxGeometry(1, 1, 1)), M = new THREE.Matrix4(), put = (x, y, z, w, h, d, c) => { M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d)); gb.geo(BX, M, c, 0); };
    const BLK = new THREE.Color(0.012, 0.012, 0.014), STL = new THREE.Color(0.07, 0.072, 0.07), W = TANK_TRK.W;
    put(0, 0, 0, W, 0.08, 0.16, BLK); put(0, -0.045, 0, W * 0.9, 0.025, 0.05, STL); put(0, 0.06, 0, 0.07, 0.07, 0.1, STL); for (const s of [-1, 1]) put(s * W * 0.32, 0.045, 0, 0.12, 0.02, 0.14, STL);   /* the pad, its grouser, the guide horn, the end connectors */
    _tkLinkGeo = gb.mesh(MAT.prop, true, false).geometry; }
  const out = []; for (const sx of [-1, 1]) { const m = new THREE.InstancedMesh(_tkLinkGeo, MAT.prop, TANK_TRK.N); m.castShadow = lod === 0; m.frustumCulled = false; grp.add(m); const T = { m, sx, sd: sx < 0 ? 'L' : 'R', off: 0, x: sx * TANK_TRK.X }; tankTrackPose(T); out.push(T); }
  return out;
}
function tankTrackPose(T) {
  const n = TANK_TRK.N, sp = TANK_TRK.P / n;
  for (let i = 0; i < n; i++) { TANK_TRK.at(i * sp + T.off, _tkO); _tkQ.setFromEuler(_tkE.set(-_tkO.a, 0, 0)); _tkM.compose(_tkV.set(T.x, _tkO.y, _tkO.z), _tkQ, _tkS); T.m.setMatrixAt(i, _tkM); }
  T.m.instanceMatrix.needsUpdate = true;
}
CUSTOM_CARS.tank = tankRig;

/* ---------- the yard tank, and climbing in ---------- */
Tank.yardPos = () => ({ x: BASTION.X + BS_L.yard[0], z: BASTION.Z + BS_L.yard[1], yaw: -Math.PI / 2 });
Tank.build = function () {
  if (Tank.built || !Bastion.built) return; Tank.built = true; const Y = Tank.yardPos(), m = buildCarModel(CAR_BY_ID[TANK.ID], 0x55603a, { lod: 0 });
  m.position.set(Y.x, terrainHeight(Y.x, Y.z), Y.z); m.rotation.y = Y.yaw; m.userData.turY = 0.4; scene.add(m); Tank.yard = m; m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  Bastion.addBox(BS_L.yard[0], BS_L.yard[1], 3.6, 7.6, BASTION.H, BASTION.H + 2.4, Y.yaw); Tank.yardBox = Bastion.boxes[Bastion.boxes.length - 1];
  Tank.barge = Tank.makeBarge();
};
Tank.mine = () => !!(CUR && CUR.id === TANK.ID);
Tank.take = function () {
  const Y = Tank.yardPos(); if (!Tank.yard || !Tank.yard.visible) return;
  Tank.prev = save.car !== TANK.ID ? save.car : Tank.prev; applyCar(TANK.ID, true); spawnAt(Y.x, Y.z, Y.yaw); car.health = 100; Tank.turY = 0; Tank.aimY = car.yaw; Tank.gunP = 0; Tank.mis = 'stolen';
  Tank.yard.visible = false; if (Tank.yardBox) Tank.yardBox[4] = -100; UI.toast('Engine running · B or click fires the gun · J/L or drag turns the turret', 'info'); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 1.6, 0.6, 30, 400, Snd.sfx);
  const g = Guards.list.filter((q) => q.mode !== 'down').sort((a, b) => Math.hypot(a.x - Y.x, a.z - Y.z) - Math.hypot(b.x - Y.x, b.z - Y.z))[0]; if (g) Guards.raise(g, { x: Y.x, z: Y.z });
  UI.banner('Get it to the landing barge at the harbour', 'TANK STOLEN');
};
Tank.giveBack = function () {
  /* the tank goes back to the yard; you get your own car back */
  const prev = Tank.prev && save.owned[Tank.prev] ? Tank.prev : 'rook'; if (Tank.mine() && !(save.bastion && save.bastion.tank)) applyCar(prev, true);
  Tank.mis = 'idle'; if (Tank.yard) { Tank.yard.visible = true; if (Tank.yardBox) Tank.yardBox[4] = BASTION.H + 2.4; } Tank.endBoats(); Tank.resetBarge();
};

/* ---------- the landing barge: a steel deck with bulwarks, a bow ramp, twin outboards and a little wheelhouse ---------- */
Tank.makeBarge = function () {
  const gb = new GB(0, 0, false), BOX = ni(new THREE.BoxGeometry(1, 1, 1)), CYL = ni(new THREE.CylinderGeometry(1, 1, 1, 12, 1)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  const put = (g, x, y, z, w, h, d, c, rx) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx || 0, 0, 0)), Sc.set(w, h, d)); gb.geo(g, M, c, 0); };
  const GR = lc(0x59626a), GRD = lc(0x3b4248), RUST = lc(0x6e4a32), DECK = lc(0x50555a), YEL = lc(0xd9b21a), BLK = lc(0x141619), WIN = lc(0x1b2731), WH = lc(0xe8e8e4), L = TANK.BL, W = TANK.BW;
  put(BOX, 0, -1.2, 0, W, 2.4, L, GR); put(BOX, 0, -2.3, 0, W - 0.4, 0.6, L - 0.4, RUST); put(BOX, 0, -0.04, 0, W - 0.6, 0.08, L - 0.6, DECK);
  for (const sx of [-1, 1]) { put(BOX, sx * (W / 2 - 0.15), 0.5, -1, 0.3, 1.0, L - 2, GRD); for (let k = 0; k < 8; k++) put(BOX, sx * (W / 2 - 0.15), 0.05, -L / 2 + 2 + k * 4, 0.35, 0.2, 0.5, YEL); }
  put(BOX, 0, 0.5, -L / 2 + 0.15, W, 1.0, 0.3, GRD);
  for (let k = 0; k < 12; k++) put(BOX, 0, 0.005, -L / 2 + 1.5 + k * 2.6, W - 1, 0.01, 0.15, BLK);
  put(BOX, 0, -0.06, L / 2 + 1.6, W - 1, 0.12, 3.2, GRD, -0.05); for (let k = 0; k < 6; k++) put(BOX, 0, 0.02, L / 2 + 0.4 + k * 0.55, W - 1.2, 0.04, 0.12, BLK, -0.05);   /* the bow ramp, down onto the quay */
  put(BOX, 3.2, 1.6, -L / 2 + 2.2, 3, 3.2, 3, GR); put(BOX, 3.2, 2.6, -L / 2 + 3.71, 2.6, 0.9, 0.04, WIN); put(BOX, 3.2, 3.3, -L / 2 + 2.2, 3.3, 0.2, 3.3, GRD); put(CYL, 3.2, 4.4, -L / 2 + 1.8, 0.05, 2, 0.05, BLK); put(BOX, 2.4, 1.5, -L / 2 + 3.7, 0.6, 0.3, 0.04, WH);
  for (const sx of [-1, 1]) { put(BOX, sx * (W / 2 + 0.6), 0.3, L / 2 - 6, 1.2, 1.4, 0.9, BLK); put(BOX, sx * (W / 2 + 0.8), -1.2, L / 2 - 6, 0.4, 1.6, 0.25, GRD); }   /* outboards on the quarters */
  const m = gb.mesh(MAT.prop, true, true), grp = new THREE.Group(); grp.add(m); scene.add(grp);
  /* the stern ramp: up (a wall) at sea, down onto the beach when it lands */
  const rg = new GB(0, 0, false), rp = (x, y, z, w, h, d, c) => { M.compose(V.set(x, y, z), Q.identity(), Sc.set(w, h, d)); rg.geo(BOX, M, c, 0); };
  rp(0, 0, -1.6, W - 1, 0.14, 3.2, GRD); for (let k = 0; k < 6; k++) rp(0, 0.08, -0.3 - k * 0.5, W - 1.2, 0.04, 0.12, BLK); for (const sx of [-1, 1]) rp(sx * (W / 2 - 0.6), 0.25, -1.6, 0.12, 0.4, 3.2, YEL);
  const ramp = new THREE.Group(); ramp.add(rg.mesh(MAT.prop, true, true)); ramp.position.set(0, 0, -L / 2); ramp.rotation.x = 1.45; grp.add(ramp);
  const B = { grp, ramp, x: 0, z: 0, yaw: 0, y: TANK.DECK, v: 0, t: 0 }; Tank.dock(B); return B;
};
Tank.dock = function (B) { B.down = false; B.run = 0; B.x = BASTION.X + BS_HB.u0 - TANK.BL / 2 - 0.8; B.z = BASTION.Z + 6; B.yaw = Math.PI / 2; B.v = 0; B.y = TANK.DECK; Tank.placeBarge(B); };
Tank.resetBarge = function () { if (Tank.barge) Tank.dock(Tank.barge); };
Tank.placeBarge = function (B) { if (B.ramp) B.ramp.rotation.x = B.down ? -0.45 : 1.45; B.grp.position.set(B.x, B.y, B.z); B.grp.rotation.set(0, B.yaw, Math.sin(B.t * 0.9) * 0.012 * (B.v > 0 ? 1 : 0.3)); };
/* where (x, z) sits on the barge: local along (+ toward the bow) and across, or null */
Tank.onBarge = function (x, z, pad) {
  const B = Tank.barge; if (!B) return null; const s = Math.sin(B.yaw), c = Math.cos(B.yaw), dx = x - B.x, dz = z - B.z, al = dx * s + dz * c, ac = dx * c - dz * s, p = pad || 0;
  if (Math.abs(ac) < TANK.BW / 2 - 0.3 + p && al > -TANK.BL / 2 + 0.3 - p - (B.down ? 3.2 : 0) && al < TANK.BL / 2 + 3.2 + p) return { al, ac }; return null;
};
/* the deck is ground (from Bastion.ground, 02_world.js groundAt); its bulwarks keep you on (06_car.js collideStatic) */
Tank.ground = function (x, z, o) {
  const q = Tank.onBarge(x, z); if (!q) return; const B = Tank.barge, h = q.al > TANK.BL / 2 ? B.y - (q.al - TANK.BL / 2) * 0.05 - 0.1 : q.al < -TANK.BL / 2 ? B.y - (-TANK.BL / 2 - q.al) * 0.5 : B.y;
  if (h > o.h - 0.5) { o.h = h; o.water = false; o.road = true; o.mu = 0.95; o.rr = 0.015; o.rough = 0.02; }
};
Tank.collide = function (c, px, pz, R, P) {
  const B = Tank.barge; if (!B || c.y < B.y - 0.8) return; const q = Tank.onBarge(px, pz, 3); if (!q) return; const s = Math.sin(B.yaw), co = Math.cos(B.yaw), half = TANK.BW / 2 - 0.35;
  if (Math.abs(q.ac) + R > half && q.al < TANK.BL / 2) { const sg = q.ac > 0 ? -1 : 1; contact(c, px, pz, co * sg, -s * sg, Math.abs(q.ac) + R - half, 0, 0, P); }
  if (!B.down && q.al - R < -TANK.BL / 2 + 0.35) contact(c, px, pz, s, co, -TANK.BL / 2 + 0.35 - (q.al - R), 0, 0, P);
  if (Tank.mis === 'sail' && q.al + R > TANK.BL / 2 - 0.5) contact(c, px, pz, -s, -co, q.al + R - TANK.BL / 2 + 0.5, 0, 0, P);   /* the ramp is up while at sea */
};

/* ---------- every frame ---------- */
Tank.update = function (dt) {
  /* the gun works wherever you drive your tank, not just near the base */
  Tank.gun(dt); Tank.stepShells(dt);
  if (!Bastion.s) return; if (!Tank.built) { Tank.build(); if (!Tank.built) return; }
  Tank.t += dt; const B = Tank.barge;
  /* climbing in */
  const Y = Tank.yardPos(); Tank.near = Foot.on && Tank.yard && Tank.yard.visible && Math.hypot(Foot.x - Y.x, Foot.z - Y.z) < 5 && App.mode === 'play';
  /* the escape */
  if (Tank.mis === 'stolen' && Tank.mine() && !Foot.on) {
    const q = Tank.onBarge(car.x, car.z); if (q && q.al < TANK.BL / 2 - 2 && Math.abs(car.speed) < 1.5) { Tank.mis = 'aboard'; Tank.castT = 3; UI.banner('Hold on · the barge is casting off', 'ABOARD'); }
    if (Math.hypot(car.x - BASTION.X, car.z - BASTION.Z) > BASTION.R + 300 && !q) { UI.toast('The tank can\'t swim · it sank and you were fished out', 'bad'); Tank.knocked(); }
  }
  if (Tank.mis === 'aboard') { Tank.castT -= dt; Tank.ride(B, 0); if (Tank.castT <= 0) Tank.sail(); }
  if (Tank.mis === 'sail') {
    /* it backs off the quay and runs stern first for the coast */
    B.t += dt; const dx = Tank.dest.x - B.x, dz = Tank.dest.z - B.z, d = Math.hypot(dx, dz), mv = Math.atan2(dx, dz);
    B.yaw += clamp(angDiff(B.yaw, mv + Math.PI), -dt * 0.16, dt * 0.16);   /* stern first: the stern ramp goes down on the beach, in front of the tank */ B.v = Math.min(TANK.SAIL * (d < 150 ? Math.max(0.3, d / 150) : 1), B.v + dt * 2.5);
    const ox = B.x, oz = B.z; B.x += Math.sin(mv) * B.v * dt; B.z += Math.cos(mv) * B.v * dt; B.run = (B.run || 0) + Math.hypot(B.x - ox, B.z - oz); B.y = TANK.DECK - 0.15 + Math.sin(B.t * 1.3) * 0.12; Tank.placeBarge(B); Tank.ride(B, B.v);
    if (Math.random() < dt * 20) { const s = Math.sin(mv), c = Math.cos(mv); emit(Part.smoke, B.x - s * (TANK.BL / 2 + 1), 0.3, B.z - c * (TANK.BL / 2 + 1), (Math.random() - 0.5) * 2, 0.6, (Math.random() - 0.5) * 2, 1.6, 1.2, 2.5, 0.95, 0.97, 1, 0.5, 0); }
    Tank.stepBoats(dt); Tank.stepCoast(dt);
    if (d < 20 || (B.run > 400 && terrainNoRoad(B.x + Math.sin(mv) * (TANK.BL / 2 + 4), B.z + Math.cos(mv) * (TANK.BL / 2 + 4)) > -0.6)) { Tank.mis = 'beached'; B.v = 0; B.down = true; Tank.rideQ = null; UI.banner('The ramp is down · drive off onto the beach', 'ASHORE'); Tank.endBoats(); }
  }
  if (Tank.mis === 'beached' && Tank.mine() && !Tank.onBarge(car.x, car.z, 4) && terrainHeight(car.x, car.z) > 0.6) Tank.ashore();
  /* home: drive it into your garage and it's registered there for good */
  if (Tank.mis === 'home' && Tank.mine() && !Foot.on && GAR.ok && GAR.inside) Tank.deliver();
  if (Tank.mis !== 'idle' && Tank.mis !== 'done' && Tank.mine() && car.health <= 0) Tank.knocked();
  if (Tank.mis !== 'idle' && Tank.mis !== 'done' && !Tank.mine() && !Foot.on) Tank.giveBack();
};
/* the turret and the gun: drag the view and the turret follows where you look; J/L turn it, I/O raise and lower the gun; reload */
Tank.gun = function (dt) {
  if (!Tank.mine() || Foot.on || Fly.on) { Tank.was = false; return; }
  if (!Tank.was) { Tank.was = true; Tank.aimY = car.yaw + Tank.turY; Tank.hintT = 12; }
  if (Cam.dragging) Tank.aimY = car.yaw + Cam.lookYaw;
  if (Keys.KeyJ) Tank.aimY += dt * 1.1; if (Keys.KeyL) Tank.aimY -= dt * 1.1;
  if (Keys.KeyI) Tank.aimP = Math.min(0.35, Tank.aimP + dt * 0.35); if (Keys.KeyO) Tank.aimP = Math.max(-0.08, Tank.aimP - dt * 0.35);
  const want = angDiff(car.yaw, Tank.aimY); Tank.turY += clamp(angDiff(Tank.turY, want), -dt * 1.1, dt * 1.1);
  Tank.gunP += (Tank.aimP - Tank.gunP) * Math.min(1, dt * 3); Tank.rel = Math.max(0, Tank.rel - dt); Tank.hintT = Math.max(0, (Tank.hintT || 0) - dt);
  if (Snd.ok && Math.abs(angDiff(Tank.turY, want)) > 0.02 && Math.random() < dt * 12) Snd.tone(Snd.ctx.currentTime, 140, 0.08, 'square', 0.015, 600, 0.01, Snd.sfx);   /* the traverse motor */
};
/* keep the tank on the moving deck */
Tank.ride = function (B, v) {
  if (!Tank.mine() || Foot.on) return; const q = Tank.onBarge(car.x, car.z, 2); if (!q) return;
  if (!Tank.rideQ) Tank.rideQ = { al: q.al, ac: q.ac, dy: angDiff(B.yaw, car.yaw) };
  const R = Tank.rideQ, s = Math.sin(B.yaw), c = Math.cos(B.yaw); car.x = B.x + s * R.al + c * R.ac; car.z = B.z + c * R.al - s * R.ac; car.y = B.y; car.yaw = B.yaw + R.dy;
  car.vx = s * v; car.vz = c * v; car.speed = 0; car.vy = 0; car.air = false; car.thr = 0;
};
Tank.sail = function () {
  const B = Tank.barge; Tank.mis = 'sail'; B.t = 0; B.v = 0; B.run = 0; Tank.rideQ = null;
  /* the nearest stretch of the main island's coast to the west */
  let best = null; for (let a = -0.7; a <= 0.7; a += 0.05) { const yaw = -Math.PI / 2 + a; for (let r = 400; r < 4000; r += 25) { const x = B.x + Math.sin(yaw) * r, z = B.z + Math.cos(yaw) * r; if (terrainNoRoad(x, z) > 0.8) { if (!best || r < best.r) best = { r, x: B.x + Math.sin(yaw) * (r - 18), z: B.z + Math.cos(yaw) * (r - 18) }; break; } } }
  Tank.dest = best || { x: 2900, z: 3300 }; UI.banner('Patrol boats are coming · fight them off from the deck (B fires)', 'UNDER WAY'); Tank.spawnBoats(); Tank.cg = BS_L.cguns.map((g) => ({ x: BASTION.X + g[0] - 16, z: BASTION.Z + g[1], hp: 2, t: 3 + Math.random() * 3 }));
};
Tank.ashore = function () {
  Tank.mis = 'home'; Guards.reset(); if (Snd.ok) Snd.beep(880, 0.2);
  UI.banner('Drive it home into your garage in ' + (GAR.town || 'town') + ' to register it', 'ASHORE');
};
Tank.deliver = function () {
  Tank.mis = 'done'; GAR.dirty = true; const S = save.bastion || (save.bastion = { reg: {}, tank: false }); S.tank = true; save.owned[TANK.ID] = true; writeSave();
  UI.banner('The Bulwark MBT is yours · it lives in your garage now', 'TANK REGISTERED'); if (Snd.ok) Snd.win(); Guards.reset();
  setTimeout(() => { if (Tank.mis === 'done') { Tank.mis = 'idle'; Tank.resetBarge(); if (Tank.yard) { Tank.yard.visible = true; if (Tank.yardBox) Tank.yardBox[4] = BASTION.H + 2.4; } } }, 15000);
};
Tank.knocked = function () {
  const x = car.x, y = car.y, z = car.z; Tank.boom(x, y + 1.5, z, 2.2, true); Tank.giveBack(); Tank.rideQ = null;
  Vit.hurt(500, 'Knocked out · the tank was knocked out');
};
Tank.hit = function (dmg, why) { if (!Tank.mine() || devOn('god')) return; car.health -= dmg; App.dmg = Math.min(1, App.dmg + dmg * 0.02); Cam.shake = Math.max(Cam.shake, Math.min(1, dmg * 0.08)); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.08, 0.35, 900, 6000, Snd.sfx); void why; };

/* ---------- the gun ---------- */
Tank.fire = function () {
  if (!Tank.mine() || Foot.on || Tank.rel > 0) return; Tank.rel = TANK.RELOAD;
  const yaw = car.yaw + Tank.turY, s = Math.sin(yaw), c = Math.cos(yaw), x = car.x + s * 6.3, z = car.z + c * 6.3, y = car.y + 2.05 + Math.sin(Tank.gunP) * 4.3;
  let el = Tank.gunP, ay = yaw;
  /* aim assist: a boat, a bunker or a guard close to the line of fire: lay the gun on it, with lead */
  const tg = Tank.targets().map((t) => { const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz), da = Math.abs(angDiff(yaw, Math.atan2(dx, dz))); return { t, d, da }; }).filter((q) => q.da < TANK.ASSIST && q.d > 8 && q.d < 900).sort((a, b) => a.da - b.da)[0];
  if (tg) { const T = tg.t, tof = tg.d / TANK.V0, tx = T.x + (T.vx || 0) * tof, tz = T.z + (T.vz || 0) * tof, dd = Math.hypot(tx - x, tz - z), dy = (T.y || 1) - y; ay = Math.atan2(tx - x, tz - z); el = clamp(Math.atan2(dy + 0.5 * G * (dd / TANK.V0) ** 2, dd), -0.15, 0.5); }
  const cv = Math.cos(el); Tank.shells.push({ x, y, z, vx: Math.sin(ay) * cv * TANK.V0 + car.vx, vy: Math.sin(el) * TANK.V0, vz: Math.cos(ay) * cv * TANK.V0 + car.vz, t: 0 });
  for (let i = 0; i < 14; i++) emit(Part.smoke, x, y, z, s * (4 + Math.random() * 6) + (Math.random() - 0.5) * 3, Math.random() * 2, c * (4 + Math.random() * 6) + (Math.random() - 0.5) * 3, 1.4, 1.2, 4, 0.7, 0.68, 0.62, 0.8, -0.2);
  emit(Part.fire, x, y, z, s * 6, 0, c * 6, 0.12, 3, 6, 1, 0.8, 0.4, 1, 0); Cam.shake = Math.max(Cam.shake, 1.0);
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.9, 0.9, 20, 900, Snd.sfx); Snd.noiseHit(t, 0.15, 0.6, 400, 6000, Snd.sfx); }
  for (const g of Guards.list) if (g.mode !== 'down' && Math.hypot(g.x - car.x, g.z - car.z) < 300 && g.mode !== 'alert') Guards.raise(g, { x: car.x, z: car.z });
};
Tank.targets = function () {
  const L = []; for (const b of Tank.boats) if (b.hp > 0) L.push({ x: b.x, z: b.z, y: 1, vx: Math.sin(b.yaw) * b.v, vz: Math.cos(b.yaw) * b.v, k: 'boat', o: b });
  for (const g of Tank.cg) if (g.hp > 0) L.push({ x: g.x, z: g.z, y: terrainHeight(g.x, g.z) + 2, k: 'cg', o: g });
  for (const g of Guards.list) if (g.mode !== 'down') L.push({ x: g.x, z: g.z, y: g.y + 1, k: 'guard', o: g });
  return L;
};
Tank.stepShells = function (dt) {
  for (const S of Tank.shells) {
    const n = 4, h = dt / n; for (let i = 0; i < n && !S.dead; i++) {
      S.vy -= G * h * (S.rk ? 0.12 : 1); S.x += S.vx * h; S.y += S.vy * h; S.z += S.vz * h; S.t += h;
      const gh = terrainHeight(S.x, S.z); let hitB = null; for (const b of Tank.boats) if (b.hp > 0 && Math.hypot(b.x - S.x, b.z - S.z) < 7 && S.y < 5) hitB = b;
      if (hitB || S.y < Math.max(gh, 0) || S.t > 8 || (S.rk && solidHit && solidHit(S.x, S.y, S.z))) { S.dead = true; Tank.boom(S.x, Math.max(S.y, gh, 0.2), S.z, 1, false, gh < 0 && !hitB); }
    }
    if (!S.dead && S.rk) { emit(Part.fire, S.x, S.y, S.z, -S.vx * 0.02, -S.vy * 0.02, -S.vz * 0.02, 0.18, 0.25, 0.8, 1, 0.75, 0.3, 1, 0); emit(Part.smoke, S.x, S.y, S.z, 0, 0.3, 0, 0.7, 1.6, 2.5, 0.85, 0.85, 0.82, 0.6, -0.1); }
    else if (!S.dead && Math.random() < 0.6) emit(Part.smoke, S.x, S.y, S.z, 0, 0, 0, 0.5, 0.3, 1.2, 0.8, 0.78, 0.72, 0.5, 0);
  }
  Tank.shells = Tank.shells.filter((S) => !S.dead);
};
/* a shell bursting: fire, smoke and debris, or a tall white splash in the sea; it wrecks boats and bunkers and knocks people down */
Tank.boom = function (x, y, z, k, big, water) {
  if (water) { for (let i = 0; i < 30; i++) emit(Part.smoke, x, 0.3, z, (Math.random() - 0.5) * 4, 6 + Math.random() * 10, (Math.random() - 0.5) * 4, 1.6, 1.5, 3, 0.92, 0.95, 1, 0.9, 9); }
  else { for (let i = 0; i < 40 * k; i++) emit(Part.fire, x, y, z, (Math.random() - 0.5) * 14, Math.random() * 10, (Math.random() - 0.5) * 14, 0.35 + Math.random() * 0.4, 2.5, 4, 1, 0.55 + Math.random() * 0.3, 0.2, 1, 2); for (let i = 0; i < 30 * k; i++) emit(Part.smoke, x, y, z, (Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8, 3 + Math.random() * 2, 2.5, 6, 0.12, 0.11, 0.1, 0.9, -0.4); }
  const d = Math.hypot(x - Pl.x, z - Pl.z); Cam.shake = Math.max(Cam.shake, clamp(2.5 - d / 60, 0, 2.5)); if (Snd.ok) { const t = Snd.ctx.currentTime, kk = clamp(1.4 - d / 500, 0.1, 1); Snd.noiseHit(t, 1.6, 0.9 * kk, 0, 260, Snd.sfx); Snd.noiseHit(t + 0.05, 0.6, 0.5 * kk, 200, 3000, Snd.sfx); }
  for (const b of Tank.boats) if (b.hp > 0 && Math.hypot(b.x - x, b.z - z) < 8 * k) Tank.sink(b);
  for (const g of Tank.cg) if (g.hp > 0 && Math.hypot(g.x - x, g.z - z) < 14) { g.hp--; if (g.hp <= 0) UI.toast('Coastal gun destroyed', 'good'); }
  for (const g of Guards.list) if (g.mode !== 'down' && Math.hypot(g.x - x, g.z - z) < 9 * k) { g.mode = 'down'; g.downT = BSG.DOWN_T; g.state = 'down'; g.vx = (g.x - x) * 0.6; g.vz = (g.z - z) * 0.6; g.vy = 3; }
};

/* ---------- the chase: patrol boats ---------- */
let _tkBoatGeo = null;
Tank.spawnBoats = function () {
  if (!_tkBoatGeo) { const gb = new GB(0, 0, false); Bastion.patrolBoat(gb, 0, 0, 0); _tkBoatGeo = gb.mesh(MAT.prop, true, true).geometry; }
  Tank.endBoats(); const B = Tank.barge;
  for (let i = 0; i < TANK.BOATS; i++) { const m = new THREE.Mesh(_tkBoatGeo, MAT.prop); m.castShadow = true; scene.add(m);
    const x = BASTION.X + BS_HB.u0 - 60 - i * 40, z = BASTION.Z + BS_HB.pierV - 10 - i * 25; Tank.boats.push({ m, x, z, yaw: -Math.PI / 2, v: 0, hp: 1, ang: i * 2.1, r: 70 + i * 20, fireT: 2 + i, canT: 6 + i * 2, burst: 0, sink: 0 }); }
  void B;
};
Tank.endBoats = function () { for (const b of Tank.boats) scene.remove(b.m); Tank.boats = []; };
Tank.sink = function (b) { b.hp = 0; b.sink = 0.01; Tank.boom(b.x, 1.5, b.z, 1.4, true); UI.toast('Patrol boat hit!', 'good'); };
Tank.stepBoats = function (dt) {
  const B = Tank.barge, T = { x: car.x, y: car.y + 1.5, z: car.z, k: 'car', sneak: false, run: true, v: B.v };
  for (const b of Tank.boats) {
    if (b.hp <= 0) { b.sink += dt; b.m.position.set(b.x, -b.sink * 1.2, b.z); b.m.rotation.set(b.sink * 0.15, b.yaw, b.sink * 0.25); if (b.sink > 6) b.m.visible = false; continue; }
    b.ang += dt * 0.22; const tx = B.x + Math.sin(b.ang) * b.r, tz = B.z + Math.cos(b.ang) * b.r, dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
    b.yaw += clamp(angDiff(b.yaw, Math.atan2(dx, dz)), -dt * 1.1, dt * 1.1); b.v += (Math.min(26, 10 + d * 0.15) - b.v) * Math.min(1, dt * 0.8);
    b.x += Math.sin(b.yaw) * b.v * dt; b.z += Math.cos(b.yaw) * b.v * dt; b.m.position.set(b.x, Math.sin(Tank.t * 2 + b.ang) * 0.12, b.z); b.m.rotation.set(-0.04, b.yaw, Math.sin(Tank.t * 1.7 + b.ang) * 0.04);
    if (Math.random() < dt * 14) emit(Part.smoke, b.x - Math.sin(b.yaw) * 8, 0.3, b.z - Math.cos(b.yaw) * 8, (Math.random() - 0.5) * 2, 0.5, (Math.random() - 0.5) * 2, 1.2, 1, 2, 0.95, 0.97, 1, 0.45, 0);
    const dd = Math.hypot(car.x - b.x, car.z - b.z); if (dd > 260) continue;
    /* machine gun bursts, a cannon round now and then */
    b.fireT -= dt; if (b.fireT <= 0) { if (b.burst <= 0) b.burst = 6; b.burst--; b.fireT = b.burst > 0 ? 0.09 : 1.6 + Math.random() * 1.4;
      const hit = Math.random() < clamp(0.45 - dd / 600, 0.1, 0.4), mx = b.x + Math.sin(b.yaw) * 5.4, mz = b.z + Math.cos(b.yaw) * 5.4, miss = hit ? 0.4 : 3 + dd * 0.03;
      Guards.shots.push({ a: [mx, 2.7, mz], b: [T.x + (Math.random() - 0.5) * miss, T.y + (Math.random() - 0.5) * miss * 0.4, T.z + (Math.random() - 0.5) * miss], t: 0.05 }); emit(Part.fire, mx, 2.7, mz, 0, 0, 0, 0.05, 0.6, 1.5, 1, 0.8, 0.4, 1, 0);
      if (Snd.ok && b.burst % 2 === 0) Snd.noiseHit(Snd.ctx.currentTime, 0.06, 0.25 * clamp(1 - dd / 300, 0.1, 1), 300, 4000, Snd.sfx);
      if (hit) Tank.hit(TANK.MG, 'mg'); }
    b.canT -= dt; if (b.canT <= 0) { b.canT = 7 + Math.random() * 4; const hit = Math.random() < 0.4; Tank.splash(hit ? car.x : car.x + (Math.random() - 0.5) * 30, hit ? car.z : car.z + (Math.random() - 0.5) * 30, hit, TANK.CAN); }
  }
};
/* the coastal guns: big rounds while you are in their reach */
Tank.stepCoast = function (dt) {
  for (const g of Tank.cg) { if (g.hp <= 0) { if (Math.random() < dt * 8) emit(Part.smoke, g.x, terrainHeight(g.x, g.z) + 4, g.z, 0, 3, 0, 4, 3, 6, 0.1, 0.1, 0.1, 0.8, -0.3); continue; }
    const d = Math.hypot(car.x - g.x, car.z - g.z); if (d > 1800) continue; g.t -= dt; if (g.t > 0) continue; g.t = 5 + Math.random() * 3;
    emit(Part.fire, g.x, terrainHeight(g.x, g.z) + 3, g.z, 0, 0, 0, 0.2, 5, 6, 1, 0.7, 0.3, 1, 0); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.8, 0.5 * clamp(1 - d / 2000, 0.1, 1), 0, 300, Snd.sfx);
    const hit = Math.random() < 0.3; setTimeout(() => { if (Tank.mis === 'sail') Tank.splash(hit ? car.x : car.x + (Math.random() - 0.5) * 50, hit ? car.z : car.z + (Math.random() - 0.5) * 50, hit, TANK.CG); }, 1000 + d * 0.6);
  }
};
Tank.splash = function (x, z, hit, dmg) { if (hit) { Tank.boom(x, car.y + 1, z, 0.7, false); Tank.hit(dmg, 'shell'); } else Tank.boom(x, 0.2, z, 1, false, true); };

/* ---------- keys, the prompt, the mouse ---------- */
Tank.key = function (code) {
  if (code === 'KeyF' && Tank.near && Foot.on) { Tank.take(); return true; }
  if ((code === 'KeyB') && Tank.mine() && !Foot.on && !Fly.on && App.mode === 'play') { Tank.fire(); return true; }
  return false;
};
Tank.prompt = function (pr) {
  let h = null;
  if (Tank.mine() && !Foot.on && (Tank.hintT || 0) > 0 && (Tank.mis === 'idle' || Tank.mis === 'done')) h = '<em>TANK</em> B or click fires the gun · J/L turn the turret · I/O raise or lower the gun · or drag the view to aim' + (Tank.rel > 0 ? ' · reloading' : '');
  else if (Tank.near && Foot.on) h = (TouchIn.on ? '<em>TANK</em> ' : '<em>F</em> ') + 'Climb into the Bulwark MBT · the guards will hear it';
  else if (Tank.mis === 'stolen') h = '<em>TANK</em> Down to the harbour, up the barge\'s ramp and stop on the deck · B fires · J/L turret · health ' + Math.max(0, Math.round(car.health));
  else if (Tank.mis === 'home' && !Foot.on) h = '<em>TANK</em> Drive it home into your garage in ' + esc(GAR.town || 'town') + ' (the orange garage on the map) to register it · armour ' + Math.max(0, Math.round(car.health));
  else if (Tank.mis === 'sail' || Tank.mis === 'aboard') h = '<em>UNDER FIRE</em> B fires (the gun lays itself on a boat near your aim) · J/L or drag to turn the turret · armour ' + Math.max(0, Math.round(car.health)) + ' · boats left ' + Tank.boats.filter((b) => b.hp > 0).length;
  if (!h) return false; if (pr._h !== h) { pr._h = h; pr.innerHTML = h; } pr.hidden = false; return true;
};
window.addEventListener('mousedown', (e) => { if (e.button === 0 && typeof App !== 'undefined' && App.mode === 'play' && Tank.mine() && !Foot.on && !Fly.on && e.target && e.target.tagName === 'CANVAS') Tank.fire(); });
