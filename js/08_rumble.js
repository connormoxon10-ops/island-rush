/* ================= RUMBLE ROCK: the off-road island =================
   A rough little island off the main island's east coast, between it and Isla Solana, made for off-roading:
   - Terrain: rugged hills, ridges and rough ground, with Rumble Hill in the middle and sticky mud flats in the hollows. Mud is slow and slippery
     and throws up muck; the dirt is loose everywhere else.
   - About fifty ramps scattered at every angle: kickers, tabletops (up, flat, down) and whoops (rows of rollers).
   - About six hundred things to smash: crate stacks, barrel piles, hay-bale walls, cone slaloms, tyre stacks and fences. Each one bursts into
     pieces when a car hits it (07_timber.js debris). The trees shatter too, like every tree.
   - Getting there: the MEGA RAMP. A run-up on the main island's coast ends in a huge kicker facing the island. Hit the lip at any real speed
     and you are launched clean across the sea: the flight is guided onto the island's landing ramp, so the car always makes it. A second mega
     ramp on the island launches you back, onto a landing ramp beside the first. A dirt road links the main-island ramp to the road network.
   The island is blended into the terrain like the dunes (02_world.js terrainNoRoad), its ramps are extra ground height (groundAt), and its props
   are instanced meshes with their own collision (06_car.js collideStatic). */
const RUMBLE = { X: 5300, Z: -3750, R: 950, NAME: 'Rumble Rock', SEED: 4242, NRAMP: 50, MEGA: { OFF: 95, RUN: 170, L: 70, H: 15, W: 14, LAND: 42, LH: 17, LFLAT: 60, LW: 22, V0: 100, VE: 42, PEAK: 140, CAP: 28 } };
const Rumble = { s: null, ramps: [], rh: new Map(), items: [], ih: new Map(), megas: [], fly: null, soft: 0, group: null, built: false, inst: null, onIsle: false, said: false };

/* ---------- the island's shape ---------- */
Rumble.mudW = function (lx, lz) { return sstep(0.22, 0.42, noise2(lx * 0.0045 - 21, lz * 0.0045 + 9)) * (1 - sstep(RUMBLE.R - 300, RUMBLE.R - 180, Math.hypot(lx, lz))) * (1 - Rumble.hill(lx, lz) * 1.6); };
Rumble.hill = (lx, lz) => Math.exp(-((lx - 120) ** 2 + (lz + 60) ** 2) / (2 * 260 * 260));
Rumble.edge = (lx, lz) => Math.hypot(lx, lz) + noise2(lx * 0.002 + 3, lz * 0.002 - 8) * 120 + noise2(lx * 0.01, lz * 0.01) * 25;
Rumble.raw = function (x, z) {
  const lx = x - RUMBLE.X, lz = z - RUMBLE.Z, re = Rumble.edge(lx, lz), R = RUMBLE.R;
  if (re > R + 700) return -24;
  let h = 12 + fbm(lx * 0.0035 + 50, lz * 0.0035 - 20, 3) * 9;
  const hl = Rumble.hill(lx, lz); h += hl * 44;   /* Rumble Hill */
  h += Math.max(0, 1 - Math.abs(noise2(lx * 0.012 + 7, lz * 0.012 - 3)) * 2.2) * 4.5;   /* ridges */
  h += noise2(x * 0.07, z * 0.07) * 0.9 + noise2(x * 0.21 + 5, z * 0.21) * 0.35;   /* rough ground */
  h = lerp(h, 3.3 + noise2(x * 0.05, z * 0.05) * 0.25, clamp(Rumble.mudW(lx, lz), 0, 1));   /* the mud flats */
  h = lerp(h, 1.7 + noise2(lx * 0.02, lz * 0.02) * 0.4, sstep(R - 170, R - 40, re));   /* a strip of beach */
  const shelf = lerp(-2.8, -24, sstep(R + 40, R + 520, re));
  return lerp(h, shelf, sstep(R - 25, R + 60, re));
};
/* blended into the world's terrain (called from terrainNoRoad), with the mega-ramp corridors levelled */
Rumble.shape = function (x, z, h) {
  const lx = x - RUMBLE.X, lz = z - RUMBLE.Z, rr = Math.hypot(lx, lz);
  if (rr < RUMBLE.R + 900) { const w = 1 - sstep(RUMBLE.R + 450, RUMBLE.R + 850, rr); if (w > 0) h = Math.max(h, lerp(h, Rumble.raw(x, z), w)); }
  for (const F of Rumble.flats) { const u = (x - F.x) * F.ux + (z - F.z) * F.uz, v = (x - F.x) * -F.uz + (z - F.z) * F.ux; if (u < -30 || u > F.len + 30 || Math.abs(v) > F.w + 30) continue;
    const d = Math.max(-u, u - F.len, Math.abs(v) - F.w, 0), k = 1 - sstep(0, 30, d); if (k > 0) h = lerp(h, F.h, k); }
  return h;
};
Rumble.flats = [];
Rumble.on = function (x, z) { return Rumble.edge(x - RUMBLE.X, z - RUMBLE.Z) < RUMBLE.R - 30; };

