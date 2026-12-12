/* ===== The biolab under Fairhaven (Lab), where the Anomaly was grown. A park on the edge of Fairhaven has a fountain; its panel is a lock of three
   Sokoban puzzles. Solve them and the fountain drains, a hatch opens, and stairs lead down. Inside (first person, on the station's engine,
   15_secretsta.js): security, holding pens of fused creatures, a hall of specimen tanks with failed copies of the Anomaly, ducts where things crawl on
   the ceiling, an office, and the main control room with the core: a pale, lumpy pearl. Take it and the lab locks down: red lights, sirens, and
   the pale thing in the containment cell wakes and hunts you all the way out (it can't be stopped, only slowed). Get out with the core and take it
   to your garage, where it swells into an egg, hatches into an abomination of every Anomaly piece, and folds itself into the Anomaly.
   (The Anomaly is only got this way: anyone who had it before loses it once and has to come here. Nothing here is gory: experiments that are
   beaten ooze pale grey and dissolve.) ===== */
const Lab = { lock: null, carry: false };
Lab.ROOMS = [[1, 1, 3, 3, 'stairwell'], [4, 1, 6, 3, 'security'], [10, 2, 8, 1, 'hall A'], [18, 1, 7, 6, 'holding pens'], [21, 7, 1, 5, 'hall B'], [15, 12, 13, 6, 'specimen tanks'],
  [4, 15, 11, 1, 'maintenance duct'], [4, 16, 1, 7, 'duct turn'], [5, 21, 6, 4, 'records office'], [11, 22, 5, 1, 'control hall'], [16, 19, 10, 9, 'main control room'], [26, 23, 3, 1, 'containment']];
Lab.DOORS = [[10, 2, 'x'], [17, 2, 'x'], [21, 8, 'z'], [14, 15, 'x'], [4, 19, 'z'], [11, 22, 'x'], [15, 22, 'x'], [26, 23, 'x']];
Lab.CPS = [{ i: 2, j: 2, yaw: -Math.PI / 2 }, { i: 21, j: 9, yaw: Math.PI }, { i: 12, j: 15, yaw: Math.PI / 2 }, { i: 13, j: 22, yaw: -Math.PI / 2 }, { i: 17, j: 23, yaw: Math.PI / 2, esc: true }];
Lab.PICK = [['R', 7, 1, 0], ['A', 8, 3, 0], ['H', 5, 3, 0], ['H', 23, 6, 0], ['A', 19, 6, 0], ['H', 26, 17, 1], ['A', 24, 13, 1], ['A', 16, 16, 1], ['A', 9, 15, 2], ['H', 4, 18, 2], ['A', 7, 24, 2],
  ['H', 10, 24, 2], ['H', 17, 27, 3], ['A', 24, 20, 3], ['H', 25, 27, 3], ['A', 16, 20, 3], ['H', 12, 15, 3], ['A', 21, 10, 3]];
Lab.W = 30; Lab.H = 29; Lab.VENT = { i: 0, j: 0 }; Lab.CONSOLE = { i: 0, j: 0 }; Lab.CORE = { i: 21, j: 23 }; Lab.CELLD = { i: 26, j: 23 };
/* the lab's experiments: how tough, how quick, how hard they bite, and where a shot hits them ([height, radius]) */
Lab.KIND = { f: { hp: 70, r: 1.0, sp: 5.3, dmg: 16, reach: 2.4, hit: [[0.9, 1.0]] }, w: { hp: 35, r: 0.5, sp: 6.6, dmg: 12, reach: 1.9, hit: [[0.3, 0.55], [-0.3, 0.55]] },
  y: { hp: 45, r: 0.9, sp: 5.0, dmg: 12, reach: 2.1, twitch: true, hit: [[1.0, 0.95]] }, p: { hp: 1e9, r: 0.6, sp: 6.4, dmg: 0, reach: 1.4, hit: [[1.0, 0.45], [1.8, 0.45], [2.6, 0.4]] } };
Lab.SV = () => save.lab || (save.lab = { puz: 0, cp: 0, core: false, done: false, rifle: false, tries: 0 });
Lab.hasRifle = (cp) => cp >= 1 || Lab.SV().rifle || Lab.SV().done;

/* ---------- the lab's look: white tiles gone grubby, pale grey floor tiles, ceiling panels ---------- */
Lab.tex = function (kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), rn = (a, b) => a + Math.random() * (b - a);
  if (kind === 'wall') { g.fillStyle = '#c9cfcc'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#9aa29e'; g.lineWidth = 1.5; for (let x = 0; x <= 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } for (let y = 0; y <= 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
    g.fillStyle = '#2e6b78'; g.fillRect(0, 86, 128, 7); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(60,50,40,' + rn(0.04, 0.16) + ')'; g.fillRect(rn(0, 128), rn(40, 128), rn(2, 8), rn(10, 50)); } g.fillStyle = '#5a5f5c'; g.fillRect(0, 118, 128, 10); }
  if (kind === 'floor') { g.fillStyle = '#8c928f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#9da39f'; for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) if (((x + y) / 32) % 2 === 0) g.fillRect(x + 1, y + 1, 30, 30); for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(40,34,30,' + rn(0.05, 0.18) + ')'; g.beginPath(); g.arc(rn(0, 128), rn(0, 128), rn(2, 12), 0, TAU); g.fill(); } }
  if (kind === 'ceil') { g.fillStyle = '#a7adaa'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#7d8380'; g.lineWidth = 2; g.strokeRect(2, 2, 60, 60); g.strokeRect(66, 2, 60, 60); g.strokeRect(2, 66, 60, 60); g.strokeRect(66, 66, 60, 60); for (let i = 0; i < 40; i++) { g.fillStyle = '#6d7370'; g.fillRect(rn(4, 124), rn(4, 124), 1.5, 1.5); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
};
Lab.mats = function () { if (Lab.M) return Lab.M; const s = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lc(c), roughness: r, metalness: m || 0 }, o || {}));
  return (Lab.M = { pale: s(0xe8e4dc, 0.55), paleD: s(0xa9a29a, 0.6), flesh: s(0x8f8680, 0.4), red: s(0xb5121b, 0.3, 0, { emissive: lc(0x2a0004) }), black: s(0x050505, 0.1, 0.6), tooth: s(0xf4f0e4, 0.3), shell: s(0xe9e4ea, 0.35, 0.15), vio: s(0x9a7fb0, 0.3, 0.2, { emissive: lc(0x241830) }),
    metal: s(0x8a9095, 0.45, 0.6), desk: s(0x5c6266, 0.6, 0.4), screen: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.9, 0.75) }), glass: s(0x9fc8c0, 0.05, 0.1, { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), fluid: s(0x4a6a58, 0.2, 0, { transparent: true, opacity: 0.55, emissive: lc(0x0c2a1c), side: THREE.DoubleSide }),
    pearl: s(0xf1ece4, 0.2, 0.15, { emissive: lc(0x302a24) }), bars: s(0x3a3f42, 0.5, 0.7), paper: s(0xe8e6de, 0.9) }); };
