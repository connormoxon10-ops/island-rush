/* ================= EMERGENCY SHIFTS: AMBULANCE, FIRE ENGINE, TOW TRUCK =================
   Start a shift from the phone (Dispatch). You are handed the service vehicle (your own car waits for you and comes back when the shift
   ends) and the calls come in one after another, each with a GPS route and a beam over the scene. Lights and siren come on for a call (H
   switches them), and traffic ahead pulls over to let you by.
   - Ambulance: someone has collapsed. Get there, stop beside them and they are loaded (a few seconds). Then the nearest hospital: their
     condition drops with time, with every knock and with harsh cornering, so drive fast and smooth. Paid for the time and their condition;
     if their condition reaches zero they are lost and there is no fare.
   - Fire engine: a building is burning and the fire spreads. Park close, then hold Space (or A) to spray the water cannon wherever the camera
     looks (drag the mouse / right stick to aim). Put every flame out before the building is gutted. Paid for what is left standing.
   - Tow truck: a car has broken down (hazards blinking, steam from the bonnet). Stop in front of it and it is hooked on, then take it to the
     nearest garage or dealership. Paid by the distance.
   Ending the shift (phone, or crashing the vehicle into a wreck) settles up and gives you your own car back. */
const Duty = { on: false, kind: null, prev: null, call: null, earned: 0, done: 0, lost: 0, t: 0, tg: null, el: null, nextT: 0, spray: false };
const DUTY = {
  amb: { car: 'svc_amb', name: 'Ambulance', icon: '🚑', role: 'paramedic' },
  fire: { car: 'svc_fire', name: 'Fire engine', icon: '🚒', role: 'firefighter' },
  tow: { car: 'svc_tow', name: 'Tow truck', icon: '🛻', role: 'tow driver' }
};
/* the vehicles (never for sale: price 0, not owned, so the garage and dealers do not show them) */
const SVC_CARS = [
  { id: 'svc_amb', name: 'Medic Ambulance', cls: 'Ambulance', price: 0, service: true, paint: 4, dy: 0.62, snd: { f: 0.72, lp: 0.7 }, dial: 200,
    blurb: 'A box-bodied ambulance: tall, soft and quicker than it looks.',
    p: { m: 3300, a: 1.85, b: 1.95, Iz: 7600, rw: 0.36, fd: 3.7, gears: [3.6, 2.1, 1.42, 1.0, 0.78], idle: 720, red: 5000, track: 1.76, cgh: 0.98, rd: 0.75, rsf: 0.52, cf: 9.6, cr: 12.2 },
    t: { Tmax: 760, mu: 1.05, cd: 1.15, brk: 0.95, off: 1.1, cl: 0 }, stats: { spd: 4, acc: 3, hdl: 3, off: 4 },
    body: { susp: 0.13, L: 5.95, W: 2.06, H: 1.0, C: 1.2, wr: 0.4, y0: 0.5, tw: 0.3, rim: [0.85, 0.85, 0.88], custom: 'ambulance' } },
  { id: 'svc_fire', name: 'Engine 7', cls: 'Fire engine', price: 0, service: true, paint: 0, dy: 0.95, snd: { f: 0.55, lp: 0.55 }, dial: 160,
    blurb: 'A pumper with a roof cannon. Heavy, slow to stop, unstoppable.',
    p: { m: 8200, a: 2.55, b: 2.05, Iz: 26000, rw: 0.46, fd: 4.6, gears: [4.2, 2.6, 1.7, 1.2, 0.9], idle: 650, red: 3800, track: 1.95, cgh: 1.05, rd: 0.7, rsf: 0.5, cf: 9.2, cr: 11.6 },
    t: { Tmax: 2100, mu: 1.0, cd: 1.6, brk: 0.85, off: 1.0, cl: 0 }, stats: { spd: 3, acc: 2, hdl: 2, off: 3 },
    body: { susp: 0.12, L: 6.95, W: 2.34, H: 1.0, C: 1.05, wr: 0.52, y0: 0.6, tw: 0.36, rim: [0.85, 0.85, 0.88], custom: 'fireengine' } },
  { id: 'svc_tow', name: 'Hook & Haul Tow', cls: 'Tow truck', price: 0, service: true, paint: 2, dy: 0.5, snd: { f: 0.62, lp: 0.66 }, dial: 180,
    blurb: 'A wrecker with a boom and a wheel-lift.',
    p: { m: 4300, a: 1.95, b: 1.75, Iz: 9800, rw: 0.42, fd: 4.0, gears: [3.8, 2.2, 1.5, 1.05, 0.8], idle: 700, red: 4300, track: 1.8, cgh: 0.9, rd: 0.75, awd: true, rsf: 0.5, cf: 9.6, cr: 12.0 },
    t: { Tmax: 1150, mu: 1.05, cd: 1.25, brk: 0.95, off: 1.25, cl: 0 }, stats: { spd: 3, acc: 3, hdl: 3, off: 6 },
    body: { susp: 0.14, L: 6.1, W: 2.04, H: 0.8, C: 0.85, wr: 0.44, y0: 0.55, tw: 0.32, rim: [0.85, 0.85, 0.88], custom: 'towtruck' } }
];
for (const d of SVC_CARS) { CARS.push(d); CAR_BY_ID[d.id] = d; const b = d.body; d.top = b.y0 + b.H + 0.1 + b.C; d.hl = b.L / 2; }
const _dyP = {}, _dyN = { x: 0, z: 0 }, _dyV = new THREE.Vector3();

