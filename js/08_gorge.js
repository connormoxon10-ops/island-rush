/* ================= GORGE TRAIL: a long dirt race track through Isla Solana's ravines =================
   A permanent dirt road, part of the open world (drive it any time), that loops right round Isla Solana's uplands between the towns and
   Monte Verde. It is found at world generation: a loop of rings round the island's middle, chosen to keep out of the towns, the sea and
   the steep volcano, and to cross the roads as little as it can. Along it:
   - THROUGH the ravines: three gorges where the trail drops into a cut with steep rock walls and runs along the bottom for half a kilometre;
   - ACROSS the ravines: five ravines crossing the trail, deep and steep-sided, with a kicker at the near edge: carry speed and you jump it,
     go in too slow and you are lifted back to the run-up;
   - hard-packed dirt like the rally stages, banked a little by the land, marker poles, chevron boards before each ravine.
   At the start line there are two beams: ORANGE races five rival drivers over the whole loop (a lent Ridgeback RS rally car for everybody),
   BLUE is a solo time trial in the same car for bronze, silver and gold. It is on the map. Separate from the Cape Harlow Raceway (07_track.js). */
const GORGE = { HW: 6, WALL: 7, BLEND: 22, CAR: 'ridge', N: 5, PRIZE: [9000, 5500, 3500, 2000, 1000, 500], MEDAL_PAY: [1500, 3000, 6000],
  NAMES: ['Rafa Montoya', 'Inés Calder', 'Tomas Riva', 'Lucía Ortega', 'Bo Halvorsen'], COLS: [0xd8262a, 0x1d6fd8, 0xf2c81e, 0x2a9d4a, 0xff7a1a],
  GORGES: [0.17, 0.5, 0.8], GLEN: 260, GDEPTH: 15, RAVS: [0.06, 0.31, 0.38, 0.64, 0.93], RDEPTH: 13,
  RAVNAMES: ['Barranca Seca', 'The Split', 'Devil\'s Step', 'Cañón Rojo', 'Last Leap'], GNAMES: ['Los Muros', 'Garganta Verde', 'The Narrows'] };
const Gorge = { s: null, on: false, mode: null, phase: 'off', near: null, bots: [], group: null, built: false, t: 0, count: 0, me: null, prev: null, res: null, fallT: 0, warnT: 0 };