/* the props: desks and screens, a weapons locker, cages, the tanks (some hold failed copies that break out), pipes, the control room and its core */
Lab.props = function (S, P, floors, room) {
  const M = Lab.mats(), cx = Sta.cx, cz = Sta.cz, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 14);
  const desk = (x, z, ry) => { P(box(2.0, 0.08, 0.9), M.desk, x, 0.8, z, ry); P(box(0.1, 0.8, 0.8), M.desk, x - 0.9, 0.4, z, ry); P(box(0.1, 0.8, 0.8), M.desk, x + 0.9, 0.4, z, ry); const sc = P(box(0.7, 0.45, 0.05), M.screen, x, 1.15, z - 0.2, ry); sc.material = M.screen; P(box(0.6, 0.02, 0.4), M.paper, x + 0.4, 0.85, z + 0.15, ry + 0.3); };
  desk(cx(5), cz(1) + 0.4, 0); desk(cx(8), cz(1) + 0.4, 0); P(box(1.2, 2.1, 0.6), M.metal, cx(7) + 0.2, 1.05, cz(1) - 1.0); /* the weapons locker */
  /* the pens: bars across, with gaps */
  for (let x = cx(18) - 1.2; x < cx(24) + 1.2; x += 0.35) { if (Math.abs(x - cx(21)) < 1.4) continue; P(cyl(0.03, Sta.WALLH), M.bars, x, Sta.WALLH / 2, cz(4) - 1.5); }
  for (const [i, j] of [[19, 2], [23, 2], [20, 5]]) P(box(1.6, 0.25, 1.2), M.paleD, cx(i), 0.12, cz(j)); /* stained mats */
  /* the specimen tanks: glass with murky fluid; five hold failed copies */
  Lab.tanks = []; const TP = [[16, 13], [18, 13], [20, 13], [22, 13], [24, 13], [26, 13], [16, 16], [18, 16], [22, 16], [26, 16]];
  TP.forEach(([i, j], k) => { const g = new THREE.Group(); g.position.set(cx(i), 0, cz(j)); S.add(g); const gl = new THREE.Mesh(cyl(0.95, 2.7), M.glass); gl.position.y = 1.45; g.add(gl); const fl = new THREE.Mesh(cyl(0.9, 2.4), M.fluid); fl.position.y = 1.35; g.add(fl);
    const base = new THREE.Mesh(cyl(1.05, 0.25), M.metal); base.position.y = 0.12; g.add(base); const top = new THREE.Mesh(cyl(1.05, 0.2), M.metal); top.position.y = 2.85; g.add(top); let who = null;
    if (k % 2 === 0) { who = Lab.mk('y'); who.scale.setScalar(0.62); who.position.y = 0.45; who.rotation.y = Math.random() * TAU; g.add(who); }
    let blob = null; if (!who) { blob = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), M.flesh); blob.scale.set(0.35, 0.55, 0.3); blob.position.y = 1.3; g.add(blob); }
    Lab.tanks.push({ g, gl, fl, who, blob, i, j, broke: false, copy: k % 2 === 0 }); });
  Sta.tanks = []; /* (the station's tanks: none here) */
  /* the ducts: pipes along the walls */
  for (const [x0, x1, z] of [[cx(4) - 1.3, cx(14) + 1.3, cz(15) - 1.25], [cx(4) - 1.3, cx(14) + 1.3, cz(15) + 1.25]]) { const p = P(cyl(0.12, x1 - x0), M.metal, (x0 + x1) / 2, 2.6, z); p.rotation.z = Math.PI / 2; }
  { const p = P(cyl(0.12, 7 * 3), M.metal, cx(4) - 1.25, 2.6, cz(19)); p.rotation.x = Math.PI / 2; }
  /* the office: desks, papers on the floor, cabinets */
  desk(cx(6), cz(22), 0.2); desk(cx(9), cz(23), -0.3); for (let k = 0; k < 14; k++) P(box(0.3, 0.005, 0.4), M.paper, cx(5) + Math.random() * 15, 0.01, cz(21) + Math.random() * 10, Math.random() * TAU); for (let k = 0; k < 3; k++) P(box(0.6, 1.5, 0.6), M.metal, cx(10) + 1.0, 0.75, cz(21) + k * 0.9 - 1);
  /* the main control room: consoles round the walls, big screens, and the pedestal with the core */
  for (let k = 0; k < 6; k++) { desk(cx(17) + k * 4.2, cz(19) - 0.6, 0); P(box(3.2, 1.6, 0.06), M.screen, cx(17) + k * 4.2, 2.2, cz(19) - 1.42); }
  for (let k = 0; k < 4; k++) desk(cx(17) + k * 6, cz(27) + 0.6, Math.PI);
  const px = cx(Lab.CORE.i), pz = cz(Lab.CORE.j); P(cyl(0.7, 1.0), M.metal, px, 0.5, pz); P(cyl(0.9, 0.12), M.metal, px, 0.06, pz); const ring = P(new THREE.TorusGeometry(0.75, 0.04, 8, 32), M.screen, px, 1.02, pz); ring.rotation.x = Math.PI / 2;
  const glass = P(cyl(0.55, 1.1), M.glass, px, 1.55, pz); void glass;
  const cg = new THREE.IcosahedronGeometry(0.28, 2), pa = cg.attributes.position; for (let i = 0; i < pa.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pa, i), n = 1 + 0.22 * Math.sin(v.x * 17) * Math.cos(v.y * 13) + 0.12 * Math.sin(v.z * 23); pa.setXYZ(i, v.x * n, v.y * n * 1.15, v.z * n); } cg.computeVertexNormals();
  Lab.coreM = P(cg, M.pearl, px, 1.5, pz); Lab.coreL = new THREE.PointLight(0xfff0e0, 0.8, 6, 2); Lab.coreL.position.set(px, 1.6, pz); S.add(Lab.coreL);
  /* the containment cell: a dim red light */
  const rl = new THREE.PointLight(0xff2020, 0.7, 7, 2); rl.position.set(cx(27), 2.6, cz(23)); S.add(rl);
  void floors; void room;
};

