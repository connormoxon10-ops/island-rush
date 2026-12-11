/* ================= THE ANOMALY: jet mode, the force field and the nose turret =================
   X turns The Anomaly into a jet: the wings slide out of the hull, the halo ring lies down flat and it lifts off. W is thrust, S slows you, A/D bank and turn,
   Space climbs and Z dives (slow or stopped, they lift you and sink you straight up and down), Shift boosts. X again and it sets down and folds back into a car.
   It wears a force field: a bubble of translucent blue hexagons that takes every hit for you. Each crash cracks the hexagons where you hit (the harder, the
   bigger the cracks), the worst hit pop out and leave holes, and when it has taken enough the whole bubble shatters in a shower of glass hexagons. While it's
   up nothing can wreck the car; once it has shattered the car takes every hit, and more of it than a normal car would (x1.6). A bar above the health bar shows it. It rebuilds itself 30 seconds later, or at once in your garage.
   H shapeshifts it into a hypercar: long and low on four anti-gravity wheels that flip flat and glow, faster than its own car form; its force field pulls
   in tight round the body, and Space makes it jump.
   A twin-barrelled turret on the nose follows your aim (drag the view) and locks on to a target close to it; hold B or the mouse button to fire plasma bolts. */
const AFC = { VMAX: 125, BOOST: 215, ACC: 28, BRK: 42, CLIMB: 0.7, DIVE: -0.85, HOVER: 14, MORPH: 1.1, SH: 100, REGEN: 30, BOLT_V: 320, RATE: 0.13, LIFE: 1.6, AIM: 0.32, RANGE: 450, WEAK: 1.6, SU_VMAX: 85, SU_BOOST: 150, SU_ACC: 22, SU_HOVER: 10, B_VMAX: 60, B_BOOST: 85, B_ACC: 14 };
const AF = { mode: 'car', fly: false, k: 0, hy: false, hh: 0, hyB: null, bt: false, bh: 0, blift: 0, bv: 0, sb: false, sbh: 0, sv: 0, sp: 0, sbUp: false, hb: false, hbh: 0, hbLean: 0, bl: false, blh: 0, blVy: 0, blQ: null, spi: false, sph: 0, spMode: 'ground', spV: 0, spVy: 0, spPh: 0, spW: null, mk: false, mkh: 0, mv: 0, mkPh: 0, mkBob: 0, stompT: 0, stompK: 0, su: false, ss: 0, suDown: false, armUp: 0, armT: 0, heat: 0, spd: 0, fp: 0, bank: 0, vv: 0, sh: AFC.SH, shOn: true, regenT: 0, grow: 1, flash: 0, tY: 0, tP: 0, rel: 0, side: 1, bolts: [], shards: [], hintT: 0, hp0: 100, was: false, mouse: false, grp: null, wetT: 0, camP: null };
const _afC = new THREE.Color(), _afV = new THREE.Vector3(), _afW = new THREE.Vector3(), _afG = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false };

AF.mine = () => !!(typeof CUR !== 'undefined' && CUR && ANOM.is(CUR.id));
AF.TOUGH = 0.65;
AF.bT = (T) => AF.brood() ? 3.0 : T;
AF.brood = () => !!(typeof CUR !== 'undefined' && CUR && CUR.id === ANOM.BROOD);
AF.free = () => !Race.on && !Rally.on && !Derby.on && !Drag.on && !Split.on;
AF.ok = () => AF.mine() && !Foot.on && !Fly.on && !Boat.on && App.mode === 'play' && AF.free() && car.wrecked <= 0;
AF.up = () => AF.mine() && AF.shOn && !Foot.on && !Rally.on && !Derby.on && !Drag.on;

/* ---------- keys and the mouse ---------- */
AF.key = function (code) {
  if (!AF.mine() || Foot.on || Fly.on || Boat.on || App.mode !== 'play') return false;
  /* the number keys pick a form (in The Anomaly they replace the camera keys; C still changes the camera) */
  const dg = /^(?:Digit|Numpad)([0-9])$/.exec(code); if (dg) { if (!AF.ok()) return false; AF.pick(+dg[1]); return true; }
  if (code === 'KeyH' && AF.mode === 'car' && !(typeof Duty !== 'undefined' && Duty.on)) { if (!AF.ok()) return false; if (AF.bt || AF.su) { UI.toast(AF.bt ? 'Not on the water: N or drive ashore first' : 'J to come back down first', 'info'); return true; } AF.shift(!AF.hy); AF.hintT = 8; return true; }
  if (code === 'KeyN' && AF.mode === 'car') { if (!AF.ok()) return false; AF.boatKey(); return true; }
  if (code === 'KeyJ') { if (!AF.ok()) return false; AF.suitKey(); return true; }
  if (code === 'Space' && AF.hy && AF.hh > 0.9 && AF.mode === 'car') { if (!AF.ok()) return false; AF.jump(); return true; }
  if (code === 'KeyX') { if (!AF.ok()) return false; if (AF.mode === 'car') { if (AF.hy) AF.shift(false, true); if (AF.su) { AF.su = false; AF.suDown = false; } AF.bt = false; AF.takeOff(); } else if (AF.mode === 'down') { AF.mode = 'fly'; UI.toast('Flying on', 'info'); } else AF.setDown(); return true; }
  if (code === 'KeyB') { if (AF.free()) AF.fire(); return true; }
  return false;
};
window.addEventListener('mousedown', (e) => { if (e.button === 0 && typeof App !== 'undefined' && App.mode === 'play' && AF.mine() && !Foot.on && !Fly.on && !Boat.on && e.target && e.target.tagName === 'CANVAS') { AF.mouse = true; if (AF.free()) AF.fire(); } });
window.addEventListener('mouseup', (e) => { if (e.button === 0) AF.mouse = false; });

/* ---------- take off, set down ---------- */
AF.takeOff = function () {
  const c = car; AF.mode = 'up'; AF.fly = true; AF.spd = Math.max(0, c.speed); AF.fp = 0.25; AF.bank = 0; AF.vv = 10; AF.hintT = 14; c.air = true; c.vyPrev = 0;
  UI.toast('Jet mode · W thrust · A/D bank · Space climbs · Z dives · X sets down', 'good');
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.9, 0.35, 300, 3000, Snd.sfx); [220, 330, 440, 660].forEach((f, i) => Snd.tone(t + i * 0.09, f, 0.3, 'sawtooth', 0.05, 2500, 0.01, Snd.sfx)); }
};
/* ---------- the hypercar: H shapeshifts it (and back). Long and low on four hover wheels that flip flat; faster than its own car form: 1.7x the power,
   half the drag, longer gearing, more grip and downforce. No force field in this form ---------- */
AF.shift = function (on, quiet) {
  AF.hy = on; AF.hyPhys(); if (quiet) return;
  if (on) UI.toast('HYPERCAR · faster still · Space jumps · H to change back', 'good'); else UI.toast('Back to The Anomaly · force field ' + (AF.shOn ? 'up' : 'still rebuilding'), 'info');
};
/* the hover wheels' glow on the road under them, and a blue trail at speed */
AF.wheelGlow = function (grp, dt) {
  const P = grp.userData.parts, n = car.kmh > 40 ? 2 : 1; for (let i = 0; i < 4; i++) { const w = P['wt' + i]; if (!w || Math.random() > dt * 40) continue;
    w.getWorldPosition(_afV); for (let k = 0; k < n; k++) emit(Part.fire, _afV.x + (Math.random() - 0.5) * 0.5, _afV.y - 0.25, _afV.z + (Math.random() - 0.5) * 0.5, -car.vx * 0.05, 0.3, -car.vz * 0.05, 0.12 + Math.min(0.25, car.kmh * 0.0008), 0.55, 1.4, 0.35, 0.8, 1, 0.9, 0); }
};
/* the hypercar's jump: the anti-gravity wheels kick it about 4 m into the air (on the ground, once its wheels are flat) */
AF.jump = function () {
  const c = car; if (c.air || (AF.jumpT || 0) > App.time) return; AF.jumpT = App.time + 0.45;
  c.air = true; c.vy = c.vyPrev = 9.2; c.y += 0.05; c.airT = 0; c.airCd = 0;
  for (let i = 0; i < 40; i++) emit(Part.fire, c.x + (Math.random() - 0.5) * 2.4, c.y + 0.2, c.z + (Math.random() - 0.5) * 4.4, (Math.random() - 0.5) * 6, -1 - Math.random() * 2, (Math.random() - 0.5) * 6, 0.35, 0.7, 2, 0.35, 0.8, 1, 1, 0);
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.35, 0.35, 300, 4000, Snd.sfx); Snd.tone(t, 260, 0.3, 'sine', 0.12, 3000, 0.005, Snd.sfx); Snd.tone(t + 0.05, 520, 0.25, 'triangle', 0.06, 5000, 0.005, Snd.sfx); }
};
/* ---------- the transformation's sound and light: the same beats as the rig's choreography (15_secret.js), forwards or backwards ---------- */
AF.TF = 2.4;
const AF_WP = [[0.95, 0.38, 1.55], [-0.95, 0.38, 1.55], [0.95, 0.38, -1.5], [-0.95, 0.38, -1.5]], AF_FW = [[0.95, 0.75, 1.55], [-0.95, 0.75, 1.55], [0.95, 0.75, -1.5], [-0.95, 0.75, -1.5]];
AF.at = function (x, y, z) { const g = AF.grp; if (!g) return _afV.set(car.x, car.y + y, car.z); g.updateMatrixWorld(true); return g.localToWorld(_afV.set(x, y, z)); };
AF.burstAt = function (x, y, z, n, sp, col, big) { const p = AF.at(x, y, z), px = p.x, py = p.y, pz = p.z; for (let i = 0; i < n; i++) emit(Part.spark, px, py, pz, car.vx * 0.9 + (Math.random() - 0.5) * sp, car.vy * 0.9 + Math.random() * sp * 0.6, car.vz * 0.9 + (Math.random() - 0.5) * sp, 0.25 + Math.random() * 0.25, 0.3, 0.5, col[0], col[1], col[2], 1, 5);
  if (big) for (let i = 0; i < 3; i++) emit(Part.fire, px, py, pz, car.vx * 0.9, car.vy * 0.9, car.vz * 0.9, 0.08, 0.45, 1.2, col[0], col[1], col[2], 1, 0); };
AF.clank = function (pitch, vol) { if (!Snd.ok) return; const t = Snd.ctx.currentTime; Snd.tone(t, 520 * pitch, 0.16, 'square', 0.07 * vol, 2600, 0.001, Snd.sfx); Snd.tone(t + 0.015, 300 * pitch, 0.22, 'triangle', 0.09 * vol, 1800, 0.001, Snd.sfx); Snd.noiseHit(t, 0.05, 0.18 * vol, 1500, 9000, Snd.sfx); };
AF.servo = function (f0, f1, d) { if (!Snd.ok) return; const ctx = Snd.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); o.type = 'sawtooth'; fl.type = 'lowpass'; fl.frequency.value = 1400;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(fl); fl.connect(g); g.connect(Snd.sfx); o.start(t); o.stop(t + d + 0.05); };
AF.BEATS = [
  [0.01, (f) => { if (f) { if (Snd.ok) { AF.servo(90, 600, 0.5); Snd.noiseHit(Snd.ctx.currentTime, 0.5, 0.15, 2000, 8000, Snd.sfx); } } else AF.servo(600, 90, 0.4); }],
  [0.04, () => AF.servo(300, 120, 0.25)], [0.15, () => { AF.servo(500, 200, 0.2); AF.burstAt(0.5, 1.5, 2.3, 8, 3, [0.5, 0.8, 1]); AF.burstAt(-0.5, 1.5, 2.3, 8, 3, [0.5, 0.8, 1]); }],
  [0.12, (f) => { for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2; AF.burstAt(Math.cos(a) * 1.5, 1.6 + Math.sin(a) * 1.5, -0.2, 14, 6, [0.8, 0.5, 1], true); } if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.35, 0.4, 2500, 12000, Snd.sfx); Snd.tone(t, f ? 1400 : 700, 0.4, 'sawtooth', 0.05, 6000, 0.002, Snd.sfx); } Cam.shake = Math.max(Cam.shake, 0.5); }],
  [0.25, () => AF.servo(200, 70, 0.6)],
  ...[0, 1, 2, 3].map((q) => [0.42 + q * 0.05 + 0.03, () => { const i = [0, 1, 3, 2][q], W = AF_WP[i]; AF.burstAt(W[0], W[1], W[2], 18, 7, [0.35, 0.8, 1], true); AF.clank(1.3 - q * 0.08, 0.9); }]),
  [0.32, () => AF.servo(80, 240, 0.5)], [0.6, () => AF.clank(0.8, 1)],
  [0.65, () => { AF.clank(1.1, 0.8); AF.burstAt(0, 0.3, 2.5, 10, 4, [1, 0.9, 0.7]); }], [0.68, () => { AF.clank(0.95, 0.7); AF.burstAt(0.9, 0.5, 0, 6, 3, [1, 0.8, 0.5]); AF.burstAt(-0.9, 0.5, 0, 6, 3, [1, 0.8, 0.5]); }],
  ...[0, 1, 2, 3].map((i) => [0.5 + i * 0.04 + 0.2, () => { const W = AF_FW[i]; AF.clank(0.9 + i * 0.05, 1); AF.burstAt(W[0], W[1], W[2], 10, 4, [1, 0.85, 0.6]); }]),
  [0.62, () => { if (Snd.ok) Snd.hiss(); }], [0.8, () => { AF.clank(1.4, 0.6); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.4, 0.12, 3000, 0, Snd.sfx); }],
  [0.82, () => { AF.clank(0.75, 1); AF.burstAt(0, 0.6, -2.5, 8, 3, [1, 0.4, 0.6]); }], [0.72, () => AF.servo(150, 420, 0.4)], [0.91, () => { AF.clank(1.2, 1); AF.burstAt(0, 1.36, -2.3, 12, 4, [1, 0.9, 0.7]); }],
  [0.86, () => AF.servo(220, 880, 0.35)],
  [0.97, (f) => { for (const W of AF_WP) AF.burstAt(W[0], 0.2, W[2], 16, 6, [0.35, 0.8, 1], true); if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.6, 0.3, 200, 3000, Snd.sfx); (f ? [523, 784, 1046, 1568] : [784, 523, 392]).forEach((fq, j) => Snd.tone(t + j * 0.06, fq, 0.3, 'triangle', 0.05, 7000, 0.005, Snd.sfx)); } Cam.shake = Math.max(Cam.shake, 0.6); }]
];
AF.tfx = function (a, b, dt, list) {
  const fwd = b > a;
  for (const [at, fn] of (list || AF.BEATS)) if ((fwd && a < at && b >= at) || (!fwd && b < at && a >= at)) fn(fwd);
  /* energy arcs crackle over it while it changes */
  if (b > 0.02 && b < 0.98 && Math.random() < dt * 40) { const x = (Math.random() - 0.5) * 2.2, z = (Math.random() - 0.5) * 4.6, y = 0.3 + Math.random() * 1.4, p = AF.at(x, y, z);
    for (let i = 0; i < 4; i++) emit(Part.spark, p.x + (Math.random() - 0.5) * 0.4, p.y + (Math.random() - 0.5) * 0.4, p.z + (Math.random() - 0.5) * 0.4, car.vx * 0.9 + (Math.random() - 0.5) * 3, car.vy * 0.9 + (Math.random() - 0.5) * 3, car.vz * 0.9 + (Math.random() - 0.5) * 3, 0.12, 0.18, 0.2, 0.55, 0.8, 1, 1, 0); }
  if (Snd.ok && Math.random() < dt * 12) Snd.noiseHit(Snd.ctx.currentTime, 0.03, 0.05, 4000, 0, Snd.sfx);
};
AF.BEATS_B = [
  [0.01, (f) => AF.servo(f ? 90 : 500, f ? 500 : 90, 0.45)], [0.12, () => { AF.servo(600, 220, 0.4); AF.burstAt(0, 1.6, -0.2, 18, 5, [0.8, 0.5, 1]); }],
  [0.33, () => AF.clank(0.7, 1)], [0.55, () => { AF.clank(0.9, 0.9); AF.burstAt(0, 0.66, -0.75, 10, 3, [0.8, 0.5, 1]); }], [0.62, () => { AF.clank(1.1, 0.9); AF.burstAt(0, 0.5, 3.0, 10, 4, [1, 0.9, 0.7]); }],
  [0.68, () => { AF.clank(0.95, 0.8); AF.burstAt(0, 0.5, -2.7, 10, 4, [1, 0.9, 0.7]); }], [0.78, () => { if (Snd.ok) Snd.hiss(); }],
  ...[0, 1, 2].map((i) => [0.68 + i * 0.03 + 0.24, () => { AF.clank(1.2 + i * 0.1, 0.8); }]),
  [0.97, (f) => { if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.7, 0.35, 100, 2500, Snd.sfx); (f ? [392, 587, 784] : [784, 587, 392]).forEach((fq, j) => Snd.tone(t + j * 0.07, fq, 0.3, 'triangle', 0.05, 6000, 0.005, Snd.sfx)); } for (const sd of [-1, 1]) AF.burstAt(sd * 0.38, 0.35, -2.9, 14, 5, [0.4, 0.85, 1], true); }]
];
AF.BEATS_S = [
  [0.01, (f) => AF.servo(f ? 90 : 700, f ? 700 : 90, 0.5)], [0.15, () => { for (let q = 0; q < 5; q++) AF.burstAt(0, 1.6 - q * 0.1, -0.2, 8, 5, [0.5, 0.85, 1]); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.35, 0.35, 2500, 12000, Snd.sfx); }],
  [0.2, () => AF.servo(200, 600, 0.5)], [0.42, () => AF.clank(0.8, 1)], [0.6, () => { AF.clank(1.0, 0.9); AF.burstAt(0, 1.85, 0, 12, 4, [1, 0.9, 1]); }],
  [0.74, () => { AF.clank(1.25, 0.8); AF.burstAt(0, 2.2, 0, 8, 3, [0.5, 0.85, 1]); }], [0.8, () => { AF.clank(1.1, 0.9); AF.burstAt(0.32, 1.9, 0, 6, 3, [1, 0.9, 1]); AF.burstAt(-0.32, 1.9, 0, 6, 3, [1, 0.9, 1]); }],
  [0.9, () => { if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.tone(t, 880, 0.25, 'sine', 0.06, 8000, 0.005, Snd.sfx); Snd.tone(t + 0.08, 1320, 0.3, 'sine', 0.05, 8000, 0.005, Snd.sfx); } AF.burstAt(0, 2.25, 0.15, 10, 3, [0.4, 0.9, 1], true); }],
  [0.97, (f) => { if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.5, 0.25, 200, 4000, Snd.sfx); (f ? [523, 659, 988, 1318] : [988, 659, 523]).forEach((fq, j) => Snd.tone(t + j * 0.06, fq, 0.3, 'triangle', 0.05, 7000, 0.005, Snd.sfx)); } AF.burstAt(0, 0.5, 0, 20, 6, [0.4, 0.85, 1], true); Cam.shake = Math.max(Cam.shake, 0.5); }]
];
AF.BEATS_MK = [
  [0.01, (f) => AF.servo(f ? 80 : 400, f ? 400 : 80, 0.5)], [0.12, () => { AF.servo(500, 200, 0.4); AF.burstAt(0, 1.6, -0.2, 14, 5, [0.8, 0.5, 1]); }], [0.3, () => AF.servo(90, 300, 0.7)],
  [0.45, () => { AF.clank(0.7, 1); AF.burstAt(0, 2.85, 0, 10, 4, [0.5, 0.85, 1]); }], [0.62, () => { AF.clank(0.85, 1); AF.burstAt(0, 3.5, 0.5, 10, 3, [1, 0.9, 1]); }],
  [0.7, () => AF.servo(120, 60, 0.5)], [0.86, () => { AF.clank(0.6, 1); AF.burstAt(0.62, 0.2, 0, 12, 4, [0.7, 0.65, 0.6]); }], [0.91, () => { AF.clank(0.6, 1); AF.burstAt(-0.62, 0.2, 0, 12, 4, [0.7, 0.65, 0.6]); Cam.shake = Math.max(Cam.shake, 0.6); }],
  [0.9, () => AF.clank(1.3, 0.7)], [0.94, () => AF.clank(1.3, 0.7)],
  [0.98, (f) => { if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.5, 0.4, 0, 500, Snd.sfx); (f ? [262, 392, 523] : [523, 392, 262]).forEach((fq, j) => Snd.tone(t + j * 0.07, fq, 0.3, 'sawtooth', 0.05, 3000, 0.005, Snd.sfx)); } }]
];
AF.BEATS_HB = [
  [0.01, (f) => AF.servo(f ? 120 : 600, f ? 600 : 120, 0.4)], [0.12, () => { AF.servo(700, 300, 0.3); AF.burstAt(0, 1.6, -0.2, 14, 5, [0.8, 0.5, 1]); }],
  [0.55, () => { AF.clank(1.2, 0.8); AF.burstAt(0, 0.62, 1.25, 10, 4, [0.4, 0.85, 1]); }], [0.61, () => { AF.clank(1.1, 0.8); AF.burstAt(0, 0.62, -1.25, 10, 4, [0.4, 0.85, 1]); }],
  [0.8, () => AF.clank(1.4, 0.6)], [0.95, (f) => { if (Snd.ok) { const t = Snd.ctx.currentTime; (f ? [659, 988, 1318] : [988, 659]).forEach((fq, j) => Snd.tone(t + j * 0.05, fq, 0.2, 'triangle', 0.05, 7000, 0.005, Snd.sfx)); } }]
];
AF.HY = { Tmax: 1.7, mu: 1.2, cd: 0.5, cl: 1.5, fd: 0.7 };
/* the tune for the hypercar (AF.HY) and the hover-bike (AF.HB): taken from the car's own numbers and scaled; put back when it changes form */
AF.hyPhys = function () {
  const set = !AF.mine() ? null : AF.hy ? AF.HY : AF.hb ? AF.HB : null;
  if (AF.hyB && set !== AF.hySet) {
    if (AF.mine() && tune.Tmax === AF.hyMark) { tune.Tmax = AF.hyB.Tmax; tune.mu = AF.hyB.mu; tune.cd = AF.hyB.cd; tune.cl = AF.hyB.cl; }
    if (AF.mine() && CARP.fd === AF.hyFd) CARP.fd = AF.hyB.fd; AF.hyB = null; AF.hySet = null;
  }
  if (set && (!AF.hyB || tune.Tmax !== AF.hyMark)) {   /* first time, or the tune was rebuilt underneath (an upgrade, the garage): take the new numbers as the base */
    const fd = AF.hyB && CARP.fd === AF.hyFd ? AF.hyB.fd : CARP.fd;
    AF.hyB = { Tmax: tune.Tmax, mu: tune.mu, cd: tune.cd, cl: tune.cl || 0, fd }; AF.hySet = set;
    tune.Tmax = AF.hyB.Tmax * set.Tmax; tune.mu = AF.hyB.mu * set.mu; tune.cd = AF.hyB.cd * set.cd; tune.cl = Math.max(0.5, AF.hyB.cl) * set.cl; CARP.fd = fd * set.fd; AF.hyMark = tune.Tmax; AF.hyFd = CARP.fd;
  }
};
AF.setDown = function () { AF.mode = 'down'; UI.toast('Setting down · X to keep flying', 'info'); if (Snd.ok) Snd.whoosh(); };
AF.touch = function (c) {
  AF.mode = 'car'; AF.fly = false; c.air = false; c.vy = c.vyPrev = 0; c.pitch = c.roll = 0; c.w = 0; c.airT = 0;
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw); c.speed = c.vx * s + c.vz * co; if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.4, 0.3, 0, 900, Snd.sfx);
};
/* the Brood's words for the Anomaly's forms, in its messages and hints */
AF.BW = [[/SUPER ?SUIT/gi, 'JELLYFISH'], [/HYPERCAR/gi, 'EEL'], [/SUBMARINE|\bSUB\b/g, 'ANGLERFISH'], [/HOVER-BIKE|HOVERBIKE/gi, 'SQUID'], [/\bMECH\b/g, 'CRAB'], [/\bSPIDER\b/g, 'OCTOPUS'], [/\bBALL\b/g, 'PUFFERFISH'], [/\bJET\b/g, 'MANTA'], [/The Anomaly/g, 'The Brood'], [/ · force field [^·]*/gi, ''], [/shoulder cannons|cannons|arm blaster|turret/gi, 'goo spit'], [/bolts/gi, 'goo']];
AF.bw = (txt) => { let t = String(txt); for (const [re, w] of AF.BW) t = t.replace(re, w); return t; };
AF.pick = function (n) {
  if (AF.brood() && BR.busy()) return;
  if (AF.brood() && !AF.pickWrap) { AF.pickWrap = true; const t0 = UI.toast; UI.toast = (m, k) => t0(AF.bw(m), k); try { return AF.pick(n); } finally { UI.toast = t0; AF.pickWrap = false; } }
  const c = car;
  if (n === 1) {   /* back to The Anomaly itself */
    if (AF.hy) AF.shift(false); else if (AF.fly) { if (AF.mode !== 'down') AF.setDown(); } else if (AF.su) { if (!AF.suDown) AF.suitKey(); }
    else if (AF.mk) AF.mechKey();
    else if (AF.hb) AF.bikeKey();
    else if (AF.spi) AF.spiderKey();
    else if (AF.bl) AF.ballKey();
    else if (AF.sb) UI.toast('Surface (4) and drive ashore to be a car again', 'info'); else if (AF.bt) AF.boatKey(); else UI.toast('Already The Anomaly', 'info'); return;
  }
  if (n === 2) { if (AF.hy) return; if (AF.mk) AF.mk = false; AF.hb = false; AF.spi = false; AF.bl = false; if (AF.bt || AF.sb || AF.su || AF.fly) { UI.toast('Get back on the road first (1)', 'info'); return; } AF.shift(true); AF.hintT = 8; return; }
  if (n === 3) { if (AF.fly) return; AF.mk = false; AF.hb = false; AF.spi = false; AF.bl = false; if (AF.su) { AF.su = false; AF.suDown = false; } if (AF.hy) AF.shift(false, true); AF.bt = false; AF.sb = false; AF.takeOff(); return; }
  if (n === 4 || n === 5) { if (AF.bl) { AF.bl = false; } }
  if (n === 4) { if (AF.sb) { AF.subToBoat(); return; } if (AF.bt) return; if (AF.su || AF.fly) { UI.toast('Come down onto the water first', 'info'); return; } AF.boatKey(); return; }
  if (n === 5) { if (AF.sb) { AF.subToBoat(); return; } AF.subKey(); return; }
  if (n === 6) { if (AF.su) return; AF.sb = false; AF.mk = false; AF.hb = false; AF.spi = false; AF.bl = false; AF.suitKey(); return; }
  if (n === 7) { AF.hb = false; AF.spi = false; AF.bl = false; AF.mechKey(); return; }
  if (n === 8) { AF.spi = false; AF.bl = false; AF.bikeKey(); return; }
  if (n === 9) { AF.bl = false; AF.spiderKey(); return; }
  if (n === 0) { AF.ballKey(); return; }
  void c;
};
AF.land = function () { AF.mode = 'car'; AF.fly = false; AF.k = 0; AF.spd = 0; AF.vv = 0; AF.bank = 0; AF.fp = 0; AF.su = false; AF.suDown = false; AF.ss = 0; AF.bt = false; AF.bh = 0; AF.blift = 0; AF.bv = 0; AF.sb = false; AF.sbh = 0; AF.sv = 0; AF.sp = 0; AF.sbUp = false; AF.underFog(false); AF.mk = false; AF.mkh = 0; AF.mv = 0; AF.stompT = 0; AF.stompK = 0; AF.hb = false; AF.hbh = 0; AF.hbLean = 0; AF.spi = false; AF.sph = 0; AF.spMode = 'ground'; AF.spW = null; AF.bl = false; AF.blh = 0; AF.blVy = 0; };
AF.floor = function (x, z) { groundAt(x, z, _afG); return Math.max(_afG.h, 0.25); };
AF.wet = (x, z) => terrainHeight(x, z) < 0.2 && _afG.h < 0.3;

