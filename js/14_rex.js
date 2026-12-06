/* ================= THE REX =================
   Something hatched at the Paleo Lab in the rainforest outside Verdance.
   - A minute or so into a session the news breaks: a containment breach at the lab, and a waypoint to it. (Once per save.)
   - The lab sits in a clearing beside the road. It has a broken electric fence, a hut with its beacon still turning, a giant cracked egg,
     and three-toed footprints leading off into the trees.
   - Come within reach of it and the ground starts to shake. A few thumps later a twelve-metre Tyrannosaurus bursts out of the jungle
     behind you, roars, and runs you down.
     · It tops out around 85 km/h, so on a straight road a car gets away. Off the road, or in a twisty bit, it doesn't.
     · On foot it is only just slower than you can sprint.
     · It turns wide at speed, so a hard turn can shake it off.
     · If it catches the car it bites and throws it. Three bites and it loses interest.
   - Get 230 m clear and hold it there and it gives up, roars after you and stalks back to the lab: $2,500 for the escape.
   - Rear-view mirror etiquette applies.
   The animal is built from simple shapes on a skeleton of joints (legs with a thigh, shin, foot and toes; a six-joint tail; a neck, head
   and hinged jaw) and animated by hand: the stride and body bob follow its speed, the tail swings against its turns and the jaw opens to roar. */
const REX = { TRIG: 150, VCAR: 23.5, VFOOT: 6.4, ACC: 7, TURN: [1.9, 0.8], BITE: 4.2, LOSE: 230, LOSE_T: 3, MAXT: 110, COOL: 240, PAY: 2500, TEASE: 75, SC: 1.1, HIP: 3.3 };
const Rex = { s: null, g: null, J: null, built: false, st: 'off', t: 0, x: 0, y: 0, z: 0, yaw: 0, v: 0, ph: 0, jaw: 0, jawT: 0, yawR: 0, cool: 0, chaseT: 0, farT: 0, bites: 0, mir: false,
  el: null, teaseT: 0, scanT: 0, thumpT: 0, stuckT: 0, beacon: null, props: null, said: '' };
const _rxG = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false, loose: 0 };

/* ---------- the record ---------- */
Rex.S = function () {
  if (save.rex) return save.rex;
  let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.rex; } catch (e) { r = null; }
  save.rex = { told: !!(r && r.told), met: (r && r.met | 0) || 0, esc: (r && r.esc | 0) || 0, bit: (r && r.bit | 0) || 0, best: (r && +r.best) || 0 };
  return save.rex;
};

/* ---------- where: a clearing beside a road in the rainforest outside Verdance ---------- */
Rex.pick = function () {
  Rex.s = null; let ti = -1;
  for (const key of ['jungle', 'rainforest']) { ti = towns.findIndex((T, i) => T.isle !== 2 && REG[i % REG.length].key === key); if (ti >= 0) break; }
  if (ti < 0) return; const T = towns[ti]; let best = null;
  for (const r of roads) {
    if (r.bridge || r.isle === 2 || !r.pts || r.pts.length < 3) continue;
    for (let k = 1; k < r.pts.length - 1; k += 2) {
      const p = r.pts[k], d = Math.hypot(p.x - T.cx, p.z - T.cz); if (d < 600 || d > 1150) continue;
      let crowd = false; for (const U of towns) if (U !== T && Math.hypot(p.x - U.cx, p.z - U.cz) < 900) { crowd = true; break; } if (crowd) continue;
      const q = r.pts[k + 1], tx = q.x - p.x, tz = q.z - p.z, tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl;
      for (const side of [1, -1]) {
        const cx = p.x + nx * side * 34, cz = p.z + nz * side * 34, h = terrainHeight(cx, cz); if (h < 4 || h > 90) continue;
        let rough = 0; for (const [u, v] of [[-18, 0], [18, 0], [0, -18], [0, 18]]) rough = Math.max(rough, Math.abs(terrainHeight(cx + u, cz + v) - h)); if (rough > 4) continue;
        let onRoad = false; for (const s2 of roads) { if (s2 === r) continue; for (const pp of s2.pts) if (Math.abs(pp.x - cx) < 40 && Math.abs(pp.z - cz) < 40) { onRoad = true; break; } if (onRoad) break; } if (onRoad) continue;
        const sc = Math.abs(d - 850) + rough * 20; if (best && sc >= best.sc) continue;
        best = { sc, cx, cz, rx: p.x, rz: p.z, nx: nx * side, nz: nz * side, town: T.name };
      }
    }
  }
  if (best) Rex.s = best;
};
Rex.clear = function (x, z, pad) { const A = Rex.s; return !!A && Math.hypot(x - A.cx, z - A.cz) < 22 + (pad || 0); };