/* ---------- planning (at world generation, before any chunk is built) ---------- */
Rumble.plan = function () {
  const R = RUMBLE.R, M = RUMBLE.MEGA, rnd = mulberry32(RUMBLE.SEED); Rumble.s = { x: RUMBLE.X, z: RUMBLE.Z, R };
  /* the mega ramps: along two lines from the island towards the main island, one each side of centre */
  const ux = -RUMBLE.X / Math.hypot(RUMBLE.X, RUMBLE.Z), uz = -RUMBLE.Z / Math.hypot(RUMBLE.X, RUMBLE.Z), px = -uz, pz = ux;
  const mainH = (x, z) => { const a = Rumble.s; Rumble.s = null; const h = terrainNoRoad(x, z); Rumble.s = a; return h; };
  for (const side of [1, -1]) {
    const ox = RUMBLE.X + px * M.OFF * side, oz = RUMBLE.Z + pz * M.OFF * side; let sI = 0, sM = 0;
    for (let s = 0; s < 4000; s += 5) { if (Rumble.raw(ox + ux * s, oz + uz * s) < 1.4) { sI = s; break; } }   /* the island's edge on this line */
    for (let s = sI + 100; s < 6000; s += 5) { if (mainH(ox + ux * s, oz + uz * s) > 2.2) { sM = s; break; } }   /* the main island's coast */
    if (!sI || !sM) continue;
    const P = (s) => ({ x: ox + ux * s, z: oz + uz * s });
    if (side === 1) {   /* main → island: launch on the main coast facing the island, land on the island */
      const lip = P(sM + 14), base = Math.max(3, mainH(lip.x + ux * 120, lip.z + uz * 120) * 0.35 + 3), E = P(sI - 34), lb = Math.max(3.5, Rumble.raw(E.x - ux * 150, E.z - uz * 150));
      Rumble.megas.push(Rumble.mega(lip, -ux, -uz, base, E, -ux, -uz, lb, 'to Rumble Rock'));
    } else {   /* island → main: launch on the island facing home, land beside the first ramp */
      const lip = P(sI - 16), base = Math.max(3.5, Rumble.raw(lip.x - ux * 150, lip.z - uz * 150)), E = P(sM + 40), lb = Math.max(3, mainH(E.x + ux * 120, E.z + uz * 120) * 0.35 + 3);
      Rumble.megas.push(Rumble.mega(lip, ux, uz, base, E, ux, uz, lb, 'to the main island'));
    }
  }
  /* the ramps on the island */
  const far = (x, z, d) => { for (const m of Rumble.megas) for (const F of m.fl) { const u = (x - F.x) * F.ux + (z - F.z) * F.uz, v = (x - F.x) * -F.uz + (z - F.z) * F.ux; if (u > -d && u < F.len + d && Math.abs(v) < F.w + d) return false; } return true; };
  for (let tries = 0; tries < 3000 && Rumble.ramps.length < RUMBLE.NRAMP; tries++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * (R - 200), x = RUMBLE.X + Math.cos(a) * d, z = RUMBLE.Z + Math.sin(a) * d, lx = x - RUMBLE.X, lz = z - RUMBLE.Z;
    if (Rumble.mudW(lx, lz) > 0.15 || Rumble.raw(x, z) < 3 || !far(x, z, 40)) continue;
    const g = Math.abs(Rumble.raw(x + 12, z) - Rumble.raw(x - 12, z)) + Math.abs(Rumble.raw(x, z + 12) - Rumble.raw(x, z - 12)); if (g > 7) continue;
    if (Rumble.ramps.some((q) => Math.hypot(q.x - x, q.z - z) < 48)) continue;
    const yaw = rnd() * TAU, t = rnd(), k = t < 0.55 ? 'kick' : t < 0.78 ? 'table' : 'whoops';
    const q = { k, x, z, ux: Math.sin(yaw), uz: Math.cos(yaw), w: k === 'whoops' ? 9 + rnd() * 3 : 6 + rnd() * 3.5, h: k === 'kick' ? 2 + rnd() * 2.6 : k === 'table' ? 2.4 + rnd() * 1.6 : 0.7 + rnd() * 0.35 };
    q.len = k === 'kick' ? 11 + rnd() * 9 : k === 'table' ? 36 + rnd() * 10 : 44 + rnd() * 14; q.up = 13; q.top = q.len - 26;
    q.x -= q.ux * q.len / 2; q.z -= q.uz * q.len / 2;   /* (x, z: where it starts) */
    Rumble.ramps.push(q);
  }
  for (const q of Rumble.ramps) Rumble.hashIn(Rumble.rh, q, q.x + q.ux * q.len / 2, q.z + q.uz * q.len / 2, q.len / 2 + q.w + 2);
  Rumble.planItems(rnd, far);
};
/* one mega ramp: lip position and facing, the ground it stands on, and its landing ramp (high end E, facing down the slope) */
Rumble.mega = function (lip, ux, uz, base, E, lux, luz, lbase, label) {
  const M = RUMBLE.MEGA, start = { x: lip.x - ux * M.L, z: lip.z - uz * M.L }, run = { x: start.x - ux * M.RUN, z: start.z - uz * M.RUN };
  const m = { label, lip, ux, uz, base, start, run, land: { x: E.x, z: E.z, ux: lux, uz: luz, base: lbase }, fl: [] };
  m.fl.push({ x: run.x, z: run.z, ux, uz, len: M.RUN + M.L + 6, w: M.W / 2 + 4, h: base });   /* the run-up and the ramp's footprint, levelled */
  m.fl.push({ x: E.x - lux * 12, z: E.z - luz * 12, ux: lux, uz: luz, len: M.LAND + M.LFLAT + 40, w: M.LW / 2 + 5, h: lbase });   /* the landing */
  Rumble.flats.push(...m.fl);
  /* the target: a point on the landing deck, a little way down from its top */
  const s = 12; m.tx = E.x + lux * s; m.tz = E.z + luz * s; m.ty = lbase + Rumble.landH(s);
  return m;
};
/* the launch kicker: curving up to a steep lip */
Rumble.kickH = (s) => { const M = RUMBLE.MEGA, t = clamp(s / M.L, 0, 1); return M.H * Math.pow(t, 1.7); };
/* the landing: from LH at the top down a slope that matches the flight, then easing out onto the flat */
Rumble.landH = (s) => { const M = RUMBLE.MEGA; if (s < 0) return M.LH * clamp(1 + s / 3, 0, 1); if (s <= M.LAND) return M.LH * (1 - s / M.LAND * 0.8); const t = clamp((s - M.LAND) / M.LFLAT, 0, 1); return M.LH * 0.2 * (1 - t) * (1 - t); };

