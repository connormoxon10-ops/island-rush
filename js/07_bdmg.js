/* ================= BUILDING DAMAGE =================
   Buildings show where they were hit. A car that hits a wall leaves a mark sized by the impact: a scuff and hairline cracks for a knock, a
   spider-web of cracks round a crushed patch for a proper crash, and at high speed a hole punched into the facade with the render and brick
   blown out, concrete chunks bouncing off the pavement and a cloud of dust. Hit the same spot again and the mark grows rather than stacking.
   An aircraft that flies into a building blasts a scorched crater where it struck and leaves the facade burning and smoking for a while; a
   car that explodes against a wall blackens it. The marks are world decals (thin textured planes a few centimetres off the face, drawn over
   the wall with a depth offset) and stay while you are in the area; the rubble stays on the ground where it fell. */
const BDmg = { g: null, mats: null, marks: [], deb: [], fires: [], grp: null, MAXM: 90, MAXD: 140 };
const _bdN = new THREE.Vector3(), _bdP = new THREE.Vector3();

/* ---------- textures, drawn once on canvases ---------- */
function bdTex(kind, seed) {
  const S = 256, cv = mkCanvas(S, S), x = cv.getContext('2d'); let s = seed * 9301 + 49297; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const c = S / 2;
  const crack = (x0, y0, ang, len, w, depth) => {   /* a jagged crack that forks */
    x.strokeStyle = 'rgba(18,14,12,0.92)'; x.lineCap = 'round'; let px = x0, py = y0, a = ang;
    for (let k = 0; k < 12 && len > 2; k++) { const st = len / (12 - k) * (0.7 + r() * 0.6); a += (r() - 0.5) * 0.9; const nx = px + Math.cos(a) * st, ny = py + Math.sin(a) * st; x.lineWidth = Math.max(0.6, w * (1 - k / 12)); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; len -= st;
      if (depth > 0 && r() < 0.28) crack(px, py, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.6, w * 0.6, depth - 1); }
  };
  if (kind === 'scorch') {
    for (let k = 0; k < 26; k++) { const rr = S * (0.12 + r() * 0.3), ox = c + (r() - 0.5) * S * 0.36, oy = c + (r() - 0.5) * S * 0.36, gr = x.createRadialGradient(ox, oy, 0, ox, oy, rr); gr.addColorStop(0, 'rgba(8,7,6,0.5)'); gr.addColorStop(1, 'rgba(8,7,6,0)'); x.fillStyle = gr; x.fillRect(0, 0, S, S); }
    /* soot streaks running upwards, where the smoke went */
    for (let k = 0; k < 14; k++) { const ox = c + (r() - 0.5) * S * 0.5, w = 6 + r() * 18, gr = x.createLinearGradient(0, c, 0, 0); gr.addColorStop(0, 'rgba(10,9,8,0.45)'); gr.addColorStop(1, 'rgba(10,9,8,0)'); x.fillStyle = gr; x.fillRect(ox - w / 2, 0, w, c); }
    const e = x.getImageData(0, 0, S, S), d = e.data; for (let i = 0; i < d.length; i += 4) { const dx = (i / 4) % S - c, dy = Math.floor(i / 4 / S) - c, rad = Math.hypot(dx, dy) / c; d[i + 3] = Math.min(255, d[i + 3] * (0.7 + r() * 0.5)) * Math.max(0, 1 - Math.pow(rad, 3)); }
    x.putImageData(e, 0, 0);
  } else {
    const hole = kind === 'hole', R = S * (hole ? 0.2 : 0.11);
    /* the crushed patch: render knocked off, lighter and grainy; a hole shows the dark inside with broken edges */
    const pts = []; for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, rr = R * (0.7 + r() * 0.55); pts.push([c + Math.cos(a) * rr, c + Math.sin(a) * rr]); }
    x.fillStyle = 'rgba(150,142,132,0.92)'; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0] * 1.0 + (p[0] - c) * 0.35, p[1] + (p[1] - c) * 0.35) : x.moveTo(p[0] + (p[0] - c) * 0.35, p[1] + (p[1] - c) * 0.35))); x.closePath(); x.fill();
    for (let k = 0; k < 600; k++) { const a = r() * TAU, rr = R * 1.35 * Math.sqrt(r()), v = 90 + r() * 90; x.fillStyle = 'rgba(' + v + ',' + (v - 6) + ',' + (v - 14) + ',' + (0.4 + r() * 0.5) + ')'; x.fillRect(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 1 + r() * 3, 1 + r() * 3); }
    if (hole) {
      x.fillStyle = 'rgba(16,13,11,0.98)'; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill();
      /* exposed brick and a bent steel bar or two at the edge */
      for (let k = 0; k < 40; k++) { const a = r() * TAU, rr = R * (0.95 + r() * 0.3); x.fillStyle = r() < 0.5 ? 'rgba(140,70,52,0.95)' : 'rgba(110,104,98,0.95)'; x.fillRect(c + Math.cos(a) * rr - 4, c + Math.sin(a) * rr - 2, 8 + r() * 5, 4 + r() * 2); }
      x.strokeStyle = 'rgba(70,62,58,1)'; x.lineWidth = 2.5; for (let k = 0; k < 3; k++) { const a = r() * TAU; x.beginPath(); x.moveTo(c + Math.cos(a) * R * 1.1, c + Math.sin(a) * R * 1.1); x.quadraticCurveTo(c + Math.cos(a + 0.3) * R * 0.6, c + Math.sin(a + 0.3) * R * 0.6, c + Math.cos(a + 0.5) * R * 0.35, c + Math.sin(a + 0.5) * R * 0.4); x.stroke(); }
      const gr = x.createRadialGradient(c, c, R * 0.2, c, c, R * 1.2); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, S, S);
    }
    const n = hole ? 13 : 8 + Math.floor(r() * 4); for (let k = 0; k < n; k++) { const a = k / n * TAU + r() * 0.4; crack(c + Math.cos(a) * R * 0.8, c + Math.sin(a) * R * 0.8, a, S * (0.22 + r() * 0.24), hole ? 3.2 : 2.4, 2); }
    /* a faint ring of grime round it so the edge melts into the wall */
    const gr = x.createRadialGradient(c, c, R, c, c, S * 0.48); gr.addColorStop(0, 'rgba(40,34,30,0.22)'); gr.addColorStop(1, 'rgba(40,34,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
BDmg.res = function () {
  if (BDmg.g) return;
  BDmg.grp = new THREE.Group(); BDmg.grp.name = 'bdmg'; scene.add(BDmg.grp);
  BDmg.g = { dec: new THREE.PlaneGeometry(1, 1), box: new THREE.BoxGeometry(1, 1, 1) };
  const mk = (map) => new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  BDmg.mats = { crack: [mk(bdTex('crack', 3)), mk(bdTex('crack', 11))], hole: [mk(bdTex('hole', 5)), mk(bdTex('hole', 17))], scorch: [mk(bdTex('scorch', 7)), mk(bdTex('scorch', 23))],
    rub: [0x8a847c, 0x76706a, 0x86503e, 0x9c968c, 0x5e5a56].map((h) => new THREE.MeshStandardMaterial({ color: h, roughness: 0.95 })) };
};

/* ---------- where on a box: the face nearest the point, its outward normal, and the face's extents ---------- */
/* o = [x0, z0, x1, z1, yt, yb, rise, axis, arch] (04_solids.js). Returns 0 = -x, 1 = +x, 2 = -z, 3 = +z, 4 = roof */
BDmg.face = function (o, x, y, z, out) {
  const d = [Math.abs(x - o[0]), Math.abs(o[2] - x), Math.abs(z - o[1]), Math.abs(o[3] - z), o[6] > 0 ? 1e9 : Math.abs(o[4] - y)];
  let f = 0; for (let k = 1; k < 5; k++) if (d[k] < d[f]) f = k;
  out.f = f; out.nx = f === 0 ? -1 : f === 1 ? 1 : 0; out.nz = f === 2 ? -1 : f === 3 ? 1 : 0; out.ny = f === 4 ? 1 : 0; return out;
};
const _bdF = { f: 0, nx: 0, ny: 0, nz: 0 };

/* a mark on box o at (x, y, z), size sev 0..1; kind 'crack' | 'hole' | 'scorch' (the hole is chosen from sev when kind is not given) */
BDmg.mark = function (o, x, y, z, sev, kind) {
  if (!o || !(sev > 0)) return null; BDmg.res();
  const F = BDmg.face(o, x, y, z, _bdF), yb = o[5], yt = o[4];
  kind = kind || (sev > 0.62 ? 'hole' : 'crack');
  let size = kind === 'scorch' ? 3 + sev * 7 : 0.9 + sev * 3.4;
  /* the face it sits on, and the point clamped onto it */
  const fw = F.f < 2 ? o[3] - o[1] : F.f < 4 ? o[2] - o[0] : Math.min(o[2] - o[0], o[3] - o[1]), fh = F.f < 4 ? yt - yb : 1e9; size = Math.min(size, fw * 1.05, fh * 1.05);
  if (size < 0.4) return null;
  const h = size / 2 * 0.9;
  let px = F.f === 0 ? o[0] : F.f === 1 ? o[2] : clamp(x, o[0] + h, o[2] - h), pz = F.f === 2 ? o[1] : F.f === 3 ? o[3] : clamp(z, o[1] + h, o[3] - h), py = F.f === 4 ? yt : clamp(y, yb + Math.min(h, (yt - yb) / 2), yt - Math.min(h, (yt - yb) / 2));
  if (F.f < 2) pz = clamp(z, o[1] + h, o[3] - h); if (F.f === 2 || F.f === 3) px = clamp(x, o[0] + h, o[2] - h);
  if (F.f === 4) { px = clamp(x, o[0] + h, o[2] - h); pz = clamp(z, o[1] + h, o[3] - h); }
  /* the same spot again: grow the old mark (and upgrade a crack to a hole) instead of stacking another on top */
  for (const m of BDmg.marks) if (m.o === o && m.f === F.f && m.kind !== 'scorch' && kind !== 'scorch' && Math.hypot(m.x - px, m.y - py, m.z - pz) < m.size * 0.5) {
    m.size = Math.min(Math.max(fw, 1) * 1.05, m.size + size * 0.35, 6); m.mesh.scale.set(m.size, m.size, 1);
    if (kind === 'hole' && m.kind === 'crack') { m.kind = 'hole'; m.mesh.material = BDmg.mats.hole[m.v]; }
    return m;
  }
  const v = (BDmg.marks.length + Math.floor(px * 7 + pz * 3)) & 1, mesh = new THREE.Mesh(BDmg.g.dec, BDmg.mats[kind][v]);
  _bdN.set(F.nx, F.ny, F.nz); mesh.position.set(px + F.nx * 0.03, py + F.ny * 0.03, pz + F.nz * 0.03); _bdP.copy(mesh.position).add(_bdN); mesh.lookAt(_bdP);
  mesh.rotateZ(((px * 13.7 + pz * 7.1) % TAU)); mesh.scale.set(size, size, 1); mesh.renderOrder = 2; mesh.receiveShadow = true; BDmg.grp.add(mesh);
  const m = { o, f: F.f, x: px, y: py, z: pz, size, kind, v, mesh }; BDmg.marks.push(m);
  while (BDmg.marks.length > BDmg.MAXM) BDmg.drop(BDmg.marks.shift());
  return m;
};
BDmg.drop = function (m) { BDmg.grp.remove(m.mesh); };

/* ---------- debris and dust ---------- */
BDmg.burst = function (x, y, z, nx, ny, nz, n, power, vx, vz) {
  BDmg.res();
  for (let i = 0; i < n; i++) {
    const s = 0.06 + Math.random() * Math.random() * 0.32, mesh = new THREE.Mesh(BDmg.g.box, BDmg.mats.rub[(Math.random() * 5) | 0]); mesh.scale.set(s * (0.7 + Math.random() * 0.8), s * (0.5 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.8));
    mesh.position.set(x + (Math.random() - 0.5) * 0.8, y + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8); mesh.castShadow = s > 0.2; BDmg.grp.add(mesh);
    const sp = power * (0.3 + Math.random() * 0.8);
    BDmg.deb.push({ mesh, vx: nx * sp + (Math.random() - 0.5) * power * 0.6 + (vx || 0) * 0.15, vy: ny * sp + Math.random() * power * 0.5, vz: nz * sp + (Math.random() - 0.5) * power * 0.6 + (vz || 0) * 0.15,
      wx: (Math.random() - 0.5) * 12, wy: (Math.random() - 0.5) * 12, wz: (Math.random() - 0.5) * 12, rest: false, s });
  }
  while (BDmg.deb.length > BDmg.MAXD) { const d = BDmg.deb.shift(); BDmg.grp.remove(d.mesh); }
  for (let i = 0; i < Math.min(30, 6 + n); i++) emit(Part.smoke, x + (Math.random() - 0.5) * 1.5, y + (Math.random() - 0.5) * 1.2, z + (Math.random() - 0.5) * 1.5, nx * 2 + (Math.random() - 0.5) * 2.5, 0.4 + Math.random() * 1.6, nz * 2 + (Math.random() - 0.5) * 2.5, 2.2 + Math.random() * 2, 1.2 + Math.random(), 2.6, 0.62, 0.58, 0.52, 0.42, -0.08);
};

/* a car hit box o: c.hitX/Z is where on the wall, v the closing speed (m/s) */
BDmg.carHit = function (c, o, v) {
  if (!o || o[4] - o[5] < 2.4 || v < 4.5) return;   /* low walls, kerbs, benches: nothing to mark */
  const sev = clamp((v - 4.5) / 22, 0.04, 1), y = Math.max(o[5] + 0.3, c.y + 0.55), x = c.hitX, z = c.hitZ;
  if (Ruin.hit(o, Ruin.carDmg(v), c.vx, c.vz, { kmh: v * 3.6 })) return;   /* hard enough and it comes down (07_ruin.js) */
  const m = BDmg.mark(o, x, y, z, sev); if (!m) return;
  const F = _bdF; if (v > 7) BDmg.burst(m.x + F.nx * 0.3, m.y, m.z + F.nz * 0.3, F.nx, 0.25, F.nz, Math.round(3 + sev * 22), 2 + sev * 6, c.vx, c.vz);
};
/* an aircraft hit box o at (x, y, z) going sp m/s: a scorched crater, a lot of rubble and a fire that burns for a while */
BDmg.planeHit = function (o, x, y, z, sp, burn) {
  if (!o) return; const sev = clamp(sp / 55, 0.35, 1);
  const m = BDmg.mark(o, x, y, z, 1, 'hole'); BDmg.mark(o, x, y + 0.6, z, sev, 'scorch'); if (!m) return;
  if (m.size < 4.5) { m.size = Math.min(4.5 + sev * 2, m.size * 2); m.mesh.scale.set(m.size, m.size, 1); }
  const F = _bdF; BDmg.burst(m.x + F.nx * 0.5, m.y, m.z + F.nz * 0.5, F.nx, 0.4 + F.ny, F.nz, Math.round(20 + sev * 30), 6 + sev * 9);
  if (burn) { BDmg.fires.push({ x: m.x + F.nx * 0.4, y: m.y, z: m.z + F.nz * 0.4, nx: F.nx, nz: F.nz, t: 0, life: 40 + sev * 30, r: 1 + sev * 1.6 }); if (BDmg.fires.length > 6) BDmg.fires.shift(); }
  Ruin.hit(o, Ruin.planeDmg(sp), (o[0] + o[2]) / 2 - x, (o[1] + o[3]) / 2 - z, { air: true });   /* most buildings do not survive an aircraft (07_ruin.js) */
};
/* something blew up at (x, y, z): blacken any wall within r */
BDmg.scorchNear = function (x, y, z, r) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const ch = Chunks.get(cx + dx, cz + dz); if (!ch) continue;
    for (const o of ch.cols.b) { if (o[4] - o[5] < 2.4 || y > o[4] + 1 || y < o[5] - 1) continue; const qx = clamp(x, o[0], o[2]), qz = clamp(z, o[1], o[3]), d = Math.hypot(qx - x, qz - z); if (d < r) BDmg.mark(o, qx, y + 0.8, qz, 1 - d / r * 0.6, 'scorch'); }
  }
};

