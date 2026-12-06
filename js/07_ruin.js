/* ================= WRECKED BUILDINGS: knock them down, get sued, build them back =================
   Every ordinary building in town (homes, shops, offices, towers, sheds and barns; not the hospital, the jail, the venues or the other special
   places) can take only so much. Each hard crash into it wears it down (07_bdmg.js reports the hit: a car by how fast it struck, an aircraft
   by a lot); past its limit it comes down. Any aircraft that touches one, however slowly, brings it down. The walls pancake floor by floor with a lean away from the blow, a cloud of dust rolls out across the
   street, and what is left is a heap of rubble where it stood. Its collision goes with it, and its door.
   Then the city sues. A notice of claim for what it costs to put it back: pay it, take the court order to rebuild it yourself, or leave it for
   later (ten minutes of play to settle, then the city takes what it can from your account and rebuilds it itself).
   Rebuilding is a run of quick-time jobs on site: pour the concrete (timing), hoist the steel (mash), rivet the beams (arrow code), level the
   floor (balance), lower the crane load (reaction). Each job done raises the building another stage out of the rubble; each one botched is
   wasted materials, added to your bill. Finish and the case is closed. Walk away and the work so far stays done.
   A building the city rebuilds (paid for, or knocked down by something other than you: 05_quake.js) comes back on its own after a few minutes.
   The state lives in save.ruin (lots by key "town:i:j:a:b", the same keys as 08_int_bld.js). */
const Ruin = { anims: [], pend: [], site: null, el: null, mode: '', orb: 0, near: null, chipT: 0, padPrev: {}, q: null };
const RUIN_DUE = 600, RUIN_CITY = 240;   /* seconds of play to settle a claim; how long city crews take */
const RUIN_COL = [[0.42, 0.4, 0.37], [0.33, 0.31, 0.29], [0.46, 0.27, 0.2], [0.5, 0.48, 0.44], [0.26, 0.25, 0.24], [0.45, 0.41, 0.34]].map((c) => ({ r: c[0], g: c[1], b: c[2] }));
let RUIN_BOX = null;

/* ---------- save ---------- */
Ruin.S = function () {
  if (save.ruin) return save.ruin;
  let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.ruin; } catch (e) { r = null; }   /* (loadSave keeps only what it knows) */
  const o = { clock: 0, lots: {}, cases: 0, rebuilt: 0, paid: 0, fines: 0 };
  if (r && typeof r === 'object') {
    for (const k of ['clock', 'cases', 'rebuilt', 'paid', 'fines']) o[k] = Math.max(0, +r[k] || 0);
    for (const k of Object.keys(r.lots || {}).slice(0, 300)) { const e = r.lots[k]; if (!/^\d+:\d+:\d+:\d:\d$/.test(k) || !e || typeof e !== 'object') continue;
      o.lots[k] = { st: ['suit', 'city'].includes(e.st) ? e.st : 'city', by: e.by === 'you' ? 'you' : 'quake', claim: Math.max(0, +e.claim || 0), fine: Math.max(0, +e.fine || 0), due: +e.due || 0, fixAt: +e.fixAt || 0,
        k: clamp(+e.k || 0.02, 0.02, 1), stage: Math.max(0, e.stage | 0), lx: clamp(+e.lx || 0, -8, 8), lz: clamp(+e.lz || 0, -8, 8), x: +e.x || 0, z: +e.z || 0, name: String(e.name || 'a building').slice(0, 60), town: String(e.town || '').slice(0, 40), seen: !!e.seen, kmh: Math.max(0, e.kmh | 0), cno: e.cno | 0, air: !!e.air }; }
  }
  save.ruin = o; return o;
};

/* ---------- which lots can come down (called by genTownLots for every lot it fills) ---------- */
Ruin.lot = function (ch, T, i, j, a, b, lx0, lz0, ls, y, b0, c0) {
  const key = T.id + ':' + i + ':' + j + ':' + a + ':' + b, rec = Bld.lots.get(key); if (!rec || rec.special || !rec.cat) return;
  const L = { key, ch, rec, x0: lx0 - 0.4, z0: lz0 - 0.4, x1: lx0 + ls + 0.4, z1: lz0 + ls + 0.4, y, boxes: ch.cols.b.slice(b0), cyls: ch.cols.c.slice(c0), vs: null, top: 0, rub: null };
  if (!L.boxes.length) return;
  for (const o of L.boxes) { o.lot = L; L.top = Math.max(L.top, o[4] + o[6] - y); L.x0 = Math.min(L.x0, o[0] - 1.6); L.z0 = Math.min(L.z0, o[1] - 1.6); L.x1 = Math.max(L.x1, o[2] + 1.6); L.z1 = Math.max(L.z1, o[3] + 1.6); }
  for (const o of L.cyls) o.lot = L;   /* (what it shows is caught within its solids and a little more: a tower can be wider than its lot, and awnings and signs stand out from the wall) */
  (ch.lots || (ch.lots = [])).push(L);
};
/* how much it takes: a small house falls to one crash at about 150 km/h (or two at 100), an office block to two or three, a tower to an aircraft */
Ruin.hp = function (L) { const R = L.rec; return 80 + (R.x1 - R.x0) * (R.z1 - R.z0) * 0.22 + L.top * 8; };
Ruin.carDmg = function (v) { return Math.pow(Math.max(0, v - 6), 1.5) * 0.9; };
Ruin.planeDmg = function (sp) { return 300 + sp * 9; };
Ruin.claimOf = function (L, air) { const R = L.rec; return Math.round((4000 + (R.x1 - R.x0) * (R.z1 - R.z0) * L.top * 1.6) * (air ? 1.4 : 1) / 50) * 50; };
Ruin.lotAt = function (key) { for (const ch of Chunks.map.values()) if (ch.lots) for (const L of ch.lots) if (L.key === key) return L; return null; };
Ruin.isBldMat = function (m) { return m === MAT.build || m === MAT.prop || m === MAT.foliage || m === MAT.neon || m === MAT.win || m === MAT.halo || (MAT.bv && Object.values(MAT.bv).includes(m)); };