/* ---------- planning the loop (at world generation, after the roads, before the chunks) ---------- */
Gorge.plan = function () {
  const I = ISLE2, NA = 240, RS = []; for (let r = 1200; r <= 3300; r += 100) RS.push(r); const M = RS.length;
  const cost = new Float32Array(NA * M), H = new Float32Array(NA * M), X = new Float32Array(NA * M), Z = new Float32Array(NA * M);
  const isTowns = towns.filter((T) => T.isle === 2);
  for (let a = 0; a < NA; a++) for (let j = 0; j < M; j++) {
    const an = a / NA * TAU, x = I.X + Math.sin(an) * RS[j], z = I.Z + Math.cos(an) * RS[j], h = terrainNoRoad(x, z), k = a * M + j; let c = 0;
    if (h < 9) c += 5000; if (h > 130) c += (h - 130) * 30;
    for (const T of isTowns) { const d = Math.max(Math.abs(x - T.cx), Math.abs(z - T.cz)) - T.half; if (d < 140) c += 1e5; else if (d < 320) c += (320 - d) * 3; }
    nearestRoad(x, z); if (NR.seg >= 0 && NR.d < 40) c += 160;
    if ((Park.clear && Park.clear(x, z, 120)) || (Rex.clear && Rex.clear(x, z, 150))) c += 1e5;
    cost[k] = c; H[k] = h; X[k] = x; Z[k] = z;
  }
  /* the cheapest closed loop: one ring position per angle, moving at most two rings per step */
  let best = null, bestC = 1e18;
  const dp = new Float32Array(NA * M), from = new Int8Array(NA * M);
  const edge = (a0, j0, a1, j1) => { const k0 = a0 * M + j0, k1 = (a1 % NA) * M + j1, d = Math.hypot(X[k1] - X[k0], Z[k1] - Z[k0]), g = Math.abs(H[k1] - H[k0]) / d; return (g > 0.08 ? (g - 0.08) * 4000 : 0) + (j1 - j0) * (j1 - j0) * 25; };
  for (let j0 = 0; j0 < M; j0 += 2) {
    dp.fill(1e18); dp[j0] = cost[j0];
    for (let a = 1; a < NA; a++) for (let j = 0; j < M; j++) { let bv = 1e18, bd = 0; for (let dj = -2; dj <= 2; dj++) { const p = j + dj; if (p < 0 || p >= M) continue; const v = dp[(a - 1) * M + p] + edge(a - 1, p, a, j); if (v < bv) { bv = v; bd = dj; } } dp[a * M + j] = bv + cost[a * M + j]; from[a * M + j] = bd; }
    for (let dj = -2; dj <= 2; dj++) { const p = j0 + dj; if (p < 0 || p >= M) continue; const v = dp[(NA - 1) * M + p] + edge(NA - 1, p, NA, j0); if (v < bestC) { bestC = v; const path = new Int16Array(NA); let j = p; for (let a = NA - 1; a >= 0; a--) { path[a] = j; j += from[a * M + j]; } best = path; } }
  }
  if (!best || bestC > 5e4) return;
  /* smooth the ring positions, then a closed spline sampled every 2 m */
  let rr = Array.from(best, (j) => RS[j]); for (let p = 0; p < 6; p++) rr = rr.map((r, a) => (rr[(a + NA - 1) % NA] + 2 * r + rr[(a + 1) % NA]) / 4);
  const nodes = []; for (let a = 0; a < NA; a += 2) { const an = a / NA * TAU; nodes.push([I.X + Math.sin(an) * rr[a], I.Z + Math.cos(an) * rr[a]]); }
  const N = nodes.length, fine = [];
  for (let k = 0; k < N; k++) { const p0 = nodes[(k + N - 1) % N], p1 = nodes[k], p2 = nodes[(k + 1) % N], p3 = nodes[(k + 2) % N];
    for (let t = 0; t < 1; t += 1 / 30) { const t2 = t * t, t3 = t2 * t, f = (i) => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3); fine.push([f(0), f(1)]); } }
  let L = 0; const cum = [0]; for (let i = 1; i <= fine.length; i++) { const a = fine[i - 1], b = fine[i % fine.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(L); }
  const n = Math.floor(L / 2), S = { n, L, ds: L / n, px: new Float32Array(n), pz: new Float32Array(n), tx: new Float32Array(n), tz: new Float32Array(n), k: new Float32Array(n), g: new Float32Array(n), dep: new Float32Array(n), cross: new Uint8Array(n) };
  for (let i = 0, j = 0; i < n; i++) { const s = i * L / n; while (cum[j + 1] < s) j++; const t = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]), a = fine[j], b = fine[(j + 1) % fine.length]; S.px[i] = a[0] + (b[0] - a[0]) * t; S.pz[i] = a[1] + (b[1] - a[1]) * t; }
  for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, tx = S.px[b] - S.px[a], tz = S.pz[b] - S.pz[a], l = Math.hypot(tx, tz) || 1; S.tx[i] = tx / l; S.tz[i] = tz / l; }
  for (let i = 0; i < n; i++) { const a = (i + n - 4) % n, b = (i + 4) % n, d = Math.atan2(S.tx[b], S.tz[b]) - Math.atan2(S.tx[a], S.tz[a]); S.k[i] = Math.atan2(Math.sin(d), Math.cos(d)) / (8 * S.ds); }
  const W = (i) => ((i % n) + n) % n;
  /* the grade: the land, smoothed, pinned to the road where it crosses one, no steeper than 11 % */
  const raw = new Float32Array(n), pin = new Float32Array(n).fill(NaN);
  for (let i = 0; i < n; i++) { raw[i] = terrainNoRoad(S.px[i], S.pz[i]); nearestRoad(S.px[i], S.pz[i]); if (NR.seg >= 0 && NR.d < NR.halfW + GORGE.HW + 2) { pin[i] = NR.h; S.cross[i] = 1; } }
  let g = Float32Array.from(raw);
  for (let p = 0; p < 4; p++) { const t = Float32Array.from(g), R = 15; let acc = 0; for (let k = -R; k <= R; k++) acc += t[W(k)]; for (let i = 0; i < n; i++) { g[i] = acc / (2 * R + 1); acc += t[W(i + R + 1)] - t[W(i - R)]; } }
  const near = (i, r, arr) => { for (let k = -r; k <= r; k++) if (arr[W(i + k)]) return true; return false; };
  for (let i = 0; i < n; i++) if (!isNaN(pin[i])) for (let k = -30; k <= 30; k++) { const j = W(i + k), w = 1 - Math.abs(k) / 31; g[j] = lerp(g[j], pin[i], w * w * (3 - 2 * w)); }
  const grade = (gm) => { const m = (gm || 0.11) * S.ds; for (let p = 0; p < 3; p++) { for (let i = 1; i < n + 40; i++) { const a = W(i - 1), b = W(i); if (isNaN(pin[b])) g[b] = clamp(g[b], g[a] - m, g[a] + m); } for (let i = n + 40; i > 0; i--) { const a = W(i + 1), b = W(i); if (isNaN(pin[b])) g[b] = clamp(g[b], g[a] - m, g[a] + m); } } };
  grade(); for (let i = 0; i < n; i++) g[i] = Math.max(g[i], 3);
  /* where to put the start: on a gentle straight, clear of road crossings */
  let st = 0, sb = 1e9; for (let i = 0; i < n; i += 5) { if (near(i, 120, S.cross)) continue; let kk = 0; for (let k = -40; k <= 80; k += 4) kk += Math.abs(S.k[W(i + k)]); if (kk < sb) { sb = kk; st = i; } }
  S.start = st;
  const fromStart = (f) => W(st + Math.round(f * n)), used = new Uint8Array(n), mark = (i, r) => { for (let k = -r; k <= r; k++) used[W(i + k)] = 1; };
  mark(st, 220);
  const findSpot = (f, half, pad) => { const c = fromStart(f); for (let o = 0; o < n / 6; o += 5) for (const sg of [1, -1]) { const i = W(c + o * sg); if (!near(i, half + pad, S.cross) && !near(i, half + 10, used)) return i; } return -1; };
  /* THROUGH: the gorges, a cut that drops 15 m below the land and back, steep rock walls each side */
  S.gorges = []; GORGE.GORGES.forEach((f, q) => { const half = GORGE.GLEN / 2, c = findSpot(f, half, 70); if (c < 0) return; mark(c, half + 20);
    for (let k = -half; k <= half; k++) { const s = k + half, d = GORGE.GDEPTH * sstep(0, 75, s) * sstep(0, 75, GORGE.GLEN - s); S.dep[W(c + k)] = d; g[W(c + k)] -= d; }
    S.gorges.push({ i: c, a: W(c - half), b: W(c + half), name: GORGE.GNAMES[q] }); });
  /* ACROSS: the ravines, flat run-up and landing, a kicker at the near edge */
  S.ravs = []; const rnd = mulberry32(9090);
  GORGE.RAVS.forEach((f, q) => { const c = findSpot(f, 60, 60); if (c < 0) return; mark(c, 70);
    const span = 10 + rnd() * 5, base = g[c]; for (let k = -110; k <= 110; k++) g[W(c + k)] = lerp(g[W(c + k)], base, 1 - sstep(35, 110, Math.abs(k)));
    const half = span / 2 / S.ds, K = 8; for (let k = 0; k < K; k++) g[W(c - Math.ceil(half) - K + k + 1)] += 1.5 * Math.pow((k + 1) / K, 1.6);   /* the kicker */
    for (let k = Math.floor(half); k < Math.floor(half) + 6; k++) g[W(c + k)] -= 0.3 * (1 - (k - half) / 6);   /* a slightly lower landing */
    for (let k = -Math.ceil(half) - K - 2; k <= Math.floor(half) + 8; k++) pin[W(c + k)] = g[W(c + k)];   /* (held as they are by the grade pass below) */
    S.ravs.push({ i: c, x: S.px[c], z: S.pz[c], tx: S.tx[c], tz: S.tz[c], span, base, depth: GORGE.RDEPTH + rnd() * 4, name: GORGE.RAVNAMES[q], ph: rnd() * TAU }); });
  grade(0.13); S.g = g;
  /* a coarse spatial hash of the course, every 4th sample as a segment */
  S.hash = new Map(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i += 4) { const j = W(i + 4), ax = S.px[i], az = S.pz[i], bx = S.px[j], bz = S.pz[j], pad = GORGE.HW + GORGE.WALL + GORGE.BLEND + 4;
    x0 = Math.min(x0, ax); x1 = Math.max(x1, ax); z0 = Math.min(z0, az); z1 = Math.max(z1, az);
    for (let cx = Math.floor((Math.min(ax, bx) - pad) / 32); cx <= Math.floor((Math.max(ax, bx) + pad) / 32); cx++) for (let cz = Math.floor((Math.min(az, bz) - pad) / 32); cz <= Math.floor((Math.max(az, bz) + pad) / 32); cz++) { const key = cx * 100003 + cz; let Lh = S.hash.get(key); if (!Lh) S.hash.set(key, (Lh = [])); Lh.push(i); } }
  S.box = [x0 - 140, x1 + 140, z0 - 140, z1 + 140];
  S.ox = S.px[st] + S.tz[st] * (GORGE.HW + 14); S.oz = S.pz[st] - S.tx[st] * (GORGE.HW + 14);   /* the beams beside the start line */
  S.bx = S.ox - S.tx[st] * 18; S.bz = S.oz - S.tz[st] * 18;
  Gorge.s = S;   /* (only now: the land is shaped by it from here on) */
};
/* the nearest point of the course: sample index (fractional), distance, the course height there and how deep the gorge is */
const _gq = { i: 0, d: 1e9, h: 0, dep: 0, lat: 0 };
Gorge.query = function (x, z) {
  const S = Gorge.s; _gq.d = 1e9; if (!S || x < S.box[0] || x > S.box[1] || z < S.box[2] || z > S.box[3]) return _gq;
  const L = S.hash.get(Math.floor(x / 32) * 100003 + Math.floor(z / 32)); if (!L) return _gq;
  let bd = 1e18, bi = 0, bt = 0;
  for (const i of L) { const j = (i + 4) % S.n, ax = S.px[i], az = S.pz[i], dx = S.px[j] - ax, dz = S.pz[j] - az, l2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = x - ax - dx * t, qz = z - az - dz * t, d2 = qx * qx + qz * qz; if (d2 < bd) { bd = d2; bi = i; bt = t; } }
  const f = bi + bt * 4, i0 = Math.floor(f) % S.n, i1 = (i0 + 1) % S.n, u = f - Math.floor(f);
  _gq.i = f % S.n; _gq.d = Math.sqrt(bd); _gq.h = S.g[i0] + (S.g[i1] - S.g[i0]) * u; _gq.dep = S.dep[i0] + (S.dep[i1] - S.dep[i0]) * u;
  _gq.lat = (x - S.px[i0]) * S.tz[i0] - (z - S.pz[i0]) * S.tx[i0];
  return _gq;
};
/* a ravine's channel at (x, z): how far below the course base it drops (0 outside) */
Gorge.ravAt = function (x, z) {
  const S = Gorge.s; if (!S) return null;
  for (const R of S.ravs) { const dx = x - R.x, dz = z - R.z; if (dx * dx + dz * dz > 130 * 130) continue;
    const along = dx * R.tx + dz * R.tz, lat = dx * R.tz - dz * R.tx, mid = Math.sin(lat * 0.035 + R.ph) * 5 * sstep(8, 40, Math.abs(lat)), a = Math.abs(along - mid), hw = R.span / 2 * (1 + 0.25 * sstep(20, 100, Math.abs(lat)));
    const inn = sstep(hw + 2.5, hw - 0.5, a), fade = 1 - sstep(90, 125, Math.abs(lat)); if (inn * fade > 0) return { R, k: inn * fade, bottom: R.base - R.depth * fade + noise2(x * 0.1, z * 0.1) * 0.8 }; }
  return null;
};
/* the ravines' walls are walls: a car down in one cannot climb its sides (06_car.js collideStatic); it can drive out along the bed, where it shallows */
Gorge.collide = function (c, px, pz, r, P) {
  const S = Gorge.s; for (const R of S.ravs) { const dx = px - R.x, dz = pz - R.z; if (dx * dx + dz * dz > 130 * 130 || c.y > R.base - 1.2) continue;
    const along = dx * R.tx + dz * R.tz, lat = dx * R.tz - dz * R.tx; if (Math.abs(lat) > 85) continue;
    const mid = Math.sin(lat * 0.035 + R.ph) * 5 * sstep(8, 40, Math.abs(lat)), a = along - mid, hw = R.span / 2 * (1 + 0.25 * sstep(20, 100, Math.abs(lat))) - 0.4, pen = Math.abs(a) + r - hw;
    if (pen > 0 && Math.abs(a) < hw + 6) { const sg = a > 0 ? -1 : 1; contact(c, px, pz, R.tx * sg, R.tz * sg, pen, 0, 0, P); } }
};
/* blended into the land (02_world.js terrainNoRoad) */
Gorge.shape = function (x, z, h) {
  const q = Gorge.query(x, z), HW = GORGE.HW;
  if (q.d < HW + GORGE.WALL + GORGE.BLEND) {
    if (q.dep > 0.5) { const w = 1 - sstep(HW + 1, HW + 1 + GORGE.WALL * (0.6 + 0.4 * noise2(x * 0.05, z * 0.05) * 0.5 + 0.2), q.d); h = h < q.h ? lerp(h, q.h, 1 - sstep(HW + 1, HW + 20, q.d)) : lerp(h, q.h, w); }   /* rock walls */
    else { const w = 1 - sstep(HW + 1.5, HW + 1.5 + GORGE.BLEND, q.d); h = lerp(h, q.h, w * w * (3 - 2 * w)); }   /* cut and fill with banks */
  }
  const rv = Gorge.ravAt(x, z); if (rv && rv.bottom < h) h = lerp(h, rv.bottom, rv.k);
  return h;
};
/* the course and its walls are hard dirt and rock (02_world.js groundAt) */
Gorge.ground = function (x, z, o) {
  if (o.road) return; const q = Gorge.query(x, z); if (q.d > GORGE.HW + 1) return;
  o.mu = 0.74; o.rr = 0.035; o.rough = 0.32; o.loose = 0.45;
};
const GG_DIRT = lc(0x9a7048), GG_ROCK = lc(0x8a5a3e), GG_BED = lc(0x6f6152);
Gorge.tint = function (x, z, h, slope, c) {
  const q = Gorge.query(x, z);
  if (q.d < GORGE.HW + GORGE.WALL + 4) { if (q.d < GORGE.HW + 2) c.lerp(GG_DIRT, 0.9 * (1 - sstep(GORGE.HW - 0.5, GORGE.HW + 2, q.d)) + 0 * slope); if (q.dep > 1) c.lerp(GG_ROCK, sstep(0.35, 0.8, slope) * 0.9); }
  const rv = Gorge.ravAt(x, z); if (rv) { c.lerp(GG_ROCK, sstep(0.4, 0.9, slope) * rv.k * 0.9); if (h < rv.bottom + 1.5) c.lerp(GG_BED, rv.k * 0.8); }
};
Gorge.clearTree = function (x, z) { const S = Gorge.s; if (Math.hypot(x - S.ox, z - S.oz) < 14 || Math.hypot(x - S.bx, z - S.bz) < 14) return true; const q = Gorge.query(x, z); if (q.d < GORGE.HW + 6 || (q.dep > 0.5 && q.d < GORGE.HW + GORGE.WALL + 10)) return true; return !!Gorge.ravAt(x, z); };

