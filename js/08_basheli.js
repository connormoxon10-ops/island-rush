/* ================= FORT BASTION'S HELICOPTERS =================
   Two military helicopters stand on Fort Bastion's helipads, each locked down: a wheel clamp chained to a ground anchor and the rotor blades
   strapped. Pick one, or steal both, one at a time:
   - WARDEN UH-9: a twin-engine utility transport. A long cabin with sliding doors and a door gun, two engines over the cabin, four blades, a
     canted tail rotor and a big stabilator, fixed wheels.
   - HORNET AH-4: an attack gunship. A narrow body with a stepped tandem cockpit (gunner in front, pilot behind) under flat-plate glass, a
     chin cannon, a nose sensor turret and a mast-top radar dome, stub wings with rocket pods and missile rails, side sponsons, engines on
     the shoulders with exhausts turned out, a tail wheel.
   Walk up and hold E to break the lock (about five seconds of noisy work: guards close by may hear it). Then F to climb in and fly it like the
   Kestrel. Both carry rocket pods: B or a click fires a rocket, left and right in turn. Its own air defences leave it alone, but the guards shoot at it. Land it at the airport on the main island to register it: from
   then on it's yours and lives at the airport. Crash it before then and it's taken back to its pad and locked again. */
const BSH = { PICK: 5.0, IDS: ['warden', 'hornet'], AIR: { warden: [-260, 118, Math.PI], hornet: [-215, 118, Math.PI] } };
const Heli = { list: [], made: false, pickT: 0, pickP: null, msgT: 0 };

Object.assign(PSPEC, {
  warden: Object.assign({}, PSPEC.kestrel, { id: 'warden', name: 'Warden UH-9', role: 'Utility helicopter', blurb: 'Fort Bastion\'s twin-engine troop transport. Stolen.', cost: 0, cgY: 1.95, eye: [0.5, 2.55, 3.55], chase: [21, 5.6], far: [44, 13], gear: { nz: 2.6, mz: -1.2, mx: 1.4 }, len: 17.2, span: 3.2, rotR: 8.2, mass: 2.2, crash: 6, tagY: 5.4, base: true }),
  hornet: Object.assign({}, PSPEC.kestrel, { id: 'hornet', name: 'Hornet AH-4', role: 'Attack helicopter', blurb: 'Fort Bastion\'s attack gunship. Stolen.', cost: 0, cgY: 1.75, eye: [0, 2.85, 1.45], chase: [19, 5], far: [40, 12], gear: { nz: 2.4, mz: -1.0, mx: 1.15 }, len: 15.4, span: 5.0, rotR: 7.3, mass: 1.9, crash: 6, tagY: 5, base: true })
});
PEXTRA.warden = { lvl: 1, fee: 0, maxBank: 0, aero: false, gs: 0 };
PEXTRA.hornet = { lvl: 1, fee: 0, maxBank: 0, aero: false, gs: 0 };
Planes.liv.warden = [{ a: 0x4b5a32, b: 0x394427 }];
Planes.liv.hornet = [{ a: 0x454d3b, b: 0x30362a }];