/* ---------- a hit (07_bdmg.js): wear it down, bring it down ---------- */
Ruin.hit = function (o, dmg, vx, vz, how) {
  if (!o || !o.lot || !(dmg > 0)) return false; const L = o.lot, R = L.rec; if (R.down || Ruin.anims.some((A) => A.L === L)) return false;
  if (Ruin.off || Race.on || Rally.on || Derby.on || Drag.on) return false;   /* (Ruin.off: tests of the marks alone) */
  R.dmg = (R.dmg || 0) + dmg; const hp = Ruin.hp(L);
  if (R.dmg >= hp || (how && how.air)) {   /* an aircraft brings any of them down, however it hits */ Ruin.fall(L, 'you', vx || 0, vz || 0, how); return true; }
  if (R.dmg > hp * 0.55 && !R.warned) { R.warned = true; UI.toast('🏚 The building groans · one more like that and it comes down', 'bad'); Ruin.dust(L, 10, 0.5); }
  return false;
};

/* ---------- the vertices of a lot: what it shows, wherever the chunk baked it (walls, props, facade, neon, window glow) ---------- */
Ruin.verts = function (L) {
  if (L.vs) return L.vs; L.objs = []; const ch = L.ch, X0 = L.x0 - ch.x0, X1 = L.x1 - ch.x0, Z0 = L.z0 - ch.z0, Z1 = L.z1 - ch.z0, Y = L.y + 0.12; L.vs = []; let top = 0;
  for (const m of ch.group.children) {
    if (!m.isMesh || m.userData.rub) continue;
    if (m.position.x || m.position.z || m.position.y) {   /* a sign or panel placed on its own (04_bvar.js bvPlane, shop and venue boards): it falls as a whole */
      const q = m.position; if (q.x > X0 && q.x < X1 && q.z > Z0 && q.z < Z1 && q.y > Y) { L.objs = L.objs || []; L.objs.push({ m, x: q.x, y: q.y, z: q.z }); top = Math.max(top, q.y - L.y); }
      continue;
    }
    if (m.isInstancedMesh || !Ruin.isBldMat(m.material)) continue;
    const A = m.geometry.attributes.position, p = A.array, idx = [];
    for (let i = 0; i < p.length; i += 3) { const x = p[i], z = p[i + 2]; if (x > X0 && x < X1 && z > Z0 && z < Z1 && p[i + 1] > Y) idx.push(i); }
    if (!idx.length) continue;
    const I = new Int32Array(idx), O = new Float32Array(idx.length * 3);
    for (let k = 0; k < I.length; k++) { O[k * 3] = p[I[k]]; O[k * 3 + 1] = p[I[k] + 1]; O[k * 3 + 2] = p[I[k] + 2]; top = Math.max(top, O[k * 3 + 1] - L.y); }
    L.vs.push({ A, I, O });
  }
  L.top = Math.max(L.top, top, 3); return L.vs;
};
/* k = how much of its height stands (1 whole, 0.02 flat); the lean shifts each point by its height */
Ruin.pose = function (L, k, lx, lz) {
  const y0 = L.y, H = L.top;
  for (const S of Ruin.verts(L)) {
    const p = S.A.array, I = S.I, O = S.O;
    for (let n = 0; n < I.length; n++) { const hh = O[n * 3 + 1] - y0, f = hh / H, i = I[n]; p[i] = O[n * 3] + lx * f; p[i + 1] = y0 + hh * k; p[i + 2] = O[n * 3 + 2] + lz * f; }
    S.A.needsUpdate = true;
  }
  for (const o of L.objs || []) { const hh = o.y - y0, f = hh / H; o.m.position.set(o.x + lx * f, y0 + hh * k, o.z + lz * f); o.m.visible = k > 0.15; o.m.updateMatrix(); }
  L.k = k;
};
/* colliders and door off (down) or back (up) */
Ruin.solid = function (L, on) {
  for (const o of L.boxes) { if (!on) { if (o.yt0 == null) o.yt0 = o[4]; o[4] = o[5] - 60; } else if (o.yt0 != null) { o[4] = o.yt0; o.yt0 = null; } }
  for (const o of L.cyls) { if (!on) { if (o.yt0 == null) o.yt0 = o[4]; o[4] = o[3] - 60; } else if (o.yt0 != null) { o[4] = o.yt0; o.yt0 = null; } }
  L.rec.down = !on;
};
/* the heap of rubble where it stood: broken slabs, blocks and bars, heaped highest in the middle */
Ruin.pile = function (L, lx, lz) {
  if (L.rub) return L.rub; if (!RUIN_BOX) RUIN_BOX = ni(new THREE.BoxGeometry(1, 1, 1));
  const R = L.rec, ch = L.ch, g = new GB(ch.x0, ch.z0, false), r = mulberry32((ihash(R.x0 * 3.1, R.z0 * 1.7, 91) * 4294967296) >>> 0);
  const cx = (R.x0 + R.x1) / 2 + lx * 0.45, cz = (R.z0 + R.z1) / 2 + lz * 0.45, hw = (R.x1 - R.x0) / 2 + 1 + Math.abs(lx) * 0.4, hd = (R.z1 - R.z0) / 2 + 1 + Math.abs(lz) * 0.4, hp = clamp(L.top * 0.16, 1.6, 6);
  const n = clamp(Math.round(hw * hd / 2.2), 30, 170);
  for (let k = 0; k < n; k++) {
    const u = r() * 2 - 1, v = r() * 2 - 1, d = Math.max(Math.abs(u), Math.abs(v)), top = hp * (1 - d * d) * (0.55 + r() * 0.6) + 0.25, s = 0.6 + r() * (k < n * 0.15 ? 4 : 2), slab = k < n * 0.15;
    _m4.makeRotationFromEuler(_e.set((r() - 0.5) * (slab ? 0.7 : 1.2), r() * TAU, (r() - 0.5) * (slab ? 0.7 : 1.2)));
    _m4.scale(_s3.set(s, slab ? 0.35 + r() * 0.3 : Math.min(top, s * 0.7) + 0.2, s * (0.4 + r() * 0.7))); _m4.setPosition(cx + u * hw, top * 0.55, cz + v * hd);
    g.geo(RUIN_BOX, _m4, RUIN_COL[(r() * RUIN_COL.length) | 0], 0.3);
  }
  /* bent reinforcing bars sticking out */
  for (let k = 0; k < Math.min(24, n / 5); k++) { _m4.makeRotationFromEuler(_e.set((r() - 0.5) * 1.6, r() * TAU, (r() - 0.5) * 1.6)); _m4.scale(_s3.set(0.07, 1.5 + r() * 2.5, 0.07)); _m4.setPosition(cx + (r() * 2 - 1) * hw * 0.8, hp * 0.6, cz + (r() * 2 - 1) * hd * 0.8); g.geo(RUIN_BOX, _m4, { r: 0.24, g: 0.2, b: 0.18 }, 0); }
  const m = g.mesh(MAT.prop, true, true); m.userData.rub = true; m.position.set(0, L.y, 0); m.matrixAutoUpdate = false; m.scale.y = 0.01; m.updateMatrix(); ch.group.add(m); L.rub = m; return m;
};
Ruin.pileK = function (L, s) { const m = L.rub; if (!m) return; m.scale.y = Math.max(0.01, s); m.visible = s > 0.012; m.updateMatrix(); };
Ruin.unpile = function (L) { if (!L.rub) return; L.ch.group.remove(L.rub); L.rub.geometry.dispose(); L.rub = null; };
Ruin.dust = function (L, n, spd) {
  const R = L.rec, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, hw = (R.x1 - R.x0) / 2, hd = (R.z1 - R.z0) / 2;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, ex = Math.cos(a), ez = Math.sin(a), sp = (3 + Math.random() * 6) * spd, c = 0.5 + Math.random() * 0.12;
    emit(Part.smoke, cx + ex * hw * (0.6 + Math.random() * 0.5), L.y + 0.8 + Math.random() * Math.min(L.top, 10) * 0.5, cz + ez * hd * (0.6 + Math.random() * 0.5), ex * sp, 0.3 + Math.random() * 1.5, ez * sp, 5 + Math.random() * 4, 3.5 + Math.random() * 3, 4.5, c, c * 0.95, c * 0.88, 0.55, 0.04);
  }
};

