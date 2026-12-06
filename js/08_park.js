/* ================= SOLANA FUN PARK: a theme park on Isla Solana =================
   On the flat ground outside Solana City (picked when the world is made: no roads through it, no towns, the ground levelled, nothing growing
   in it), reached by Fun Park Road from the nearest highway. An entrance arch, a fence, food stalls and three rides, each with a beam; E rides
   ($25 a ride):
     THE SOLANA SCREAMER  a steel roller coaster about 700 m long: out of the station, a chain lift up a 44 m hill, a near-vertical drop at about
                          100 km/h, a vertical loop, a camel hump that lifts you out of your seat, a banked turn and the brakes. You ride in the
                          front seat: the view banks and goes upside down with the track, the riders behind throw their arms up on the drops,
                          and the HUD shows the speed and the g-force you feel. The physics are real: gravity along the track, rolling friction,
                          air drag, a chain on the lift and the brakes in the station.
     THE BIG WHEEL        a 42 m Ferris wheel: one slow turn in a gondola with the whole island below you
     THE DROP             a 60 m drop tower: hauled to the top, a moment to look at the view, then free fall and the magnets
   The coaster's track frame is a parallel-transported up vector (so the loop turns you over naturally), corrected round the circuit, with banking
   added in the turns for the speed the train will have there. The supports, the stations, the wheel and the tower are solid. */
const PARK = { U0: -130, U1: 130, V0: -100, V1: 100, FEE: 25, G: 9.81 };
const Park = { s: null, built: false, near: null, ride: null, beams: [], road: null, t: 0 };
const _pkq = new THREE.Quaternion(), _pkv = new THREE.Vector3(), _pkw = new THREE.Vector3(), _pku = new THREE.Vector3(), _pkm = new THREE.Matrix4(), _pkg = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false };

/* ---------- where: flat dry ground on Isla Solana near Solana City, clear of towns and roads ---------- */
Park.test = function (cx, cz) {
  let lo = 1e9, hi = -1e9, sum = 0, n = 0;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) {
    const x = cx + PARK.U0 - 25 + (PARK.U1 - PARK.U0 + 50) * i / 8, z = cz + PARK.V0 - 25 + (PARK.V1 - PARK.V0 + 50) * j / 6;
    if (isleOf(x, z) !== 2) return null; const h = terrainNoRoad(x, z); if (h < 4) return null; lo = Math.min(lo, h); hi = Math.max(hi, h); sum += h; n++;
  }
  if (hi - lo > 16) return null;
  for (const T of towns) if (Math.hypot(T.cx - cx, T.cz - cz) < T.R2 + 175) return null;
  return { H0: sum / n, range: hi - lo };
};
Park.pick = function () {
  Park.s = null; const C = towns.find((T) => T.isle === 2 && T.name === 'Solana City') || towns.find((T) => T.isle === 2); if (!C) return; let best = null;
  for (let gx = -1500; gx <= 1500; gx += 60) for (let gz = -1500; gz <= 1500; gz += 60) {
    const cx = C.cx + gx, cz = C.cz + gz, d = Math.hypot(gx, gz); if (d < 300) continue; const r = Park.test(cx, cz); if (!r) continue;
    const sc = r.range + d / 90; if (best && sc >= best.sc) continue;
    /* no road through it */
    let clear = true; for (const rd of roads) { if (rd.isle !== 2) continue; for (const p of rd.pts) if (p.x > cx + PARK.U0 - 30 && p.x < cx + PARK.U1 + 30 && p.z > cz + PARK.V0 - 30 && p.z < cz + PARK.V1 + 30) { clear = false; break; } if (!clear) break; }
    if (clear) best = { cx, cz, r, sc };
  }
  if (!best) return;
  Park.s = { cx: best.cx, cz: best.cz, H0: Math.max(5, best.r.H0), x0: best.cx + PARK.U0, x1: best.cx + PARK.U1, z0: best.cz + PARK.V0, z1: best.cz + PARK.V1, town: C.name };
};
/* the ground: levelled to the park's height, blending out over 60 m */
Park.flat = function (x, z, h) {
  const A = Park.s; if (!A) return h; const dx = Math.max(A.x0 - x, 0, x - A.x1), dz = Math.max(A.z0 - z, 0, z - A.z1); if (dx > 60 || dz > 60) return h;
  const d = Math.hypot(dx, dz); return d >= 60 ? h : h + (A.H0 - h) * (1 - sstep(4, 60, d));
};
Park.clear = function (x, z, pad) { const A = Park.s; return !!A && x > A.x0 - (pad || 0) && x < A.x1 + (pad || 0) && z > A.z0 - (pad || 0) && z < A.z1 + (pad || 0); };
/* Fun Park Road: from the gate (the side facing the nearest highway) out to it */
Park.spur = function () {
  const A = Park.s; if (!A) return; let best = null, bd = 1e18;
  for (const r of roads) if (r.kind === 'hw' && r.isle === 2 && !r.bridge) for (const p of r.pts) { const d = (p.x - A.cx) ** 2 + (p.z - A.cz) ** 2; if (d < bd) { bd = d; best = p; } }
  if (!best) return;
  /* the gate goes on the side of the park facing that road */
  const dx = best.x - A.cx, dz = best.z - A.cz; let gx, gz, nx, nz; if (Math.abs(dx) * (PARK.V1 - PARK.V0) > Math.abs(dz) * (PARK.U1 - PARK.U0)) { nx = Math.sign(dx); nz = 0; gx = A.cx + nx * (PARK.U1 + 4); gz = A.cz; } else { nx = 0; nz = Math.sign(dz); gx = A.cx; gz = A.cz + nz * (PARK.V1 + 4); }
  A.gate = { x: gx, z: gz, nx, nz };
  const sx = gx + nx * 10, sz = gz + nz * 10, L = Math.hypot(best.x - sx, best.z - sz), n = Math.max(3, Math.round(L / 30)), mid = [{ x: gx, z: gz }, { x: sx, z: sz }];
  for (let i = 1; i < n; i++) { const t = i / n, dev = Math.sin(Math.PI * t) * L * 0.05 * noise2(t * 2.3 + 4.1, 7.7); mid.push({ x: sx + (best.x - sx) * t - (best.z - sz) / L * dev, z: sz + (best.z - sz) * t + (best.x - sx) / L * dev }); }
  mid.push({ x: best.x, z: best.z }); const pts = resample(mid, 30), N = pts.length, h = new Float32Array(N);
  for (let i = 0; i < N; i++) h[i] = terrainNoRoad(pts[i].x, pts[i].z);
  for (let pass = 0; pass < 6; pass++) { const t = Float32Array.from(h); for (let i = 2; i < N - 2; i++) h[i] = (t[i - 2] + 2 * t[i - 1] + 3 * t[i] + 2 * t[i + 1] + t[i + 2]) / 9; }
  h[0] = A.H0 + 0.07; h[N - 1] = best.h; for (let pass = 0; pass < 3; pass++) { for (let i = 1; i < N - 1; i++) h[i] = clamp(h[i], h[i - 1] - 2.2, h[i - 1] + 2.2); for (let i = N - 2; i > 0; i--) h[i] = clamp(h[i], h[i + 1] - 2.2, h[i + 1] + 2.2); }
  for (let i = 0; i < N; i++) pts[i].h = Math.max(h[i], 2.4); pts[0].h = A.H0 + 0.07; pts[N - 1].h = best.h;
  Park.road = addRoad('hw', pts, 6, { name: 'Fun Park Road', spur: true, isle: 2 });
};
/* park coordinates (u along x, v along z, y above the park's ground) to the world */
const pkW = (u, y, v, o) => { const A = Park.s; o.x = A.cx + u; o.y = A.H0 + y; o.z = A.cz + v; return o; };

