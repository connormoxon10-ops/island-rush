/* ================= THE ANOMALY: the secret car =================
   A car that isn't really a car: a pearl-white lens of a hull that floats a metre off the ground on a violet glow, a spinning halo ring round its middle, a glass
   bubble for a cockpit, two long mandibles out front with lights at their tips, a swept spine fin and three glowing thrusters at the back.
   No wheels to be seen. Every number on it is double the best of any other car in the game, custom and prize cars included: power for its
   weight, grip, braking, off-road grip, downforce, top gearing, and a quarter of the least drag. Its stat bars run off the end.
   It's hidden: open the menu, go to Settings, and at the bottom type 1865 into "Enter code" (or type 1 8 6 5 in your garage). It
   unlocks with a full-screen reveal and confetti. Saved; it's in your garage from then on. */
const ANOM = { ID: 'anomaly', BROOD: 'brood', CODE: '1865', SEQ: ['Digit1', 'Digit8', 'Digit6', 'Digit5'] };
ANOM.is = (id) => id === ANOM.ID || id === ANOM.BROOD;   /* the Anomaly and its living twin, the Brood, share every form */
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
  /* the Brood: the Anomaly grown alive from the queen's brood (won by clearing the derelict station). A deep-sea creature: dark skin, cyan glowing
     spots, a fin along its back and a swaying tail ending in a crescent fin. A bit quicker than the Anomaly, and every form grows living. */
  const bt = Object.assign({}, t, { Tmax: t.Tmax * 1.12, cd: t.cd * 0.85, mu: t.mu * 1.05 }), bst = { spd: st.spd * 1.1, acc: st.acc * 1.1, hdl: st.hdl * 1.05, off: st.off };
  const B = Object.assign({}, d, { id: ANOM.BROOD, name: 'The Brood', cls: 'Secret · living', olive: 0x0b1722, snd: { f: 1.3, lp: 0.15, whine: false }, blurb: 'Grown from the queen\'s brood in the derelict station. A living ship: a bit faster than the Anomaly, with every one of its forms, and it sings like a whale.',
    t: bt, stats: bst, body: Object.assign({}, b, { custom: 'brood' }) }); CARS.push(B); CAR_BY_ID[B.id] = B;
})();
function anomalyRig(S, gP, gG, gT, gD, gLt, tl, lod) {
  const seg = lod ? 18 : 36, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  const put = (gb, geo, x, y, z, sx, sy, sz, c, rx, ry, rz) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), Sc.set(sx, sy, sz)); gb.geo(geo, M, new THREE.Color(c[0], c[1], c[2]), 0); };
  const SPH = ni(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6))), CYL = ni(new THREE.CylinderGeometry(1, 1, 1, seg)), BOX = ni(new THREE.BoxGeometry(1, 1, 1)), CONE = ni(new THREE.ConeGeometry(1, 1, seg));
  const LIV = S.skin === 'brood', TOR = ni(new THREE.TorusGeometry(1, 0.06, 10, seg * 2)), WH = [1, 1, 1], PEARL = LIV ? [0.08, 0.13, 0.19] : [0.86, 0.84, 0.9], DK = [0.03, 0.02, 0.05], VIO = LIV ? [0.25, 0.85, 1.0] : [0.75, 0.3, 1.0], CY = LIV ? [0.45, 1.0, 0.95] : [0.4, 0.9, 1.0], GL = LIV ? [0.55, 0.75, 0.85] : [1, 1, 1];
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
  /* ---------- the boat form: a hydrofoil speedboat ----------
     A long, low racing hull with a sharp V bottom (in three pieces, so it can assemble: the bow slides forward, the stern back), a glass canopy, a violet
     stripe and rub rails, twin jets, the halo ring standing up behind the cockpit as a roll hoop (its lower half inside the hull), and three foils: struts that
     telescope down (longer the faster it goes, lifting the hull clear) with glowing blades that fold out flat at their feet. Sea level is the car's y. */
  const vloft = (st) => {   /* stations [z, halfWidth, deckY, chineDrop, keelY] round a V-bottomed section */
    const P2 = [], I2 = [], ring = (z, w, yd, yc, yk) => [[w, yd], [w * 0.97, (yd + yc) / 2], [w * 0.86, yc], [w * 0.45, (yc + yk) / 2 + 0.02], [0, yk], [-w * 0.45, (yc + yk) / 2 + 0.02], [-w * 0.86, yc], [-w * 0.97, (yd + yc) / 2], [-w, yd], [-w * 0.5, yd + 0.06], [0, yd + 0.08], [w * 0.5, yd + 0.06]].map(([x, y]) => [x, y, z]);
    const rs = st.map(([z, w, yd, yc, yk]) => ring(z, w, yd, yd - yc, yk)), m = rs[0].length; for (const r of rs) for (const q of r) P2.push(...q);
    for (let i = 0; i < rs.length - 1; i++) for (let k2 = 0; k2 < m; k2++) { const a2 = i * m + k2, b2 = i * m + (k2 + 1) % m, c2 = a2 + m, d2 = b2 + m; I2.push(a2, b2, c2, b2, d2, c2); }
    for (const [ri, f] of [[0, 1], [rs.length - 1, -1]]) { const ci = P2.length / 3, r = rs[ri]; let cy = 0; for (const q of r) cy += q[1]; P2.push(0, cy / m, r[0][2]); for (let k2 = 0; k2 < m; k2++) { if (f > 0) I2.push(ci, ri * m + k2, ri * m + (k2 + 1) % m); else I2.push(ci, ri * m + (k2 + 1) % m, ri * m + k2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setIndex(I2); g.computeVertexNormals(); return ni(g);
  };
  const BST = [[3.1, 0.02, 0.56, 0.54, 0.54], [2.85, 0.2, 0.58, 0.44, 0.3], [2.5, 0.48, 0.6, 0.32, 0.12], [1.8, 0.78, 0.62, 0.22, -0.05], [0.6, 0.9, 0.64, 0.2, -0.12], [-0.8, 0.92, 0.66, 0.24, -0.12], [-2.0, 0.9, 0.68, 0.3, -0.08], [-2.7, 0.85, 0.7, 0.36, 0.0]];
  const BB = S.part('bhB', [0, 0.3, 1.6]); M.identity(); BB.P.geo(vloft(BST.slice(0, 5)), M, new THREE.Color(1, 1, 1), 0);
  const BM = S.part('bhM', [0, 0.3, 0]); BM.P.geo(vloft([[0.75, 0.895, 0.64, 0.2, -0.12], [-0.8, 0.92, 0.66, 0.24, -0.12], [-1.1, 0.915, 0.665, 0.25, -0.115]]), M, new THREE.Color(1, 1, 1), 0);
  const BS = S.part('bhS', [0, 0.3, -1.8]); BS.P.geo(vloft(BST.slice(5)), M, new THREE.Color(1, 1, 1), 0);
  for (const s of [-1, 1]) { put(BS.D, CYL, s * 0.38, 0.35, -2.72, 0.2, 0.3, 0.2, DK, Math.PI / 2); put(BS.L || gLt, CYL, s * 0.38, 0.35, -2.88, 0.15, 0.02, 0.15, CY, Math.PI / 2); }
  put(BS.D, BOX, 0, 0.62, -2.4, 1.3, 0.05, 0.4, DK);
  const BT = S.part('bhT', [0, 0.45, 0]); for (const s of [-1, 1]) { put(BT.T, BOX, s * 0.87, 0.42, -0.1, 0.03, 0.06, 4.4, VIO, 0, s * 0.02); put(BT.D, BOX, s * 0.91, 0.62, -0.3, 0.04, 0.05, 3.6, DK); put(BT.L || gLt, BOX, s * 0.62, 0.66, 2.0, 0.3, 0.03, 0.05, [0.85, 0.95, 1], 0, s * -0.45); }
  const BCn = S.part('bhC', [0, 0.72, 0.5]); put(BCn.G, SPH, 0, 0.72, 0.5, 0.55, 0.32, 1.1, GL); put(BCn.T, BOX, 0, 1.0, 0.45, 0.05, 0.02, 1.5, VIO);
  const BH = S.part('bhP', [0, 1.6, -0.2]); put(BH.T, TOR, 0, 1.6, -0.2, 1.5, 1.5, 1.5, VIO); put(BH.P, TOR, 0, 1.6, -0.2, 1.4, 1.4, 3.0, PEARL); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; put(BH.D, BOX, Math.cos(a) * 1.46, 1.6 + Math.sin(a) * 1.46, -0.2, 0.14, 0.14, 0.2, DK, 0, 0, a); }
  [[0.85, 1.5, 0.9], [-0.85, 1.5, 0.9], [0, -2.1, 1.4]].forEach(([x, z, w], i) => { const F = S.part('bfS' + i, [x, 0.1, z]); put(F.D, BOX, x, -0.4, z, 0.05, 1, 0.22, DK); put(F.T, BOX, x, -0.4, z + 0.12, 0.06, 1, 0.03, VIO);
    const B2 = S.part('bfB' + i, [x, -0.9, z]); put(B2.P, BOX, x, -0.9, z, w, 0.045, 0.32, WH); put(B2.L || gLt, BOX, x, -0.9, z + 0.17, w, 0.03, 0.03, CY); put(B2.D, SPH, x, -0.9, z, 0.07, 0.07, 0.22, DK); });
  /* ---------- the submarine form ----------
     A pearl teardrop hull with a violet stripe, a low sail on top and a domed glass bow; the boat's foil blades become dive planes, a cross-shaped tail;
     the halo becomes the glowing shroud round a spinning propeller; two searchlights under the bow. The hull's middle sits 0.55 m above the car's y, so
     at the surface (y -0.55) it floats half under. */
  { const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24, z = -3 + t * 6, r = 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.02)), 0.6) * (t > 0.85 ? 1 - (t - 0.85) * 2.5 : 1); prof.push(new THREE.Vector2(Math.max(0.02, r), z)); }
    const lg = new THREE.LatheGeometry(prof, lod ? 18 : 36); lg.rotateX(Math.PI / 2); lg.translate(0, 0.55, 0); const SBH = S.part('sbH', [0, 0.55, 0]); M.identity(); SBH.P.geo(ni(lg), M, new THREE.Color(1, 1, 1), 0);
    for (const s of [-1, 1]) put(SBH.T, BOX, s * 0.95, 0.55, 0, 0.03, 0.08, 4.4, VIO);
    put(SBH.P, BOX, 0, 1.45, -0.4, 0.1, 0.75, 1.3, WH, 0.2); put(SBH.T, BOX, 0, 1.82, -0.5, 0.11, 0.04, 1.0, VIO, 0.2);
    for (const s of [-1, 1]) put(SBH.L || gLt, SPH, s * 0.45, 0.2, 2.55, 0.1, 0.1, 0.06, [0.85, 0.97, 1]);
    const SBD = S.part('sbD', [0, 0.67, 2.35]); put(SBD.G, SPH, 0, 0.67, 2.35, 0.62, 0.55, 0.75, GL); put(SBD.T, TOR, 0, 0.67, 2.0, 0.6, 0.55, 0.6, VIO);
    for (const s of [-1, 1]) { const DP = S.part(s > 0 ? 'sbP0' : 'sbP1', [s * 0.82, 0.5, 1.2]); put(DP.P, BOX, s * 1.25, 0.5, 1.2, 0.85, 0.05, 0.45, WH); put(DP.L || gLt, BOX, s * 1.25, 0.5, 1.43, 0.85, 0.03, 0.03, CY); }
    const ST2 = S.part('sbT', [0, 0.55, -2.55]); for (const s of [-1, 1]) { put(ST2.P, BOX, s * 0.75, 0.55, -2.6, 0.9, 0.05, 0.4, WH); put(ST2.P, BOX, 0, 0.55 + s * 0.7, -2.6, 0.05, 0.9, 0.4, WH); put(ST2.T, BOX, s * 0.75, 0.55, -2.42, 0.9, 0.03, 0.03, VIO); }
    const SR = S.part('sbR', [0, 1.6, -0.2]); put(SR.T, TOR, 0, 1.6, -0.2, 1.5, 1.5, 1.5, VIO); put(SR.P, TOR, 0, 1.6, -0.2, 1.4, 1.4, 3.0, PEARL); put(SR.L || gLt, TOR, 0, 1.6, -0.2, 1.56, 1.56, 0.4, CY);
    const SPp = S.part('sbB', [0, 0.55, -3.15]); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; put(SPp.T, BOX, Math.sin(a) * 0.35, 0.55 + Math.cos(a) * 0.35, -3.15, 0.12, 0.65, 0.03, VIO, 0, 0.5, -a); } put(SPp.D, SPH, 0, 0.55, -3.15, 0.14, 0.14, 0.2, DK); }
  /* ---------- the mech walker form ----------
     About 5 m tall. The Anomaly's own shell rises to become the cockpit on top; under it an armoured chest with a glowing core; the halo becomes the hip ring;
     two backward-bending legs (thigh, knee with a piston, shin, ankle, three toes and a heel) unfold out of it; two shoulder cannons. The feet stand 0.12 m
     below the car's y (it walks with its y 0.12 above the ground). */
  { const MT = S.part('mkT', [0, 3.4, 0]); put(MT.D, BOX, 0, 3.5, 0, 1.5, 0.9, 1.1, DK); put(MT.P, BOX, 0, 3.62, 0.12, 1.62, 0.62, 1.05, WH); put(MT.P, BOX, 0, 3.25, 0.05, 1.2, 0.4, 0.95, WH);
    put(MT.T, BOX, 0, 3.62, 0.66, 1.1, 0.04, 0.02, VIO); put(MT.L || gLt, SPH, 0, 3.42, 0.56, 0.16, 0.16, 0.06, [0.85, 0.5, 1]); for (const s of [-1, 1]) { put(MT.D, BOX, s * 0.55, 3.25, 0.53, 0.3, 0.2, 0.02, DK); put(MT.T, BOX, s * 0.82, 3.62, 0.1, 0.02, 0.5, 0.9, VIO); }
    put(MT.D, CYL, 0, 3.0, 0, 0.45, 0.4, 0.45, DK);
    const MR = S.part('mkR', [0, 1.6, -0.2]); put(MR.T, TOR, 0, 1.6, -0.2, 1.5, 1.5, 1.5, VIO); put(MR.P, TOR, 0, 1.6, -0.2, 1.4, 1.4, 3.0, PEARL); put(MR.L || gLt, TOR, 0, 1.6, -0.2, 1.56, 1.56, 0.4, CY);
    for (const s of [1, -1]) { const i = s > 0 ? 0 : 1, hx = s * 0.62, MG = S.part('mkG' + i, [s * 0.95, 3.95, 0]);
      put(MG.P, SPH, s * 0.95, 3.95, 0, 0.32, 0.28, 0.38, WH); put(MG.T, BOX, s * 0.95, 4.2, 0, 0.3, 0.03, 0.5, VIO); for (const o of [-1, 1]) { put(MG.D, CYL, s * 0.95 + o * 0.09, 4.0, 0.6, 0.06, 0.9, 0.06, DK, Math.PI / 2); put(MG.L || gLt, SPH, s * 0.95 + o * 0.09, 4.0, 1.06, 0.05, 0.05, 0.05, CY); }
      const ML = S.part('mkL' + i, [hx, 2.85, 0]), MK = S.part('mkK' + i, [hx, 1.6, 0.32], 'mkL' + i), MA = S.part('mkA' + i, [hx, 0.3, -0.06], 'mkK' + i);
      put(ML.D, SPH, hx, 2.85, 0, 0.26, 0.26, 0.26, DK); put(ML.P, BOX, hx, 2.23, 0.15, 0.32, 1.3, 0.42, WH, 0.25); put(ML.T, BOX, hx + s * 0.17, 2.23, 0.15, 0.02, 1.1, 0.2, VIO, 0.25);
      put(MK.D, SPH, hx, 1.6, 0.32, 0.2, 0.2, 0.2, DK); put(MK.P, BOX, hx, 0.95, 0.14, 0.24, 1.35, 0.3, WH, -0.3); put(MK.D, CYL, hx, 1.2, 0.42, 0.05, 0.9, 0.05, [0.55, 0.58, 0.64], -0.1);
      put(MA.D, SPH, hx, 0.3, -0.06, 0.14, 0.14, 0.14, DK); for (const a of [-0.45, 0, 0.45]) put(MA.P, BOX, hx + Math.sin(a) * 0.3, 0.18, -0.06 + Math.cos(a) * 0.3 + 0.05, 0.14, 0.12, 0.6, WH, 0, a); put(MA.P, BOX, hx, 0.18, -0.31, 0.14, 0.12, 0.35, WH);
      put(MA.L || gLt, BOX, hx, 0.13, 0.2, 0.3, 0.02, 0.3, CY); } }
  /* ---------- the hover-bike form ----------
     The shell narrows into a slim one-seater body; the halo splits into two rings that stand at the front and back as hollow glowing wheels, spinning inside;
     a seat, handlebars and foot pegs; a pale glow on the ground under each ring. It leans into turns (A.hbLean). */
  { for (let i = 0; i < 2; i++) { const RB = S.part('hbR' + i, [0, 1.6, -0.2]); put(RB.T, TOR, 0, 1.6, -0.2, 1.5, 1.5, 1.5, VIO); put(RB.P, TOR, 0, 1.6, -0.2, 1.45, 1.45, 2.2, PEARL); put(RB.L || gLt, TOR, 0, 1.6, -0.2, 1.25, 1.25, 0.6, CY);
      const SPk = S.part('hbS' + i, [0, 1.6, -0.2], 'hbR' + i); for (let k = 0; k < 4; k++) put(SPk.T, BOX, 0, 1.6, -0.2, 0.07, 2.5, 0.12, VIO, 0, 0, k * Math.PI / 4); put(SPk.D, SPH, 0, 1.6, -0.2, 0.2, 0.2, 0.2, DK); }
    const HB = S.part('hbB', [0, 0.9, 0]); put(HB.D, SPH, 0, 1.08, -0.5, 0.2, 0.08, 0.5, DK); put(HB.D, BOX, 0, 1.12, 0.62, 0.7, 0.05, 0.05, DK); for (const s of [-1, 1]) { put(HB.T, BOX, s * 0.36, 1.12, 0.62, 0.08, 0.07, 0.07, VIO); put(HB.D, BOX, s * 0.3, 0.55, -0.1, 0.22, 0.04, 0.1, DK); }
    put(HB.D, BOX, 0, 0.72, 1.05, 0.08, 0.08, 0.6, DK); put(HB.D, BOX, 0, 0.72, -1.05, 0.08, 0.08, 0.6, DK);
    const HG = S.part('hbG', [0, 0.02, 0]); for (const z of [1.25, -1.25]) put(HG.L || gLt, CYL, 0, 0.03, z, 0.62, 0.01, 0.62, [0.35, 0.8, 1.0]); }
  /* ---------- the super suit form ----------
     White and human-shaped, about 2.4 m: a smooth helmet with a glowing cyan visor band, a chest plate with a glowing violet core, a dark midriff, a tapered
     waist ending in a point; shoulder plates, arms with gauntlets and hands; twin blaster barrels on the right forearm. No legs: five rings float under it, each
     bigger than the one above, spinning, spreading apart the faster it flies. Everything hangs off one part ('su', pivot at its middle) so it can lean and bank. */
  const K = 0.85, Y0 = 0.81, pv = (x, y, z) => [K * x, Y0 + K * y, K * z], putS = (gb, geo, x, y, z, sx, sy, sz, c, rx, ry, rz) => put(gb, geo, K * x, Y0 + K * y, K * z, K * sx, K * sy, K * sz, c, rx, ry, rz);
  const SU = S.part('su', pv(0, 0.85, 0)), ST = S.part('suT', pv(0, 1.1, 0), 'su');
  const TAPER = ni(new THREE.CylinderGeometry(1, 0.62, 1, seg)), TAP2 = ni(new THREE.CylinderGeometry(1, 0.8, 1, seg)), CONE2 = ni(new THREE.ConeGeometry(1, 1, seg));
  putS(ST.P, SPH, 0, 1.33, 0, 0.33, 0.27, 0.2, WH); putS(ST.D, TAPER, 0, 1.12, 0, 0.26, 0.3, 0.16, DK); putS(ST.P, SPH, 0, 1.36, 0.05, 0.3, 0.22, 0.17, WH);
  for (const s of [-1, 1]) { putS(ST.P, SPH, s * 0.11, 1.08, 0.08, 0.09, 0.1, 0.07, WH); putS(ST.T, BOX, s * 0.12, 1.12, 0.17, 0.015, 0.22, 0.02, VIO, 0, 0, s * 0.35); }
  putS(ST.P, TAP2, 0, 0.95, 0, 0.18, 0.2, 0.14, WH); putS(ST.T, BOX, 0, 1.0, 0.145, 0.02, 0.3, 0.02, VIO); putS(ST.P, CONE2, 0, 0.74, 0, 0.18, 0.26, 0.13, WH, Math.PI);
  putS(ST.L || gLt, SPH, 0, 1.3, 0.21, 0.07, 0.07, 0.03, [0.85, 0.5, 1]); putS(ST.T, TOR, 0, 1.3, 0.215, 0.1, 0.1, 0.1, VIO);
  const SH = S.part('suH', pv(0, 1.52, 0), 'su'); putS(SH.D, CYL, 0, 1.52, 0, 0.07, 0.1, 0.07, DK); putS(SH.P, SPH, 0, 1.68, 0, 0.155, 0.19, 0.17, WH); putS(SH.D, SPH, 0, 1.69, 0.1, 0.12, 0.045, 0.09, DK);
  { const vz = new THREE.TorusGeometry(0.155 * K, 0.026 * K, 10, 40, Math.PI * 0.8); vz.rotateX(Math.PI / 2); vz.rotateY(-Math.PI * 0.1); vz.scale(1.02, 1, 1.06); vz.translate(0, Y0 + K * 1.69, 0); M.identity(); (SH.L || gLt).geo(ni(vz), M, new THREE.Color(CY[0], CY[1], CY[2]), 0); }
  putS(SH.T, BOX, 0, 1.82, 0.02, 0.02, 0.06, 0.26, VIO);
  for (const s of [1, -1]) { const i = s > 0 ? 0 : 1, A2 = S.part('suA' + i, pv(s * 0.37, 1.42, 0), 'su'), E2 = S.part('suE' + i, pv(s * 0.37, 1.04, 0), 'suA' + i);
    putS(A2.P, SPH, s * 0.37, 1.45, 0, 0.13, 0.1, 0.13, WH); putS(A2.T, BOX, s * 0.43, 1.5, 0, 0.12, 0.015, 0.2, VIO); putS(A2.P, CYL, s * 0.37, 1.22, 0, 0.075, 0.32, 0.075, WH);
    putS(E2.D, SPH, s * 0.37, 1.04, 0, 0.07, 0.07, 0.07, DK); putS(E2.P, CYL, s * 0.37, 0.87, 0, 0.085, 0.3, 0.085, WH); putS(E2.P, SPH, s * 0.37, 0.68, 0, 0.065, 0.08, 0.055, WH);
    putS(E2.P, BOX, s * 0.37, 0.58, 0.01, 0.09, 0.12, 0.04, WH); putS(E2.D, BOX, s * 0.32, 0.61, 0.03, 0.025, 0.08, 0.025, DK, 0, 0, s * 0.5); putS(E2.T, BOX, s * 0.455, 0.87, 0, 0.01, 0.24, 0.03, VIO);
    if (s > 0) for (const o of [-1, 1]) { putS(E2.D, CYL, 0.37 + o * 0.045, 0.84, 0.1, 0.025, 0.42, 0.025, DK); putS(E2.L || gLt, SPH, 0.37 + o * 0.045, 0.62, 0.1, 0.03, 0.03, 0.03, CY); } }
  const SUR = [0.13, 0.17, 0.22, 0.28, 0.35];
  SUR.forEach((r, i) => { const RG = S.part('suR' + i, pv(0, 0.4 - i * 0.2, 0), 'su'), y = Y0 + K * (0.4 - i * 0.2);
    const t1 = new THREE.TorusGeometry(K * r, K * (0.03 + i * 0.006), 12, 48); t1.rotateX(Math.PI / 2); t1.translate(0, y, 0); M.identity(); RG.P.geo(ni(t1), M, new THREE.Color(1, 1, 1), 0);
    const t2 = new THREE.TorusGeometry(K * r * 0.86, K * 0.012, 8, 48); t2.rotateX(Math.PI / 2); t2.translate(0, y, 0); (RG.L || gLt).geo(ni(t2), M, new THREE.Color(CY[0], CY[1], CY[2]), 0);
    for (let q = 0; q < 3; q++) { const a = q / 3 * TAU; put(RG.T, BOX, Math.cos(a) * K * r, y, Math.sin(a) * K * r, K * 0.03, K * (0.05 + i * 0.01), K * 0.05, VIO); } });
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
  /* the Brood's living parts, all on the hull so they go with it through every form: rows of glowing spots, big glossy eyes, a fin along the
     back, and a tail of five segments (each a part, swaying) ending in a crescent fin edged in light */
  if (LIV) {
    for (let i = 0; i < 9; i++) { const a = i / 8, z = 1.9 - a * 3.8, w = Math.sqrt(Math.max(0, 1 - Math.pow(z / 2.5, 2))); for (const sd of [-1, 1]) put(H.L, SPH, sd * w * 1.12, 1.66 + 0.04 * Math.cos(a * 3), z, 0.06, 0.05, 0.06, CY); }
    for (const sd of [-1, 1]) { put(H.G, SPH, sd * 0.52, 1.7, 2.05, 0.2, 0.17, 0.15, [0.02, 0.03, 0.05]); put(H.L, SPH, sd * 0.57, 1.74, 2.17, 0.05, 0.05, 0.04, CY); }
    put(H.P, SPH, 0, 2.12, -0.9, 0.05, 0.5, 1.15, WH, 0.12); put(H.T, SPH, 0, 2.3, -1.05, 0.02, 0.32, 0.9, VIO, 0.12);
    let par = 'hull', z0 = -2.25; for (let k = 0; k < 5; k++) { const r = 0.32 * (1 - k * 0.14), TP = S.part('brT' + k, [0, 1.56, z0], par); put(TP.P, SPH, 0, 1.56, z0 - 0.28, r, r * 0.8, 0.36, WH); put(TP.L, SPH, 0, 1.56 + r * 0.78, z0 - 0.28, 0.04, 0.04, 0.04, CY);
      if (k === 4) { const zf = z0 - 0.55; put(TP.P, SPH, 0, 1.56 + 0.45, zf - 0.35, 0.04, 0.62, 0.22, WH, -0.75); put(TP.P, SPH, 0, 1.56 - 0.38, zf - 0.3, 0.04, 0.5, 0.2, WH, 0.8);
        put(TP.T, SPH, 0, 1.56 + 0.78, zf - 0.68, 0.02, 0.3, 0.05, VIO, -0.75); put(TP.T, SPH, 0, 1.56 - 0.66, zf - 0.6, 0.02, 0.24, 0.05, VIO, 0.8); }
      par = 'brT' + k; z0 -= 0.5; }
  }
  return function (grp, sus, cs, dt) {
    const P = grp.userData.parts; if (!P) return; const U = grp.userData, t = (U.t = (U.t || 0) + (dt || 0)), v = cs === car ? Math.abs(car.speed) : (U.v || 0);
    if (LIV) { const turn = cs === car ? clamp((car.yawRate || 0) * 0.25, -0.35, 0.35) : 0; for (let k = 0; k < 5; k++) { const T = P['brT' + k]; if (T) { T.rotation.y = Math.sin(t * (1.4 + v * 0.03) - k * 0.6) * (0.1 + k * 0.03) - turn * (k + 1) * 0.12; T.rotation.x = Math.sin(t * 0.8 - k * 0.4) * 0.03; } } }
    const A = cs === car && typeof AF !== 'undefined' ? AF : null, k = A ? A.k : 0, e = k * k * (3 - 2 * k);   /* flight: the wings slide out and the halo lies down flat */
    const hh = A ? A.hh : 0, bh = A ? A.bh || 0 : 0, ss = A ? A.ss || 0 : 0, sbh = A ? A.sbh || 0 : 0, mkh = A ? A.mkh || 0 : 0, hbh = A ? A.hbh || 0 : 0, sph = A ? A.sph || 0 : 0, blh = A ? A.blh || 0 : 0, mx = Math.max(hh, bh, ss, sbh, mkh, hbh, sph, blh);   /* one form changes at a time: hypercar, boat or suit */
    /* the shell: powers up (lifts); for the hypercar and the boat it sinks and flattens into the body forming round it; for the suit it stands up on end
       and shrinks into the chest */
    const sk = Math.max(hh, bh, sbh), lift = sg(0, 0.1, mx) * (1 - sg(0.2, 0.45, mx)) * 0.28, sink = eio(sg(0.14, 0.5, sk)), up = eio(sg(0.1, 0.42, ss));
    P.hull.position.y = lerp(lerp(1.3 + Math.sin(t * 2.2) * 0.07 * (1 - e) * (1 - sg(0, 0.1, mx)), bh > 0 || sbh > 0 ? 0.5 : 0.74, sink), 1.95, up) + lift; P.hull.position.z = lerp(0, 0.1, up);
    P.hull.rotation.z = Math.sin(t * 1.3) * 0.015 * (1 - e) * (1 - sink) * (1 - up); P.hull.rotation.x = -up * Math.PI / 2;
    sc(P.hull, lerp(lerp(1, 0.7, sink), 0.3, up), lerp(lerp(1, 0.36, sink), 0.3, up), lerp(lerp(1, 0.92, sink), 0.3, up)); vis(P.hull, sk < 0.66 && ss < 0.46);
    if (blh > 0) { const ru = eio(sg(0.05, 0.4, blh)); P.hull.position.y = lerp(1.3 + lift, 1.05, ru); P.hull.position.z = 0; P.hull.position.x = 0; P.hull.rotation.z = 0; sc(P.hull, lerp(1, 0.001, ru)); vis(P.hull, ru < 0.98); }   /* the ball: the shell shrinks into its core */
    if (sph > 0) { const ru = eio(sg(0.1, 0.5, sph)); P.hull.position.y = lerp(1.3 + lift, 1.3 + (A ? A.spBob || 0 : 0), ru); P.hull.position.z = 0; sc(P.hull, lerp(1, 0.62, ru)); vis(P.hull, true); P.hull.rotation.z = 0; }   /* the spider: the shell is its body */
    if (hbh > 0) { const nr = eio(sg(0.1, 0.55, hbh)); P.hull.position.y = lerp(1.3 + lift, 0.62, nr); P.hull.position.z = 0; sc(P.hull, lerp(1, 0.3, nr), lerp(1, 0.55, nr), lerp(1, 0.8, nr)); vis(P.hull, true); P.hull.rotation.z = 0; }
    if (mkh > 0) { const ru = eio(sg(0.08, 0.45, mkh)), wk = A && A.mk ? A.mkBob || 0 : 0; P.hull.position.y = lerp(1.3 + lift, 4.25, ru) + wk - (A ? A.stompK || 0 : 0) * 0.5; P.hull.position.z = lerp(0, 0.1, ru); sc(P.hull, lerp(1, 0.78, ru)); vis(P.hull, true); P.hull.rotation.z = 0; }
    const tr = eio(sg(0.03, 0.2, mx)); if (P.tur) { P.tur.position.y = 1.86 - 0.3 * tr; sc(P.tur, 1 - 0.95 * tr); P.tur.rotation.y = A ? A.tY * (1 - tr) : 0; } if (P.gun) P.gun.rotation.x = A ? -A.tP * (1 - tr) : 0;
    for (const s of [1, -1]) { const m = P[s > 0 ? 'md0' : 'md1'], f1 = eio(sg(0.05, 0.18, mx)), f2 = eio(sg(0.14, 0.28, mx)); if (m) { m.rotation.y = -s * 1.15 * f1; sc(m, 1 - 0.9 * f2); vis(m, f2 < 0.99); } }
    if (P.fin) P.fin.rotation.x = -1.05 * eio(sg(0.08, 0.3, mx));
    /* the halo: spins (faster as it powers up); at 0.12 it breaks into the wheels, becomes the boat's roll hoop, or splits into the suit's rings */
    P.ring.rotation.z += (dt || 0) * (1.2 + v * 0.12 + 9 * sg(0, 0.12, mx)); P.ring.rotation.x = e * Math.PI / 2; P.ring.position.y = 1.6 + e * 0.36; vis(P.ring, mx < 0.12);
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
    /* ---------- the boat: the halo glides down into the roll hoop; the hull assembles (middle spreads, bow slides forward, stern back); stripes and canopy;
       the foils telescope down and their blades fold out flat. Underway, the struts grow with A.blift, lifting the hull clear on the blades ---------- */
    { const fH = eio(sg(0.12, 0.55, bh)); vis(P.bhP, bh >= 0.12); if (P.bhP && P.bhP.visible) { P.bhP.position.set(0, lerp(1.6 + lift, 0.66, fH), lerp(-0.2, -0.75, fH)); sc(P.bhP, lerp(1, 0.48, fH)); P.bhP.rotation.z = (1 - fH) * 7; }
      const fM = sg(0.3, 0.6, bh); vis(P.bhM, fM > 0); sc(P.bhM, lerp(0.15, 1, bo(fM)), lerp(0.3, 1, eo(fM)), 1);
      const fB = sg(0.4, 0.66, bh); vis(P.bhB, fB > 0); if (P.bhB) { P.bhB.position.z = 1.6 - 1.8 * (1 - bo(fB)); sc(P.bhB, lerp(0.3, 1, eo(fB)), lerp(0.4, 1, eo(fB)), 1); }
      const fS = sg(0.44, 0.7, bh); vis(P.bhS, fS > 0); if (P.bhS) { P.bhS.position.z = -1.8 + 1.5 * (1 - bo(fS)); sc(P.bhS, lerp(0.3, 1, eo(fS)), lerp(0.4, 1, eo(fS)), 1); }
      const fT2 = sg(0.6, 0.76, bh); vis(P.bhT, fT2 > 0); sc(P.bhT, lerp(0.8, 1, bo(fT2)), 1, lerp(0.2, 1, eo(fT2)));
      const fC2 = sg(0.62, 0.82, bh); vis(P.bhC, fC2 > 0); if (P.bhC) { P.bhC.position.y = 0.72 - 0.45 * (1 - eo(fC2)); sc(P.bhC, lerp(0.5, 1, bo(fC2)), lerp(0.2, 1, eo(fC2)), lerp(0.6, 1, eo(fC2))); }
      const L = 0.5 + (A ? A.blift || 0 : 0) * 0.95;
      for (let i = 0; i < 3; i++) { const FS = P['bfS' + i], FB = P['bfB' + i]; if (!FS) continue; const a0 = 0.68 + i * 0.03, fs = eo(sg(a0, a0 + 0.14, bh)), fb = sg(a0 + 0.1, a0 + 0.24, bh);
        vis(FS, fs > 0); FS.scale.set(1, Math.max(0.001, fs * L), 1); vis(FB, fb > 0); if (FB) { FB.position.y = 0.1 - fs * L; FB.rotation.z = (i === 1 ? -1 : 1) * (Math.PI / 2) * (1 - bo(fb)); sc(FB, lerp(0.3, 1, eo(Math.min(1, fb * 2)))); } } }
    /* ---------- the suit: the shell stands up into the chest; the halo splits into five rings that drop and lie flat beneath it; the armour unfolds (torso,
       head rising out, arms swinging down from straight up); then the visor and core light and it floats. Flying, it leans flat into the dive, arms reaching
       forward, and banks; the rings spread apart the faster it goes ---------- */
    { const SUp = P.su; vis(SUp, ss > 0.1);
      if (SUp && SUp.visible) {
        const spd = A ? A.spd || 0 : 0, sv = A && A.su ? clamp(spd / 55, 0, 1) : 0, done = sg(0.85, 1, ss), lean = sv * 1.15 * done, aim = A ? A.armUp || 0 : 0;
        SUp.rotation.set(lean, 0, A && A.su ? -(A.bank || 0) * 0.7 * done : 0); SUp.position.y = 0.81 + 0.85 * 0.85 + Math.sin(t * 1.8) * 0.04 * done * (1 - sv);
        const fT3 = sg(0.38, 0.65, ss); vis(P.suT, fT3 > 0); sc(P.suT, lerp(0.2, 1, bo(fT3)), lerp(0.3, 1, eo(fT3)), lerp(0.4, 1, eo(fT3)));
        const fHd = sg(0.55, 0.75, ss); vis(P.suH, fHd > 0); if (P.suH) { P.suH.position.y = 0.81 + 0.85 * 1.52 - 0.3 * (1 - eo(fHd)); sc(P.suH, lerp(0.3, 1, bo(fHd))); P.suH.rotation.x = -lean * 0.75; }
        for (let i = 0; i < 2; i++) { const sA = P['suA' + i], sE = P['suE' + i]; if (!sA) continue; const s = i === 0 ? 1 : -1, fa = sg(0.5 + i * 0.04, 0.78 + i * 0.04, ss), au = i === 0 ? aim : 0;
          vis(sA, fa > 0); sc(sA, lerp(0.3, 1, eo(Math.min(1, fa * 2)))); const hang = s * (0.14 - 0.08 * sv) + Math.sin(t * 1.5 + s) * 0.04 * (1 - sv);
          sA.rotation.set(lerp(sv * 1.3 * done, -1.45 + lean * 0.9, au), 0, lerp(hang, 0, au) + s * 2.8 * (1 - bo(fa)));
          if (sE) sE.rotation.x = lerp(-0.35 * (1 - sv) - 0.1, 0, au) - 1.6 * (1 - eo(sg(0.62, 0.84, ss))); }
        let ry = 0.52; for (let i = 0; i < 5; i++) { const R2 = P['suR' + i]; if (!R2) continue; const gap = 0.1 + sv * 0.42 + i * sv * 0.06; ry -= gap + SUR[i] * 0.25;
          const g = sg(0.15 + i * 0.05, 0.5 + i * 0.05, ss), ge = eo(g), r0 = 1.5 / (0.85 * SUR[i]);
          vis(R2, g > 0); const yT = 0.81 + 0.85 * ry + Math.sin(t * 2 + i * 0.7) * 0.02 * done, zT = Math.sin(t * 1.3 + i) * 0.012 * (1 - sv);
          R2.position.set(0, lerp(1.6 + lift - 0.1 * i, yT, ge), lerp(-0.2, zT, ge)); R2.rotation.set(-Math.PI / 2 * (1 - eio(g)) + Math.sin(t + i) * 0.04 * done, (R2.rotation.y + (dt || 0) * (0.6 + i * 0.25) * (i % 2 ? -1 : 1) * done) % TAU, 0);
          sc(R2, lerp(r0, 1, ge)); }
        if (A && done > 0.9 && dt) A.suitGlow(grp, dt, ry); } }
    /* ---------- the submarine: the halo glides back to the stern and shrinks into the propeller shroud; the hull grows out lengthwise; the bow dome slides
       forward; the dive planes fold down, the tail fins grow out, the propeller appears and spins; the searchlights come on ---------- */
    { const fR = eio(sg(0.12, 0.55, sbh)); vis(P.sbR, sbh >= 0.12); if (P.sbR && P.sbR.visible) { P.sbR.position.set(0, lerp(1.6 + lift, 0.55, fR), lerp(-0.2, -3.15, fR)); sc(P.sbR, lerp(1, 0.5, fR)); P.sbR.rotation.z = (1 - fR) * 6; }
      const fH = sg(0.3, 0.62, sbh); vis(P.sbH, fH > 0); sc(P.sbH, lerp(0.5, 1, eo(fH)), lerp(0.5, 1, eo(fH)), lerp(0.15, 1, bo(fH)));
      const fD = sg(0.55, 0.75, sbh); vis(P.sbD, fD > 0); if (P.sbD) { P.sbD.position.z = 2.35 - 1.4 * (1 - bo(fD)); sc(P.sbD, lerp(0.4, 1, eo(fD))); }
      for (let i = 0; i < 2; i++) { const D2 = P['sbP' + i]; if (!D2) continue; const f = sg(0.6 + i * 0.04, 0.84 + i * 0.04, sbh); vis(D2, f > 0); D2.rotation.z = (i === 0 ? 1 : -1) * (Math.PI / 2) * (1 - bo(f)); sc(D2, lerp(0.4, 1, eo(Math.min(1, f * 2)))); }
      const fT4 = sg(0.66, 0.9, sbh); vis(P.sbT, fT4 > 0); sc(P.sbT, bo(fT4));
      const fB = sg(0.7, 0.9, sbh); vis(P.sbB, fB > 0); if (P.sbB) { sc(P.sbB, bo(fB)); P.sbB.rotation.z += (dt || 0) * (2 + (cs === car && A && A.sb ? Math.abs(A.sv || 0) * 1.2 : 0)) * fB; }
      if (A && P.sbH) A.subLights(grp, sg(0.9, 1, sbh)); }
    /* ---------- the mech: the shell rises to be the cockpit; the halo drops and lies flat as the hip ring; the chest assembles under the cockpit; the legs swing
       down out of the hips, unfolding at the knee and ankle; the shoulder cannons pop out. Walking, the legs swing with A.mkPh and the body bobs ---------- */
    { const fR = eio(sg(0.12, 0.5, mkh)); vis(P.mkR, mkh >= 0.12); if (P.mkR && P.mkR.visible) { P.mkR.position.set(0, lerp(1.6 + lift, 2.85, fR), lerp(-0.2, 0, fR)); P.mkR.rotation.set(fR * Math.PI / 2, 0, (1 - fR) * 5); sc(P.mkR, lerp(1, 0.57, fR)); }
      const bob = A && A.mk ? A.mkBob || 0 : 0, sk2 = A ? A.stompK || 0 : 0, fT = sg(0.3, 0.62, mkh); vis(P.mkT, fT > 0); if (P.mkT) { sc(P.mkT, lerp(0.2, 1, bo(fT)), lerp(0.3, 1, eo(fT)), lerp(0.4, 1, eo(fT))); P.mkT.position.y = 3.4 + bob - sk2 * 0.5; }
      const v2 = A && A.mk ? clamp(Math.abs(A.mv || 0) / 7, 0, 1) : 0, ph = A ? A.mkPh || 0 : 0;
      for (let i = 0; i < 2; i++) { const L = P['mkL' + i], Kk = P['mkK' + i], An = P['mkA' + i], G2 = P['mkG' + i]; if (!L) continue; const f = sg(0.42 + i * 0.05, 0.82 + i * 0.05, mkh), fo = 1 - bo(f), p2 = ph + i * Math.PI;
        vis(L, f > 0); sc(L, lerp(0.3, 1, eo(Math.min(1, f * 2)))); const th = Math.sin(p2) * 0.45 * v2 - 0.1 - sk2 * 0.35, kn = 0.35 + Math.max(0, Math.cos(p2)) * 0.6 * v2 + sk2 * 0.7;
        L.rotation.x = th - 2.2 * fo; L.position.y = 2.85 + bob - sk2 * 0.5; Kk.rotation.x = kn + 2.4 * fo; An.rotation.x = -0.25 - th * 0.5 - 0.6 * fo;
        const fg = sg(0.7 + i * 0.04, 0.9 + i * 0.04, mkh); vis(G2, fg > 0); if (G2) { sc(G2, bo(fg)); G2.position.y = 3.95 + bob - sk2 * 0.5; G2.rotation.x = A && A.mk ? -(A.tP || 0) * 0.5 : 0; } } }
    /* ---------- the hover-bike: the shell narrows (above); the halo splits in two, each half flying to an end and standing up as a ring wheel; the seat and
       bars pop out; the glow comes on. Then it leans into turns: every bike part swings round the ground under it ---------- */
    if (P.hbR0) { const lean = A && A.hb ? A.hbLean || 0 : 0;
      for (let i = 0; i < 2; i++) { const R3 = P['hbR' + i], S3 = P['hbS' + i], f = sg(0.12 + i * 0.06, 0.55 + i * 0.06, hbh), fe = eio(f), zT = i === 0 ? 1.25 : -1.25; vis(R3, hbh >= 0.12);
        if (R3.visible) { R3.position.set(0, lerp(1.6 + lift, 0.62, fe) + Math.sin(Math.PI * f) * 0.6, lerp(-0.2, zT, fe)); R3.rotation.set(0, fe * Math.PI / 2, (1 - fe) * (i ? -4 : 4)); sc(R3, lerp(1, 0.4, eo(f))); }
        if (S3) S3.rotation.z -= (dt || 0) * (cs === car ? car.speed : 0) / 0.6 * (hbh > 0.9 ? 1 : 0) + (dt || 0) * 2; }
      const fB2 = sg(0.6, 0.8, hbh); vis(P.hbB, fB2 > 0); sc(P.hbB, bo(fB2)); vis(P.hbG, hbh > 0.9);
      if (P.hbB) { const U = P.hbB.userData; if (!U.p0) U.p0 = P.hbB.position.clone(); P.hbB.position.copy(U.p0); P.hbB.rotation.set(0, 0, 0); }
      if (hbh > 0) { P.hull.position.x = 0; P.hull.rotation.z = 0; }
      if (hbh > 0.5 && lean) { const q = Secret.qL || (Secret.qL = new THREE.Quaternion()), ax = Secret.axZ || (Secret.axZ = new THREE.Vector3(0, 0, 1)); q.setFromAxisAngle(ax, lean);
        for (const n of ['hull', 'hbR0', 'hbR1', 'hbB']) { const o = P[n]; if (!o || !o.visible) continue; const y = o.position.y, x = o.position.x; o.position.x = x * Math.cos(lean) - y * Math.sin(lean); o.position.y = x * Math.sin(lean) + y * Math.cos(lean); o.quaternion.premultiply(q); } } }
    if (A) A.attach(grp); if (!LIV) Secret.livery(grp);
  };
}
CUSTOM_CARS.anomaly = anomalyRig;
CUSTOM_CARS.brood = (S, gP, gG, gT, gD, gLt, tl, lod) => { S.skin = 'brood'; return anomalyRig(S, gP, gG, gT, gD, gLt, tl, lod); };