/* ---------- coming down ---------- */
/* by: 'you' (you hit it: the city sues) or 'quake' (nobody's fault: the city rebuilds it). vx, vz which way the blow went (the lean). */
Ruin.fall = function (L, by, vx, vz, how) {
  if (by === 'you') Daily.ev('wreck');
  const R = L.rec; Ruin.verts(L); let d = Math.hypot(vx, vz); if (d < 0.5) { const a = Math.random() * TAU; vx = Math.cos(a); vz = Math.sin(a); d = 1; }
  const lean = Math.min(L.top * 0.22, 7) * (0.6 + Math.random() * 0.4), lx = vx / d * lean, lz = vz / d * lean;
  Ruin.solid(L, false); Ruin.pile(L, lx, lz);
  /* marks on its walls and fires on its face go with it */
  if (BDmg.g) { for (let i = BDmg.marks.length - 1; i >= 0; i--) if (BDmg.marks[i].o && BDmg.marks[i].o.lot === L) { BDmg.drop(BDmg.marks[i]); BDmg.marks.splice(i, 1); }
    for (let i = BDmg.fires.length - 1; i >= 0; i--) { const f = BDmg.fires[i]; if (f.x > L.x0 - 2 && f.x < L.x1 + 2 && f.z > L.z0 - 2 && f.z < L.z1 + 2) BDmg.fires.splice(i, 1); } }
  const S = Ruin.S(), cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
  const E = S.lots[L.key] = { st: by === 'you' && save.set.suits !== 'off' ? 'suit' : 'city', by, claim: by === 'you' ? Ruin.claimOf(L, how && how.air) : 0, fine: 0, due: S.clock + RUIN_DUE, fixAt: S.clock + RUIN_CITY + Math.random() * 120, k: 0.02, stage: 0, lx, lz, x: cx, z: cz,
    name: R.name, town: R.town, seen: false, kmh: how && how.kmh ? Math.round(how.kmh) : 0, cno: 40000 + ((Math.random() * 59999) | 0), air: !!(how && how.air) };
  if (E.st === 'suit') { S.cases++; Ruin.pend.push(L.key); }
  Ruin.anims.push({ L, t: 0, D: 2.4 + L.top * 0.035, lx, lz, kind: 'fall', burn: !!(how && how.air) });
  const dist = Math.hypot(cx - Pl.x, cz - Pl.z); Cam.shake = Math.max(Cam.shake, 2.4 * Math.max(0, 1 - dist / 220));
  if (Snd.ok && dist < 900) { const t = Snd.ctx.currentTime, v = Math.max(0.15, 1 - dist / 900); Snd.crash(40 * v); Snd.noiseHit(t, 2.5 + L.top * 0.04, 0.9 * v, 0, 260, Snd.sfx); Snd.noiseHit(t + 0.3, 1.8, 0.5 * v, 200, 1400, Snd.sfx); }
  writeSave(); return E;
};
/* rising again: from where it is to whole, over D seconds (the city's crews, or one of your stages) */
Ruin.rise = function (L, k1, D, kind) { Ruin.verts(L); for (let i = Ruin.anims.length - 1; i >= 0; i--) if (Ruin.anims[i].L === L) Ruin.anims.splice(i, 1); const E = Ruin.S().lots[L.key]; Ruin.anims.push({ L, t: 0, D, k0: L.k == null ? 0.02 : L.k, k1, lx0: E ? E.lx : 0, lz0: E ? E.lz : 0, kind: kind || 'rise' }); };
Ruin.restore = function (L) {
  Ruin.pose(L, 1, 0, 0); Ruin.solid(L, true); Ruin.unpile(L); const R = L.rec; R.dmg = 0; R.warned = false; delete Ruin.S().lots[L.key];
  /* not inside it: step anyone standing in its footprint out of the front door */
  const inside = (x, z) => x > R.x0 - 1 && x < R.x1 + 1 && z > R.z0 - 1 && z < R.z1 + 1;
  if (R.door) { const ox = R.door.ox + R.door.nx * 3, oz = R.door.oz + R.door.nz * 3;
    if (Foot.on && inside(Foot.x, Foot.z)) { Foot.x = ox; Foot.z = oz; }
    if (!Foot.on && inside(car.x, car.z)) spawnAt(ox, oz, Math.atan2(R.door.nx, R.door.nz)); }
  writeSave();
};
Ruin.anim = function (dt) {
  for (let i = Ruin.anims.length - 1; i >= 0; i--) {
    const A = Ruin.anims[i], L = A.L; if (Chunks.map.get(L.ch.key) !== L.ch) { Ruin.anims.splice(i, 1); continue; }
    A.t += dt; const u = clamp(A.t / A.D, 0, 1);
    if (A.kind === 'fall') {
      const e = u * u, k = 1 - e * 0.98, sl = Math.sin(e * Math.PI / 2); Ruin.pose(L, k, A.lx * sl, A.lz * sl); Ruin.pileK(L, Math.min(1, e * 1.3));
      if (Math.random() < dt * 30) Ruin.dust(L, 2 + Math.round(e * 4), 0.4 + e);
      if (!A.deb && u > 0.15) { A.deb = true; const R = L.rec; BDmg.res(); BDmg.burst((R.x0 + R.x1) / 2 + A.lx * 0.3, L.y + L.top * 0.5, (R.z0 + R.z1) / 2 + A.lz * 0.3, A.lx * 0.1, 0.6, A.lz * 0.1, 40, 7); }
      if (u >= 1) { Ruin.dust(L, 26, 1.3); Ruin.anims.splice(i, 1); A.L.fellAt = App.time;
        if (A.burn) { const R = L.rec; for (let f = 0; f < 3; f++) BDmg.fires.push({ x: R.x0 + (R.x1 - R.x0) * (0.25 + f * 0.25), y: L.y + 1.2, z: (R.z0 + R.z1) / 2, nx: 0, nz: 0, t: 0, life: 70, r: 2 }); while (BDmg.fires.length > 8) BDmg.fires.shift(); } }
    } else {
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, k = A.k0 + (A.k1 - A.k0) * e, f = 1 - Math.min(1, e * 2);
      const lx = A.k0 <= 0.03 ? A.lx0 * f : 0, lz = A.k0 <= 0.03 ? A.lz0 * f : 0; Ruin.pose(L, k, lx, lz); Ruin.pileK(L, 1 - (k - 0.02) / 0.98);
      if (Math.random() < dt * 8) Ruin.dust(L, 1, 0.3);
      if (u >= 1) { Ruin.anims.splice(i, 1); if (A.k1 >= 1) { Ruin.restore(L); if (A.kind === 'rise' && Math.hypot(L.rec.x0 - Pl.x, L.rec.z0 - Pl.z) < 400) UI.toast('🏗 ' + L.rec.name + ' has been rebuilt', 'info'); } else { const E = Ruin.S().lots[L.key]; if (E) { E.k = A.k1; E.lx = E.lz = 0; } } }
    }
  }
};