/* ---------- what you see ---------- */
Gorge.build = function () {
  const S = Gorge.s; if (!S || Gorge.built) return; Gorge.built = true;
  const cx = S.px[S.start], cz = S.pz[S.start], gb = new GB(cx, cz, false), box = ni(new THREE.BoxGeometry(1, 1, 1)), cyl = ni(new THREE.CylinderGeometry(1, 1, 1, 8, 1)), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  const put = (g, x, y, z, yaw, sx, sy, sz, col) => { M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), Sc.set(sx, sy, sz)); gb.geo(g, M4, col, 0.2); };
  const RED = lc(0xd8262a), WH = lc(0xf4f4f0), BLK = lc(0x15171c), YEL = lc(0xf2c81e), WOOD = lc(0x7a5a3a), BLU = lc(0x1d6fd8);
  const n = S.n, at = (i, lat) => { i = ((i % n) + n) % n; const x = S.px[i] + S.tz[i] * lat, z = S.pz[i] - S.tx[i] * lat; return [x, terrainHeight(x, z), z, Math.atan2(S.tx[i], S.tz[i])]; };
  for (let i = 0; i < n; i += 20) { if (S.cross[i] || Gorge.ravAt(S.px[i], S.pz[i])) continue; for (const sd of [-1, 1]) { const [x, y, z] = at(i, sd * (GORGE.HW + 1.4)); put(cyl, x, y + 0.6, z, 0, 0.06, 1.2, 0.06, WOOD); put(box, x, y + 1.15, z, 0, 0.14, 0.2, 0.14, ((i / 20) | 0) % 2 ? RED : WH); } }
  /* chevron boards and names before each ravine, posts across the gap */
  for (const R of S.ravs) { for (const k of [-70, -45, -25]) for (const sd of [-1, 1]) { const [x, y, z, yaw] = at(R.i + k, sd * (GORGE.HW + 2.2)); put(cyl, x, y + 0.7, z, 0, 0.05, 1.4, 0.05, BLK); put(box, x, y + 1.6, z, yaw, 1.4, 0.7, 0.06, YEL); for (let c = 0; c < 2; c++) put(box, x + S.tz[R.i] * 0, y + 1.6, z, yaw + 0.6 * (c ? 1 : -1), 0.12, 0.6, 0.07, BLK); }
    const lip = Math.ceil(R.span / 2 / S.ds); for (const sd of [-1, 1]) for (const e of [-lip - 1, lip + 1]) { const [x, y, z] = at(R.i + e, sd * (GORGE.HW + 0.6)); put(box, x, y + 0.5, z, 0, 0.35, 1.0, 0.35, e < 0 ? RED : WH); } }
  /* the start / finish arch */
  const st = S.start, [ax, ay, az, yaw] = at(st, 0), half = GORGE.HW + 1.8, ux = S.tz[st], uz = -S.tx[st];
  for (const sd of [-1, 1]) put(box, ax + ux * sd * half, ay + 3.4, az + uz * sd * half, yaw, 0.7, 6.8, 0.7, WOOD);
  put(box, ax, ay + 6.6, az, yaw, half * 2 + 0.8, 1.5, 0.5, RED);
  for (let q = 0; q < 14; q++) { const o = -GORGE.HW + (q + 0.5) * (GORGE.HW * 2 / 14); put(box, ax + ux * o, terrainHeight(ax + ux * o, az + uz * o) + 0.03, az + uz * o, yaw, GORGE.HW * 2 / 14, 0.04, 0.8, q % 2 ? BLK : WH); }
  const m = gb.mesh(MAT.prop, true, true); m.position.set(cx, 0, cz);
  Gorge.group = new THREE.Group(); Gorge.group.name = 'gorge'; Gorge.group.add(m); scene.add(Gorge.group);
  const b1 = Gorge.beamR = makeBeam('#ff7a1a', 5, 60); b1.position.set(S.ox, terrainHeight(S.ox, S.oz) + 30, S.oz); Gorge.group.add(b1);
  const b2 = Gorge.beamT = makeBeam('#3aa0ff', 5, 60); b2.position.set(S.bx, terrainHeight(S.bx, S.bz) + 30, S.bz); Gorge.group.add(b2);
  Gorge.signs(BLU);
};
/* name boards at the ravines and gorges */
Gorge.signs = function () {
  const S = Gorge.s, mk = (txt, sub, i, lat) => { const c = mkCanvas(512, 160), x = c.getContext('2d'); x.fillStyle = '#2b1d12'; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#f2c81e'; x.lineWidth = 8; x.strokeRect(6, 6, 500, 148); x.fillStyle = '#f2c81e'; x.textAlign = 'center'; x.font = 'bold 58px sans-serif'; x.fillText(txt, 256, 80); x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.fillText(sub, 256, 128);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.7), new THREE.MeshBasicMaterial({ map: canvasTex(c, true, false), side: THREE.DoubleSide })); const n = S.n, j = ((i % n) + n) % n, px = S.px[j] + S.tz[j] * lat, pz = S.pz[j] - S.tx[j] * lat;
    p.position.set(px, terrainHeight(px, pz) + 3.4, pz); p.rotation.y = Math.atan2(S.tx[j], S.tz[j]) + Math.PI; Gorge.group.add(p); };
  for (const R of S.ravs) mk(R.name.toUpperCase(), 'RAVINE · ' + Math.round(R.span) + ' m · JUMP IT', R.i - 90, GORGE.HW + 4);
  for (const Gq of S.gorges) mk(Gq.name.toUpperCase(), 'GORGE · ' + Math.round(GORGE.GLEN * S.ds) + ' m', Gq.a - 10, GORGE.HW + 4);
  mk('GORGE TRAIL', 'ISLA SOLANA · ' + (S.L / 1000).toFixed(1) + ' km', S.start - 30, -(GORGE.HW + 4));
};
/* the road in: a dirt road from the nearest Isla Solana road to the start line (the beams go on that side of the course) */
Gorge.spur = function () {
  const S = Gorge.s, st = S.start, sx = S.px[st], sz = S.pz[st]; let best = null, bd = 1e18;
  for (const r of roads) if (r.isle === 2 && !r.bridge && !r.spur) for (const p of r.pts) { const d = (p.x - sx) ** 2 + (p.z - sz) ** 2; if (d < bd) { bd = d; best = p; } }
  if (!best) return; const side = Math.sign((best.x - sx) * S.tz[st] - (best.z - sz) * S.tx[st]) || 1;
  S.ox = sx + S.tz[st] * side * (GORGE.HW + 14); S.oz = sz - S.tx[st] * side * (GORGE.HW + 14); S.bx = S.ox - S.tx[st] * 18; S.bz = S.oz - S.tz[st] * 18;
  const ex = S.ox + S.tx[st] * 12 + S.tz[st] * side * 10, ez = S.oz + S.tz[st] * 12 - S.tx[st] * side * 10, L = Math.hypot(best.x - ex, best.z - ez), k = Math.max(3, Math.round(L / 40)), mid = [{ x: ex, z: ez }];
  for (let i = 1; i < k; i++) { const t = i / k, dev = Math.sin(Math.PI * t) * L * 0.05 * noise2(t * 2.3 + 4.1, 1.7); mid.push({ x: ex + (best.x - ex) * t - (best.z - ez) / L * dev, z: ez + (best.z - ez) * t + (best.x - ex) / L * dev }); }
  mid.push({ x: best.x, z: best.z }); const pts = resample(mid, 25), N = pts.length, h = new Float32Array(N);
  for (let i = 0; i < N; i++) h[i] = terrainNoRoad(pts[i].x, pts[i].z);
  for (let p = 0; p < 6; p++) { const t = Float32Array.from(h); for (let i = 2; i < N - 2; i++) h[i] = (t[i - 2] + 2 * t[i - 1] + 3 * t[i] + 2 * t[i + 1] + t[i + 2]) / 9; }
  h[N - 1] = best.h; for (let p = 0; p < 3; p++) { for (let i = 1; i < N - 1; i++) h[i] = clamp(h[i], h[i - 1] - 2.8, h[i - 1] + 2.8); for (let i = N - 2; i > 0; i--) h[i] = clamp(h[i], h[i + 1] - 2.8, h[i + 1] + 2.8); }
  for (let i = 0; i < N; i++) pts[i].h = Math.max(h[i], 2.4); pts[N - 1].h = best.h;
  const s0 = segs.length; Gorge.road = addRoad('st', pts, 5, { name: 'Gorge Trail Road', spur: true, isle: 2 }); buildHash(s0);
};