/* ---------- every frame ---------- */
BDmg.update = function (dt) {
  if (!BDmg.g) return; const px = Pl.x, pz = Pl.z;
  for (const d of BDmg.deb) {
    if (d.rest) continue; const p = d.mesh.position; d.vy -= 9.8 * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt; d.mesh.rotation.x += d.wx * dt; d.mesh.rotation.y += d.wy * dt; d.mesh.rotation.z += d.wz * dt;
    const gy = terrainHeight(p.x, p.z) + 0.1 + d.s * 0.3;   /* (not groundAt: that moves the shared nearest-road state the car reads) */
    if (p.y < gy) { p.y = gy; if (d.vy < -1.5) { d.vy *= -0.3; d.vx *= 0.55; d.vz *= 0.55; d.wx *= 0.5; d.wy *= 0.5; d.wz *= 0.5; } else { d.rest = true; d.mesh.rotation.x = Math.round(d.mesh.rotation.x / (Math.PI / 2)) * Math.PI / 2; d.mesh.rotation.z = Math.round(d.mesh.rotation.z / (Math.PI / 2)) * Math.PI / 2; } }
  }
  for (let i = BDmg.fires.length - 1; i >= 0; i--) {
    const f = BDmg.fires[i]; f.t += dt; if (f.t > f.life) { BDmg.fires.splice(i, 1); continue; }
    if (Math.hypot(f.x - px, f.z - pz) > 900) continue;
    const k = 1 - Math.max(0, (f.t - f.life * 0.6) / (f.life * 0.4)), n = Math.random() < dt * 60 * k ? 2 : 0;
    for (let j = 0; j < n; j++) emit(Part.fire, f.x + (Math.random() - 0.5) * f.r * 1.4, f.y - f.r * 0.4 + Math.random() * f.r * 0.6, f.z + (Math.random() - 0.5) * f.r * 1.4, f.nx * 0.6 + (Math.random() - 0.5), 1.6 + Math.random() * 2.2, f.nz * 0.6 + (Math.random() - 0.5), 0.5 + Math.random() * 0.5, 0.9 * f.r + Math.random() * 0.6, 0.6, 1.0, 0.45 + Math.random() * 0.2, 0.12, 0.85, -0.6);
    if (Math.random() < dt * 14 * k) emit(Part.smoke, f.x + f.nx * 0.8, f.y + f.r * 0.5, f.z + f.nz * 0.8, f.nx * 1.2 + (Math.random() - 0.5), 2.5 + Math.random() * 2, f.nz * 1.2 + (Math.random() - 0.5), 4 + Math.random() * 3, 1.6 * f.r, 3.5, 0.08, 0.08, 0.08, 0.6 * k, -0.5);
  }
  /* forget what is far behind you (it is drawn again only if you come back and hit it again) */
  if ((BDmg.tick = (BDmg.tick || 0) + 1) % 60 === 0) {
    for (let i = BDmg.marks.length - 1; i >= 0; i--) { const m = BDmg.marks[i]; if (Math.hypot(m.x - px, m.z - pz) > 1400) { BDmg.drop(m); BDmg.marks.splice(i, 1); } }
    for (let i = BDmg.deb.length - 1; i >= 0; i--) { const d = BDmg.deb[i], p = d.mesh.position; if (Math.hypot(p.x - px, p.z - pz) > 900) { BDmg.grp.remove(d.mesh); BDmg.deb.splice(i, 1); } }
  }
};
BDmg.clear = function () { if (!BDmg.g) return; for (const m of BDmg.marks) BDmg.drop(m); for (const d of BDmg.deb) BDmg.grp.remove(d.mesh); BDmg.marks.length = 0; BDmg.deb.length = 0; BDmg.fires.length = 0; };