/* ---------- the coaster's track ---------- */
/* a vertical loop entered heading -x at (cx, y0): the radius runs from rb at the bottom to rt at the top, drifting sideways from z0 to z1 so it
   clears itself */
function pkLoop(cx, y0, z0, z1, rb, rt) { const out = [], n = 14, C = y0 + rb; for (let i = 0; i <= n; i++) { const th = i / n * TAU, r = rt + (rb - rt) * (1 + Math.cos(th)) / 2; out.push([cx - Math.sin(th) * r, C - Math.cos(th) * r, z0 + (z1 - z0) * i / n]); } out.push([cx - 20, y0, z1 - 0.9]); return out; }
const PK_TRACK = [
  [-40, 3, 10], [-10, 3, 10], [20, 3, 10],                                   /* the station */
  [38, 7, 10], [62, 24, 10], [84, 40.5, 10], [94, 44, 10], [102, 42, 9],     /* the chain lift to the crest */
  [110, 30, 6], [117, 13, 0], [122, 6, -14], [117, 4.5, -34], [99, 4.5, -49], /* the drop, and a turn at the bottom */
  [86, 6.6, -56.5], ...pkLoop(60, 6, -57.5, -66.5, 20, 8),   /* the loop: a teardrop, wide at the bottom and tight at the top, as real ones are */
  [26, 7.5, -69], [8, 14, -70], [-8, 8.5, -71], [-24, 5.5, -72.5],    /* the camel hump */
  [-40, 6, -76], [-64, 9, -72], [-82, 11, -55], [-88, 11, -32], [-82, 9, -12], [-68, 5, 3], [-55, 3.2, 9.5]   /* the banked turn home */
];
Park.track = function () {
  if (Park.T) return Park.T; const A = Park.s, pts = PK_TRACK.map(([u, y, v]) => new THREE.Vector3(A.cx + u, A.H0 + y, A.cz + v));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5), L = curve.getLength(), N = Math.ceil(L / 0.5), P = [], Tn = [], U = [], B = [];
  for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u % 1); P.push(p); }
  /* ironed: a few metres of smoothing round the circuit takes out the kinks a spline leaves where its control points bunch up, so the forces stay
     those of a real coaster; then the tangents from the smoothed line */
  for (let pass = 0; pass < 40; pass++) { const Q = P.map((p) => p.clone()); for (let i = 0; i < N; i++) { const a = Q[(i - 1 + N) % N], c = Q[(i + 1) % N]; P[i].set((a.x + 2 * Q[i].x + c.x) / 4, (a.y + 2 * Q[i].y + c.y) / 4, (a.z + 2 * Q[i].z + c.z) / 4); } P[N].copy(P[0]); }
  for (let i = 0; i <= N; i++) { const a = P[(i - 1 + N) % N], c = P[(i + 1) % N]; Tn.push(new THREE.Vector3().subVectors(c, a).normalize()); }
  /* parallel transport of "up" round the circuit, then the leftover twist taken out evenly */
  let up = new THREE.Vector3(0, 1, 0); up.sub(Tn[0].clone().multiplyScalar(up.dot(Tn[0]))).normalize(); U.push(up.clone());
  for (let i = 1; i <= N; i++) { _pkq.setFromUnitVectors(Tn[i - 1], Tn[i]); up.applyQuaternion(_pkq); up.sub(Tn[i].clone().multiplyScalar(up.dot(Tn[i]))).normalize(); U.push(up.clone()); }
  const u0 = U[0], uN = U[N], tw = Math.atan2(Tn[0].dot(new THREE.Vector3().crossVectors(uN, u0)), uN.dot(u0));
  for (let i = 0; i <= N; i++) { _pkq.setFromAxisAngle(Tn[i], tw * i / N); U[i].applyQuaternion(_pkq); }
  /* banking: lean into the turns for the speed the train will have there (from the energy left below the crest) */
  const top = A.H0 + 44, bank = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) { const j = Math.min(N, i + 4), k = Math.max(0, i - 4), a = Tn[k], b = Tn[j]; const ha = Math.atan2(a.x, a.z), hb = Math.atan2(b.x, b.z); let dh = hb - ha; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const kap = dh / ((j - k) * 0.5), v2 = Math.max(9, 2 * PARK.G * (top - P[i].y) * 0.92), flat = 1 - Math.abs(Tn[i].y); bank[i] = U[i].y > 0.6 ? clamp(Math.atan(v2 * kap / PARK.G), -1.15, 1.15) * flat : 0; }
  for (let pass = 0; pass < 8; pass++) { const c = Float32Array.from(bank); for (let i = 1; i < N; i++) bank[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4; }
  for (let i = 0; i <= N; i++) { _pkq.setFromAxisAngle(Tn[i], -bank[i]); U[i].applyQuaternion(_pkq); B.push(new THREE.Vector3().crossVectors(Tn[i], U[i]).normalize()); }
  /* the station and the lift, in metres along the track */
  const sAt = (u, v) => { let bi = 0, bd = 1e9; for (let i = 0; i <= N; i++) { const d = (P[i].x - A.cx - u) ** 2 + (P[i].z - A.cz - v) ** 2; if (d < bd) { bd = d; bi = i; } } return bi * 0.5; };
  Park.T = { curve, L: N * 0.5, N, P, Tn, U, B, st0: sAt(-40, 10), st1: sAt(20, 10), lift0: sAt(38, 10), lift1: sAt(94, 10) };
  return Park.T;
};
/* the track frame at s metres along: position, tangent, up, right */
Park.frame = function (s, o) {
  const T = Park.T, L = T.L; s = ((s % L) + L) % L; const f = s / 0.5, i = Math.floor(f), k = f - i, j = Math.min(T.N, i + 1);
  o.p = o.p || new THREE.Vector3(); o.t = o.t || new THREE.Vector3(); o.u = o.u || new THREE.Vector3(); o.b = o.b || new THREE.Vector3();
  o.p.lerpVectors(T.P[i], T.P[j], k); o.t.lerpVectors(T.Tn[i], T.Tn[j], k).normalize(); o.u.lerpVectors(T.U[i], T.U[j], k).normalize(); o.b.lerpVectors(T.B[i], T.B[j], k).normalize(); return o;
};