/* ---------- start and end ---------- */
Duty.can = function () {
  if (App.mode !== 'play') return 'Not now'; if (Mi) return 'Finish or abandon your run first'; if (Race.on || Rally.on || Drag.on || Derby.on) return 'Not during a race';
  if (Fly.on || Boat.on || Surf.on) return 'Get back on the road first'; if (Wanted.stars > 0) return 'Lose the police first'; if (Fare.phase !== 'idle') return 'You have a taxi fare waiting';
  return '';
};
Duty.start = function (kind) {
  const no = Duty.can(); if (no) { UI.toast(no, 'bad'); return false; } if (Duty.on) Duty.end(true);
  const D = DUTY[kind]; Duty.prev = save.car; save.dutyPrev = save.car;
  const x = Foot.on ? Foot.x : car.x, z = Foot.on ? Foot.z : car.z; if (!findNearestRoadPoint(x, z, _dyP)) return false;
  applyCar(D.car, true); spawnAt(_dyP.x, _dyP.z, Math.atan2(_dyP.tx, _dyP.tz)); car.health = 100;
  Duty.on = true; Duty.kind = kind; Duty.call = null; Duty.earned = 0; Duty.done = 0; Duty.lost = 0; Duty.t = 0; Duty.nextT = 2.5; car.siren = false;
  Duty.ui(true); UI.banner('ON SHIFT', D.name + ' · the first call is coming in'); Snd.beep(880, 0.08); writeSave(); return true;
};
Duty.end = function (quiet) {
  if (!Duty.on) return; Duty.clearCall(); const D = DUTY[Duty.kind], prev = Duty.prev && CAR_BY_ID[Duty.prev] && !CAR_BY_ID[Duty.prev].service ? Duty.prev : 'rook';
  Duty.on = false; car.siren = false; Duty.tg = null; save.dutyPrev = null;
  if (!Foot.on && !Fly.on && !Boat.on) { const x = car.x, z = car.z, yaw = car.yaw; applyCar(prev, true); spawnAt(x, z, yaw); } else applyCar(prev, true);
  Duty.ui(false); writeSave();
  if (!quiet) UI.banner('SHIFT OVER', Duty.done + ' call' + (Duty.done === 1 ? '' : 's') + ' · earned ' + money(Duty.earned) + (Duty.lost ? ' · ' + Duty.lost + ' lost' : ''));
};
/* a save made mid-shift: you come back in your own car */
Duty.restore = function () { if (save.dutyPrev && CAR_BY_ID[save.car] && CAR_BY_ID[save.car].service) { save.car = save.dutyPrev; save.dutyPrev = null; } else if (CAR_BY_ID[save.car] && CAR_BY_ID[save.car].service) save.car = 'rook'; };