/* ---------- a chunk built: put back what is down or half rebuilt ---------- */
Ruin.chunk = function (ch) {
  if (!ch.lots) return; const S = Ruin.S();
  for (const L of ch.lots) { const E = S.lots[L.key]; if (!E) continue; Ruin.solid(L, false); Ruin.verts(L); Ruin.pile(L, E.lx, E.lz); const k = clamp(E.k, 0.02, 1); Ruin.pose(L, k, k <= 0.03 ? E.lx : 0, k <= 0.03 ? E.lz : 0); Ruin.pileK(L, 1 - (k - 0.02) / 0.98); }
};

/* ---------- every frame of play ---------- */
Ruin.tick = function (dt) {
  const S = Ruin.S(); S.clock += dt; Ruin.anim(dt);
  /* the city's crews: a building it is rebuilding rises when it is due (in view), or is simply back when you next come by */
  for (const k in S.lots) {
    const E = S.lots[k];
    if (E.st === 'suit' && S.clock > E.due && !Ruin.pend.includes(k)) { const take = Math.min(Math.max(0, save.money), E.claim + E.fine); save.money -= take; S.paid += take; E.st = 'city'; E.fixAt = S.clock + 30; UI.toast('⚖ You never settled: the city took ' + money(take) + ' for ' + E.name, 'bad'); writeSave(); }
    if (E.st === 'city' && S.clock > E.fixAt && !E.rising) { const L = Ruin.lotAt(k); if (L) { E.rising = true; Ruin.rise(L, 1, 7); } else delete S.lots[k]; }
  }
  /* a claim to serve: once the dust has settled and you are free */
  if (Ruin.pend.length && App.mode === 'play' && car.wrecked <= 0 && Court.phase === 'off' && !Court.pend && !Mi && !Ruin.anims.some((A) => A.kind === 'fall')) {
    Ruin.waitT = (Ruin.waitT || 0) + dt; if (Ruin.waitT > 2.2) { Ruin.waitT = 0; const k = Ruin.pend.shift(); if (S.lots[k] && S.lots[k].st === 'suit') Ruin.open(k); }
  } else Ruin.waitT = 0;
  /* standing by a site you owe: E brings the claim back */
  Ruin.near = null; let bd = 45;
  for (const k in S.lots) { const E = S.lots[k]; if (E.st !== 'suit') continue; const d = Math.hypot(E.x - Pl.x, E.z - Pl.z); if (d < bd) { bd = d; Ruin.near = k; } }
  Ruin.chipT -= dt; if (Ruin.chipT <= 0) { Ruin.chipT = 0.5; Ruin.chip(); }
};
Ruin.chip = function () {
  const S = Ruin.S(); let best = null; for (const k in S.lots) { const E = S.lots[k]; if (E.st === 'suit' && (!best || E.due < best.due)) best = E; }
  Ruin.ui(); const el = Ruin.chipEl; if (!best || App.mode !== 'play') { el.hidden = true; return; }
  const left = Math.max(0, best.due - S.clock), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  el.innerHTML = '⚖ City of ' + esc(best.town) + ' · ' + money(best.claim + best.fine) + ' · ' + mm + ':' + String(ss).padStart(2, '0') + (Ruin.near ? ' · <b>E</b> deal with it' : ' · rebuild or pay at the site'); el.hidden = false;
};
/* E (or Enter) in play: the claim for the site you are standing by */
Ruin.playKey = function (code) { if ((code === 'KeyE' || code === 'Enter') && Ruin.near && !Fly.on && !Boat.on) { Ruin.open(Ruin.near); return true; } return false; };