/* ---------- the flight model: one physics sub-step, in place of the car's ---------- */
AF.sub = function (c, h) {
  const K = Keys, sp0 = AF.spd, SU = AF.su, landing = SU ? AF.suDown : AF.mode === 'down';
  let th = (K.KeyW || K.ArrowUp) ? 1 : 0, br = (K.KeyS || K.ArrowDown) ? 1 : 0, up = K.Space ? 1 : 0, dn = (K.KeyZ || K.ControlLeft) ? 1 : 0;
  let st = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0) + TouchIn.l - TouchIn.r; st = clamp(st, -1, 1);
  th = Math.max(th, TouchIn.gas); br = Math.max(br, TouchIn.brk); up = Math.max(up, TouchIn.hand); const boost = !!(K.ShiftLeft || K.ShiftRight || TouchIn.nit);
  /* speed: thrust up to cruise (or boost), brakes, and a little drag so it glides */
  const vmax = SU ? (boost ? AFC.SU_BOOST : AFC.SU_VMAX) : boost ? AFC.BOOST : AFC.VMAX, acc = SU ? AFC.SU_ACC : AFC.ACC;
  if (landing) AF.spd = Math.max(0, AF.spd - Math.max(14, AF.spd * 0.5) * h);
  else if (th) AF.spd = AF.spd < vmax ? Math.min(vmax, AF.spd + acc * (boost ? 1.8 : 1) * h) : Math.max(vmax, AF.spd - 30 * h);
  else if (br) AF.spd = Math.max(0, AF.spd - AFC.BRK * h);
  else AF.spd = Math.max(0, AF.spd - (SU ? 12 + AF.spd * 0.35 : 3 + AF.spd * 0.02) * h);   /* the suit slows to a hover when you let go */
  const sp = AF.spd, fast = clamp(sp / 45, 0, 1);
  /* turning: it banks into the turn; slow or hovering, it turns on the spot */
  AF.bank += (st * (0.25 + 0.65 * fast) - AF.bank) * Math.min(1, h * 4); c.yaw += st * lerp(1.7, 0.8, fast) * h;
  /* climbing and diving: the nose follows Space / Z and levels itself when you let go */
  const want = landing ? -0.22 : up ? AFC.CLIMB : dn ? AFC.DIVE : 0; AF.fp += (want * fast - AF.fp) * Math.min(1, h * 2.2);
  /* the lift: it holds its height on its own; slow, Space and Z take it straight up or down */
  const vvT = landing ? -6 - 4 * (1 - fast) : (up - dn) * (SU ? AFC.SU_HOVER : AFC.HOVER) * (1 - fast) + (!SU && AF.mode === 'up' ? 9 * (1 - AF.k) : 0) + 0; AF.vv += (vvT - AF.vv) * Math.min(1, h * 3);
  const cp = Math.cos(AF.fp);
  c.vx = Math.sin(c.yaw) * cp * sp; c.vz = Math.cos(c.yaw) * cp * sp; c.vy = Math.sin(AF.fp) * sp + AF.vv;
  c.x += c.vx * h; c.z += c.vz * h; c.y = Math.min(2400, c.y + c.vy * h);
  /* the ground: a gentle touch sets it down; flown into it, it bounces and the shield (or the car) takes it */
  const gh = AF.floor(c.x, c.z);
  if (c.y <= gh) {
    const imp = -c.vy; c.y = gh;
    if (landing && SU) { AF.suitLand(c); AF.post(c, th, br); return; }
    if (landing) { if (!AF.wet(c.x, c.z)) { AF.touch(c); AF.post(c, th, br); return; } AF.vv = 2; if ((AF.wetT || 0) < App.time) { AF.wetT = App.time + 4; UI.toast('Not on the water · find land to set down', 'bad'); } }
    else { const lim = SU ? 14 : 6; if (imp > lim) c.landImpact = Math.max(c.landImpact || 0, imp); AF.fp = Math.max(-AF.fp * 0.3, SU ? 0 : 0.05); AF.vv = Math.max(AF.vv, 0); if (imp > lim) AF.spd *= 0.75; }
  }
  /* walls, trees and buildings: the car's own collisions push it out and slow it */
  c.w = 0; const cf = c.crashFlag; collideStatic(c, CARP); c.w = 0;
  if (c.crashFlag > cf) AF.spd = Math.min(AF.spd, Math.hypot(c.vx, c.vz) / Math.max(0.3, cp));
  AF.post(c, th, br); void sp0;
};
AF.post = function (c, th, br) {
  const fl = AF.fly || AF.su; c.speed = fl ? AF.spd : AF.bt ? AF.bv : AF.sb ? AF.sv : AF.mk ? AF.mv : AF.spi ? AF.spV : AF.bl ? Math.hypot(c.vx, c.vz) : c.speed; c.pitch = AF.fly ? AF.fp * 0.85 : AF.su ? AF.fp * 0.3 : AF.sb ? AF.sp : c.pitch; c.roll = AF.fly ? -AF.bank : AF.bt || AF.su || AF.sb || AF.spi ? c.roll : 0; c.air = fl; c.airT = 0; c.axL = c.ayL = 0; c.thr = th; c.brk = br;
  c.nitroUse = false; c.drifting = false; c.slip = 0; c.driftAng = 0; c.braking = false; c.gear = Math.min(6, 1 + Math.floor(c.speed / 20)); c.rpm = 2200 + (c.speed % 20) * 220; c.surf.water = false; c.vyPrev = c.vy; c.steer = c.delta = 0;
};