/* ---------- the things to smash ---------- */
const rbL = (a) => a.map((v) => Math.pow(v, 2.2));   /* (colours are written as display colours; the renderer works in linear) */
const RB_KINDS = {
  crate: { r: 0.75, h: 1.2, cols: [[0.6, 0.42, 0.22], [0.52, 0.36, 0.2], [0.68, 0.5, 0.28]] },
  barrel: { r: 0.45, h: 1.1, cols: [[0.75, 0.12, 0.1], [0.12, 0.3, 0.7], [0.3, 0.38, 0.2], [0.85, 0.6, 0.1]] },
  hay: { r: 0.8, h: 0.9, cols: [[0.88, 0.74, 0.34], [0.8, 0.66, 0.3]] },
  cone: { r: 0.3, h: 0.75, cols: [[1, 0.42, 0.06]] },
  tyre: { r: 0.55, h: 0.9, cols: [[0.06, 0.06, 0.06]] },
  fence: { r: 1.3, h: 1.1, cols: [[0.58, 0.44, 0.28], [0.5, 0.38, 0.24]] }
};
for (const k in RB_KINDS) RB_KINDS[k].cols = RB_KINDS[k].cols.map(rbL);
Rumble.planItems = function (rnd, far) {
  const R = RUMBLE.R, add = (kind, x, z, y0, yaw) => { const K = RB_KINDS[kind]; Rumble.items.push({ kind, x, z, y0: y0 || 0, yaw: yaw || 0, r: K.r, h: K.h, col: K.cols[(rnd() * K.cols.length) | 0], alive: true }); };
  for (let c = 0; c < 95; c++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * (R - 140), x = RUMBLE.X + Math.cos(a) * d, z = RUMBLE.Z + Math.sin(a) * d;
    if (Rumble.raw(x, z) < 2.2 || !far(x, z, 12) || Rumble.rampAt(x, z, 6)) continue;
    const t = rnd(), yaw = rnd() * TAU, ux = Math.sin(yaw), uz = Math.cos(yaw);
    if (t < 0.22) { const n = 2 + ((rnd() * 3) | 0); for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) add('crate', x + ux * (j - (n - i - 1) / 2) * 1.3, z + uz * (j - (n - i - 1) / 2) * 1.3, i * 1.2, yaw); }   /* a crate pyramid */
    else if (t < 0.4) { for (let i = 0; i < 6 + rnd() * 8; i++) { const b = rnd() * TAU, e = rnd() * 3.5; add('barrel', x + Math.cos(b) * e, z + Math.sin(b) * e); } }
    else if (t < 0.55) { const n = 6 + ((rnd() * 7) | 0); for (let i = 0; i < n; i++) add('hay', x + uz * (i - n / 2) * 1.7, z - ux * (i - n / 2) * 1.7, 0, yaw); if (rnd() < 0.5) for (let i = 0; i < n - 1; i++) add('hay', x + uz * (i + 0.5 - n / 2) * 1.7, z - ux * (i + 0.5 - n / 2) * 1.7, 0.9, yaw); }
    else if (t < 0.7) { const n = 8 + ((rnd() * 8) | 0); for (let i = 0; i < n; i++) add('cone', x + ux * i * 6 + uz * (i % 2 ? 1.5 : -1.5), z + uz * i * 6 - ux * (i % 2 ? 1.5 : -1.5)); }
    else if (t < 0.82) { for (let k = 0; k < 2 + rnd() * 4; k++) { const b = rnd() * TAU, e = rnd() * 5, sx = x + Math.cos(b) * e, sz = z + Math.sin(b) * e; for (let i = 0; i < 2 + rnd() * 3; i++) add('tyre', sx, sz, i * 0.3); } }
    else { const n = 6 + ((rnd() * 8) | 0); for (let i = 0; i < n; i++) add('fence', x + ux * i * 2.7, z + uz * i * 2.7, 0, yaw); }
  }
  /* cones marking the ramps' run-ins, hay bales round the mega landings */
  for (const q of Rumble.ramps) if (q.k !== 'whoops') for (const s of [-1, 1]) add('cone', q.x - q.ux * 6 + q.uz * s * (q.w / 2 + 0.8), q.z - q.uz * 6 - q.ux * s * (q.w / 2 + 0.8));
  for (const m of Rumble.megas) { const L = m.land; for (let i = 0; i < 18; i++) for (const s of [-1, 1]) add('hay', L.x + L.ux * (RUMBLE.MEGA.LAND + 8 + i * 1.75) + L.uz * s * (RUMBLE.MEGA.LW / 2 + 3), L.z + L.uz * (RUMBLE.MEGA.LAND + 8 + i * 1.75) - L.ux * s * (RUMBLE.MEGA.LW / 2 + 3), 0, Math.atan2(L.ux, L.uz) + Math.PI / 2); }
  Rumble.items.forEach((it, i) => { it.i = i; Rumble.hashIn(Rumble.ih, it, it.x, it.z, it.r + 0.5); });
};
Rumble.hashIn = function (H, o, x, z, r) { for (let a = Math.floor((x - r) / 32); a <= Math.floor((x + r) / 32); a++) for (let b = Math.floor((z - r) / 32); b <= Math.floor((z + r) / 32); b++) { const k = a * 100003 + b; let L = H.get(k); if (!L) H.set(k, (L = [])); L.push(o); } };
Rumble.cell = (H, x, z) => H.get(Math.floor(x / 32) * 100003 + Math.floor(z / 32));