/* ---------- places ---------- */
Duty.townAt = function (x, z) { let T = towns[0], bd = 1e18; for (const t of towns) { const d = (t.cx - x) ** 2 + (t.cz - z) ** 2; if (d < bd) { bd = d; T = t; } } return T; };
/* a street corner in a town between dmin and dmax metres away (as the crow flies) */
Duty.spot = function (dmin, dmax) {
  for (let k = 0; k < 40; k++) {
    const T0 = Duty.townAt(car.x, car.z), TS = towns.filter((t) => t.isle === T0.isle), T = k < 30 ? T0 : TS[(Math.random() * TS.length) | 0],   /* (calls come from the island you are on) */ i = 1 + ((Math.random() * (T.N - 1)) | 0), j = 1 + ((Math.random() * (T.N - 1)) | 0);
    const a = { i, j, sx: Math.random() < 0.5 ? -1 : 1, sz: Math.random() < 0.5 ? -1 : 1 }; pedNodePos(T, a, { jx: 0, jz: 0 }, _dyN);
    const d = Math.hypot(_dyN.x - car.x, _dyN.z - car.z); if (d < dmin || d > dmax) continue;
    if (!findNearestRoadPoint(_dyN.x, _dyN.z, _dyP) || _dyP.dist > 14) continue;
    return { T, a, x: _dyN.x, z: _dyN.z, rx: _dyP.x, rz: _dyP.z, tx: _dyP.tx, tz: _dyP.tz };
  }
  return null;
};
/* where to take them: the nearest hospital's kerb, or the nearest garage / dealership */
Duty.dest = function (kinds, x, z) {
  Bld.prep(); let best = null, bd = 1e18; for (const S of Bld.sites) if (kinds.includes(S.kind)) { const d = (S.x - x) ** 2 + (S.z - z) ** 2; if (d < bd) { bd = d; best = S; } }
  if (!best) return null; const r = { S: best, x: best.x, z: best.z, name: best.name };
  const rec = Bld.lots.get(best.key); if (rec && rec.door) { r.x = rec.door.ox + rec.door.nx * 7; r.z = rec.door.oz + rec.door.nz * 7; r.door = true; }
  else if (findNearestRoadPoint(best.x, best.z, _dyP)) { r.x = _dyP.x; r.z = _dyP.z; }
  return r;
};

/* ---------- calls ---------- */
Duty.newCall = function () {
  const k = Duty.kind, s = Duty.spot(260, 900) || Duty.spot(120, 1600); if (!s) { Duty.nextT = 3; return; }
  const C = Duty.call = { kind: k, s, ph: 'go', t: 0, x: s.x, z: s.z, label: '' };
  if (k === 'amb') { C.cond = 100; C.label = pickOf(['Collapsed on the pavement', 'Fell and hit their head', 'Chest pains', 'Fainted in the heat', 'Hit by a cyclist']); C.who = null; }
  else if (k === 'fire') { const b = Duty.fireSite(s); if (!b) { Duty.call = null; Duty.nextT = 2; return; } Object.assign(C, b); C.burn = 0; C.label = pickOf(['Kitchen fire, spreading', 'Fire on the upper floors', 'Smoke from the windows', 'Electrical fire']); }
  else { C.label = pickOf(['Broken down, blocking a lane', 'Flat battery', 'Overheated engine', 'Out of fuel', 'Snapped fan belt']); Duty.towCar(C); }
  car.siren = true; Snd.beep(700, 0.1); Snd.beep(940, 0.1);
  UI.toast(DUTY[k].icon + ' ' + C.label + ' · ' + s.T.name + ' · ' + Math.round(Math.hypot(s.x - car.x, s.z - car.z)) + ' m', 'info');
};
Duty.clearCall = function () {
  const C = Duty.call; if (!C) return;
  if (C.who) { C.who.patient = false; C.who.keep = false; if (C.who.state === 'down') C.who.state = 'gone'; C.who = null; }
  if (C.mesh) { scene.remove(C.mesh); disposeCar(C.mesh); C.mesh = null; }
  if (C.glow) { for (const g of C.glow) scene.remove(g); C.glow = null; }
  Duty.call = null; Duty.tg = null;
};
Duty.pay = function (base, why) {
  const C = Duty.call, n = Math.round(base / 5) * 5; save.money += n; Duty.earned += n; Duty.done++; save.rep = (save.rep || 0) + 1; writeSave();
  Snd.win(); UI.banner('CALL DONE', why + ' · ' + money(n)); Duty.clearCall(); car.siren = false; Duty.nextT = 6;
};
Duty.fail = function (why) { Duty.lost++; Snd.fail(); UI.banner('CALL LOST', why); Duty.clearCall(); car.siren = false; Duty.nextT = 7; };

