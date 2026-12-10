/* ================= THE ANOMALY: the secret car =================
   A car that isn't really a car: a pearl-white lens of a hull that floats a metre off the ground on a violet glow, a spinning halo ring round its middle, a glass
   bubble for a cockpit, two long mandibles out front with lights at their tips, a swept spine fin and three glowing thrusters at the back.
   No wheels to be seen. Every number on it is double the best of any other car in the game, custom and prize cars included: power for its
   weight, grip, braking, off-road grip, downforce, top gearing, and a quarter of the least drag. Its stat bars run off the end.
   It's hidden: open the menu, go to Settings, and at the bottom type 1865 into "Enter code" (or type 1 8 6 5 in your garage). It
   unlocks with a full-screen reveal and confetti. Saved; it's in your garage from then on. */
const ANOM = { ID: 'anomaly', CODE: '1865', SEQ: ['Digit1', 'Digit8', 'Digit6', 'Digit5'] };
const Secret = { i: 0, el: null, conf: null };

/* ---------- the car: every number doubled from the best of the rest ---------- */
(function anomalyCar() {
  const others = CARS.filter((d) => d.id !== ANOM.ID && d.p && d.t);
  const mx = (f) => Math.max(...others.map(f).filter((v) => isFinite(v))), mn = (f) => Math.min(...others.map(f).filter((v) => isFinite(v) && v > 0));
  const vtop = (d) => (d.p.red || 6000) / 60 * TAU * (d.p.rw || 0.33) / ((d.p.fd || 3.5) * Math.min(...d.p.gears));
  const fast = others.reduce((a, d) => (vtop(d) > vtop(a) ? d : a), others[0]), M = 1000, gears = fast.p.gears.slice(), red = fast.p.red || 7000, rw = 0.34;
  const fd = red / 60 * TAU * rw / (Math.min(...gears) * vtop(fast) * 2);
  const p = { m: M, a: 1.3, b: 1.3, Iz: 1500, rw, fd, gears, idle: 1100, red, track: 2.0, cgh: 0.3, rd: 0.4, awd: true, rsf: 0.5, ab: 0.5, cf: 15, cr: 17 };
  const t = { Tmax: 2 * mx((d) => d.t.Tmax / d.p.m) * M, mu: 2 * mx((d) => d.t.mu), cd: mn((d) => d.t.cd) / 4, brk: 2 * mx((d) => d.t.brk), off: 2 * mx((d) => d.t.off || 1), cl: 2 * Math.max(0.5, mx((d) => d.t.cl || 0)) };
  const st = { spd: 2 * mx((d) => d.stats ? d.stats.spd : 0), acc: 2 * mx((d) => d.stats ? d.stats.acc : 0), hdl: 2 * mx((d) => d.stats ? d.stats.hdl : 0), off: 2 * mx((d) => d.stats ? d.stats.off : 0) };
  const d = { id: ANOM.ID, name: 'The Anomaly', cls: 'Secret · ???', price: 0, paint: 0, olive: 0xeae6f4, dy: 1.6, snd: { f: 1.6, lp: 0.2, whine: true }, dial: 900, rank: 0, exclusive: true, secret: true,
    blurb: 'Nobody knows who built it or how it floats. Every stat is double the best car in the game. Unlocked with a code typed in your garage.',
    p, t, stats: st, body: { susp: 0.06, L: 4.8, W: 2.5, H: 0.5, C: 0.5, wr: 0.05, y0: 0.4, tw: 0.04, rim: [0.9, 0.9, 0.95], rimStyle: 'steel', tire: 'slick', custom: 'anomaly', noWheels: true } };
  CARS.push(d); CAR_BY_ID[d.id] = d; const b = d.body; d.top = b.y0 + b.H + 0.1 + b.C + 1.3; d.hl = b.L / 2;
})();
function anomalyRig(S, gP, gG, gT, gD, gLt, tl, lod) {
  const seg = lod ? 18 : 36, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  const put = (gb, geo, x, y, z, sx, sy, sz, c, rx, ry, rz) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), Sc.set(sx, sy, sz)); gb.geo(geo, M, new THREE.Color(c[0], c[1], c[2]), 0); };
  const SPH = ni(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6))), CYL = ni(new THREE.CylinderGeometry(1, 1, 1, seg)), BOX = ni(new THREE.BoxGeometry(1, 1, 1)), CONE = ni(new THREE.ConeGeometry(1, 1, seg));
  const TOR = ni(new THREE.TorusGeometry(1, 0.06, 10, seg * 2)), WH = [1, 1, 1], PEARL = [0.86, 0.84, 0.9], DK = [0.03, 0.02, 0.05], VIO = [0.75, 0.3, 1.0], CY = [0.4, 0.9, 1.0], GL = [1, 1, 1];
  const H = S.part('hull', [0, 1.3, 0]);
  /* the lens hull, a darker keel under it, the glass bubble */
  put(H.P, SPH, 0, 1.58, 0, 1.25, 0.36, 2.45, WH); put(H.D, SPH, 0, 1.42, -0.1, 1.05, 0.22, 2.1, DK); put(H.T, CYL, 0, 1.22, -0.1, 1.15, 0.05, 1.15, VIO);
  put(H.G, SPH, 0, 1.85, 0.55, 0.62, 0.48, 0.95, GL); put(H.T, TOR, 0, 1.78, 0.55, 0.64, 0.64, 0.64, PEARL, Math.PI / 2);
  /* the mandibles, with lights at their tips: each its own part, so it can fold in and retract into the nose */
  for (const s of [-1, 1]) { const a = [s * 0.75, 1.52, 1.6], b = [s * 0.32, 1.38, 3.05], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), MD = S.part(s > 0 ? 'md0' : 'md1', a, 'hull');
    V.set(dx / l, dy / l, dz / l); Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V); M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, Sc.set(0.12, l, 0.12)); MD.P.geo(CYL, M, new THREE.Color(1, 1, 1), 0);
    put(MD.L || gLt, SPH, b[0], b[1], b[2], 0.13, 0.13, 0.13, CY); put(H.T, CONE, s * 0.55, 1.46, 2.2, 0.16, 0.5, 0.16, DK, Math.PI / 2); }
  /* the spine fin, swept back (it folds flat); three thrusters at the tail, glowing */
  const FN = S.part('fin', [0, 1.88, -1.0], 'hull'); put(FN.P, BOX, 0, 2.05, -1.5, 0.08, 0.9, 1.4, WH, -0.5); put(FN.T, BOX, 0, 2.42, -1.85, 0.1, 0.06, 0.9, VIO, -0.5);
  for (const [x, y] of [[-0.55, 0.72], [0.55, 0.72], [0, 0.95]]) { put(H.D, CYL, x, (y) + 0.8, -2.35, 0.2, 0.3, 0.2, DK, Math.PI / 2); put(H.TL, CYL, x, (y) + 0.8, -2.52, 0.15, 0.04, 0.15, [1, 0.25, 0.9], Math.PI / 2); }
  /* the halo ring, round the middle, spinning */
  const R = S.part('ring', [0, 1.6, -0.2], 'hull'); put(R.T, TOR, 0, 1.6, -0.2, 1.5, 1.5, 1.5, VIO); put(R.P, TOR, 0, 1.6, -0.2, 1.4, 1.4, 3.0, PEARL);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; put(R.D, BOX, Math.cos(a) * 1.46, 1.6 + Math.sin(a) * 1.46, -0.2, 0.14, 0.14, 0.2, DK, 0, 0, a); }
  /* the same ring in four quarter arcs (shown only while it transforms: it breaks apart, and each arc flies down and curls into a wheel) */
  for (let k = 0; k < 4; k++) { const ac = Math.PI / 4 + k * Math.PI / 2, RS = S.part('rs' + k, [Math.cos(ac) * 1.5, 1.6 + Math.sin(ac) * 1.5, -0.2]);
    const g1 = new THREE.TorusGeometry(1.5, 0.09, 8, 14, Math.PI / 2); g1.rotateZ(ac - Math.PI / 4); g1.translate(0, 1.6, -0.2); M.identity(); RS.T.geo(ni(g1), M, new THREE.Color(VIO[0], VIO[1], VIO[2]), 0);
    const g2 = new THREE.TorusGeometry(1.4, 0.06, 6, 14, Math.PI / 2); g2.rotateZ(ac - Math.PI / 4); g2.scale(1, 1, 3); g2.translate(0, 1.6, -0.2); RS.P.geo(ni(g2), M, new THREE.Color(PEARL[0], PEARL[1], PEARL[2]), 0);
    const g3 = new THREE.TorusGeometry(1.52, 0.03, 6, 14, Math.PI / 2); g3.rotateZ(ac - Math.PI / 4); g3.translate(0, 1.6, -0.2); (RS.L || gLt).geo(ni(g3), M, new THREE.Color(CY[0], CY[1], CY[2]), 0); }
  /* the nose turret: a dark dome on the hull's nose, a head that turns, twin barrels that lift, with glowing muzzles */
  const TU = S.part('tur', [0, 1.86, 1.85], 'hull'); put(TU.D, SPH, 0, 1.86, 1.85, 0.3, 0.14, 0.3, DK); put(TU.T, TOR, 0, 1.86, 1.85, 0.3, 0.3, 0.3, VIO, Math.PI / 2);
  const GU = S.part('gun', [0, 1.99, 1.85], 'tur'); put(GU.P, BOX, 0, 1.99, 1.92, 0.34, 0.15, 0.42, WH); put(GU.D, BOX, 0, 2.07, 1.88, 0.2, 0.05, 0.3, DK);
  for (const s of [-1, 1]) { put(GU.D, CYL, s * 0.09, 1.99, 2.42, 0.045, 0.78, 0.045, DK, Math.PI / 2); put(GU.T, CYL, s * 0.09, 1.99, 2.2, 0.06, 0.12, 0.06, VIO, Math.PI / 2); put(GU.L, SPH, s * 0.09, 1.99, 2.82, 0.055, 0.055, 0.055, CY); }
  /* the wings: folded away inside the hull, they slide out swept back when it takes off (the rig scales them out); a glowing leading edge and lights at the tips */
  for (const s of [-1, 1]) {
    const W = S.part(s < 0 ? 'wR' : 'wL', [s * 0.95, 1.52, -0.5], 'hull'), sh = new THREE.Shape(), pts = [[0, 0.55], [2.75, -1.2], [2.75, -1.75], [0, -1.45]];
    sh.moveTo(s * (0.95 + pts[0][0]), pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(s * (0.95 + pts[i][0]), pts[i][1]);
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); wg.rotateX(Math.PI / 2); wg.translate(0, 1.56, 0);
    M.identity(); W.P.geo(ni(wg), M, new THREE.Color(1, 1, 1), 0);
    const ex = 2.75, ez = -1.75, el = Math.hypot(ex, ez), ang = s > 0 ? Math.asin(-ez / el) : Math.PI - Math.asin(-ez / el);
    put(W.T, BOX, s * (0.95 + ex / 2), 1.535, 0.55 + ez / 2, el, 0.05, 0.07, VIO, 0, ang); put(W.T, BOX, s * (0.95 + ex / 2), 1.46, -1.45 - 0.15, el * 0.9, 0.03, 0.05, DK, 0, s > 0 ? Math.asin(0.3 / el) : Math.PI - Math.asin(0.3 / el));
    put(W.P, BOX, s * 3.72, 1.78, -1.5, 0.06, 0.5, 0.5, WH, 0, 0, s * -0.25); put(W.L || gLt, SPH, s * 3.72, 2.04, -1.42, 0.08, 0.08, 0.08, CY);
    for (const zz of [-0.2, -0.9]) put(W.D, CYL, s * 2.1, 1.44, zz - 0.3, 0.11, 0.5, 0.11, DK, Math.PI / 2);
  }
  /* ---------- the hypercar form ----------
     A real car body of its own, folded away (scaled to nothing) until it shapeshifts: a low, long monocoque lofted from cross-sections (a pointed nose with a
     splitter, a falling hood, a teardrop glass canopy, a raised engine deck, a cut-off tail), four wheel-arch fenders standing proud of it, side intakes, a big
     rear wing on swan-neck pylons, a diffuser, light strips front and back. Under the arches, four anti-gravity wheels (each a part that tilts, holding a part
     that spins): upright they roll like wheels; flipped flat, their glowing faces turn to the road and the car hovers on them. */
  const TYR = [0.07, 0.08, 0.14], BLU = [0.35, 0.8, 1.0];
  const loft = (st, m) => {   /* stations [z, halfWidth, yBottom, yTop, yWidest]: a rounded (superellipse) section at each, skinned together (shared corners, so it shades smooth) and capped */
    const pos = [], idx = [], n = st.length;
    for (const [z, w, yb, yt, ym] of st) for (let k = 0; k < m; k++) { const a = k / m * TAU, c = Math.cos(a), sn = Math.sin(a), ex = Math.sign(c) * Math.pow(Math.abs(c), 0.45), ey = Math.sign(sn) * Math.pow(Math.abs(sn), 0.6);
      pos.push(w * ex, ey >= 0 ? ym + (yt - ym) * ey : ym + (ym - yb) * ey, z); }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
    for (const [ri, f] of [[0, 1], [n - 1, -1]]) { const base = pos.length / 3; let cy = 0; for (let k = 0; k < m; k++) cy += pos[(ri * m + k) * 3 + 1]; pos.push(0, cy / m, st[ri][0]);
      for (let k = 0; k < m; k++) { pos.push(pos[(ri * m + k) * 3], pos[(ri * m + k) * 3 + 1], pos[(ri * m + k) * 3 + 2]); }
      for (let k = 0; k < m; k++) { const a = base + 1 + k, b = base + 1 + (k + 1) % m; if (f > 0) idx.push(base, a, b); else idx.push(base, b, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return ni(g);
  };
  /* the body comes in pieces, each its own part, so each can unfold on its own beat: the tub; the nose; the sides; four fenders hinged at their inner edge;
     the canopy; the engine deck and tail; the rear wing, hinged at its pylons' feet */
  const HT = S.part('hcT', [0, 0.5, 0]); M.identity();
  HT.P.geo(loft([[2.5, 0.3, 0.3, 0.38, 0.33], [2.3, 0.62, 0.24, 0.5, 0.34], [1.9, 0.8, 0.22, 0.62, 0.38], [1.3, 0.86, 0.22, 0.7, 0.42], [0.6, 0.88, 0.22, 0.74, 0.44],
    [-0.2, 0.9, 0.22, 0.78, 0.45], [-1.0, 0.92, 0.22, 0.84, 0.46], [-1.8, 0.9, 0.22, 0.84, 0.46], [-2.3, 0.84, 0.24, 0.8, 0.46], [-2.48, 0.74, 0.3, 0.74, 0.48]], lod ? 16 : 28), M, new THREE.Color(1, 1, 1), 0);
  put(HT.D, BOX, 0, 0.26, 0, 1.6, 0.1, 4.2, DK); put(HT.T, BOX, 0, 0.79, 0.6, 0.04, 0.02, 1.6, VIO);
  const HN = S.part('hcN', [0, 0.35, 2.3]); put(HN.D, BOX, 0, 0.24, 2.3, 1.5, 0.04, 0.5, DK); put(HN.T, BOX, 0, 0.265, 2.53, 1.5, 0.02, 0.04, VIO);
  for (const s of [-1, 1]) put(HN.L || gLt, BOX, s * 0.45, 0.46, 2.36, 0.4, 0.035, 0.06, [0.85, 0.95, 1.0], 0, s * -0.35);   /* headlight blades */
  const HS = S.part('hcS', [0, 0.5, 0]);
  for (const s of [-1, 1]) { put(HS.D, BOX, s * 0.9, 0.52, 0.0, 0.12, 0.22, 1.2, DK); put(HS.T, BOX, s * 0.91, 0.66, 0.0, 0.1, 0.03, 1.4, VIO); put(HS.L || gLt, BOX, s * 0.86, 0.3, 0, 0.03, 0.03, 2.4, BLU); }   /* side intakes; underglow */
  const HALF = ni(new THREE.SphereGeometry(1, seg, Math.round(seg / 2), 0, TAU, 0, Math.PI / 2));
  [[1, 1.55], [-1, 1.55], [1, -1.5], [-1, -1.5]].forEach(([s, z], i) => { const F = S.part('hcF' + i, [s * 0.62, 0.55, z]); put(F.P, HALF, s * 0.95, 0.4, z, 0.34, 0.5, 0.78, WH); put(F.T, TOR, s * 0.95, 0.42, z, 0.34, 0.78, 1.0, VIO, Math.PI / 2); put(F.D, BOX, s * 0.64, 0.62, z, 0.06, 0.08, 1.1, DK); });
  const HCc = S.part('hcC', [0, 0.84, 0.05]); put(HCc.G, SPH, 0, 0.84, 0.05, 0.6, 0.38, 1.45, GL); put(HCc.T, BOX, 0, 1.2, -0.05, 0.08, 0.03, 2.2, VIO);   /* the canopy, a violet spine over it */
  const HD = S.part('hcD', [0, 0.9, -1.6]); put(HD.P, SPH, 0, 0.95, -1.6, 0.55, 0.22, 0.9, WH); for (let k = 0; k < 4; k++) put(HD.D, BOX, 0, 1.0 + k * 0.012, -1.25 - k * 0.22, 0.7, 0.02, 0.08, DK);   /* the engine deck and its louvres */
  for (let k = -3; k <= 3; k++) put(HD.D, BOX, k * 0.2, 0.3, -2.3, 0.03, 0.12, 0.45, DK);   /* the diffuser */
  put(HD.L || gLt, BOX, 0, 0.66, -2.49, 1.4, 0.05, 0.03, [1.0, 0.25, 0.55]); for (const s of [-1, 1]) put(HD.L || gLt, TOR, s * 0.35, 0.5, -2.5, 0.12, 0.12, 0.12, [0.9, 0.35, 1.0]);   /* the tail light bar; two exhaust rings */
  const HW = S.part('hcW', [0, 0.85, -2.25]);   /* the rear wing on swan-neck pylons, with end plates */
  for (const s of [-1, 1]) { put(HW.D, BOX, s * 0.45, 1.1, -2.25, 0.05, 0.5, 0.18, DK, 0.35); put(HW.P, BOX, s * 1.0, 1.3, -2.25, 0.04, 0.3, 0.6, WH); }
  put(HW.P, BOX, 0, 1.36, -2.28, 2.0, 0.05, 0.5, WH, 0.1); put(HW.T, BOX, 0, 1.39, -2.5, 2.0, 0.03, 0.06, VIO, 0.1);
  /* the anti-gravity wheels */
  const TIRE = ni(new THREE.TorusGeometry(1, 0.34, 12, seg + 6)), BAND = ni(new THREE.TorusGeometry(1, 0.05, 8, seg + 6));
  [[1, 1.55], [-1, 1.55], [1, -1.5], [-1, -1.5]].forEach(([s, z], i) => {
    const x = s * 0.95, y = 0.38, T = S.part('wt' + i, [x, y, z]), R = S.part('ws' + i, [x, y, z], 'wt' + i);
    put(T.D, BOX, x - s * 0.16, y, z, 0.2, 0.08, 0.12, DK);   /* a stub axle; when the wheel lies flat it's the pylon up into the arch */
    put(R.D, TIRE, x, y, z, 0.29, 0.29, 0.29, TYR, 0, Math.PI / 2); put(R.L || gLt, BAND, x, y, z, 0.4, 0.4, 0.4, BLU, 0, Math.PI / 2);   /* a glowing band right round the tread */
    put(R.P, CYL, x, y, z, 0.24, 0.16, 0.24, WH, 0, 0, Math.PI / 2); put(R.D, CYL, x + s * 0.02, y, z, 0.1, 0.2, 0.1, DK, 0, 0, Math.PI / 2);
    for (let k = 0; k < 5; k++) put(R.T, BOX, x + s * 0.06, y, z, 0.03, 0.38, 0.05, VIO, (k / 5) * TAU);
    for (const o of [-1, 1]) put(R.L || gLt, TOR, x + o * s * 0.09, y, z, 0.26, 0.26, 0.26, BLU, 0, Math.PI / 2);
    put(R.L || gLt, CYL, x + s * 0.1, y, z, 0.21, 0.008, 0.21, BLU, 0, 0, Math.PI / 2);   /* the glowing face, turned to the road when it lies flat */
  });
  /* the transformation, The Anomaly to the hypercar, as a function of one number (AF.hh, 0 to 1 over about 2.4 s; H back plays it in reverse):
       0.00-0.12  it powers up: lifts a little, the halo spins faster
       0.03-0.30  the turret sinks in, the mandibles swing in and retract, the spine fin folds flat
       0.12       the halo breaks into four arcs; each flies down, tumbling, and curls into a wheel (they land one after another, 0.42-0.57)
       0.14-0.50  the shell sinks and flattens into the body as it forms
       0.30-0.62  the tub spreads out sideways        0.42-0.66  the nose slides forward      0.48-0.68  the side intakes push out
       0.50-0.86  the fenders swing down over the wheels, one after another, like clamshells
       0.60-0.80  the canopy rises    0.62-0.82  the engine deck slides back    0.70-0.92  the rear wing swings up on its pylons
       0.84-0.98  the wheels flip flat, glowing
     Each piece eases in with a little overshoot, so it locks into place. AF.update plays the sounds and sparks at the same beats (15_secretfly.js). */
  const sg = (a, b, x) => clamp((x - a) / (b - a), 0, 1), eio = (x) => x * x * (3 - 2 * x), eo = (x) => 1 - (1 - x) * (1 - x) * (1 - x), bo = (x) => { const c = 1.9; return x <= 0 ? 0 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const WP = [[0.95, 0.38, 1.55], [-0.95, 0.38, 1.55], [0.95, 0.38, -1.5], [-0.95, 0.38, -1.5]], RSW = [0, 1, 3, 2], RS0 = [0, 1, 2, 3].map((k) => { const ac = Math.PI / 4 + k * Math.PI / 2; return [Math.cos(ac) * 1.5, 1.6 + Math.sin(ac) * 1.5, -0.2]; });
  const vis = (o, v) => { if (o) o.visible = v; }, sc = (o, x, y, z) => { if (o) o.scale.set(Math.max(0.001, x), Math.max(0.001, y == null ? x : y), Math.max(0.001, z == null ? x : z)); };
  void gP; void gG; void gT; void gD; void tl;
  return function (grp, sus, cs, dt) {
    const P = grp.userData.parts; if (!P) return; const U = grp.userData, t = (U.t = (U.t || 0) + (dt || 0)), v = cs === car ? Math.abs(car.speed) : (U.v || 0);
    const A = cs === car && typeof AF !== 'undefined' ? AF : null, k = A ? A.k : 0, e = k * k * (3 - 2 * k);   /* flight: the wings slide out and the halo lies down flat */
    const hh = A ? A.hh : 0;
    /* the shell: powers up (lifts), then sinks and flattens into the forming body, and is gone once the body covers it */
    const lift = sg(0, 0.1, hh) * (1 - sg(0.2, 0.45, hh)) * 0.28, sink = eio(sg(0.14, 0.5, hh));
    P.hull.position.y = lerp(1.3 + Math.sin(t * 2.2) * 0.07 * (1 - e) * (1 - sg(0, 0.1, hh)), 0.74, sink) + lift; P.hull.rotation.z = Math.sin(t * 1.3) * 0.015 * (1 - e) * (1 - sink);
    sc(P.hull, lerp(1, 0.7, sink), lerp(1, 0.36, sink), lerp(1, 0.92, sink)); vis(P.hull, hh < 0.66);
    const tr = eio(sg(0.03, 0.2, hh)); if (P.tur) { P.tur.position.y = 1.86 - 0.3 * tr; sc(P.tur, 1 - 0.95 * tr); P.tur.rotation.y = A ? A.tY * (1 - tr) : 0; } if (P.gun) P.gun.rotation.x = A ? -A.tP * (1 - tr) : 0;
    for (const s of [1, -1]) { const m = P[s > 0 ? 'md0' : 'md1'], f1 = eio(sg(0.05, 0.18, hh)), f2 = eio(sg(0.14, 0.28, hh)); if (m) { m.rotation.y = -s * 1.15 * f1; sc(m, 1 - 0.9 * f2); vis(m, f2 < 0.99); } }
    if (P.fin) P.fin.rotation.x = -1.05 * eio(sg(0.08, 0.3, hh));
    /* the halo: spins (faster as it powers up); breaks at 0.12 */
    P.ring.rotation.z += (dt || 0) * (1.2 + v * 0.12 + 9 * sg(0, 0.12, hh)); P.ring.rotation.x = e * Math.PI / 2; P.ring.position.y = 1.6 + e * 0.36; vis(P.ring, hh < 0.12);
    for (let q = 0; q < 4; q++) { const m = P['rs' + q]; if (!m) continue; const wi = RSW[q], a0 = 0.12 + q * 0.05, f = sg(a0, a0 + 0.3, hh), ff = eio(f), W = WP[wi], S0 = RS0[q];
      vis(m, hh >= 0.12 && f < 1); if (!m.visible) continue;
      m.position.set(lerp(S0[0], W[0], ff), lerp(S0[1] + lift, W[1], ff) + Math.sin(Math.PI * f) * 0.9, lerp(S0[2], W[2], ff));
      m.rotation.set(f * Math.PI * 3, ff * Math.PI / 2, f * Math.PI * (q % 2 ? -2 : 2)); sc(m, lerp(1, 0.26, eo(f))); }
    /* the body, piece by piece */
    const fT = sg(0.3, 0.62, hh); vis(P.hcT, fT > 0); sc(P.hcT, lerp(0.12, 1, bo(fT)), lerp(0.3, 1, eo(fT)), lerp(0.7, 1, eo(fT)));
    const fN = sg(0.42, 0.66, hh); vis(P.hcN, fN > 0); if (P.hcN) { P.hcN.position.z = 2.3 - 1.7 * (1 - bo(fN)); sc(P.hcN, lerp(0.3, 1, eo(fN)), 1, 1); }
    const fS = sg(0.48, 0.68, hh); vis(P.hcS, fS > 0); sc(P.hcS, lerp(0.6, 1, bo(fS)), lerp(0.2, 1, eo(fS)), 1);
    for (let i = 0; i < 4; i++) { const F = P['hcF' + i]; if (!F) continue; const s = i % 2 === 0 ? 1 : -1, a0 = 0.5 + i * 0.04, f = sg(a0, a0 + 0.22, hh); vis(F, f > 0); F.rotation.z = s * 2.4 * (1 - bo(f)); sc(F, lerp(0.5, 1, eo(Math.min(1, f * 2.5)))); }
    const fC = sg(0.6, 0.8, hh); vis(P.hcC, fC > 0); if (P.hcC) { P.hcC.position.y = 0.84 - 0.5 * (1 - eo(fC)); sc(P.hcC, lerp(0.5, 1, bo(fC)), lerp(0.2, 1, eo(fC)), lerp(0.6, 1, eo(fC))); }
    const fD = sg(0.62, 0.82, hh); vis(P.hcD, fD > 0); if (P.hcD) { P.hcD.position.z = -1.6 + 1.3 * (1 - bo(fD)); sc(P.hcD, lerp(0.4, 1, eo(fD))); }
    const fW = sg(0.7, 0.92, hh); vis(P.hcW, fW > 0); if (P.hcW) { P.hcW.rotation.x = 1.5 * (1 - bo(fW)); sc(P.hcW, 1, lerp(0.2, 1, eo(Math.min(1, fW * 1.6))), 1); }
    /* the wheels: each appears where its arc lands, with a pop; then all four flip flat */
    const tilt = eio(sg(0.84, 0.98, hh));
    for (let i = 0; i < 4; i++) { const T = P['wt' + i], R = P['ws' + i]; if (!T) continue; const s = i % 2 === 0 ? 1 : -1, q = RSW.indexOf(i), a1 = 0.42 + q * 0.05, g = sg(a1, a1 + 0.07, hh);
      vis(T, g > 0); sc(T, bo(g)); T.rotation.z = -s * tilt * Math.PI / 2;
      R.rotation.x += (dt || 0) * (cs === car ? car.speed : 0) / 0.38 * (1 - 0.5 * tilt) + (dt || 0) * (tilt * 6 + (g > 0 && g < 1 ? 30 : 0)); }
    if (A && hh > 0.9 && dt) A.wheelGlow(grp, dt);
    for (const n of ['wL', 'wR']) { const w = P[n]; if (!w) continue; w.visible = e > 0.01; w.scale.set(Math.max(0.01, e), 1, Math.max(0.3, e)); }
    if (A) A.attach(grp);
  };
}
CUSTOM_CARS.anomaly = anomalyRig;

/* ---------- the code ---------- */
Secret.where = () => (App.mode === 'play' && GAR.ok && GAR.inside) || (App.mode === 'pause' && App.tab === 'garage');
Secret.feed = function (code) {
  if (/^Numpad[0-9]$/.test(code)) code = 'Digit' + code.slice(6);
  if (document.activeElement && document.activeElement.id === 'sCode') return;
  if (!Secret.where()) { Secret.i = 0; return; }
  if (code === ANOM.SEQ[Secret.i]) { Secret.i++; if (Snd.ok) Snd.beep(500 + Secret.i * 120, 0.05); if (Secret.i === ANOM.SEQ.length) { Secret.i = 0; Secret.unlock(); } }
  else Secret.i = code === ANOM.SEQ[0] ? 1 : 0;
};
Secret.unlock = function () {
  if (save.owned[ANOM.ID]) { UI.toast('The Anomaly is already yours', 'info'); return; }
  save.owned[ANOM.ID] = true; writeSave(); if (typeof GAR !== 'undefined') GAR.dirty = true; Secret.show();
};
/* the Settings menu's "Enter code" box */
Secret.tryCode = function (txt) {
  const c = String(txt || '').replace(/\s+/g, '');
  if (c === ANOM.CODE) { Secret.unlock(); return true; }
  if (Snd.ok) Snd.beep(220, 0.15); UI.toast(c ? 'That code doesn\'t do anything' : 'Type a code first', 'bad'); return false;
};
window.addEventListener('keydown', (e) => { if (e.target && e.target.id === 'sCode' && e.key === 'Enter') { e.preventDefault(); Secret.tryCode(e.target.value); e.target.value = ''; } });
/* ---------- the reveal: a full-screen card and confetti ---------- */
Secret.show = function () {
  Secret.hide(); const d = CAR_BY_ID[ANOM.ID]; let img = ''; try { img = carThumb(d, 0); } catch (e) { img = ''; }
  const el = Secret.el = document.createElement('div'); el.id = 'secretUnlock';
  el.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(70,20,110,.92),rgba(6,4,14,.97));font-family:Rajdhani,sans-serif;color:#fff;text-align:center;animation:secIn .5s ease-out';
  const bars = [['SPEED', d.stats.spd], ['ACCEL', d.stats.acc], ['HANDLING', d.stats.hdl], ['OFF-ROAD', d.stats.off]].map(([l, v]) => '<div style="display:flex;align-items:center;gap:10px;margin:4px 0"><span style="width:90px;text-align:right;font-weight:700;letter-spacing:2px;opacity:.8">' + l + '</span><i style="flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden"><b style="display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff5ee6,#a35cff,#41e3ff,#5effa8,#ffe35e);background-size:200% 100%;animation:secBar 1.4s linear infinite"></b></i><span style="width:44px;font-weight:800;color:#ffe35e">2×</span></div>').join('');
  el.innerHTML = '<style>@keyframes secIn{from{opacity:0;transform:scale(1.08)}to{opacity:1;transform:none}}@keyframes secPulse{0%,100%{text-shadow:0 0 18px #c06bff,0 0 40px #7a2cff}50%{text-shadow:0 0 30px #ff7ef0,0 0 70px #a35cff}}@keyframes secBar{to{background-position:-200% 0}}@keyframes secSpin{to{transform:rotate(360deg)}}</style>' +
    '<div style="max-width:760px;width:92%;padding:28px 24px">' +
    '<div style="font-size:20px;letter-spacing:8px;opacity:.85">★ SECRET UNLOCKED ★</div>' +
    '<div style="font-size:min(15vw,96px);font-weight:800;line-height:1;margin:8px 0 2px;background:linear-gradient(90deg,#ff7ef0,#b56bff,#5fe0ff);-webkit-background-clip:text;background-clip:text;color:transparent;animation:secPulse 2s ease-in-out infinite">THE ANOMALY</div>' +
    '<div style="font-size:18px;opacity:.8;margin-bottom:10px">Nobody knows who built it. Every stat is double the best car in the game.</div>' +
    (img ? '<div style="position:relative;margin:4px auto 10px;width:min(80vw,440px)"><div style="position:absolute;inset:-30px;border-radius:50%;background:conic-gradient(from 0deg,#ff5ee6,#a35cff,#41e3ff,#5effa8,#ffe35e,#ff5ee6);filter:blur(40px);opacity:.45;animation:secSpin 6s linear infinite"></div><img src="' + img + '" style="position:relative;width:100%;border-radius:14px"></div>' : '') +
    '<div style="max-width:520px;margin:0 auto 16px">' + bars + '</div>' +
    '<button id="secDrive" style="font:800 22px Rajdhani,sans-serif;letter-spacing:3px;padding:12px 34px;border:0;border-radius:999px;background:linear-gradient(90deg,#ff5ee6,#a35cff,#41e3ff);color:#fff;cursor:pointer;box-shadow:0 0 24px #a35cff;margin:4px">DRIVE IT</button>' +
    '<button id="secClose" style="font:700 18px Rajdhani,sans-serif;padding:12px 24px;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:transparent;color:#fff;cursor:pointer;margin:4px">Later</button></div>';
  document.body.appendChild(el);
  el.querySelector('#secDrive').onclick = () => { Secret.hide(); if (App.mode === 'pause') UI.closeMenu(); applyCar(ANOM.ID, true); car.health = 100; UI.toast('The Anomaly · every stat doubled', 'good'); };
  el.querySelector('#secClose').onclick = () => Secret.hide();
  Secret.confetti(); if (Snd.ok) { Snd.win(); const t = Snd.ctx.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => Snd.tone(t + 0.12 * i, f, 0.35, 'triangle', 0.08, 6000, 0.01, Snd.sfx)); }
};
Secret.hide = function () { if (Secret.el) { Secret.el.remove(); Secret.el = null; } if (Secret.conf) { Secret.conf.stop = true; Secret.conf.cv.remove(); Secret.conf = null; } };
Secret.confetti = function () {
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;z-index:9001;pointer-events:none'; cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
  const g = cv.getContext('2d'), C = ['#ff5ee6', '#a35cff', '#41e3ff', '#5effa8', '#ffe35e', '#ff8a3d', '#ffffff'], P = [], W = cv.width, H = cv.height, st = { cv, stop: false };
  const burst = (x, y, n, up) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * (up ? 1.4 : TAU), s = (up ? 9 : 4) + Math.random() * 9; P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, c: C[(Math.random() * C.length) | 0], t: 0, k: Math.random() < 0.3 }); } };
  burst(W * 0.15, H, 160, true); burst(W * 0.85, H, 160, true); for (let i = 0; i < 120; i++) P.push({ x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, c: C[(Math.random() * C.length) | 0], t: 0, k: Math.random() < 0.3 });
  let last = performance.now(), age = 0, nb = 0;
  const tick = (now) => { if (st.stop) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; age += dt; g.clearRect(0, 0, W, H);
    if (age > 0.7 * (nb + 1) && nb < 6) { nb++; burst(W * (0.2 + Math.random() * 0.6), H * (0.2 + Math.random() * 0.3), 90, false); }
    for (const p of P) { p.vy += 18 * dt; p.vx *= 0.99; p.vy *= 0.99; p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.r += p.vr; p.t += dt; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - Math.max(0, age - 7) / 2);
      if (p.k) { g.beginPath(); g.arc(0, 0, p.w * 0.4, 0, TAU); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.t * 6)), p.w, p.h * Math.abs(Math.cos(p.t * 6)) + 1); g.restore(); }
    if (age < 9) requestAnimationFrame(tick); else { cv.remove(); if (Secret.conf === st) Secret.conf = null; } };
  requestAnimationFrame(tick); Secret.conf = st;
};