/* ---------- ramp heights ---------- */
Rumble.rampH = function (q, x, z) {
  const dx = x - q.x, dz = z - q.z, s = dx * q.ux + dz * q.uz, l = Math.abs(-dx * q.uz + dz * q.ux); if (l > q.w / 2 || s < 0 || s > q.len + 1.4) return 0;
  const side = sstep(q.w / 2, q.w / 2 - 0.7, l); let h;
  if (q.k === 'kick') h = s <= q.len ? q.h * Math.pow(s / q.len, 1.35) : q.h * (1 - (s - q.len) / 1.4);
  else if (q.k === 'table') h = s < q.up ? q.h * s / q.up : s < q.up + q.top ? q.h : s <= q.len ? q.h * (1 - (s - q.up - q.top) / 13) : 0;
  else h = s <= q.len ? q.h * Math.pow(Math.sin(Math.PI * s / 8.5), 2) : 0;
  return Math.max(0, h) * side;
};
Rumble.rampAt = function (x, z, pad) { for (const q of Rumble.ramps) { const dx = x - q.x, dz = z - q.z, s = dx * q.ux + dz * q.uz, l = Math.abs(-dx * q.uz + dz * q.ux); if (s > -pad && s < q.len + pad && l < q.w / 2 + pad) return q; } return null; };
/* a mega ramp's deck: its height above its base at (x, z), or -1 if not on it */
Rumble.megaH = function (m, x, z) {
  const M = RUMBLE.MEGA; let dx = x - m.start.x, dz = z - m.start.z, s = dx * m.ux + dz * m.uz, l = Math.abs(-dx * m.uz + dz * m.ux);
  let best = -1; if (l < M.W / 2 && s >= 0 && s <= M.L) best = m.base + Rumble.kickH(s);
  const L = m.land; dx = x - L.x; dz = z - L.z; s = dx * L.ux + dz * L.uz; l = Math.abs(-dx * L.uz + dz * L.ux);
  if (l < M.LW / 2 && s >= -3 && s <= M.LAND + M.LFLAT) best = Math.max(best, L.base + Rumble.landH(s));
  return best;
};

