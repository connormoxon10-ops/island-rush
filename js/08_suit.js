/* ================= THE TEMPEST SUIT: powered armour =================
   Fort Bastion's secret: the TEMPEST powered exosuit, hidden deep in the base. In the east of the compound a ramp drops into a walled
   concrete pit; at its bottom is a blast door with a keypad, and behind the door is a lit vault where the suit stands on its plinth.
   Two guards watch the top of the ramp. Hold E at the keypad to crack it (about six noisy seconds), walk in and press F to put the suit on.
   It's yours from then on: I puts it on or takes it off, anywhere you're on foot. (Dev mode: Garage → "Power suit".)
   Wearing it:
     - you run very fast (Shift to sprint flat out), and falls don't hurt
     - Space takes off: hand and foot thrusters fire and you fly, with momentum. W is thrust and S brakes, A/D bank and turn you (the camera
       swings round behind), Space pulls up and X dives while you're moving (or rises and sinks straight up and down while you hover),
       the mouse aims you too, Shift boosts. Let go and you slow to a hover. Come down onto the ground slowly and you land.
     - bullets mostly glance off: the guards' fire does a fraction of the damage
   The armour is built onto your own body: an armoured helmet with a glowing visor, a chest plate with vents and a thruster pack on the
   back, shoulder plates, gauntlets with palm thrusters, armoured thighs and shins, boots with thrusters under the heels. It's graphite
   grey with teal lights; the thrusters burn blue-white. Original design. */
const SUIT = { VAULT: [218, -120], RUN: 6.0, WALK: 3.4, FLY: 46, BOOST: 100, UP: 18, ACC: 3.0, CRACK: 6, ARMOUR: 0.25, NAME: 'TEMPEST suit' };
const Suit = { on: false, fly: false, sp: 0, cs: 0, pt: 0, turn: 0, thr: 0, door: 0, doorOpen: false, crack: 0, near: null, kitFor: null, man: null, built: false, sndT: 0, vx: 0, vy: 0, vz: 0, lean: 0 };
Suit.owned = () => !!save.suit;