/* ---------- each frame ---------- */
AF.update = function (dt) {
  Orbit.tick(dt); AF.song(dt);   /* the climb to space and the re-entry glow (15_secretorb.js) */
  const mine = AF.mine() && !Foot.on && !Fly.on && !Boat.on;
  if ((AF.fly || AF.su || AF.bt || AF.sb || AF.mk || AF.spi || AF.bl) && (!mine || car.wrecked > 0 || !AF.free())) AF.land();
  AF.stepBurning(dt);
  if (!AF.mine()) { AF.hy = false; AF.hh = 0; AF.hyB = null; AF.fpHud(false); AF.was = false; AF.k = 0; AF.stepBolts(dt); AF.stepShards(dt); AF.hud(false); return; }
  /* the forms change one at a time: the one being left runs back to nothing (twice as fast when another is waiting) before the next one starts */
  const blend = (cur, on, others, T) => approach(cur, on && others <= 0 ? 1 : 0, dt / (on ? T : others > 0 || AF.hy || AF.bt || AF.su || AF.sb || AF.mk || AF.hb || AF.spi || AF.bl ? T * 0.5 : T));
  const hh0 = AF.hh, bh0 = AF.bh, ss0 = AF.ss;
  const sbh0 = AF.sbh, mkh0 = AF.mkh, hbh0 = AF.hbh, sph0 = AF.sph, blh0 = AF.blh, oth = (x) => Math.max(...[AF.hh, AF.bh, AF.ss, AF.sbh, AF.mkh, AF.hbh, AF.sph, AF.blh].filter((q, i) => i !== x));   /* the most any other form is showing */
  AF.hh = blend(AF.hh, AF.hy, oth(0), AF.bT(AF.TF)); AF.bh = blend(AF.bh, AF.bt, oth(1), AF.bT(AF.TB)); AF.ss = blend(AF.ss, AF.su, oth(2), AF.bT(AF.TS)); AF.sbh = blend(AF.sbh, AF.sb, oth(3), AF.bT(AF.TSB)); AF.mkh = blend(AF.mkh, AF.mk, oth(4), AF.bT(AF.TMK)); AF.hbh = blend(AF.hbh, AF.hb, oth(5), AF.bT(AF.THB)); AF.sph = blend(AF.sph, AF.spi, oth(6), AF.bT(AF.TSP)); AF.blh = blend(AF.blh, AF.bl, oth(7), AF.bT(AF.TBL));
  AF.hyPhys(); if (AF.hh !== hh0) AF.tfx(hh0, AF.hh, dt); if (AF.bh !== bh0) AF.tfx(bh0, AF.bh, dt, AF.BEATS_B); if (AF.ss !== ss0) AF.tfx(ss0, AF.ss, dt, AF.BEATS_S); if (AF.sbh !== sbh0) AF.tfx(sbh0, AF.sbh, dt, AF.BEATS_B); if (AF.mkh !== mkh0) AF.tfx(mkh0, AF.mkh, dt, AF.BEATS_MK); if (AF.hbh !== hbh0) AF.tfx(hbh0, AF.hbh, dt, AF.BEATS_HB); if (AF.sph !== sph0) AF.tfx(sph0, AF.sph, dt, AF.BEATS_MK); if (AF.blh !== blh0) AF.tfx(blh0, AF.blh, dt, AF.BEATS_HB);
  /* into the sea in car form: it turns into the boat by itself */
  if (mine && AF.mode === 'car' && !AF.su && !AF.bt && !AF.sb && !AF.mk && !AF.spi && !AF.bl && AF.free() && car.surf.water && car.wrecked <= 0) AF.setBoat(true, true);
  if (AF.mk) AF.mechFx(dt);
  if (AF.hb) AF.bikeFx(dt); else AF.hbLean *= 0.8;
  AF.spiderPose(dt); AF.ballPose(dt);
  if (AF.sb) AF.subFx(dt); else if (Snd.ok && AF.sbh > 0) Snd.loopSet('afsub', 40, 0, 'sine', 400);
  if (AF.bt) AF.boatFx(dt); else if (Snd.ok && AF.bh > 0) Snd.loopSet('afboat', 50, 0, 'sawtooth', 500);
  if (AF.su) AF.suitFx(dt); else if (Snd.ok && AF.ss > 0) Snd.loopSet('afsuit', 60, 0, 'triangle', 900);
  AF.armUp = approach(AF.armUp, App.time < AF.armT ? 1 : 0, dt * 5); AF.heat = Math.max(0, AF.heat - dt * 0.35);
  AF.fpHud(mine && AF.su && Cam.view === 0 && AF.ss > 0.5);
  /* the wings and halo: out while flying, in while setting down */
  AF.k = approach(AF.k, AF.mode === 'up' || AF.mode === 'fly' ? 1 : 0, dt / (AF.brood() ? 3.0 : AFC.MORPH)); if (AF.mode === 'up' && AF.k >= 1) AF.mode = 'fly';
  if (AF.fly) AF.jetFx(dt); else if (Snd.ok && AF.k > 0) Snd.loopSet('afjet', 60, 0, 'sawtooth', 600);
  /* the shield: anything that got past it this frame (gunfire, shells) it takes instead */
  if (AF.brood()) {   /* the Brood has no force field: it's just tough, taking about a third of any hit */
    AF.shOn = false; AF.sh = 0; AF.regenT = 1e9; if (AF.was && !Foot.on && car.health < AF.hp0 - 0.01 && car.wrecked <= 0 && !devOn('god')) { car.health += (AF.hp0 - car.health) * AF.TOUGH; AF.soaked = (AF.soaked || 0) + 1; } }
  else {
  if (AF.was && AF.up() && car.health < AF.hp0 - 0.01 && car.wrecked <= 0 && !devOn('god')) { const d = AF.hp0 - car.health; car.health = AF.hp0; AF.damage(d * 1.4, null); }
  if (AF.was && !AF.shOn && !Foot.on && car.health < AF.hp0 - 0.01 && car.wrecked <= 0 && !devOn('god')) car.health -= (AF.hp0 - car.health) * (AFC.WEAK - 1);   /* shattered: every hit does more */
  if (!AF.shOn) { AF.regenT -= dt; if (AF.regenT <= 0) AF.restore('Force field rebuilt'); }
  if (GAR.ok && GAR.inside && (!AF.shOn || AF.sh < AFC.SH)) AF.restore('Force field repaired');
  }
  AF.flash = Math.max(0, AF.flash - dt * 1.6); AF.grow = Math.min(1, AF.grow + dt * 1.8); AF.hintT = Math.max(0, AF.hintT - dt);
  if (!AF.was) { AF.was = true; AF.hintT = 10; }
  AF.aim(dt); AF.rel = Math.max(0, AF.rel - dt); if ((Keys.KeyB || AF.mouse) && AF.rel <= 0 && !Foot.on && !Fly.on && !Boat.on && AF.free() && App.mode === 'play') AF.fire();
  AF.stepBolts(dt); AF.stepShards(dt); AF.shieldLook(dt); AF.hud(!Foot.on && !Fly.on && !Boat.on && !AF.brood());
  AF.hp0 = car.health;
};
/* ---------- the boat: N on the water, or by itself when you drive into the sea; drive onto land and it's a car again ---------- */
AF.TB = 2.0; AF.TS = 2.4;
AF.boatKey = function () {
  if (AF.bt) { const g = AF.floor(car.x, car.z); if (_afG.h > -0.4) { AF.ashore(car); return; } UI.toast('Still on the water: drive onto land (or J for the suit)', 'info'); void g; return; }
  AF.floor(car.x, car.z); if (!(_afG.h < -0.4 || car.surf.water)) { UI.toast('Drive into the water first: it turns into the boat by itself', 'info'); return; }
  AF.setBoat(true);
};
AF.setBoat = function (on, auto) {
  const c = car; AF.bt = on; if (!on) return; if (AF.hy) AF.shift(false, true); if (AF.su) { AF.su = false; AF.suDown = false; }
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw); AF.bv = clamp(c.vx * s + c.vz * co, -6, AFC.B_BOOST); AF.blift = 0; c.air = false; c.vy = c.vyPrev = 0; c.waterT = 0; c.splashed = false; AF.hintT = 10;
  UI.toast(auto ? 'Into the water: BOAT · W throttle · A/D steer · Shift boost · it rises on its foils at speed' : 'BOAT · W throttle · A/D steer · Shift boost', 'good');
  for (let i = 0; i < 40; i++) emit(Part.smoke, c.x + (Math.random() - 0.5) * 3, 0.3, c.z + (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, 3 + Math.random() * 5, (Math.random() - 0.5) * 5, 1.2, 0.9, 2.2, 0.93, 0.96, 1, 0.85, 9);
  if (Snd.ok) Snd.splash();
};
AF.ashore = function (c) {
  AF.bt = false; groundAt(c.x, c.z, _afG); c.y = Math.max(c.y, _afG.h); c.air = false; c.vy = c.vyPrev = 0; c.pitch = c.roll = 0; c.w = 0; c.speed = AF.bv; AF.blift = 0;
  UI.toast('Ashore: back to The Anomaly', 'info'); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.4, 0.3, 0, 1500, Snd.sfx);
};
/* one physics sub-step on the water: thrust, drag, a heading the hull follows (firmly once it's up on the foils), the foils lifting it as it speeds up, bobbing at rest */
AF.boatSub = function (c, h) {
  const K = Keys; let th = (K.KeyW || K.ArrowUp) ? 1 : 0, br = (K.KeyS || K.ArrowDown) ? 1 : 0, st = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0) + TouchIn.l - TouchIn.r;
  th = Math.max(th, TouchIn.gas); br = Math.max(br, TouchIn.brk); st = clamp(st, -1, 1); const boost = !!(K.ShiftLeft || K.ShiftRight || TouchIn.nit), vmax = boost ? AFC.B_BOOST : AFC.B_VMAX, ready = AF.bh > 0.85;
  if (th && ready) AF.bv = AF.bv < vmax ? Math.min(vmax, AF.bv + AFC.B_ACC * (boost ? 1.6 : 1) * (AF.bv < 0 ? 2 : 1) * h) : Math.max(vmax, AF.bv - 12 * h);
  else if (br && ready) AF.bv = Math.max(-7, AF.bv - (AF.bv > 0 ? 20 : 4) * h);
  else AF.bv -= Math.sign(AF.bv) * Math.min(Math.abs(AF.bv), (3 + Math.abs(AF.bv) * 0.15) * h);
  const v = AF.bv, av = Math.abs(v), fast = clamp(av / 40, 0, 1);
  AF.blift += (clamp((av - 12) / 18, 0, 1) * (ready ? 1 : 0) - AF.blift) * Math.min(1, h * 1.6);
  c.yaw += st * lerp(0.9, 0.55, fast) * clamp(av / 5, 0.15, 1) * Math.sign(v || 1) * h;
  /* the hull's velocity swings round to its heading: slowly in the water, quickly up on the foils */
  const fx = Math.sin(c.yaw) * v, fz = Math.cos(c.yaw) * v, kk = Math.min(1, h * (1.4 + 3.5 * AF.blift)); c.vx += (fx - c.vx) * kk; c.vz += (fz - c.vz) * kk;
  c.x += c.vx * h; c.z += c.vz * h;
  const tt = App.time; c.y = AF.blift * 0.95 + Math.sin(tt * 1.7 + c.x * 0.05) * 0.06 * (1 - AF.blift); c.vy = 0;
  c.pitch += ((th && ready ? 0.07 : 0) * (1 - AF.blift) - 0.03 * AF.blift + Math.sin(tt * 1.3 + c.z * 0.04) * 0.02 * (1 - AF.blift) - c.pitch) * Math.min(1, h * 3);
  c.roll += (-st * (0.08 + 0.12 * AF.blift) * fast + Math.sin(tt * 1.1 + c.x * 0.03) * 0.025 * (1 - AF.blift) - c.roll) * Math.min(1, h * 3);
  /* piers, rocks, cliffs */
  c.w = 0; const cf = c.crashFlag; collideStatic(c, CARP); c.w = 0;
  if (c.crashFlag > cf) AF.bv = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw);
  /* the shore: shallow water or land under the bow and it turns back into a car and drives up the beach */
  /* the shore. A shelving beach (land under the bow, shallows under the hull): it turns back into a car and drives up it. A cliff or a sea wall (land under
     the bow, deep water under the hull): it bumps off */
  const dv = Math.sign(v || 1); groundAt(c.x + Math.sin(c.yaw) * 2.2 * dv, c.z + Math.cos(c.yaw) * 2.2 * dv, _afG); const hb = _afG.h; groundAt(c.x, c.z, _afG); const hc = _afG.h;
  if (hb > -0.25 && AF.bh > 0.5) { if (hc > -1.2 && hb - hc < 2.5) { AF.ashore(c); AF.post(c, th, br); return; }
    if (av > 1) { if (av > 8) c.crashFlag = Math.max(c.crashFlag, av * 0.5); c.cx = c.x + Math.sin(c.yaw) * 2.6 * dv; c.cz = c.z + Math.cos(c.yaw) * 2.6 * dv; }
    c.x -= Math.sin(c.yaw) * dv * 0.4; c.z -= Math.cos(c.yaw) * dv * 0.4; AF.bv = -AF.bv * 0.25; c.vx = Math.sin(c.yaw) * AF.bv; c.vz = Math.cos(c.yaw) * AF.bv; }
  AF.post(c, th, br); c.gear = 1 + Math.min(5, Math.floor(av / 14)); c.rpm = 2000 + (av % 14) * 400;
};
/* spray off the bow, a rooster tail behind the jets, foam in the wake; the engine */
AF.boatFx = function (dt) {
  const c = car, s = Math.sin(c.yaw), co = Math.cos(c.yaw), v = Math.abs(AF.bv), n = Math.min(4, Math.floor(v / 10) + (v > 2 ? 1 : 0));
  for (let i = 0; i < n; i++) { if (Math.random() > dt * 30) continue;
    emit(Part.smoke, c.x - s * 2.9 + (Math.random() - 0.5) * 0.6, 0.15, c.z - co * 2.9 + (Math.random() - 0.5) * 0.6, -s * v * 0.15 + (Math.random() - 0.5) * 2, 1.5 + v * 0.08 * Math.random(), -co * v * 0.15 + (Math.random() - 0.5) * 2, 0.9 + Math.random() * 0.6, 0.5 + v * 0.01, 2 + v * 0.03, 0.94, 0.97, 1, 0.75, 6);
    for (const sd of [-1, 1]) emit(Part.smoke, c.x + s * (AF.blift > 0.5 ? 1.5 : 2.4) + co * sd * 0.8, 0.12, c.z + co * (AF.blift > 0.5 ? 1.5 : 2.4) - s * sd * 0.8, co * sd * (1 + v * 0.06) - s * 0.5, 0.8 + Math.random() * (1 + v * 0.04), -s * sd * (1 + v * 0.06) - co * 0.5, 0.6, 0.35, 1.2, 0.94, 0.97, 1, 0.6, 5); }
  if (v > 1 && Math.random() < dt * 18) emit(Part.smoke, c.x - s * 3.5, 0.05, c.z - co * 3.5, (Math.random() - 0.5) * 0.5, 0.05, (Math.random() - 0.5) * 0.5, 4, 1.2, 4, 0.9, 0.95, 0.98, 0.4, 0);
  if (Snd.ok) Snd.loopSet('afboat', 55 + v * 2.2, 0.04 + Math.min(0.05, v * 0.0008), 'sawtooth', 500 + v * 25);
};
/* ---------- the submarine: 5 on the water (or from the boat); Space up, Z down; 4 or 5 again surfaces into the boat ----------
   It runs under the sea in three dimensions: W/S thrust, A/D turn, Space/Z climb and dive (the nose follows), Shift boosts. The sea floor stops it (a hard
   hit cracks the force field), the surface caps it. Under water the light turns blue-green and thickens with depth, as in the dive (08_dive.js), and the
   dive's six wrecks are there with their chests and pearls: nose into one to take it. */
AF.TSB = 2.2; AF.SB_VMAX = 20; AF.SB_BOOST = 30;
AF.subKey = function () {
  const c = car; AF.floor(c.x, c.z); if (!(_afG.h < -2.5 || ((AF.bt || c.surf.water) && terrainHeight(c.x, c.z) < -2.5))) { UI.toast(AF.bt ? 'Too shallow here to dive' : 'Into the sea first (deeper than a few metres)', 'info'); return; }
  if (AF.hy) AF.shift(false, true); if (AF.su) { AF.su = false; AF.suDown = false; }
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw); AF.sv = clamp((AF.bt ? AF.bv : c.vx * s + c.vz * co) * 0.5, -4, AF.SB_VMAX); AF.bt = false; AF.blift = 0; AF.sb = true; AF.sbUp = false; AF.sp = 0; AF.hintT = 12;
  c.air = false; c.vy = c.vyPrev = 0; c.waterT = 0; UI.toast('SUBMARINE · W thrust · A/D turn · Space up · Z dive · Shift boost · 4 surfaces', 'good');
  Dive.buoys();
};
AF.subToBoat = function () { if (car.y > -1.0) { AF.sb = false; AF.setBoat(true); return; } AF.sbUp = true; UI.toast('Surfacing…', 'info'); };
AF.subSub = function (c, h) {
  const K = Keys; let th = (K.KeyW || K.ArrowUp) ? 1 : 0, br = (K.KeyS || K.ArrowDown) ? 1 : 0, st = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0) + TouchIn.l - TouchIn.r, up = K.Space ? 1 : 0, dn = (K.KeyZ || K.ControlLeft) ? 1 : 0;
  th = Math.max(th, TouchIn.gas); br = Math.max(br, TouchIn.brk); up = Math.max(up, TouchIn.hand); st = clamp(st, -1, 1); const boost = !!(K.ShiftLeft || K.ShiftRight || TouchIn.nit), vmax = boost ? AF.SB_BOOST : AF.SB_VMAX, ready = AF.sbh > 0.85;
  if (AF.sbUp) { up = 1; dn = 0; }
  if (th && ready) AF.sv = Math.min(vmax, AF.sv + 6 * (boost ? 1.5 : 1) * h); else if (br && ready) AF.sv = Math.max(-5, AF.sv - 9 * h); else AF.sv -= Math.sign(AF.sv) * Math.min(Math.abs(AF.sv), (1 + Math.abs(AF.sv) * 0.12) * h);
  const v = AF.sv, av = Math.abs(v), surf = -0.55; c.yaw += st * (0.7 - 0.25 * clamp(av / 20, 0, 1)) * Math.min(1, 0.3 + av / 6) * h * (v < 0 ? -1 : 1);
  /* the nose follows Space / Z; slow, they work the ballast and it rises or sinks straight */
  AF.sp += (((up - dn) * 0.42 * clamp(av / 6, 0, 1)) - AF.sp) * Math.min(1, h * 1.8);
  const cp = Math.cos(AF.sp); c.vx = Math.sin(c.yaw) * cp * v; c.vz = Math.cos(c.yaw) * cp * v; c.vy = Math.sin(AF.sp) * v + (up - dn) * 2.6 * (1 - clamp(av / 8, 0, 1)) + (c.y > surf - 0.6 && !dn ? 0.4 : 0);
  if (!ready) c.vy = Math.min(c.vy, 0) - (c.y > surf - 1.5 ? 1.2 : 0);
  c.x += c.vx * h; c.z += c.vz * h; c.y = Math.min(surf, c.y + c.vy * h);
  if (AF.sbUp && c.y >= surf - 0.05) { AF.sbUp = false; AF.sb = false; AF.setBoat(true); AF.post(c, th, br); return; }
  /* the sea floor: it slides along it; a fast nose-in is a crash */
  groundAt(c.x, c.z, _afG); const fl = _afG.h + 0.42; if (c.y < fl) { const imp = -c.vy; c.y = fl; if (imp > 5) { c.landImpact = Math.max(c.landImpact || 0, imp * 1.6); } if (AF.sp < 0) AF.sp *= 0.3; }
  /* the shore at the surface: a beach ahead and it comes ashore as a car; under water, land ahead is a wall */
  const dv = Math.sign(v || 1); groundAt(c.x + Math.sin(c.yaw) * 3.2 * dv, c.z + Math.cos(c.yaw) * 3.2 * dv, _afG); const hb = _afG.h;
  if (hb > c.y - 0.2) { if (c.y > surf - 0.3 && hb > -0.25 && terrainHeight(c.x, c.z) > -1.5) { AF.sb = false; AF.bv = v; AF.ashore(c); AF.post(c, th, br); return; }
    if (av > 6) { c.crashFlag = Math.max(c.crashFlag, av * 0.6); c.cx = c.x + Math.sin(c.yaw) * 3 * dv; c.cz = c.z + Math.cos(c.yaw) * 3 * dv; } c.x -= Math.sin(c.yaw) * dv * 0.5; c.z -= Math.cos(c.yaw) * dv * 0.5; AF.sv = -v * 0.2; }
  c.w = 0; const cf = c.crashFlag; collideStatic(c, CARP); c.w = 0; if (c.crashFlag > cf) AF.sv = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw);
  c.roll += (-st * 0.12 * clamp(av / 12, 0, 1) - c.roll) * Math.min(1, h * 3); if (c.y > surf - 0.2) c.roll += Math.sin(App.time * 1.4 + c.x * 0.05) * 0.002;
  AF.post(c, th, br); c.air = false; c.gear = 1 + Math.min(5, Math.floor(av / 5)); c.rpm = 1500 + av * 150;
};
/* bubbles off the propeller, a wake at the surface; the hum; the wrecks and their treasure */
AF.subFx = function (dt) {
  const c = car, s = Math.sin(c.yaw), co = Math.cos(c.yaw), v = Math.abs(AF.sv), deep = c.y < -1.4;
  if (Math.random() < dt * (6 + v * 2)) { const px = c.x - s * 3.4, pz = c.z - co * 3.4, py = c.y + 0.55; if (deep) emit(Part.smoke, px + (Math.random() - 0.5) * 0.5, py + (Math.random() - 0.5) * 0.5, pz + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.4, 1 + Math.random(), (Math.random() - 0.5) * 0.4, 2.5, 0.08, 0.25, 0.85, 0.95, 1, 0.7, -0.6);
    else emit(Part.smoke, px, 0.1, pz, -s * v * 0.1, 0.5 + v * 0.05, -co * v * 0.1, 1, 0.4, 1.4, 0.93, 0.96, 1, 0.6, 4); }
  if (Snd.ok) Snd.loopSet('afsub', 45 + v * 3, deep ? 0.05 : 0.03, 'sine', 400 + v * 20);
  Dive.findSites(); let near = null; for (const st of Dive.sites) if (Math.hypot(st.x - c.x, st.z - c.z) < 160) near = st;
  if (near) { Dive.build(near); if (AF.nearSite !== near.id && deep) { AF.nearSite = near.id; UI.toast('Wreck: ' + near.name + ' · nose into the chest and pearls to take them', 'info'); }
    for (let i = (Dive.items || []).length - 1; i >= 0; i--) { const it = Dive.items[i]; if (Math.hypot(it.x - (c.x + s * 2.2), it.y - (c.y + 0.55), it.z - (c.z + co * 2.2)) < (it.kind === 'chest' ? 2.8 : 2.0) || Math.hypot(it.x - c.x, it.y - (c.y + 0.55), it.z - c.z) < 2.2) Dive.take(it, i); } }
  else if (!Dive.on && Dive.grp) Dive.unbuild();
};
/* the searchlights: two pale cones under the bow, on once it's a sub (and only under water) */
AF.subLights = function (grp, k) {
  const P = grp.userData.parts, H = P.sbH, U = grp.userData; if (!H) return;
  if (!U.sbCones) { U.sbCones = []; const g = new THREE.ConeGeometry(2.2, 16, 24, 1, true); g.translate(0, -8, 0); g.rotateX(-Math.PI / 2 - 0.12);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.95, 1), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(g, m); c.position.set(s * 0.45, 0.2, 2.6); c.frustumCulled = false; H.userData.inner.add(c); U.sbCones.push(c); } }
  const on = k > 0.5 && AF.sb && car.y < -1.2; for (const c of U.sbCones) c.visible = on;
};
/* under water: the blue-green light and the sea's underside, as in the dive (only while the camera is under) */
AF.underFog = function (on) {
  if (!on) { if (AF.fogOn) { AF.fogOn = false; if (Dive.sur && !Dive.on) Dive.surf(false); } return; }
  AF.fogOn = true; const dep = Math.max(0, -camera.position.y), kd = clamp(dep / 25, 0, 1);
  scene.fog.color.setRGB(0.04 + 0.05 * (1 - kd), 0.22 - 0.1 * kd, 0.27 - 0.1 * kd).multiplyScalar(0.4 + 0.6 * env.day); scene.fog.density = 0.045 + 0.03 * kd;
  L.sun.intensity *= 0.45 * (1 - 0.6 * kd); L.hemi.intensity *= 0.8; L.hemi.color.lerp(_afC.setRGB(0.3, 0.7, 0.75), 0.6); env.exposure *= 1.15;
  Dive.surf(true); Dive.sur.position.set(camera.position.x, -0.02, camera.position.z); Dive.sur.material.opacity = 0.75;
};
AF.fog = function () { AF.underFog(AF.mine() && AF.sb && !Foot.on && camera.position.y < -0.15); };
/* ---------- the mech walker: 7 on land; W/S walk (Shift strides out), A/D turn, Space stomps, B fires the shoulder cannons ----------
   Heavy and slow: every step thumps, shakes the camera and puffs dust. It doesn't stop for traffic: cars it walks into are shoved aside, people knocked down
   (no blood). The stomp knocks down everyone near and flings the cars round it; on Rumble Rock it smashes the trees too. Deep water stops it. */