/* ---------- the ground: mud and loose dirt on the island, the ramps, the mega ramps (called from groundAt) ---------- */
Rumble.ground = function (x, z, o) {
  const lx = x - RUMBLE.X, lz = z - RUMBLE.Z;
  if (Math.abs(lx) < RUMBLE.R + 60 && Math.abs(lz) < RUMBLE.R + 60 && !o.road && o.h > 0.6) {
    const mud = Rumble.mudW(lx, lz);
    if (mud > 0.3) { o.mu = lerp(o.mu, 0.42, mud); o.rr = lerp(o.rr, 0.17, mud); o.rough = Math.max(o.rough, 0.55); o.loose = Math.max(o.loose || 0, mud); o.mud = mud; }
    else if (Rumble.on(x, z)) { o.mu = Math.min(o.mu, 0.7); o.rr = Math.max(o.rr, 0.05); o.rough = Math.max(o.rough, 0.42); o.loose = Math.max(o.loose || 0, 0.6); }
    const L = Rumble.cell(Rumble.rh, x, z); if (L) for (const q of L) { const h = Rumble.rampH(q, x, z); if (h > 0) { o.h += h; o.mu = Math.max(o.mu, 0.85); o.rough = 0.1; } }
  }
  for (const m of Rumble.megas) { const h = Rumble.megaH(m, x, z); if (h > o.h - 0.3 && h > -0.5) { o.h = Math.max(o.h, h); o.mu = 1; o.rr = 0.02; o.rough = 0.02; o.road = true; o.water = false; } }
};
/* ground colour (04_chunks.js terrainColor): dark mud in the flats, dusty brown dirt, grey rock on the hill */
const RB_MUD = lc(0x2b1d12), RB_DIRT = lc(0x5e3f26), RB_ROCK = lc(0x5c5852), RB_PACK = lc(0x7a5a3a);
Rumble.tint = function (x, z, h, slope, c) {
  const lx = x - RUMBLE.X, lz = z - RUMBLE.Z;
  if (Math.abs(lx) < RUMBLE.R + 80 && Math.abs(lz) < RUMBLE.R + 80 && h > 1.2) {
    const k = 1 - sstep(RUMBLE.R - 200, RUMBLE.R - 60, Rumble.edge(lx, lz)); if (k > 0) {
      c.lerp(RB_DIRT, 0.97 * k); c.multiplyScalar(1 + 0.18 * k * noise2(x * 0.03, z * 0.03));
      c.lerp(RB_ROCK, sstep(0.25, 0.5, slope) * 0.7 * k);
      const m = Rumble.mudW(lx, lz); if (m > 0) c.lerp(RB_MUD, sstep(0.2, 0.6, m) * 0.9 * k);
    }
  }
  for (const F of Rumble.flats) { const u = (x - F.x) * F.ux + (z - F.z) * F.uz, v = Math.abs((x - F.x) * -F.uz + (z - F.z) * F.ux); if (u > -4 && u < F.len + 4 && v < F.w + 2) c.lerp(RB_PACK, 0.8 * (1 - sstep(F.w - 3, F.w + 2, v))); }
};
/* nothing grows on a ramp, a run-up, a landing or a pile of crates */
Rumble.clearTree = function (x, z) {
  if (Rumble.rampAt(x, z, 8)) return true;
  for (const F of Rumble.flats) { const u = (x - F.x) * F.ux + (z - F.z) * F.uz, v = (x - F.x) * -F.uz + (z - F.z) * F.ux; if (u > -14 && u < F.len + 14 && Math.abs(v) < F.w + 10) return true; }
  const L = Rumble.cell(Rumble.ih, x, z); if (L) for (const it of L) if (Math.hypot(it.x - x, it.z - z) < it.r + 4) return true;
  return false;
};

/* ---------- the road to the mega ramp ---------- */
Rumble.spur = function () {
  const m = Rumble.megas.find((q) => q.label === 'to Rumble Rock'); if (!m) return; let best = null, bd = 1e18;
  for (const r of roads) if (!r.bridge && r.isle !== 2 && !r.spur) for (const p of r.pts) { const d = (p.x - m.run.x) ** 2 + (p.z - m.run.z) ** 2; if (d < bd) { bd = d; best = p; } }
  if (!best || bd > 2500 * 2500) return;
  const sx = m.run.x - m.ux * 6, sz = m.run.z - m.uz * 6, L = Math.hypot(best.x - sx, best.z - sz), n = Math.max(3, Math.round(L / 30)), mid = [{ x: m.run.x + m.ux * 4, z: m.run.z + m.uz * 4 }, { x: sx, z: sz }];
  for (let i = 1; i < n; i++) { const t = i / n, dev = Math.sin(Math.PI * t) * L * 0.06 * noise2(t * 2.1 + 1.3, 5.5); mid.push({ x: sx + (best.x - sx) * t - (best.z - sz) / L * dev, z: sz + (best.z - sz) * t + (best.x - sx) / L * dev }); }
  mid.push({ x: best.x, z: best.z }); const pts = resample(mid, 30), N = pts.length, h = new Float32Array(N);
  for (let i = 0; i < N; i++) h[i] = terrainNoRoad(pts[i].x, pts[i].z);
  for (let pass = 0; pass < 6; pass++) { const t = Float32Array.from(h); for (let i = 2; i < N - 2; i++) h[i] = (t[i - 2] + 2 * t[i - 1] + 3 * t[i] + 2 * t[i + 1] + t[i + 2]) / 9; }
  h[0] = m.base + 0.07; h[N - 1] = best.h; for (let pass = 0; pass < 3; pass++) { for (let i = 1; i < N - 1; i++) h[i] = clamp(h[i], h[i - 1] - 2.2, h[i - 1] + 2.2); for (let i = N - 2; i > 0; i--) h[i] = clamp(h[i], h[i + 1] - 2.2, h[i + 1] + 2.2); }
  for (let i = 0; i < N; i++) pts[i].h = Math.max(h[i], 2.4); pts[0].h = m.base + 0.07; pts[N - 1].h = best.h;
  Rumble.road = addRoad('st', pts, 5, { name: 'Mega Ramp Road', spur: true, isle: 1 });
};