/* ---------- the experiments ---------- */
Lab.jl = function (p, m, lens, r0, r1) { const J = []; let par = p; lens.forEach((L, i) => { const g = new THREE.Group(); if (i) g.position.y = -lens[i - 1]; par.add(g); const r = r0 + (r1 - r0) * i / Math.max(1, lens.length - 1); Sta.ball(g, m, 0, -L / 2, 0, r, L / 2, r); Sta.ball(g, m, 0, 0, 0, r * 1.25); J.push(g); par = g; }); return J; };
Lab.mk = function (kind) {
  const M = Lab.mats(), G = new THREE.Group(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), U = {}; G.userData = U;
  if (kind === 'p') { /* the pale thing: starved-thin and too tall, limbs with too many bends, a long neck whose head spins round, a red mouth far too wide */
    const tor = U.tor = new THREE.Group(); tor.position.set(0, 2.05, 0); tor.rotation.x = 0.5; G.add(tor); Sta.ball(tor, M.pale, 0, 0.25, 0, 0.3, 0.68, 0.22); for (let i = 0; i < 6; i++) Sta.ball(tor, M.paleD, 0, 0.55 - i * 0.13, 0.09, 0.25 - i * 0.012, 0.03, 0.12); Sta.ball(tor, M.pale, 0, -0.4, 0, 0.2, 0.18, 0.15);
    const nk = new THREE.Group(); nk.position.set(0, 0.82, 0.05); tor.add(nk); Sta.limb(nk, M.pale, V3(0, 0, 0), V3(0, 0.62, 0.12), 0.065); const hd = U.hd = new THREE.Group(); hd.position.set(0, 0.66, 0.12); nk.add(hd);
    Sta.ball(hd, M.pale, 0, 0.12, 0, 0.24, 0.3, 0.25); for (const sd of [-1, 1]) Sta.ball(hd, M.black, sd * 0.075, 0.19, 0.2, 0.03, 0.02, 0.02); U.mouth = Sta.ball(hd, M.red, 0, 0, 0.17, 0.23, 0.06, 0.09);
    for (let i = 0; i < 12; i++) { const a = (i / 11 - 0.5) * 2.6; for (const s of [1, -1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 6), M.tooth); t.position.set(Math.sin(a) * 0.21, s * 0.035, 0.18 + Math.cos(a) * 0.05); t.scale.set(0.012, 0.04, 0.012); if (s > 0) t.rotation.x = Math.PI; hd.add(t); } }
    U.arms = []; U.legs = []; for (const sd of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(sd * 0.27, 0.68, 0.02); tor.add(sh); U.arms.push({ A: Lab.jl(sh, M.pale, [0.85, 0.8, 0.65, 0.28], 0.065, 0.035), sd });
      const hp = new THREE.Group(); hp.position.set(sd * 0.15, 1.85, -0.25); G.add(hp); U.legs.push({ L: Lab.jl(hp, M.pale, [0.95, 1.0, 0.22], 0.085, 0.05), sd }); } }
  if (kind === 'f') { /* a fused creature: several animals melted into one lump, too many heads, mismatched legs */
    U.body = Sta.ball(G, M.flesh, 0, 0.85, 0, 1.1, 0.7, 0.95); Sta.ball(G, M.paleD, 0.4, 1.05, -0.3, 0.65, 0.45, 0.55); Sta.ball(G, M.flesh, -0.45, 0.7, 0.45, 0.55, 0.42, 0.5); U.heads = [];
    const H = (x, y, z, ry, s) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = ry; G.add(h); Sta.ball(h, M.flesh, 0, 0, 0.35 * s, 0.25 * s, 0.22 * s, 0.45 * s); Sta.ball(h, M.paleD, 0, -0.05 * s, 0.75 * s, 0.14 * s, 0.12 * s, 0.18 * s);
      for (const sd of [-1, 1]) { Sta.ball(h, M.black, sd * 0.12 * s, 0.08 * s, 0.62 * s, 0.06 * s); Sta.ball(h, M.black, sd * 0.2 * s, 0.16 * s, 0.45 * s, 0.045 * s); } h.userData.jw = Sta.ball(h, M.red, 0, -0.13 * s, 0.7 * s, 0.12 * s, 0.05 * s, 0.14 * s); U.heads.push(h); };
    H(0.3, 1.2, 0.75, 0.2, 1.0); H(-0.65, 0.95, 0.55, -0.5, 0.85); H(0.85, 0.85, 0.2, 1.2, 0.75); H(-0.2, 1.5, 0.1, 0.6, 0.65); H(0.1, 0.55, -0.9, 3.0, 0.7);
    U.legs = []; [[0.8, 0.6, 0.9], [0.9, -0.3, 0.75], [-0.9, 0.4, 0.85], [-0.7, -0.6, 0.6], [0.3, 0.95, 0.5], [0.0, -0.95, 0.9], [-0.3, 0.95, 0.7]].forEach(([x, z, l], i) => { const g = new THREE.Group(); g.position.set(x * 0.75, 0.75, z * 0.75); G.add(g); U.legs.push({ J: Lab.jl(g, M.paleD, [l * 0.55, l * 0.55], 0.08, 0.05), x, z, i }); }); }
  if (kind === 'w') { /* a ceiling crawler: a long thin segmented body on hair-thin legs, its head hanging on a stalk */
    const B = U.B = new THREE.Group(); G.add(B); U.segs = []; let par = B; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(0, 0, i ? -0.42 : 1.6); par.add(g); Sta.ball(g, M.pale, 0, 0, -0.21, 0.15 - i * 0.008, 0.11, 0.25);
      for (const sd of [-1, 1]) { const L = new THREE.Group(); L.position.set(sd * 0.11, 0, -0.2); g.add(L); Sta.limb(L, M.paleD, V3(0, 0, 0), V3(sd * 0.5, 0.15, 0.1), 0.012); Sta.limb(L, M.paleD, V3(sd * 0.5, 0.15, 0.1), V3(sd * 0.68, 0.32, 0.15), 0.009); } U.segs.push(g); par = g; }
    const hd = U.hd = new THREE.Group(); hd.position.set(0, -0.05, 0.15); U.segs[0].add(hd); Sta.limb(hd, M.pale, V3(0, 0, 0), V3(0, -0.6, 0.2), 0.05); Sta.ball(hd, M.pale, 0, -0.72, 0.25, 0.15, 0.18, 0.15); Sta.ball(hd, M.red, 0, -0.82, 0.37, 0.09, 0.03, 0.04);
    for (const sd of [-1, 1]) Sta.ball(hd, M.black, sd * 0.06, -0.68, 0.37, 0.025); }
  if (kind === 'y') { /* a failed copy of the Anomaly: a lumpy half-grown hull, its halo ring in pieces, twitching mandibles, legs it was never meant to have */
    U.hull = Sta.ball(G, M.shell, 0, 1.0, 0, 0.9, 0.34, 1.5); Sta.ball(G, M.flesh, 0.45, 0.92, -0.55, 0.62, 0.32, 0.7); Sta.ball(G, M.shell, -0.28, 1.22, 0.55, 0.4, 0.22, 0.45); Sta.ball(G, new THREE.MeshStandardMaterial({ color: lc(0x101014), roughness: 0.05, metalness: 0.8 }), 0.1, 1.28, 0.28, 0.38, 0.2, 0.5);
    U.ring = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.y = 1.0; G.add(g); const seg = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 6, 8, 0.7), M.vio); seg.rotation.set(Math.PI / 2, 0, i * 1.25 + 0.2); g.add(seg); U.ring.push(g); }
    U.md = []; for (const sd of [-1, 1]) { const g = new THREE.Group(); g.position.set(sd * 0.32, 0.92, 1.35); G.add(g); U.md.push({ J: Lab.jl(g, M.shell, [0.55, 0.45], 0.065, 0.035), sd }); }
    U.legs = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.position.set(Math.sin(i * 2.1) * 0.65, 0.78, Math.cos(i * 1.7) * 0.8); G.add(g); U.legs.push({ J: Lab.jl(g, M.flesh, [0.45, 0.4], 0.055, 0.03), i }); } }
  return G;
};
Lab.pose = function (a, dt, sp) {
  const U = a.m.userData, t = Sta.t || 0; a.ph = (a.ph || 0) + dt * (sp * 2.2 + 1); const w = a.ph;
  if (a.kind === 'f') { U.body.scale.set(1.1 + 0.05 * Math.sin(t * 2), 0.7 + 0.04 * Math.sin(t * 2.6), 0.95); U.legs.forEach(({ J, x, z, i }) => { J[0].rotation.set(Math.sin(w * 2 + i * 1.7) * 0.5 * Math.min(1, sp / 2 + 0.15) + z * 0.6, 0, -x * 0.7); J[1].rotation.x = 0.4 + Math.max(0, Math.sin(w * 2 + i * 1.7)) * 0.6; });
    U.heads.forEach((h, i) => { h.rotation.x = Math.sin(t * 1.5 + i * 2) * 0.25 - (a.lunge || 0); h.rotation.z = Math.sin(t * 1.1 + i) * 0.2; h.userData.jw.scale.y = 0.05 + 0.06 * Math.max(0, Math.sin(t * 3 + i * 1.7)); }); }
  if (a.kind === 'w') { a.m.rotation.x = a.ceil ? Math.PI : 0; a.m.position.y = a.ceil ? Sta.WALLH : a.y + 0.3; U.segs.forEach((g, i) => { g.rotation.y = Math.sin(w * 2.5 - i * 0.5) * 0.14; }); U.hd.rotation.x = (a.ceil ? 0.3 : -0.6) + Math.sin(t * 0.9) * 0.25; U.hd.rotation.z = Math.sin(t * 1.4) * 0.2; }
  if (a.kind === 'y') { U.hull.scale.set(0.9 + 0.03 * Math.sin(t * 3), 0.34, 1.5); U.ring.forEach((g, i) => { g.rotation.set(Math.sin(t * 0.7 + i) * 0.3, t * 0.3 + i, Math.sin(t * 1.3 + i) * 0.4); g.position.y = 1.0 + Math.sin(t * 1.1 + i) * 0.15; });
    U.md.forEach(({ J, sd }, i) => { const tw = Math.sin(t * 14 + i) * Math.max(0, Math.sin(t * 1.7)); J[0].rotation.set(-1.2 + tw * 0.3 - (a.lunge || 0) * 2, 0, sd * 0.3); J[1].rotation.x = 0.6 + tw * 0.4; });
    U.legs.forEach(({ J, i }) => { J[0].rotation.set(Math.sin(w * 2 + i) * 0.5, 0, Math.cos(w * 1.6 + i) * 0.5); J[1].rotation.x = 0.5 + Math.sin(w * 3 + i) * 0.3; }); }
  if (a.kind === 'p') { const ch = a.state === 'chase' ? 1 : 0, walk = Math.min(1, sp / 3); U.tor.rotation.x = 0.5 + ch * 0.25 + Math.sin(t * 0.9) * 0.05;
    U.arms.forEach(({ A, sd }, i) => { A[0].rotation.set(-0.35 - ch * 0.5 + Math.sin(w + i * Math.PI) * 0.3 * walk, 0, sd * 0.18); A[1].rotation.x = -0.5 + Math.sin(t * 1.3 + i) * 0.1; A[2].rotation.x = 0.8 + Math.sin(t * 0.7 + i) * 0.15 - ch * 0.4; A[3].rotation.x = 0.4; });
    U.legs.forEach(({ L, sd }, i) => { L[0].rotation.set(-0.5 + Math.sin(w + i * Math.PI) * 0.45 * walk, 0, sd * 0.08); L[1].rotation.x = 1.25 + Math.max(0, -Math.cos(w + i * Math.PI)) * 0.5 * walk; L[2].rotation.x = -0.8; });
    /* the head: twitching, and now and then turning slowly all the way round */
    a.spin = a.spin > 0 ? a.spin + dt * 2.2 : 0; if (a.spin > TAU) a.spin = 0; U.hd.rotation.y = a.spin > 0 ? a.spin : a.state === 'sleep' ? 0 : clamp(Math.atan2(Sta.p.x - a.x, Sta.p.z - a.z) - a.yaw, -0.9, 0.9) + Math.sin(t * 9) * 0.05;
    U.hd.rotation.z = Math.sin(t * 1.7) * 0.1; U.mouth.scale.y = (a.state === 'sleep' ? 0.03 : 0.06 + 0.05 * Math.max(0, Math.sin(t * 2.4))) ; if (a.state === 'sleep') { U.tor.rotation.x = 0.9; a.m.position.y = -0.6; } }
};
/* a ceiling crawler creeps overhead towards you, then drops */
Lab.ceilThink = function (a, dt, d) {
  if (a.state === 'idle') { if (d < 12 && Sta.los(a.x, a.z, Sta.p.x, Sta.p.z)) { a.state = 'creep'; if (Snd.ok) Sta.scratch(); } Sta.pose(a, dt, 0); return; }
  let sp = 0; const s = Sta.toward(a.x, a.z); if (s && d > 2.6) { const l = Math.hypot(s[0], s[1]) || 1; sp = 5.0; const o = { x: a.x, z: a.z }; Sta.slide(o, s[0] / l * sp * dt, s[1] / l * sp * dt, 0.3, 'c'); a.x = o.x; a.z = o.z; a.yaw = Math.atan2(s[0], s[1]); }
  if (d <= 2.8) { a.ceil = false; a.drop = true; a.y = Sta.WALLH - 0.4; a.vy = 0; if (Snd.ok) Sta.screech(0.6); }
  Sta.pose(a, dt, sp);
};
/* the pale thing can't be hurt: a hit staggers it for a moment */
Lab.hurtPale = function (a, dmg, at, dir) { a.stag = Math.min(1.2, (a.stag || 0) + dmg / 55); a.x += dir.x * 0.08; a.z += dir.z * 0.08; Sta.splash(at, 3, 0.3); if (a.state === 'sleep') return;
  if (!Lab.toldP) { Lab.toldP = true; Sta.say('It doesn\'t go down. It only slows. RUN.'); } };