/* ---------- building it all ---------- */
Park.build = function () {
  if (Park.built || !Park.s) return; Park.built = true; const A = Park.s, g = Park.group = new THREE.Group(); scene.add(g); const T = Park.track(), w = { x: 0, y: 0, z: 0 };
  const gb = new GB(0, 0, false), steel = [0.85, 0.24, 0.18], rail = [0.82, 0.82, 0.86], sup = [0.95, 0.85, 0.3];
  /* the track: two running rails, a spine under them, and a tie every metre; swept along the frames */
  const tube = (off, rad, col, seg) => { const pos = [], idx = []; for (let i = 0; i <= T.N; i++) { const p = T.P[i], u = T.U[i], b = T.B[i];
      for (let k = 0; k < seg; k++) { const a = k / seg * TAU, cx = Math.cos(a) * rad, cy = Math.sin(a) * rad; pos.push(p.x + b.x * (off[0] + cx) + u.x * (off[1] + cy), p.y + b.y * (off[0] + cx) + u.y * (off[1] + cy), p.z + b.z * (off[0] + cx) + u.z * (off[1] + cy)); } }
    for (let i = 0; i < T.N; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b2 = i * seg + (k + 1) % seg, c = a + seg, d = b2 + seg; idx.push(a, c, b2, b2, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(col[0], col[1], col[2]), metalness: 0.6, roughness: 0.35 })); m.castShadow = true; g.add(m); };
  tube([-0.55, 0], 0.07, rail, 6); tube([0.55, 0], 0.07, rail, 6); tube([0, -0.42], 0.17, steel, 8);
  /* ties and supports */
  const sg = new THREE.BufferGeometry(), tp = []; for (let s = 0; s < T.L; s += 1.2) { const F = Park.frame(s, {}); for (const sd of [-1, 1]) { const a = F.p.clone().addScaledVector(F.b, 0.55 * sd), b = F.p.clone().addScaledVector(F.u, -0.42); tp.push(a.x, a.y, a.z, b.x, b.y, b.z); } }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); g.add(new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0x9a2a20 })));
  Park.sups = []; for (let s = 0; s < T.L; s += 7) { const F = Park.frame(s, {}); if (F.u.y < 0.55) continue; const bx = F.p.x - F.u.x * 0.6, by = F.p.y - F.u.y * 0.6, bz = F.p.z - F.u.z * 0.6, gh = A.H0; if (by - gh < 1.2) continue;
    gb.box(bx - 0.28, gh, bz - 0.28, bx + 0.28, by, bz + 0.28, sup[0], sup[1], sup[2]); gb.box(bx - 0.6, gh, bz - 0.6, bx + 0.6, gh + 0.4, bz + 0.6, 0.6, 0.6, 0.62); Park.sups.push([bx, bz, by]); }
  /* the loop's two big legs */
  for (const [u, v] of [[47, -60], [73, -64]]) { pkW(u, 0, v, w); gb.box(w.x - 0.5, A.H0, w.z - 0.5, w.x + 0.5, A.H0 + 18, w.z + 0.5, sup[0], sup[1], sup[2]); Park.sups.push([w.x, w.z, A.H0 + 18]); }
  /* the station: a platform and a roof */
  pkW(-48, 0, 6.5, w); const sx0 = w.x, sz0 = w.z; pkW(28, 0, 13.5, w); const sx1 = w.x, sz1 = w.z;
  gb.box(sx0, A.H0, sz0 + 4.5, sx1, A.H0 + 2.3, sz1 + 3, 0.78, 0.72, 0.64); gb.box(sx0, A.H0 + 7.5, sz0 - 1, sx1, A.H0 + 8, sz1 + 3, 0.95, 0.35, 0.2);
  for (let u = -48; u <= 28; u += 12) for (const v of [5.5, 16.5]) { pkW(u, 0, v, w); gb.box(w.x - 0.2, A.H0, w.z - 0.2, w.x + 0.2, A.H0 + 7.5, w.z + 0.2, 0.9, 0.9, 0.92); }
  Park.station = { x0: sx0, z0: sz0 + 4.5, x1: sx1, z1: sz1 + 3, h: A.H0 + 2.3 };
  /* the fence, with a gap at the gate; the paving */
  const G = A.gate || { x: A.cx, z: A.z1 + 4, nx: 0, nz: 1 };
  for (const [x0, z0, x1, z1] of [[A.x0, A.z0, A.x1, A.z0], [A.x1, A.z0, A.x1, A.z1], [A.x1, A.z1, A.x0, A.z1], [A.x0, A.z1, A.x0, A.z0]]) { const L = Math.hypot(x1 - x0, z1 - z0); for (let d = 0; d < L; d += 3) { const x = x0 + (x1 - x0) * d / L, z = z0 + (z1 - z0) * d / L; if (Math.hypot(x - G.x, z - G.z) < 12) continue; gb.box(x - 0.06, A.H0, z - 0.06, x + 0.06, A.H0 + 1.6, z + 0.06, 0.2, 0.45, 0.35); const xn = x0 + (x1 - x0) * Math.min(L, d + 3) / L, zn = z0 + (z1 - z0) * Math.min(L, d + 3) / L; if (Math.hypot(xn - G.x, zn - G.z) >= 12) gb.box(Math.min(x, xn) - 0.04, A.H0 + 1.3, Math.min(z, zn) - 0.04, Math.max(x, xn) + 0.04, A.H0 + 1.45, Math.max(z, zn) + 0.04, 0.2, 0.45, 0.35); } }
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(PARK.U1 - PARK.U0 - 2, PARK.V1 - PARK.V0 - 2), new THREE.MeshStandardMaterial({ color: 0x9c7f66, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  pave.rotation.x = -Math.PI / 2; pave.position.set(A.cx, A.H0 + 0.05, A.cz); pave.receiveShadow = true; g.add(pave);
  /* the gate: two towers and an arch with the name */
  const gx = G.x, gz = G.z, px = -G.nz, pz = G.nx; for (const sd of [-1, 1]) { const x = gx + px * 8 * sd, z = gz + pz * 8 * sd; gb.box(x - 1.2, A.H0, z - 1.2, x + 1.2, A.H0 + 12, z + 1.2, 0.98, 0.55, 0.2); gb.box(x - 1.5, A.H0 + 12, z - 1.5, x + 1.5, A.H0 + 13.2, z + 1.5, 0.2, 0.7, 0.75); }
  gb.box(Math.min(gx + px * 9, gx - px * 9) - Math.abs(G.nx) * 0.5, A.H0 + 9.5, Math.min(gz + pz * 9, gz - pz * 9) - Math.abs(G.nz) * 0.5, Math.max(gx + px * 9, gx - px * 9) + Math.abs(G.nx) * 0.5, A.H0 + 11.2, Math.max(gz + pz * 9, gz - pz * 9) + Math.abs(G.nz) * 0.5, 0.98, 0.3, 0.45);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const c = cv.getContext('2d'); const gr = c.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#ff2d87'); gr.addColorStop(0.5, '#ffd23a'); gr.addColorStop(1, '#22d6c4'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#fff'; c.strokeStyle = '#5a1030'; c.lineWidth = 10; c.font = '900 104px Arial'; c.textAlign = 'center'; c.strokeText('SOLANA FUN PARK', 512, 118); c.fillText('SOLANA FUN PARK', 512, 118);
  for (const sd of [1, -1]) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); sign.position.set(gx + G.nx * 0.7 * sd, A.H0 + 10.4, gz + G.nz * 0.7 * sd); sign.rotation.y = Math.atan2(G.nx * sd, G.nz * sd); g.add(sign); }
  /* food stalls with striped awnings, along the way in */
  const stall = (u, v, col) => { pkW(u, 0, v, w); gb.box(w.x - 2, A.H0, w.z - 1.5, w.x + 2, A.H0 + 2.2, w.z + 1.5, 0.95, 0.93, 0.88); for (let k = 0; k < 4; k++) { const cc = k % 2 ? [1, 1, 1] : col; gb.box(w.x - 2.3 + k * 1.15, A.H0 + 2.6, w.z - 1.9, w.x - 1.15 + k * 1.15, A.H0 + 2.9, w.z + 1.9, cc[0], cc[1], cc[2]); } Park.stalls.push([w.x, w.z]); };
  Park.stalls = []; stall(-30, 45, [0.9, 0.2, 0.3]); stall(-10, 70, [0.2, 0.6, 0.9]); stall(14, 70, [0.95, 0.7, 0.15]); stall(34, 45, [0.3, 0.75, 0.35]);
  /* the Big Wheel: two rims, spokes, an axle on A-frame legs; the gondolas turn with it and hang level */
  pkW(82, 24, 55, w); const W = Park.wheel = { x: w.x, y: w.y, z: w.z, R: 20, a: 0, cars: [] }; const wg = Park.wheelG = new THREE.Group(); wg.position.set(W.x, W.y, W.z); g.add(wg);
  const wmat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 0.4, roughness: 0.4 });
  for (const sd of [-1.4, 1.4]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(W.R, 0.22, 6, 64), wmat); rim.position.z = 0; rim.position.x = sd; rim.rotation.y = Math.PI / 2; wg.add(rim); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, sp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, W.R, 5), wmat); sp.position.set(0, Math.sin(a) * W.R / 2, Math.cos(a) * W.R / 2); sp.rotation.x = -a + Math.PI / 2; wg.add(sp); }
  const gcol = [0xff2d87, 0xffd23a, 0x22d6c4, 0x7a5cff];
  for (let k = 0; k < 16; k++) { const car = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.9, 2.2), new THREE.MeshStandardMaterial({ color: gcol[k % 4], roughness: 0.5 })); g.add(car); W.cars.push(car); }
  for (const sd of [-1, 1]) for (const fz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 26, 6), new THREE.MeshStandardMaterial({ color: 0x3a5a8a, metalness: 0.5 })); leg.position.set(W.x + sd * 2.4, W.y - 12, W.z + fz * 6); leg.rotation.x = fz * 0.24; g.add(leg); }
  pkW(82, 0, 55, w); gb.box(w.x - 4, A.H0, w.z - 9, w.x + 4, A.H0 + 1.2, w.z + 9, 0.35, 0.4, 0.5);
  /* the Drop: a lattice tower and a ring of seats that rides up and down it */
  pkW(-82, 0, 55, w); const D = Park.drop = { x: w.x, z: w.z, H: 60, y: A.H0 + 2 }; gb.box(w.x - 1.3, A.H0, w.z - 1.3, w.x + 1.3, A.H0 + D.H, w.z + 1.3, 0.25, 0.3, 0.38); gb.box(w.x - 2, A.H0 + D.H, w.z - 2, w.x + 2, A.H0 + D.H + 3, w.z + 2, 1, 0.2, 0.3);
  gb.box(w.x - 5, A.H0, w.z - 5, w.x + 5, A.H0 + 0.8, w.z + 5, 0.55, 0.55, 0.6);
  const ring = Park.dropRing = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.4, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd23a, side: THREE.DoubleSide, metalness: 0.3 })); ring.position.set(D.x, D.y, D.z); g.add(ring);
  const mesh = gb.mesh(MAT.prop, true, true); mesh.frustumCulled = false; g.add(mesh);
  /* the coaster train: four cars of two rows */
  Park.train = []; const tc = [0xff2d87, 0xffd23a, 0x22d6c4, 0xff7a2f];
  for (let k = 0; k < 4; k++) { const cg = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 2.3), new THREE.MeshStandardMaterial({ color: tc[k], metalness: 0.35, roughness: 0.35 })); body.position.y = 0.35; cg.add(body);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x222222 })); bar.position.set(0, 1.05, 0.35); cg.add(bar); g.add(cg); Park.train.push(cg); }
  /* riders in the cars behind you, to throw their arms up */
  Park.riders = []; for (let k = 0; k < 3; k++) { const hu = Human.make(pedSpec(pedRandomLook(), 7 + k)); hu.root.rotation.order = 'YXZ'; g.add(hu.root); Park.riders.push(hu); }
  /* the ride beams */
  const beam = (x, z, col, kind, name) => { const b = makeBeam(col, 2.2, 30); b.position.set(x, A.H0 + 15, z); g.add(b); Park.beams.push({ x, z, kind, name, b }); };
  pkW(-20, 0, 19, w); beam(w.x, w.z, '#ff2d87', 'coaster', 'The Solana Screamer'); pkW(82, 0, 68, w); beam(w.x, w.z, '#ffd23a', 'wheel', 'The Big Wheel'); pkW(-82, 0, 64, w); beam(w.x, w.z, '#22d6c4', 'drop', 'The Drop');
  Park.trainAt(T.st0 + 9);
};
/* the train standing (or running) with its front car at s */
Park.trainAt = function (s) {
  const T = Park.T, F = {}; for (let k = 0; k < 4; k++) { Park.frame(s - k * 2.6, F); const cg = Park.train[k]; _pkm.makeBasis(F.b.clone().negate(), F.u, F.t); cg.quaternion.setFromRotationMatrix(_pkm); cg.position.copy(F.p); }
  /* the riders in cars 2-4: arms up on the drops (when the track falls away under them) */
  for (let k = 0; k < 3; k++) { const hu = Park.riders[k], cg = Park.train[k + 1], b = hu.b; Park.frame(s - (k + 1) * 2.6, F);
    hu.root.quaternion.copy(cg.quaternion); _pkv.set(0, 0.25, -0.2).applyQuaternion(cg.quaternion); hu.root.position.copy(cg.position).add(_pkv); hu.root.scale.setScalar(0.92);
    const up = Park.ride && Park.ride.kind === 'coaster' ? clamp((-F.t.y - 0.15) * 2.5 + (Park.ride.v > 18 ? 0.4 : 0), 0, 1) : 0;
    b.hips.position.set(0, 0.5, 0); b.legL.rotation.set(-1.45, 0, -0.08); b.legR.rotation.set(-1.45, 0, 0.08); b.knL.rotation.set(1.5, 0, 0); b.knR.rotation.set(1.5, 0, 0);
    b.armL.rotation.set(-lerp(0.5, 2.9, up), 0, -lerp(0.1, 0.35, up)); b.armR.rotation.set(-lerp(0.5, 2.9, up), 0, lerp(0.1, 0.35, up)); b.elL.rotation.set(-lerp(1.2, 0.2, up), 0, 0); b.elR.rotation.set(-lerp(1.2, 0.2, up), 0, 0);
    b.head.rotation.set(-0.2 * up, 0, 0); Human.alive(hu, 0.016, App.time, 7 + k); }
  Park.trainS = s;
};