/* ---------- shared bits ---------- */
function bhRotor(P, root, y, z, R, blades, chord, dome) {
  const hub = new THREE.Group(); hub.position.set(0, y, z); P.hspin = hub; const rb = new GB(0, 0, false), DK = [0.06, 0.065, 0.07];
  pbox(rb, -0.28, -0.1, -0.28, 0.28, 0.16, 0.28, 0.18, 0.19, 0.2);
  for (let k = 0; k < blades; k++) { const a = k / blades * TAU, c = Math.cos(a), s = Math.sin(a), g = ni(new THREE.BoxGeometry(R - 0.3, 0.05, chord)); g.translate((R - 0.3) / 2 + 0.3, 0.02, 0); g.rotateY(-a); pgeo(rb, g, null, new THREE.Color(DK[0], DK[1], DK[2]));
    const tip = ni(new THREE.BoxGeometry(0.4, 0.052, chord + 0.01)); tip.translate(R - 0.2, 0.02, 0); tip.rotateY(-a); pgeo(rb, tip, null, new THREE.Color(0.8, 0.7, 0.15)); void c; void s; }
  if (dome) { const g = ni(new THREE.SphereGeometry(0.42, 14, 10)); g.translate(0, 0.62, 0); pgeo(rb, g, null, new THREE.Color(0.32, 0.35, 0.3)); const [m, mm] = cylBetween([0, 0.1, 0], [0, 0.3, 0], 0.12, 8); pgeo(rb, m, mm, new THREE.Color(0.2, 0.2, 0.22)); }
  hub.add(rb.mesh(PL.dark, true, false)); const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 36), PL.disc.clone()); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; hub.add(disc); P.hdisc = disc; root.add(hub);
}
function bhTailRotor(P, root, x, y, z, R, blades) {
  const tr = new THREE.Group(); tr.position.set(x, y, z); P.tspin = tr; const tb = new GB(0, 0, false);
  for (let k = 0; k < blades; k++) { const g = ni(new THREE.BoxGeometry(0.04, R * 2, 0.16)); g.rotateX(k / blades * Math.PI); pgeo(tb, g, null, new THREE.Color(0.08, 0.08, 0.09)); }
  pbox(tb, -0.06, -0.1, -0.1, 0.06, 0.1, 0.1, 0.25, 0.25, 0.27); tr.add(tb.mesh(PL.dark, true, false)); root.add(tr);
}
const _bhc = (a) => new THREE.Color(a[0], a[1], a[2]);

