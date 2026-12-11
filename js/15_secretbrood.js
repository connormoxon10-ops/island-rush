/* ===== The Brood's body (BR): one living body that physically reshapes into each of its forms, drawn in place of the Anomaly's model.
   A skin whose shape is a handful of numbers, limbs that are chains of segments rooted in it (slot 0 the tail, 1-12 limbs, 13 the anglerfish's lure),
   fins, eyes that slide over the skin (or ride up stalks), a jaw with teeth, spikes, glowing spots, ink. Each form is a set of those numbers; the
   change between two forms mixes them, each part on its own clock, while the skin lumps and thins, the eyes shut, and new limbs twitch after.
   Which form it's becoming follows the Anomaly's form blends (15_secretfly.js): hypercar = eel, sub = anglerfish, suit = jellyfish, mech = crab,
   hover-bike = squid, spider = octopus, ball = pufferfish; the jet and the boat keep the car's shape with its fins spread or dipped. ===== */
const BR = {};
const _bdV = new THREE.Vector3(), _bdA = new THREE.Vector3(), _bdB = new THREE.Vector3(), _bdZ = new THREE.Vector3(0, 0, 1), _bdY = new THREE.Vector3(0, 1, 0), _bdE = new THREE.Euler();
BR.sg = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a))); BR.sm = (a, b, x) => { const k = BR.sg(a, b, x); return k * k * (3 - 2 * k); }; BR.lerp = (a, b, k) => a + (b - a) * k;
BR.NSEG = [16, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 5];

/* the skin's point in direction d (body space), with the change's lumps */
BR.surf = function (c, d, out, T) {
  let x = d.x, y = d.y, z = d.z; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let px = x * c.rx, py = y * c.ry, pz = z * c.rz;
  if (z < 0) { const f = 1 - c.tb * Math.pow(-z, 1.5); px *= f; py *= f; } else { const f = 1 - c.tf * Math.pow(z, 1.5); px *= f; py *= f; }
  if (y < 0) { py *= 1 - c.flat * 0.85; if (c.bell > 0) py = BR.lerp(py, -py * 0.55 + 0.08 * c.ry, c.bell); }
  if (c.bul > 0) { const n = Math.sin(x * 5 + T * 1.7) * Math.sin(y * 4 - T * 1.3) * Math.sin(z * 6 + T * 2.1); px *= 1 + n * c.bul; py *= 1 + n * c.bul; pz *= 1 + n * c.bul; }
  _bdE.set(c.tilt, 0, 0); _bdV.set(px, py, pz).applyEuler(_bdE); return out.set(_bdV.x + c.cx, _bdV.y + c.cy, _bdV.z + c.cz);
};

/* ---------- building one body (on a Brood model) ---------- */
BR.mats = function () {
  if (BR.M) return BR.M; const s = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lc(c), roughness: r, metalness: m }, o || {}));
  BR.M = { spot: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.31, 0.91, 1) }), eye: s(0x020406, 0.05, 0.9), pale: s(0xcfd8dc, 0.4, 0), glass: s(0x3fb8e8, 0.1, 0, { transparent: true, opacity: 0.55, emissive: lc(0x0a4a70), side: THREE.DoubleSide }),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.96, 1) }), SPH: new THREE.SphereGeometry(1, 16, 12), CONE: new THREE.ConeGeometry(1, 1, 8) }; return BR.M;
};
BR.build = function (grp) {
  const M = BR.mats(), K = { root: new THREE.Group() }; K.root.name = 'brood'; grp.add(K.root); const R = K.root, SPH = M.SPH, CONE = M.CONE;
  /* each body has its own skin materials (they thin and change colour as it changes) */
  K.skin = new THREE.MeshStandardMaterial({ color: lc(0x101a24), roughness: 0.2, metalness: 0.25, transparent: true, side: THREE.DoubleSide }); K.limb = K.skin.clone(); K.shell = new THREE.MeshStandardMaterial({ color: lc(0x14222e), roughness: 0.15, metalness: 0.4, transparent: true });
  K.geo = new THREE.SphereGeometry(1, 56, 40); K.dirs = K.geo.attributes.position.array.slice(); K.core = new THREE.Mesh(K.geo, K.skin); K.core.castShadow = true; K.core.frustumCulled = false; R.add(K.core);
  const mesh = (p, g, m) => { const o = new THREE.Mesh(g, m); p.add(o); return o; };
  K.limbs = BR.NSEG.map((n) => { const root = new THREE.Group(); R.add(root); const segs = []; let par = root; for (let j = 0; j < n; j++) { const g = new THREE.Group(); par.add(g); const m = mesh(g, SPH, K.limb); m.castShadow = true; const sp = mesh(g, SPH, M.spot); sp.scale.setScalar(0.035); segs.push({ g, m, sp }); par = g; }
    const tip = new THREE.Group(); R.add(tip); const fin = new THREE.Group(); tip.add(fin); for (const s of [1, -1]) { const f = mesh(fin, SPH, K.limb); f.position.set(0, s * 0.42, -0.3); f.scale.set(0.04, 0.6, 0.22); f.rotation.x = -s * 0.75; }
    const claw = new THREE.Group(); tip.add(claw); const cb = mesh(claw, SPH, K.shell); cb.position.z = 0.3; cb.scale.set(0.3, 0.26, 0.5); const ct = mesh(claw, CONE, K.shell); ct.position.set(0, 0.13, 0.85); ct.scale.set(0.12, 0.55, 0.09); const cl = mesh(claw, CONE, K.shell); cl.position.set(0, -0.1, 0.8); cl.scale.set(0.1, 0.45, 0.08);
    const bulb = mesh(tip, SPH, M.bulb); return { root, segs, tip, fin, claw, ct, cl, bulb }; });
  K.fins = [0, 1, 2].map(() => { const m = mesh(R, SPH, K.skin); m.castShadow = true; return m; });
  const eye = () => { const g = new THREE.Group(); R.add(g); mesh(g, SPH, M.eye); const pu = mesh(g, SPH, M.spot); pu.position.z = 0.85; pu.scale.setScalar(0.32); return { g, pu }; };
  K.eyes = [eye(), eye()]; K.extra = Array.from({ length: 10 }, eye);
  K.jaw = new THREE.Group(); R.add(K.jaw); const jm = mesh(K.jaw, SPH, K.skin); jm.position.set(0, -0.15, 0.35); jm.scale.set(1.0, 0.38, 0.75);
  K.teeth = []; for (let i = 0; i < 18; i++) { const a = ((i % 9) / 8 - 0.5) * 2.2, m = mesh(i < 9 ? K.jaw : R, CONE, M.pale); K.teeth.push({ m, a, up: i < 9 }); }
  K.spikes = []; for (let i = 0; i < 80; i++) { const y = 1 - 2 * (i + 0.5) / 80, r = Math.sqrt(1 - y * y), a = i * 2.4; K.spikes.push({ m: mesh(R, CONE, K.shell), d: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), th: ((i * 37) % 23) / 23 }); }
  K.spots = []; for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) K.spots.push({ m: mesh(R, SPH, M.spot), d: new THREE.Vector3(sd * 0.9, 0.32, 0.85 - i * 0.21) });
  K.org = Array.from({ length: 6 }, (_, i) => { const m = mesh(R, SPH, new THREE.MeshBasicMaterial({ color: i % 2 ? new THREE.Color(0.25, 0.88, 1) : new THREE.Color(0.6, 0.42, 1), transparent: true, opacity: 0, depthWrite: false })); return m; });
  K.ink = Array.from({ length: 10 }, () => mesh(R, SPH, new THREE.MeshStandardMaterial({ color: lc(0x05070a), transparent: true, opacity: 0, roughness: 1, depthWrite: false })));
  K.shape = ''; return K;
};