/* ---------- building what you see (when you come near) ---------- */
Rumble.build = function () {
  if (Rumble.built) return; Rumble.built = true; const grp = Rumble.group = new THREE.Group(); scene.add(grp);
  const gb = new GB(0, 0), col = (r, g, b) => _rbC.setRGB(r, g, b);
  /* ramps: a deck that follows the profile, sides down into the ground */
  const deck = (q, prof, len, w, base, colTop, colSide) => {
    const n = Math.max(6, Math.ceil(len / 1.2)), pts = [];
    for (let i = 0; i <= n; i++) { const s = len * i / n, x = q.x + q.ux * s, z = q.z + q.uz * s, px = q.uz * w / 2, pz = -q.ux * w / 2, b0 = base == null ? terrainHeight(x + px, z + pz) : base, b1 = base == null ? terrainHeight(x - px, z - pz) : base, hh = prof(s);
      pts.push({ x, z, px, pz, y0: b0 + hh, y1: b1 + hh, g0: b0 - 0.6, g1: b1 - 0.6 }); }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], sh = 0.85 + 0.15 * ((i % 4) / 3);
      gb.quadA([a.x + a.px, a.y0 + 0.02, a.z + a.pz], [b.x + b.px, b.y0 + 0.02, b.z + b.pz], [b.x - b.px, b.y1 + 0.02, b.z - b.pz], [a.x - a.px, a.y1 + 0.02, a.z - a.pz], 0, 1, 0, colTop[0] * sh, colTop[1] * sh, colTop[2] * sh);
      gb.quadA([a.x + a.px, a.g0, a.z + a.pz], [b.x + b.px, b.g0, b.z + b.pz], [b.x + b.px, b.y0, b.z + b.pz], [a.x + a.px, a.y0, a.z + a.pz], q.uz, 0, -q.ux, colSide[0], colSide[1], colSide[2]);
      gb.quadA([a.x - a.px, a.g1, a.z - a.pz], [b.x - b.px, b.g1, b.z - b.pz], [b.x - b.px, b.y1, b.z - b.pz], [a.x - a.px, a.y1, a.z - a.pz], -q.uz, 0, q.ux, colSide[0], colSide[1], colSide[2]);
    }
    const e = pts[n]; if (e.y0 - e.g0 > 0.8) gb.quadA([e.x + e.px, e.g0, e.z + e.pz], [e.x - e.px, e.g1, e.z - e.pz], [e.x - e.px, e.y1, e.z - e.pz], [e.x + e.px, e.y0, e.z + e.pz], q.ux, 0, q.uz, colSide[0] * 0.8, colSide[1] * 0.8, colSide[2] * 0.8);
  };
  const WOOD = rbL([0.6, 0.45, 0.28]), WOODS = rbL([0.36, 0.26, 0.17]), DIRT = rbL([0.48, 0.36, 0.23]), DIRTS = rbL([0.36, 0.26, 0.17]), STEEL = rbL([0.4, 0.42, 0.45]), STEELD = rbL([0.24, 0.25, 0.27]);
  for (const q of Rumble.ramps) q.k === 'whoops' ? deck(q, (s) => Rumble.rampH(q, q.x + q.ux * s, q.z + q.uz * s), q.len, q.w, null, DIRT, DIRTS) : deck(q, (s) => Rumble.rampH(q, q.x + q.ux * s, q.z + q.uz * s), q.len + (q.k === 'kick' ? 0 : 0), q.w, null, q.k === 'kick' ? WOOD : DIRT, q.k === 'kick' ? WOODS : DIRTS);
  /* mega ramps: steel decks on pillars, red-and-white lips, landing ramps */
  const M = RUMBLE.MEGA;
  for (const m of Rumble.megas) {
    deck({ x: m.start.x, z: m.start.z, ux: m.ux, uz: m.uz }, Rumble.kickH, M.L, M.W, m.base, STEEL, STEELD);
    const L = m.land; deck({ x: L.x - L.ux * 3, z: L.z - L.uz * 3, ux: L.ux, uz: L.uz }, (s) => Rumble.landH(s - 3), M.LAND + M.LFLAT + 3, M.LW, L.base, STEEL, STEELD);
    for (let k = 0; k < 8; k++) { const s = M.L - 0.4, x = m.start.x + m.ux * s + m.uz * (k - 3.5) / 8 * M.W, z = m.start.z + m.uz * s - m.ux * (k - 3.5) / 8 * M.W, y = m.base + Rumble.kickH(s);
      const c = k % 2 ? rbL([0.9, 0.1, 0.08]) : [0.9, 0.9, 0.9]; gb.box(x - 0.85, y, z - 0.85, x + 0.85, y + 0.08, z + 0.85, c[0], c[1], c[2]); }
    for (let i = 1; i < 6; i++) for (const sd of [-1, 1]) { const s = M.L * i / 6, x = m.start.x + m.ux * s + m.uz * sd * M.W / 2, z = m.start.z + m.uz * s - m.ux * sd * M.W / 2, y = m.base + Rumble.kickH(s); gb.box(x - 0.3, m.base - 8, z - 0.3, x + 0.3, y, z + 0.3, STEELD[0], STEELD[1], STEELD[2]); }
    /* the sign at the start of the run-up */
    const sx = m.run.x + m.uz * (M.W / 2 + 4), sz = m.run.z - m.ux * (M.W / 2 + 4), sy = terrainHeight(sx, sz); gb.box(sx - 0.15, sy, sz - 0.15, sx + 0.15, sy + 5, sz + 0.15, 0.2, 0.2, 0.22);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.2), new THREE.MeshBasicMaterial({ map: Rumble.signTex('MEGA RAMP', m.label), side: THREE.DoubleSide })); sg.position.set(sx, sy + 5.6, sz); sg.rotation.y = Math.atan2(m.ux, m.uz) + Math.PI; grp.add(sg);
  }
  const mesh = gb.mesh(MAT.prop, true, true); grp.add(mesh);
  /* the props: one instanced mesh per kind */
  const geo = { crate: new THREE.BoxGeometry(1.2, 1.2, 1.2), barrel: new THREE.CylinderGeometry(0.42, 0.42, 1.1, 12), hay: new THREE.CylinderGeometry(0.62, 0.62, 1.5, 12).rotateZ(Math.PI / 2), cone: new THREE.ConeGeometry(0.28, 0.75, 10), tyre: new THREE.CylinderGeometry(0.52, 0.52, 0.3, 14), fence: new THREE.BoxGeometry(2.6, 1.1, 0.14) };
  Rumble.inst = {}; const by = {}; for (const it of Rumble.items) (by[it.kind] || (by[it.kind] = [])).push(it);
  for (const k in by) {
    const L = by[k], im = new THREE.InstancedMesh(geo[k], new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), L.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false;
    L.forEach((it, j) => { it.slot = j; it.y = terrainHeight(it.x, it.z) + Rumble.rampAt(it.x, it.z, 0) * 0 + it.y0; Rumble.place(im, it); im.setColorAt(j, col(it.col[0], it.col[1], it.col[2])); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; grp.add(im); Rumble.inst[k] = im;
  }
  grp.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); }); grp.updateMatrixWorld(true);
};
const _rbC = new THREE.Color(), _rbM = new THREE.Matrix4(), _rbQ = new THREE.Quaternion(), _rbP = new THREE.Vector3(), _rbS = new THREE.Vector3(), _rbY = new THREE.Vector3(0, 1, 0);
Rumble.place = function (im, it) { if (!it.alive) _rbS.set(0, 0, 0); else _rbS.set(1, 1, 1); _rbQ.setFromAxisAngle(_rbY, it.yaw); _rbP.set(it.x, it.y + (it.kind === 'tyre' ? 0.15 : it.h / 2) - 0.02, it.z); _rbM.compose(_rbP, _rbQ, _rbS); im.setMatrixAt(it.slot, _rbM); };
Rumble.signTex = function (a, b) { const c = mkCanvas(512, 160), x = c.getContext('2d'); x.fillStyle = '#ffcf1a'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#111'; x.fillRect(8, 8, 496, 144); x.fillStyle = '#ffcf1a'; x.textAlign = 'center'; x.font = 'bold 64px sans-serif'; x.fillText(a, 256, 78); x.font = 'bold 34px sans-serif'; x.fillStyle = '#fff'; x.fillText(b + ' ➜', 256, 128); return canvasTex(c, true, false); };

/* ---------- hitting things (06_car.js collideStatic) ---------- */
Rumble.collide = function (c, px, pz, R, P) {
  if (!Rumble.built) return; const L = Rumble.cell(Rumble.ih, px, pz); if (!L) return;
  for (const it of L) {
    if (!it.alive) continue; const dx = px - it.x, dz = pz - it.z, rr = it.r + R, d2 = dx * dx + dz * dz; if (d2 >= rr * rr || c.y > it.y + it.h + 0.3 || c.y + 2.5 < it.y) continue;
    const sp = Math.hypot(c.vx, c.vz);
    if (sp > 1.6) { Rumble.smash(it, c); if (it.kind !== 'cone') { const k = it.kind === 'fence' || it.kind === 'cone' ? 0.995 : 0.975; c.vx *= k; c.vz *= k; c.speed *= k; } continue; }
    const d = Math.sqrt(d2) || 0.01; contact(c, px, pz, dx / d, dz / d, rr - d, 0, 0, P);
  }
};
Rumble.smash = function (it, c) {
  it.alive = false; const im = Rumble.inst[it.kind]; Rumble.place(im, it); im.instanceMatrix.needsUpdate = true; Rumble.smashed = (Rumble.smashed || 0) + 1;
  /* a whole crate pyramid goes when you hit any of it (the ones above fall with it) */
  if (it.kind === 'crate' || it.kind === 'tyre') for (const o of Rumble.cell(Rumble.ih, it.x, it.z) || []) if (o.alive && o.kind === it.kind && o.y0 > it.y0 && Math.hypot(o.x - it.x, o.z - it.z) < 0.4) Rumble.smash(o, c);
  Timber.init(); const vx = c.vx, vz = c.vz, rnd = Math.random, K = it.col, y = it.y + it.h / 2;
  if (it.kind === 'barrel' || it.kind === 'tyre' || it.kind === 'cone') { Timber.add(0, it.x, y, it.z, vx * 0.7 + (rnd() - 0.5) * 3, 3 + rnd() * 4, vz * 0.7 + (rnd() - 0.5) * 3, it.r * 2, it.kind === 'tyre' ? 0.3 : it.h, it.r * 2, K, 0.5, 0.4, vx, vz); }
  const nS = it.kind === 'crate' ? 10 : it.kind === 'fence' ? 8 : it.kind === 'hay' ? 4 : 3;
  for (let i = 0; i < nS; i++) { const a = rnd() * TAU, s = 2 + rnd() * 5; Timber.add(1, it.x, y + (rnd() - 0.3) * it.h, it.z, vx * 0.5 + Math.cos(a) * s, 2 + rnd() * 4, vz * 0.5 + Math.sin(a) * s, 0.08 + rnd() * 0.1, 0.3 + rnd() * 0.5, 0.05, K, 0.5, 1); }
  if (it.kind === 'hay') for (let i = 0; i < 8; i++) { const a = rnd() * TAU, s = 1 + rnd() * 3; Timber.add(2, it.x, y, it.z, vx * 0.3 + Math.cos(a) * s, 1 + rnd() * 2, vz * 0.3 + Math.sin(a) * s, 0.4, 0.3, 0.4, K, 0, 2); }
  if (Snd.ok && (Rumble.sndT || 0) < App.time) { Rumble.sndT = App.time + 0.06; const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.12, it.kind === 'barrel' ? 0.5 : 0.35, it.kind === 'barrel' ? 200 : 600, it.kind === 'barrel' ? 1400 : 4000, Snd.sfx); }
};