/* ---------- racing ---------- */
Gorge.locate = function (x, z, hint) {
  const S = Gorge.s, n = S.n; if (hint == null) { const q = Gorge.query(x, z); if (q.d < 1e8) return Math.round(q.i) % n; let bd = 1e18, bi = 0; for (let i = 0; i < n; i += 3) { const d = (S.px[i] - x) ** 2 + (S.pz[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; }
  let best = 1e18, bi = hint; for (let k = -40; k <= 40; k++) { const i = (hint + k + n * 4) % n, d = (S.px[i] - x) ** 2 + (S.pz[i] - z) ** 2; if (d < best) { best = d; bi = i; } } return bi;
};
function gorgeProfile(b) {
  const S = Gorge.s, n = S.n, v = new Float32Array(n), mu = b.T.mu * 0.7 * b.skill, top = 42 * b.skill;
  for (let i = 0; i < n; i++) { const k = Math.abs(S.k[i]); v[i] = k > 1e-4 ? Math.min(top, Math.sqrt(mu * G / k)) : top; }
  for (let p = 0; p < 2; p++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n, lim = Math.sqrt(v[j] * v[j] + 2 * 6 * S.ds); if (lim < v[i]) v[i] = lim; }
  for (const R of S.ravs) for (let k = -60; k <= 8; k++) { const i = (R.i + k + n) % n; v[i] = Math.max(v[i], 27); }   /* carry speed into every ravine */
  b.allow = v;
}
function gorgePlace(c, i, lat, v) {
  const S = Gorge.s; i = ((i % S.n) + S.n) % S.n; const x = S.px[i] + S.tz[i] * lat, z = S.pz[i] - S.tx[i] * lat;
  c.x = x; c.z = z; c.yaw = Math.atan2(S.tx[i], S.tz[i]); c.vx = Math.sin(c.yaw) * (v || 0); c.vz = Math.cos(c.yaw) * (v || 0); c.w = 0; c.speed = v || 0; c.y = terrainHeight(x, z); c.vy = c.vyPrev = 0; c.air = false; c.pitch = c.roll = 0; c.sY = c.sV = 0;
  c.steer = c.steerIn = 0; c.thr = 0; c.brk = v ? 0 : 1; c.gear = v ? 3 : 1; c.rpm = 900; c.shift = 0; c.rev = false; c.crashFlag = 0; c.hand = v ? 0 : 1;
}
/* fell into a ravine (or lost the course): back onto the run-up, moving */
Gorge.rescue = function (e) {
  const S = Gorge.s, R = S.ravs.find((r) => { let d = e.idx - r.i; if (d > S.n / 2) d -= S.n; if (d < -S.n / 2) d += S.n; return d > -40 && d < 30; });
  const i = R ? R.i - 70 : e.idx - 5, back = R ? (e.idx - i + S.n) % S.n : 5; gorgePlace(e.c, i, e.me ? 0 : e.lane || 0, 24); e.idx = ((i % S.n) + S.n) % S.n; e.prog -= back; e.resets = (e.resets || 0) + 1;
  if (e.me) { UI.toast(R ? 'Into ' + R.name + '! Back on the run-up: carry more speed' : 'Back on the trail', 'bad'); Cam.chaseYaw = e.c.yaw; }
};
Gorge.start = function (mode) {
  const S = Gorge.s, def = CAR_BY_ID[GORGE.CAR]; if (!S || !def || Gorge.on) return;
  Gorge.prev = save.car; applyCar(GORGE.CAR, true); car.health = 100; car.nitro = tune.nitroMax;
  Gorge.on = true; Gorge.mode = mode; Gorge.phase = 'grid'; Gorge.count = 3.6; Gorge.t = 0; Gorge.res = null; Gorge.bots = []; Gorge.fallT = 0;
  const slots = mode === 'trial' ? [[0, 0]] : [[0, -2.6], [0, 2.6], [-9, -2.6], [-9, 2.6], [-18, -2.6], [-18, 2.6]], me = mode === 'trial' ? 0 : 3;
  for (let k = 0; k < slots.length; k++) {
    const sl = slots[k], i = S.start - 3 + Math.round(sl[0] / S.ds);
    if (k === me) { spawnAt(S.px[(i + S.n) % S.n], S.pz[(i + S.n) % S.n], 0); gorgePlace(car, i, sl[1]); Gorge.me = { name: 'You', c: car, prog: i - S.start, idx: (i + S.n) % S.n, fin: false, me: true, resets: 0, split: 0 }; Cam.chaseYaw = car.yaw; continue; }
    const q = Gorge.bots.length, P = Object.assign({ awd: false, rsf: 0.5, ab: 0.5, cf: 10.2, cr: 12.2 }, def.p, { L: def.p.a + def.p.b }), T = { Tmax: def.t.Tmax * (1.0 + 0.025 * q), mu: def.t.mu, cd: def.t.cd, cl: def.t.cl || 0, brk: def.t.brk, off: def.t.off };
    const hl = def.hl, hw = def.body.W / 2, b = { name: GORGE.NAMES[q], P, T, circ: [[hl - 0.45, hw + 0.09], [0, hw + 0.09], [-(hl - 0.45), hw + 0.09]], c: newCarState(), skill: 0.86 + 0.03 * q, lane: (q % 3 - 1) * 2.0, fin: false, stuck: 0, resets: 0, fallT: 0 };
    gorgeProfile(b); gorgePlace(b.c, i, sl[1]); b.idx = (i + S.n) % S.n; b.prog = i - S.start; b.mesh = buildCarModel(def, GORGE.COLS[q], { lod: 1 }); scene.add(b.mesh); Gorge.bots.push(b);
  }
  UI.banner(mode === 'trial' ? 'Time trial · ' + (S.L / 1000).toFixed(1) + ' km · ' + S.ravs.length + ' ravines to jump' : GORGE.N + ' rivals · ' + (S.L / 1000).toFixed(1) + ' km · ' + S.ravs.length + ' ravines to jump', 'GORGE TRAIL'); Snd.beep(660, 0.15);
};
Gorge.end = function (quit) {
  for (const b of Gorge.bots) { scene.remove(b.mesh); disposeCar(b.mesh); } Gorge.bots = [];
  Gorge.on = false; Gorge.phase = 'off'; const prev = Gorge.prev && save.owned[Gorge.prev] ? Gorge.prev : 'rook'; applyCar(prev, true); car.health = 100;
  const S = Gorge.s; spawnAt(S.ox, S.oz, Math.atan2(S.tx[S.start], S.tz[S.start])); if (quit) UI.toast('Left the Gorge Trail', 'info');
};
function gorgeTrack(e, dt) {
  const S = Gorge.s, c = e.c, i = Gorge.locate(c.x, c.z, e.idx); let d = i - e.idx; if (d > S.n / 2) d -= S.n; if (d < -S.n / 2) d += S.n; e.idx = i; e.prog += d;
  /* in a ravine, or a long way off the course: rescued */
  const off = Math.hypot(c.x - S.px[i], c.z - S.pz[i]), low = c.y < S.g[i] - 3.5;
  e.fallT = (low || off > 40) && !e.fin ? (e.fallT || 0) + dt : 0; if (e.fallT > (low ? 1.0 : 4)) { e.fallT = 0; Gorge.rescue(e); }
  if (e.me && !e.fin) for (const R of S.ravs) { let a = e.prog - ((R.i - S.start + S.n) % S.n); if (a > 8 && a < 30 && e.cleared !== R) { e.cleared = R; UI.toast(R.name + ' cleared · ' + fmtLap(Gorge.t), 'good'); } }
  if (!e.fin && e.prog >= S.n) { e.fin = true; e.time = Gorge.t; }
}
Gorge.order = function () { const all = [Gorge.me].concat(Gorge.bots); return all.sort((a, b) => (b.fin && a.fin ? a.time - b.time : b.fin ? 1 : a.fin ? -1 : b.prog - a.prog)); };
Gorge.medals = function () { const S = Gorge.s; return [S.L / 24, S.L / 28, S.L / 32]; };   /* bronze, silver, gold (seconds) */
Gorge.update = function (dt) {
  const S = Gorge.s; if (!S || !Gorge.built) return;
  if (!Gorge.on) {
    Gorge.beamR.visible = Gorge.beamT.visible = true; const ok = !Foot.on && !Fly.on && !Boat.on && !Mi && !Race.on && !Dunes.on && App.mode === 'play' && Math.abs(car.speed) < 7 && Heist.phase === 'idle';
    Gorge.near = ok && Math.hypot(car.x - S.ox, car.z - S.oz) < 9 ? 'race' : ok && Math.hypot(car.x - S.bx, car.z - S.bz) < 9 ? 'trial' : null; return;
  }
  Gorge.beamR.visible = Gorge.beamT.visible = false; Gorge.near = null;
  if (Foot.on || car.wrecked > 0) { Gorge.end(true); return; }
  if (Gorge.phase === 'grid') {
    car.vx = car.vz = car.w = 0; car.speed = 0; for (const b of Gorge.bots) { b.c.vx = b.c.vz = 0; }
    const was = Math.ceil(Gorge.count - 0.6); Gorge.count -= dt; const now = Math.ceil(Gorge.count - 0.6);
    if (now !== was) { if (now >= 1) { UI.banner('Gorge Trail', String(now)); Snd.beep(520, 0.1); } else { UI.banner('Gorge Trail', 'GO!'); Snd.beep(880, 0.3); Gorge.phase = 'run'; } }
    return;
  }
  Gorge.t += dt; gorgeTrack(Gorge.me, dt);
  for (const b of Gorge.bots) { gorgeTrack(b, dt); gorgeThink(b, dt); }
  const all = [car].concat(Gorge.bots.map((b) => b.c));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], c = all[j], dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz); if (d < 2.4 && d > 0.01 && Math.abs(a.y - c.y) < 1.5) { const nx = dx / d, nz = dz / d, p = (2.4 - d) / 2; a.x -= nx * p; a.z -= nz * p; c.x += nx * p; c.z += nz * p; const rv = (c.vx - a.vx) * nx + (c.vz - a.vz) * nz; if (rv < 0) { a.vx += nx * rv * 0.5; a.vz += nz * rv * 0.5; c.vx -= nx * rv * 0.5; c.vz -= nz * rv * 0.5; } } }
  if (Gorge.me.fin && !Gorge.res) Gorge.finish();
  else if (Gorge.res) { Gorge.endT -= dt; if (Gorge.endT <= 0) Gorge.end(false); }
};
function gorgeThink(b, dt) {
  const S = Gorge.s, c = b.c, n = S.n, v = Math.max(0.01, c.speed);
  if (b.fin) { c.thr = 0; c.brk = 0.6; }
  const look = Math.round(clamp(6 + v * 0.32, 6, 22)), t = (b.idx + look) % n, lat = b.lane * (1 - sstep(30, 5, Math.min(...S.ravs.map((R) => Math.abs(((R.i - b.idx + n + n / 2) % n) - n / 2))))) ;
  const tx = S.px[t] + S.tz[t] * lat, tz = S.pz[t] - S.tx[t] * lat, dx = tx - c.x, dz = tz - c.z, dist = Math.max(4, Math.hypot(dx, dz));
  const err = Math.atan2(Math.sin(Math.atan2(dx, dz) - c.yaw), Math.cos(Math.atan2(dx, dz) - c.yaw)), dEs = Math.atan2(2 * b.P.L * Math.sin(err), dist);
  const st = clamp(dEs / Math.max(0.05, c.dmax || 0.35), -1, 1); c.steerIn = st; c.steer += clamp(st - c.steer, -dt * 6, dt * 6);
  if (b.fin) return;
  let vt = b.allow[(b.idx + 4) % n]; if (Math.abs(err) > 0.6) vt = Math.min(vt, 9);
  const e = vt - v; c.thr += clamp((e > 0 ? clamp(e / 3 + 0.3, 0, 1) : 0) - c.thr, -dt * 10, dt * 6); c.brk += clamp((e < -1.5 ? clamp(-e / 8, 0, 1) : 0) - c.brk, -dt * 12, dt * 8); c.hand = 0;
  b.stuck = v < 1.2 ? b.stuck + dt : 0;
  const along = Math.sin(c.yaw) * S.tx[b.idx] + Math.cos(c.yaw) * S.tz[b.idx];
  if (b.stuck > 2.5 || along < -0.3) { gorgePlace(c, b.idx + 2, b.lane, 8); b.stuck = 0; }
}
Gorge.step = function (h) { if (Gorge.phase !== 'run') return; for (const b of Gorge.bots) stepCar(h, b.c, b.P, b.T, b.circ); };
Gorge.visual = function () { for (const b of Gorge.bots) { const c = b.c, m = b.mesh; m.position.set(c.x, c.y + (c.sY || 0) * 0.4, c.z); m.rotation.set(-c.pitch, c.yaw, c.roll, 'YXZ'); m.userData.cs = c; m.userData.v = c.speed; m.userData.steer = clamp(c.delta || 0, -0.6, 0.6); } };
Gorge.finish = function () {
  const S = Gorge.s, R = save.gorge || (save.gorge = { races: 0, wins: 0, best: 0, medal: 0 }), tm = Gorge.me.time;
  if (Gorge.mode === 'trial') {
    const md = Gorge.medals(), medal = tm <= md[2] ? 3 : tm <= md[1] ? 2 : tm <= md[0] ? 1 : 0, names = ['', 'BRONZE', 'SILVER', 'GOLD'];
    let pay = 0; for (let k = (R.medal || 0) + 1; k <= medal; k++) pay += GORGE.MEDAL_PAY[k - 1]; R.medal = Math.max(R.medal || 0, medal); save.money += pay;
    const pb = !R.best || tm < R.best; if (pb) R.best = tm; Gorge.res = { medal, time: tm, prize: pay, pb };
    UI.banner(fmtLap(tm) + (pb ? ' · personal best' : '') + (pay ? ' · ' + money(pay) : ''), medal ? names[medal] + ' MEDAL' : 'NO MEDAL'); medal ? Snd.win() : Snd.beep(700, 0.2);
  } else {
    const ord = Gorge.order(), pos = ord.indexOf(Gorge.me) + 1, prize = GORGE.PRIZE[pos - 1] || 0; Gorge.res = { pos, time: tm, prize };
    save.money += prize; R.races++; if (pos === 1) R.wins++; if (!R.best || tm < R.best) R.best = tm;
    UI.banner(fmtLap(tm) + (prize ? ' · ' + money(prize) : ''), pos === 1 ? 'GORGE TRAIL WON!' : 'FINISHED P' + pos); if (pos === 1) Snd.win(); else Snd.beep(900, 0.2);
  }
  writeSave(); Gorge.endT = 5;
};
Gorge.key = function (code) {
  if (!Gorge.on) { if (Gorge.near && (code === 'KeyE' || code === 'Enter')) { Gorge.start(Gorge.near); return true; } return false; }
  if (code === 'KeyR') { Gorge.rescue(Gorge.me); return true; }
  if (code === 'KeyF') return true;
  return false;
};
Gorge.prompt = function (pr) {
  let h = null; const S = Gorge.s;
  if (Gorge.on) { const pct = Math.max(0, Math.min(100, Gorge.me.prog / S.n * 100)).toFixed(0), md = Gorge.medals();
    if (Gorge.mode === 'trial') h = '<em>TIME TRIAL</em> ' + fmtLap(Gorge.t) + ' · ' + pct + ' % · gold ' + fmtLap(md[2]) + ' · R: back on the trail';
    else { const ord = Gorge.order(), pos = ord.indexOf(Gorge.me) + 1; h = '<em>GORGE TRAIL</em> P' + pos + ' / ' + ord.length + ' · ' + pct + ' % · ' + fmtLap(Gorge.t) + ' · R: back on the trail'; } }
  else if (Gorge.near) h = (TouchIn.on ? '<em>TAP</em> ' : '<em>E</em> ') + (Gorge.near === 'race' ? 'Gorge Trail · race five rivals round Isla Solana (' : 'Gorge Trail time trial · bronze, silver, gold (') + (S.L / 1000).toFixed(1) + ' km, ' + S.ravs.length + ' ravine jumps)';
  if (!h) return false; if (pr._h !== h) { pr._h = h; pr.innerHTML = h; } pr.hidden = false; return true;
};
Gorge.drawMini = function (g) {
  const S = Gorge.s; if (!S) return; const p = new Path2D(); p.moveTo(S.px[0], S.pz[0]); for (let i = 4; i < S.n; i += 4) p.lineTo(S.px[i], S.pz[i]); p.closePath();
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,12,18,0.9)'; g.lineWidth = 18; g.stroke(p); g.strokeStyle = '#c98a4a'; g.lineWidth = 11; g.stroke(p);
};
Gorge.drawFull = function (g, k) {
  const S = Gorge.s; if (!S) return; g.save(); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= S.n; i += 6) { const s = FM.toScreen(S.px[i % S.n], S.pz[i % S.n]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); } g.closePath();
  g.strokeStyle = 'rgba(6,9,14,0.9)'; g.lineWidth = Math.max(4 * k, GORGE.HW * 2 * FM.ppm + 3 * k); g.stroke(); g.strokeStyle = '#c98a4a'; g.lineWidth = Math.max(2.5 * k, GORGE.HW * 2 * FM.ppm); g.stroke();
  for (const R of S.ravs) { const s = FM.toScreen(R.x, R.z); g.fillStyle = '#f2c81e'; g.beginPath(); g.arc(s[0], s[1], 3 * k, 0, TAU); g.fill(); }
  const s = FM.toScreen(S.ox, S.oz), r = 7 * k; g.fillStyle = '#ff7a1a'; g.strokeStyle = '#06090e'; g.lineWidth = 2.5 * k; g.beginPath(); g.arc(s[0], s[1], r, 0, TAU); g.fill(); g.stroke();
  g.font = '700 ' + Math.round(13 * k) + 'px Rajdhani, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 3.5 * k; g.strokeText('GORGE TRAIL', s[0], s[1] - 16 * k); g.fillText('GORGE TRAIL', s[0], s[1] - 16 * k);
  g.restore();
};