/* ---------- the vault: a pit with a ramp, walls, a blast door, the room behind it (shaped and solid via 08_bastion.js) ---------- */
const SV = { u0: 196, u1: 238, v0: -128, v1: -112, ramp: 16, deep: 6, room: [238.6, 248, -126, -114], door: [-122.2, -117.8] };
/* the pit, cut into the plateau (from Bastion.shape) */
Suit.shape = function (u, v, h) {
  if (u < SV.u0 - 3 || u > SV.room[1] + 3 || v < SV.v0 - 3 || v > SV.v1 + 3) return h;
  const H = BASTION.H, inP = u >= SV.u0 && u <= SV.u1 + 0.5 && v >= SV.v0 && v <= SV.v1, inR = u >= SV.room[0] - 0.6 && u <= SV.room[1] && v >= SV.room[2] && v <= SV.room[3];
  if (inP) return H - SV.deep * clamp((u - SV.u0) / SV.ramp, 0, 1);
  if (inR) return H - SV.deep;
  return h;
};
Suit.layout = function () {
  const H = BASTION.H, F = H - SV.deep, B = (u0, v0, u1, v1, y0, y1) => { Bastion.addBox((u0 + u1) / 2, (v0 + v1) / 2, Math.abs(u1 - u0), Math.abs(v1 - v0), y0, y1); return Bastion.boxes[Bastion.boxes.length - 1]; };
  B(SV.u0 - 0.5, SV.v0 - 0.8, SV.u1 + 0.5, SV.v0, F - 0.5, H + 1.0); B(SV.u0 - 0.5, SV.v1, SV.u1 + 0.5, SV.v1 + 0.8, F - 0.5, H + 1.0);   /* the pit's side walls */
  B(SV.u1, SV.v0, SV.u1 + 0.6, SV.door[0], F - 0.5, H + 1.0); B(SV.u1, SV.door[1], SV.u1 + 0.6, SV.v1, F - 0.5, H + 1.0); B(SV.u1, SV.door[0], SV.u1 + 0.6, SV.door[1], F + 3.6, H + 1.0);   /* the end wall round the door */
  Suit.doorBox = B(SV.u1, SV.door[0], SV.u1 + 0.6, SV.door[1], F - 0.5, F + 3.6);
  const R = SV.room; B(R[0], R[2] - 0.6, R[1], R[2], F, H); B(R[0], R[3], R[1], R[3] + 0.6, F, H); B(R[1], R[2], R[1] + 0.6, R[3], F, H);   /* the vault's walls */
  B(SV.room[1] - 3.2, -121.2, SV.room[1] - 1.0, -118.8, F, F + 0.5);   /* the plinth */
  B(R[0] - 0.6, R[2] - 0.6, R[1] + 0.6, R[3] + 0.6, H - 0.35, H);   /* the roof */
};
/* what you see: concrete walls with hazard stripes, the blast door's two leaves, the keypad, lights, the vault room and its plinth */
Suit.build = function () {
  if (Suit.built || !Bastion.built) return; Suit.built = true;
  const X = BASTION.X, Z = BASTION.Z, H = BASTION.H, F = H - SV.deep, gb = new GB(X, Z, false), BOX = ni(new THREE.BoxGeometry(1, 1, 1)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const box = (u0, y0, v0, u1, y1, v1, c) => { M.compose(V.set(X + (u0 + u1) / 2, (y0 + y1) / 2, Z + (v0 + v1) / 2), Q.identity(), S.set(Math.abs(u1 - u0), Math.abs(y1 - y0), Math.abs(v1 - v0))); gb.geo(BOX, M, c, 0); };
  const CON = lc(0x9a958a), COND = lc(0x6c685f), STEEL = lc(0x5d646b), STD = lc(0x2b2f33), YEL = lc(0xe0b400), BLK = lc(0x141518), TEAL = lc(0x37e6ff), RED = lc(0xc0281e), WH = lc(0xe8e8e2);
  for (const [a, b] of [[SV.v0 - 0.8, SV.v0], [SV.v1, SV.v1 + 0.8]]) { box(SV.u0 - 0.5, F - 0.5, a, SV.u1 + 0.5, H + 1.0, b, CON); box(SV.u0 - 0.7, H + 1.0, a - 0.1, SV.u1 + 0.7, H + 1.15, b + 0.1, COND);
    for (let u = SV.u0; u < SV.u1; u += 1.6) box(u, H + 0.4, a - 0.02, u + 0.8, H + 0.85, b + 0.02, YEL); }
  for (let u = SV.u0 + 2; u < SV.u1; u += 2) for (const vv of [SV.v0 + 0.3, SV.v1 - 0.3]) box(u, H + 1.15, vv - 0.04, u + 0.06, H + 2.1, vv + 0.04, STD);   /* railing posts */
  for (const vv of [SV.v0 + 0.3, SV.v1 - 0.3]) box(SV.u0, H + 2.05, vv - 0.04, SV.u1, H + 2.12, vv + 0.04, YEL);
  /* the end wall and the door frame */
  box(SV.u1, F - 0.5, SV.v0, SV.u1 + 0.6, H + 1.0, SV.door[0], CON); box(SV.u1, F - 0.5, SV.door[1], SV.u1 + 0.6, H + 1.0, SV.v1, CON); box(SV.u1, F + 3.6, SV.door[0], SV.u1 + 0.6, H + 1.0, SV.door[1], CON);
  box(SV.u1 - 0.15, F, SV.door[0] - 0.5, SV.u1, F + 4.1, SV.door[0], STEEL); box(SV.u1 - 0.15, F, SV.door[1], SV.u1, F + 4.1, SV.door[1] + 0.5, STEEL); box(SV.u1 - 0.15, F + 3.6, SV.door[0] - 0.5, SV.u1, F + 4.1, SV.door[1] + 0.5, STEEL);
  for (let k = 0; k < 8; k++) { const vv = SV.door[0] - 0.5 + k * 0.7; box(SV.u1 - 0.17, F + 4.1, vv, SV.u1 - 0.12, F + 4.4, vv + 0.35, k % 2 ? YEL : BLK); }
  box(SV.u1 - 0.12, F + 4.6, -121, SV.u1 - 0.08, F + 5.2, -119, BLK); Bastion.signBoard('PROJECT TEMPEST · AUTHORISED PERSONNEL ONLY', SV.u1 - 0.3, F + 5.6, -120, -Math.PI / 2, 9);
  /* the keypad */
  box(SV.u1 - 0.12, F + 1.2, SV.door[0] - 1.2, SV.u1 - 0.02, F + 1.75, SV.door[0] - 0.8, STD); box(SV.u1 - 0.14, F + 1.55, SV.door[0] - 1.15, SV.u1 - 0.12, F + 1.7, SV.door[0] - 0.85, RED);
  /* the vault: walls, ceiling, a lit floor, light strips, the plinth */
  const R = SV.room; box(R[0], F, R[2] - 0.6, R[1], H, R[2], COND); box(R[0], F, R[3], R[1], H, R[3] + 0.6, COND); box(R[1], F, R[2], R[1] + 0.6, H, R[3], COND); box(R[0] - 0.6, H - 0.35, R[2] - 0.6, R[1] + 0.6, H - 0.02, R[3] + 0.6, CON);   /* the roof, flush with the ground */
  box(R[0], F + 0.01, R[2], R[1], F + 0.03, R[3], lc(0x3a3f44)); for (let u = R[0] + 1; u < R[1]; u += 2) box(u, F + 0.035, R[2] + 0.5, u + 0.08, F + 0.04, R[3] - 0.5, TEAL);
  for (const vv of [R[2] + 0.02, R[3] - 0.08]) box(R[0] + 0.5, F + 3.3, vv, R[1] - 0.5, F + 3.4, vv + 0.06, TEAL);
  box(R[1] - 3.2, F, -121.2, R[1] - 1.0, F + 0.5, -118.8, STEEL); box(R[1] - 3.3, F + 0.5, -121.3, R[1] - 0.9, F + 0.55, -118.7, TEAL); box(R[1] - 0.6, F + 0.6, -121.5, R[1] - 0.1, F + 3.2, -118.5, STD);
  for (let k = 0; k < 4; k++) box(R[1] - 0.1, F + 1.0 + k * 0.5, -121.2, R[1], F + 1.25 + k * 0.5, -118.8, k % 2 ? TEAL : STD);
  const m = gb.mesh(MAT.prop, true, true); m.position.set(X, 0, Z); Bastion.group.add(m);
  /* the two leaves of the blast door (slide apart) */
  const lg = new GB(0, 0, false), lbox = (x0, y0, z0, x1, y1, z1, c) => { M.compose(V.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Q.identity(), S.set(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0))); lg.geo(BOX, M, c, 0); };
  const hw = (SV.door[1] - SV.door[0]) / 2; lbox(-0.25, 0, 0, 0.25, 3.6, hw, STEEL); for (let k = 0; k < 6; k++) lbox(-0.27, 0.3 + k * 0.55, 0.1, -0.25, 0.55 + k * 0.55, hw - 0.1, k % 2 ? YEL : BLK); lbox(-0.3, 1.6, hw - 0.3, -0.25, 2.0, hw - 0.1, STD);
  const leafGeo = lg.mesh(MAT.prop, true, true).geometry; Suit.leaves = [-1, 1].map((s) => { const l = new THREE.Mesh(leafGeo, MAT.prop); l.scale.z = s; l.castShadow = true; Bastion.group.add(l); return { l, s }; });
  Suit.placeDoor();
  const lt = new THREE.PointLight(0x5ff0ff, 1.6, 14, 2); lt.position.set(X + R[0] + 4, F + 3, Z - 120); Bastion.group.add(lt);
  /* the suit on its plinth: a standing figure wearing the armour */
  Suit.man = { app: Object.assign(footBase(), { shirt: lc(0x202428), pants: lc(0x202428), shoe: PSHOE[0], hat: null, skin: PSKIN[2] }), x: X + R[1] - 2.1, z: Z - 120, y: F + 0.55, yaw: -Math.PI / 2, v: 0, ph: 0, state: 'stand', seed: 77.7, tilt: 0, t: 0, vx: 0, vz: 0, vy: 0, spin: 0, phone: false, air: false, lieT: 0, wave: 0, jump: false, suit: true };
};
Suit.placeDoor = function () {
  const X = BASTION.X, Z = BASTION.Z, F = BASTION.H - SV.deep, mid = (SV.door[0] + SV.door[1]) / 2, hw = (SV.door[1] - SV.door[0]) / 2;
  for (const L of Suit.leaves || []) { L.l.position.set(X + SV.u1 + 0.25, F, Z + mid + L.s * Suit.door * (hw + 0.1)); L.l.updateMatrix(); L.l.matrixAutoUpdate = false; }
};