/* ---------- the notice of claim ---------- */
Ruin.open = function (key) {
  const E = Ruin.S().lots[key]; if (!E) return; loadAround(E.x, E.z, 6); const L = Ruin.lotAt(key); if (!L) return;
  Ruin.ui(); Ruin.key0 = key; Ruin.L = L; Ruin.setSite(L); Court.clearInput(); App.mode = 'ruin'; document.body.classList.add('ruining'); E.seen = true;
  const left = Math.max(0, E.due - Ruin.S().clock), owed = E.claim + E.fine, can = save.money >= owed, part = E.stage > 0;
  Ruin.card.innerHTML = '<div class="rk">City of ' + esc(E.town) + ' · Office of the City Attorney</div><h2>Notice of claim <span>No. ' + E.cno + '</span></h2>' +
    '<p>Re: <b>' + esc(E.name) + '</b>, ' + (E.air ? 'destroyed by an aircraft you were flying' : 'demolished by a vehicle you were driving' + (E.kmh ? ' at ' + Math.round(toUnit(E.kmh)) + ' ' + unitName().toLowerCase() : '')) + '. The City holds you liable for the full cost of reconstruction.</p>' +
    '<div class="rc">Damages <b>' + money(owed) + '</b>' + (E.fine ? ' <small>(incl. ' + money(E.fine) + ' wasted materials)</small>' : '') + '</div>' +
    '<p class="dim">Settle in full, or accept a court order to rebuild it yourself: do the work and you owe nothing but the materials you waste.' + (part ? ' You have done ' + E.stage + ' stage' + (E.stage > 1 ? 's' : '') + ' so far.' : '') + '</p>' +
    '<div class="acts"><button class="btn primary" type="button" data-r="build">' + (part ? 'Carry on rebuilding' : 'Rebuild it yourself') + ' <kbd>1</kbd></button><button class="btn" type="button" data-r="pay"' + (can ? '' : ' disabled') + '>Pay ' + money(owed) + ' <kbd>2</kbd></button>' +
    '<button class="btn" type="button" data-r="later">Later · ' + Math.ceil(left / 60) + ' min to settle <kbd>Esc</kbd></button></div>';
  Ruin.card.hidden = false; Ruin.qEl.hidden = true;
};
Ruin.setSite = function (L) { const R = L.rec, W = Math.max(R.x1 - R.x0, R.z1 - R.z0); Ruin.site = { x: (R.x0 + R.x1) / 2, z: (R.z0 + R.z1) / 2, y: L.y, H: L.top, R: Math.max(30, W * 1.3 + L.top * 0.55 + 10) }; Ruin.orb = Math.atan2(Pl.x - Ruin.site.x, Pl.z - Ruin.site.z); };
Ruin.close = function (msg, kind) {
  Ruin.card.hidden = true; Ruin.qEl.hidden = true; Ruin.q = null; App.mode = 'play'; document.body.classList.remove('ruining'); Court.clearInput(); if (msg) UI.toast(msg, kind || 'info'); writeSave();
};
Ruin.act = function (a) {
  const key = Ruin.key0, E = Ruin.S().lots[key]; if (!E) { Ruin.close(); return; }
  if (a === 'pay') { const owed = E.claim + E.fine; if (save.money < owed) { UI.toast('Not enough money', 'bad'); return; } save.money -= owed; Ruin.S().paid += owed; E.st = 'city'; E.fixAt = Ruin.S().clock + RUIN_CITY * 0.5; Ruin.close('⚖ Paid ' + money(owed) + ' · city crews will rebuild ' + E.name, 'bad'); }
  else if (a === 'later') Ruin.close('You have ' + Math.ceil(Math.max(0, E.due - Ruin.S().clock) / 60) + ' minutes to settle with the city', 'info');
  else if (a === 'build') Ruin.build();
};