/* ---------- entering, leaving, checkpoints ---------- */
Lab.enter = function (sv) {
  if (Lab.captive) { sv.won = false; Lab.lock = null; Lab.carry = false; Lab.tubeDone = false; Sta.reset(0); UI.toast('…where are you?', 'bad'); Sta.say('You\'re in a tank, under fluid. Break the glass: mash Space!'); return; }
  sv.won = !!(sv.core || sv.done); Lab.lock = null; Lab.carry = false; Sta.reset(sv.won ? 0 : Math.min(3, sv.cp));
  UI.toast(sv.won ? 'The lab is silent now' : sv.cp ? 'Back in the lab · checkpoint ' + sv.cp : 'THE LAB UNDER FAIRHAVEN · click to look with the mouse · find the main control room', sv.won ? 'info' : 'good');
  Sta.say(sv.won ? 'Whatever was here is gone. Climb back up the stairs (E) whenever you like.' : 'This is where they made it. Something is breathing in the dark.');
};
Lab.exited = function () {
  const sv = Lab.SV(); if (Snd.ok) Snd.loopSet('labSiren', 600, 0);
  if (Lab.captive) { Lab.captive = false; Lab.tubeDone = false; Lab.tube = null; Lab.lock = null; Lab.tubeUI(false); sv.won = !!(sv.core || sv.done); UI.toast('You got out. The Anomaly is parked by the fountain.', 'good'); return; }
  if (Lab.carry) { sv.core = true; sv.cp = 0; Lab.carry = false; Lab.lock = null; writeSave(); UI.toast('🥚 YOU GOT OUT WITH THE CORE · it\'s in your Inventory · put it in the INCUBATOR in your garage', 'good'); Lab.hint = 1; }
  else UI.toast(sv.core ? 'You have the core · take it to your garage' : 'Back up in the park', 'info');
};
Lab.reset = function (cp) {
  const sv = Lab.SV(), won = sv.won, cx = Sta.cx, cz = Sta.cz; Lab.lock = null; Lab.carry = false; Lab.wakeT = 0; Lab.spawnT = 6; Lab.toldP = false;
  for (const T of Lab.tanks) { T.broke = false; T.gl.visible = T.fl.visible = true; if (T.who) T.who.visible = true; }
  if (Lab.coreM) Lab.coreM.visible = cp < 4 && !won; if (Lab.coreL) Lab.coreL.visible = cp < 4 && !won;
  if (Lab.tanks[Lab.TK] && Lab.tanks[Lab.TK].blob) Lab.tanks[Lab.TK].blob.visible = true; if (Lab.captive) { Lab.resetCaptive(); return; }
  if (won) { Sta.hunter = null; Lab.pale = null; return; }
  const lurk = [['f', 20, 3, 0], ['f', 23, 5, 0], ['w', 16, 2, 0, 1], ['f', 8, 23, 2], ['w', 7, 15, 2, 1], ['w', 11, 15, 2, 1], ['w', 4, 18, 2, 1], ['y', 18, 25, 3], ['y', 24, 21, 3], ['f', 22, 26, 3]];
  if (cp < 4) for (const [k, i, j, sec, ceil] of lurk) if (sec >= cp) Sta.spawn(k, cx(i), cz(j), { state: 'idle', sec, ceil: !!ceil });
  /* the pale thing: asleep in its cell, or (on the run) already loose */
  const cell = Sta.doors.find((d) => d.i === Lab.CELLD.i && d.j === Lab.CELLD.j);
  const P = Lab.pale = Sta.spawn('p', cx(28), cz(23), { state: cp < 4 ? 'sleep' : 'chase' }); P.yaw = -Math.PI / 2; Sta.hunter = P;
  if (cp < 4) { if (cell) cell.lock = 999; }
  else { Lab.carry = true; Lab.lock = { t: 150 }; if (cell) { cell.lock = 0; cell.forced = true; } P.x = cx(25); P.z = cz(25); P.state = 'chase'; Sta.hp = 100; Sta.hasRifle = true; Sta.wep = 'rifle'; Sta.res = Math.max(Sta.res, 60);
    for (const [i, j] of [[17, 21], [13, 22], [9, 21], [4, 20], [8, 15]]) { const g = new THREE.Group(); g.position.set(cx(i) + 0.4, 0.35, cz(j) - 0.3); const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.36), Sta.pickM.H); g.add(b); Sta.scene.add(g); Sta.picks.push({ k: 'H', m: g, x: g.position.x, z: g.position.z }); } }
};
Lab.objective = function () { const sv = Lab.SV(); if (Lab.captive) return Lab.tube ? 'Break out of the tank · mash Space' : 'LOCKDOWN · get back up the stairs to the park'; return sv.won ? 'The lab is empty · climb back up the stairs (E)' : Lab.lock ? 'LOCKDOWN · get back to the stairwell with the core' : !Sta.hasRifle ? 'Search the security room for a weapon' : Sta.cp >= 3 ? 'Take the core from the main control room' : 'Find the main control room, deep in the lab'; };
Lab.nearCore = () => Lab.coreM && Lab.coreM.visible && Math.hypot(Sta.p.x - Sta.cx(Lab.CORE.i), Sta.p.z - Sta.cz(Lab.CORE.j)) < 2.4;
Lab.prompt = () => Lab.nearCore() ? 'E · take the core' : '';
Lab.use = function () { if (Lab.nearCore()) { Lab.take(); return true; } return false; };
/* taking the core: the lab locks down and the pale thing wakes */
Lab.take = function () {
  const sv = Lab.SV(); Lab.coreM.visible = false; Lab.coreL.visible = false; Lab.carry = true; Sta.cp = 4; sv.cp = 3; sv.rifle = sv.rifle || Sta.hasRifle; writeSave();
  Lab.lock = { t: 150 }; Lab.wakeT = 2.6; Lab.spawnT = 8; Sta.blackout = 1.6; Sta.shake = 0.8; Sta.objective();
  if (Snd.ok) { Sta.roar(0.7); const t = Snd.ctx.currentTime; for (let k = 0; k < 4; k++) Snd.tone(t + k * 0.5, 880, 0.35, 'square', 0.05, 2400, 0.01, Snd.sfx); }
  Sta.say('LOCKDOWN. Something in the containment cell is waking up. Get back to the stairwell. RUN.'); UI.toast('🚨 LOCKDOWN · 2:30 to get out', 'bad');
};
/* ---------- taken: the pale thing grabbed you out in the world (15_secretpale.js) and you wake in one of the specimen tanks. Mash Space to
   crack the glass before the fluid fills it (too slow and you black out, and come to for another go). Break out and the lab locks down: the
   pale thing is loose. Get back up the stairs to the park, where the Anomaly is parked by the fountain. ---------- */