/* ---------- every frame ---------- */
Suit.update = function (dt) {
  if (!Bastion.s) return; if (!Suit.built) { Suit.build(); if (!Suit.built) return; }
  const X = BASTION.X, Z = BASTION.Z, F = BASTION.H - SV.deep;
  /* the door slides */
  const want = Suit.doorOpen ? 1 : 0; if (Suit.door !== want) { Suit.door += clamp(want - Suit.door, -dt * 0.6, dt * 0.6); Suit.placeDoor(); if (Suit.doorBox) Suit.doorBox[4] = Suit.door > 0.5 ? -100 : F + 3.6; }
  Suit.near = null;
  if (Foot.on && App.mode === 'play' && Math.abs(Foot.y - F) < 1.5) {
    const kx = X + SV.u1 - 1.2, kz = Z + (SV.door[0] + SV.door[1]) / 2;
    if (!Suit.doorOpen && Math.hypot(Foot.x - kx, Foot.z - kz) < 3.2) Suit.near = 'pad';
    else if (Suit.man && !Suit.owned() && Math.hypot(Foot.x - Suit.man.x, Foot.z - Suit.man.z) < 2.6) Suit.near = 'suit';
  }
  /* cracking the keypad: noisy */
  if (Suit.near === 'pad' && Keys.KeyE) {
    Suit.crack += dt; Suit.sndT -= dt; if (Suit.sndT <= 0 && Snd.ok) { Suit.sndT = 0.25; Snd.tone(Snd.ctx.currentTime, 900 + Math.random() * 900, 0.08, 'square', 0.05, 4000, 0.002, Snd.sfx); }
    for (const g of Guards.list) if (g.mode !== 'down' && g.mode !== 'alert' && Math.hypot(g.x - Foot.x, g.z - Foot.z) < 20) g.see = Math.min(1.2, g.see + dt * 0.1);
    if (Suit.crack >= SUIT.CRACK) { Suit.doorOpen = true; Suit.crack = 0; UI.banner('The vault is open', 'ACCESS GRANTED'); if (Snd.ok) Snd.win(); }
  } else Suit.crack = Math.max(0, Suit.crack - dt);
  /* the thruster glow and sound */
  if (Suit.on && Foot.on) Suit.fx(dt); else Suit.thr = 0;
};
Suit.key = function (code) {
  if (code === 'KeyF' && Suit.near === 'suit' && Foot.on) { Suit.take(); return true; }
  if (code === 'KeyI' && Foot.on && Suit.owned() && !Talk.on) { Suit.wear(!Suit.on); return true; }
  return false;
};
Suit.take = function () {
  save.suit = true; writeSave(); Suit.wear(true); UI.banner('I puts it on or takes it off · Space to fly · Shift to boost', 'TEMPEST SUIT');
  const g = Guards.list.filter((q) => q.mode !== 'down').sort((a, b) => Math.hypot(a.x - Foot.x, a.z - Foot.z) - Math.hypot(b.x - Foot.x, b.z - Foot.z))[0]; if (g) Guards.raise(g, { x: Foot.x, z: Foot.z });
};
Suit.wear = function (on) {
  Suit.on = !!on; Suit.fly = false; if (!on) Suit.unkit(); if (Snd.ok) Snd.tone(Snd.ctx.currentTime, on ? 300 : 500, 0.35, 'sawtooth', 0.05, 2000, 0.02, Snd.sfx);
  UI.toast(on ? 'Suit on · Space to fly' : 'Suit off', 'info');
};
Suit.prompt = function (pr) {
  let h = null;
  if (Suit.near === 'pad') h = Suit.crack > 0 ? '<em>E</em> Cracking the keypad… ' + Math.round(Suit.crack / SUIT.CRACK * 100) + ' % · keep holding (it beeps)' : '<em>HOLD E</em> Crack the vault\'s keypad';
  else if (Suit.near === 'suit') h = '<em>F</em> Put on the TEMPEST powered suit';
  else if (Suit.on && Suit.fly) h = '<em>FLYING</em> W thrust · S brake · A/D turn · Space pull up / rise · X dive / sink · Shift boost · mouse aims · land gently to touch down · ' + Math.round(Suit.sp * 3.6) + ' km/h';
  if (!h) return false; if (pr._h !== h) { pr._h = h; pr.innerHTML = h; } pr.hidden = false; return true;
};