AF.TMK = 2.6;
AF.mechKey = function () {
  const c = car;
  if (AF.mk) { AF.mk = false; AF.mv = 0; UI.toast('Back to The Anomaly', 'info'); return; }
  if (AF.bt || AF.sb) { UI.toast('Not on the water: drive ashore first', 'info'); return; } if (AF.fly || AF.su) { UI.toast('Come down onto land first (1)', 'info'); return; }
  if (AF.hy) AF.shift(false, true); AF.mk = true; AF.mv = 0; AF.mkPh = 0; AF.hintT = 12; c.vx = c.vz = 0; c.speed = 0;
  UI.toast('MECH · W/S walk · Shift strides · A/D turn · Space stomps · B fires the shoulder cannons · 7 or 1 back', 'good');
};
AF.mechSub = function (c, h) {
  const K = Keys; let th = (K.KeyW || K.ArrowUp) ? 1 : 0, br = (K.KeyS || K.ArrowDown) ? 1 : 0, st = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0) + TouchIn.l - TouchIn.r;
  th = Math.max(th, TouchIn.gas); br = Math.max(br, TouchIn.brk); st = clamp(st, -1, 1); const run = !!(K.ShiftLeft || K.ShiftRight || TouchIn.nit), ready = AF.mkh > 0.92 && AF.stompT <= 0;
  const want = !ready ? 0 : th ? (run ? 11 : 6.5) : br ? -3 : 0; AF.mv += clamp(want - AF.mv, -9 * h, 5 * h);
  if (ready) c.yaw += st * 1.1 * h;
  const fx = Math.sin(c.yaw) * AF.mv, fz = Math.cos(c.yaw) * AF.mv, nx = c.x + fx * h, nz = c.z + fz * h; groundAt(nx, nz, _afG);
  if (_afG.h < -2.2) { AF.mv = 0; if ((AF.wetT || 0) < App.time) { AF.wetT = App.time + 3; UI.toast('Too deep to wade: back to The Anomaly (1) for the boat', 'info'); } }
  else { c.x = nx; c.z = nz; } c.vx = Math.sin(c.yaw) * AF.mv; c.vz = Math.cos(c.yaw) * AF.mv;
  groundAt(c.x, c.z, _afG); c.y = Math.max(_afG.h, -2.2) + 0.12; c.vy = 0; c.pitch += (0 - c.pitch) * Math.min(1, h * 4); c.roll += (0 - c.roll) * Math.min(1, h * 4);
  c.w = 0; const cf = c.crashFlag; collideStatic(c, CARP); c.w = 0; if (c.crashFlag > cf) AF.mv *= 0.3;
  /* the walk: the legs' phase runs with the distance covered (a stride is about 2.4 m); each footfall thumps */
  const ph0 = AF.mkPh; AF.mkPh += AF.mv * h / 2.4 * Math.PI; if (Math.floor(AF.mkPh / Math.PI) !== Math.floor(ph0 / Math.PI)) AF.footfall(c, Math.floor(AF.mkPh / Math.PI) % 2 ? 1 : -1);
  if (Math.abs(AF.mv) < 0.2) AF.mkPh += (Math.round(AF.mkPh / Math.PI) * Math.PI - AF.mkPh) * Math.min(1, h * 4);   /* standing still: settle the feet */
  AF.mkBob = Math.abs(Math.sin(AF.mkPh)) * 0.12 * clamp(Math.abs(AF.mv) / 6.5, 0, 1);
  AF.post(c, th, br); c.air = false; c.surf.water = false; c.gear = 1; c.rpm = 900 + Math.abs(AF.mv) * 120;
};
AF.footfall = function (c, side) {
  AF.steps = (AF.steps || 0) + 1;
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw), x = c.x + co * side * 0.62, z = c.z - s * side * 0.62, d = Math.hypot(c.x - Pl.x, c.z - Pl.z);
  for (let i = 0; i < 8; i++) emit(Part.smoke, x + (Math.random() - 0.5) * 0.8, c.y + 0.1, z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 2, 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 2, 1.2, 0.6, 1.6, 0.55, 0.5, 0.42, 0.55, 0.5);
  Cam.shake = Math.max(Cam.shake, 0.35 * clamp(1 - d / 60, 0, 1)); if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.22, 0.28, 0, 260, Snd.sfx); Snd.tone(t, 55, 0.25, 'sine', 0.16, 300, 0.002, Snd.sfx); if (Math.random() < 0.5) AF.servo(160, 90, 0.18); }
};
AF.mechFx = function (dt) {
  const c = car; AF.stompT = Math.max(0, AF.stompT - dt);
  if (AF.stompT > 0) { const t = 0.7 - AF.stompT; AF.stompK = t < 0.35 ? eo3(t / 0.35) * 0.6 : Math.max(0, 0.6 - (t - 0.35) * 3); if (!AF.stompDone && t >= 0.35) { AF.stompDone = true; AF.stompHit(c); } } else AF.stompK = 0;
  if (Keys.Space && AF.stompT <= 0 && AF.mkh > 0.92 && (AF.stompCd || 0) < App.time) { AF.stompT = 0.7; AF.stompDone = false; AF.stompCd = App.time + 1.2; if (Snd.ok) AF.servo(120, 380, 0.35); }
  /* walking into traffic: the cars are shoved aside */
  for (const d of Dyn.list) { if (d.afDead || d.mkT > App.time) continue; const dx = d.x - c.x, dz = d.z - c.z, dd = Math.hypot(dx, dz); if (dd > 2.9 || Math.abs((d.y || 0) - c.y) > 2.5) continue; d.mkT = App.time + 1.5;
    if (!d.free) Crash.wreck(d, { x: d.x, z: d.z, vx: dx / dd * 7 + c.vx, vz: dz / dd * 7 + c.vz, w: (Math.random() - 0.5) * 3, imp: 8, hx: c.x, hz: c.z }); else { d.vx += dx / dd * 6; d.vz += dz / dd * 6; } sparks(d.x, d.y + 0.8, d.z, 8, 3); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.3, 0.35, 100, 2500, Snd.sfx); }
  if (Snd.ok) Snd.loopSet('afmech', 48 + Math.abs(AF.mv) * 3, 0.025, 'sawtooth', 300);
};
const eo3 = (x) => 1 - Math.pow(1 - x, 3);
/* the stomp: a shockwave ring; everyone within 9 m knocked down, cars flung, guards and zombies too; trees on Rumble Rock smashed */
AF.stompHit = function (c) {
  const d0 = Math.hypot(c.x - Pl.x, c.z - Pl.z); Cam.shake = Math.max(Cam.shake, 1.4 * clamp(1 - d0 / 80, 0, 1));
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; emit(Part.smoke, c.x + Math.cos(a) * 1.5, c.y + 0.2, c.z + Math.sin(a) * 1.5, Math.cos(a) * 9, 0.6, Math.sin(a) * 9, 1.0, 0.9, 2.2, 0.6, 0.55, 0.48, 0.6, 0.3); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; emit(Part.spark, c.x + Math.cos(a), c.y + 0.3, c.z + Math.sin(a), Math.cos(a) * 12, 1, Math.sin(a) * 12, 0.35, 0.3, 0.4, 0.5, 0.85, 1, 1, 2); }
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.9, 0.6, 0, 400, Snd.sfx); Snd.tone(t, 40, 0.6, 'sine', 0.25, 200, 0.002, Snd.sfx); }
  if (typeof Peds !== 'undefined') for (const p of Peds.list) { const dx = p.x - c.x, dz = p.z - c.z, dd = Math.hypot(dx, dz); if (dd < 9 && AF_UP(p) && Math.abs(p.y - c.y) < 3) AF.knock(p, dx, dz, 'Stomping on people'); }
  if (typeof Zom !== 'undefined' && Zom.on && Zom.list) for (const z of Zom.list) { const dx = z.x - c.x, dz = z.z - c.z, dd = Math.hypot(dx, dz); if (dd < 9 && z.state !== 'dead') Zom.hitBy(z, dx / (dd || 1) * 10, dz / (dd || 1) * 10, 120); }
  if (typeof Guards !== 'undefined') for (const g of Guards.list) { const dx = g.x - c.x, dz = g.z - c.z; if (g.mode !== 'down' && Math.hypot(dx, dz) < 9) { g.mode = 'down'; g.downT = BSG.DOWN_T; g.state = 'down'; g.vx = dx * 0.8; g.vz = dz * 0.8; g.vy = 2; } }
  for (const d of Dyn.list) { const dx = d.x - c.x, dz = d.z - c.z, dd = Math.hypot(dx, dz) || 1; if (dd > 10 || d.afDead) continue; if (!d.free) Crash.wreck(d, { x: d.x, z: d.z, vx: dx / dd * 10, vz: dz / dd * 10, w: (Math.random() - 0.5) * 5, imp: 10, hx: c.x, hz: c.z }); else { d.vx += dx / dd * 8; d.vz += dz / dd * 8; } }
  if (typeof Timber !== 'undefined' && typeof Rumble !== 'undefined' && Rumble.s && Rumble.on(c.x, c.z)) for (const ch of Chunks.map.values()) for (const r of ch.trees || []) if (!r.dead && r.col && Math.hypot(r.x - c.x, r.z - c.z) < 9) Timber.smash(r, (r.x - c.x) * 2, (r.z - c.z) * 2);
};
/* ---------- the hover-bike: 8 on land. Drives on the car's physics, but nimbler: more grip, more power, less drag; it leans into turns ---------- */
AF.THB = 1.8; AF.HB = { Tmax: 1.3, mu: 1.3, cd: 0.75, cl: 1.2, fd: 0.85 };
AF.bikeKey = function () {
  if (AF.hb) { AF.hb = false; UI.toast('Back to The Anomaly', 'info'); return; }
  if (AF.bt || AF.sb) { UI.toast('Not on the water: drive ashore first', 'info'); return; } if (AF.fly || AF.su) { UI.toast('Come down onto land first (1)', 'info'); return; }
  if (AF.mk) AF.mk = false; if (AF.hy) AF.hy = false; AF.hb = true; AF.hintT = 10; UI.toast('HOVER-BIKE · nimble · leans into turns · 8 or 1 back', 'good');
};
AF.bikeFx = function (dt) {
  const c = car, yr = dt > 0 ? angDiff(AF.hbYaw == null ? c.yaw : AF.hbYaw, c.yaw) / dt : 0; AF.hbYaw = c.yaw;
  const want = AF.hbh > 0.9 && !c.air ? clamp(-yr * Math.abs(c.speed) / 9.8 * 0.9, -0.8, 0.8) : 0; AF.hbLean += (want - AF.hbLean) * Math.min(1, dt * 6);
  const P = AF.grp && AF.grp.userData.parts; if (P && P.hbG && AF.hbh > 0.9 && Math.random() < dt * 30) { for (const z of [1.25, -1.25]) { _afV.set(0, 0.05, z); AF.grp.localToWorld(_afV); emit(Part.fire, _afV.x + (Math.random() - 0.5) * 0.4, _afV.y, _afV.z + (Math.random() - 0.5) * 0.4, -c.vx * 0.05, 0.2, -c.vz * 0.05, 0.12, 0.5, 1.2, 0.35, 0.8, 1, 0.8, 0); } }
};
/* ---------- the Brood's song: a low breathing hum, whale calls now and then, and a call when it changes form ---------- */
AF.whale = function (v, lo) { if (!Snd.ok) return; const t = Snd.ctx.currentTime, f0 = (lo ? 120 : 210) + Math.random() * 60, n = 9; v = v || 1;
  for (let k = 0; k < n; k++) { const a = k / (n - 1), f = f0 * (1 + 0.35 * Math.sin(a * Math.PI)) * (1 - a * 0.25); Snd.tone(t + k * 0.13, f, 0.32, 'sine', 0.05 * v * Math.sin(Math.PI * (0.15 + a * 0.7)), 1400, 0.09, Snd.sfx); Snd.tone(t + k * 0.13, f * 2.01, 0.28, 'sine', 0.012 * v, 2400, 0.09, Snd.sfx); }
  if (Math.random() < 0.5) for (let k = 0; k < 5; k++) Snd.noiseHit(t + 1.3 + k * 0.07, 0.02, 0.05 * v, 2500, 7000, Snd.sfx); AF.calls = (AF.calls || 0) + 1; };
AF.song = function (dt) {
  const on = AF.brood() && App.mode === 'play' && !Foot.on && !Fly.on && !Boat.on; if (!Snd.ok) return; Snd.loopSet('brHum', 46 + Math.min(60, Math.abs(car.speed)) * 0.4, on ? 0.018 + 0.008 * Math.sin(App.time * 1.3) : 0, 'sine', 320);
  if (!on) return;
  /* the jellyfish's tentacles sting whoever they brush below it */
  if (AF.su && AF.ss > 0.9 && typeof Peds !== 'undefined') for (const p of Peds.list) { if (p.state === 'down' || p.cop) continue; const dx = p.x - car.x, dz = p.z - car.z, dy = car.y - (p.y || 0); if (dx * dx + dz * dz < 9 && dy > -0.5 && dy < 6.5) { AF.knock(p, dx, dz, 'stung'); AF.stings = (AF.stings || 0) + 1; } }
  AF.songT = (AF.songT == null ? 4 : AF.songT) - dt; if (AF.songT <= 0) { AF.songT = 9 + Math.random() * 9; AF.whale(0.8); }
  const f = AF.hh + AF.bh + AF.ss + AF.sbh + AF.mkh + AF.hbh + AF.sph + AF.blh + AF.k, moving = AF.lastF != null && Math.abs(f - AF.lastF) > 0.0005, want = [AF.hy, AF.bt, AF.su, AF.sb, AF.mk, AF.hb, AF.spi, AF.bl, AF.mode === 'up' || AF.mode === 'fly'].map((q) => q ? 1 : 0).join('');
  if (AF.wantF != null && want !== AF.wantF) { AF.formCall = true; BR.crack(); } AF.wantF = want; if (!moving && AF.formCall) { AF.formCall = false; AF.whale(1, true); } AF.lastF = f;
};
/* ---------- the spider climber: 9 on land. The shell lifts on six jointed legs. W/S walk, A/D turn; walk into a wall and it climbs it (W up, S down,
   A/D sideways), over the top onto the roof; cliffs and slopes it just walks up. Space jumps off a wall. 9 or 1 turns it back (on a wall, it drops). ---------- */
AF.TSP = 2.0; AF.SP_WALL = Math.PI / 2 - 0.08;
AF.spiderKey = function () {
  if (AF.spi) { AF.spi = false; AF.spMode = 'ground'; AF.spW = null; car.pitch = car.roll = 0; car.air = true; UI.toast('Back to The Anomaly', 'info'); return; }
  if (AF.bt || AF.sb) { UI.toast('Not on the water: drive ashore first', 'info'); return; } if (AF.fly || AF.su) { UI.toast('Come down onto land first (1)', 'info'); return; }
  if (AF.mk) AF.mk = false; if (AF.hb) AF.hb = false; if (AF.hy) AF.shift(false, true); AF.spi = true; AF.spMode = 'ground'; AF.spV = 0; AF.spVy = 0; AF.spW = null; AF.hintT = 12;
  UI.toast('SPIDER · walk into a wall to climb it · W up, S down, A/D sideways · Space jumps off · 9 or 1 back', 'good');
};
/* the building boxes round a point (the chunks' collision boxes: [x0, z0, x1, z1, top, bottom]) */
AF.boxesNear = function (x, z) { const out = [], cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const ch = Chunks.get(cx + dx, cz + dz); if (ch && ch.cols) for (const b of ch.cols.b) out.push(b); } return out; };
AF.spFloor = function (x, z, y) { groundAt(x, z, _afG); let h = _afG.h; for (const b of AF.boxesNear(x, z)) if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && y >= b[4] - 0.8) h = Math.max(h, b[4]); return h; };
AF.spiderSub = function (c, h) {
  const K = Keys; let th = (K.KeyW || K.ArrowUp) ? 1 : 0, br = (K.KeyS || K.ArrowDown) ? 1 : 0, st = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0) + TouchIn.l - TouchIn.r;
  th = Math.max(th, TouchIn.gas); br = Math.max(br, TouchIn.brk); st = clamp(st, -1, 1); const ready = AF.sph > 0.92, run = !!(K.ShiftLeft || K.ShiftRight || TouchIn.nit);
  if (AF.spMode === 'wall') {
    const W = AF.spW, sp = run ? 7 : 4.5, vert = (th ? 1 : 0) - (br ? 1 : 0); c.y += vert * sp * h; AF.spV = Math.hypot(vert, st * 0.8) * sp;
    if (Math.abs(W.nx) > 0.5) { c.x = W.fx + W.nx * 0.05; c.z = clamp(c.z + W.nx * st * sp * 0.8 * h, W.lo, W.hi); } else { c.z = W.fz + W.nz * 0.05; c.x = clamp(c.x - W.nz * st * sp * 0.8 * h, W.lo, W.hi); }
    c.yaw = Math.atan2(-W.nx, -W.nz); c.pitch = AF.SP_WALL; c.roll = 0; c.vx = c.vz = c.vy = 0;
    const gnd = AF.spFloor(c.x + W.nx * 1.2, c.z + W.nz * 1.2, c.y - 0.5);
    if (c.y >= W.top - 0.25) { c.x -= W.nx * 1.8; c.z -= W.nz * 1.8; c.y = W.top; AF.spMode = 'ground'; AF.spW = null; c.pitch = 0; AF.spV = 2; UI.toast('Over the top', 'info'); }
    else if (c.y <= gnd + 0.05 && br) { c.y = gnd; c.x += W.nx * 1.3; c.z += W.nz * 1.3; AF.spMode = 'ground'; AF.spW = null; c.pitch = 0; c.yaw = Math.atan2(W.nx, W.nz); }
    if (K.Space && AF.spMode === 'wall') { AF.spMode = 'ground'; AF.spW = null; c.pitch = 0; c.yaw = Math.atan2(W.nx, W.nz); AF.spVy = 4; AF.spV = 5; c.x += W.nx * 0.8; c.z += W.nz * 0.8; }
    AF.spPh += Math.abs(AF.spV) * h / 1.4 * Math.PI; AF.post(c, th, br); c.air = false; return;
  }
  /* on the ground or a roof: walk; into a wall taller than a step and it starts up it */
  const want = !ready ? 0 : th ? (run ? 11 : 7.5) : br ? -3.5 : 0; AF.spV += clamp(want - AF.spV, -14 * h, 8 * h); if (ready) c.yaw += st * 1.7 * h;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), nx = c.x + fx * AF.spV * h, nz = c.z + fz * AF.spV * h;
  let blocked = null; for (const b of AF.boxesNear(nx, nz)) { if (nx > b[0] - 1.1 && nx < b[2] + 1.1 && nz > b[1] - 1.1 && nz < b[3] + 1.1 && c.y < b[4] - 0.8 && c.y + 2 > b[5] && !(c.x > b[0] && c.x < b[2] && c.z > b[1] && c.z < b[3])) { blocked = b; break; } }
  if (blocked && th && ready && AF.spVy === 0) {
    const b = blocked; let n; if (c.x <= b[0]) n = [-1, 0, b[0], 0, b[1] + 0.8, b[3] - 0.8]; else if (c.x >= b[2]) n = [1, 0, b[2], 0, b[1] + 0.8, b[3] - 0.8]; else if (c.z <= b[1]) n = [0, -1, 0, b[1], b[0] + 0.8, b[2] - 0.8]; else n = [0, 1, 0, b[3], b[0] + 0.8, b[2] - 0.8];
    AF.spW = { nx: n[0], nz: n[1], fx: n[2], fz: n[3], lo: n[4], hi: n[5], top: b[4] }; if (n[0]) c.z = clamp(c.z, n[4], n[5]); else c.x = clamp(c.x, n[4], n[5]); AF.spMode = 'wall'; c.y += 0.4; if (Snd.ok) AF.clank(1.5, 0.5); AF.post(c, th, br); return;
  }
  if (blocked) AF.spV = 0; else { c.x = nx; c.z = nz; }
  const fl = AF.spFloor(c.x, c.z, c.y); if (c.y > fl + 0.05 || AF.spVy > 0) { AF.spVy -= G * h; c.y += AF.spVy * h; if (c.y <= fl) { const imp = -AF.spVy; c.y = fl; AF.spVy = 0; if (imp > 9) { c.landImpact = Math.max(c.landImpact || 0, imp * 0.6); AF.footfall(c, 1); } } } else { c.y = fl; AF.spVy = 0; }
  if (fl < -2.2) { c.x -= fx * AF.spV * h; c.z -= fz * AF.spV * h; AF.spV = 0; }
  /* lie along the slope under it (cliffs included) */
  const hf = AF.spFloor(c.x + fx * 1.3, c.z + fz * 1.3, c.y + 1), hb = AF.spFloor(c.x - fx * 1.3, c.z - fz * 1.3, c.y + 1), hl = AF.spFloor(c.x + fz * 1.1, c.z - fx * 1.1, c.y + 1), hr = AF.spFloor(c.x - fz * 1.1, c.z + fx * 1.1, c.y + 1);
  const tp = AF.spVy ? 0 : clamp(Math.atan2(hf - hb, 2.6), -1.1, 1.1), tr = AF.spVy ? 0 : clamp(Math.atan2(hr - hl, 2.2), -0.9, 0.9); c.pitch += (tp - c.pitch) * Math.min(1, h * 8); c.roll += (tr - c.roll) * Math.min(1, h * 8);
  c.vx = fx * AF.spV; c.vz = fz * AF.spV; c.vy = AF.spVy; AF.spPh += AF.spV * h / 1.4 * Math.PI; AF.post(c, th, br); c.air = AF.spVy !== 0; c.surf.water = false;
};
/* the legs (built on the player's car model the first time; the shell above is the body) and their walk */
AF.spiderPose = function (dt) {
  const g = AF.grp; if (!g) return; const U = g.userData; if (AF.brood()) { if (U.spG) U.spG.visible = false; return; }
  if (!U.spG && AF.sph > 0) { const G2 = U.spG = new THREE.Group(); g.add(G2); const pearl = new THREE.MeshStandardMaterial({ color: lc(0xf3f0f7), roughness: 0.3, metalness: 0.15 }), dark = new THREE.MeshStandardMaterial({ color: lc(0x15111d), roughness: 0.5, metalness: 0.4 }), vio = new THREE.MeshStandardMaterial({ color: lc(0x9a55ff), roughness: 0.35, emissive: lc(0x3a1268) }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.9, 1) });
    const box = new THREE.BoxGeometry(1, 1, 1), sph = new THREE.SphereGeometry(1, 16, 12), add = (p, geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
    add(G2, sph, dark, 0, 1.12, 0, 0.75, 0.25, 1.3); add(G2, sph, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.45, 1) }), 0, 1.05, -1.0, 0.2, 0.12, 0.2); U.spLegs = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (1 - i) * 0.85, hip = new THREE.Group(); hip.position.set(s * 0.6, 1.2, z); hip.rotation.y = s * (Math.PI / 2) + (1 - i) * 0.4 * -s; G2.add(hip); add(hip, sph, dark, 0, 0, 0, 0.13, 0.13, 0.13);
      const up = new THREE.Group(); hip.add(up); add(up, box, pearl, 0, 0, 0.6, 0.12, 0.12, 1.2); add(up, box, vio, 0, 0.07, 0.6, 0.03, 0.02, 0.9); const kn = new THREE.Group(); kn.position.set(0, 0, 1.2); up.add(kn); add(kn, sph, vio, 0, 0, 0, 0.12, 0.12, 0.12);
      add(kn, box, pearl, 0, 0, 0.7, 0.09, 0.09, 1.4); add(kn, sph, glow, 0, 0, 1.42, 0.09, 0.09, 0.09); U.spLegs.push({ hip, up, kn, i, s }); } }
  if (!U.spG) return; const k = AF.sph; U.spG.visible = k > 0.25;
  if (!U.spG.visible) return; const v = Math.abs(AF.spV), wk = clamp(v / 7.5, 0, 1), body = clamp((k - 0.25) / 0.3, 0, 1); U.spG.children[0].scale.set(0.75 * body, 0.25 * body, 1.3 * body);
  AF.spBob = Math.sin(AF.spPh * 2) * 0.03 * wk;
  for (const L of U.spLegs) { const f = clamp((k - 0.4 - L.i * 0.08 - (L.s > 0 ? 0.04 : 0)) / 0.3, 0, 1), fo = 1 - (f <= 0 ? 0 : 1 + 2.9 * Math.pow(f - 1, 3) + 1.9 * Math.pow(f - 1, 2)), ph = AF.spPh + L.i * 2.1 + (L.s > 0 ? Math.PI : 0);
    L.hip.visible = f > 0; L.hip.scale.setScalar(Math.max(0.01, Math.min(1, f * 2))); L.up.rotation.x = -0.7 + Math.max(0, Math.sin(ph)) * 0.35 * wk - 1.8 * fo; L.up.rotation.y = Math.cos(ph) * 0.3 * wk; L.kn.rotation.x = 1.6 + 1.2 * fo; L.hip.position.y = 1.2 + AF.spBob; }
};
AF.spiderCam = function (dt) {
  const c = car; let tx, ty, tz, lx, ly, lz;
  if (AF.spMode === 'wall' && AF.spW) { const W = AF.spW; tx = c.x + W.nx * 10; tz = c.z + W.nz * 10; ty = c.y - 1.5; lx = c.x; ly = c.y + 2; lz = c.z; }
  else { const yaw = c.yaw + Cam.lookYaw + (Cam.back ? Math.PI : 0); tx = c.x - Math.sin(yaw) * 8; tz = c.z - Math.cos(yaw) * 8; ty = c.y + 3.6; lx = c.x + Math.sin(c.yaw) * 2; ly = c.y + 1.2; lz = c.z + Math.cos(c.yaw) * 2; }
  if (!AF.camP) AF.camP = new THREE.Vector3(camera.position.x, camera.position.y, camera.position.z); const kk = Math.min(1, dt * 3.5); AF.camP.x += (tx - AF.camP.x) * kk; AF.camP.y += (ty - AF.camP.y) * kk; AF.camP.z += (tz - AF.camP.z) * kk;
  AF.camP.y = Math.max(AF.camP.y, terrainHeight(AF.camP.x, AF.camP.z) + 1.0); camera.position.copy(AF.camP); camera.lookAt(lx, ly, lz);
};
/* ---------- the ball: 0 on land or water. The shell shrinks to a glowing core while twenty pearl panels fly in round it and lock into a
   sphere, with the halo as a gyro ring that stays upright. It rolls with real momentum: W pushes, A/D steer, Shift boosts, it speeds up downhill and
   slows uphill, bounces off walls and hard landings, floats across water, and Space jumps. Whatever it rolls into gets knocked over. ---------- */