/* ---------- the lab ---------- */
function rexSign(lines, w, h, bg, fg) {
  const c = mkCanvas(w, h), x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach(([t, s], i) => { x.font = 'bold ' + s + 'px sans-serif'; x.fillText(t, w / 2, h * (i + 0.5) / lines.length); });
  return canvasTex(c, true, false);
}
function rexPrintTex() {
  const c = mkCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = 'rgba(30,22,14,0.85)';
  const toe = (a, l) => { x.save(); x.translate(64, 84); x.rotate(a); x.beginPath(); x.ellipse(0, -l / 2, 9, l / 2, 0, 0, Math.PI * 2); x.fill(); x.restore(); };
  toe(-0.45, 58); toe(0, 70); toe(0.45, 58); x.beginPath(); x.ellipse(64, 92, 20, 16, 0, 0, Math.PI * 2); x.fill();
  return canvasTex(c, true, false);
}
Rex.build = function () {
  if (Rex.built || !Rex.s) return; Rex.built = true;
  const A = Rex.s, grp = new THREE.Group(), H = (x, z) => { groundAt(x, z, _rxG); return _rxG.h; };
  const m = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lc(col), roughness: 0.85 }, o || {}));
  const box = (w, h, d, mat, x, y, z, ry) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); if (ry) b.rotation.y = ry; b.castShadow = b.receiveShadow = true; grp.add(b); return b; };
  const ux = -A.nz, uz = A.nx;   /* along the road; A.nx/nz points away from it, into the clearing */
  /* the hut: square to the world so it can be a solid */
  const hx = A.cx + A.nx * 12 + ux * 14, hz = A.cz + A.nz * 12 + uz * 14, hy = H(hx, hz);
  box(9, 3.6, 6, m(0xe9ece6), hx, hy + 1.8, hz); box(9.8, 0.35, 6.8, m(0x3b4148), hx, hy + 3.75, hz);
  const door = box(1.2, 2.2, 0.1, m(0x5a3a22), hx, hy + 1.1, hz - 3.02); door.rotation.y = 0.9; door.position.x += 0.4;   /* hanging open */
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshBasicMaterial({ map: rexSign([['PALEO LAB', 64], ['AUTHORISED STAFF ONLY', 30]], 512, 128, '#f4f1e8', '#1c3b2a') }));
  sg.position.set(hx, hy + 2.85, hz - 3.04); sg.rotation.y = Math.PI; grp.add(sg);
  const bc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.4, 10), new THREE.MeshBasicMaterial({ color: 0xff8a1a })); bc.position.set(hx + 3.5, hy + 4.15, hz + 2); grp.add(bc);
  const bl = new THREE.PointLight(0xff7a10, 2.2, 26, 2); bl.position.set(hx + 3.5, hy + 4.6, hz + 2); grp.add(bl); Rex.beacon = { mesh: bc, light: bl };
  Rex.hut = { x0: hx - 4.5, z0: hz - 3, x1: hx + 4.5, z1: hz + 3, top: hy + 3.9, bot: hy - 1 };
  /* the fence between the road and the clearing: posts, sagging wires, and a section smashed flat */
  const fx = A.rx + A.nx * 13, fz = A.rz + A.nz * 13, post = m(0x6b6f74, { metalness: 0.4 }), wire = m(0x2a2c2e), mk = [];
  for (let i = -9; i <= 9; i++) {
    const x = fx + ux * i * 4, z = fz + uz * i * 4, y = H(x, z), broken = i >= -2 && i <= 1, p = box(0.22, 3.4, 0.22, post, x, y + 1.7, z);
    if (broken) { p.rotation.set(Math.cos(i * 1.7) * 0.9 + 0.6 * A.nx, 0, 1.25 * (i % 2 ? 1 : -1)); p.position.y = y + 0.5; } else mk.push([x, y, z]);
  }
  for (let i = 0; i < mk.length - 1; i++) {
    const [ax, ay, az] = mk[i], [bx, by, bz] = mk[i + 1]; if (Math.hypot(bx - ax, bz - az) > 5) continue;
    const len = Math.hypot(bx - ax, by - ay, bz - az), dir = new THREE.Vector3(bx - ax, by - ay, bz - az).normalize();
    for (const hh of [1.1, 2.0, 2.9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 4), wire); w.position.set((ax + bx) / 2, (ay + by) / 2 + hh - 0.08, (az + bz) / 2); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); grp.add(w); }
  }
  const dz = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshBasicMaterial({ map: rexSign([['DANGER', 52], ['10,000 VOLTS', 34]], 256, 176, '#ffd21a', '#111'), side: THREE.DoubleSide }));
  const sx = fx + ux * 12, sz = fz + uz * 12; dz.position.set(sx - A.nx * 0.2, H(sx, sz) + 1.6, sz - A.nz * 0.2); dz.rotation.y = Math.atan2(-A.nx, -A.nz); grp.add(dz);
  /* the egg, split open, with shell all round it */
  const ex = A.cx - ux * 6, ez = A.cz - uz * 6, ey = H(ex, ez), shell = m(0xe6dcc0, { roughness: 0.6, side: THREE.DoubleSide });
  const eg = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), shell); eg.scale.set(1.6, 2.3, 1.6); eg.position.set(ex, ey + 1.05, ez); eg.castShadow = true; grp.add(eg);
  for (let i = 0; i < 9; i++) { const a = i * 2.39, r = 1.8 + (i % 3) * 0.9, f = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6, 0, 1.6, 0, 1.1), shell); f.position.set(ex + Math.cos(a) * r, H(ex + Math.cos(a) * r, ez + Math.sin(a) * r) + 0.05, ez + Math.sin(a) * r); f.rotation.set(Math.PI + i, a, 0.4); grp.add(f); }
  /* footprints from the egg off into the trees */
  const pt = rexPrintTex(), pm = new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let i = 0; i < 9; i++) {
    const d = 4 + i * 2.6, side = i % 2 ? 0.9 : -0.9, a = Math.atan2(-ux, -uz) + 0.35, x = ex + Math.sin(a) * d + Math.cos(a) * side, z = ez + Math.cos(a) * d - Math.sin(a) * side;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), pm); f.rotation.set(-Math.PI / 2, 0, a + Math.PI); f.position.set(x, H(x, z) + 0.06, z); f.renderOrder = 2; grp.add(f);
  }
  scene.add(grp); Rex.props = grp;
};
Rex.cols = function (ch) {
  if (!Rex.built || !Rex.hut) return; const b = ch.cols.b, x0 = ch.x0, z0 = ch.z0, x1 = x0 + CHUNK, z1 = z0 + CHUNK, U = Rex.hut;
  for (let i = b.length - 1; i >= 0; i--) if (b[i].rx) b.splice(i, 1);
  if (U.x1 < x0 || U.x0 > x1 || U.z1 < z0 || U.z0 > z1) return; const o = [U.x0, U.z0, U.x1, U.z1, U.top, U.bot, 0, 0, 0]; o.rx = true; b.push(o);
};