/* the ambulance: put a collapsed person on the corner when you are near enough for people to be about */
Duty.patient = function (C) {
  if (C.who || Math.hypot(C.x - car.x, C.z - car.z) > 130) return;
  if (!pedSpawn(false)) return; const p = Peds.list[Peds.list.length - 1];
  p.T = C.s.T; p.a = C.s.a; p.x = C.x; p.z = C.z; p.y = p.T.baseH + 0.1; p.state = 'down'; p.air = false; p.t = 0; p.vx = p.vz = 0; p.lieT = 1.5; p.tilt = 1.5; p.patient = true; p.keep = true; p.yaw = Math.random() * TAU;
  C.who = p;
};
/* the fire: a building facing the street near the corner, and four flames along its front */
Duty.fireSite = function (s) {
  const cx = Math.floor(s.x / CHUNK), cz = Math.floor(s.z / CHUNK); let best = null, bd = 1e9;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const ch = Chunks.get(cx + dx, cz + dz); if (!ch) continue;
    for (const o of ch.cols.b) { const h = o[4] - o[5], w = Math.max(o[2] - o[0], o[3] - o[1]); if (h < 6 || h > 40 || w < 8 || w > 40) continue; const qx = clamp(s.x, o[0], o[2]), qz = clamp(s.z, o[1], o[3]), d = Math.hypot(qx - s.x, qz - s.z); if (d < bd && d < 30) { bd = d; best = o; } }
  }
  if (!best) { /* the chunk is not built yet: a burning house at the corner, judged when you get there */ return { pend: true, o: null, pts: [] }; }
  return Duty.fireOn(best, s);
};
Duty.fireOn = function (o, s) {
  /* the face nearest the road */
  const fx = [o[0], o[2], (o[0] + o[2]) / 2, (o[0] + o[2]) / 2], fz = [(o[1] + o[3]) / 2, (o[1] + o[3]) / 2, o[1], o[3]], nrm = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  let f = 0, bd = 1e9; for (let k = 0; k < 4; k++) { const d = Math.hypot(fx[k] + nrm[k][0] * 6 - s.rx, fz[k] + nrm[k][1] * 6 - s.rz); if (d < bd) { bd = d; f = k; } }
  const n = nrm[f], along = f < 2 ? [0, 1] : [1, 0], half = f < 2 ? (o[3] - o[1]) / 2 : (o[2] - o[0]) / 2, h = o[4] - o[5], pts = [];
  for (let k = 0; k < 4; k++) { const u = (k / 3 - 0.5) * half * 1.4, y = o[5] + 2 + (k % 2 ? 0.55 : 0.25) * (h - 2.5); pts.push({ x: fx[f] + n[0] * 0.4 + along[0] * u, y: Math.min(o[4] - 1, y), z: fz[f] + n[1] * 0.4 + along[1] * u, hp: 1 }); }
  return { pend: false, o, n, pts, x: fx[f] + n[0] * 9, z: fz[f] + n[1] * 9 };
};
/* the broken-down car on the kerb */
Duty.towCar = function (C) {
  const s = C.s, vi = (Math.random() * 3) | 0, m = buildCarMesh(trafficColorAt(s.rx, s.rz), vi); const yaw = Math.atan2(s.tx, s.tz), rx = s.tz, rz = -s.tx;
  C.cx = s.rx + rx * 3.4; C.cz = s.rz + rz * 3.4; C.yaw = yaw; C.hl = CAR_VARIANTS[vi].L / 2; C.x = C.cx; C.z = C.cz;
  groundAt(C.cx, C.cz, _dyP); m.position.set(C.cx, _dyP.h + 0.12, C.cz); m.rotation.set(0, yaw, 0); scene.add(m); C.mesh = m;
};