/* ---------- the forms, as numbers ---------- */
BR.V = (x, y, z) => new THREE.Vector3(x, y, z);
BR.L0 = () => ({ dir: BR.V(0, -1, 0.1), aim: BR.V(0, -1, 0), n: 0, seg: 0.3, r0: 0.06, r1: 0.03, curl: 0, c1: 0, c2: 0, wave: 0, wf: 1.5, ph: 0, glass: 0, tip: 0, walk: 0 });
BR.base = function () { const V = BR.V; return { core: { rx: 1, ry: 0.38, rz: 2.3, cx: 0, cy: 1.3, cz: 0, tf: 0.1, tb: 0.25, flat: 0.3, bell: 0, tilt: 0, bul: 0 }, glass: 0, limbs: BR.NSEG.map(BR.L0),
  fins: [{ dir: V(-1, 0, 0), off: V(-0.3, 0, 0), sc: V(0.7, 0.04, 1.3), rz: 0 }, { dir: V(1, 0, 0), off: V(0.3, 0, 0), sc: V(0.7, 0.04, 1.3), rz: 0 }, { dir: V(0, 1, -0.3), off: V(0, 0.3, 0), sc: V(0.04, 0.42, 1.0), rz: 0 }],
  eyes: [{ dir: V(-0.45, 0.35, 0.85), s: 0.2, stalk: -1 }, { dir: V(0.45, 0.35, 0.85), s: 0.2, stalk: -1 }], extra: Array.from({ length: 10 }, () => ({ dir: V(0, 1, 0), s: 0 })), jaw: 0, jawS: 0, teeth: 0, spikes: 0, spots: 1, ink: 0, tailFin: 0, claws: 0, bulb: 0 }; };