/* ---------- the animal ---------- */
/* a box whose front end (+z) is pinched: a snout */
function rexTaper(w, h, l, fw, fh, fy) {
  const g = new THREE.BoxGeometry(w, h, l, 1, 1, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) / l + 0.5); p.setX(i, p.getX(i) * lerp(1, fw, t)); p.setY(i, p.getY(i) * lerp(1, fh, t) + (fy || 0) * t); }
  g.computeVertexNormals(); return g;
}
Rex.model = function () {
  if (Rex.g) return;
  const M = (col, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lc(col), roughness: 0.82 }, o || {}));
  const skin = M(0x55602f), dark = M(0x2c3219), belly = M(0xa3945f), ivory = M(0xece2c6, { roughness: 0.5 }), claw = M(0x24201a), eyeM = new THREE.MeshStandardMaterial({ color: lc(0xffb21a), emissive: lc(0xff7a00), emissiveIntensity: 0.9, roughness: 0.3 });
  const root = new THREE.Group(), J = {}, add = (par, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; par.add(o); return o; };
  const grp = (par, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g; };
  const sph = new THREE.SphereGeometry(1, 20, 14), cyl = (a, b, l, n) => new THREE.CylinderGeometry(a, b, l, n || 12), cone = (r, l) => new THREE.ConeGeometry(r, l, 6);
  root.scale.setScalar(REX.SC);
  const body = J.body = grp(root, 0, REX.HIP, 0);
  add(body, sph, skin, 0, 0.35, 0.3, -0.1, 0, 0, 1.32, 1.5, 2.85);
  add(body, sph, belly, 0, -0.2, 0.65, -0.1, 0, 0, 1.12, 1.15, 2.35);
  add(body, sph, skin, 0, 0.3, 2.0, -0.25, 0, 0, 1.15, 1.3, 1.45);
  for (let i = 0; i < 6; i++) add(body, sph, dark, 0, 1.55 - Math.abs(i - 2) * 0.12, 2.0 - i * 0.75, -0.1, 0, 0, 0.95 - Math.abs(i - 2) * 0.08, 0.28, 0.26);   /* dark bands over the back */
  for (let i = 0; i < 9; i++) add(body, cone(0.17, 0.5), dark, 0, 1.78 - Math.abs(i - 3) * 0.1, 2.2 - i * 0.55, -0.35);   /* a row of scutes down the back */
  /* neck and head */
  const neck = J.neck = grp(body, 0, 0.75, 2.75); neck.rotation.x = -0.25;
  add(neck, cyl(0.7, 0.95, 1.7), skin, 0, 0.35, 0.55, 1.05);
  const head = J.head = grp(neck, 0, 0.85, 1.2); head.rotation.x = 0.28; head.scale.setScalar(1.28);
  add(head, rexTaper(1.2, 1.05, 2.4, 0.62, 0.62, -0.1), skin, 0, 0.12, 0.95);
  add(head, rexTaper(1.26, 0.3, 1.0, 0.9, 1, 0), dark, 0, 0.62, 0.25);   /* the brow */
  for (const s of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.12, 10, 8), eyeM, s * 0.52, 0.38, 0.45);
    add(head, new THREE.BoxGeometry(0.3, 0.12, 0.45), dark, s * 0.5, 0.55, 0.42, 0, 0, s * 0.3);
    for (let k = 0; k < 7; k++) { const t = k / 6; add(head, cone(0.06, 0.26), ivory, s * lerp(0.56, 0.34, t), -0.43 + t * 0.05, 0.2 + t * 1.75, Math.PI); }
  }
  const jaw = J.jaw = grp(head, 0, -0.28, 0.0);
  add(jaw, rexTaper(1.05, 0.42, 2.15, 0.66, 0.7, 0.04), skin, 0, -0.18, 0.9);
  add(jaw, rexTaper(0.8, 0.12, 1.8, 0.6, 1, 0), M(0x7a2b2b), 0, 0.06, 0.85);   /* the inside of the mouth */
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const t = k / 5; add(jaw, cone(0.055, 0.22), ivory, s * lerp(0.46, 0.3, t), 0.12, 0.3 + t * 1.5); }
  /* arms: tiny */
  for (const s of [-1, 1]) {
    const a = J['arm' + s] = grp(body, s * 0.78, -0.25, 2.45); a.rotation.set(0.6, 0, s * 0.25);
    add(a, cyl(0.1, 0.14, 0.6), skin, 0, -0.3, 0); const f = grp(a, 0, -0.6, 0); f.rotation.x = -1.1; add(f, cyl(0.07, 0.1, 0.5), skin, 0, -0.25, 0);
    for (const k of [-1, 1]) add(f, cone(0.035, 0.16), claw, k * 0.04, -0.55, 0.02, 0.2);
  }
  /* legs: thigh, shin, foot, toes */
  for (const s of [-1, 1]) {
    const hip = J['hip' + s] = grp(body, s * 0.95, -0.15, 0.1);
    add(hip, sph, skin, 0, -0.65, 0.05, 0, 0, 0, 0.7, 1.3, 1.02);
    const knee = J['knee' + s] = grp(hip, 0, -1.5, 0.15);
    add(knee, cyl(0.24, 0.4, 1.5), skin, 0, -0.72, 0);
    const ank = J['ank' + s] = grp(knee, 0, -1.45, 0);
    add(ank, cyl(0.15, 0.2, 0.95), skin, 0, -0.45, 0);
    const toe = J['toe' + s] = grp(ank, 0, -0.92, 0);
    for (const k of [-1, 0, 1]) { add(toe, new THREE.BoxGeometry(0.18, 0.16, 0.75 - Math.abs(k) * 0.15), skin, k * 0.2, -0.04, 0.32 - Math.abs(k) * 0.05, 0, k * 0.3); add(toe, cone(0.07, 0.22), claw, k * 0.2 + k * 0.12, -0.05, 0.72 - Math.abs(k) * 0.12, Math.PI / 2, 0, 0); }
  }
  /* the tail: six joints, each a little thinner */
  let par = body, r0 = 1.12; J.tail = [];
  const TL = [1.5, 1.4, 1.3, 1.15, 1.0, 0.9];
  for (let i = 0; i < TL.length; i++) {
    const L = TL[i], r1 = Math.max(0.07, r0 * (i < 3 ? 0.78 : 0.66)), t = grp(par, 0, i ? 0 : 0.35, i ? -TL[i - 1] : -2.1); t.rotation.x = i ? 0.04 : -0.08;
    add(t, cyl(r1, r0, L, 12), skin, 0, 0, -L / 2, -Math.PI / 2);
    add(t, cone(0.12, 0.38), dark, 0, r0 * 0.9, -L * 0.5, -0.4);
    J.tail.push(t); par = t; r0 = r1;
  }
  root.visible = false; scene.add(root); Rex.g = root; Rex.J = J;
};
/* the pose for this frame: stride and bob from speed, tail against the turn, the jaw */
Rex.pose = function (dt) {
  const J = Rex.J, v = Rex.v, run = clamp(v / 14, 0, 1), A = 0.18 + 0.5 * clamp(v / 10, 0, 1);
  Rex.ph += dt * (v > 0.2 ? v / 3.6 * Math.PI * 0.62 + 0.6 : 0.4 * Math.PI * 0.2);
  const ph = Rex.ph;
  for (const s of [-1, 1]) {
    const p = ph + (s > 0 ? Math.PI : 0), sw = Math.sin(p), lift = Math.max(0, Math.cos(p));
    J['hip' + s].rotation.x = -0.32 - A * sw * (v > 0.2 ? 1 : 0.2);
    J['knee' + s].rotation.x = 0.78 + lift * A * 1.1;
    J['ank' + s].rotation.x = -0.72 - lift * A * 0.9;
    J['toe' + s].rotation.x = 0.26 + lift * A * 0.8 - A * 0.25 * Math.max(0, -Math.cos(p));
  }
  const bob = Math.abs(Math.sin(ph)) * (0.06 + 0.2 * run);
  J.body.position.y = REX.HIP - 0.18 * run + bob; J.body.rotation.x = 0.04 + 0.1 * run; J.body.rotation.z = Math.sin(ph) * 0.05 * A;
  const turn = clamp(Rex.yawR, -1.5, 1.5);
  J.tail.forEach((t, i) => { t.rotation.y = Math.sin(ph - i * 0.55) * (0.05 + 0.05 * run) - turn * 0.06; t.rotation.x = (i ? 0.03 : -0.1) - run * 0.02 + Math.sin(ph * 2 - i * 0.6) * 0.015; });
  J.neck.rotation.x = -0.25 + Math.sin(ph * 2) * 0.05 * A + run * 0.12; J.head.rotation.x = 0.28 - run * 0.12 - Rex.jaw * 0.35; J.head.rotation.y = clamp(turn * 0.25, -0.4, 0.4);
  Rex.jaw += (Rex.jawT - Rex.jaw) * Math.min(1, dt * 9); J.jaw.rotation.x = 0.05 + Rex.jaw * 0.75;
  for (const s of [-1, 1]) J['arm' + s].rotation.x = 0.6 + Math.sin(ph + s) * 0.25 * run;
};