/* ---------- on foot in the suit (07_foot.js) ---------- */
Suit.vmaxK = (run) => (Suit.on ? (run ? SUIT.RUN : SUIT.WALK) : 1);
/* flight: returns after moving you */
const _sug = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false };
Suit.flyStep = function (dt, I, frozen) {
  /* dynamic flight: W is thrust (S brakes), A/D bank and turn you (the camera swings round behind), Space pulls up and X dives as you
     fly (and rise or sink straight when you hover), the mouse aims you too; you carry momentum and swoop through turns */
  const F = Foot, f = frozen ? 0 : clamp(I.f, -1, 1), turn = frozen ? 0 : clamp(I.r - (I.turn || 0), -1, 1), up = frozen ? 0 : (I.jump ? 1 : 0) - (Keys.KeyX ? 1 : 0), top = I.run ? SUIT.BOOST : SUIT.FLY;
  const fast = clamp(Suit.cs / 12, 0, 1);
  F.yaw -= turn * lerp(2.2, 1.5, clamp(Suit.cs / SUIT.BOOST, 0, 1)) * dt; Suit.turn += (turn - Suit.turn) * Math.min(1, dt * 5);
  Suit.pt += ((clamp(F.pitch * 0.9, -1.2, 1.2) + up * 0.75) * fast - Suit.pt) * Math.min(1, dt * 3); Suit.pt = clamp(Suit.pt, -1.35, 1.35);
  const tS = f > 0.05 ? top * f : f < -0.05 ? 0 : Suit.cs * Math.max(0, 1 - dt * 0.35); Suit.cs += clamp(tS - Suit.cs, -(f < -0.05 ? 40 : 14) * dt, (I.run ? 38 : 22) * dt);
  const s = Math.sin(F.yaw), c = Math.cos(F.yaw), cp = Math.cos(Suit.pt), sp = Math.sin(Suit.pt), hov = up * SUIT.UP * (1 - fast * 0.8);
  const tx = s * cp * Suit.cs, ty = sp * Suit.cs + hov, tz = c * cp * Suit.cs, k = 1 - Math.exp(-SUIT.ACC * dt);
  Suit.vx += (tx - Suit.vx) * k; Suit.vy += (ty - Suit.vy) * k; Suit.vz += (tz - Suit.vz) * k;
  let nx = F.x + Suit.vx * dt, ny = F.y + Suit.vy * dt, nz = F.z + Suit.vz * dt;
  if (solidHit(nx, ny + 0.9, nz) || solidHit(nx, ny + 0.2, nz)) { Suit.vx *= -0.2; Suit.vz *= -0.2; Suit.cs *= 0.2; nx = F.x; nz = F.z; }
  groundAt(nx, nz, _sug); const gh = Math.max(_sug.h, F.supp || -1e9, _sug.water ? 0 : -1e9);
  if (ny < gh) { ny = gh; if (Suit.vy < 0) Suit.vy = 0; if (!_sug.water && up <= 0 && Math.hypot(Suit.vx, Suit.vz) < 14) { Suit.fly = false; Suit.cs = 0; Suit.pt = 0; F.air = false; F.vy = 0; F.vx = Suit.vx; F.vz = Suit.vz; if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.3, 0.4, 60, 800, Snd.sfx); } }
  ny = Math.min(ny, 2400);
  F.x = nx; F.y = ny; F.z = nz; F.vx = Suit.vx; F.vz = Suit.vz; F.vy = Suit.vy; F.air = true;
  Suit.sp = Math.hypot(Suit.vx, Suit.vy, Suit.vz); F.speed = Math.hypot(Suit.vx, Suit.vz); if (F.speed > 0.5) F.dir = Math.atan2(Suit.vx, Suit.vz);
  Suit.thr = clamp(0.35 + Suit.sp / SUIT.BOOST + Math.max(0, up) * 0.3, 0, 1);
  F.body += angDiff(F.body, F.yaw) * Math.min(1, dt * 8);
};
Suit.takeOff = function () { const F = Foot; Suit.fly = true; Suit.vx = F.vx; Suit.vz = F.vz; Suit.vy = 9; Suit.cs = Math.hypot(F.vx, F.vz) * 0.8; Suit.pt = 0; Suit.turn = 0; F.air = true; if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.7, 0.6, 80, 2500, Snd.sfx); };
/* thrusters: flames from the palms and the heels, a roar that follows the thrust */
Suit.fx = function (dt) {
  const run = !Suit.fly && Foot.speed > 9; if (!Suit.fly && !run) { Suit.thr = Math.max(0, Suit.thr - dt * 3); } else if (run) Suit.thr = clamp(Foot.speed / 34, 0.2, 0.7);
  Suit.sndT -= dt; if (Suit.thr > 0.05 && Suit.sndT <= 0 && Snd.ok) { Suit.sndT = 0.12; Snd.noiseHit(Snd.ctx.currentTime, 0.2, 0.08 + Suit.thr * 0.12, 200, 1200 + Suit.thr * 3000, Snd.sfx); }
};