AF.TBL = 1.6; AF.BR = 1.05; AF.BCIRC = [[0, 1.05], [0, 1.05], [0, 1.05]];
AF.ballKey = function () {
  if (AF.bl) { AF.bl = false; AF.floor(car.x, car.z); if (_afG.h < -0.4) { AF.setBoat(true); return; } UI.toast('Back to The Anomaly', 'info'); return; }
  if (AF.fly || AF.su) { UI.toast('Come down first (1)', 'info'); return; } if (AF.sb) { UI.toast('Surface first (4)', 'info'); return; }
  const c = car; AF.mk = false; AF.hb = false; AF.spi = false; AF.spMode = 'ground'; AF.spW = null; AF.bt = false; if (AF.hy) AF.shift(false, true);
  AF.bl = true; AF.blVy = 0; AF.blJ = false; AF.hintT = 10; c.pitch = c.roll = 0; UI.toast('BALL · W rolls · A/D steer · Shift boosts · Space jumps · 0 or 1 back', 'good');
};
AF.ballFloor = function (x, z, y) { const f = AF.spFloor(x, z, y); return f < -0.45 ? -0.45 : f; };   /* it floats: the sea is a floor (a bit sunk) */
AF.ballSub = function (c, h) {
  const K = Keys, R = AF.BR; let th = (K.KeyW || K.ArrowUp) ? 1 : 0, br = (K.KeyS || K.ArrowDown) ? 1 : 0, st = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0) + TouchIn.l - TouchIn.r;
  th = Math.max(th, TouchIn.gas); br = Math.max(br, TouchIn.brk); st = clamp(st, -1, 1); const ready = AF.blh > 0.92, run = !!(K.ShiftLeft || K.ShiftRight || TouchIn.nit);
  const fl0 = AF.ballFloor(c.x, c.z, c.y + 0.6), grounded = c.y <= fl0 + 0.05, wet = fl0 <= -0.44;
  if (ready) c.yaw += st * (grounded ? 2.0 : 0.8) * h; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), sp = Math.hypot(c.vx, c.vz);
  let a = !ready ? 0 : th ? (run ? 30 : 17) : 0; if (!grounded) a *= 0.25; if (wet) a *= 0.5; c.vx += fx * a * h; c.vz += fz * a * h;
  if (br && sp > 0.1) { const k = Math.min(sp, 16 * h) / sp; c.vx -= c.vx * k; c.vz -= c.vz * k; }
  /* steering bends the roll towards where it faces (grip), keeping most of the speed */
  if (grounded && sp > 0.5) { const fwd = c.vx * fx + c.vz * fz, lat = c.vx * fz - c.vz * fx, g2 = Math.min(1, h * (wet ? 1.2 : 3.2)); const lat2 = lat * (1 - g2), fwd2 = fwd + Math.abs(lat) * g2 * 0.8 * Math.sign(fwd || 1); c.vx = fx * fwd2 + fz * lat2; c.vz = fz * fwd2 - fx * lat2; }
  /* the slope pulls it */
  if (grounded && !wet) { const gx = (AF.ballFloor(c.x + 1, c.z, c.y + 1) - AF.ballFloor(c.x - 1, c.z, c.y + 1)) / 2, gz = (AF.ballFloor(c.x, c.z + 1, c.y + 1) - AF.ballFloor(c.x, c.z - 1, c.y + 1)) / 2; if (Math.hypot(gx, gz) < 1.5) { c.vx -= G * gx * 0.7 * h; c.vz -= G * gz * 0.7 * h; } }
  const drag = (grounded ? (wet ? 0.9 : 0.16) : 0.02) + Math.hypot(c.vx, c.vz) * 0.004; c.vx *= 1 - drag * h; c.vz *= 1 - drag * h;
  const s2 = Math.hypot(c.vx, c.vz); if (s2 > 62) { c.vx *= 62 / s2; c.vz *= 62 / s2; }
  /* walls bounce it back */
  let nx = c.x + c.vx * h, nz = c.z + c.vz * h;
  for (const b of AF.boxesNear(nx, nz)) { if (!(nx > b[0] - R && nx < b[2] + R && nz > b[1] - R && nz < b[3] + R && c.y < b[4] - 0.6 && c.y + 2 * R > b[5])) continue;
    const inX = c.x > b[0] - R && c.x < b[2] + R, inZ = c.z > b[1] - R && c.z < b[3] + R, hit = Math.abs(!inX ? c.vx : c.vz);
    if (!inX) { c.vx = -c.vx * 0.6; nx = c.x; } else if (!inZ) { c.vz = -c.vz * 0.6; nz = c.z; } else { c.x -= c.vx * h * 2; c.z -= c.vz * h * 2; c.vx *= -0.4; c.vz *= -0.4; nx = c.x; nz = c.z; }
    if (hit > 6) { AF.bounces = (AF.bounces || 0) + 1; if (Snd.ok) AF.clank(Math.min(2, hit / 12), 0.4); c.landImpact = Math.max(c.landImpact || 0, hit * 0.4); } }
  /* trees, posts and the rest: the game's own static collision, with the ball's round outline; then bounce off whatever pushed it */
  c.x = nx; c.z = nz; c.w = 0; const cf = c.crashFlag, vx0 = c.vx, vz0 = c.vz, px0 = c.x, pz0 = c.z; collideStatic(c, CARP, AF.BCIRC); c.w = 0;
  if (c.crashFlag > cf) { let ex = c.x - px0, ez = c.z - pz0; const el = Math.hypot(ex, ez); if (el > 1e-4) { ex /= el; ez /= el; const vn = vx0 * ex + vz0 * ez; if (vn < 0) { c.vx = vx0 - 1.6 * vn * ex; c.vz = vz0 - 1.6 * vn * ez; if (-vn > 6) { AF.bounces = (AF.bounces || 0) + 1; if (Snd.ok) AF.clank(Math.min(2, -vn / 12), 0.4); } } else { c.vx = vx0; c.vz = vz0; } } else { c.vx = vx0 * 0.8; c.vz = vz0 * 0.8; } }
  /* up and down: gravity, bounces on hard landings, Space jumps */
  if (K.Space && !AF.blJ && grounded && ready) { AF.blVy = 11; AF.blJ = true; AF.servo(300, 700, 0.25); } if (!K.Space) AF.blJ = false;
  const fl = AF.ballFloor(c.x, c.z, c.y + 0.6); AF.blVy -= G * h; c.y += AF.blVy * h;
  if (c.y <= fl) { const imp = -AF.blVy; c.y = fl; if (imp > 5 && !wet) { AF.blVy = imp * 0.5; AF.bounces = (AF.bounces || 0) + 1; c.landImpact = Math.max(c.landImpact || 0, imp * 0.5); if (Snd.ok) AF.clank(Math.min(1.6, imp / 10), 0.3); } else AF.blVy = 0; }
  else if (fl - c.y > -0.05 && fl > c.y) c.y = fl;
  c.vy = AF.blVy; AF.post(c, th, br); c.pitch = c.roll = 0; c.air = c.y > fl + 0.05; c.surf.water = false; c.gear = Math.min(6, 1 + Math.floor(c.speed / 10));
};
/* the ball's look: built on the player's car model the first time, rolled with the distance it covers */
AF.ballPose = function (dt) {
  const g = AF.grp; if (!g) return; const U = g.userData, R = AF.BR; if (AF.brood()) { if (U.blG) U.blG.visible = false; return; }
  if (!U.blG && AF.blh > 0) { const G2 = U.blG = new THREE.Group(), B = U.blB = new THREE.Group(); G2.add(B); g.add(G2); G2.position.y = R;
    const pearl = new THREE.MeshStandardMaterial({ color: lc(0xf3f0f7), roughness: 0.25, metalness: 0.2, flatShading: true, side: THREE.DoubleSide }), core = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.35, 1) });
    U.blCore = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 0.72, 2), core); B.add(U.blCore);
    const ico = new THREE.IcosahedronGeometry(R, 0), pos = ico.attributes.position; U.blF = [];
    for (let i = 0; i < pos.count; i += 3) { const a = new THREE.Vector3().fromBufferAttribute(pos, i), b = new THREE.Vector3().fromBufferAttribute(pos, i + 1), c2 = new THREE.Vector3().fromBufferAttribute(pos, i + 2), m = a.clone().add(b).add(c2).multiplyScalar(1 / 3);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([a.x - m.x, a.y - m.y, a.z - m.z, b.x - m.x, b.y - m.y, b.z - m.z, c2.x - m.x, c2.y - m.y, c2.z - m.z], 3)); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, pearl); mesh.castShadow = true; B.add(mesh); U.blF.push({ mesh, home: m, k: i / 3, sp: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(6) }); }
    U.blRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.25, 0.07, 8, 48), new THREE.MeshStandardMaterial({ color: lc(0x9a55ff), emissive: lc(0x5a1aa8), roughness: 0.3 })); G2.add(U.blRing);
    AF.blQ = new THREE.Quaternion(); AF._qa = new THREE.Quaternion(); AF._qy = new THREE.Quaternion(); AF._ax = new THREE.Vector3(); AF._ay = new THREE.Vector3(0, 1, 0); }
  if (!U.blG) return; const k = AF.blh; U.blG.visible = k > 0.02; if (!U.blG.visible) return;
  for (const F of U.blF) { const f = clamp((k - 0.15 - F.k * 0.02) / 0.4, 0, 1), e = 1 - Math.pow(1 - f, 3), out = 1 + (1 - e) * 2.6;
    F.mesh.visible = f > 0; F.mesh.position.copy(F.home).multiplyScalar(out * 0.97); F.mesh.rotation.set(F.sp.x * (1 - e), F.sp.y * (1 - e), F.sp.z * (1 - e)); F.mesh.scale.setScalar(Math.max(0.01, e * 0.94)); }
  U.blCore.scale.setScalar(Math.max(0.01, clamp((k - 0.1) / 0.3, 0, 1))); const rk = eo3(clamp((k - 0.55) / 0.4, 0, 1)); U.blRing.visible = rk > 0; U.blRing.scale.setScalar(Math.max(0.01, rk));
  U.blCore.material.color.setRGB(0.5 + 0.12 * Math.sin(App.time * 4), 0.3, 1);
  /* roll: the world turn the distance covered gives, seen from the car's yawed frame */
  const c = car, sp = Math.hypot(c.vx, c.vz); if (AF.bl && sp > 0.05 && dt) { AF._ax.set(c.vz / sp, 0, -c.vx / sp); AF._qa.setFromAxisAngle(AF._ax, sp * dt / R); AF.blQ.premultiply(AF._qa); }
  AF._qy.setFromAxisAngle(AF._ay, -c.yaw); U.blB.quaternion.copy(AF._qy).multiply(AF.blQ); U.blRing.rotation.set(0, App.time * 1.5, 0.35 * Math.sin(App.time * 0.9)); U.blRing.rotation.x = Math.PI / 2 * 0.2;
};
/* ---------- the super suit: J; it flies like the jet but slower, and hovers when you let go; J again sets it down (on the water it becomes the boat) ---------- */
AF.suitKey = function () {
  const c = car;
  if (AF.su) { if (AF.suDown) { AF.suDown = false; UI.toast('Flying on', 'info'); return; } AF.suDown = true; UI.toast('Setting down · J to keep flying', 'info'); return; }
  if (AF.hy) AF.shift(false, true); if (AF.bt) AF.bt = false;
  if (AF.fly) { AF.fly = false; AF.mode = 'car'; } else { AF.spd = Math.max(0, c.speed * 0.6); AF.fp = 0; AF.bank = 0; }
  AF.su = true; AF.suDown = false; AF.vv = 1.2; c.air = true; c.vyPrev = 0; AF.hintT = 14;
  UI.toast('SUPER SUIT · W thrust · A/D bank · Space up · Z down · let go to hover · B fires · C for first person · J sets down', 'good');
};
AF.suitLand = function (c) {
  AF.su = false; AF.suDown = false; if (AF.wet(c.x, c.z)) { AF.setBoat(true, true); return; }
  AF.touch(c); AF.spd = 0; UI.toast('Down: back to The Anomaly', 'info');
};
AF.suitFx = function (dt) { if (Snd.ok) Snd.loopSet('afsuit', 90 + AF.spd * 2 + Math.abs(AF.vv) * 6, 0.035 + Math.min(0.04, AF.spd * 0.0006), 'triangle', 900 + AF.spd * 20); };
AF.suitGlow = function (grp, dt, ry) {
  const P = grp.userData.parts, R4 = P.suR4; if (!R4 || Math.random() > dt * 30) return; R4.getWorldPosition(_afV); void ry;
  const fast = AF.spd > 20; emit(Part.fire, _afV.x + (Math.random() - 0.5) * 0.3, _afV.y - 0.15, _afV.z + (Math.random() - 0.5) * 0.3, car.vx * (fast ? 0.6 : 0) + (Math.random() - 0.5), -2 - Math.random() * 2 + (car.vy || 0) * 0.5, car.vz * (fast ? 0.6 : 0) + (Math.random() - 0.5), 0.2, 0.45, 1.3, 0.35, 0.8, 1, 0.9, 0);
};
AF.jetFx = function (dt) {
  const b = car.body; if (!b) return; const n = Math.min(3, 1 + Math.floor(AF.spd / 50));
  for (const [x, y] of [[-0.55, 1.52], [0.55, 1.52], [0, 1.75]]) for (let i = 0; i < n; i++) {
    _afV.set(x, y + 0.05, -2.6); b.localToWorld(_afV); const bx = -Math.sin(car.yaw) * (6 + AF.spd * 0.1), bz = -Math.cos(car.yaw) * (6 + AF.spd * 0.1);
    emit(Part.fire, _afV.x, _afV.y, _afV.z, car.vx * 0.9 + bx + (Math.random() - 0.5), car.vy * 0.9 + (Math.random() - 0.5), car.vz * 0.9 + bz + (Math.random() - 0.5), 0.12 + Math.random() * 0.08, 0.5, 1.4, 1, 0.35, 0.95, 1, 0);
  }
  if (AF.vv > 3 || (AF.spd < 20 && AF.k > 0.5)) { _afV.set((Math.random() - 0.5) * 2, 1.0, (Math.random() - 0.5) * 3); b.localToWorld(_afV); emit(Part.fire, _afV.x, _afV.y, _afV.z, 0, -8, 0, 0.18, 0.6, 1.5, 0.45, 0.8, 1, 0.9, 0); }
  if (Snd.ok) Snd.loopSet('afjet', 70 + AF.spd * 1.1 + AF.vv * 3, 0.05 + Math.min(0.06, AF.spd * 0.0005), 'sawtooth', 600 + AF.spd * 12);
};