/* ---------- colliders: the supports, the station, the wheel's and the tower's bases, the stalls, the gate ---------- */
Park.cols = function (ch) {
  if (!Park.built) return; const b = ch.cols.b, x0 = ch.x0, z0 = ch.z0, x1 = x0 + CHUNK, z1 = z0 + CHUNK, A = Park.s;
  for (let i = b.length - 1; i >= 0; i--) if (b[i].pk) b.splice(i, 1);
  const add = (ax, az, bx, bz, yt, yb) => { if (bx < x0 || ax > x1 || bz < z0 || az > z1) return; const o = [ax, az, bx, bz, yt, yb, 0, 0, 0]; o.pk = true; b.push(o); };
  for (const [x, z, top] of Park.sups) add(x - 0.4, z - 0.4, x + 0.4, z + 0.4, top, A.H0 - 1);
  const S = Park.station; add(S.x0, S.z0, S.x1, S.z1, S.h, A.H0 - 1);
  const W = Park.wheel; add(W.x - 4, W.z - 9, W.x + 4, W.z + 9, A.H0 + 1.2, A.H0 - 1); const D = Park.drop; add(D.x - 1.4, D.z - 1.4, D.x + 1.4, D.z + 1.4, A.H0 + D.H, A.H0 - 1);
  for (const [x, z] of Park.stalls) add(x - 2, z - 1.5, x + 2, z + 1.5, A.H0 + 2.2, A.H0 - 1);
  const G = A.gate; if (G) { const px = -G.nz, pz = G.nx; for (const sd of [-1, 1]) { const x = G.x + px * 8 * sd, z = G.z + pz * 8 * sd; add(x - 1.2, z - 1.2, x + 1.2, z + 1.2, A.H0 + 12, A.H0 - 1); } }
};