Lab.TK = 7;   /* the tank at (18,16): no failed copy in it */
Lab.resetCaptive = function () {
  const cx = Sta.cx, cz = Sta.cz, T = Lab.tanks[Lab.TK]; if (T.blob) T.blob.visible = false;
  if (!Lab.tubeDone) { Sta.p.set(cx(T.i), 0, cz(T.j)); Lab.tube = { you: 0, air: 1, out: 0 }; }
  else { T.broke = true; T.gl.visible = T.fl.visible = false; Sta.p.set(cx(T.i) + 1.6, 0, cz(T.j) - 1.4); Lab.tube = null; }
  const dx = cx(21) - Sta.p.x, dz = cz(14) - Sta.p.z; Sta.yaw = Math.atan2(-dx, -dz); Sta.pitch = 0; Sta.vel.x = Sta.vel.z = 0;
  Sta.hp = 100; Sta.hasRifle = true; Sta.wep = 'rifle'; Sta.res = Math.max(Sta.res || 0, 60); Sta.mag = Math.max(Sta.mag || 0, 30);
  for (const [k, i, j, ceil] of [['f', 20, 3], ['f', 23, 5], ['w', 16, 2, 1], ['y', 21, 10], ['f', 8, 2], ['w', 21, 8, 1]]) Sta.spawn(k, cx(i), cz(j), { state: 'idle', sec: 0, ceil: !!ceil });
  const cell = Sta.doors.find((d) => d.i === Lab.CELLD.i && d.j === Lab.CELLD.j), P = Lab.pale = Sta.spawn('p', cx(28), cz(23), { state: 'sleep' }); P.yaw = -Math.PI / 2; Sta.hunter = P;
  if (!Lab.tubeDone) { if (cell) cell.lock = 999; Lab.lock = null; }
  else { if (cell) { cell.lock = 0; cell.forced = true; } P.x = cx(25); P.z = cz(25); P.state = 'chase'; Lab.lock = { t: 150 }; Lab.spawnT = 8; }
};
Lab.tubeUI = function (on) {
  if (!Lab.tubeEl) { const el = Lab.tubeEl = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:30;display:none';
    el.innerHTML = '<div id="tubeTint" style="position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(40,90,60,.18),rgba(10,40,25,.65))"></div><svg id="tubeCrack" viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:0"><g stroke="rgba(230,245,240,.85)" stroke-width=".35" fill="none">' +
      '<path d="M50 48 L38 30 L33 12 M38 30 L22 26 M50 48 L68 34 L80 18 M68 34 L86 40 M50 48 L44 70 L36 92 M44 70 L24 78 M50 48 L64 66 L72 88 M64 66 L88 70 M50 48 L30 50 L8 46 M50 48 L74 52 L96 56"/></g></svg>' +
      '<div id="tubeFill" style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(rgba(70,140,100,.35),rgba(20,70,45,.75));border-top:2px solid rgba(160,230,190,.4)"></div><div id="tubeOut" style="position:absolute;inset:0;background:#000;opacity:0"></div>';
    document.body.appendChild(el); }
  Lab.tubeEl.style.display = on ? 'block' : 'none'; if (!on) Pale.qteUI(false);
};
/* each frame in the tube: the fluid rises; you can look about but not move */
Lab.tubeTick = function (dt) {
  const U = Lab.tube; Lab.tubeUI(true); Sta.vel.x = Sta.vel.z = 0; Sta.speed = 0; Sta.bob = Sta.bob || 0;
  if (U.out > 0) { U.out -= dt; Lab.tubeEl.querySelector('#tubeOut').style.opacity = clamp(U.out > 1 ? 2.2 - U.out : U.out, 0, 1); if (U.out <= 0) { U.you = 0; U.air = 1; Sta.say('You come to. Still in the tube. Break the glass!'); } Pale.qteUI(false); return; }
  if (Pale.autoMash(U, dt)) Lab.mash(); if (!Lab.tube) return; U.you = Math.max(0, U.you - dt * 0.04); U.air -= dt * (save.set.dev && Dev.paleOut === 'lose' ? 0.25 : 0.11);
  if (U.air <= 0) { U.out = 2.2; if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 1.2, 0.12, 80, 500, Snd.sfx); return; }
  Pale.qteUI(true, U.you, 1 - U.air, 'GLASS', 'FLUID'); Lab.tubeEl.querySelector('#tubeCrack').style.opacity = U.you; Lab.tubeEl.querySelector('#tubeFill').style.height = ((1 - U.air) * 100) + '%';
  Sta.pitch = clamp(Sta.pitch, -0.9, 0.9); Sta.shake = Math.max(Sta.shake, 0.08);
};
Lab.mash = function () {
  const U = Lab.tube; if (!U || U.out > 0) return; U.you = Math.min(1, U.you + 0.065); Sta.shake = Math.max(Sta.shake, 0.3);
  if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.05, 0.12 + 0.2 * U.you, 1200, 7000, Snd.sfx); if (U.you >= 1) Lab.breakOut();
};
/* the glass gives: out you fall, the alarms start, and the thing in containment wakes */
Lab.breakOut = function () {
  const T = Lab.tanks[Lab.TK], cx = Sta.cx, cz = Sta.cz; T.broke = true; T.gl.visible = T.fl.visible = false; Lab.tube = null; Lab.tubeDone = true; Lab.tubeUI(false);
  Sta.splash(new THREE.Vector3(cx(T.i), 1.2, cz(T.j)), 18, 1.2); Sta.shake = 1; Sta.blackout = 0.6; Sta.p.x += 1.2; Sta.p.z -= 1.0;
  if (Snd.ok) { Snd.noiseHit(Snd.ctx.currentTime, 0.6, 0.5, 1500, 9000, Snd.sfx); Sta.roar(0.6); const t = Snd.ctx.currentTime; for (let k = 0; k < 4; k++) Snd.tone(t + 0.6 + k * 0.5, 880, 0.35, 'square', 0.05, 2400, 0.01, Snd.sfx); }
  Lab.lock = { t: 150 }; Lab.wakeT = 2.6; Lab.spawnT = 8; Sta.objective();
  Sta.say('LOCKDOWN. Something in the containment cell is waking up. Get back up the stairs to the park. RUN.'); UI.toast('🚨 LOCKDOWN · 2:30 to get out', 'bad');
};
/* every frame in the lab: the pale thing, the lockdown, the tanks */
Lab.brain = function (dt) {
  const sv = Lab.SV(), P = Lab.pale; if (sv.won) return; const t = Sta.t;
  for (const T of Lab.tanks) { if (T.broke) continue; T.fl.position.y = 1.35 + Math.sin(t * 0.8 + T.i) * 0.03; if (T.who) T.who.rotation.y += dt * 0.1;
    if (T.copy && !Sta.dead && Sta.cp >= 1 && Math.hypot(Sta.cx(T.i) - Sta.p.x, Sta.cz(T.j) - Sta.p.z) < 4.2) { T.broke = true; T.gl.visible = T.fl.visible = false; T.who.visible = false; Sta.splash(new THREE.Vector3(Sta.cx(T.i), 1.3, Sta.cz(T.j)), 16, 1.1); Sta.spawn('y', Sta.cx(T.i), Sta.cz(T.j), { state: 'chase' }); Sta.shake = 0.6; if (Snd.ok) { Snd.noiseHit(Snd.ctx.currentTime, 0.4, 0.4, 1500, 8000, Snd.sfx); Sta.screech(0.8); } } }
  if (Lab.lock) { Lab.lock.t -= dt; if (Snd.ok) Snd.loopSet('labSiren', 620 + 220 * Math.sin(t * 3.2), 0.018, 'square', 1500);
    if (Lab.lock.t <= 0 && !Sta.dead) { Sta.say('The lab sealed itself. Too late.'); Sta.caught('purge'); }
    Lab.spawnT -= dt; if (Lab.spawnT <= 0) { Lab.spawnT = 12; if (Sta.aliens.filter((a) => !a.dead && a.kind !== 'p').length < 6) Lab.ambush(); } }
  else if (Snd.ok) Snd.loopSet('labSiren', 600, 0);
  if (Lab.wakeT > 0) { Lab.wakeT -= dt; if (Lab.wakeT <= 0) { const cell = Sta.doors.find((d) => d.i === Lab.CELLD.i && d.j === Lab.CELLD.j); if (cell) { cell.lock = 0; cell.forced = true; } if (P) { P.state = 'wake'; P.wake = 1.6; P.spin = 0.01; } if (Snd.ok) { Snd.crash(1); Sta.screech(1.3); } Sta.shake = 1; } }
  if (!P) return; P.t += dt; P.stag = Math.max(0, (P.stag || 0) - dt); P.cool = Math.max(0, (P.cool || 0) - dt);
  if (P.state === 'sleep') { if (Sta.cp >= 3 && Math.hypot(P.x - Sta.p.x, P.z - Sta.p.z) < 14 && (P.breathT = (P.breathT || 0) - dt) < 0) { P.breathT = 3; Sta.breath(0.5); } Sta.pose(P, dt, 0); return; }
  if (P.state === 'wake') { P.wake -= dt; P.yaw = Math.atan2(Sta.p.x - P.x, Sta.p.z - P.z); if (P.wake <= 0) { P.state = 'chase'; if (Snd.ok) Sta.screech(1); } Sta.pose(P, dt, 0); return; }
  const dx = Sta.p.x - P.x, dz = Sta.p.z - P.z, d = Math.hypot(dx, dz), see = Sta.los(P.x, P.z, Sta.p.x, Sta.p.z);
  /* now and then, when it can see you, it stops and turns its head right round */
  if (see && d < 18 && !P.spin && (P.spinT = (P.spinT || 6) - dt) < 0) { P.spinT = 7 + Math.random() * 5; P.spin = 0.01; P.halt = 0.9; if (Snd.ok) Sta.scratch(); }
  P.halt = Math.max(0, (P.halt || 0) - dt);
  let sp = P.stag > 0 || P.halt > 0 ? 0 : see ? 6.4 : 5.4;   /* faster than you run (6): keep doors and corners between you */ let s = Sta.toward(P.x, P.z, true);
  const dr = Sta.doorNear(P.x, P.z, 2.4); if (dr && dr.lock > 0 && dr.lock < 900 && !see && Sta.dist[Sta.cell(P.x, P.z)[1] * Sta.W + Sta.cell(P.x, P.z)[0]] < 0) { s = null; sp = 0; dr.bang += dt; if ((P.bangT || 0) < t) { P.bangT = t + 0.7; if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.25, 0.3, 0, 1200, Snd.sfx); Sta.shake = Math.max(Sta.shake, d < 16 ? 0.3 : 0); } if (dr.bang > 5) { dr.lock = 0; dr.forced = true; dr.bang = 0; Sta.say('It tore the door open!'); } }
  if (s && sp) { const l = Math.hypot(s[0], s[1]) || 1, o = { x: P.x, z: P.z }; Sta.slide(o, s[0] / l * sp * dt, s[1] / l * sp * dt, 0.45, 'h'); P.x = o.x; P.z = o.z; const ty = Math.atan2(s[0], s[1]); P.yaw += Math.atan2(Math.sin(ty - P.yaw), Math.cos(ty - P.yaw)) * Math.min(1, dt * 7); }
  if (Math.floor(P.ph / Math.PI) !== Math.floor((P.ph + dt * (sp * 2.2 + 1)) / Math.PI) && Snd.ok && sp) Sta.thud(clamp(1 - d / 30, 0.1, 0.7));
  if (d < 1.4 && !Sta.dead) Sta.caught('pale', P);
  Sta.pose(P, dt, sp);
};
/* during the lockdown, things come out of the vents near you, out of sight */
Lab.ambush = function () {
  for (let tries = 0; tries < 60; tries++) { const i = (Math.random() * Sta.W) | 0, j = (Math.random() * Sta.H) | 0; if (!Sta.open(i, j) || Sta.doorAt.has(j * Sta.W + i)) continue; const dv = Sta.dist[j * Sta.W + i]; if (dv < 4 || dv > 9) continue; if (Sta.los(Sta.cx(i), Sta.cz(j), Sta.p.x, Sta.p.z)) continue;
    const k = ['f', 'y', 'w'][(Math.random() * 3) | 0]; Sta.spawn(k, Sta.cx(i), Sta.cz(j), k === 'w' ? { state: 'creep', ceil: true } : { state: 'chase', drop: true }); if (Snd.ok) Sta.scratch(); return; }
};
/* scares by where you are */
Lab.triggers = function (i, j, at) {
  if (at(13, 2) && Sta.event('hallA')) { Sta.blackout = 2; if (Snd.ok) Sta.scratch(); Sta.say('Something is moving on the ceiling...'); }
  if (at(19, 3, 1) && Sta.event('pens')) { Sta.blackout = 1.8; if (Snd.ok) { Snd.noiseHit(Snd.ctx.currentTime, 0.5, 0.3, 300, 2000, Snd.sfx); Sta.thud(0.8); } Sta.say('The cages are open.'); }
  if (at(18, 14, 1) && Sta.event('tanks')) { Sta.say('Rows of them in the tanks. Some of them are still moving.'); if (Snd.ok) Sta.breath(0.6); }
  if (at(9, 15) && Sta.event('duct')) { Sta.spawn('w', Sta.cx(6), Sta.cz(15), { state: 'creep', ceil: true }); Sta.blackout = 1.2; }
  if (at(13, 22) && Sta.event('glass')) { Sta.say('Something huge is breathing behind the red door. Don\'t wake it.'); if (Snd.ok) Sta.breath(1); }
  if (Lab.carry && Sta.room[j * Sta.W + i] === 0 && Sta.event('home')) { Sta.say('The stairs! E to climb out!'); }
};

/* ========== the fountain: a park on the edge of Fairhaven, a fountain whose panel is the lock, and the hatch beneath ========== */
const Fount = { built: false, drain: 0, open: 0 };
Fount.site = function () {
  if (Fount.S !== undefined) return Fount.S; const T = towns.find((q) => q.name === 'Fairhaven'); Fount.S = null; if (!T) return null;
  for (const [i, j] of [[0, 2], [0, 3], [5, 2], [2, 0], [3, 0], [2, 5], [3, 5], [5, 3]]) { if (i >= T.N || j >= T.N) continue; if (Home.isBlock(T, i, j) || Colo.block(T, i, j) || (i === SHOP_I && j === SHOP_J) || (i === VEN_I && j === VEN_J)) continue;
    Fount.S = { T, i, j, x: T.x0 + i * T.cell + T.cell / 2, z: T.z0 + j * T.cell + T.cell / 2, y: T.baseH }; break; }
  return Fount.S;
};
Fount.isBlock = function (T, i, j) { const S = Fount.site(); return !!S && T === S.T && i === S.i && j === S.j; };
/* the basin bumps cars; the trees too */
Fount.cols = function (ch) { const S = Fount.site(); if (!S) return; if (S.x >= ch.x0 && S.x < ch.x0 + CHUNK && S.z >= ch.z0 && S.z < ch.z0 + CHUNK) colCyl(ch, S.x, S.z, 5.4, S.y - 1, S.y + 0.8);
  for (const [u, v] of Fount.TREES) { const x = S.x + u, z = S.z + v; if (x >= ch.x0 && x < ch.x0 + CHUNK && z >= ch.z0 && z < ch.z0 + CHUNK) colCyl(ch, x, z, 0.5, S.y - 1, S.y + 5); } };