BR.forms = function () {
  if (BR.P) return BR.P; const V = BR.V, P = BR.P = {}, none = (p) => { p.fins = p.fins.map((f) => ({ dir: f.dir, off: V(0, 0, 0), sc: V(0.01, 0.01, 0.01), rz: 0 })); };
  P.car = BR.base(); Object.assign(P.car.limbs[0], { dir: V(0, 0, -1), aim: V(0, 0, -1), n: 5, seg: 0.5, r0: 0.3, r1: 0.14, wave: 0.12, wf: 1.6 }); P.car.tailFin = 1;
  /* the plane: the side fins spread into manta wings; the boat: they dip down as paddles */
  P.plane = BR.base(); P.plane.limbs[0] = Object.assign({}, P.car.limbs[0], { wave: 0.06 }); P.plane.tailFin = 1.1; P.plane.core.ry = 0.32;
  P.plane.fins[0] = { dir: V(-1, 0, -0.1), off: V(-1.3, 0.05, -0.2), sc: V(2.0, 0.05, 1.6), rz: -0.08 }; P.plane.fins[1] = { dir: V(1, 0, -0.1), off: V(1.3, 0.05, -0.2), sc: V(2.0, 0.05, 1.6), rz: 0.08 };
  P.boat = BR.base(); P.boat.limbs[0] = Object.assign({}, P.car.limbs[0]); P.boat.tailFin = 1.2; P.boat.fins[0] = { dir: V(-1, -0.2, 0.1), off: V(-0.6, -0.35, 0), sc: V(1.0, 0.05, 1.2), rz: 0.55 }; P.boat.fins[1] = { dir: V(1, -0.2, 0.1), off: V(0.6, -0.35, 0), sc: V(1.0, 0.05, 1.2), rz: -0.55 };
  P.eel = BR.base(); Object.assign(P.eel.core, { rx: 0.62, ry: 0.52, rz: 0.95, cy: 0.75, cz: 2.7, tf: 0.3, tb: 0, flat: 0.2 }); Object.assign(P.eel.limbs[0], { dir: V(0, 0, -1), aim: V(0, 0, -1), n: 16, seg: 0.48, r0: 0.54, r1: 0.12, wave: 0.3, wf: 3.5 }); P.eel.tailFin = 0.55;
  P.eel.fins = [{ dir: V(-1, -0.2, 0.3), off: V(-0.12, 0, 0), sc: V(0.3, 0.03, 0.35), rz: 0.4 }, { dir: V(1, -0.2, 0.3), off: V(0.12, 0, 0), sc: V(0.3, 0.03, 0.35), rz: -0.4 }, { dir: V(0, 1, -0.5), off: V(0, 0.15, 0), sc: V(0.03, 0.25, 0.5), rz: 0 }];
  P.eel.eyes = [{ dir: V(-0.55, 0.35, 0.75), s: 0.14, stalk: -1 }, { dir: V(0.55, 0.35, 0.75), s: 0.14, stalk: -1 }];
  const A = P.angler = BR.base(); Object.assign(A.core, { rx: 1.35, ry: 1.15, rz: 1.5, cy: 1.5, cz: 0.1, tf: -0.05, tb: 0.2, flat: 0.1 }); Object.assign(A.limbs[0], { dir: V(0, 0, -1), aim: V(0, 0, -1), n: 3, seg: 0.5, r0: 0.5, r1: 0.28, wave: 0.25, wf: 1.8 }); A.tailFin = 1.3;
  Object.assign(A.limbs[13], { dir: V(0, 1, 0.25), aim: V(0, 1, 0.5), n: 4, seg: 0.45, r0: 0.05, r1: 0.035, curl: -0.42 }); A.bulb = 1; A.jaw = 0.18; A.jawS = 1; A.teeth = 1; A.spots = 0.6;
  A.fins = [{ dir: V(-1, -0.3, -0.1), off: V(-0.2, 0, 0), sc: V(0.5, 0.05, 0.6), rz: 0.4 }, { dir: V(1, -0.3, -0.1), off: V(0.2, 0, 0), sc: V(0.5, 0.05, 0.6), rz: -0.4 }, { dir: V(0, 1, 0.2), off: V(0, 0, 0), sc: V(0.01, 0.05, 0.1), rz: 0 }];
  A.eyes = [{ dir: V(-0.42, 0.45, 0.78), s: 0.17, stalk: -1 }, { dir: V(0.42, 0.45, 0.78), s: 0.17, stalk: -1 }]; A.extra[0] = { dir: V(-0.25, 0.7, 0.6), s: 0.08 }; A.extra[1] = { dir: V(0.25, 0.7, 0.6), s: 0.08 };
  const J = P.jelly = BR.base(); Object.assign(J.core, { rx: 1.5, ry: 1.25, rz: 1.5, cy: 3.0, cz: 0, tf: 0, tb: 0, flat: 0, bell: 1 }); J.glass = 1; J.spots = 0.4; none(J);
  for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; Object.assign(J.limbs[i], { dir: V(Math.cos(a), -0.2, Math.sin(a)), aim: V(Math.cos(a) * 0.15, -1, Math.sin(a) * 0.15), n: 9, seg: 0.3, r0: 0.06, r1: 0.025, wave: 0.2, wf: 1.5, ph: i, glass: 1 }); }
  J.eyes = [{ dir: V(-0.62, -0.12, 0.78), s: 0.07, stalk: -1 }, { dir: V(0.62, -0.12, 0.78), s: 0.07, stalk: -1 }]; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3; J.extra[i] = { dir: V(Math.cos(a), -0.12, Math.sin(a)), s: 0.06 }; }
  const C = P.crab = BR.base(); Object.assign(C.core, { rx: 1.6, ry: 0.5, rz: 1.2, cy: 1.45, cz: 0, tf: 0.05, tb: 0.1, flat: 0.5 }); C.spots = 0.8; none(C); let k = 1;
  for (const sd of [-1, 1]) for (const z of [0.55, 0.2, -0.2, -0.55]) Object.assign(C.limbs[k++], { dir: V(sd, -0.25, z / 1.2), aim: V(sd, 0, z * 0.3), n: 3, seg: 0.62, r0: 0.09, r1: 0.065, c1: -0.5, c2: 1.45, curl: 0.3, wave: 0.18, wf: 6, ph: k, walk: 1 });
  for (const sd of [-1, 1]) Object.assign(C.limbs[sd < 0 ? 9 : 10], { dir: V(sd * 0.75, 0, 0.65), aim: V(sd * 0.6, 0.25, 1), n: 2, seg: 0.5, r0: 0.14, r1: 0.12, tip: 1 }); C.claws = 1;
  for (const sd of [-1, 1]) Object.assign(C.limbs[sd < 0 ? 11 : 12], { dir: V(sd * 0.25, 0.8, 0.55), aim: V(sd * 0.15, 1, 0.25), n: 2, seg: 0.28, r0: 0.05, r1: 0.045 });
  C.eyes = [{ dir: V(-0.25, 0.8, 0.55), s: 0.13, stalk: 11 }, { dir: V(0.25, 0.8, 0.55), s: 0.13, stalk: 12 }];
  const Q = P.squid = BR.base(); Object.assign(Q.core, { rx: 0.55, ry: 0.55, rz: 1.6, cy: 1.4, cz: 1.0, tf: 0.92, tb: 0.1, flat: 0 }); Q.ink = 1;
  for (let i = 1; i <= 10; i++) { const a = i / 10 * TAU; Object.assign(Q.limbs[i], { dir: V(Math.cos(a) * 0.4, Math.sin(a) * 0.4, -1), aim: V(Math.cos(a) * 0.18, Math.sin(a) * 0.18, -1), n: i <= 2 ? 9 : 6, seg: 0.3, r0: 0.08, r1: 0.025, wave: 0.15, wf: 2, ph: i }); }
  Q.fins = [{ dir: V(-1, 0, 0.75), off: V(-0.1, 0, 0), sc: V(0.55, 0.03, 0.6), rz: 0 }, { dir: V(1, 0, 0.75), off: V(0.1, 0, 0), sc: V(0.55, 0.03, 0.6), rz: 0 }, { dir: V(0, 1, 0), off: V(0, 0, 0), sc: V(0.01, 0.01, 0.01), rz: 0 }];
  Q.eyes = [{ dir: V(-0.85, 0.2, -0.5), s: 0.18, stalk: -1 }, { dir: V(0.85, 0.2, -0.5), s: 0.18, stalk: -1 }];
  const O = P.octo = BR.base(); Object.assign(O.core, { rx: 1.0, ry: 1.2, rz: 1.1, cy: 2.25, cz: 0, tf: 0, tb: 0, flat: 0, tilt: -0.3 }); none(O); O.spots = 0.7;
  for (let i = 1; i <= 8; i++) { const a = i / 8 * TAU; Object.assign(O.limbs[i], { dir: V(Math.cos(a) * 0.55, -0.85, Math.sin(a) * 0.55), aim: V(Math.cos(a) * 0.6, -0.55, Math.sin(a) * 0.6), n: 9, seg: 0.34, r0: 0.2, r1: 0.04, curl: 0.17, wave: 0.2, wf: 1.5, ph: i, walk: 1 }); }
  O.eyes = [{ dir: V(-0.55, -0.1, 0.82), s: 0.18, stalk: -1 }, { dir: V(0.55, -0.1, 0.82), s: 0.18, stalk: -1 }]; O.extra[0] = { dir: V(-0.3, 0.85, 0.4), s: 0.09 }; O.extra[1] = { dir: V(0.3, 0.85, 0.4), s: 0.09 };
  const U = P.puffer = BR.base(); Object.assign(U.core, { rx: 1.0, ry: 1.0, rz: 1.0, cy: 1.05, cz: 0, tf: 0, tb: 0, flat: 0 }); Object.assign(U.limbs[0], { dir: V(0, 0, -1), aim: V(0, 0, -1), n: 1, seg: 0.25, r0: 0.18, r1: 0.18, wave: 0.3, wf: 3 }); U.tailFin = 0.5; U.spikes = 1; U.spots = 0.5;
  U.fins = [{ dir: V(-1, 0, 0.15), off: V(-0.07, 0, 0), sc: V(0.25, 0.04, 0.28), rz: 0.3 }, { dir: V(1, 0, 0.15), off: V(0.07, 0, 0), sc: V(0.25, 0.04, 0.28), rz: -0.3 }, { dir: V(0, 1, 0), off: V(0, 0, 0), sc: V(0.01, 0.01, 0.01), rz: 0 }];
  U.eyes = [{ dir: V(-0.4, 0.27, 0.85), s: 0.15, stalk: -1 }, { dir: V(0.4, 0.27, 0.85), s: 0.15, stalk: -1 }];
  return P;
};
/* ---------- mixing the car with a form, each part on its own clock ---------- */
BR.mix = function (A, B, k) {
  const sm = BR.sm, lerp = BR.lerp, lvn = (a, b, q) => { const v = a.clone().lerp(b, q); return v.lengthSq() < 1e-6 ? b.clone() : v.normalize(); }, o = {}, kc = sm(0, 0.75, k);
  o.core = {}; for (const key in B.core) o.core[key] = lerp(A.core[key] || 0, B.core[key] || 0, kc); o.glass = lerp(A.glass, B.glass, sm(0.25, 0.85, k));
  o.limbs = A.limbs.map((a, i) => { const b = B.limbs[i], grow = b.n > a.n, st = (grow ? 0.18 : 0) + (i % 13) * 0.022, ki = sm(st, st + 0.62, k), r = {};
    for (const key of ['n', 'seg', 'r0', 'r1', 'curl', 'c1', 'c2', 'wave', 'wf', 'ph', 'glass', 'tip', 'walk']) r[key] = lerp(a[key], b[key], ki);
    r.dir = a.n < 0.01 ? b.dir : b.n < 0.01 ? a.dir : lvn(a.dir, b.dir, ki); r.aim = a.n < 0.01 ? b.aim : b.n < 0.01 ? a.aim : lvn(a.aim, b.aim, ki); r.grew = grow; return r; });
  o.fins = A.fins.map((a, i) => { const b = B.fins[i], kf = sm(0.05 + i * 0.05, 0.6 + i * 0.05, k); return { dir: lvn(a.dir, b.dir, kf), off: a.off.clone().lerp(b.off, kf), sc: a.sc.clone().lerp(b.sc, kf), rz: lerp(a.rz, b.rz, kf) }; });
  const ke = sm(0.15, 0.75, k); o.eyes = A.eyes.map((a, i) => { const b = B.eyes[i]; return { dir: lvn(a.dir, b.dir, ke), s: lerp(a.s, b.s, ke), stalkA: a.stalk, stalkB: b.stalk, ks: ke }; });
  const kx = sm(0.7, 1, k); o.extra = A.extra.map((a, i) => { const b = B.extra[i]; return { dir: b.s > 0 ? b.dir : a.dir, s: lerp(a.s, b.s, b.s > a.s ? kx : sm(0, 0.3, k)) }; });
  const kj = sm(0.25, 0.95, k); o.jawS = lerp(A.jawS, B.jawS, sm(0.15, 0.4, k)); o.jaw = B.jawS > A.jawS ? lerp(0, B.jaw, kj) + 1.3 * Math.sin(Math.PI * kj) * (1 - sm(0.7, 1, k)) : lerp(A.jaw, 0, sm(0, 0.3, k));
  o.teeth = lerp(A.teeth, B.teeth, sm(0.35, 0.8, k)); o.spikes = lerp(A.spikes, B.spikes, B.spikes > A.spikes ? BR.sg(0.55, 0.97, k) : sm(0, 0.4, k)); o.spots = lerp(A.spots, B.spots, ke);
  o.ink = B.ink > A.ink ? BR.sg(0.82, 1, k) : 0; o.tailFin = lerp(A.tailFin, B.tailFin, sm(0.1, 0.7, k)); o.claws = lerp(A.claws, B.claws, sm(0.45, 0.95, k)); o.bulb = lerp(A.bulb, B.bulb, sm(0.85, 1, k)); return o;
};
/* which form, and how far into it, from the Anomaly's blends (only one is ever on its way at a time) */
BR.state = function (A) {
  if (!A) return ['car', 0]; const list = [['eel', A.hh], ['boat', A.bh], ['jelly', A.ss], ['angler', A.sbh], ['crab', A.mkh], ['squid', A.hbh], ['octo', A.sph], ['puffer', A.blh], ['plane', A.k]];
  let best = ['car', 0]; for (const q of list) if ((q[1] || 0) > best[1]) best = [q[0], q[1] || 0]; return best;
};