/* ---------- WARDEN UH-9 ---------- */
function buildWarden(liv) {
  planeInit(); const root = new THREE.Group(), P = planeParts(), A = _plgc(liv.a), B = _plgc(liv.b), DK = [0.06, 0.065, 0.07], GR = [0.2, 0.21, 0.22], WH = [0.85, 0.85, 0.82];
  const gbP = new GB(0, 0, false), gbPD = new GB(0, 0, false), gbD = new GB(0, 0, false), glass = [];
  const rings = [{ z: 5.75, w: 0.2, h: 0.24, y: 1.55, n: 2 }, { z: 5.4, w: 0.72, h: 0.66, y: 1.6, n: 2.2 }, { z: 4.6, w: 1.12, h: 0.98, y: 1.76, n: 2.6 }, { z: 3.4, w: 1.3, h: 1.14, y: 1.86, n: 3 }, { z: 1.4, w: 1.38, h: 1.2, y: 1.92, n: 3.3 },
    { z: -1.6, w: 1.36, h: 1.18, y: 1.95, n: 3.2 }, { z: -2.6, w: 1.1, h: 1.0, y: 2.1, n: 3 }, { z: -3.8, w: 0.7, h: 0.66, y: 2.4, n: 2.6 }, { z: -5.2, w: 0.42, h: 0.44, y: 2.6, n: 2.3 }, { z: -9.6, w: 0.28, h: 0.32, y: 2.8, n: 2.2 }, { z: -10.9, w: 0.24, h: 0.3, y: 2.95, n: 2.2 }];
  pgeo(gbP, loftPlane(rings, 30, (x, y, z, r) => { if (y < r.y - r.h * 0.6) return B; if (z > 4.9 && y > r.y + r.h * 0.2) return DK; return A; }));
  /* cockpit glass, cabin windows, sliding doors and their rails, the step */
  glassBand(glass, rings, 3.75, 5.55, 0.35, Math.PI - 0.35, 3, 8, 1.02);
  for (const s of [1, -1]) {
    for (const z of [1.6, 0.2, -1.2]) pbox(gbD, s * 1.37, 2.15, z - 0.45, s * 1.39 + (s > 0 ? 0.01 : -0.01), 2.65, z + 0.45, 0.1, 0.13, 0.16);
    pbox(gbD, s * 1.385, 1.05, -1.9, s * 1.395, 2.85, -1.86, ...DK); pbox(gbD, s * 1.385, 1.05, 2.2, s * 1.395, 2.85, 2.24, ...DK); pbox(gbD, s * 1.39, 2.88, -2.3, s * 1.44, 2.94, 2.4, ...GR);
    pbox(gbD, s * 1.15, 0.95, 2.4, s * 1.5, 1.0, 3.2, ...GR);   /* step */
    pbox(gbD, s * 1.36, 2.0, 3.6, s * 1.38, 2.62, 4.4, 0.1, 0.13, 0.16);   /* cockpit door window */
    /* a stub pylon behind the door with a rocket pod (19 rockets) */
    pbox(gbD, s * 1.3, 1.95, -2.3, s * 2.05, 2.05, -1.6, ...GR); { const [g, m] = cylBetween([s * 2.0, 1.72, -1.0], [s * 2.0, 1.72, -2.7], 0.24, 14); pgeo(gbPD, g, m, _bhc(B)); const [cg, cm] = cylBetween([s * 2.0, 1.72, -0.98], [s * 2.0, 1.72, -1.02], 0.2, 14); pgeo(gbD, cg, cm, _bhc(DK)); }
    /* the door gun on its pintle */
    const gx = s * 1.6; pbox(gbD, gx - 0.04, 1.9, 1.0, gx + 0.04, 2.25, 1.08, ...GR); { const [g, m] = cylBetween([gx, 2.25, 0.7], [gx, 2.32, 2.1], 0.05, 6); pgeo(gbD, g, m, _bhc(DK)); } pbox(gbD, gx - 0.07, 2.15, 0.7, gx + 0.07, 2.35, 1.2, ...DK); pbox(gbD, gx - 0.12, 2.05, 1.15, gx + (s > 0 ? -0.02 : 0.02) * 0 + 0.12, 2.25, 1.35, 0.25, 0.27, 0.2);
  }
  /* the engines: two nacelles over the cabin, intakes forward, exhausts out to the sides; the transmission fairing and the mast */
  for (const s of [1, -1]) { const [g, m] = cylBetween([s * 0.68, 3.2, 1.4], [s * 0.68, 3.2, -1.9], 0.42, 14); pgeo(gbP, g, m, _bhc(A)); const [ig, im] = cylBetween([s * 0.68, 3.2, 1.6], [s * 0.68, 3.2, 1.38], 0.34, 14); pgeo(gbD, ig, im, _bhc(DK));
    const [eg, em] = cylBetween([s * 0.7, 3.25, -1.9], [s * 1.2, 3.35, -2.6], 0.3, 10); pgeo(gbD, eg, em, _bhc(GR)); }
  pbox(gbP, -0.55, 2.95, -2.1, 0.55, 3.55, 2.0, ...A); pbox(gbPD, -0.32, 3.55, -0.5, 0.32, 3.75, 0.9, ...B);
  { const [g, m] = cylBetween([0, 3.7, 0.2], [0, 4.05, 0.2], 0.16, 10); pgeo(gbD, g, m, _bhc(GR)); }
  bhRotor(P, root, 4.1, 0.2, 8.2, 4, 0.55, false);
  /* the tail: a fin up and back, the tail rotor on its right, a big stabilator, the tail wheel */
  pgeo(gbPD, wingGeo({ x0: 0, z0: -9.4, y0: 2.7, span: 2.4, rc: 1.6, tc: 0.9, sweep: 1.1, dih: 0, th: 0.08, top: A, bot: A, side: 1, up: true }, 0, 1, 0, 1));
  for (const s of [1, -1]) pgeo(gbPD, wingGeo({ x0: 0.12, z0: -9.7, y0: 3.0, span: 2.1, rc: 1.1, tc: 0.8, sweep: 0.15, dih: 0, th: 0.07, top: A, bot: B, side: s }, 0, 1, 0, 1));
  bhTailRotor(P, root, 0.36, 4.45, -11.2, 1.65, 4);
  /* white numbers on the tail, a black anti-glare panel, a red beacon */
  pbox(gbD, 0.22, 2.75, -8.2, 0.235, 3.05, -6.4, ...WH); pbox(gbD, -0.235, 2.75, -8.2, -0.22, 3.05, -6.4, ...WH);
  pbox(gbD, -0.08, 3.58, -2.1, 0.08, 3.68, -1.95, 0.9, 0.05, 0.05);
  /* fixed main wheels on struts, a tail wheel */
  for (const s of [1, -1]) { wheelAt(gbD, s * 1.55, 0.42, 2.7, 0.42, 0.26); const [g, m] = cylBetween([s * 1.0, 1.2, 2.7], [s * 1.52, 0.45, 2.7], 0.08, 8); pgeo(gbD, g, m, _bhc(GR)); const [g2, m2] = cylBetween([s * 1.0, 1.0, 3.3], [s * 1.52, 0.5, 2.75], 0.06, 6); pgeo(gbD, g2, m2, _bhc(GR)); }
  wheelAt(gbD, 0, 0.3, -8.8, 0.3, 0.18); { const [g, m] = cylBetween([0, 2.6, -8.6], [0, 0.32, -8.8], 0.07, 6); pgeo(gbD, g, m, _bhc(GR)); }
  /* the nose: pitot tubes, a weather radar bump */
  for (const s of [1, -1]) { const [g, m] = cylBetween([s * 0.35, 1.95, 5.3], [s * 0.35, 2.0, 6.2], 0.02, 5); pgeo(gbD, g, m, _bhc(GR)); }
  mkCockpit(P, root, { hw: 1.0, fy: 1.0, sy: 2.55, zb: 2.4, zf: 4.9, dy: 2.05, ex: 0.5, pw: 1.3, seat: true, stick: true });
  const gm = mergeGlass(glass); if (gm) { gm.renderOrder = 2; root.add(gm); }
  finishPlane(root, [[gbP, PL.paint], [gbPD, PL.paintD], [gbD, PL.dark]]);
  return { root, parts: P, spec: PSPEC.warden };
}