/* ---------- the camera: in jet mode the chase camera follows the climb and the dive ---------- */
AF.camera = function (dt) {
  if (AF.su && !Foot.on && !devOn('free') && !Cam.hold && Cam.view === 0 && AF.ss > 0.5) { AF.fpCam(); AF.camP = null; return; }
  if (AF.sb && !Foot.on && !devOn('free') && !Cam.hold && AF.sbh > 0.5) { AF.subCam(dt); return; }
  if (AF.spi && AF.sph > 0.3 && !Foot.on && !devOn('free') && !Cam.hold && Cam.view === 2) { AF.spiderCam(dt); return; }
  if (AF.mk && AF.mkh > 0.3 && !Foot.on && !devOn('free') && !Cam.hold && Cam.view === 2) { AF.mechCam(dt); return; }
  if (!(AF.fly || AF.su) || Foot.on || Cam.view !== 2 || devOn('free') || Cam.hold) { AF.camP = null; return; }
  const c = car, ly = Cam.lookYaw + (Cam.back ? Math.PI : 0), yaw = c.yaw + ly, pit = AF.fp * 0.7 + Cam.lookPitch * 0.5, d = AF.su ? 4.6 + AF.spd * 0.03 : 11 + AF.spd * 0.035 + AF.k * 2;
  const tx = c.x - Math.sin(yaw) * Math.cos(pit) * d, ty = c.y + (AF.su ? 2.3 : 3.2) - Math.sin(pit) * d, tz = c.z - Math.cos(yaw) * Math.cos(pit) * d;
  if (!AF.camP) AF.camP = new THREE.Vector3(camera.position.x, camera.position.y, camera.position.z);
  const kk = Math.min(1, dt * 5); AF.camP.x += (tx - AF.camP.x) * kk; AF.camP.y += (ty - AF.camP.y) * kk; AF.camP.z += (tz - AF.camP.z) * kk;
  AF.camP.y = Math.max(AF.camP.y, Math.max(terrainHeight(AF.camP.x, AF.camP.z), 0) + 1.2);
  const sh = save.set.shake ? Cam.shake : 0; camera.position.set(AF.camP.x + (Math.random() - 0.5) * sh * 0.05, AF.camP.y + (Math.random() - 0.5) * sh * 0.05, AF.camP.z);
  camera.lookAt(c.x + Math.sin(c.yaw) * 6, c.y + (AF.su ? 1.6 : 1.8) + Math.sin(AF.fp) * 6, c.z + Math.cos(c.yaw) * 6); camera.rotation.z += -AF.bank * 0.35 * (Math.abs(ly) < 1 ? 1 : 0);
};
/* the submarine's camera: behind and a little above, following its pitch; from the dome when the view is first person */
AF.subCam = function (dt) {
  const c = car, P = AF.grp && AF.grp.userData.parts;
  if (Cam.view === 0 && P && P.sbD) { AF.grp.updateMatrixWorld(true); P.sbD.userData.inner.localToWorld(_afV.set(0, 0.75, 2.2)); camera.position.copy(_afV); camera.rotation.set(AF.sp + Cam.lookPitch, c.yaw + Math.PI + Cam.lookYaw, -c.roll * 0.5, 'YXZ'); if (typeof Cockpit !== 'undefined' && Cockpit.group) Cockpit.group.visible = false; car.ext.visible = false; AF.camP = null; return; }
  const yaw = c.yaw + Cam.lookYaw + (Cam.back ? Math.PI : 0), pit = AF.sp * 0.6 + Cam.lookPitch * 0.5, d = 9 + Math.abs(AF.sv) * 0.08;
  const tx = c.x - Math.sin(yaw) * Math.cos(pit) * d, ty = c.y + 2.6 - Math.sin(pit) * d, tz = c.z - Math.cos(yaw) * Math.cos(pit) * d;
  if (!AF.camP) AF.camP = new THREE.Vector3(camera.position.x, camera.position.y, camera.position.z); const kk = Math.min(1, dt * 4); AF.camP.x += (tx - AF.camP.x) * kk; AF.camP.y += (ty - AF.camP.y) * kk; AF.camP.z += (tz - AF.camP.z) * kk;
  AF.camP.y = Math.max(AF.camP.y, terrainHeight(AF.camP.x, AF.camP.z) + 1.0); if (c.y < -1.5) AF.camP.y = Math.min(AF.camP.y, -0.4); else AF.camP.y = Math.max(AF.camP.y, 0.6);   /* never half in, half out of the water */
  camera.position.copy(AF.camP); camera.lookAt(c.x + Math.sin(c.yaw) * 5, c.y + 0.8 + Math.sin(AF.sp) * 5, c.z + Math.cos(c.yaw) * 5); car.ext.visible = true;
};
/* the mech's camera: high and back, so the whole walker is in view */
AF.mechCam = function (dt) {
  const c = car, yaw = c.yaw + Cam.lookYaw + (Cam.back ? Math.PI : 0), d = 10.5, k = AF.mkh * AF.mkh * (3 - 2 * AF.mkh);
  const tx = c.x - Math.sin(yaw) * d, ty = c.y + lerp(3, 6.2, k) + Cam.lookPitch * -4, tz = c.z - Math.cos(yaw) * d;
  if (!AF.camP) AF.camP = new THREE.Vector3(camera.position.x, camera.position.y, camera.position.z); const kk = Math.min(1, dt * 3.5); AF.camP.x += (tx - AF.camP.x) * kk; AF.camP.y += (ty - AF.camP.y) * kk; AF.camP.z += (tz - AF.camP.z) * kk;
  AF.camP.y = Math.max(AF.camP.y, terrainHeight(AF.camP.x, AF.camP.z) + 1.2); const sh = save.set.shake ? Cam.shake : 0;
  camera.position.set(AF.camP.x + (Math.random() - 0.5) * sh * 0.08, AF.camP.y + (Math.random() - 0.5) * sh * 0.08, AF.camP.z); camera.lookAt(c.x + Math.sin(c.yaw) * 3, c.y + lerp(1.4, 3.4, k), c.z + Math.cos(c.yaw) * 3);
};
/* first person in the suit: from inside the helmet (the model is hidden), the view leans and banks with it */
AF.fpCam = function () {
  const P = AF.grp && AF.grp.userData.parts, H = P && P.suH; if (!H) return; AF.grp.updateMatrixWorld(true);
  H.userData.inner.localToWorld(_afV.set(0, 0.81 + 0.85 * 1.7, 0.85 * 0.12)); const sh = save.set.shake ? Cam.shake : 0;
  camera.position.set(_afV.x + (Math.random() - 0.5) * sh * 0.03, _afV.y + (Math.random() - 0.5) * sh * 0.03, _afV.z);
  camera.rotation.set(AF.fp * 0.6 + Cam.lookPitch, car.yaw + Math.PI + Cam.lookYaw, AF.bank * 0.35, 'YXZ'); if (typeof Cockpit !== 'undefined' && Cockpit.group) Cockpit.group.visible = false; car.ext.visible = false;
};
/* ---------- the suit's first-person HUD: thin lines and soft glow drawn over the view (an SVG), nothing blocky ---------- */
AF.fpEl = null; AF.fpN = 0;
const _afArc = (cx, cy, r, a0, a1) => { const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1); return 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 ' + (Math.abs(a1 - a0) > Math.PI ? 1 : 0) + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1); };
AF.fpHud = function (on) {
  on = on && App.mode === 'play' && save.set.hud !== false;
  if (document.body.classList.contains('afFP') !== on) document.body.classList.toggle('afFP', on);   /* inside the helmet the car's speedo and the vitals panel step aside */
  if (!on) { if (AF.fpEl && AF.fpEl.style.display !== 'none') AF.fpEl.style.display = 'none'; return; }
  if (!AF.fpEl) { const el = AF.fpEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.id = 'afFP'; el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:35'; (E.hud || document.body).appendChild(el); const st = document.createElement('style'); st.textContent = 'body.afFP #speedo,body.afFP #vit{opacity:0;pointer-events:none;transition:opacity .3s}'; document.head.appendChild(st); }
  AF.fpEl.style.display = ''; if ((AF.fpN++ & 1) === 1) return;   /* redrawn every other frame */
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.42, v = AF.spd, kmh = Math.round(toUnit(v * 3.6)), alt = Math.round(car.y - Math.max(terrainHeight(car.x, car.z), 0));
  const hdg = ((-(car.yaw + Cam.lookYaw) * 180 / Math.PI) % 360 + 360 + 180) % 360, ffp = AF.shOn ? AF.sh / AFC.SH : 0, heat = Math.min(1, AF.heat);
  let tape = ''; const tw = Math.min(260, W * 0.25);
  for (let d = -60; d <= 60; d += 5) { const a = Math.round(hdg / 5) * 5 + d, x = cx + (a - hdg) * (tw / 60); if (Math.abs(x - cx) > tw) continue; const o = (1 - Math.abs(x - cx) / tw).toFixed(2), big = ((a % 15) + 15) % 15 === 0;
    tape += '<line x1="' + x.toFixed(1) + '" y1="40" x2="' + x.toFixed(1) + '" y2="' + (big ? 52 : 46) + '" stroke="#dff6ff" stroke-opacity="' + o + '" stroke-width="1.2"/>';
    if (((a % 45) + 45) % 45 === 0) tape += '<text x="' + x.toFixed(1) + '" y="70" fill="#dff6ff" fill-opacity="' + o + '" font-size="14" text-anchor="middle">' + ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(((a / 45) % 8) + 8) % 8] + '</text>'; }
  let hx = ''; for (let i = 0; i < 12; i++) { const x = cx - 105 + i * 17.5, y = cy + R * 0.44, onH = i / 12 < ffp - 0.001; hx += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' l7 -4 l7 4 v8 l-7 4 l-7 -4z" fill="' + (onH ? '#5fd8ff' : 'none') + '" fill-opacity="0.55" stroke="#9fe8ff" stroke-opacity="' + (onH ? 0.9 : 0.3) + '" stroke-width="1"/>'; }
  let lock = ''; if (AF.lock) { _afW.set(AF.lock.x, AF.lock.y || 1, AF.lock.z).project(camera); if (_afW.z < 1) { const lx = (_afW.x * 0.5 + 0.5) * W, ly = (-_afW.y * 0.5 + 0.5) * H;
    lock = '<g transform="rotate(' + ((App.time * 40) % 360).toFixed(0) + ' ' + lx.toFixed(0) + ' ' + ly.toFixed(0) + ')"><path d="M' + (lx - 20) + ' ' + (ly - 12) + ' v-8 h8 M' + (lx + 20) + ' ' + (ly - 12) + ' v-8 h-8 M' + (lx - 20) + ' ' + (ly + 12) + ' v8 h8 M' + (lx + 20) + ' ' + (ly + 12) + ' v8 h-8" fill="none" stroke="#c58bff" stroke-width="1.6"/></g><text x="' + lx.toFixed(0) + '" y="' + (ly + 40).toFixed(0) + '" fill="#c58bff" font-size="12" text-anchor="middle">LOCKED</text>'; } }
  const sv = clamp(v / AFC.SU_BOOST, 0, 1), ah = clamp(alt / 300, 0, 1), mode = AF.suDown ? 'SETTING DOWN' : v < 2 ? 'HOVER' : 'FLIGHT';
  AF.fpEl.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  AF.fpEl.innerHTML = '<defs><radialGradient id="afVg" cx="50%" cy="50%" r="72%"><stop offset="64%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#0a0614" stop-opacity="0.88"/></radialGradient><filter id="afGl"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#afVg)"/><g filter="url(#afGl)" font-family="Rajdhani,sans-serif" font-weight="600">' + tape + '<path d="M' + (cx - 4) + ' 34 l4 5 l4 -5" fill="none" stroke="#c58bff" stroke-width="1.6"/>' +
    '<path d="' + _afArc(cx, cy, R, Math.PI * 0.82, Math.PI * 1.18) + '" fill="none" stroke="#dff6ff" stroke-opacity=".35" stroke-width="2"/><path d="' + _afArc(cx, cy, R, Math.PI * 1.18 - 0.36 * Math.PI * Math.max(0.002, sv), Math.PI * 1.18) + '" fill="none" stroke="#5fd8ff" stroke-width="3"/>' +
    '<text x="' + (cx - R - 22).toFixed(0) + '" y="' + (cy + 6) + '" fill="#fff" font-size="30" text-anchor="end">' + kmh + '</text><text x="' + (cx - R - 22).toFixed(0) + '" y="' + (cy + 26) + '" fill="#a9c7dd" font-size="13" text-anchor="end">' + unitName().toLowerCase() + '</text>' +
    '<path d="' + _afArc(cx, cy, R, -Math.PI * 0.18, Math.PI * 0.18) + '" fill="none" stroke="#dff6ff" stroke-opacity=".35" stroke-width="2"/><path d="' + _afArc(cx, cy, R, Math.PI * 0.18 - 0.36 * Math.PI * Math.max(0.002, ah), Math.PI * 0.18) + '" fill="none" stroke="#c58bff" stroke-width="3"/>' +
    '<text x="' + (cx + R + 22).toFixed(0) + '" y="' + (cy + 6) + '" fill="#fff" font-size="30">' + alt + '</text><text x="' + (cx + R + 22).toFixed(0) + '" y="' + (cy + 26) + '" fill="#a9c7dd" font-size="13">m up</text>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="2.5" fill="#fff"/>' + [0, 1, 2, 3].map((k2) => '<path d="' + _afArc(cx, cy, 18, k2 * Math.PI / 2 + 0.3, k2 * Math.PI / 2 + 1.27) + '" fill="none" stroke="#fff" stroke-width="1.6"/>').join('') +
    (heat > 0.02 ? '<path d="' + _afArc(cx, cy, 26, Math.PI * 0.6, Math.PI * 0.6 + Math.PI * 0.8 * heat) + '" fill="none" stroke="#ffb35c" stroke-width="2"/>' : '') + lock + hx +
    '<text x="' + cx + '" y="' + (cy + R * 0.44 + 34).toFixed(0) + '" fill="#a9c7dd" font-size="13" text-anchor="middle">' + (AF.shOn ? 'FORCE FIELD ' + Math.round(ffp * 100) + '%' : 'FORCE FIELD DOWN · ' + Math.ceil(AF.regenT) + ' S') + '</text>' +
    '<text x="' + cx + '" y="' + (cy - R * 0.44).toFixed(0) + '" fill="#dff6ff" fill-opacity="0.8" font-size="14" text-anchor="middle">SUIT · ' + mode + '</text></g>';
};