/* ---------- drawing one body: U is the model's userData (the clock and the change's history), v its speed ---------- */
BR.draw = function (K, A, t, v, dt) {
  const P = BR.forms(), [form, k] = BR.state(A), sm = BR.sm, lerp = BR.lerp, now = form + (k >= 0.999 ? '1' : k <= 0.001 ? '0' : '~');
  /* the change's history: settling (twitches, the eyes opening) for a couple of seconds after it reaches a form */
  if (K.last !== form && k > 0.001) { K.last = form; } if (k >= 0.999 && K.prevK < 0.999) K.since = 0; if (k <= 0.001 && K.prevK > 0.001) K.since = 0; K.prevK = k; K.since = (K.since == null ? 9 : K.since) + (dt || 0);
  const over = K.die ? BR.diePose(K, dt || 0) : null, mid = !!over || (k > 0.001 && k < 0.999), p = over || (k <= 0.001 ? P.car : k >= 0.999 ? P[form] : BR.mix(P.car, P[form], k)), c = p.core, see = p.see !== undefined ? p.see : mid ? Math.sin(Math.PI * k) : 0, settle = K.since < 2.4 && !over ? 1 : 0;
  if (!over && !K.spl) K.lastP = p; if (K.spl) BR.stepSplat(K, dt || 0, t);
  c.bul = Math.max(c.bulX || 0, mid && !over ? 0.16 * Math.sin(Math.PI * k) : 0); const key = now + (mid ? k.toFixed(3) + (t * 3 | 0) : '');
  if (key !== K.shape || mid) { K.shape = key; const pos = K.geo.attributes.position, o = _bdA; for (let i = 0; i < pos.count; i++) { BR.surf(c, _bdB.set(K.dirs[i * 3], K.dirs[i * 3 + 1], K.dirs[i * 3 + 2]), o, t); pos.setXYZ(i, o.x, o.y, o.z); } pos.needsUpdate = true; K.geo.computeVertexNormals(); K.geo.computeBoundingSphere(); }
  /* the skin thins while it stretches, and goes glassy for the jellyfish */
  K.skin.opacity = Math.min(1 - 0.62 * see, 1 - 0.45 * p.glass); K.skin.transparent = K.skin.opacity < 0.999; K.skin.depthWrite = !K.skin.transparent;
  K.skin.color.setRGB(lerp(0.0055, 0.05, p.glass), lerp(0.01, 0.48, p.glass), lerp(0.018, 0.8, p.glass)); K.skin.emissive.setRGB(0, lerp(0.002, 0.07, p.glass), lerp(0.003, 0.16, p.glass));
  K.limb.opacity = 1 - 0.5 * see; K.limb.transparent = K.limb.opacity < 0.999; K.limb.color.copy(K.skin.color); K.limb.emissive.copy(K.skin.emissive); K.shell.opacity = 1 - 0.4 * see; K.shell.transparent = K.shell.opacity < 0.999;
  K.org.forEach((m, i) => { m.visible = see > 0.02; if (!m.visible) return; BR.surf(c, _bdB.set(Math.sin(i * 2.3 + t * 0.7), Math.cos(i * 1.7 + t * 0.5) * 0.6, Math.sin(i * 1.1 - t * 0.6)), m.position, t); m.position.lerp(_bdB.set(c.cx, c.cy, c.cz), 0.5); m.scale.setScalar(0.18 + 0.08 * Math.sin(t * 3 + i)); m.material.opacity = 0.85 * see; });
  const walk = Math.min(1, v / 4), M = BR.mats();
  K.limbs.forEach((L, i) => { const q = p.limbs[i], n = q.n, N = L.segs.length; L.root.visible = n > 0.01; L.tip.visible = n > 0.01; if (n <= 0.01) return;
    BR.surf(c, q.dir, _bdA, t); L.root.position.copy(_bdA).lerp(_bdB.set(c.cx, c.cy, c.cz), 0.08); L.root.quaternion.setFromUnitVectors(_bdZ, _bdV.copy(q.aim).normalize());
    const tw = settle && !mid && k > 0.5 && q.grew !== false ? Math.sin(t * 26 + i * 1.7) * Math.exp(-K.since * 3) * 0.35 : 0, wv = q.wave * (q.walk ? 0.25 + 1.4 * walk : 1) * (mid ? 1.6 : 1), wf = q.wf * (q.walk ? 0.4 + walk : 1) * (i === 0 && form === 'eel' ? 0.6 + v * 0.05 : 1);
    L.segs.forEach((S2, j) => { const vis = Math.max(0, Math.min(1, n - j)), rr = lerp(q.r0, q.r1, Math.min(1, j / Math.max(1, n - 1))), prof = j === 0 ? q.c1 : j === 1 ? q.c2 : q.curl; S2.g.position.set(0, 0, j ? q.seg : 0);
      S2.g.rotation.set(prof + Math.sin(t * wf - j * 0.6 + q.ph) * wv + tw * (j % 2 ? 1 : -1), Math.cos(t * wf * 0.8 - j * 0.5 + q.ph) * wv * 0.6, 0);
      S2.m.visible = vis > 0.01; S2.m.position.set(0, 0, q.seg * 0.5); S2.m.scale.set(Math.max(0.001, rr * vis), Math.max(0.001, rr * vis * 0.9), Math.max(0.001, q.seg * 0.62 * vis + rr * 0.3 * vis)); S2.m.material = q.glass > 0.5 ? M.glass : K.limb;
      S2.sp.visible = vis > 0.5 && j % 2 === 0 && i !== 11 && i !== 12; S2.sp.position.set(0, rr * 0.85, q.seg * 0.5); });
    const last = L.segs[Math.max(0, Math.min(N - 1, Math.ceil(n) - 1))]; L.root.updateMatrix(); last.g.updateMatrixWorld(true); K.root.updateMatrixWorld(); last.g.getWorldPosition(L.tip.position); K.root.worldToLocal(L.tip.position);
    last.g.getWorldQuaternion(L.tip.quaternion); K.root.getWorldQuaternion(_bdQ).invert(); L.tip.quaternion.premultiply(_bdQ); L.tip.position.add(_bdV.set(0, 0, q.seg).applyQuaternion(L.tip.quaternion));
    const fs = i === 0 ? p.tailFin : 0; L.fin.visible = fs > 0.02; L.fin.scale.setScalar(Math.max(0.001, fs)); const cs = q.tip * p.claws; L.claw.visible = cs > 0.02; L.claw.scale.setScalar(Math.max(0.001, cs));
    const snp = Math.max(0, Math.sin(t * 3 + i)); L.ct.rotation.x = Math.PI / 2 - snp * 0.3; L.cl.rotation.x = Math.PI / 2 + snp * 0.25;
    const bs = i === 13 ? p.bulb : 0; L.bulb.visible = bs > 0.02; L.bulb.scale.setScalar(0.17 * bs * (1 + 0.15 * Math.sin(t * 5))); L.bulb.position.set(0, -0.08, 0); });
  K.fins.forEach((m, i) => { const f = p.fins[i]; BR.surf(c, f.dir, m.position, t); m.position.add(f.off); m.scale.copy(f.sc); m.rotation.set(i === 2 ? 0.12 : 0, 0, f.rz + (form === 'plane' && i < 2 ? Math.sin(t * 1.3) * 0.06 * (i ? 1 : -1) * k : 0)); m.visible = f.sc.y > 0.015; });
  /* eyes slide over the skin (or ride up stalks); shut while it changes, then blink open and look about */
  const lid = p.lid !== undefined ? p.lid : mid ? Math.max(0.1, 1 - Math.sin(Math.PI * Math.min(1, k * 1.4))) : settle ? Math.min(1, 0.1 + K.since * 1.6) * (K.since > 1.2 && K.since < 1.35 ? 0.1 : 1) : 1;
  K.root.updateMatrixWorld(); const cam = _bdC.copy(camera.position); K.root.worldToLocal(cam);
  K.eyes.forEach((E, i) => { const q = p.eyes[i]; BR.surf(c, q.dir, E.g.position, t); const sa = q.stalkA !== undefined ? q.stalkA : q.stalk, sb = q.stalkB !== undefined ? q.stalkB : q.stalk, ks = q.ks !== undefined ? q.ks : 1, st = ks > 0.5 ? sb : sa;
    if (st >= 0 && K.limbs[st].tip.visible) E.g.position.lerp(K.limbs[st].tip.position, sb >= 0 ? ks : 1 - ks); E.g.scale.set(q.s, q.s * lid, q.s); E.g.lookAt(cam); E.pu.position.set(Math.sin(t * 0.7 + i) * 0.3, Math.cos(t * 0.9) * 0.15, 0.85); });
  K.extra.forEach((E, i) => { const q = p.extra[i]; E.g.visible = q.s > 0.005; if (!E.g.visible) return; BR.surf(c, q.dir, E.g.position, t); const ol = settle && !mid ? Math.min(1, Math.max(0, K.since * 1.4 - i * 0.08)) : mid ? 0.05 : 1; E.g.scale.set(q.s, q.s * Math.max(0.05, p.lid !== undefined ? p.lid : ol), q.s); E.g.lookAt(cam); E.pu.position.set(Math.sin(t * 1.3 + i * 2) * 0.35, Math.cos(t * 1.1 + i) * 0.2, 0.85); });
  K.jaw.visible = p.jawS > 0.02; if (K.jaw.visible) { BR.surf(c, _bdB.set(0, -0.35, 1), K.jaw.position, t); K.jaw.position.y += 0.15; K.jaw.scale.setScalar(p.jawS * c.rx / 1.35); K.jaw.rotation.x = p.jaw; }
  K.teeth.forEach((T2, i) => { T2.m.visible = p.teeth > 0.02 && K.jaw.visible; if (!T2.m.visible) return; const th = Math.min(1, Math.max(0, p.teeth * 1.6 - (i % 9) * 0.07)); if (T2.up) { T2.m.position.set(Math.sin(T2.a) * 0.85, 0.15, 0.35 + Math.cos(T2.a) * 0.55); T2.m.rotation.set(0, 0, 0); } else { BR.surf(c, _bdB.set(Math.sin(T2.a) * 0.65, -0.2, 0.9), T2.m.position, t); T2.m.rotation.set(Math.PI, 0, 0); } T2.m.scale.set(0.045, Math.max(0.001, 0.3 * th), 0.045); });
  K.spikes.forEach((Q) => { const f = BR.sg(Q.th * 0.4, Q.th * 0.4 + 0.6, p.spikes); Q.m.visible = f > 0.01; if (!Q.m.visible) return; BR.surf(c, Q.d, Q.m.position, t); Q.m.quaternion.setFromUnitVectors(_bdY, Q.d); Q.m.position.addScaledVector(Q.d, 0.22 * f); Q.m.scale.set(0.07, Math.max(0.001, 0.5 * f), 0.07); });
  K.spots.forEach((Q, i) => { Q.m.visible = p.spots > 0.05 && p.glass < 0.6; if (!Q.m.visible) return; BR.surf(c, Q.d, Q.m.position, t); Q.m.scale.setScalar(0.055 * p.spots * (0.8 + 0.3 * Math.max(0, Math.sin(t * 2 - i * 0.4)))); });
  K.ink.forEach((m, i) => { m.visible = p.ink > 0 && (mid || v > 3); if (!m.visible) return; const q = ((t * 0.8 + i / 10) % 1); m.position.set(Math.sin(i * 3) * q * 1.4, 1.4 + Math.cos(i * 2) * q * 0.8, -1.2 - q * 4); m.scale.setScalar(0.15 + q * 1.6); m.material.opacity = 0.55 * (1 - q) * (mid ? p.ink : Math.min(1, v / 12)); });
  return { form, k, mid };
};
const _bdQ = new THREE.Quaternion(), _bdC = new THREE.Vector3();
/* the change's sounds: cracks and pops, a creaking groan, a wet stretch (the whale call when it's done is AF.whale) */
BR.crack = function () { if (!Snd.ok) return; const t = Snd.ctx.currentTime; Snd.tone(t + 0.1, 62, 2.4, 'sawtooth', 0.045, 380, 0.3, Snd.sfx); Snd.noiseHit(t + 0.2, 2.2, 0.12, 250, 900, Snd.sfx);
  for (let i = 0; i < 14; i++) { const at = t + 0.25 + Math.random() * 2.4; Snd.noiseHit(at, 0.035, 0.22, 1600 + Math.random() * 1800, 5200, Snd.sfx); if (Math.random() < 0.4) Snd.noiseHit(at + 0.02, 0.06, 0.18, 200, 700, Snd.sfx); } BR.cracks = (BR.cracks || 0) + 1; };