/* ---------- HORNET AH-4 ---------- */
function buildHornet(liv) {
  planeInit(); const root = new THREE.Group(), P = planeParts(), A = _plgc(liv.a), B = _plgc(liv.b), DK = [0.05, 0.055, 0.06], GR = [0.2, 0.21, 0.22], MS = [0.75, 0.75, 0.72];
  const gbP = new GB(0, 0, false), gbPD = new GB(0, 0, false), gbD = new GB(0, 0, false), glass = [];
  const rings = [{ z: 5.35, w: 0.16, h: 0.2, y: 1.55, n: 2 }, { z: 4.85, w: 0.46, h: 0.5, y: 1.62, n: 2.4 }, { z: 3.9, w: 0.56, h: 0.76, y: 1.78, n: 2.8 }, { z: 2.3, w: 0.6, h: 0.98, y: 1.98, n: 3 }, { z: 0.6, w: 0.62, h: 1.08, y: 2.08, n: 3 },
    { z: -1.2, w: 0.6, h: 0.98, y: 2.12, n: 3 }, { z: -2.6, w: 0.45, h: 0.62, y: 2.3, n: 2.6 }, { z: -4.6, w: 0.3, h: 0.38, y: 2.42, n: 2.4 }, { z: -8.6, w: 0.2, h: 0.28, y: 2.52, n: 2.2 }, { z: -9.5, w: 0.18, h: 0.26, y: 2.62, n: 2.2 }];
  pgeo(gbP, loftPlane(rings, 30, (x, y, z, r) => (y < r.y - r.h * 0.55 ? B : A)));
  /* the stepped tandem canopy: flat panes over the gunner (front, lower) and the pilot (behind, higher), with frames */
  const cano = (z0, z1, yb, yt, w) => { for (const s of [1, -1]) { glassQuad(glass, [s * w, yb, z1], [s * w, yb, z0], [s * w * 0.75, yt, z0 - 0.1], [s * w * 0.75, yt, z1 + 0.05]); pbox(gbD, s * w - 0.02, yb - 0.02, z0 - 0.05, s * w + 0.02, yt, z0 + 0.02, ...DK); }
    glassQuad(glass, [-w * 0.75, yt, z0 - 0.1], [w * 0.75, yt, z0 - 0.1], [w * 0.75, yt, z1 + 0.05], [-w * 0.75, yt, z1 + 0.05]); glassQuad(glass, [-w, yb, z1], [w, yb, z1], [w * 0.75, yt, z1 + 0.05], [-w * 0.75, yt, z1 + 0.05]); };
  cano(2.6, 3.9, 2.05, 2.62, 0.58); cano(1.0, 2.5, 2.35, 3.0, 0.6);
  pbox(gbP, -0.45, 2.6, 2.45, 0.45, 2.72, 2.65, ...A);   /* the blast shield between the seats */
  /* the sponsons, the engines on the shoulders and their exhausts turned out, the mast fairing */
  for (const s of [1, -1]) {
    pbox(gbP, s * 0.55, 1.45, -0.9, s * 1.05, 2.05, 2.0, ...A); pbox(gbD, s * 1.05, 1.5, -0.8, s * 1.06, 1.95, 1.9, ...B);
    const [g, m] = cylBetween([s * 0.82, 2.85, 0.2], [s * 0.82, 2.85, -2.0], 0.36, 12); pgeo(gbP, g, m, _bhc(A)); const [ig, im] = cylBetween([s * 0.82, 2.85, 0.35], [s * 0.82, 2.85, 0.18], 0.3, 12); pgeo(gbD, ig, im, _bhc(DK));
    const [eg, em] = cylBetween([s * 0.85, 2.9, -2.0], [s * 1.35, 2.95, -2.5], 0.26, 10); pgeo(gbD, eg, em, _bhc(GR));
  }
  pbox(gbP, -0.4, 2.6, -2.0, 0.4, 3.25, 1.0, ...A); { const [g, m] = cylBetween([0, 3.2, -0.4], [0, 3.6, -0.4], 0.15, 10); pgeo(gbD, g, m, _bhc(GR)); }
  bhRotor(P, root, 3.65, -0.4, 7.3, 4, 0.5, true);
  /* stub wings, rocket pods, missile rails with four missiles each */
  for (const s of [1, -1]) {
    pgeo(gbPD, wingGeo({ x0: 0.55, z0: 0.6, y0: 2.0, span: 1.9, rc: 1.2, tc: 0.95, sweep: 0.1, dih: -0.12, th: 0.1, top: A, bot: B, side: s }, 0, 1, 0, 1));
    const px = s * 1.55; pbox(gbD, px - 0.05, 1.72, -0.1, px + 0.05, 1.92, 0.5, ...DK); { const [g, m] = cylBetween([px, 1.5, 1.0], [px, 1.5, -0.7], 0.24, 14); pgeo(gbPD, g, m, _bhc(B)); const [cg, cm] = cylBetween([px, 1.5, 1.02], [px, 1.5, 0.98], 0.2, 14); pgeo(gbD, cg, cm, _bhc(DK)); }
    const mx = s * 2.25; pbox(gbD, mx - 0.05, 1.62, -0.4, mx + 0.05, 1.84, 0.8, ...DK);
    for (const [dx, dy] of [[-0.14, -0.12], [0.14, -0.12], [-0.14, -0.38], [0.14, -0.38]]) { const [g, m] = cylBetween([mx + dx, 1.74 + dy, 1.0], [mx + dx, 1.74 + dy, -0.6], 0.075, 8); pgeo(gbD, g, m, _bhc(MS)); const [ng, nm] = cylBetween([mx + dx, 1.74 + dy, 1.0], [mx + dx, 1.74 + dy, 1.14], 0.05, 8); pgeo(gbD, ng, nm, _bhc([0.2, 0.2, 0.2])); }
  }
  /* the chin cannon on its turret, the nose sensor turret */
  { const g = ni(new THREE.SphereGeometry(0.3, 12, 8)); g.translate(0, 1.15, 3.8); pgeo(gbD, g, null, _bhc(GR)); const [bg, bm] = cylBetween([0, 1.1, 3.9], [0, 1.05, 5.1], 0.05, 8); pgeo(gbD, bg, bm, _bhc(DK)); }
  { const g = ni(new THREE.SphereGeometry(0.33, 14, 10)); g.translate(0, 1.45, 5.15); pgeo(gbD, g, null, _bhc([0.16, 0.17, 0.17])); pbox(gbD, -0.18, 1.35, 5.38, 0.18, 1.55, 5.45, 0.05, 0.08, 0.1); }
  /* tail fin, the stabiliser low on the boom, the tail rotor (four blades, a scissor) on the left */
  pgeo(gbPD, wingGeo({ x0: 0, z0: -8.4, y0: 2.55, span: 2.0, rc: 1.5, tc: 0.9, sweep: 0.9, dih: 0, th: 0.08, top: A, bot: A, side: 1, up: true }, 0, 1, 0, 1));
  for (const s of [1, -1]) pgeo(gbPD, wingGeo({ x0: 0.1, z0: -8.5, y0: 2.6, span: 1.5, rc: 0.9, tc: 0.7, sweep: 0.1, dih: 0, th: 0.07, top: A, bot: B, side: s }, 0, 1, 0, 1));
  bhTailRotor(P, root, -0.34, 4.0, -9.6, 1.4, 4);
  /* main gear on trailing arms, a tail wheel */
  for (const s of [1, -1]) { wheelAt(gbD, s * 1.2, 0.38, 2.1, 0.38, 0.22); const [g, m] = cylBetween([s * 0.6, 1.45, 2.4], [s * 1.18, 0.42, 2.1], 0.07, 8); pgeo(gbD, g, m, _bhc(GR)); }
  wheelAt(gbD, 0, 0.26, -8.2, 0.26, 0.15); { const [g, m] = cylBetween([0, 2.4, -8.0], [0, 0.28, -8.2], 0.06, 6); pgeo(gbD, g, m, _bhc(GR)); }
  mkCockpit(P, root, { hw: 0.5, fy: 1.55, sy: 2.95, zb: 1.0, zf: 2.4, dy: 2.4, ex: 0, pw: 0.8, seat: true, stick: true });
  const gm = mergeGlass(glass); if (gm) { gm.renderOrder = 2; root.add(gm); }
  finishPlane(root, [[gbP, PL.paint], [gbPD, PL.paintD], [gbD, PL.dark]]);
  return { root, parts: P, spec: PSPEC.hornet };
}
Planes.build.warden = buildWarden; Planes.build.hornet = buildHornet;