/* ---------- sound: footfalls you feel, and the roar ---------- */
Rex.thump = function (vol) {
  if (!Snd.ok || vol < 0.02) return; const t = Snd.ctx.currentTime;
  Snd.tone(t, 38 + Math.random() * 6, 0.5, 'sine', 0.9 * vol, 160, 0.004, Snd.sfx); Snd.noiseHit(t, 0.32, 0.55 * vol, 0, 240, Snd.sfx); Snd.tone(t, 70, 0.18, 'triangle', 0.25 * vol, 260, 0.003, Snd.sfx);
};
Rex.roar = function (vol) {
  if (!Snd.ok) return; const ctx = Snd.ctx, t = ctx.currentTime, dur = 2.3, out = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.35); lp.frequency.exponentialRampToValueAtTime(380, t + dur);
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.55 * vol, t + 0.18); out.gain.setValueAtTime(0.55 * vol, t + dur * 0.55); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  lp.connect(out); out.connect(Snd.sfx);
  for (const [f0, type, k] of [[118, 'sawtooth', 0.5], [171, 'sawtooth', 0.32], [59, 'square', 0.25], [236, 'triangle', 0.18]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * 1.15, t + 0.3); o.frequency.exponentialRampToValueAtTime(f0 * 0.62, t + dur);
    lfo.frequency.value = 23 + Math.random() * 9; lg.gain.value = f0 * 0.06; lfo.connect(lg); lg.connect(o.frequency);   /* the rasp: a fast wobble in pitch */
    g.gain.value = k; o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
  }
  const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); n.buffer = Snd.nb; nf.type = 'bandpass'; nf.frequency.setValueAtTime(900, t); nf.frequency.exponentialRampToValueAtTime(420, t + dur); nf.Q.value = 0.8;
  ng.gain.value = 0.9; n.connect(nf); nf.connect(ng); ng.connect(lp); n.start(t, Math.random()); n.stop(t + dur + 0.05);
};