/* ========== too much damage: it flickers through its forms screeching, collapses into a writhing mass of every form's parts, melts into a
   puddle, lies there three seconds, then pulls itself back up into the car (instead of being wrecked) ========== */
BR.rnd = (a, b) => a + Math.random() * (b - a);
BR.rdir = (ylo) => { const u = BR.rnd(ylo, 1), a = Math.random() * TAU, r = Math.sqrt(1 - u * u); return new THREE.Vector3(Math.cos(a) * r, u, Math.sin(a) * r); };
BR.amalgam = function () { const V = BR.V, rnd = BR.rnd, p = BR.base(); Object.assign(p.core, { rx: 1.35, ry: 0.95, rz: 1.6, cy: 1.35, cz: 0, tf: 0, tb: 0, flat: 0.25, bulX: 0.32 });
  p.limbs = BR.NSEG.map((n, i) => { const d = BR.rdir(-0.5); return Object.assign(BR.L0(), { dir: d, aim: d.clone().add(V(rnd(-0.6, 0.6), rnd(-0.8, 0.3), rnd(-0.6, 0.6))).normalize(), n: i === 13 ? 4 : rnd(3, Math.min(n, 8)), seg: rnd(0.25, 0.45), r0: rnd(0.08, 0.24), r1: rnd(0.03, 0.06), curl: rnd(-0.35, 0.45), c1: rnd(-0.8, 0.8), c2: rnd(-0.6, 1.2), wave: rnd(0.35, 0.6), wf: rnd(3, 6), ph: rnd(0, 6), tip: i === 4 || i === 9 ? 1 : 0, glass: i % 5 === 0 ? 1 : 0 }); });
  p.claws = 1; p.bulb = 1; p.jaw = 1.15; p.jawS = 0.85; p.teeth = 1; p.spikes = 0.4; p.tailFin = 0.7; p.spots = 1; p.eyes = [{ dir: BR.rdir(-0.2), s: 0.24, stalk: -1 }, { dir: BR.rdir(-0.2), s: 0.18, stalk: -1 }];
  p.extra = p.extra.map(() => ({ dir: BR.rdir(-0.4), s: rnd(0.06, 0.15) })); p.fins = p.fins.map(() => ({ dir: BR.rdir(-0.3), off: V(0, 0, 0), sc: V(rnd(0.3, 0.9), 0.04, rnd(0.4, 1.1)), rz: rnd(-1, 1) })); return p; };