Fount.TREES = [[-26, -26], [26, -26], [-26, 26], [26, 26], [-26, 0], [26, 0], [0, -26], [0, 26]];
Fount.build = function () {
  const S = Fount.site(); if (!S || Fount.built) return; Fount.built = true; const G = Fount.G = new THREE.Group(); G.position.set(S.x, S.y, S.z); scene.add(G);
  const m = (c, r, mt, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lc(c), roughness: r, metalness: mt || 0 }, o || {})), stone = m(0xc9c2b4, 0.8), dark = m(0x6f6a62, 0.8), grass = m(0x4f7a3a, 0.95), wood = m(0x6b4a2e, 0.8), leaf = m(0x3f6e34, 0.9), iron = m(0x2a2d30, 0.5, 0.6);
  const add = (geo, mt, x, y, z, ry) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  { const p = add(new THREE.BoxGeometry(70, 0.08, 70), grass, 0, 0.02, 0); p.castShadow = false; const path = add(new THREE.BoxGeometry(70, 0.1, 7), stone, 0, 0.04, 0); path.castShadow = false; const path2 = add(new THREE.BoxGeometry(7, 0.1, 70), stone, 0, 0.04, 0); path2.castShadow = false; const plaza = add(new THREE.CylinderGeometry(11, 11, 0.12, 40), stone, 0, 0.05, 0); plaza.castShadow = false; }
  for (const [u, v] of Fount.TREES) { add(new THREE.CylinderGeometry(0.3, 0.4, 3.2, 8), wood, u, 1.6, v); add(new THREE.SphereGeometry(2.4, 12, 10), leaf, u, 4.4, v); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.26, x = Math.cos(a) * 9, z = Math.sin(a) * 9, ry = -a + Math.PI / 2; add(new THREE.BoxGeometry(2.2, 0.1, 0.6), wood, x, 0.55, z, ry); add(new THREE.BoxGeometry(2.2, 0.5, 0.1), wood, x - Math.cos(a) * 0.3, 0.85, z - Math.sin(a) * 0.3, ry); }
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + Math.PI / 4, x = Math.cos(a) * 12, z = Math.sin(a) * 12; add(new THREE.CylinderGeometry(0.08, 0.1, 4, 8), iron, x, 2, z); const l = add(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.92, 0.7) }), x, 4.1, z); l.castShadow = false; }
  /* the fountain: a round basin, a tiered column, water, and the panel on the rim */
  const rim = add(new THREE.TorusGeometry(5.2, 0.35, 10, 48), stone, 0, 0.55, 0); rim.rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(5.2, 5.4, 0.55, 48, 1, true), stone, 0, 0.28, 0);
  add(new THREE.CylinderGeometry(5.1, 5.1, 0.1, 48), dark, 0, 0.05, 0);
  Fount.hatch = new THREE.Group(); G.add(Fount.hatch); Fount.hatch.position.y = 0.11; const hp = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.08, 32), iron); Fount.hatch.add(hp); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 0.12), dark); b.position.y = 0.05; b.rotation.y = k * Math.PI / 4; Fount.hatch.add(b); }
  Fount.hole = add(new THREE.CylinderGeometry(1.35, 1.35, 0.02, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, 0.1, 0); Fount.hole.visible = false; Fount.steps = [];
  for (let k = 0; k < 4; k++) { const st = add(new THREE.BoxGeometry(1.6, 0.06, 0.45), dark, 0, 0.08 - k * 0.3, -0.6 + k * 0.4); st.visible = false; Fount.steps.push(st); }
  const col = add(new THREE.CylinderGeometry(0.5, 0.7, 2.4, 16), stone, 2.6, 1.2, 0); void col; add(new THREE.CylinderGeometry(1.6, 1.3, 0.25, 24), stone, 2.6, 2.4, 0); add(new THREE.CylinderGeometry(0.25, 0.35, 0.9, 12), stone, 2.6, 2.9, 0);
  Fount.water = add(new THREE.CylinderGeometry(5.05, 5.05, 0.06, 48), new THREE.MeshStandardMaterial({ color: lc(0x3d7ea6), roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.78 }), 0, 0.5, 0); Fount.water.castShadow = false;
  Fount.spray = add(new THREE.ConeGeometry(0.9, 1.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.88, 1), transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }), 2.6, 3.0, 0); Fount.spray.rotation.x = Math.PI; Fount.spray.castShadow = false;
  const pb = add(new THREE.BoxGeometry(0.9, 1.0, 0.25), iron, -5.6, 0.85, 0, Math.PI / 2); void pb; Fount.screen = add(new THREE.BoxGeometry(0.7, 0.5, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.95, 0.7) }), -5.74, 0.95, 0, Math.PI / 2);
};
Fount.who = () => Foot.on ? Foot : car;
Fount.near = () => { const S = Fount.site(), P = Fount.who(); return !!S && Math.hypot(P.x - S.x, P.z - S.z) < 10 && !(typeof Fly !== 'undefined' && Fly.on) && Math.abs((isFinite(P.y) ? P.y : S.y) - S.y) < 6; };
Fount.tick = function (dt) {
  const S = Fount.site(); if (!S) return; const sv = Lab.SV();
  if (sv.lost) { sv.lost = false; writeSave(); UI.toast('The Anomaly is gone from your garage. Some say it was grown in a lab under the park fountain in Fairhaven.', 'bad'); }
  Fount.mkEl(); if (!Fount.built && Math.hypot(Fount.who().x - S.x, Fount.who().z - S.z) < 900) Fount.build(); if (!Fount.built) { Fount.el.hidden = true; Hatch.check(); return; }
  const want = sv.puz >= 3 ? 1 : 0; Fount.drain = clamp(Fount.drain + (want ? dt : -dt) * 0.3, 0, 1); const dr = Fount.drain;
  Fount.water.position.y = 0.5 - 0.42 * dr; Fount.water.visible = dr < 0.97; Fount.spray.visible = dr < 0.3; Fount.spray.scale.set(1, 1 + 0.1 * Math.sin(App.time * 9), 1); Fount.spray.material.opacity = 0.4 * (1 - dr * 3);
  const op = clamp((dr - 0.7) / 0.3, 0, 1); Fount.hatch.position.x = -op * 2.2; Fount.hole.visible = op > 0.05; Fount.steps.forEach((s) => s.visible = op > 0.5); Fount.screen.material.color.setRGB(sv.puz >= 3 ? 0.35 : 0.95, sv.puz >= 3 ? 0.95 : 0.6, 0.35);
  /* the prompt */
  const near = App.mode === 'play' && Fount.near(); 
  Fount.el.hidden = !near; if (near) Fount.el.textContent = sv.puz >= 3 ? (op > 0.9 ? 'E · climb down into the dark' : 'The fountain is draining...') : 'E · look at the panel on the fountain (' + sv.puz + '/3 locks open)';
  Hatch.check();
};
Fount.mkEl = function () { if (!Fount.el) { Fount.el = document.createElement('div'); Fount.el.id = 'fntP'; Fount.el.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:25;background:rgba(6,10,9,.72);border:1px solid rgba(200,245,216,.35);color:#e3f5ea;font:600 16px Rajdhani,system-ui,sans-serif;padding:8px 16px;border-radius:10px;pointer-events:none;text-align:center'; document.body.appendChild(Fount.el); } };
Fount.key = function (code) {
  if (code === 'KeyE' && App.mode === 'play' && Lab.SV().core && Hatch.nearInc()) { Hatch.play(); return true; }
  if (code !== 'KeyE' || App.mode !== 'play' || !Fount.near()) return false; const sv = Lab.SV();
  if (sv.puz < 3) { Puz.open(); return true; } if (Fount.drain < 0.9) return true; Sta.enter('lab'); return true;
};

/* ---------- the lock: three Sokoban puzzles (all checked solvable: 11, 17 and 29 moves at best) ---------- */
const Puz = { LV: [['#######', '#.   .#', '#  $  #', '# $@  #', '#     #', '#     #', '#######'], ['#######', '#. #  #', '#  $  #', '#.$@$.#', '#  #  #', '#     #', '#######'],
  ['#########', '#   #   #', '# $ . $ #', '#  ##.# #', '#.$ @   #', '#  ###$ #', '#   .   #', '#       #', '#########']] };
Puz.open = function () {
  if (!Puz.el) {
    const el = Puz.el = document.createElement('div'); el.id = 'puz'; el.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:radial-gradient(ellipse at center,rgba(14,21,19,.96),rgba(4,6,6,.98));font:600 15px Rajdhani,system-ui,sans-serif;color:#e3f5ea;padding:12px';
    el.innerHTML = '<div id="puzH" style="font-size:18px;letter-spacing:.06em;color:#c8f5d8;text-align:center"></div><canvas id="puzC" width="540" height="540" style="width:min(86vw,58vh,460px);height:auto;aspect-ratio:1;border-radius:10px;border:1px solid #23302c;touch-action:none"></canvas>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">' + [['L', '←'], ['U', '↑'], ['D', '↓'], ['R', '→'], ['Z', 'Undo'], ['X', 'Restart'], ['Q', 'Leave it']].map(([k, t]) => '<button type="button" data-m="' + k + '" style="font:600 16px Rajdhani,sans-serif;min-width:54px;min-height:44px;background:#0c1110;color:#c8f5d8;border:1px solid #2d3a36;border-radius:9px;cursor:pointer">' + t + '</button>').join('') + '</div>' +
      '<div style="color:#8d9692;font-size:14px;text-align:center;max-width:60ch">Push every block onto a marked pad. Arrow keys or WASD (or swipe), Z undoes, R restarts, Esc leaves.</div>';
    document.body.appendChild(el); Puz.cv = el.querySelector('#puzC'); Puz.cx = Puz.cv.getContext('2d');
    el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => Puz.cmd(b.dataset.m)));
    let sx = null; Puz.cv.addEventListener('pointerdown', (e) => { sx = [e.clientX, e.clientY]; }); Puz.cv.addEventListener('pointerup', (e) => { if (!sx) return; const dx = e.clientX - sx[0], dy = e.clientY - sx[1]; sx = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; Puz.mv(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U')); });
  }
  Puz.el.hidden = false; Puz.el.style.display = 'flex'; App.mode = 'puzzle'; for (const k in Keys) Keys[k] = false; Puz.load(Math.min(2, Lab.SV().puz));
};
Puz.close = function () { if (Puz.el) { Puz.el.hidden = true; Puz.el.style.display = 'none'; } if (App.mode === 'puzzle') App.mode = 'play'; };
Puz.load = function (i) { Puz.i = i; const r = Puz.LV[i], s = Puz.s = { w: r[0].length, h: r.length, wall: new Set(), goal: new Set(), box: new Set(), p: [0, 0], moves: 0 }; Puz.hist = [];
  r.forEach((row, y) => [...row].forEach((c, x) => { const k = x + ',' + y; if (c === '#') s.wall.add(k); if ('.*+'.includes(c)) s.goal.add(k); if ('$*'.includes(c)) s.box.add(k); if ('@+'.includes(c)) s.p = [x, y]; })); Puz.draw(); };
Puz.solved = () => [...Puz.s.goal].every((k) => Puz.s.box.has(k));
Puz.cmd = function (m) { if (m === 'Z') { const h = Puz.hist.pop(); if (h) { Puz.s.p = h.p; Puz.s.box = h.box; Puz.s.moves = h.m; Puz.draw(); } } else if (m === 'X') Puz.load(Puz.i); else if (m === 'Q') Puz.close(); else Puz.mv(m); };
Puz.mv = function (m) {
  const s = Puz.s; if (!s || Puz.solved() || Puz.wait) return; const d = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[m]; if (!d) return; const n = [s.p[0] + d[0], s.p[1] + d[1]], nk = n.join(','); if (s.wall.has(nk)) return;
  const h = { p: s.p.slice(), box: new Set(s.box), m: s.moves }; if (s.box.has(nk)) { const n2 = [n[0] + d[0], n[1] + d[1]], n2k = n2.join(','); if (s.wall.has(n2k) || s.box.has(n2k)) return; s.box.delete(nk); s.box.add(n2k); if (Snd.ok) Snd.tone(Snd.ctx.currentTime, 140, 0.06, 'square', 0.05, 600, 0.002, Snd.sfx); }
  Puz.hist.push(h); s.p = n; s.moves++; Puz.draw();
  if (Puz.solved()) { const sv = Lab.SV(); sv.puz = Math.max(sv.puz, Puz.i + 1); writeSave(); if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.tone(t, 660, 0.12, 'sine', 0.08, 3000, 0.005, Snd.sfx); Snd.tone(t + 0.12, 990, 0.2, 'sine', 0.08, 3000, 0.005, Snd.sfx); }
    Puz.wait = true; setTimeout(() => { Puz.wait = false; if (Puz.i < 2) Puz.load(Puz.i + 1); else { Puz.close(); UI.toast('🔓 ALL THREE LOCKS OPEN · the fountain is draining…', 'good'); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 2.5, 0.2, 200, 1200, Snd.sfx); } }, 900); }
};
Puz.key = function (code) { const k = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', KeyW: 'U', KeyS: 'D', KeyA: 'L', KeyD: 'R', KeyZ: 'Z', KeyR: 'X', Escape: 'Q', KeyP: 'Q' }[code]; if (k) Puz.cmd(k); };
Puz.draw = function () {
  const s = Puz.s, g = Puz.cx, W = Puz.cv.width, c = Math.floor(Math.min(W / s.w, W / s.h)), ox = (W - c * s.w) / 2, oy = (W - c * s.h) / 2; g.fillStyle = '#070b0a'; g.fillRect(0, 0, W, W);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const k = x + ',' + y, X = ox + x * c, Y = oy + y * c; if (s.wall.has(k)) { g.fillStyle = '#1d2624'; g.fillRect(X + 1, Y + 1, c - 2, c - 2); g.fillStyle = '#2b3835'; g.fillRect(X + 1, Y + 1, c - 2, 4); continue; } g.fillStyle = '#0d1312'; g.fillRect(X + 1, Y + 1, c - 2, c - 2);
    if (s.goal.has(k)) { g.strokeStyle = '#7dffb0'; g.lineWidth = 3; g.strokeRect(X + c * 0.22, Y + c * 0.22, c * 0.56, c * 0.56); }
    if (s.box.has(k)) { const on = s.goal.has(k); g.fillStyle = on ? '#7dffb0' : '#e9e4dc'; g.shadowColor = on ? '#7dffb0' : '#000'; g.shadowBlur = on ? 18 : 0; g.fillRect(X + c * 0.14, Y + c * 0.14, c * 0.72, c * 0.72); g.shadowBlur = 0; g.fillStyle = on ? '#103a22' : '#bdb7ad'; g.fillRect(X + c * 0.3, Y + c * 0.3, c * 0.4, c * 0.4); } }
  g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(ox + s.p[0] * c + c / 2, oy + s.p[1] * c + c / 2, c * 0.3, 0, TAU); g.fill();
  document.getElementById('puzH').textContent = 'LOCK ' + (Puz.i + 1) + ' OF 3 · ' + ['EASY', 'MEDIUM', 'HARD'][Puz.i] + ' · moves ' + s.moves + (Puz.solved() ? ' · OPEN' : '');
};

/* ========== the hatching, in your garage: the core swells into an egg, cracks, an abomination of every Anomaly piece crawls out, then folds itself into the Anomaly ========== */
const Hatch = { on: false };
/* the incubator: a glowing cradle in the front-right corner of your garage (clear of every bay). It's always there; while you carry the core a
   pale beam rises from it so it's easy to find. Walk up to it with the core and press E (or use Place it in the Inventory tab while in the garage). */
Hatch.INC = { x: 15.6, z: -4.2 };
Hatch.buildInc = function () {
  if (Hatch.inc && Hatch.inc.parent === GAR.group) return; if (!GAR.group) return; const g = Hatch.inc = new THREE.Group(); g.position.set(Hatch.INC.x, 0, Hatch.INC.z); GAR.group.add(g); const M = Lab.mats();
  const add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; g.add(o); return o; };
  add(new THREE.CylinderGeometry(1.3, 1.45, 0.35, 28), M.metal, 0.18); add(new THREE.CylinderGeometry(0.9, 1.15, 0.5, 28), M.desk, 0.6);
  const glow = Hatch.incGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.95, 1) }); const ring = add(new THREE.TorusGeometry(1.0, 0.06, 8, 40), glow, 0.87); ring.rotation.x = Math.PI / 2;
  const cup = add(new THREE.SphereGeometry(0.7, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), M.pearl, 1.05); cup.scale.y = 0.5;
  add(new THREE.SphereGeometry(0.95, 24, 14, 0, TAU, 0, Math.PI / 2), M.glass, 1.0);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, o = add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), M.metal, 1.6); o.position.x = Math.cos(a) * 1.05; o.position.z = Math.sin(a) * 1.05; }
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#07100f'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#9ff0ff'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText('INCUBATOR', 128, 45);
  const sign = add(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }), 2.75); sign.rotation.y = -2.14;   /* faces the middle of the garage */
  const fr = add(new THREE.RingGeometry(1.8, 2.0, 48), glow, 0.03); fr.rotation.x = -Math.PI / 2; g.scale.setScalar(1.25);
  Hatch.beam = add(new THREE.CylinderGeometry(0.5, 0.9, 8, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 0.95, 1), transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), 4.6);
  Hatch.incL = new THREE.PointLight(0x9ff0ff, 0.8, 7, 2); Hatch.incL.position.y = 1.6; g.add(Hatch.incL);
};
Hatch.nearInc = () => GAR.ok && GAR.group && Foot.on && Math.hypot(Pl.x - GAR.ox - Hatch.INC.x, Pl.z - GAR.oz - Hatch.INC.z) < 3.0;
Hatch.check = function () {
  if (!GAR.ok || !GAR.group) return; Hatch.buildInc(); const sv = Lab.SV(), t = App.time; if (!Hatch.inc) return;
  Hatch.beam.visible = !!sv.core; Hatch.beam.material.opacity = 0.12 + 0.08 * Math.sin(t * 2.5); Hatch.incGlow.color.setRGB(0.55, 0.95, 1).multiplyScalar(sv.core ? 0.75 + 0.25 * Math.sin(t * 4) : 0.5); Hatch.incL.intensity = sv.core ? 1.0 : 0.35;
  if (!sv.core || Hatch.on || App.mode !== 'play' || !GAR.inside) return; const el = Fount.el; if (!el) return;
  el.hidden = false; el.textContent = Hatch.nearInc() ? 'E · put the core in the incubator' : Foot.on ? 'Take the core to the glowing INCUBATOR (front right corner)' : 'Get out (F) and put the core in the glowing INCUBATOR';
};
Hatch.key = function (code) { if (code === 'Escape' || code === 'Space' || code === 'Enter') Hatch.skip = true; };
/* the inventory: what you carry */
const Inv = {};
Inv.pane = function () {
  const sv = Lab.SV(); let h = '<div class="sect">Inventory</div>';
  if (sv.core) h += '<div style="display:flex;gap:14px;align-items:center;padding:12px;border:1px solid rgba(200,245,240,.3);border-radius:12px;background:rgba(255,255,255,.04)"><div style="width:64px;height:64px;flex:none;border-radius:46% 54% 50% 48%/58% 50% 52% 44%;background:radial-gradient(circle at 35% 30%,#fffdf8,#e9e2d6 45%,#b9b0a4);box-shadow:0 0 22px rgba(255,248,235,.55)"></div><div style="flex:1"><b>The pale core</b><div style="opacity:.8;font-size:14px">Stolen from the biolab under Fairhaven. It\'s warm, and something inside it moves. Put it in the INCUBATOR in your garage (front right corner).</div>' +
    '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" data-act="incub"' + (GAR.inside ? '' : ' disabled') + '>Put it in the incubator</button><button type="button" data-act="igps">Route to the garage</button></div>' + (GAR.inside ? '' : '<div style="opacity:.6;font-size:13px;margin-top:4px">(You need to be in your garage.)</div>') + '</div></div>';
  else h += '<p style="opacity:.75">' + (sv.done ? 'Nothing. The core hatched into the Anomaly.' : 'Nothing yet. ' + (save.owned[ANOM.ID] ? '' : 'Some say something was grown in a lab beneath a park fountain in Fairhaven…')) + '</p>';
  return h;
};
Inv.place = function () { const sv = Lab.SV(); if (!sv.core || !GAR.inside) return; UI.closeMenu(); Hatch.play(); };
Hatch.build = function () {
  const S = Hatch.scene = new THREE.Scene(); S.background = new THREE.Color(0x07080a); S.fog = new THREE.Fog(0x07080a, 12, 30); S.add(new THREE.HemisphereLight(0xd8e4ee, 0x0a0a0a, 0.35));
  const k = new THREE.SpotLight(0xfff4e6, 2.4, 30, 0.6, 0.5, 1.1); k.position.set(2, 8, 4); S.add(k); S.add(k.target); const r = new THREE.PointLight(0xb070ff, 0.6, 12, 2); r.position.set(-3, 2, -2); S.add(r);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: lc(0x3a3d40), roughness: 0.7, metalness: 0.2 })); fl.rotation.x = -Math.PI / 2; S.add(fl);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ color: lc(0x24272a), roughness: 0.9 })); wall.position.set(0, 5, -7); S.add(wall);
  const M = Lab.mats(), G = new THREE.Group(); S.add(G); const sph = (p, m, x, y, z, sx, sy, sz) => Sta.ball(p, m, x, y, z, sx, sy, sz);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.3, 28), M.metal); b.position.y = 0.15; G.add(b); const r = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.95, 1) })); r.rotation.x = Math.PI / 2; r.position.y = 0.3; G.add(r); }   /* the incubator */
  const egg = Hatch.egg = new THREE.Group(); G.add(egg); Hatch.shA = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28, 0, TAU, 0, Math.PI * 0.55), M.pearl); egg.add(Hatch.shA); egg.add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28, 0, TAU, Math.PI * 0.55, Math.PI * 0.45), M.pearl));
  const vm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 0.95, 1), transparent: true, opacity: 0.5 }); Hatch.veins = []; for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.012, 6, 30, 1.1), vm); v.rotation.set(0, i / 9 * TAU, 1.2); egg.add(v); Hatch.veins.push(v); }
  const AB = Hatch.ab = new THREE.Group(); G.add(AB); sph(AB, M.shell, 0, 0.7, 0, 0.8, 0.5, 1.1); sph(AB, M.flesh, 0.4, 0.9, -0.4, 0.5, 0.4, 0.5); sph(AB, new THREE.MeshStandardMaterial({ color: lc(0x101014), roughness: 0.05, metalness: 0.8 }), -0.2, 1.1, 0.4, 0.3, 0.2, 0.35);
  Hatch.bits = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.y = 0.8; const seg = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 10, 0.9), M.vio); g.add(seg); AB.add(g); Hatch.bits.push(g); }
  Hatch.abl = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(), a = i / 8 * TAU; g.position.set(Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.8); AB.add(g); Hatch.abl.push({ J: Lab.jl(g, i % 3 ? M.shell : M.flesh, [0.55, 0.55, 0.3], 0.06, 0.03), i, a }); }
  const AN = Hatch.an = new THREE.Group(); G.add(AN); const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20; pts.push(new THREE.Vector2(Math.sin(a * Math.PI) * (1.05 - 0.15 * a), (a - 0.5) * 4.2)); }
  const hull = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), M.shell); hull.rotation.x = Math.PI / 2; hull.scale.set(0.9, 0.9, 0.32); hull.position.y = 1.1; AN.add(hull); sph(AN, new THREE.MeshStandardMaterial({ color: lc(0x0a0a12), roughness: 0.05, metalness: 0.9 }), 0, 1.38, 0.3, 0.45, 0.22, 0.85);
  const halo = Hatch.halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.07, 10, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.69, 0.44, 1) })); halo.position.y = 1.1; halo.rotation.x = Math.PI / 2; halo.scale.set(1, 1.7, 1); AN.add(halo);
};
Hatch.play = function () {
  if (!Hatch.scene) Hatch.build(); Hatch.on = true; Hatch.t = 0; Hatch.mode0 = App.mode; App.mode = 'hatch'; Hatch.cam0 = { near: camera.near, far: camera.far, fov: camera.fov };
  camera.near = 0.05; camera.far = 80; camera.fov = 50; camera.updateProjectionMatrix(); if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 1.5, 0.12, 200, 800, Snd.sfx); }
  Hatch.said = {}; UI.toast('Something is happening to the core...', 'info');
};
Hatch.frame = function (dt) {
  dt = Math.min(dt, 0.05); Hatch.t += dt; App.time += dt; const h = Hatch.t, t = App.time, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const sw = sm(0, 2.2, h); Hatch.egg.position.y = 0.25 + 0.9 * sw; Hatch.egg.scale.set(0.28 + 0.7 * sw, 0.24 + 0.95 * sw, 0.3 + 0.65 * sw); Hatch.egg.rotation.set(Math.sin(t * 0.7) * 0.1, t * 0.2, Math.sin(h * 18) * 0.12 * sm(2.2, 3.1, h) * (1 - sm(3.1, 3.4, h)));
  Hatch.veins.forEach((v, i) => v.material.opacity = 0.2 + 0.5 * sw * (0.5 + 0.5 * Math.sin(t * 3 + i))); const op = sm(3.2, 3.8, h); Hatch.shA.position.set(op * 0.6, op * 1.0, 0); Hatch.shA.rotation.z = op * 0.9; Hatch.egg.visible = h < 7.8;
  const ab = sm(3.4, 4.3, h) * (1 - sm(6.6, 7.5, h)); Hatch.ab.visible = ab > 0.02; Hatch.ab.scale.setScalar(Math.max(0.01, ab)); Hatch.ab.position.set(0, 0, sm(3.7, 6.1, h) * 1.6); Hatch.ab.rotation.y = Math.sin(t * 1.5) * 0.3;
  Hatch.bits.forEach((g, i) => g.rotation.set(Math.sin(t * 2 + i) * 0.8, t * 0.8 + i, Math.cos(t * 1.7 + i) * 0.6)); Hatch.abl.forEach(({ J, i, a }) => { J[0].rotation.set(Math.sin(t * 6 + i * 1.3) * 0.7 + Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.9); J[1].rotation.x = 0.6 + Math.max(0, Math.sin(t * 6 + i * 1.3)) * 0.8; J[2].rotation.x = Math.sin(t * 9 + i) * 0.5; });
  const an = sm(6.9, 8.1, h); Hatch.an.visible = an > 0.02; Hatch.an.scale.setScalar(Math.max(0.01, an)); Hatch.an.position.z = 1.6; Hatch.an.rotation.y = t * 0.3 * an;
  if (Snd.ok) { const s = Snd.ctx.currentTime; if (h > 2.3 && !Hatch.said.c) { Hatch.said.c = 1; for (let i = 0; i < 10; i++) Snd.noiseHit(s + Math.random() * 1.2, 0.04, 0.25, 1500, 5000, Snd.sfx); } if (h > 3.4 && !Hatch.said.s) { Hatch.said.s = 1; Sta.screech(1); Snd.noiseHit(s, 1.5, 0.2, 150, 700, Snd.sfx); }
    if (h > 6.7 && !Hatch.said.f) { Hatch.said.f = 1; for (let i = 0; i < 12; i++) Snd.noiseHit(s + Math.random() * 1.2, 0.035, 0.2, 1800, 5000, Snd.sfx); } if (h > 8.1 && !Hatch.said.w) { Hatch.said.w = 1; Snd.tone(s, 523, 0.6, 'sine', 0.08, 3000, 0.05, Snd.sfx); Snd.tone(s + 0.15, 784, 0.8, 'sine', 0.07, 3000, 0.05, Snd.sfx); Snd.tone(s + 0.3, 1046, 1.0, 'sine', 0.06, 3000, 0.05, Snd.sfx); } }
  const a = 0.6 + h * 0.08, d = 7.5 - sm(3, 7, h) * 1.2; camera.position.set(Math.sin(a) * d, 2.6 + Math.sin(h * 0.3) * 0.3, 1 + Math.cos(a) * d); camera.lookAt(0, 1.1, 0.8); if (h < 4.5 && h > 2.2) { camera.position.x += (Math.random() - 0.5) * 0.04; camera.position.y += (Math.random() - 0.5) * 0.04; }
  renderer.setRenderTarget(null); renderer.render(Hatch.scene, camera); if (h > 11 || Hatch.skip) Hatch.end();
};
Hatch.end = function () {
  Hatch.on = false; Hatch.skip = false; App.mode = 'play'; const c0 = Hatch.cam0 || {}; camera.near = c0.near || 0.1; camera.far = c0.far || 5000; camera.fov = c0.fov || 76; camera.updateProjectionMatrix();
  const sv = Lab.SV(); sv.core = false; sv.done = true; save.owned[ANOM.ID] = true; writeSave(); if (typeof GAR !== 'undefined') GAR.dirty = true; Hatch.hatched = (Hatch.hatched || 0) + 1; Secret.show();
};