/* ---------- every frame ---------- */
Duty.update = function (dt) {
  if (!Duty.on) return; Duty.t += dt;
  if (App.mode !== 'play') return;
  if (Foot.on || Fly.on || Boat.on) { Duty.hud(); return; }
  if (car.wrecked > 0) { Duty.fail('The ' + DUTY[Duty.kind].name.toLowerCase() + ' is wrecked'); Duty.end(); return; }
  if (!Duty.call) { Duty.nextT -= dt; if (Duty.nextT <= 0) Duty.newCall(); Duty.hud(); return; }
  const C = Duty.call; C.t += dt; const sp = Math.abs(car.speed), d = Math.hypot(C.x - car.x, C.z - car.z);
  if (Duty.kind === 'amb') Duty.ambTick(C, dt, sp, d);
  else if (Duty.kind === 'fire') Duty.fireTick(C, dt, sp);
  else Duty.towTick(C, dt, sp);
  if (Duty.call) Duty.tg = { x: Duty.call.x, z: Duty.call.z, label: Duty.call.dest ? Duty.call.dest.name : Duty.call.label };
  Duty.hud();
};
Duty.ambTick = function (C, dt, sp, d) {
  if (C.ph === 'go') {
    C.cond -= dt * 0.35; Duty.patient(C);
    if (C.who && d < 9 && sp < 1.2) { C.ph = 'load'; C.lt = 0; }
  } else if (C.ph === 'load') {
    C.lt += dt; if (sp > 2) { C.ph = 'go'; return; }
    if (C.lt > 3) { if (C.who) { C.who.patient = false; C.who.keep = false; C.who.state = 'gone'; C.who = null; } C.ph = 'ride'; C.dest = Duty.dest(['hospital'], car.x, car.z) || Duty.dest(['apts'], car.x, car.z); if (C.dest) { C.x = C.dest.x; C.z = C.dest.z; } C.d0 = Math.hypot(C.x - car.x, C.z - car.z); Snd.beep(1000, 0.06); UI.toast('Patient on board · get them to ' + (C.dest ? C.dest.name : 'hospital'), 'info'); }
  } else if (C.ph === 'ride') {
    if (C.dest && !C.dest.door && Bld.lots.get(C.dest.S.key)) { const nd = Duty.dest([C.dest.S.kind], C.dest.S.x, C.dest.S.z); if (nd) { C.dest = nd; C.x = nd.x; C.z = nd.z; } }   /* the kerb outside the door, once its street is built */
    C.cond -= dt * 0.45 + Math.max(0, Math.abs(car.ayL || 0) - 6) * dt * 1.6 + Math.max(0, Math.abs(car.axL || 0) - 8) * dt * 0.8;
    if (car.crashFlag > 2.5) C.cond -= car.crashFlag * 1.6;
    if (C.cond <= 0) { Duty.fail('The patient did not make it'); return; }
    if (d < 14 && sp < 1.5) Duty.pay(180 + C.cond * 3.2 + Math.max(0, 120 - C.t) * 1.5, 'Patient delivered in ' + Math.round(C.cond) + '% condition');
  }
  if (Duty.call === C && C.ph === 'go' && C.cond <= 0) Duty.fail('Too late: the patient did not make it');
};
Duty.fireTick = function (C, dt, sp) {
  if (C.pend && Math.hypot(C.s.x - car.x, C.s.z - car.z) < 260) { const b = Duty.fireSite(C.s); if (b.pend) { C.pend = false; C.pts = [{ x: C.s.x, y: C.s.T.baseH + 3, z: C.s.z, hp: 1 }]; } else Object.assign(C, b); }
  const live = C.pts.filter((p) => p.hp > 0); C.burn += dt * (0.25 + live.length * 0.22);   /* about 100 s with all four going */
  if (C.burn >= 100) { Duty.fail('The building burned out'); return; }
  /* the flames: fire and smoke from each point still alight, more of it the longer it has burned */
  const near = Math.hypot(C.s.x - car.x, C.s.z - car.z) < 700;
  if (near) for (const p of live) { const r = 0.8 + p.hp * 1.2 + C.burn * 0.01;
    for (let k = 0; k < 2; k++) if (Math.random() < dt * 40) emit(Part.fire, p.x + (Math.random() - 0.5) * r, p.y - 0.6 + Math.random() * r * 0.5, p.z + (Math.random() - 0.5) * r, (Math.random() - 0.5) * 0.8, 1.4 + Math.random() * 2.2, (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.5, 0.8 + r * 0.6, 0.5, 1, 0.45, 0.12, 0.85, -0.5);
    if (Math.random() < dt * 9) emit(Part.smoke, p.x, p.y + r * 0.6, p.z, (Math.random() - 0.5), 2.4 + Math.random() * 2, (Math.random() - 0.5), 4 + Math.random() * 3, 1.4 + r * 0.6, 3.5, 0.07, 0.07, 0.07, 0.6, -0.4); }
  /* the water cannon: hold Space (or A) when you are stopped near the fire, and aim with the camera */
  const close = C.pts.some((p) => Math.hypot(p.x - car.x, p.z - car.z) < 55);
  let pad = false; const gp = typeof Pad !== 'undefined' && Pad.get ? Pad.get() : null; if (gp && gp.buttons[0] && gp.buttons[0].pressed) pad = true;
  Duty.spray = close && sp < 2 && !!(Keys.Space || TouchIn.hand || pad);
  if (Duty.spray) Duty.cannon(C, dt);
  if (!live.length) Duty.pay(260 + (100 - C.burn) * 4.5, 'Fire out · ' + Math.round(100 - C.burn) + '% of the building saved');
};
Duty.cannon = function (C, dt) {
  camera.getWorldDirection(_dyV); const S = 27, ox = car.x, oy = car.y + 3.0, oz = car.z;
  const vx = _dyV.x * S, vy = _dyV.y * S + 4, vz = _dyV.z * S;
  for (let k = 0; k < 5; k++) { const j = 0.06; emit(Part.smoke, ox, oy, oz, vx * (1 + (Math.random() - 0.5) * j) + (Math.random() - 0.5), vy + (Math.random() - 0.5), vz * (1 + (Math.random() - 0.5) * j) + (Math.random() - 0.5), 1.6, 0.35, 1.6, 0.78, 0.86, 1.0, 0.55, 9.8); }
  /* where the stream goes: step along the arc, and soak any flame it passes close to */
  for (let t = 0.05; t < 2.2; t += 0.05) { const x = ox + vx * t, y = oy + vy * t - 4.9 * t * t, z = oz + vz * t;
    for (const p of C.pts) if (p.hp > 0 && (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2 < 2.6 * 2.6) { p.hp -= dt * 0.42; if (p.hp <= 0) { p.hp = 0; for (let i = 0; i < 12; i++) emit(Part.smoke, p.x, p.y, p.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2, 2.5, 1.2, 2.5, 0.85, 0.85, 0.85, 0.5, -0.3); Snd.beep(500, 0.05); } }
    if (y < terrainHeight(x, z)) break; }
};
Duty.towTick = function (C, dt, sp) {
  if (C.ph === 'go') {
    const m = C.mesh; if (m && Math.random() < dt * 6) emit(Part.smoke, C.cx + Math.sin(C.yaw) * C.hl * 0.7, m.position.y + 1.0, C.cz + Math.cos(C.yaw) * C.hl * 0.7, (Math.random() - 0.5) * 0.4, 1.2, (Math.random() - 0.5) * 0.4, 2.2, 0.7, 1.6, 0.85, 0.85, 0.88, 0.35, -0.3);
    if (m) { const on = (Duty.t % 0.9) < 0.45; m.userData.brake = on; }
    /* the tow truck's rear has to be near the broken car */
    const bx = car.x - Math.sin(car.yaw) * CUR.hl, bz = car.z - Math.cos(car.yaw) * CUR.hl, d = Math.hypot(bx - C.cx, bz - C.cz) - C.hl;
    if (d < 4 && sp < 1.2) { C.ph = 'hook'; C.lt = 0; }
  } else if (C.ph === 'hook') {
    C.lt += dt; if (sp > 2) { C.ph = 'go'; return; }
    if (C.lt > 2.2) { C.ph = 'haul'; C.dest = Duty.dest(['dealer', 'kitlab'], car.x, car.z) || Duty.dest(['apts'], car.x, car.z); if (C.dest) { C.x = C.dest.x; C.z = C.dest.z; } C.d0 = Math.hypot(C.x - car.x, C.z - car.z); Snd.beep(600, 0.1); UI.toast('Hooked on · take it to ' + (C.dest ? C.dest.name : 'a garage'), 'info'); }
  } else if (C.ph === 'haul') {
    const m = C.mesh, s = Math.sin(car.yaw), c = Math.cos(car.yaw), back = CUR.hl + C.hl + 0.4;   /* on the wheel-lift: front up, rolling behind */
    if (m) { m.position.set(car.x - s * back, car.y + 0.28, car.z - c * back); m.rotation.set(-0.09, car.yaw, 0, 'YXZ'); }
    if (C.dest && !C.dest.door && Bld.lots.get(C.dest.S.key)) { const nd = Duty.dest([C.dest.S.kind], C.dest.S.x, C.dest.S.z); if (nd) { C.dest = nd; C.x = nd.x; C.z = nd.z; } }
    if (Math.hypot(C.x - car.x, C.z - car.z) < 16 && sp < 1.5) Duty.pay(140 + C.d0 * 0.45, 'Car dropped at ' + (C.dest ? C.dest.name : 'the garage'));
  }
};
/* traffic ahead pulls to the kerb and slows for the lights (07_traffic.js asks this) */
Duty.yieldFor = function (d) {
  if (!car.siren || Foot.on) return 0; const ex = car.x - d.x, ez = car.z - d.z, along = ex * d.dx + ez * d.dz, lat = ex * d.dz - ez * d.dx;
  if (along < 0 && along > -50 && Math.abs(lat) < 5 && car.vx * d.dx + car.vz * d.dz > 3) return 1;   /* you are behind it, coming the same way */
  if (along > 0 && along < 35 && Math.abs(lat) < 8) return 0.5;   /* coming towards it */
  return 0;
};

/* ---------- the panel on screen ---------- */
Duty.ui = function (on) {
  if (!Duty.el) {
    const st = document.createElement('style'); st.textContent = '#duty{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:30;min-width:260px;max-width:min(420px,86vw);background:rgba(8,12,20,.8);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:8px 14px;color:#fff;font:600 14px Rajdhani,system-ui,sans-serif;text-align:center;pointer-events:none}#duty b{font-size:16px;letter-spacing:.02em}#duty small{display:block;color:#b8c6dc;font-weight:500;font-size:13px}#duty .bar{height:6px;border-radius:3px;background:rgba(255,255,255,.15);margin-top:6px;overflow:hidden}#duty .bar i{display:block;height:100%;background:linear-gradient(90deg,#ff4a3a,#ffd23a,#3fd06a)}#duty .tip{color:#ffd23a}';
    document.head.appendChild(st); const e = Duty.el = document.createElement('div'); e.id = 'duty'; e.hidden = true; document.body.appendChild(e);
  }
  Duty.el.hidden = !on; if (on) Duty.hud();
};
Duty.hud = function () {
  if (!Duty.el || Duty.el.hidden) return; const D = DUTY[Duty.kind], C = Duty.call; let h = '<b>' + D.icon + ' ' + D.name + ' shift</b> · ' + money(Duty.earned);
  if (Foot.on) h += '<small class="tip">Get back in the ' + D.name.toLowerCase() + ' to take calls</small>';
  else if (!C) h += '<small>Waiting for the next call…</small>';
  else {
    const d = Math.round(Math.hypot(C.x - car.x, C.z - car.z));
    if (Duty.kind === 'amb') h += '<small>' + (C.ph === 'ride' ? 'To ' + (C.dest ? C.dest.name : 'hospital') : C.ph === 'load' ? 'Loading the patient…' : C.label) + ' · ' + d + ' m</small><small>Patient ' + Math.max(0, Math.round(C.cond)) + '%' + (C.ph === 'go' && d < 30 ? ' · <span class="tip">stop beside them</span>' : C.ph === 'ride' ? ' · drive smoothly' : '') + '</small><div class="bar"><i style="width:' + Math.max(0, C.cond) + '%"></i></div>';
    else if (Duty.kind === 'fire') { const n = C.pts.filter((p) => p.hp > 0).length; h += '<small>' + C.label + ' · ' + d + ' m · ' + n + ' flame' + (n === 1 ? '' : 's') + '</small><small>' + (Duty.spray ? '<span class="tip">Spraying · aim with the camera</span>' : d < 70 ? '<span class="tip">Stop, then hold Space / A to spray · drag / right stick to aim</span>' : 'Building ' + Math.round(100 - C.burn) + '% standing') + '</small><div class="bar"><i style="width:' + Math.max(0, 100 - C.burn) + '%"></i></div>'; }
    else h += '<small>' + (C.ph === 'haul' ? 'Towing to ' + (C.dest ? C.dest.name : 'the garage') : C.ph === 'hook' ? 'Hooking it on…' : C.label) + ' · ' + d + ' m</small>' + (C.ph === 'go' && d < 40 ? '<small class="tip">Back up to it and stop</small>' : '');
  }
  if (Duty.el.innerHTML !== h) Duty.el.innerHTML = h;
};
/* the phone's Dispatch app */
Duty.phoneHtml = function () {
  let h = '<p class="ph-empty" style="margin:0 0 8px">' + (Duty.on ? 'On shift: ' + DUTY[Duty.kind].name + ' · ' + Duty.done + ' calls · ' + money(Duty.earned) : 'Take an emergency shift. Calls pay well; your own car waits for you.') + '</p>';
  for (const k of ['amb', 'fire', 'tow']) { const D = DUTY[k]; h += '<button type="button" class="ph-row" data-duty="' + k + '"><span class="ph-av s">' + D.icon + '</span><span><b>' + D.name + '</b><small>' + (Duty.on && Duty.kind === k ? 'On shift now' : 'Start a shift as a ' + D.role) + '</small></span></button>'; }
  if (Duty.on) h += '<button type="button" class="ph-row" data-duty="end"><span class="ph-av s">⏹</span><span><b>End shift</b><small>Get your own car back</small></span></button>';
  return h;
};
Duty.phoneAct = function (k) { if (k === 'end') { Duty.end(); Phone.render(); return; } if (Duty.on && Duty.kind === k) return; if (Duty.start(k)) Phone.toggle(false); else Phone.render(); };