/* ---------- the HUD chip ---------- */
const REX_CSS = '#rexChip{position:fixed;left:50%;top:calc(max(10px,env(safe-area-inset-top,0px)) + 52px);transform:translateX(-50%);z-index:6;pointer-events:none;background:rgba(12,6,4,.72);border:1px solid rgba(255,90,60,.55);color:#ffd9c9;' +
  'font:700 15px/1 var(--ui,system-ui);letter-spacing:.12em;text-transform:uppercase;padding:7px 14px;border-radius:3px;text-shadow:0 1px 2px #000}#rexChip[hidden]{display:none}#rexChip b{color:#fff;font-size:18px;margin-left:6px}' +
  '#rexChip.near{animation:rexPulse .5s ease-in-out infinite alternate;border-color:#ff4a2a}@keyframes rexPulse{from{background:rgba(120,10,0,.6)}to{background:rgba(12,6,4,.72)}}';
Rex.dom = function () { if (Rex.el) return; const st = document.createElement('style'); st.textContent = REX_CSS; document.head.appendChild(st); const e = document.createElement('div'); e.id = 'rexChip'; e.hidden = true; document.body.appendChild(e); Rex.el = e; };

/* ---------- who it is after ---------- */
Rex.prey = function (o) {
  if (Foot.on) { o.x = Foot.x; o.y = Foot.y; o.z = Foot.z; o.vx = Foot.vx; o.vz = Foot.vz; o.foot = true; o.yaw = Foot.yaw; }
  else { o.x = car.x; o.y = car.y; o.z = car.z; o.vx = car.vx; o.vz = car.vz; o.foot = false; o.yaw = car.yaw; }
  return o;
};
const _rxP = { x: 0, y: 0, z: 0, vx: 0, vz: 0, foot: false, yaw: 0 };
/* somewhere it is allowed to start: out in the world, not in a race, a mission, the air or the water */
Rex.free = function () {
  return App.mode === 'play' && !Race.on && !Bots.on && !Mi && !Fly.on && !Boat.on && !Para.on && !Park.ride && !Heist.ride && !Tow.on && car.wrecked <= 0 && !Vit.dead && !Talk.on && !Bust.on && !GAR.edit && !(Surf && Surf.on) && !devOn('free');
};