/* ---------- the turret ---------- */
const AF_UP = (p) => p.state !== 'down' && p.state !== 'rise' && p.state !== 'gone' && p.state !== 'dead';
AF.targets = function () {
  const L = typeof Tank !== 'undefined' && Tank.targets ? Tank.targets() : [];
  if (typeof Peds !== 'undefined') for (const p of Peds.list) if (AF_UP(p)) L.push({ x: p.x, z: p.z, y: p.y + 1, vx: (p.vx || 0), vz: (p.vz || 0), k: 'ped', o: p });
  if (typeof Zom !== 'undefined' && Zom.on && Zom.list) for (const z of Zom.list) if (z.state !== 'dead' && z.state !== 'down') L.push({ x: z.x, z: z.z, y: (z.gy || 0) + 1, k: 'zom', o: z });
  for (const d of Dyn.list) if (!d.afDead) L.push({ x: d.x, z: d.z, y: d.y + 0.8, vx: d.free ? d.vx : d.dx * d.v, vz: d.free ? d.vz : d.dz * d.v, k: 'car', o: d });
  if (typeof Police !== 'undefined') for (const u of Police.units) if (u.mode !== 'dead' && !u.blk) L.push({ x: u.x, z: u.z, y: (u.y || 0) + 0.8, vx: Math.sin(u.yaw) * (u.v || 0), vz: Math.cos(u.yaw) * (u.v || 0), k: 'pcar', o: u });
  return L;
};
AF.aim = function (dt) {
  const c = car, look = Cam.dragging || Math.abs(Cam.lookYaw) > 0.05 ? Cam.lookYaw : 0, yaw = c.yaw + look; let ay = look, ap = 0; AF.lock = null;
  const tg = AF.targets().map((t) => { const dx = t.x - c.x, dz = t.z - c.z, d = Math.hypot(dx, dz); return { t, d, da: Math.abs(angDiff(yaw, Math.atan2(dx, dz))) }; }).filter((q) => q.da < AFC.AIM && q.d > 6 && q.d < AFC.RANGE).sort((a, b) => a.da - b.da)[0];
  if (tg) { const T = tg.t, dy = (T.y || 1) - (c.y + 2); AF.lock = T; ay = clamp(angDiff(c.yaw, Math.atan2(T.x - c.x, T.z - c.z)), -2.2, 2.2); ap = Math.atan2(dy, tg.d) - (AF.fly ? AF.fp * 0.85 : 0); }
  ay = clamp(ay, -2.2, 2.2); ap = clamp(ap, -0.35, 0.6);
  AF.tY += clamp(angDiff(AF.tY, ay), -dt * 4, dt * 4); AF.tP += clamp(ap - AF.tP, -dt * 2.5, dt * 2.5);
};
const AF_R = { boat: 6, cg: 4, guard: 1.2, ped: 0.9, zom: 0.9, car: 2.4, pcar: 2.5 }, AF_DY = { guard: 1.4, ped: 1.2, zom: 1.2, car: 1.4, pcar: 1.4 };
let _afBoltGeo = null, _afBoltMat = null, _afCoreMat = null;
AF.fire = function () {
  if (AF.hh > 0.3 || AF.bh > 0.3 || AF.sbh > 0.3 || AF.sph > 0.3 || AF.blh > 0.3 || (AF.ss > 0.05 && AF.ss < 0.9) || (AF.mkh > 0.05 && AF.mkh < 0.9)) return;
  if (AF.mkh >= 0.9) { AF.fireMech(); return; }
  if (AF.ss >= 0.9) { AF.fireArm(); return; }   /* the turret lives on The Anomaly's shell: folded away in hypercar form */
  if (AF.rel > 0 || !AF.grp || !AF.grp.userData.parts || !AF.grp.userData.parts.gun) return; AF.rel = AFC.RATE;
  const g = AF.grp.userData.parts.gun.userData.inner; AF.grp.updateMatrixWorld(true); AF.side = -AF.side;
  const m = g.localToWorld(_afV.set(AF.side * 0.09, 1.99, 2.86)).clone(), f = g.localToWorld(_afW.set(AF.side * 0.09, 1.99, 3.86)).sub(m).normalize();
  if (AF.lock) { const T = AF.lock, d = Math.hypot(T.x - m.x, (T.y || 1) - m.y, T.z - m.z), tof = d / AFC.BOLT_V; f.set(T.x + (T.vx || 0) * tof - m.x, (T.y || 1) - m.y, T.z + (T.vz || 0) * tof - m.z).normalize(); }
  AF.shoot(m, f);
  if (typeof Guards !== 'undefined') for (const gd of Guards.list) if (gd.mode !== 'down' && gd.mode !== 'alert' && Math.hypot(gd.x - car.x, gd.z - car.z) < 220) { Guards.raise(gd, { x: car.x, z: car.z }); break; }
};
/* the suit's arm blaster: the arm comes up to shoot; bolts go where you look (first person: the middle of the view), or at a locked target */
AF.shoot = function (m, f) {
  AF.shots = (AF.shots || 0) + 1;
  if (!_afBoltGeo) { _afBoltGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1); _afBoltGeo.rotateX(Math.PI / 2);
    _afBoltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.35, 1.0), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    _afCoreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.92, 1), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }); }
  let glow; if (AF.brood()) { if (!AF.gooGeo) { AF.gooGeo = new THREE.SphereGeometry(1, 10, 8); AF.gooMat = new THREE.MeshStandardMaterial({ color: lc(0x48f0c0), emissive: lc(0x0c7a60), emissiveIntensity: 1, roughness: 0.15 }); }
    glow = new THREE.Mesh(AF.gooGeo, AF.gooMat); glow.scale.set(0.24, 0.24, 0.55); }   /* the Brood spits goo instead of bolts */
  else { glow = new THREE.Mesh(_afBoltGeo, _afBoltMat); const core = new THREE.Mesh(_afBoltGeo, _afCoreMat); glow.scale.set(0.16, 0.16, 4.2); core.scale.set(0.05 / 0.16, 0.05 / 0.16, 1.05); glow.add(core); } glow.frustumCulled = false; scene.add(glow);
  const B = { x: m.x, y: m.y, z: m.z, vx: f.x * AFC.BOLT_V + car.vx, vy: f.y * AFC.BOLT_V + (car.vy || 0), vz: f.z * AFC.BOLT_V + car.vz, t: 0, mesh: glow }; AF.bolts.push(B); AF.placeBolt(B);
  emit(Part.fire, m.x, m.y, m.z, f.x * 6 + car.vx, f.y * 6, f.z * 6 + car.vz, 0.07, 0.7, 2, 0.8, 0.5, 1, 1, 0);
  if (Snd.ok) { const t = Snd.ctx.currentTime; if (AF.brood()) { Snd.noiseHit(t, 0.12, 0.2, 200, 1600, Snd.sfx); Snd.tone(t, 160, 0.12, 'sine', 0.08, 800, 0.004, Snd.sfx); } else { Snd.tone(t, 1250, 0.09, 'sawtooth', 0.05, 5000, 0.002, Snd.sfx); Snd.tone(t, 420, 0.14, 'square', 0.035, 2200, 0.002, Snd.sfx); } }
};
AF.fireArm = function () {
  const P = AF.grp && AF.grp.userData.parts, E0 = P && P.suE0; if (AF.rel > 0 || !E0) return; AF.rel = AFC.RATE * 1.2; AF.armT = App.time + 0.8; AF.heat = Math.min(1.2, AF.heat + 0.06); AF.side = -AF.side;
  AF.grp.updateMatrixWorld(true); const m = E0.userData.inner.localToWorld(_afV.set(0.85 * (0.37 + AF.side * 0.045), 0.81 + 0.85 * 0.6, 0.85 * 0.1)).clone(), f = new THREE.Vector3();
  if (AF.lock) { const T = AF.lock, d = Math.hypot(T.x - m.x, (T.y || 1) - m.y, T.z - m.z), tof = d / AFC.BOLT_V; f.set(T.x + (T.vx || 0) * tof - m.x, (T.y || 1) - m.y, T.z + (T.vz || 0) * tof - m.z).normalize(); }
  else if (Cam.view === 0) camera.getWorldDirection(f); else { const yw = car.yaw + Cam.lookYaw, pt = AF.fp * 0.5 + Cam.lookPitch * 0.4; f.set(Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt)); }
  AF.shoot(m, f);
};
AF.fireMech = function () {
  const P = AF.grp && AF.grp.userData.parts; if (AF.rel > 0 || !P || !P.mkG0) return; AF.rel = AFC.RATE; AF.side = -AF.side; const i = AF.side > 0 ? 0 : 1, s = i === 0 ? 1 : -1, G2 = P['mkG' + i]; AF.grp.updateMatrixWorld(true);
  const m = G2.userData.inner.localToWorld(_afV.set(s * 0.95 + (Math.random() < 0.5 ? 0.09 : -0.09), 4.0, 1.1)).clone(), f = new THREE.Vector3();
  if (AF.lock) { const T = AF.lock, d = Math.hypot(T.x - m.x, (T.y || 1) - m.y, T.z - m.z), tof = d / AFC.BOLT_V; f.set(T.x + (T.vx || 0) * tof - m.x, (T.y || 1) - m.y, T.z + (T.vz || 0) * tof - m.z).normalize(); }
  else { const yw = car.yaw + Cam.lookYaw; f.set(Math.sin(yw), -0.08 + Cam.lookPitch * 0.4, Math.cos(yw)).normalize(); }
  AF.shoot(m, f);
};
AF.placeBolt = function (B) { B.mesh.position.set(B.x, B.y, B.z); B.mesh.lookAt(B.x + B.vx, B.y + B.vy, B.z + B.vz); };
AF.stepBolts = function (dt) {
  const TG = AF.bolts.length ? AF.targets() : null;
  for (const B of AF.bolts) {
    const n = 5, h = dt / n;
    for (let i = 0; i < n && !B.dead; i++) {
      const x0 = B.x, y0 = B.y, z0 = B.z; B.x += B.vx * h; B.y += B.vy * h; B.z += B.vz * h; B.t += h;
      /* anyone or anything along this step of its path (a bolt covers a couple of metres a step: test the whole segment, not just where it ends up) */
      const sx = B.x - x0, sz = B.z - z0, sl = sx * sx + sz * sz || 1e-6;
      for (const T of TG) { const u = clamp(((T.x - x0) * sx + (T.z - z0) * sz) / sl, 0, 1), px = x0 + sx * u, pz = z0 + sz * u, py = y0 + (B.y - y0) * u;
        if (Math.hypot(T.x - px, T.z - pz) < (AF_R[T.k] || 1.4) && Math.abs((T.y || 1) - py) < (AF_DY[T.k] || 4)) { B.x = px; B.y = py; B.z = pz; AF.boom(px, py, pz, false, B); B.dead = true; break; } }
      if (B.dead) break;
      if (B.y < Math.max(terrainHeight(B.x, B.z), 0)) { AF.boom(B.x, Math.max(B.y, terrainHeight(B.x, B.z), 0.2), B.z, terrainHeight(B.x, B.z) < 0, B); B.dead = true; break; }
      if (solidHit(B.x, B.y, B.z, 0.1)) { AF.boom(B.x, B.y, B.z, false, B); B.dead = true; break; }
      if (B.t > AFC.LIFE) B.dead = true;
    }
    if (B.dead) { scene.remove(B.mesh); continue; }
    AF.placeBolt(B); if (Math.random() < 0.5) emit(Part.spark, B.x, B.y, B.z, 0, 0, 0, 0.15, 0.25, 0.4, 0.8, 0.5, 1, 1, 0);
  }
  AF.bolts = AF.bolts.filter((B) => !B.dead);
};
/* a bolt bursting: a violet flash and sparks. Anyone close is knocked off their feet (no blood: they go down like they'd been hit by a car, and get up
   again); a car it hits is damaged, and the third hit blows it up. It also sinks Fort Bastion's patrol boats and wears down its coastal guns. */
AF.boom = function (x, y, z, water, B) {
  AF.lastBoom = { x, y, z };
  const ux = B ? B.vx : 0, uz = B ? B.vz : 0, ul = Math.hypot(ux, uz) || 1;
  if (typeof Peds !== 'undefined') for (const p of Peds.list) if (AF_UP(p) && Math.hypot(p.x - x, p.z - z) < 2.6 && Math.abs(p.y + 1 - y) < 2.5) AF.knock(p, p.x - x + ux / ul * 1.5, p.z - z + uz / ul * 1.5);
  if (typeof Zom !== 'undefined' && Zom.on && Zom.list) for (const zz of Zom.list) if (zz.state !== 'dead' && Math.hypot(zz.x - x, zz.z - z) < 2.6) Zom.hitBy(zz, (zz.x - x) * 4 + ux * 0.03, (zz.z - z) * 4 + uz * 0.03, 120);
  for (const d of Dyn.list) if (!d.afDead && Math.hypot(d.x - x, d.z - z) < 3.2 && Math.abs(d.y + 0.8 - y) < 2.5) AF.carHit(d, x, z, ux / ul, uz / ul);
  if (typeof Police !== 'undefined') for (const u of Police.units) if (u.mode !== 'dead' && !u.blk && Math.hypot(u.x - x, u.z - z) < 3.3) AF.copCarHit(u, x, z);
  if (water) for (let i = 0; i < 10; i++) emit(Part.smoke, x, 0.3, z, (Math.random() - 0.5) * 3, 3 + Math.random() * 5, (Math.random() - 0.5) * 3, 0.9, 0.6, 1.6, 0.92, 0.95, 1, 0.8, 9);
  else { for (let i = 0; i < 16; i++) emit(Part.fire, x, y, z, (Math.random() - 0.5) * 12, Math.random() * 8, (Math.random() - 0.5) * 12, 0.2 + Math.random() * 0.2, 0.9, 1.8, 0.75, 0.4, 1, 1, 2); for (let i = 0; i < 6; i++) emit(Part.smoke, x, y, z, (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3, 1.2, 1, 2.5, 0.3, 0.25, 0.35, 0.5, -0.2); sparks(x, y, z, 8, 5); }
  const d = Math.hypot(x - Pl.x, z - Pl.z); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.25, 0.35 * clamp(1.2 - d / 300, 0.05, 1), 200, 5000, Snd.sfx);
  if (typeof Tank === 'undefined') return;
  for (const b of Tank.boats) if (b.hp > 0 && Math.hypot(b.x - x, b.z - z) < 7) Tank.sink(b);
  for (const g of Tank.cg) if (g.hp > 0 && Math.hypot(g.x - x, g.z - z) < 6) { g.hp--; if (g.hp <= 0) UI.toast('Coastal gun destroyed', 'good'); }
  for (const g of Guards.list) if (g.mode !== 'down' && Math.hypot(g.x - x, g.z - z) < 3.5 && Math.abs(g.y + 1 - y) < 3) { g.mode = 'down'; g.downT = BSG.DOWN_T; g.state = 'down'; g.vx = (g.x - x) * 0.8; g.vz = (g.z - z) * 0.8; g.vy = 2; }
};

/* a person knocked off their feet: the same fall as being hit by a car (07_peds.js), no blood; they get up again after a while. An officer goes down too.
   It's a crime, of course: the police come for you */
AF.knock = function (p, dx, dz, why) {
  const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  if (p.cop) { Police.copDown(p, dx, dz); Wanted.crime('Shooting at an officer', 3); return; }
  if (typeof Fight !== 'undefined') Fight.clear(p); if (p.reg && typeof Rel !== 'undefined') Rel.hurt(p.reg.id, 25, 'you knocked them down with your turret', 1800);
  p.state = 'down'; p.t = 0; p.air = true; p.vx = dx * 4 + (Math.random() - 0.5); p.vz = dz * 4 + (Math.random() - 0.5); p.vy = 3.2 + Math.random(); p.spin = (Math.random() < 0.5 ? -1 : 1) * 5; p.tilt = 0; p.crossing = false; p.onRoad = false;
  p.report = Math.random() < 0.5; Wanted.crime(why || 'Shooting at people', 2, p);
};
/* a car hit by bolts: it lurches and smokes; the third hit blows it up, tips it over and leaves it a burnt-out shell */
AF.CHAR = null;
AF.carHit = function (d, x, z, ux, uz) {
  d.afHp = (d.afHp == null ? 3 : d.afHp) - 1; d.stun = Math.max(d.stun || 0, 2.5); sparks(x, d.y + 1, z, 10, 4);
  if (d.afHp > 0) { emit(Part.smoke, d.x, d.y + 1.2, d.z, 0, 1.5, 0, 1.5, 0.8, 2.5, 0.15, 0.15, 0.15, 0.6, -0.3); return; }
  d.afDead = true; if (!d.free) Crash.wreck(d, { x: d.x, z: d.z, vx: (d.free ? d.vx : d.dx * d.v) + ux * 7, vz: (d.free ? d.vz : d.dz * d.v) + uz * 7, w: (Math.random() - 0.5) * 4, imp: 12, hx: x, hz: z });
  AF.blow(d.mesh, d.x, d.y, d.z, { d }); Wanted.crime('Blowing up a car', 2);
};
AF.copCarHit = function (u, x, z) {
  u.hp -= 40; sparks(x, (u.y || 0) + 1, z, 10, 4); Wanted.crime('Shooting at police', 3);
  if (u.hp > 0) return; u.mode = 'dead'; u.deadT = 0; for (const p of u.cops) Fight.release(p); u.cops.length = 0; Wanted.crime('Wrecked a patrol car', 3);
  AF.blow(u.g, u.x, u.y || 0, u.z, { u }); UI.toast('Patrol car destroyed', 'info');
};
/* the blast: a fireball, smoke and debris; the car jumps, rolls (sometimes onto its roof) and burns, its paint charred black */
AF.burning = [];
AF.blow = function (mesh, x, y, z, ref) {
  if (!AF.CHAR) AF.CHAR = new THREE.MeshStandardMaterial({ color: lc(0x1c1a19), roughness: 0.95, metalness: 0.1 });
  if (mesh) mesh.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material && !(o.material.transparent && o.material.blending === THREE.AdditiveBlending)) o.material = AF.CHAR; });
  for (let i = 0; i < 70; i++) emit(Part.fire, x, y + 1, z, (Math.random() - 0.5) * 16, Math.random() * 12, (Math.random() - 0.5) * 16, 0.4 + Math.random() * 0.5, 2.6, 4.5, 1, 0.5 + Math.random() * 0.3, 0.15, 1, 2);
  for (let i = 0; i < 40; i++) emit(Part.smoke, x, y + 1, z, (Math.random() - 0.5) * 8, 2 + Math.random() * 6, (Math.random() - 0.5) * 8, 3 + Math.random() * 2, 2.5, 6, 0.1, 0.09, 0.08, 0.85, -0.3);
  sparks(x, y + 1, z, 30, 9); const dd = Math.hypot(x - Pl.x, z - Pl.z); Cam.shake = Math.max(Cam.shake, clamp(1.8 - dd / 50, 0, 1.8));
  if (Snd.ok) { const t = Snd.ctx.currentTime, kk = clamp(1.3 - dd / 400, 0.1, 1); Snd.noiseHit(t, 1.4, 0.9 * kk, 0, 300, Snd.sfx); Snd.noiseHit(t + 0.04, 0.5, 0.5 * kk, 300, 4000, Snd.sfx); }
  const flip = Math.random() < 0.45; AF.burning.push(Object.assign({ mesh, t: 0, hy: 0, vy: 6 + Math.random() * 3, roll: 0, rollT: flip ? Math.PI * (Math.random() < 0.5 ? -1 : 1) : (Math.random() - 0.5) * 0.5, lift: 0 }, ref));
};
AF.stepBurning = function (dt) {
  for (const b of AF.burning) {
    b.t += dt; const m = b.mesh; if (!m || !m.parent || b.t > 60) { b.done = true; continue; }
    if (b.hy > 0 || b.vy > 0) { b.vy -= G * dt; b.hy = Math.max(0, b.hy + b.vy * dt); if (b.hy === 0) b.vy = b.vy < -3 ? -b.vy * 0.25 : 0; }
    b.roll += (b.rollT - b.roll) * Math.min(1, dt * (b.hy > 0 ? 3 : 8)); const lift = (1 - Math.cos(b.roll)) * 0.72;
    const base = b.setY != null && Math.abs(m.position.y - b.setY) < 1e-5 ? b.baseY : m.position.y; b.baseY = base; m.position.y = b.setY = base + b.hy + lift; m.rotation.z = b.roll;   /* (the traffic code may or may not have placed it again this frame) */
    const px = m.position.x, py = m.position.y - lift * 0.5, pz = m.position.z;
    if (b.t < 25 && Math.random() < dt * 30) emit(Part.fire, px + (Math.random() - 0.5) * 1.6, py + 0.9, pz + (Math.random() - 0.5) * 1.6, 0, 1.5 + Math.random(), 0, 0.5, 1.2, 1.8, 1, 0.45, 0.12, 0.9, -2);
    if (b.t < 45 && Math.random() < dt * 16) emit(Part.smoke, px, py + 1.3, pz, (Math.random() - 0.5) * 0.6, 2, (Math.random() - 0.5) * 0.6, 3, 1, 3.5, 0.08, 0.08, 0.08, 0.6, -0.4);
  }
  AF.burning = AF.burning.filter((b) => !b.done);
};

/* ---------- the force field ---------- */
/* the bubble: a Goldberg sphere of hexagon tiles (the dual of a finely split icosahedron: one tile round each of its corners; twelve of them are pentagons), each tile
   a translucent blue pane with a bright rim and a gap to its neighbours. Every tile has its own health: hits crack the tiles round where they land, and the worst
   hit ones pop out, leaving holes. A crack canvas (laid over the sphere by direction) carries the crack lines across them. */