/* ---------- the save: which have been registered at the airport ---------- */
Heli.save = function () { return save.bastion || (save.bastion = { reg: {}, tank: false }); };
Heli.registered = (id) => !!Heli.save().reg[id];
/* made once the airport fleet exists: on the pads, locked, or at the airport if they are yours */
Heli.make = function () {
  if (Heli.made || !Fly.inited || !Bastion.s || !Air.s) return; Heli.made = true; const A = Air.s;
  BSH.IDS.forEach((id, k) => {
    const pad = BS_L.pads[k], yawPad = -Math.PI / 2 + 0.3, reg = Heli.registered(id), at = reg ? BSH.AIR[id] : null;
    const x = reg ? A.cx + at[0] : BASTION.X + pad[0], z = reg ? A.cz + at[1] : BASTION.Z + pad[1], yaw = reg ? at[2] : yawPad;
    const P = Fly.make({ id, hue: 0, u: x - A.cx, v: z - A.cz, yaw }); P.base = true; P.bdmg = 0; P.pad = { x: BASTION.X + pad[0], z: BASTION.Z + pad[1], yaw: yawPad };
    if (!reg) Heli.lock(P, true); Heli.list.push(P);
  });
};
/* the lock: a wheel clamp chained to a ground anchor, the blades strapped down */
Heli.lock = function (P, on) {
  P.locked = on; if (P.lockMesh) { P.holder.remove(P.lockMesh); P.lockMesh = null; }
  if (!on) return; const gb = new GB(0, 0, false), YEL = [0.9, 0.7, 0.05], RED = [0.75, 0.08, 0.06], STL = [0.35, 0.36, 0.38], S = P.spec, gz = S.gear.nz;
  pbox(gb, 1.0, 0.05, gz - 0.35, 1.9, 0.85, gz + 0.35, ...YEL); pbox(gb, 1.2, 0.85, gz - 0.12, 1.7, 1.0, gz + 0.12, ...RED);
  for (let k = 0; k < 6; k++) pbox(gb, 1.9 + k * 0.18, 0.08, gz - 0.04, 2.02 + k * 0.18, 0.18, gz + 0.04, ...STL); pbox(gb, 3.0, 0, gz - 0.2, 3.4, 0.25, gz + 0.2, 0.2, 0.2, 0.22);
  const rotZ = S.rotR * 0.8; pbox(gb, -0.04, 0.0, rotZ - 0.04 - 2, 0.04, S.cgY + 2.2, rotZ - 1.96, ...YEL);   /* the blade strap down to a stake */
  const m = gb.mesh(PL.dark, true, false); m.position.y = -P.spec.cgY; P.holder.add(m); P.lockMesh = m;
};
/* E at a locked helicopter: work at the lock (it's noisy) */
Heli.update = function (dt) {
  if (!Heli.made) { Heli.make(); if (!Heli.made) return; }
  const P = Fly.near && Fly.near.locked ? Fly.near : null;
  if (P && Foot.on && Keys.KeyE && App.mode === 'play') {
    if (Heli.pickP !== P) { Heli.pickP = P; Heli.pickT = 0; }
    Heli.pickT += dt; Heli.msgT -= dt;
    if (Heli.msgT <= 0) { Heli.msgT = 0.45; if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.07, 0.45, 1500, 7000, Snd.sfx); Snd.tone(t, 600 + Math.random() * 500, 0.08, 'square', 0.05, 3000, 0.002, Snd.sfx); } }
    /* the noise carries: guards close by hear it */
    for (const g of Guards.list) if (g.mode !== 'down' && g.mode !== 'alert' && Math.hypot(g.x - Foot.x, g.z - Foot.z) < 22) g.see = Math.min(1.2, g.see + dt * 0.12);
    if (Heli.pickT >= BSH.PICK) { Heli.lock(P, false); Heli.pickP = null; Heli.pickT = 0; UI.toast('Lock broken · F to climb into the ' + P.spec.name, 'good'); if (Snd.ok) Snd.win(); }
  } else if (Heli.pickP && !(Keys.KeyE && P === Heli.pickP)) { Heli.pickT = Math.max(0, Heli.pickT - dt * 0.5); if (Heli.pickT <= 0) Heli.pickP = null; }
  /* register: land a stolen one at the airport and stop */
  for (const Q of Heli.list) {
    if (Q.st === 'parked' && !Heli.registered(Q.id) && !Q.locked && Air.near(Q.x, Q.z, 30) && Q.gnd !== false) Heli.register(Q);
    if (Fly.on && Fly.p === Q && Q.gnd && Q.speed < 2 && !Heli.registered(Q.id) && Air.near(Q.x, Q.z, 30)) Heli.register(Q);
    /* not yours yet: wrecked or abandoned, it goes back to its pad and is locked again */
    if (Fly.on && Fly.p === Q) Q.taken = true;
    if (!Heli.registered(Q.id) && Q.taken && Q.st === 'parked' && !(Fly.on && Fly.p === Q) && !Q.locked && Math.hypot(Q.x - Q.pad.x, Q.z - Q.pad.z) < 3) { Q.taken = false; Heli.lock(Q, true); }
  }
};
Heli.register = function (P) {
  const S = Heli.save(); S.reg[P.id] = true; writeSave(); const A = Air.s, at = BSH.AIR[P.id];
  P.home = { x: A.cx + at[0], y: Air.groundY(A.cx + at[0], A.cz + at[1]) + P.spec.cgY, z: A.cz + at[1], yaw: at[2] };
  UI.banner('The ' + P.spec.name + ' is yours · it lives at the airport now', 'REGISTERED'); if (Snd.ok) Snd.win();
};
/* rockets: B or a click fires from the pods, left and right in turn; they burst like the tank's shells (08_bastank.js): boats, gun bunkers
   and guards (knocked down, nobody dies) */