/* ---------- the armour: built onto a body's bones ---------- */
let _suKit = null;
function suitKit() {
  if (_suKit) return _suKit;
  const BOX = (w, h, d) => ni(new THREE.BoxGeometry(w, h, d)), CY = (r0, r1, h, n) => ni(new THREE.CylinderGeometry(r0, r1, h, n || 12)), SP = (r) => ni(new THREE.SphereGeometry(r, 16, 12));
  const metal = new THREE.MeshStandardMaterial({ color: 0x3b4148, metalness: 0.75, roughness: 0.32 }), trim = new THREE.MeshStandardMaterial({ color: 0x1b1e22, metalness: 0.6, roughness: 0.45 }), glow = new THREE.MeshBasicMaterial({ color: 0x37e6ff });
  const flame = new THREE.MeshBasicMaterial({ color: 0xa8ecff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const P = (g, m, x, y, z, rx, ry, rz, sx, sy, sz) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) o.scale.set(sx, sy, sz); o.castShadow = true; return o; };
  const fl = CY(0.0, 0.06, 0.5, 10); fl.translate(0, -0.25, 0);
  _suKit = {
    head: () => [P(SP(0.14), metal, 0, 0.075, 0.005, 0, 0, 0, 1.0, 1.12, 1.08), P(BOX(0.2, 0.045, 0.06), glow, 0, 0.085, 0.125), P(BOX(0.16, 0.06, 0.08), trim, 0, 0.0, 0.1), P(BOX(0.03, 0.1, 0.24), trim, 0, 0.19, -0.01)],
    chest: () => [P(BOX(0.4, 0.32, 0.27), metal, 0, 0.02, 0.01), P(BOX(0.04, 0.16, 0.02), glow, -0.07, 0.03, 0.15), P(BOX(0.04, 0.16, 0.02), glow, 0.07, 0.03, 0.15), P(BOX(0.18, 0.04, 0.03), trim, 0, 0.15, 0.15),
      P(BOX(0.32, 0.34, 0.13), trim, 0, 0.0, -0.19), P(CY(0.05, 0.065, 0.12), metal, -0.09, -0.2, -0.2), P(CY(0.05, 0.065, 0.12), metal, 0.09, -0.2, -0.2), P(BOX(0.05, 0.22, 0.02), glow, 0, 0.02, -0.26)],
    tor: () => [P(BOX(0.34, 0.18, 0.24), trim, 0, 0.0, 0.0), P(BOX(0.3, 0.05, 0.25), metal, 0, 0.05, 0.005)],
    hips: () => [P(BOX(0.38, 0.12, 0.26), metal, 0, -0.02, 0), P(BOX(0.08, 0.05, 0.02), glow, 0, -0.02, 0.135)],
    arm: () => [P(SP(0.11), metal, 0, 0.0, 0, 0, 0, 0, 1.1, 0.8, 1.05), P(CY(0.068, 0.06, 0.28), trim, 0, -0.16, 0), P(BOX(0.1, 0.12, 0.13), metal, 0, -0.08, 0)],
    el: () => [P(CY(0.062, 0.055, 0.26), metal, 0, -0.14, 0), P(BOX(0.02, 0.14, 0.04), glow, 0, -0.15, 0.06), P(SP(0.055), trim, 0, 0, 0)],
    hand: () => [P(BOX(0.1, 0.11, 0.06), metal, 0, -0.06, 0), P(CY(0.03, 0.03, 0.012), glow, 0, -0.08, -0.034, Math.PI / 2, 0, 0)],
    leg: () => [P(CY(0.092, 0.08, 0.4), metal, 0, -0.2, 0), P(BOX(0.13, 0.16, 0.05), trim, 0, -0.2, 0.08)],
    kn: () => [P(CY(0.078, 0.068, 0.38), metal, 0, -0.2, 0), P(SP(0.07), trim, 0, 0, 0.03), P(BOX(0.03, 0.18, 0.02), glow, 0, -0.2, 0.075)],
    foot: () => [P(BOX(0.13, 0.1, 0.28), metal, 0, -0.035, 0.05), P(CY(0.045, 0.055, 0.06), trim, 0, -0.09, -0.04)],
    flame: () => { const o = new THREE.Mesh(fl, flame); o.renderOrder = 3; return o; }, metal, glow
  };
  return _suKit;
}
/* put the armour on a body (hu) once; returns the flame meshes */
Suit.dress = function (h) {
  const K = suitKit(), b = h.b, parts = [], add = (bone, list) => { for (const o of list) { bone.add(o); parts.push(o); } };
  add(b.head, K.head()); add(b.chest, K.chest()); add(b.tor, K.tor()); add(b.hips, K.hips());
  for (const sd of ['L', 'R']) { add(b['arm' + sd], K.arm()); add(b['el' + sd], K.el()); add(b['hand' + sd], K.hand()); add(b['leg' + sd], K.leg()); add(b['kn' + sd], K.kn()); add(b['foot' + sd], K.foot()); }
  const flames = []; for (const [bone, y, z] of [[b.handL, -0.1, -0.03], [b.handR, -0.1, -0.03], [b.footL, -0.12, -0.04], [b.footR, -0.12, -0.04]]) { const f = K.flame(); f.position.set(0, y, z); f.visible = false; bone.add(f); parts.push(f); flames.push(f); }
  return { parts, flames, h };
};
Suit.unkit = function () { const k = Suit.kitFor; if (!k) return; for (const o of k.parts) if (o.parent) o.parent.remove(o); Suit.kitFor = null; };
/* posing: the suit on its plinth, and you wearing it (called after the pedestrians are posed: 07_peds.js writePeds) */
Suit.pose = function (time, dt) {
  const M = Suit.man; if (M && !Suit.owned() && Math.hypot(M.x - camera.position.x, M.z - camera.position.z) < 120) { pedPose(M, time, dt, false, false); if (M.hu && M.kit !== M.hu) { Suit.dress(M.hu); M.kit = M.hu; } if (M.hu) M.hu.root.visible = true; }
  else if (M && M.hu) M.hu.root.visible = false;
  const P = Foot.ped, h = P && P.hu; if (!Suit.on || !Foot.on || !h) { if (Suit.kitFor && (!Suit.on || !Foot.on)) Suit.unkit(); return; }
  if (!Suit.kitFor || Suit.kitFor.h !== h) { Suit.unkit(); Suit.kitFor = Suit.dress(h); }
  /* flying: the body leans into the direction of travel, legs together, arms back, thrusters burning */
  const flyK = Suit.fly ? 1 : 0, lean = Suit.fly ? clamp(Suit.cs / 40, 0, 1) * (1.45 - Suit.pt * 0.9) : 0, bank = Suit.fly ? -Suit.turn * 0.7 * clamp(Suit.cs / 20, 0.3, 1) : 0; Suit.lean += (lean - Suit.lean) * Math.min(1, dt * 4); Suit.bank = (Suit.bank || 0) + (bank - (Suit.bank || 0)) * Math.min(1, dt * 5);
  if ((Math.abs(Suit.lean) > 0.01 || Math.abs(Suit.bank) > 0.01) && !h.rag) { h.root.rotation.set(clamp(Suit.lean, -0.6, 1.9), P.yaw, Suit.bank, 'YXZ'); h.root.position.y += 0.9 * Math.sin(Math.max(0, Suit.lean)) * 0.6; }
  const show = Suit.thr > 0.05; for (const [i, f] of Suit.kitFor.flames.entries()) { f.visible = show && (flyK || i >= 2); const s = 0.5 + Suit.thr * 1.3 + Math.random() * 0.25; f.scale.set(1, s, 1); }
};