AF.cv = null; AF.tex = null; AF.mat = null; AF.geo = null; AF.tiles = null;
AF.makeShield = function () {
  const cv = AF.cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
  AF.tex = new THREE.CanvasTexture(cv); AF.tex.generateMipmaps = false; AF.tex.minFilter = THREE.LinearFilter;
  /* the corners of the split icosahedron, merged, and the faces round each */
  const ico = new THREE.IcosahedronGeometry(1, 6), pa = ico.attributes.position.array, key = (x, y, z) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
  const vid = new Map(), V = [], F = [];
  for (let i = 0; i < pa.length; i += 9) { const f = []; for (let j = 0; j < 3; j++) { const x = pa[i + j * 3], y = pa[i + j * 3 + 1], z = pa[i + j * 3 + 2], k = key(x, y, z); if (!vid.has(k)) { vid.set(k, V.length); V.push(new THREE.Vector3(x, y, z).normalize()); } f.push(vid.get(k)); } F.push(f); }
  const around = V.map(() => []), cen = F.map((f) => new THREE.Vector3().add(V[f[0]]).add(V[f[1]]).add(V[f[2]]).normalize());
  F.forEach((f, i) => { for (const v of f) around[v].push(i); });
  const pos = [], edge = [], hp = [], tiles = [], t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q = new THREE.Vector3();
  V.forEach((c, vi) => {
    t1.set(Math.abs(c.y) < 0.9 ? 0 : 1, Math.abs(c.y) < 0.9 ? 1 : 0, 0).cross(c).normalize(); t2.copy(c).cross(t1);
    const ring = around[vi].map((fi) => cen[fi]).sort((A, B) => Math.atan2(q.copy(A).dot(t2), q.copy(A).dot(t1)) - Math.atan2(q.copy(B).dot(t2), q.copy(B).dot(t1)));
    const pts = ring.map((r) => r.clone().sub(c).multiplyScalar(0.86).add(c).normalize()), start = pos.length / 3;
    for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; pos.push(c.x, c.y, c.z, A.x, A.y, A.z, B.x, B.y, B.z); edge.push(0, 1, 1); hp.push(1, 1, 1); }
    tiles.push({ c, start, n: pts.length * 3, hp: 1 });
  });
  const geo = AF.geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.slice(), 3));
  geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); geo.setAttribute('aHp', new THREE.Float32BufferAttribute(hp, 1)); AF.tiles = tiles; ico.dispose();
  AF.mat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(0.22, 0.62, 1.0) }, uA: { value: 0.5 }, uFlash: { value: 0 }, uT: { value: 0 }, uHit: { value: new THREE.Vector3(0, 0, 1) }, uCrack: { value: AF.tex } },
    vertexShader: 'attribute float aEdge; attribute float aHp; varying float vE; varying float vH; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vE = aEdge; vH = aHp; vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uA; uniform float uFlash; uniform float uT; uniform vec3 uHit; uniform sampler2D uCrack; varying float vE; varying float vH; varying vec3 vN; varying vec3 vV; varying vec3 vP;\n' +
      'void main(){ if (vH <= 0.0) discard; vec3 n = normalize(vN), v = normalize(vV); float fr = pow(1.0 - abs(dot(n, v)), 2.0);\n' +
      ' vec3 d = normalize(vP); float u = atan(d.z, -d.x) / 6.2831853; u = u < 0.0 ? u + 1.0 : u; float cr = texture2D(uCrack, vec2(u, 1.0 - acos(clamp(d.y, -1.0, 1.0)) / 3.1415927)).r;\n' +
      ' float rim = smoothstep(0.72, 0.97, vE); float sweep = 0.5 + 0.5 * sin(vP.y * 5.0 + vP.x * 2.0 - uT * 2.2); float hd = distance(d, uHit);\n' +
      ' float rip = uFlash * (smoothstep(0.85, 0.0, hd) * 0.7 + smoothstep(0.1, 0.0, abs(hd - (1.0 - uFlash) * 1.6)));\n' +
      ' float hurt = 1.0 - vH; float a = uA * (0.07 + 0.16 * fr + rim * (0.38 + 0.45 * fr) * (0.7 + 0.3 * sweep)) + rip * (0.25 + rim * 0.6) + cr * 0.85 + hurt * (0.12 + 0.4 * rim);\n' +
      ' vec3 col = mix(uCol, vec3(0.85, 0.95, 1.0), clamp(rim * 0.35 + cr * 0.8 + rip * 0.4 + hurt * 0.5, 0.0, 1.0)); gl_FragColor = vec4(col, clamp(a, 0.0, 0.95)); }',
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide
  });
};
AF.attach = function (grp) {
  if (grp.userData.afShield) { AF.grp = grp; return; } if (!AF.mat) AF.makeShield();
  const m = new THREE.Mesh(AF.geo, AF.mat); m.name = 'afShield'; m.renderOrder = 10; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; grp.add(m); grp.userData.afShield = m; AF.grp = grp; AF.shieldLook(0);
};
/* a point on the shield, as a direction from its middle in its own space, to the crack canvas (the sphere's own uv) */
AF.dirOf = function (P) {
  const m = AF.grp && AF.grp.userData.afShield; if (!m || !P) { const a = Math.random() * TAU; return new THREE.Vector3(Math.sin(a) * 0.6, 0.3 + Math.random() * 0.3, Math.cos(a)).normalize(); }
  m.updateMatrixWorld(true); return m.worldToLocal(P.clone()).normalize();
};
AF.crack = function (dir, dmg) {
  const g = AF.cv.getContext('2d'), W = AF.cv.width, H = AF.cv.height, u = ((Math.atan2(dir.z, -dir.x) / TAU) % 1 + 1) % 1, v = Math.acos(clamp(dir.y, -1, 1)) / Math.PI;
  const x0 = u * W, y0 = v * H, n = Math.min(9, 3 + Math.round(dmg / 6)), len = 30 + dmg * 5;
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 4;
  /* the cracks are laid out first, then drawn three times (shifted a canvas-width either way) so one that crosses the seam carries on round the other side */
  const segs = [];
  const branch = (x, y, a, L, w, depth) => {
    const pts = [[x, y]]; let px = x, py = y;
    for (let s = 0; s < L; s += 9) { a += (Math.random() - 0.5) * 0.7; px += Math.cos(a) * 9; py = clamp(py + Math.sin(a) * 5, 2, H - 2); pts.push([px, py]);
      if (depth < 2 && Math.random() < 0.12) branch(px, py, a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), L * 0.45, w * 0.6, depth + 1); }
    segs.push({ pts, w });
  };
  for (let i = 0; i < n; i++) branch(x0, y0, (i / n) * TAU + Math.random() * 0.5, len * (0.6 + Math.random() * 0.6), 2.4 + dmg * 0.05, 0);
  for (const ox of [-W, 0, W]) {
    for (const sg of segs) { g.lineWidth = sg.w; g.beginPath(); g.moveTo(sg.pts[0][0] + ox, sg.pts[0][1]); for (let i = 1; i < sg.pts.length; i++) g.lineTo(sg.pts[i][0] + ox, sg.pts[i][1]); g.stroke(); }
    g.lineWidth = 2; g.beginPath(); g.arc(x0 + ox, y0, 6 + dmg * 0.4, 0, TAU); g.stroke();   /* the dent where it struck */
  }
  AF.tex.needsUpdate = true;
};
AF.damage = function (dmg, P) {
  if (!AF.shOn || dmg <= 0) return; if (!AF.mat) AF.makeShield();
  const dir = AF.dirOf(P); AF.sh -= dmg; AF.flash = 1; AF.mat.uniforms.uHit.value.copy(dir); AF.crack(dir, dmg);
  AF.hurtTiles(dir, dmg);
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.tone(t, 180 + Math.random() * 40, 0.25, 'sine', 0.12, 1200, 0.002, Snd.sfx); Snd.noiseHit(t, 0.15, 0.2, 2500, 9000, Snd.sfx); }
  if (AF.sh <= 0) AF.shatter();
};
/* the tiles round the hit lose health; the worst hit pop out of the bubble (a shard flies off where each was) */
AF.hurtTiles = function (dir, dmg) {
  if (!AF.tiles) return; const R = 0.3 + dmg * 0.006, at = AF.geo.attributes.aHp, m = AF.grp && AF.grp.userData.afShield; let popped = 0;
  for (const T of AF.tiles) { if (T.hp <= 0) continue; const d = T.c.distanceTo(dir); if (d > R) continue;
    T.hp -= dmg / 45 * (1 - d / R) * (0.7 + Math.random() * 0.6); if (T.hp <= 0) { T.hp = 0; popped++; if (m && popped < 12) AF.tileShard(m, T.c); }
    for (let i = 0; i < T.n; i++) at.array[T.start + i] = T.hp > 0 ? Math.max(0.05, T.hp) : 0; }
  at.needsUpdate = true;
};
/* a hit: the shield takes it (and the car none) */
AF.absorb = function (c, v, land) {
  if (c !== car || !AF.up()) return false;
  const dmg = land ? Math.max(0, v - 9) * 2 : Math.max(0, v - 2) * 1.6; if (dmg <= 0) return true;
  _afW.set(land ? c.x : (c.cx != null ? c.cx : c.x), c.y + (land ? 0.2 : 1.4), land ? c.z : (c.cz != null ? c.cz : c.z));
  AF.damage(dmg, _afW); Cam.shake = Math.max(Cam.shake, Math.min(1.6, v * 0.07));
  for (let i = 0; i < Math.min(30, 6 + v * 1.5); i++) emit(Part.spark, _afW.x, _afW.y, _afW.z, (Math.random() - 0.5) * 9, Math.random() * 6, (Math.random() - 0.5) * 9, 0.3, 0.3, 0.5, 0.8, 0.55, 1, 1, 6);
  return true;
};
AF.shatter = function () {
  AF.shOn = false; AF.sh = 0; AF.regenT = AFC.REGEN; AF.flash = 0;
  const m = AF.grp && AF.grp.userData.afShield; if (m) { m.updateMatrixWorld(true); AF.burst(m); m.visible = false; }
  UI.banner('FORCE FIELD SHATTERED', 'It rebuilds in ' + AFC.REGEN + ' s · or at once in your garage'); Cam.shake = Math.max(Cam.shake, 1.4);
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 1.2, 0.7, 2000, 12000, Snd.sfx); Snd.noiseHit(t + 0.05, 0.5, 0.5, 400, 4000, Snd.sfx); [1900, 1500, 1100, 700, 400].forEach((f, i) => Snd.tone(t + i * 0.05, f, 0.5, 'triangle', 0.05, 8000, 0.002, Snd.sfx)); }
};
/* the shards: blue glass hexagons that fly out, tumble, fall and fade */
let _afShardGeo = null;
AF.shardMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.78, 1), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
AF.shardOne = function (set, p, o, sp) {
  if (!_afShardGeo) _afShardGeo = new THREE.CircleGeometry(0.5, 6);
  const s = new THREE.Mesh(_afShardGeo, set.mat), sz = 0.35 + Math.random() * 0.45; s.scale.set(sz, sz, sz); s.position.copy(p); s.lookAt(p.x + o.x, p.y + o.y, p.z + o.z); s.frustumCulled = false; scene.add(s);
  set.list.push({ s, vx: o.x * sp + car.vx, vy: o.y * sp + 3 + Math.random() * 4, vz: o.z * sp + car.vz, rx: (Math.random() - 0.5) * 14, ry: (Math.random() - 0.5) * 14 });
};
AF.tileShard = function (m, c) {
  m.updateMatrixWorld(true); const p = m.localToWorld(c.clone()), o = p.clone().sub(m.getWorldPosition(new THREE.Vector3())).normalize();
  let set = AF.shards.find((q) => q.t < 0.05 && q.small); if (!set) { set = { mat: AF.shardMat(), t: 0, list: [], small: true }; AF.shards.push(set); } AF.shardOne(set, p, o, 4 + Math.random() * 5);
};
AF.burst = function (m) {
  const set = { mat: AF.shardMat(), t: 0, list: [] }; AF.shards.push(set); const c = m.getWorldPosition(new THREE.Vector3());
  for (const T of AF.tiles || []) { if (T.hp <= 0 || Math.random() > 0.4) continue; const p = m.localToWorld(T.c.clone()); if (p.y < c.y - 1.4) continue; AF.shardOne(set, p, p.clone().sub(c).normalize(), 6 + Math.random() * 12); }
  for (let i = 0; i < 60; i++) emit(Part.spark, car.x, car.y + 1.6, car.z, (Math.random() - 0.5) * 22, Math.random() * 12, (Math.random() - 0.5) * 22, 0.5, 0.35, 0.6, 0.5, 0.8, 1, 1, 8);
};
AF.stepShards = function (dt) {
  for (const set of AF.shards) {
    set.t += dt; set.mat.opacity = 0.9 * Math.max(0, 1 - set.t / 1.8);
    for (const q of set.list) { q.vy -= G * dt; q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.position.z += q.vz * dt; q.s.rotation.x += q.rx * dt; q.s.rotation.y += q.ry * dt;
      const gh = Math.max(terrainHeight(q.s.position.x, q.s.position.z), 0); if (q.s.position.y < gh) { q.s.position.y = gh; q.vy *= -0.3; q.vx *= 0.6; q.vz *= 0.6; } }
    if (set.t > 1.8) { for (const q of set.list) scene.remove(q.s); set.mat.dispose(); set.done = true; }
  }
  AF.shards = AF.shards.filter((s) => !s.done);
};
AF.restore = function (msg) {
  const was = AF.shOn && AF.sh >= AFC.SH; AF.shOn = true; AF.sh = AFC.SH; AF.regenT = 0; AF.grow = 0;
  if (AF.cv) { const g = AF.cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, AF.cv.width, AF.cv.height); AF.tex.needsUpdate = true; }
  if (AF.tiles) { for (const T of AF.tiles) T.hp = 1; const at = AF.geo.attributes.aHp; at.array.fill(1); at.needsUpdate = true; }
  const m = AF.grp && AF.grp.userData.afShield; if (m) m.visible = true;
  if (!was && AF.mine()) { UI.toast(msg, 'good'); if (Snd.ok) { const t = Snd.ctx.currentTime; [330, 494, 659, 988].forEach((f, i) => Snd.tone(t + i * 0.08, f, 0.3, 'sine', 0.06, 6000, 0.01, Snd.sfx)); } }
};
/* its look: a blue bubble; it flickers when nearly gone, ripples where it's hit, grows back in when it rebuilds; wider and flatter in jet mode (to cover the wings) */
AF.shieldLook = function (dt) {
  const m = AF.grp && AF.grp.userData.afShield; if (!m || !AF.mat) return; m.visible = AF.shOn && !Foot.on;
  const f = AF.sh / AFC.SH, U = AF.mat.uniforms, e = AF.k * AF.k * (3 - 2 * AF.k), gr = 0.35 + 0.65 * AF.grow;
  U.uCol.value.setRGB(0.22, 0.62, 1.0).lerp(_afC.setRGB(0.15, 0.35, 0.95), 1 - f);
  U.uA.value = (0.85 + (1 - f) * 0.2) * (f < 0.3 && Math.random() < 0.25 ? 0.35 : 1) * (0.5 + 0.5 * gr); U.uFlash.value = AF.flash; U.uT.value = App.time;
  const hs = AF.hh * AF.hh * (3 - 2 * AF.hh);   /* the hypercar: the bubble pulls in tight round the car body */
  m.position.set(0, lerp(1.55 + e * 0.1, 0.76, hs), lerp(0.15, -0.08, hs)); m.scale.set(lerp(lerp(2.95, 4.2, e), 1.5, hs) * gr, lerp(lerp(2.45, 1.7, e), 0.95, hs) * gr, lerp(3.75, 2.9, hs) * gr); void dt;
  /* the boat: wrapped tight round the hull; the suit: a slim capsule round the figure, leaning and banking with it */
  const hb = AF.bh * AF.bh * (3 - 2 * AF.bh), hu = AF.ss * AF.ss * (3 - 2 * AF.ss);
  if (hb > 0) { m.position.set(0, lerp(m.position.y, 0.42, hb), lerp(m.position.z, 0.15, hb)); m.scale.set(lerp(m.scale.x, 1.3 * gr, hb), lerp(m.scale.y, 0.95 * gr, hb), lerp(m.scale.z, 3.45 * gr, hb)); }
  const hsb = AF.sbh * AF.sbh * (3 - 2 * AF.sbh); if (hsb > 0) { m.position.set(0, lerp(m.position.y, 0.55, hsb), lerp(m.position.z, -0.1, hsb)); m.scale.set(lerp(m.scale.x, 1.25 * gr, hsb), lerp(m.scale.y, 1.15 * gr, hsb), lerp(m.scale.z, 3.6 * gr, hsb)); }
  const hbl = AF.blh * AF.blh * (3 - 2 * AF.blh); if (hbl > 0) { m.position.set(0, lerp(m.position.y, 1.05, hbl), lerp(m.position.z, 0, hbl)); m.scale.set(lerp(m.scale.x, 1.55 * gr, hbl), lerp(m.scale.y, 1.55 * gr, hbl), lerp(m.scale.z, 1.55 * gr, hbl)); }
  const hsp = AF.sph * AF.sph * (3 - 2 * AF.sph); if (hsp > 0) { m.position.set(0, lerp(m.position.y, 1.25, hsp), lerp(m.position.z, 0, hsp)); m.scale.set(lerp(m.scale.x, 2.0 * gr, hsp), lerp(m.scale.y, 1.7 * gr, hsp), lerp(m.scale.z, 2.0 * gr, hsp)); }
  const hhb = AF.hbh * AF.hbh * (3 - 2 * AF.hbh); if (hhb > 0) { m.position.set(0, lerp(m.position.y, 0.75, hhb), lerp(m.position.z, 0, hhb)); m.scale.set(lerp(m.scale.x, 0.8 * gr, hhb), lerp(m.scale.y, 0.85 * gr, hhb), lerp(m.scale.z, 2.25 * gr, hhb)); m.rotation.z = AF.hb ? AF.hbLean * hhb : 0; m.position.x = -m.position.y * Math.sin(m.rotation.z); }
  const hmk = AF.mkh * AF.mkh * (3 - 2 * AF.mkh); if (hmk > 0) { m.position.set(0, lerp(m.position.y, 2.55, hmk), lerp(m.position.z, 0.1, hmk)); m.scale.set(lerp(m.scale.x, 1.75 * gr, hmk), lerp(m.scale.y, 2.75 * gr, hmk), lerp(m.scale.z, 1.6 * gr, hmk)); }
  const ln = AF.su ? clamp(AF.spd / 55, 0, 1) * 1.15 * clamp((AF.ss - 0.85) / 0.15, 0, 1) : 0, py = 0.81 + 0.85 * 0.85;
  m.rotation.set(ln * hu, 0, AF.su ? -(AF.bank || 0) * 0.7 * hu : 0);
  if (hu > 0) { m.position.set(0, lerp(m.position.y, py - 0.31 * Math.cos(ln), hu), lerp(m.position.z, -0.31 * Math.sin(ln), hu)); m.scale.set(lerp(m.scale.x, 0.66 * gr, hu), lerp(m.scale.y, 1.34 * gr, hu), lerp(m.scale.z, 0.62 * gr, hu)); }
};

/* ---------- the HUD: a force field bar just above the car's health bar (only for this car), and the prompt ---------- */
AF.hud = function (on) {
  const M = document.getElementById('ffM'), B = document.getElementById('ffBar'); if (!M || !B) return;
  if (!on) { if (!M.hidden) M.hidden = true; return; } if (M.hidden) M.hidden = false;
  const f = AF.sh / AFC.SH, w = (AF.shOn ? clamp(f, 0, 1) * 100 : (1 - AF.regenT / AFC.REGEN) * 100).toFixed(0) + '%'; if (B.style.width !== w) B.style.width = w;
  M.classList.toggle('down', !AF.shOn); M.classList.toggle('low', AF.shOn && f < 0.3);
  const t = AF.shOn ? 'Force field ' + Math.round(f * 100) + '%' : 'Force field down · rebuilding in ' + Math.ceil(AF.regenT) + ' s · the car takes extra damage'; if (M.title !== t) M.title = t;
};
AF.prompt = function (pr) {
  if (!AF.mine() || !AF.free()) return false; let h = null; const T = TouchIn.on;
  if (AF.bl) h = AF.hintT > 0 ? '<em>BALL</em> W rolls · A/D steer · Shift boosts · Space jumps · bounces off walls · 0 or 1 back' : null;
  else if (AF.spi) h = AF.spMode === 'wall' ? '<em>SPIDER</em> On the wall · W up · S down · A/D sideways · Space jumps off' : AF.hintT > 0 ? '<em>SPIDER</em> Walk into a wall to climb it · Shift scuttles · 9 or 1 back to the car' : null;
  else if (AF.hb) h = AF.hintT > 0 ? '<em>HOVER-BIKE</em> Nimble · leans into turns · slips through gaps · 8 or 1 back to the car' : null;
  else if (AF.mk) h = AF.hintT > 0 ? '<em>MECH</em> W/S walk · Shift strides · A/D turn · Space stomp · B fires the shoulder cannons · 7 or 1 back to the car' : null;
  else if (AF.sb) h = AF.sbUp ? '<em>SUB</em> Surfacing…' : AF.hintT > 0 ? '<em>SUB</em> W thrust · A/D turn · Space up · Z dive · Shift boost · C first person · 4 surfaces into the boat' : '<em>SUB</em> ' + Math.max(0, Math.round(-car.y - 0.55)) + ' m down · ' + Math.round(toUnit(Math.abs(AF.sv) * 3.6)) + ' ' + unitName().toLowerCase();
  else if (AF.su) h = AF.suDown ? '<em>SUIT</em> Setting down · J to keep flying' : AF.hintT > 0 ? '<em>SUIT</em> W thrust · A/D bank · Space up · Z down · let go to hover · Shift boost · B fires · C first person · J sets down' : null;
  else if (AF.bt) h = AF.hintT > 0 ? '<em>BOAT</em> W throttle · S slow / reverse · A/D steer · Shift boost · up on its foils over 45 km/h · drive onto land (or N in the shallows) to change back · J suit' : null;
  else if (AF.fly) h = AF.mode === 'down' ? '<em>JET</em> Setting down · X to keep flying' : AF.hintT > 0 ? '<em>JET</em> W thrust · S slow · A/D bank · Space climb · Z dive · Shift boost · B fires · X sets down' : '<em>JET</em> ' + Math.round(toUnit(AF.spd * 3.6)) + ' ' + unitName().toLowerCase() + ' · ' + Math.round(car.y - Math.max(terrainHeight(car.x, car.z), 0)) + ' m up · X sets down';
  else if (AF.hintT > 0) h = AF.hy ? '<em>HYPERCAR</em> Space jumps · a tight force field wraps it · H changes back · X takes off' : '<em>ANOMALY</em> ' + (T ? '' : 'Forms on the number keys: 1 car · 2 hypercar · 3 jet · 4 boat · 5 sub · 6 suit · 7 mech · 8 bike · 9 spider · 0 ball · ') + 'B or click fires the nose turret';
  else if (!AF.shOn) h = '<em>FORCE FIELD</em> Shattered · rebuilding in ' + Math.ceil(AF.regenT) + ' s, or drive into your garage';
  if (!h) return false; if (AF.brood()) h = AF.bw(h); if (pr._h !== h) { pr._h = h; pr.innerHTML = h; } pr.hidden = false; return true;
};