/* ---------- rebuilding: a run of quick-time jobs, each one a stage out of the rubble ---------- */
const RUIN_JOBS = {
  pour: { t: 'Pour the concrete', h: 'Press <kbd>Space</kbd> when the marker is in the green' },
  hoist: { t: 'Hoist the steel', h: 'Mash <kbd>Space</kbd> to winch it up before time runs out' },
  rivet: { t: 'Rivet the beams', h: 'Type the arrows in order' },
  level: { t: 'Level the floor', h: 'Keep it centred with <kbd>←</kbd> <kbd>→</kbd>' },
  drop: { t: 'Lower the crane load', h: 'Wait for it… press <kbd>Space</kbd> on NOW, not before' }
};
Ruin.build = function () {
  const E = Ruin.S().lots[Ruin.key0], L = Ruin.L; if (!E || !L) return Ruin.close();
  const N = clamp(Math.round(2 + L.top / 8), 3, 7), order = ['pour', 'hoist', 'rivet', 'level', 'drop']; for (let i = order.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  Ruin.run = { N, order, E, L, fails: 0, wait: 0.6 }; App.mode = 'rebuild'; Ruin.card.hidden = true; Ruin.qEl.hidden = false; Ruin.next();
};
Ruin.next = function () {
  const Rn = Ruin.run, E = Rn.E; if (E.stage >= Rn.N) { Ruin.done(); return; }
  const kind = Rn.order[E.stage % Rn.order.length], q = Ruin.q = { kind, t: 0, st: 'go', res: '' };
  if (kind === 'pour') { q.x = 0; q.dir = 1; q.sp = 0.85 + E.stage * 0.08; q.c = 0.2 + Math.random() * 0.6; q.w = 0.17; }
  else if (kind === 'hoist') { q.v = 0; q.lim = 3.4; }
  else if (kind === 'rivet') { q.seq = Array.from({ length: 5 }, () => ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'][(Math.random() * 4) | 0]); q.i = 0; q.lim = 6; }
  else if (kind === 'level') { q.x = 0; q.v = 0; q.ok = 0; q.lim = 8; q.need = 3; }
  else if (kind === 'drop') { q.at = 1.2 + Math.random() * 2; q.now = false; }
  Ruin.qDraw();
};
Ruin.press = function (code) {
  const q = Ruin.q; if (!q || q.st !== 'go') return;
  if (code === 'Space' || code === 'Enter') {
    if (q.kind === 'pour') { const d = Math.abs(q.x - q.c); Ruin.result(d < q.w / 2, d < q.w / 6); }
    else if (q.kind === 'hoist') { q.v = Math.min(1, q.v + 0.085); Ruin.clank(); if (q.v >= 1) Ruin.result(true, q.t < q.lim * 0.55); }
    else if (q.kind === 'drop') { if (!q.now) Ruin.result(false, false, 'Too early: the load swung into the scaffold'); else Ruin.result(true, q.t - q.at < 0.25); }
  } else if (/^Arrow/.test(code)) {
    if (q.kind === 'rivet') { if (code === q.seq[q.i]) { q.i++; Ruin.clank(); if (q.i >= q.seq.length) Ruin.result(true, q.t < q.lim * 0.5); } else Ruin.result(false, false, 'Wrong rivet'); }
    else if (q.kind === 'level') { q.v += code === 'ArrowLeft' ? -0.55 : code === 'ArrowRight' ? 0.55 : 0; }
  }
  Ruin.qDraw();
};
Ruin.qStep = function (dt) {
  const Rn = Ruin.run, q = Ruin.q; if (!Rn || !q) return;
  if (q.st !== 'go') { q.wait -= dt; if (q.wait <= 0) { if (q.st === 'ok') { Rn.E.stage++; Rn.fails = 0; } Ruin.next(); } return; }
  q.t += dt;
  if (q.kind === 'pour') { q.x += q.dir * q.sp * dt; if (q.x > 1) { q.x = 1; q.dir = -1; } if (q.x < 0) { q.x = 0; q.dir = 1; } if (q.t > 7) Ruin.result(false, false, 'Too slow: the mix set in the drum'); }
  else if (q.kind === 'hoist') { q.v = Math.max(0, q.v - dt * 0.2); if (q.t > q.lim) Ruin.result(false, false, 'The winch slipped'); }
  else if (q.kind === 'rivet') { if (q.t > q.lim) Ruin.result(false, false, 'Out of time'); }
  else if (q.kind === 'level') {
    const hold = (Keys.ArrowLeft || TouchIn.l ? -1 : 0) + (Keys.ArrowRight || TouchIn.r ? 1 : 0);
    q.v += (Math.sin(q.t * 1.7 + Rn.E.stage) * 1.1 + (Math.random() - 0.5) * 2.2 + hold * 2.6) * dt; q.v *= Math.exp(-dt * 1.2); q.x += q.v * dt;
    if (Math.abs(q.x) < 0.35) q.ok += dt; if (Math.abs(q.x) > 1) Ruin.result(false, false, 'It tipped: the floor came out crooked'); else if (q.ok >= q.need) Ruin.result(true, q.t < q.need * 1.5); else if (q.t > q.lim) Ruin.result(false, false, 'Never got it level');
  } else if (q.kind === 'drop') { if (!q.now && q.t >= q.at) { q.now = true; Court.sfx('go'); } if (q.now && q.t - q.at > 0.6) Ruin.result(false, false, 'Too late: the load hit hard'); }
  Ruin.qDraw();
};
Ruin.result = function (good, perfect, why) {
  const Rn = Ruin.run, q = Ruin.q, E = Rn.E; q.st = good ? 'ok' : 'bad'; q.wait = good ? 1.5 : 1.7;
  if (good) { q.res = perfect ? 'PERFECT' : 'GOOD'; Court.sfx(perfect ? 'perfect' : 'good'); Ruin.rise(Rn.L, 0.02 + 0.98 * (E.stage + 1) / Rn.N, 1.3, 'stage'); Ruin.dust(Rn.L, 8, 0.4); }
  else {
    const fine = Math.round(E.claim * 0.04 / 50) * 50 || 100; E.fine += fine; Ruin.S().fines += fine; Rn.fails++; Court.sfx('bad');
    q.res = (why || 'Botched') + ' · materials +' + money(fine);
    if (Rn.fails >= 3) { q.st = 'ok'; q.res += ' · the foreman finishes it'; Ruin.rise(Rn.L, 0.02 + 0.98 * (E.stage + 1) / Rn.N, 1.3, 'stage'); }
  }
  writeSave(); Ruin.qDraw();
};
Ruin.done = function () {
  const Rn = Ruin.run, E = Rn.E, L = Rn.L, S = Ruin.S(), pay = Math.min(Math.max(0, save.money), E.fine); save.money -= pay; S.paid += pay; S.rebuilt++;
  Ruin.rise(L, 1, 0.6, 'stage'); Ruin.run = null; Ruin.q = null;
  Ruin.close('🏗 ' + E.name + ' is back up · case closed' + (pay ? ' · paid ' + money(pay) + ' for wasted materials' : ''), 'good');
};
Ruin.clank = function () { if (!Snd.ok) return; const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.06, 0.5, 1500, 6000, Snd.sfx); Snd.tone(t, 700 + Math.random() * 300, 0.08, 'square', 0.06, 3000, 0.002, Snd.sfx); };
Ruin.qDraw = function () {
  const Rn = Ruin.run, q = Ruin.q; if (!Rn || !q) return; const J = RUIN_JOBS[q.kind], E = Rn.E;
  let body = '';
  if (q.kind === 'pour') body = '<div class="rbar"><i class="z" style="left:' + ((q.c - q.w / 2) * 100).toFixed(1) + '%;width:' + (q.w * 100).toFixed(1) + '%"></i><i class="m" style="left:' + (q.x * 100).toFixed(1) + '%"></i></div>';
  else if (q.kind === 'hoist') body = '<div class="rbar"><i class="f" style="width:' + (q.v * 100).toFixed(1) + '%"></i></div><div class="rt">' + Math.max(0, q.lim - q.t).toFixed(1) + ' s</div>';
  else if (q.kind === 'rivet') body = '<div class="rseq">' + q.seq.map((k, i) => '<span class="' + (i < q.i ? 'd' : i === q.i ? 'c' : '') + '">' + { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[k] + '</span>').join('') + '</div><div class="rt">' + Math.max(0, q.lim - q.t).toFixed(1) + ' s</div>';
  else if (q.kind === 'level') body = '<div class="rbar lv"><i class="z" style="left:32.5%;width:35%"></i><i class="m" style="left:' + (50 + clamp(q.x, -1, 1) * 50).toFixed(1) + '%"></i></div><div class="rt">level ' + Math.min(q.need, q.ok).toFixed(1) + ' / ' + q.need + ' s</div>';
  else if (q.kind === 'drop') body = '<div class="rnow' + (q.now ? ' on' : '') + '">' + (q.now ? 'NOW!' : 'steady…') + '</div>';
  const res = q.st !== 'go' ? '<div class="rres ' + q.st + '">' + esc(q.res) + '</div>' : '';
  const h = '<div class="rk">Court-ordered rebuild · ' + esc(E.name) + '</div><div class="rst">Stage ' + Math.min(Rn.N, E.stage + 1) + ' of ' + Rn.N + (E.fine ? ' · materials wasted ' + money(E.fine) : '') + '</div><h3>' + J.t + '</h3><p>' + J.h + '</p>' + body + res +
    '<div class="rpad"><button type="button" data-q="ArrowLeft">←</button><button type="button" data-q="ArrowUp">↑</button><button type="button" class="big" data-q="Space">TAP</button><button type="button" data-q="ArrowDown">↓</button><button type="button" data-q="ArrowRight">→</button></div><div class="dim">Esc to stop (the work so far stays done)</div>';
  if (Ruin.qEl._h !== h) { Ruin.qEl._h = h; Ruin.qEl.innerHTML = h; }
};

/* ---------- keys, pad and the frame while the notice or the rebuild is up ---------- */
Ruin.key = function (code) {
  if (App.mode === 'ruin') { if (code === 'Digit1' || code === 'Enter' || code === 'Space') Ruin.act('build'); else if (code === 'Digit2') Ruin.act('pay'); else if (code === 'Escape' || code === 'Backspace') Ruin.act('later'); return; }
  if (App.mode === 'rebuild') { if (code === 'Escape') { const E = Ruin.run && Ruin.run.E; Ruin.run = null; Ruin.q = null; Ruin.close(E ? 'Stopped · ' + E.stage + ' stage' + (E.stage === 1 ? '' : 's') + ' done, the rest is still owed' : '', 'info'); return; } Ruin.press(code); }
};
Ruin.pad = function () {
  const gp = typeof Pad !== 'undefined' && Pad.get ? Pad.get() : null; if (!gp) return; const P = Ruin.padPrev, map = { 0: 'Space', 1: 'Escape', 3: 'Digit2', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
  for (const b in map) { const on = !!(gp.buttons[b] && gp.buttons[b].pressed); if (on && !P[b]) Ruin.key(App.mode === 'ruin' && b === '0' ? 'Digit1' : map[b]); P[b] = on; if (b >= 14) Keys[map[b]] = on; }
};
Ruin.frame = function (dt) {
  Ruin.pad(); App.time += dt; Ruin.S().clock += dt; Ruin.anim(dt); if (App.mode === 'rebuild') Ruin.qStep(dt);
  const s = Ruin.site; if (!s) { Ruin.close(); return; }
  Ruin.orb += dt * 0.1; const cy = s.y + Math.max(12, s.H * 0.75) + 4;
  camera.position.set(s.x + Math.sin(Ruin.orb) * s.R, cy, s.z + Math.cos(Ruin.orb) * s.R); camera.lookAt(s.x, s.y + Math.min(s.H, 30) * 0.35, s.z);
  updateEnvironment(App.tod, { x: s.x, y: s.y, z: s.z }, App.time); Env.update(dt); Chunks.update(s.x, s.z, 1); HB.update(); updateParticles(dt); BDmg.update(dt);
  scene.updateMatrixWorld(); scene.autoUpdate = false; renderFrame({ speed: 0, chroma: 0.0012, damage: 0 }, App.time); scene.autoUpdate = true;
};

/* ---------- the notice card, the rebuild panel and the claim chip ---------- */
Ruin.ui = function () {
  if (Ruin.el) return; const st = document.createElement('style');
  st.textContent = '#ruin{position:fixed;inset:0;z-index:40;pointer-events:none;font-family:inherit;color:#1d1b18}#ruin>div{pointer-events:auto}' +
    '#ruinCard{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:#f4efe3;border-radius:6px;padding:22px 24px;box-shadow:0 18px 60px rgba(0,0,0,.55);border-top:6px solid #7a1d16}' +
    '#ruinCard .rk,#ruinQ .rk{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7a1d16;font-weight:700}#ruinCard h2{margin:6px 0 10px;font-size:26px;font-family:Georgia,serif}#ruinCard h2 span{font-size:13px;color:#6b655a;font-family:inherit;font-weight:400}' +
    '#ruinCard p{margin:8px 0;line-height:1.45;font-size:15px}#ruinCard .dim,#ruinQ .dim{color:#6b655a;font-size:13px}#ruinCard .rc{font-size:18px;margin:12px 0;padding:10px 12px;background:#e8e0cc;border-radius:4px}#ruinCard .rc b{font-size:24px;color:#7a1d16}' +
    '#ruinCard .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#ruinCard .btn{color:#1d1b18;background:#e3dac6;border:1px solid #b9ae97}#ruinCard .btn.primary{background:#7a1d16;color:#fff;border-color:#7a1d16}#ruinCard .btn[disabled]{opacity:.45}#ruinCard kbd,#ruinQ kbd{font-size:11px;padding:1px 5px;border:1px solid currentColor;border-radius:3px;opacity:.7;margin-left:4px}' +
    '#ruinQ{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(560px,calc(100vw - 32px));background:rgba(20,18,15,.88);color:#f4efe3;border-radius:8px;padding:16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.5);text-align:center}' +
    '#ruinQ .rk{color:#ffb547}#ruinQ .rst{font-size:13px;opacity:.75;margin-top:2px}#ruinQ h3{margin:8px 0 2px;font-size:24px}#ruinQ p{margin:0 0 10px;opacity:.85}#ruinQ .dim{color:#bdb4a3;margin-top:8px}' +
    '#ruinQ .rbar{position:relative;height:22px;background:#3a352d;border-radius:11px;overflow:hidden;margin:8px 0}#ruinQ .rbar i{position:absolute;top:0;bottom:0}#ruinQ .rbar .z{background:#3fae5a}#ruinQ .rbar .m{width:6px;margin-left:-3px;background:#fff;box-shadow:0 0 8px #fff}#ruinQ .rbar .f{left:0;background:linear-gradient(90deg,#ffb547,#ff7a2f)}' +
    '#ruinQ .rt{font-size:13px;opacity:.8}#ruinQ .rseq{display:flex;justify-content:center;gap:8px;font-size:30px;margin:6px 0}#ruinQ .rseq span{width:44px;height:44px;line-height:44px;border-radius:6px;background:#3a352d}#ruinQ .rseq .c{background:#ffb547;color:#1d1b18}#ruinQ .rseq .d{background:#3fae5a;opacity:.6}' +
    '#ruinQ .rnow{font-size:40px;font-weight:800;margin:6px 0;opacity:.5}#ruinQ .rnow.on{opacity:1;color:#ffb547}#ruinQ .rres{font-size:18px;font-weight:700;margin-top:8px}#ruinQ .rres.ok{color:#5fd37a}#ruinQ .rres.bad{color:#ff6b5b}' +
    '#ruinQ .rpad{display:none;justify-content:center;gap:6px;margin-top:10px}body.touch #ruinQ .rpad{display:flex}#ruinQ .rpad button{min-width:46px;height:46px;border-radius:8px;border:0;background:#3a352d;color:#fff;font-size:20px}#ruinQ .rpad .big{min-width:110px;background:#ffb547;color:#1d1b18;font-weight:800}' +
    '#ruinChip{position:fixed;left:50%;top:calc(58px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:12;background:rgba(122,29,22,.92);color:#fff;font-size:13px;padding:5px 12px;border-radius:14px;white-space:nowrap;pointer-events:none;max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis}' +
    'body.ruining #hud,body.ruining #phBtn,body.ruining #touch,body.ruining #ruinChip{display:none!important}';
  document.head.appendChild(st);
  const el = Ruin.el = document.createElement('div'); el.id = 'ruin'; el.innerHTML = '<div id="ruinCard" hidden></div><div id="ruinQ" hidden></div>'; document.body.appendChild(el);
  Ruin.card = el.querySelector('#ruinCard'); Ruin.qEl = el.querySelector('#ruinQ');
  Ruin.chipEl = document.createElement('div'); Ruin.chipEl.id = 'ruinChip'; Ruin.chipEl.hidden = true; document.body.appendChild(Ruin.chipEl);
  Ruin.card.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b && !b.disabled) Ruin.act(b.dataset.r); });
  const qp = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; e.preventDefault(); const k = b.dataset.q; if (k === 'ArrowLeft' || k === 'ArrowRight') { if (Ruin.q && Ruin.q.kind === 'level') { TouchIn[k === 'ArrowLeft' ? 'l' : 'r'] = 1; setTimeout(() => { TouchIn.l = 0; TouchIn.r = 0; }, 180); } } Ruin.press(k); };
  Ruin.qEl.addEventListener('pointerdown', qp);
};