BR.puddle = function () { if (BR.PUD) return BR.PUD; const V = BR.V, p = BR.PUD = BR.base(); Object.assign(p.core, { rx: 2.3, ry: 0.05, rz: 2.7, cy: 0.05, cz: 0, tf: 0, tb: 0, flat: 0, bulX: 0.06 });
  p.fins = p.fins.map((f) => ({ dir: f.dir, off: V(0, -0.02, 0), sc: V(0.01, 0.01, 0.01), rz: 0 })); p.eyes = p.eyes.map((e) => ({ dir: V(e.dir.x, 0.2, e.dir.z), s: 0.07, stalk: -1 })); p.spots = 0.5; p.tailFin = 0; return p; };
BR.FORMS = ['eel', 'angler', 'jelly', 'crab', 'squid', 'octo', 'puffer'];
BR.diePose = function (K, dt) {
  const D = K.die, P = BR.forms(), sm = BR.sm, PUD = BR.puddle(); D.t += dt; const m = D.t; let p;
  if (m < 1.8) { const i = Math.min(D.seq.length - 2, Math.floor(m / 0.2)), f = (m - i * 0.2) / 0.2; p = BR.mix(D.seq[i], D.seq[i + 1], sm(0, 0.7, f)); p.see = 0.5 + 0.4 * Math.sin(m * 40); p.lid = 0.2 + 0.8 * Math.max(0, Math.sin(m * 25)); p.core.bulX = 0.12; }
  else if (m < 3.6) { p = BR.mix(D.seq[D.seq.length - 1], D.am, sm(1.8, 2.5, m)); p.see = 0.35 + 0.25 * Math.sin(m * 9); p.lid = 1; }
  else if (m < 5.0) { p = BR.mix(D.am, PUD, sm(3.6, 5.0, m)); p.see = 0.5; p.lid = Math.max(0.1, 1 - sm(3.6, 4.6, m)); }
  else if (m < 8.0) { p = BR.mix(PUD, PUD, 1); p.core.bulX = 0.05 + 0.03 * Math.sin(m * 2); p.see = 0.25; p.lid = m > 6.2 && m < 6.8 ? 1 : 0.08; }
  else { const k = sm(8.0, 10.0, m); p = BR.mix(PUD, P.car, k); p.see = 0.6 * (1 - k); p.lid = k < 0.85 ? 0.1 : Math.min(1, (k - 0.85) / 0.15); }
  if (!D.said3 && m > 8.0) { D.said3 = true; if (Snd.ok) BR.wet(0.8); } if (m > 10.4) { K.die = null; BR.done(); } return p;
};
BR.K = () => car && car.ext && car.ext.userData.br;
BR.busy = () => { const K = BR.K(); return !!(K && (K.die || K.spl) && AF.brood()); };
/* back to the car's shape and the plain car physics before it comes apart */
BR.reset = function () { AF.land(); AF.hy = false; AF.hh = 0; AF.hyB = null; AF.mk = false; AF.mkh = 0; AF.hb = false; AF.hbh = 0; AF.spi = false; AF.sph = 0; AF.bl = false; AF.blh = 0; AF.formCall = false; };
BR.startDie = function () {
  const K = BR.K(); if (!K || K.die) return; const P = BR.forms(); BR.reset(); if (K.spl) BR.endSplat(K);
  const seq = [K.lastP || P.car]; let last = ''; for (let i = 0; i < 9; i++) { let f; do f = BR.FORMS[(Math.random() * BR.FORMS.length) | 0]; while (f === last); last = f; seq.push(P[f]); }
  K.die = { t: 0, seq, am: BR.amalgam(), x: car.x, z: car.z }; BR.deaths = (BR.deaths || 0) + 1; car.health = 1; Cam.shake = Math.max(Cam.shake, 1.2);
  UI.toast('THE BROOD IS COMING APART · it will pull itself back together', 'bad'); BR.dieSound();
};
BR.done = function () { car.health = 100; try { Dmg.clear(); } catch (e) { /* ignore */ } UI.toast('The Brood has pulled itself back together', 'good'); AF.whale(1, true); };
/* while it's coming apart or splattered it can't move: it sinks to the ground and stays put */
BR.hold = function (c, h) {
  if (c !== car || !BR.busy()) return false; const K = BR.K(); c.vx = c.vz = 0; c.speed = 0; c.thr = c.brk = 0; c.vy = (c.vy || 0) - G * h;
  const fl = Math.max(AF.spFloor(c.x, c.z, c.y + 0.5), -0.25); c.y = Math.max(fl, c.y + c.vy * h); if (c.y <= fl) c.vy = 0; c.pitch *= 0.9; c.roll *= 0.9; c.air = c.y > fl + 0.05; void K; return true;
};
/* ========== a hard crash: it bursts into liquid that splatters over what it hit and the ground, then crawls back and pulls itself together ========== */
BR.ND = 420;
BR.dropsMesh = function () { if (BR.drops) return BR.drops; const m = new THREE.MeshStandardMaterial({ color: lc(0x0c1620), roughness: 0.08, metalness: 0.3, emissive: lc(0x041820) }), D = BR.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), m, BR.ND);
  D.frustumCulled = false; D.visible = false; const col = new THREE.Color(); for (let i = 0; i < BR.ND; i++) D.setColorAt(i, Math.random() < 0.12 ? col.setRGB(3, 9, 12) : col.setRGB(1, 1, 1)); scene.add(D); BR.DR = Array.from({ length: BR.ND }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), home: new THREE.Vector3(), from: new THREE.Vector3(), stuck: 0, r: 0.06, d: 0 })); return D; };