/* ---------- the Bio-shell livery (won by beating the queen in the derelict station, 15_secretsta.js): the pearl paint becomes a dark glossy
   carapace with glowing green veins that pulse. The veins are drawn in the shader from the model's own coordinates, so no texture or UVs. ---------- */
Secret.bioT = { value: 0 };
Secret.livery = function (grp) {
  const m = grp && grp.userData.paint; if (!m) return; const want = !!(save.orbit && save.orbit.bio && save.orbit.liv === 'bio'); Secret.bioT.value = App.time;
  if (!!grp.userData.bio === want) return; grp.userData.bio = want;
  if (!m.userData.liv0) m.userData.liv0 = { c: m.color.clone(), r: m.roughness, mt: m.metalness, e: m.emissive.clone() };
  const o = m.userData.liv0;
  if (want) { m.color.setRGB(0.035, 0.05, 0.04); m.roughness = 0.16; m.metalness = 0.55; m.emissive.setRGB(1, 1, 1);
    m.onBeforeCompile = (sh) => { sh.uniforms.uBioT = Secret.bioT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBioP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBioP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBioP;uniform float uBioT;float bh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec3 q=vBioP*2.6;float a=1.0-abs(bn(q)*2.0-1.0);float b=1.0-abs(bn(q*2.1+7.0)*2.0-1.0);float v=max(smoothstep(0.9,0.985,a),smoothstep(0.93,0.99,b)*0.7);float pulse=0.55+0.45*sin(uBioT*2.2-vBioP.z*1.6);totalEmissiveRadiance=vec3(0.3,1.0,0.42)*v*pulse*1.6;}'); };
    m.customProgramCacheKey = () => 'bioshell'; }
  else { m.color.copy(o.c); m.roughness = o.r; m.metalness = o.mt; m.emissive.copy(o.e); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'pearl'; }
  m.needsUpdate = true;
};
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