/* ---------- every frame: build when near, the island greeting, mud spray, and the mega jump ---------- */
Rumble.update = function (dt) {
  if (!Rumble.s) return; const c = car, near = Math.hypot(Pl.x - RUMBLE.X, Pl.z - RUMBLE.Z) < RUMBLE.R + 2200;
  if (near && !Rumble.built) Rumble.build();
  const on = Rumble.on(Pl.x, Pl.z); if (on && !Rumble.onIsle && App.mode === 'play') UI.banner('Off-road island · ramps, mud, things to smash', RUMBLE.NAME.toUpperCase()); Rumble.onIsle = on;
  Rumble.soft = Math.max(0, Rumble.soft - dt);
  if (Foot.on || Fly.on || Boat.on || Rally.on || Race.on) { Rumble.fly = null; return; }
  /* mud spray */
  if (on && !c.air && Math.abs(c.speed) > 6) { groundAt(c.x, c.z, _rbG); if (_rbG.mud > 0.4 && Math.random() < dt * 30) { const s = Math.sin(c.yaw), co = Math.cos(c.yaw); emit(Part.smoke, c.x - s * 2, c.y + 0.3, c.z - co * 2, -c.vx * 0.15 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, -c.vz * 0.15 + (Math.random() - 0.5) * 2, 0.9, 0.6, 1.2, 0.22, 0.16, 0.1, 0.9, 6); } }
  /* the mega jump: leave the lip of a mega ramp going forwards and you are flown onto its landing ramp */
  /* touched down: the landing ramp's arrester bleeds the speed off */
  if (Rumble.brake > 0) { Rumble.brake -= dt; const sp = Math.hypot(c.vx, c.vz); if (!c.air && sp > RUMBLE.MEGA.CAP) { const k = Math.max(RUMBLE.MEGA.CAP / sp, Math.exp(-dt * 3)); c.vx *= k; c.vz *= k; c.speed *= k; } }
  const F = Rumble.fly;
  if (!F) {
    for (const m of Rumble.megas) {
      const dx = c.x - m.start.x, dz = c.z - m.start.z, s = dx * m.ux + dz * m.uz, l = Math.abs(-dx * m.uz + dz * m.ux), fw = c.vx * m.ux + c.vz * m.uz;
      if (s > RUMBLE.MEGA.L - 2.5 && s < RUMBLE.MEGA.L + 6 && l < RUMBLE.MEGA.W / 2 + 1 && fw > 7 && c.y > m.base + RUMBLE.MEGA.H - 3) { Rumble.launch(m); break; }
    }
    return;
  }
  F.t += dt; const tr = F.T - F.t;
  if (tr > 0.12) {
    /* re-aimed every frame: across the ground, slowing steadily from the launch speed to VE at the touchdown; up and down, a floaty arc */
    const dx = F.m.tx - c.x, dz = F.m.tz - c.z, dy = F.m.ty + 0.6 - c.y, d = Math.hypot(dx, dz) || 1, v = Math.max(RUMBLE.MEGA.VE * 0.5, 2 * d / tr - RUMBLE.MEGA.VE);
    c.vx = dx / d * v; c.vz = dz / d * v; c.vy = (dy + 0.5 * F.g * tr * tr) / tr; c.air = true; c.speed = Math.hypot(c.vx, c.vz);
    c.yaw += angDiff(c.yaw, Math.atan2(c.vx, c.vz)) * Math.min(1, dt * 3); c.w = 0; c.roll *= Math.exp(-dt * 3); Rumble.soft = 2;
  } else if (!c.air || F.t > F.T + 2) {
    /* down: bleed the speed off on the landing ramp */
    Rumble.fly = null; Rumble.soft = 1.5; Rumble.brake = 3; UI.toast(F.m.label === 'to Rumble Rock' ? 'Welcome to Rumble Rock!' : 'Back on the main island', 'good');
  }
};
const _rbG = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false, loose: 0, mud: 0 };
Rumble.launch = function (m) {
  const c = car, M = RUMBLE.MEGA, D = Math.hypot(m.tx - c.x, m.tz - c.z), T = 2 * D / (M.V0 + M.VE), g = 8 * M.PEAK / (T * T);
  Rumble.fly = { m, t: 0, T, g }; Rumble.soft = T + 2; c.air = true; Rumble.jumps = (Rumble.jumps || 0) + 1;
  UI.banner(Math.round(D) + ' m ' + m.label, 'MEGA JUMP!'); Cam.shake = Math.max(Cam.shake, 1.2);
  for (let i = 0; i < 30; i++) emit(Part.spark, c.x, c.y + 0.4, c.z, (Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8, 0.6, 0.5, 0, 1, 0.7, 0.2, 1, 9);
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 1.2, 0.5, 100, 1800, Snd.sfx); Snd.tone(t, 110, 0.8, 'sawtooth', 0.15, 900, 0.01, Snd.sfx); }
};