/* ---------- every frame ---------- */
Rex.update = function (dt) {
  const S = Rex.S();
  /* the news, once */
  if (!S.told && Rex.s && Rex.free()) { Rex.teaseT += dt; if (Rex.teaseT > REX.TEASE) Rex.tease(); }
  if (!Rex.s) return;
  const A = Rex.s, d0 = Math.hypot(Pl.x - A.cx, Pl.z - A.cz);
  if (!Rex.built && d0 < 900) Rex.build();
  if (Rex.beacon && d0 < 600) { const k = 0.5 + 0.5 * Math.sin(App.time * 7); Rex.beacon.light.intensity = 0.4 + 2.4 * k; Rex.beacon.mesh.material.color.setRGB(1, 0.35 + 0.3 * k, 0.05); }
  Rex.cool = Math.max(0, Rex.cool - dt);
  if (Rex.st === 'off') {
    Rex.scanT -= dt; if (Rex.scanT > 0) return; Rex.scanT = 0.4;
    if (Rex.cool <= 0 && d0 < REX.TRIG && Rex.free()) Rex.wake();
    return;
  }
  Rex.t += dt; Rex.prey(_rxP);
  if (Rex.st === 'rumble') {
    Rex.thumpT -= dt;
    if (Rex.thumpT <= 0) { const k = clamp(Rex.t / 3.4, 0.25, 1); Rex.thumpT = 0.85 - 0.2 * k; Rex.thump(k); Cam.shake = Math.max(Cam.shake, 0.5 + 1.4 * k); }
    if (Rex.t > 1 && Rex.said !== 'shake') { Rex.said = 'shake'; UI.toast('The ground is shaking…', 'bad'); }
    if (Rex.t > 3.6) Rex.burst();
    return;
  }
  if (!Rex.free() && Rex.st !== 'leave') { Rex.leave(false); }
  Rex.step(dt); Rex.pose(dt); Rex.place();
  Rex.hud();
};
Rex.tease = function () {
  const S = Rex.S(), A = Rex.s; S.told = true; writeSave();
  UI.banner('BREAKING NEWS', 'Containment breach at the Paleo Lab near ' + A.town);
  setTimeout(() => UI.toast('"Something got out." Stay in your vehicle near the lab', 'bad'), 2600);
  Waypoint.on = true; Waypoint.x = A.cx; Waypoint.z = A.cz; if (typeof GPS !== 'undefined') GPS.t = 0;
  if (Snd.ok) { const t = Snd.ctx.currentTime; for (let i = 0; i < 3; i++) Snd.tone(t + i * 0.32, 880, 0.22, 'square', 0.12, 2400, 0.004, Snd.sfx); }
};
Rex.wake = function () {
  Rex.model(); Rex.st = 'rumble'; Rex.t = 0; Rex.thumpT = 0.2; Rex.bites = 0; Rex.chaseT = 0; Rex.farT = 0; Rex.mir = false; Rex.said = ''; Rex.stuckT = 0;
  const S = Rex.S(); S.met++; writeSave();
};
/* out of the trees behind you, facing you */
Rex.burst = function () {
  const P = Rex.prey(_rxP), back = P.yaw + Math.PI; let bx = 0, bz = 0, ok = false;
  for (const [da, d] of [[0.3, 44], [-0.3, 44], [0.55, 50], [-0.55, 50], [0.9, 46], [-0.9, 46], [0, 60], [1.4, 40], [-1.4, 40], [2.2, 38], [-2.2, 38]]) {
    bx = P.x + Math.sin(back + da) * d; bz = P.z + Math.cos(back + da) * d; if (terrainHeight(bx, bz) > 0.8) { ok = true; break; }
  }
  if (!ok) { Rex.st = 'off'; Rex.cool = 30; return; }
  Rex.x = bx; Rex.z = bz; Rex.yaw = Math.atan2(P.x - bx, P.z - bz); Rex.v = 0; Rex.st = 'roar'; Rex.t = 0; Rex.jawT = 1; Rex.yawR = 0;
  Rex.g.visible = true; Rex.place(); Rex.roar(1); Cam.shake = Math.max(Cam.shake, 2.2); Rex.dom();
  UI.banner('RUN!', 'Get 230 m away and stay there');
};
Rex.leave = function (escaped) {
  if (Rex.st === 'leave' || Rex.st === 'off') return;
  const S = Rex.S(); Rex.st = 'leave'; Rex.t = 0; Rex.jawT = 1; setTimeout(() => { Rex.jawT = 0; }, 1600);
  if (Rex.chaseT > S.best) S.best = Rex.chaseT;
  if (escaped && Rex.chaseT >= 6) { S.esc++; save.money += REX.PAY; Rex.roar(0.55); UI.banner('ESCAPED', 'It gave up on you · +' + money(REX.PAY)); }
  else if (escaped) { Rex.roar(0.4); UI.toast('It lost you', 'info'); }   /* (no prize for vanishing the moment it appears) */
  writeSave(); if (Rex.el) Rex.el.hidden = true;
};
Rex.place = function () {
  groundAt(Rex.x, Rex.z, _rxG); Rex.y = _rxG.h; const g = Rex.g; g.position.set(Rex.x, Rex.y, Rex.z); g.rotation.y = Rex.yaw; g.updateMatrixWorld(true);
};
/* the chase */
Rex.step = function (dt) {
  const P = _rxP, S = Rex.S();
  const dx = P.x - Rex.x, dz = P.z - Rex.z, dist = Math.hypot(dx, dz), sy = Math.sin(Rex.yaw), cy = Math.cos(Rex.yaw);
  if (Rex.st === 'roar') { if (!Foot.on && Rex.t < 1.6) Cam.lookYaw = Math.PI;   /* the camera swings round to show you what is behind you */
    Rex.v = Math.max(0, Rex.v - 12 * dt); Rex.yawR = clamp(angDiff(Rex.yaw, Math.atan2(dx, dz)) * 2, -1, 1); Rex.yaw += Rex.yawR * dt; if (Rex.t > 1.5) { Rex.st = 'chase'; Rex.t = 0; Rex.jawT = 0.25; } return; }
  if (Rex.st === 'bite') { Rex.v = Math.max(0, Rex.v - 18 * dt); if (Rex.t > 1.7) { Rex.st = Rex.bites >= 3 ? 'leave' : 'chase'; Rex.t = 0; Rex.jawT = 0.25; if (Rex.st === 'leave') { UI.toast('It has had enough of you', 'info'); Rex.leave(false); } } Rex.move(dt); return; }
  if (Rex.st === 'leave') {
    const A = Rex.s, hx = A.cx - Rex.x, hz = A.cz - Rex.z, home = Math.hypot(hx, hz) > 20 ? Math.atan2(hx, hz) : Math.atan2(-dx, -dz); Rex.yawR = clamp(angDiff(Rex.yaw, home), -1, 1) * 1.2;
    Rex.yaw += Rex.yawR * dt; Rex.v += (6 - Rex.v) * Math.min(1, dt * 1.5); Rex.move(dt);
    if (Rex.t > 9 || (dist > 320 && Rex.t > 3)) { Rex.st = 'off'; Rex.g.visible = false; Rex.cool = REX.COOL; Rex.v = 0; }
    return;
  }
  /* chasing: aim where the prey is going; full speed only when it is ahead; it cannot turn tight at speed */
  Rex.chaseT += dt;
  const lead = clamp(dist / 30, 0, 1) * 0.7, tx = P.x + P.vx * lead, tz = P.z + P.vz * lead, want = Math.atan2(tx - Rex.x, tz - Rex.z), err = angDiff(Rex.yaw, want);
  const turnMax = lerp(REX.TURN[0], REX.TURN[1], clamp(Rex.v / 18, 0, 1));
  Rex.yawR = clamp(err * 3, -turnMax, turnMax); Rex.yaw += Rex.yawR * dt;
  let vmax = P.foot ? REX.VFOOT : REX.VCAR; if (Rex.chaseT < 25 && dist > 140) vmax *= 1.18;   /* it does not let you get away too easily at first */
  vmax *= lerp(1, 0.45, clamp((Math.abs(err) - 0.5) / 1.2, 0, 1));
  Rex.v += clamp(vmax - Rex.v, -14 * dt, REX.ACC * dt);
  Rex.move(dt);
  /* footfalls */
  Rex.thumpT -= dt; if (Rex.thumpT <= 0) { Rex.thumpT = clamp(2.6 / Math.max(2, Rex.v), 0.32, 1.2); const k = clamp(1 - dist / 260, 0, 1); Rex.thump(k); if (dist < 90) Cam.shake = Math.max(Cam.shake, 0.4 + 1.4 * k * k); }
  Rex.jawT = dist < 22 ? 0.8 : 0.25;
  /* the mirror */
  if (!Rex.mir && !P.foot && Cam.view === 0 && dist < 32) { const fwd = Math.sin(car.yaw) * (Rex.x - car.x) + Math.cos(car.yaw) * (Rex.z - car.z); if (fwd < -4) { Rex.mir = true; UI.toast('Objects in the mirror are closer than they appear', 'bad'); } }
  /* contact: the jaws reach the prey, or the prey runs into its body */
  const hx = Rex.x + sy * 5.2 * REX.SC, hz = Rex.z + cy * 5.2 * REX.SC, dh = Math.hypot(P.x - hx, P.z - hz);
  if (dh < REX.BITE || dist < 2.8) Rex.bite(P, dist);
  /* far enough away for long enough, or it is just tired */
  Rex.farT = dist > REX.LOSE ? Rex.farT + dt : Math.max(0, Rex.farT - dt * 2);
  if (Rex.farT > REX.LOSE_T || Rex.chaseT > REX.MAXT) { Rex.leave(true); return; }
  if (car.wrecked > 0 && !P.foot) { UI.toast('It sniffs the wreck and loses interest', 'info'); Rex.leave(false); }
};
/* walking: over the ground, never into the sea (it stops at the water's edge and roars) */
Rex.move = function (dt) {
  const nx = Rex.x + Math.sin(Rex.yaw) * Rex.v * dt, nz = Rex.z + Math.cos(Rex.yaw) * Rex.v * dt;
  if (terrainHeight(nx + Math.sin(Rex.yaw) * 4, nz + Math.cos(Rex.yaw) * 4) < 0.4) { Rex.v = 0; Rex.stuckT += dt; if (Rex.st === 'chase' && Rex.stuckT > 2.5) { UI.toast('It will not follow you into the water', 'info'); Rex.leave(true); } return; }
  Rex.stuckT = Math.max(0, Rex.stuckT - dt); Rex.x = nx; Rex.z = nz;
};
Rex.bite = function (P, dist) {
  const S = Rex.S(), sy = Math.sin(Rex.yaw), cy = Math.cos(Rex.yaw); Rex.st = 'bite'; Rex.t = 0; Rex.jawT = 1; Rex.bites++; S.bit++; writeSave();
  Rex.roar(0.7); Cam.shake = Math.max(Cam.shake, 2.6);
  if (P.foot) { Foot.knock({ vx: sy * 9, vz: cy * 9 }, 'rex'); if (!devOn('god')) Vit.hurt(32, 'Bitten by a T. rex'); Rex.bites = 3; return; }
  const c = car, side = (Math.random() < 0.5 ? -1 : 1);
  c.vx += sy * 11 + cy * side * 4; c.vz += cy * 11 - sy * side * 4; c.vy = Math.max(c.vy, 6.5); c.air = true; c.w += side * 2.6;
  if (!devOn('god')) { const hp = c.health; c.health -= 20; Dmg.hit(c, 14, hp - c.health); }
  Snd.crash(14); sparks(c.x, c.y + 0.8, c.z, 18, 5); App.dmg = Math.min(1, App.dmg + 0.4);
  UI.toast(Rex.bites >= 3 ? 'Bitten again… it seems to be bored of you' : Rex.bites === 1 ? 'It has the car in its jaws!' : 'Bitten!', 'bad');
};
Rex.hud = function () {
  const e = Rex.el; if (!e) return; const on = Rex.st === 'chase' || Rex.st === 'roar' || Rex.st === 'bite'; if (!on) { if (!e.hidden) e.hidden = true; return; }
  const d = Math.hypot(_rxP.x - Rex.x, _rxP.z - Rex.z), far = Rex.farT > 0 ? ' · losing it ' + Math.max(0, Math.ceil(REX.LOSE_T - Rex.farT)) : '';
  const txt = 'T. rex <b>' + Math.round(d) + ' m</b>' + far; if (e._t !== txt) { e._t = txt; e.innerHTML = txt; } e.hidden = false; e.classList.toggle('near', d < 45);
};
Rex.S();   /* read the record in now, so a save written before it is ever touched keeps it */