/* ---------- riding ---------- */
Park.start = function (B) {
  if (save.money < PARK.FEE) { UI.toast('A ride is ' + money(PARK.FEE), 'bad'); return; }
  save.money -= PARK.FEE; writeSave(); if (Foot.on) { Grap.cut(); Foot.on = false; } else Foot.parkCar(car); UI.footMode(true); document.body.classList.add('ride');
  const R = Park.ride = { kind: B.kind, t: 0, s: 0, v: 0, exit: { x: B.x, z: B.z }, g: 1, gMax: 1, vMax: 0, phase: 'board', cam: null };
  if (B.kind === 'coaster') { R.s = Park.T.st0 + 9; R.v = 0; R.lap = false; }
  Park.hud(true); Snd.whoosh(); UI.toast(B.kind === 'coaster' ? 'Hold on! The Solana Screamer · C looks around · E gets off in the station' : B.kind === 'wheel' ? 'The Big Wheel · one turn · enjoy the view' : 'The Drop · up to 60 m · then let go', 'info');
};
Park.end = function () {
  const R = Park.ride; if (!R) return; Park.ride = null; document.body.classList.remove('ride'); Park.hud(false);
  if (!Foot.ped) Foot.ped = footNewPed(); Foot.ped.app = footApp(); const x = R.exit.x, z = R.exit.z; groundAt(x, z, _pkg);
  Foot.on = true; Foot.x = x; Foot.z = z; Foot.y = _pkg.h; Foot.vx = Foot.vz = Foot.vy = 0; Foot.air = false; Foot.state = 'walk'; Foot.speed = 0; Foot.dip = 0; Foot.hitCool = 1; Foot.tp = true; Foot.yaw = Foot.body = Foot.dir = Foot.yaw || 0; Foot.pitch = 0;
  camera.up.set(0, 1, 0); camera.fov = save.set.fov; camera.updateProjectionMatrix(); UI.footMode(true); syncPl();
  if (R.kind === 'coaster') Daily.ev('coaster');
  if (R.kind === 'coaster') UI.banner('WHAT A RIDE', 'Top speed ' + Math.round(toUnit(R.vMax * 3.6)) + ' ' + unitName().toLowerCase() + ' · ' + R.gMax.toFixed(1) + ' g'); else UI.banner(R.kind === 'wheel' ? 'THE BIG WHEEL' : 'THE DROP', R.kind === 'drop' ? 'Free fall from 60 m' : 'One turn above Isla Solana');
};
Park.step = function (dt) {
  const R = Park.ride; if (!R) return; R.t += dt;
  if (R.kind === 'coaster') Park.stepCoaster(R, dt);
  else if (R.kind === 'wheel') { if (R.t > 42) Park.end(); }
  else if (R.kind === 'drop') {
    /* hauled up (12 s), a moment at the top (3 s), free fall to 20 m above the ground, the magnets brake you at about 3 g, then down gently */
    const D = Park.drop, A = Park.s, top = A.H0 + D.H - 3, bot = A.H0 + 2;
    if (R.t < 12) { R.y = lerp(bot, top, sm01(R.t / 12)); R.v = 0; }
    else if (R.t < 15) { R.y = top; R.v = 0; R.ph = 'hold'; }
    else { if (R.ph === 'hold') { R.ph = 'fall'; Snd.whoosh(); }
      if (R.ph === 'fall') { R.v += PARK.G * dt; R.y -= R.v * dt; if (R.y <= bot + 20) R.ph = 'brake'; }
      else if (R.ph === 'brake') { R.v = Math.max(1.2, R.v - 3 * PARK.G * dt); R.y -= R.v * dt; if (R.v <= 1.2) R.ph = 'lower'; }
      else { R.v = 1.2; R.y = Math.max(bot, R.y - R.v * dt); if (R.y <= bot) { R.v = 0; R.ph = 'done'; R.doneT = R.doneT || R.t; } }
      if (R.ph === 'done' && R.t - R.doneT > 1.5) Park.end(); } }
  if (Park.ride) { syncPlRide(); }
};
function syncPlRide() { const R = Park.ride, A = Park.s; Pl.x = R.px != null ? R.px : A.cx; Pl.y = R.py != null ? R.py : A.H0; Pl.z = R.pz != null ? R.pz : A.cz; Pl.speed = R.v || 0; }
Park.stepCoaster = function (R, dt) {
  const T = Park.T, F = Park.frame(R.s, R.F || (R.F = {})), G = PARK.G;
  if (R.phase === 'board') { R.v = 0; if (R.t > 2.5) { R.phase = 'run'; Snd.door(); } }
  else {
    const sl = ((R.s - T.st0) % T.L + T.L) % T.L, inSt = sl < T.st1 - T.st0, onLift = R.s % T.L > T.lift0 && R.s % T.L < T.lift1;
    let a = -G * F.t.y - 0.013 * G * Math.max(0, F.u.y) - 0.00042 * R.v * R.v;   /* gravity along the track, rolling friction, air drag */
    R.v += a * dt;
    if (onLift) { R.v = Math.max(R.v, 4.5); if (Snd.ok && Math.floor(R.s * 2) !== Math.floor((R.s - R.v * dt) * 2)) Snd.noiseHit(Snd.ctx.currentTime, 0.03, 0.08, 2600, 0, Snd.sfx); }
    if (!R.lap && R.s % T.L < T.lift0 + 1) R.v = Math.max(R.v, 3);   /* the tyres push the train out of the station to the chain */
    if (R.s > T.st0 + T.L * 0.5) R.lap = true;
    if (R.lap) { const toEnd = (T.st0 + T.L + 9) - R.s; if (toEnd < 60) R.v = Math.min(R.v, Math.max(0.8, toEnd * 0.25)); if (toEnd <= 0.3 && R.phase !== 'done') { R.v = 0; R.phase = 'done'; R.doneT = R.t; } }
    R.v = Math.max(R.v, 0.8);
    /* the g-force you feel: the track's curvature times speed squared, against gravity, along your up */
    const F2 = Park.frame(R.s + 2, {}), kx = (F2.t.x - F.t.x) / 2 * R.v * R.v, ky = (F2.t.y - F.t.y) / 2 * R.v * R.v, kz = (F2.t.z - F.t.z) / 2 * R.v * R.v;
    R.g = (kx * F.u.x + (ky + G) * F.u.y + kz * F.u.z) / G; R.gMax = Math.max(R.gMax, R.g); R.vMax = Math.max(R.vMax, R.v);
    if (R.phase !== 'done') R.s += R.v * dt;
    /* the screams on the drops */
    if (Snd.ok && F.t.y < -0.45 && R.v > 14 && Math.random() < dt * 3) { const t = Snd.ctx.currentTime, f = 700 + Math.random() * 500; Snd.tone(t, f, 0.6, 'sawtooth', 0.025, 2600, 0.05); Snd.tone(t + 0.05, f * 1.25, 0.5, 'triangle', 0.02, 3000, 0.05); }
  }
  if (R.phase === 'done' && R.t - R.doneT > 1.5) { Park.end(); return; }
  Park.trainAt(R.s); R.px = F.p.x; R.py = F.p.y; R.pz = F.p.z;
};
Park.key = function (code) {
  if (Park.ride) { if ((code === 'KeyE' || code === 'Escape') && Park.ride.kind === 'coaster' && Park.ride.phase === 'board') { Park.end(); return true; } if (code === 'KeyC') { Park.look = !Park.look; return true; } return /^(KeyF|KeyG|KeyQ|KeyR|KeyX|KeyZ|KeyB|Space|KeyE)$/.test(code); }
  if (Park.near && (code === 'KeyE' || code === 'Enter')) { Park.start(Park.near); return true; }
  return false;
};
/* the rider's eye */
Park.camera = function (dt) {
  const R = Park.ride; if (!R) return; Cockpit.group.visible = false; car.ext.visible = true;
  if (R.kind === 'coaster') { const F = Park.frame(R.s, {}); const eye = F.p.clone().addScaledVector(F.u, 1.3).addScaledVector(F.t, 0.3); camera.position.copy(eye); camera.up.copy(F.u);
    const look = Park.look ? F.p.clone().addScaledVector(F.b, -6).addScaledVector(F.u, 1) : F.p.clone().addScaledVector(F.t, 10).addScaledVector(F.u, 0.6); camera.lookAt(look);
    const fov = save.set.fov + clamp(R.v - 10, 0, 25) * 0.6; camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); R.px = eye.x; R.py = eye.y; R.pz = eye.z; }
  else if (R.kind === 'wheel') { const W = Park.wheel, a = W.a + 0.0, k = W.ride != null ? W.ride : 0, ang = (W.a + k) % TAU; const y = W.y + Math.sin(ang) * W.R - 1.2, z = W.z + Math.cos(ang) * W.R; camera.up.set(0, 1, 0); camera.position.set(W.x - 0.3, y + 0.9, z); camera.lookAt(W.x - 60, y - 12, z + 20); R.px = W.x; R.py = y; R.pz = z; void a; }
  else { const D = Park.drop; camera.up.set(0, 1, 0); camera.position.set(D.x + 4.2, (R.y || D.y) + 1.4, D.z); camera.lookAt(D.x + 60, (R.y || D.y) - 18, D.z + 20); R.px = D.x + 4; R.py = R.y || D.y; R.pz = D.z; }
};
/* every frame: the wheel turns, the drop's ring moves, the train waits in the station, the beams and prompts */
Park.update = function (dt) {
  if (!Park.s) return; const A = Park.s, d = Math.hypot(Pl.x - A.cx, Pl.z - A.cz); if (!Park.built) { if (d > 900) return; Park.build(); }
  Park.group.visible = d < 1600 || !!Park.ride;
  const W = Park.wheel, R = Park.ride; W.a = (W.a + dt * (R && R.kind === 'wheel' ? 0.15 : 0.06)) % TAU; if (R && R.kind === 'wheel') { if (W.ride == null) W.ride = (Math.PI * 1.5 - W.a); } else W.ride = null;
  Park.wheelG.rotation.x = -W.a; for (let k = 0; k < W.cars.length; k++) { const a = W.a + k / W.cars.length * TAU; W.cars[k].position.set(W.x + 2.2, W.y + Math.sin(a) * W.R - 1.2, W.z + Math.cos(a) * W.R); }
  if (R && R.kind === 'wheel') { const a = (W.a + W.ride) % TAU; W.cars[0].position.set(W.x + 2.2, W.y + Math.sin(a) * W.R - 1.2, W.z + Math.cos(a) * W.R); }
  const D = Park.drop; Park.dropRing.position.y = R && R.kind === 'drop' ? (R.y || D.y) : D.y;
  if (!R || R.kind !== 'coaster') Park.trainAt(Park.T.st0 + 9);
  Park.near = null; if (!R && App.mode === 'play' && Foot.on && !Mi) for (const B of Park.beams) if (Math.hypot(Pl.x - B.x, Pl.z - B.z) < 5) Park.near = B;
  for (const B of Park.beams) B.b.visible = !R;
};
Park.prompt = function (pr) {
  let h = null; const R = Park.ride;
  if (R) h = R.kind === 'coaster' ? '<em>SCREAMER</em> ' + Math.round(toUnit(R.v * 3.6)) + ' ' + unitName().toLowerCase() + ' · <b>' + R.g.toFixed(1) + ' g</b>' + (R.phase === 'board' ? ' · E get off' : '') + ' · C look around' : R.kind === 'wheel' ? '<em>BIG WHEEL</em> ' + Math.max(0, Math.ceil(42 - R.t)) + ' s' : '<em>THE DROP</em> ' + Math.round((R.y || 0) - Park.s.H0) + ' m';
  else if (Park.near) h = (TouchIn.on ? '<em>TAP</em> ' : '<em>E</em> ') + Park.near.name + ' · ' + money(PARK.FEE);
  if (!h) return false; if (pr._h !== h) { pr._h = h; pr.innerHTML = h; } pr.hidden = false; return true;
};
Park.hud = function (on) {   /* the ride's numbers go in the prompt line; the driving HUD hides */
  if (!Park.css) { Park.css = true; const st = document.createElement('style'); st.textContent = 'body.ride #spd,body.ride #speedo,body.ride .gear,body.ride #vit,body.ride #grapX{visibility:hidden}'; document.head.appendChild(st); }
  document.body.classList.toggle('ride', !!on); };
/* the wind as you go */
Park.sound = function () { const R = Park.ride; if (!Snd.ok || !R) return; const t = Snd.ctx.currentTime, V = R.v || 0; Snd.wind.g.gain.setTargetAtTime(Math.min(0.6, Math.pow(clamp(V / 30, 0, 1.2), 1.4) * 0.5), t, 0.08); Snd.wind.f.frequency.setTargetAtTime(300 + V * 30, t, 0.1); };
/* the map */
Park.drawMini = function (g) { const A = Park.s; if (!A) return; g.fillStyle = 'rgba(255,120,180,0.28)'; g.fillRect(A.x0, A.z0, A.x1 - A.x0, A.z1 - A.z0); };
Park.drawFull = function (g, k) { const A = Park.s; if (!A) return; const s = FM.toScreen(A.cx, A.cz); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = Math.round(13 * k) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.fillText('🎢', s[0], s[1]);
  g.font = '700 ' + Math.round(12 * k) + 'px Rajdhani, sans-serif'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 3.5 * k; g.strokeText('SOLANA FUN PARK', s[0], s[1] - 15 * k); g.fillStyle = '#ff8ac0'; g.fillText('SOLANA FUN PARK', s[0], s[1] - 15 * k); g.restore(); };