BR.startSplat = function (c, v) {
  const K = BR.K(); if (!K || K.die || K.spl || Foot.on) return; const D = BR.dropsMesh(); K.root.updateMatrixWorld(true);
  const dir = new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), parts = []; K.limbs.forEach((L) => { if (L.root.visible) L.segs.forEach((S2) => { if (S2.m.visible) parts.push(S2.m); }); }); K.fins.forEach((m) => { if (m.visible) parts.push(m); });
  const c0 = (K.lastP || BR.forms().car).core, w = new THREE.Vector3(), fl = Math.max(AF.spFloor(c.x, c.z, c.y + 0.5), -0.25);
  BR.DR.forEach((d, i) => { if (i < BR.ND * 0.68 || !parts.length) { BR.surf(c0, BR.rdir(-1), w, 0); K.root.localToWorld(w); } else parts[i % parts.length].getWorldPosition(w); d.p.copy(w); d.home.copy(w).sub(_bdV.set(c.x, c.y, c.z));
    d.v.set(dir.x * BR.rnd(3, 9) + BR.rnd(-3.5, 3.5), BR.rnd(1, 6), dir.z * BR.rnd(3, 9) + BR.rnd(-3.5, 3.5)); d.stuck = 0; d.r = BR.rnd(0.04, 0.13); d.d = Math.random() * 0.5; });
  K.spl = { t: 0, dir, wall: new THREE.Vector3(c.x, 0, c.z).addScaledVector(dir, 2.6), fl, v }; K.root.visible = false; D.visible = true; BR.splats = (BR.splats || 0) + 1; BR.reset();
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.5, 0.55, 200, 1800, Snd.sfx); Snd.noiseHit(t + 0.02, 0.25, 0.45, 80, 500, Snd.sfx); for (let i = 0; i < 9; i++) Snd.noiseHit(t + 0.1 + Math.random() * 0.6, 0.05, 0.15, 500, 2200, Snd.sfx); }
};
BR.stepSplat = function (K, dt, t) {
  const S = K.spl, m = (S.t += dt), D = BR.drops, sm = BR.sm, M4 = _bdM, q = _bdQ2, sc = _bdS, up = _bdY; if (!D) return;
  const base = _bdW.set(car.x, car.y, car.z);
  BR.DR.forEach((d, i) => {
    if (m < 1.2) { if (d.stuck === 0) { d.v.y -= 12 * dt; d.p.addScaledVector(d.v, dt); const into = (d.p.x - S.wall.x) * S.dir.x + (d.p.z - S.wall.z) * S.dir.z;
        if (into > 0 && d.p.y < S.fl + 4) { d.p.x -= S.dir.x * into; d.p.z -= S.dir.z * into; d.stuck = 2; d.v.set(0, -0.3 - Math.random() * 0.3, 0); } else if (d.p.y < S.fl + 0.02) { d.p.y = S.fl + 0.015; d.stuck = 1; d.v.set(d.v.x * 0.15, 0, d.v.z * 0.15); } }
      else if (d.stuck === 2) { d.p.y = Math.max(S.fl + 0.03, d.p.y + d.v.y * dt); if (d.p.y <= S.fl + 0.03) d.stuck = 1; } else { d.p.addScaledVector(d.v, dt); d.v.multiplyScalar(0.9); } d.from.copy(d.p); }
    else { const e = sm(1.2 + d.d, 2.5 + d.d, m), home = _bdA.copy(d.home).add(base), mid = _bdB.set(BR.lerp(d.from.x, home.x, 0.7), S.fl + 0.02, BR.lerp(d.from.z, home.z, 0.7)), a = _bdC.copy(d.from).lerp(mid, e); mid.lerp(home, e); d.p.copy(a.lerp(mid, e)); if (e < 0.6) d.p.y = Math.max(d.p.y, S.fl + 0.02); }
    const flat = d.stuck === 1 && m < 1.3 ? 1 : d.stuck === 2 && m < 1.3 ? 2 : 0, r = d.r * (m < 1.2 ? 1 : 1 - 0.6 * sm(2.0, 3.2, m));
    if (flat === 1) { q.identity(); sc.set(r * 2.2, r * 0.25, r * 2.2); } else if (flat === 2) { q.setFromUnitVectors(_bdZ, S.dir); sc.set(r * 1.8, r * 2.4, r * 0.3); } else { q.setFromUnitVectors(up, d.v.lengthSq() > 0.5 ? _bdV.copy(d.v).normalize() : up); sc.set(r, r * (1 + Math.min(1.5, d.v.length() * 0.08)), r); }
    M4.compose(d.p, q, sc); D.setMatrixAt(i, M4); });
  D.instanceMatrix.needsUpdate = true; if (m > 1.25 && !S.crawl) { S.crawl = true; if (Snd.ok) BR.wet(0.6); }
  const re = sm(2.3, 3.2, m); K.root.visible = re > 0.02; K.root.scale.setScalar(0.55 + 0.45 * re); if (K.root.visible) { K.skin.opacity = Math.min(K.skin.opacity, 0.35 + 0.65 * re); K.skin.transparent = true; }
  if (m > 3.4) BR.endSplat(K);
};
BR.endSplat = function (K) { K.spl = null; K.root.visible = true; K.root.scale.setScalar(1); if (BR.drops) BR.drops.visible = false; };
const _bdM = new THREE.Matrix4(), _bdQ2 = new THREE.Quaternion(), _bdS = new THREE.Vector3(), _bdW = new THREE.Vector3();
/* the sounds of it coming apart */
BR.wet = function (v) { if (!Snd.ok) return; const t = Snd.ctx.currentTime; Snd.noiseHit(t, 1.6, 0.18 * v, 200, 800, Snd.sfx); for (let i = 0; i < 8; i++) Snd.noiseHit(t + Math.random() * 1.5, 0.035, 0.15 * v, 2000, 5000, Snd.sfx); };
BR.dieSound = function () { if (!Snd.ok) return; const t = Snd.ctx.currentTime;
  for (let i = 0; i < 9; i++) { Snd.tone(t + i * 0.2, 1500 + Math.random() * 1400, 0.22, 'sawtooth', 0.05, 5000, 0.01, Snd.sfx); Snd.noiseHit(t + i * 0.2, 0.12, 0.2, 1200, 4000, Snd.sfx); } Snd.tone(t + 0.1, 2400, 1.6, 'sawtooth', 0.045, 4000, 0.05, Snd.sfx);
  for (let i = 0; i < 20; i++) Snd.noiseHit(t + 1.8 + Math.random() * 1.8, 0.04, 0.25, 1500 + Math.random() * 2500, 6000, Snd.sfx); Snd.tone(t + 1.8, 70, 2.2, 'sawtooth', 0.05, 300, 0.2, Snd.sfx); Snd.noiseHit(t + 3.6, 1.6, 0.25, 150, 600, Snd.sfx);
  for (let i = 0; i < 6; i++) Snd.noiseHit(t + 5.2 + i * 0.45, 0.08, 0.12, 180, 400, Snd.sfx); };