const BSH_POD = { hornet: [[1.55, 1.5, 1.0], [-1.55, 1.5, 1.0]], warden: [[2.0, 1.72, -1.0], [-2.0, 1.72, -1.0]] };
Heli.armed = () => Fly.on && Fly.p && BSH_POD[Fly.p.id] && Fly.p.st === 'flying';
Heli.fire = function () {
  if (!Heli.armed() || (Heli.rel || 0) > App.time) return; const P = Fly.p, pods = BSH_POD[P.id], k = (Heli.side = (Heli.side || 0) ^ 1), p = pods[k];
  Heli.rel = App.time + 0.22; const o = new THREE.Vector3(p[0], p[1] - P.spec.cgY, p[2] + 0.6).applyQuaternion(P.q), f = new THREE.Vector3(0, 0, 1).applyQuaternion(P.q), V = 190;
  const x = P.x + o.x, y = P.y + o.y, z = P.z + o.z; Tank.shells.push({ x, y, z, vx: f.x * V + (P.vx || 0), vy: f.y * V + (P.vy || 0), vz: f.z * V + (P.vz || 0), t: 0, rk: true });
  for (let i = 0; i < 6; i++) emit(Part.smoke, x, y, z, -f.x * 6 + (Math.random() - 0.5) * 2, -f.y * 6 + (Math.random() - 0.5) * 2, -f.z * 6 + (Math.random() - 0.5) * 2, 1.2, 1, 3, 0.85, 0.85, 0.82, 0.7, 0);
  emit(Part.fire, x, y, z, 0, 0, 0, 0.15, 1.2, 3, 1, 0.8, 0.4, 1, 0);
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.5, 0.45, 200, 3000, Snd.sfx); Snd.tone(t, 180, 0.4, 'sawtooth', 0.04, 1200, 0.005, Snd.sfx); }
  if (Math.hypot(P.x - BASTION.X, P.z - BASTION.Z) < BASTION.R + 500) for (const g of Guards.list) if (g.mode === 'post' || g.mode === 'patrol') { if (Math.hypot(g.x - P.x, g.z - P.z) < 400) Guards.raise(g, { x: P.x, z: P.z }); break; }
};
Heli.key = function (code) { if (code === 'KeyB' && Heli.armed()) { Heli.fire(); return true; } return false; };
window.addEventListener('mousedown', (e) => { if (e.button === 0 && typeof App !== 'undefined' && App.mode === 'play' && Heli.armed() && e.target && e.target.tagName === 'CANVAS') Heli.fire(); });
Heli.label = function () {
  const P = Fly.near, pct = Heli.pickP === P ? Math.round(Heli.pickT / BSH.PICK * 100) : 0;
  return pct > 0 ? '<em>E</em> Breaking the lock… ' + pct + ' % · keep holding (it\'s noisy)' : '<em>HOLD E</em> Break the lock on the ' + esc(P.spec.name) + ' · ' + esc(P.spec.role);
};
