/* ================= GRAND OPENING: Isla Solana is open! =================
   The first time you play after the update, a full-screen celebration: the title bouncing in, confetti and fireworks across the screen, a
   fanfare, what is new (the island, the bridge, six towns, five races), and a gift: the Solana Sunburst, an exclusive tropical supercar,
   yours for playing the grand opening and nobody else's. "Drive there now" puts you in it at the Neo Haven end of the Solana Gateway for
   the ribbon-cutting: a red ribbon across the deck, crowds and bunting along the approach, confetti cannons, fireworks bursting over the
   pylons. Drive through the ribbon to open the bridge (it snaps, the sky lights up, and the crossing film rolls).
   Grand Opening Week (seven days from when you first see it): a $25,000 bonus for your first crossing, and the Gateway Grand Prix over the
   bridge pays double. A chip on screen counts it down.
   The Sunburst: the Vanta S chassis, retuned, in a one-off hand-painted finish: a sunset fade from hot pink at the nose through orange and
   gold to turquoise at the tail, palm fronds along the sills and hibiscus flowers on the hood and doors, with magenta underglow. */
const GOPEN = { ID: 'sunburst', BONUS: 25000, DAYS: 7 };
const GOpen = { el: null, cv: null, cx: null, P: [], fw: [], t: 0, open: false, cer: null, chipT: 0, raf: 0 };

/* ---------- the exclusive car ---------- */
(function gopenReg() {
  const B = CAR_BY_ID.vanta; if (!B || CAR_BY_ID[GOPEN.ID]) return;
  const sc = (o, f) => { const r = Object.assign({}, o); for (const q in f) r[q] = o[q] * f[q]; return r; };
  const d = { id: GOPEN.ID, name: 'Solana Sunburst', cls: 'Tropical supercar', price: 0, paint: 0, dy: B.dy, snd: B.snd, dial: B.dial, rank: 0, exclusive: true, sunburst: true,
    blurb: 'Grand Opening exclusive. The Vanta S chassis, retuned, in a one-off hand-painted sunset: hot pink to gold to turquoise, palm fronds and hibiscus. Only islanders who were there when Isla Solana opened have one.',
    p: Object.assign(sc(B.p, { m: 0.94 }), { gears: B.p.gears.slice() }), t: sc(B.t, { Tmax: 1.12, mu: 1.04 }), stats: { spd: 9, acc: 9, hdl: 9, off: 2 }, body: Object.assign({}, B.body) };
  CARS.push(d); CAR_BY_ID[d.id] = d; const b = d.body; d.top = (b.y0 != null ? b.y0 : 0.36) + b.H + 0.1 + b.C; d.hl = b.L / 2;
})();
/* the paint job, into the body's vertex colours (the paint itself is white, so these are the colours you see) */
const GO_STOPS = [[0, 0x0a8fb0], [0.24, 0x22d6c4], [0.48, 0xffd23a], [0.72, 0xff7a2f], [1, 0xff2d87]].map(([u, h]) => [u, lc(h)]);
const _goC = new THREE.Color(), _goL = new THREE.Color(0x0e6a3c), _goF = new THREE.Color(0xff1f5a), _goY = new THREE.Color(0xffe14a), _goW = new THREE.Color(0xfff2f6);
GOpen.paintGeo = function (geo, hl, hw, y0, y1) {
  const P = geo.attributes.position, C = geo.attributes.color; if (!P || !C) return; const H = Math.max(0.3, y1 - y0);
  const flower = (a, b, R) => { const r = Math.hypot(a, b), th = Math.atan2(b, a), edge = R * (0.62 + 0.38 * Math.abs(Math.cos(2.5 * th))); return r < R * 0.2 ? 2 : r < edge ? 1 : 0; };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = clamp((z + hl) / (2 * hl), 0, 1), yy = (y - y0) / H;
    let k = 0; while (k < GO_STOPS.length - 2 && u > GO_STOPS[k + 1][0]) k++; const A = GO_STOPS[k], B = GO_STOPS[k + 1]; _goC.copy(A[1]).lerp(B[1], clamp((u - A[0]) / (B[0] - A[0]), 0, 1));
    const side = Math.abs(x) > hw * 0.72;
    /* palm fronds along the lower sides: leaflets either side of a wavy spine */
    if (side && yy < 0.52) { const sp = 0.26 + 0.07 * Math.sin(z * 1.4), d = Math.abs(yy - sp), leaf = 0.5 + 0.5 * Math.sin(z * 15 + (yy > sp ? 1 : -1) * yy * 9); if (d < 0.045 || (d < 0.2 && leaf > 0.55 && d < 0.2 * leaf)) _goC.lerp(_goL, 0.85); }
    /* hibiscus: one on each door, a pair on the hood */
    let f = 0; if (side && yy > 0.3) f = flower(z - (-hl * 0.05), (yy - 0.62) * H * 1.6, 0.42); else if (!side && yy > 0.62 && z > hl * 0.25) f = Math.max(flower(x - hw * 0.38, z - hl * 0.62, 0.36), flower(x + hw * 0.38, z - hl * 0.5, 0.28));
    if (f === 1) _goC.lerp(u > 0.6 ? _goW : _goF, 0.92);   /* (white blooms where the paint is already pink) */ else if (f === 2) _goC.copy(_goY);
    C.setXYZ(i, C.getX(i) * _goC.r, C.getY(i) * _goC.g, C.getZ(i) * _goC.b);
  }
  C.needsUpdate = true;
};
/* it comes with its own magenta underglow */
GOpen.gift = function () {
  const S = GOpen.S(); if (S.gift) return false; S.gift = true; save.owned[GOPEN.ID] = true;
  try { const cs = cosSave(); cs.own = cs.own || {}; cs.own['glow:mag'] = 1; cs.car = cs.car || {}; cs.car[GOPEN.ID] = Object.assign({ glow: 'glow:mag' }, cs.car[GOPEN.ID] || {}); } catch (e) { /* ignore */ }
  GAR.dirty = true; writeSave(); return true;
};

/* ---------- state ---------- */
GOpen.S = function () {
  if (save.gopen) return save.gopen; let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.gopen; } catch (e) { r = null; }
  save.gopen = { seen: !!(r && r.seen), gift: !!(r && r.gift), at: (r && +r.at) || 0, cut: !!(r && r.cut), bonus: !!(r && r.bonus) }; return save.gopen;
};
GOpen.week = function () { const S = GOpen.S(); return S.at > 0 && Date.now() - S.at < GOPEN.DAYS * 864e5; };
GOpen.left = function () { const S = GOpen.S(); return Math.max(0, S.at + GOPEN.DAYS * 864e5 - Date.now()); };

/* ---------- every frame of play ---------- */
GOpen.tick = function (dt) {
  const S = GOpen.S(); GOpen.t += dt;
  if (!S.seen && !GOpen.open && App.mode === 'play' && GOpen.t > 1.2 && Bridge.r && !Mi && (!navigator.webdriver || window.__gopenTest)) GOpen.show();   /* (automated test browsers only see it when a test asks) */
  if (GOpen.cer) GOpen.ceremony(dt);
  GOpen.fireworks(dt);
  /* the first crossing in the week pays the bonus */
  if (GOpen.week() && !S.bonus && Bridge.S().n > 0) { S.bonus = true; save.money += GOPEN.BONUS; writeSave(); UI.toast('🎉 Grand Opening bonus: ' + money(GOPEN.BONUS) + ' for your first crossing!', 'good'); GOpen.burst(car.x, car.y + 40, car.z, 3); }
  GOpen.chipT -= dt; if (GOpen.chipT <= 0) { GOpen.chipT = 1; GOpen.chip(); }
};
GOpen.chip = function () {
  const S = GOpen.S(); let el = document.getElementById('goChip');
  const on = App.mode === 'play' && S.seen && GOpen.week() && !document.body.classList.contains('brCine');
  if (!on) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'goChip'; document.body.appendChild(el); GOpen.css(); }
  const ms = GOpen.left(), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
  el.innerHTML = '🎉 <b>GRAND OPENING WEEK</b> · ' + (d ? d + 'd ' : '') + h + 'h left · ' + (S.bonus ? 'Gateway Grand Prix pays double' : 'cross the bridge for ' + money(GOPEN.BONUS)); el.hidden = false;
};

/* ---------- the banner ---------- */
GOpen.show = function () {
  const S = GOpen.S(); S.seen = true; if (!S.at) S.at = Date.now(); GOpen.gift(); writeSave(); GOpen.open = true; GOpen.css();
  const el = GOpen.el = document.createElement('div'); el.id = 'goBan';
  const T = 'ISLA SOLANA IS OPEN!', letters = [...T].map((c, i) => '<span style="animation-delay:' + (0.4 + i * 0.05).toFixed(2) + 's">' + (c === ' ' ? '&nbsp;' : c) + '</span>').join('');
  let thumb = ''; try { thumb = carThumb(CAR_BY_ID[GOPEN.ID], 0) || ''; } catch (e) { thumb = ''; }
  el.innerHTML = '<canvas id="goFx"></canvas><div class="goIn">' +
    '<div class="goKick">🌴 NEW ISLAND UNLOCKED 🌴</div><h1>' + letters + '</h1>' +
    '<div class="goChips"><span>🏝 A whole new island</span><span>🌉 The Solana Gateway</span><span>🏙 6 new towns</span><span>🏁 5 new races</span><span>🌋 Monte Verde</span></div>' +
    '<div class="goGift"><div class="goCar">' + (thumb ? '<img src="' + thumb + '" alt="">' : '🏎') + '</div><div><b>🎁 EXCLUSIVE GIFT</b><h2>Solana Sunburst</h2><p>A one-off tropical supercar: sunset paint, palm fronds, hibiscus and neon underglow. Yours for being here on opening day. Nobody else can get one.</p></div></div>' +
    '<div class="goBtns"><button class="go1" type="button" data-go="now">🚗 DRIVE THERE NOW!</button><button class="go2" type="button" data-go="later">Later</button></div>' +
    '<div class="goWeek">🎉 GRAND OPENING WEEK: ' + money(GOPEN.BONUS) + ' for your first crossing · the Gateway Grand Prix pays double</div></div>';
  document.body.appendChild(el); document.body.classList.add('goOn'); el.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) GOpen.close(b.dataset.go); });
  GOpen.cv = el.querySelector('#goFx'); GOpen.cx = GOpen.cv.getContext('2d'); GOpen.P = []; GOpen.fxT = 0; GOpen.loop(); GOpen.fanfare();
  Court.clearInput(); App.mode = 'gopen';
};
GOpen.key = function (code) { if (!GOpen.open) return false; if (code === 'Enter' || code === 'Space') GOpen.close('now'); else if (code === 'Escape') GOpen.close('later'); return true; };
GOpen.close = function (how) {
  if (!GOpen.open) return; GOpen.open = false; cancelAnimationFrame(GOpen.raf); const el = GOpen.el; el.classList.add('out'); setTimeout(() => el.remove(), 600); document.body.classList.remove('goOn'); App.mode = 'play'; Court.clearInput();
  if (how === 'now') GOpen.go(); else UI.toast('🎁 Your Solana Sunburst is waiting in your garage · the bridge is open from Neo Haven', 'good');
};
/* confetti and fireworks on the banner's own canvas */
GOpen.loop = function () {
  const cv = GOpen.cv, g = GOpen.cx; if (!GOpen.open || !cv) return; const W = cv.width = window.innerWidth, H = cv.height = window.innerHeight, P = GOpen.P, cols = ['#ff2d87', '#ffd23a', '#22d6c4', '#ff7a2f', '#7a5cff', '#ffffff', '#3ad65a'];
  GOpen.fxT = (GOpen.fxT || 0) + 1;
  if (GOpen.fxT % 2 === 0) for (let i = 0; i < 6; i++) P.push({ x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, s: 5 + Math.random() * 7, c: cols[(Math.random() * cols.length) | 0], k: 0, w: Math.random() * 6 });
  if (GOpen.fxT % 38 === 0) { const x = W * (0.15 + Math.random() * 0.7), y = H * (0.12 + Math.random() * 0.3), c = cols[(Math.random() * cols.length) | 0]; for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, v = 2 + Math.random() * 6; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0, s: 3, c, k: 1, life: 60 + Math.random() * 30 }); } if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.7, 0.35, 0, 900, Snd.sfx); }
  if (GOpen.fxT % 120 === 30) { for (const sx of [0, W]) for (let i = 0; i < 60; i++) P.push({ x: sx, y: H, vx: (sx ? -1 : 1) * (4 + Math.random() * 9), vy: -(10 + Math.random() * 10), r: Math.random() * 6, s: 6 + Math.random() * 6, c: cols[(Math.random() * cols.length) | 0], k: 0, w: Math.random() * 6 }); }
  g.clearRect(0, 0, W, H);
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.x += p.vx; p.y += p.vy;
    if (p.k) { p.vy += 0.06; p.vx *= 0.98; p.life--; g.globalAlpha = Math.max(0, p.life / 90); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 2.4, 0, TAU); g.fill(); if (p.life <= 0) P.splice(i, 1); }
    else { p.vy = Math.min(p.vy + 0.12, 4); p.vx += Math.sin((p.y + p.w * 40) * 0.03) * 0.05; p.r += 0.1; g.globalAlpha = 1; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); if (p.y > H + 20) P.splice(i, 1); } }
  g.globalAlpha = 1; if (P.length > 1400) P.splice(0, P.length - 1400);
  GOpen.raf = requestAnimationFrame(GOpen.loop);
};
GOpen.fanfare = function () {
  if (!Snd.ok) return; const t = Snd.ctx.currentTime, n = [523.3, 659.3, 784, 1046.5];
  n.forEach((f, i) => { Snd.tone(t + i * 0.14, f, 0.5, 'square', 0.05, 3500, 0.01); Snd.tone(t + i * 0.14, f / 2, 0.5, 'sawtooth', 0.035, 2000, 0.01); });
  [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f) => { Snd.tone(t + 0.7, f, 2.6, 'sawtooth', 0.03, 2600, 0.05); Snd.tone(t + 0.7, f, 2.6, 'triangle', 0.04, 5000, 0.05); });
  for (let i = 0; i < 8; i++) Snd.noiseHit(t + i * 0.08, 0.08, 0.25, 800, 6000, Snd.sfx); Snd.noiseHit(t + 0.7, 1.8, 0.4, 3000, 12000, Snd.sfx);
};

/* ---------- the ribbon-cutting at the bridge ---------- */
GOpen.go = function () {
  const B = Bridge.r; if (!B) return; const q = {}, q2 = {}; roadPoint(B, Bridge.s0 - 170, q); roadPoint(B, Bridge.s0 + 40, q2);
  if (Foot.on) Foot.board(true); applyCar(GOPEN.ID, true); loadAround(q.x, q.z, 8); spawnAt(q.x, q.z, Math.atan2(q.tx, q.tz));
  GOpen.build(q2); GOpen.cer = { t: 0, cut: false, at: q2 }; UI.toast('🎀 Drive through the ribbon to open the Solana Gateway!', 'good');
};
GOpen.build = function (q) {
  if (GOpen.grp) { scene.remove(GOpen.grp); GOpen.grp = null; } const g = new GB(0, 0, false), HW = BRIDGE.HW, nx = -q.tz, nz = q.tx, grp = GOpen.grp = new THREE.Group();
  /* the ribbon and its posts, and a big bow */
  for (const sd of [-1, 1]) g.box(q.x + nx * sd * (HW + 0.4) - 0.15, q.h, q.z + nz * sd * (HW + 0.4) - 0.15, q.x + nx * sd * (HW + 0.4) + 0.15, q.h + 1.6, q.z + nz * sd * (HW + 0.4) + 0.15, 0.95, 0.82, 0.3);
  const rib = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + 0.8, 0.45), new THREE.MeshStandardMaterial({ color: 0xe0102a, side: THREE.DoubleSide, roughness: 0.4 }));
  rib.position.set(q.x, q.h + 1.25, q.z); rib.rotation.y = Math.atan2(nx, nz) + Math.PI / 2; grp.add(rib); GOpen.rib = rib;
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.35, 0.12, 48, 6, 2, 3), rib.material); bow.position.copy(rib.position); grp.add(bow); GOpen.bow = bow;
  /* the crowd along the approach, and bunting */
  const cols = [[0.95, 0.2, 0.4], [1, 0.8, 0.2], [0.2, 0.8, 0.75], [1, 0.5, 0.2], [0.5, 0.35, 0.95], [0.95, 0.95, 0.95], [0.25, 0.75, 0.3]], skin = [[0.95, 0.78, 0.62], [0.8, 0.58, 0.42], [0.55, 0.38, 0.26], [0.35, 0.24, 0.17]];
  const r = Bridge.r; for (let s = Bridge.s0 - 150; s < Bridge.s0 + 10; s += 2.2) { const p = {}; roadPoint(r, s, p); const qx = -p.tz, qz = p.tx;
    for (const sd of [-1, 1]) for (let row = 0; row < 3; row++) { if (Math.random() < 0.15) continue; const d = HW + 2.4 + row * 1.1 + Math.random() * 0.4, x = p.x + qx * sd * d, z = p.z + qz * sd * d, y = Math.max(p.h, terrainHeight(x, z)), c = cols[(Math.random() * cols.length) | 0], k = skin[(Math.random() * skin.length) | 0], ht = 1.5 + Math.random() * 0.35;
      g.box(x - 0.22, y, z - 0.14, x + 0.22, y + ht * 0.55, z + 0.14, 0.15, 0.17, 0.25); g.box(x - 0.25, y + ht * 0.52, z - 0.16, x + 0.25, y + ht * 0.84, z + 0.16, c[0], c[1], c[2]); g.box(x - 0.13, y + ht * 0.85, z - 0.13, x + 0.13, y + ht, z + 0.13, k[0], k[1], k[2]);
      if (Math.random() < 0.4) g.box(x + 0.2, y + ht * 0.8, z - 0.05, x + 0.3, y + ht * 1.22, z + 0.05, k[0], k[1], k[2]); } }
  for (let s = Bridge.s0 - 140; s < Bridge.s0 + 260; s += 1.6) { const p = {}; roadPoint(r, s, p); const qx = -p.tz, qz = p.tx, c = cols[Math.floor(s / 1.6) % cols.length], sag = Math.sin((s % 16) / 16 * Math.PI) * 0.5; for (const sd of [-1, 1]) { const x = p.x + qx * sd * (HW + 0.6), z = p.z + qz * sd * (HW + 0.6), y = p.h + 2.6 - sag; g.box(x - 0.3, y - 0.45, z - 0.3, x + 0.3, y, z + 0.3, c[0], c[1], c[2]); } }
  const m = g.mesh(MAT.prop, true, true); m.frustumCulled = false; grp.add(m); scene.add(grp);
};
GOpen.ceremony = function (dt) {
  const C = GOpen.cer; C.t += dt; if (GOpen.bow) GOpen.bow.rotation.y += dt * 1.5;
  /* confetti cannons and fireworks while you line up */
  if (!C.cut && Math.random() < dt * 1.2) GOpen.burst(C.at.x + (Math.random() - 0.5) * 60, C.at.h + 35 + Math.random() * 40, C.at.z + (Math.random() - 0.5) * 60, 1);
  if (!C.cut && Math.random() < dt * 6) for (const sd of [-1, 1]) emit(Part.spark, C.at.x - C.at.tz * sd * (BRIDGE.HW + 3), C.at.h + 1, C.at.z + C.at.tx * sd * (BRIDGE.HW + 3), C.at.tz * sd * 6 + (Math.random() - 0.5) * 3, 9 + Math.random() * 5, -C.at.tx * sd * 6, 1.6, 0.35, 0, Math.random(), Math.random(), Math.random(), 1, 6);
  /* through the ribbon? */
  const dx = car.x - C.at.x, dz = car.z - C.at.z, along = dx * C.at.tx + dz * C.at.tz;
  if (!C.cut && along > 0 && Math.abs(dx * -C.at.tz + dz * C.at.tx) < BRIDGE.HW + 1 && Math.hypot(dx, dz) < 20) {
    C.cut = true; GOpen.S().cut = true; writeSave(); if (GOpen.rib) GOpen.rib.visible = false; if (GOpen.bow) GOpen.bow.visible = false;
    for (let i = 0; i < 6; i++) GOpen.burst(C.at.x + C.at.tx * (60 + i * 50), C.at.h + 50 + Math.random() * 60, C.at.z + C.at.tz * (60 + i * 50), 2);
    for (const P of Bridge.py) for (let i = 0; i < 4; i++) GOpen.burst(P.x + (Math.random() - 0.5) * 80, BRIDGE.PY + 20 + Math.random() * 60, P.z + (Math.random() - 0.5) * 80, 2);
    UI.toast('🎉 THE SOLANA GATEWAY IS OPEN!', 'good'); if (Snd.ok) { GOpen.fanfare(); }
  }
  if (C.cut && C.t > 1 && Math.random() < dt * 2.5 && C.t < 60) { const P = Bridge.py[(Math.random() * 2) | 0]; GOpen.burst(P.x + (Math.random() - 0.5) * 160, BRIDGE.PY + Math.random() * 80, P.z + (Math.random() - 0.5) * 160, 1); }
  if (C.cut && C.t > 90) { GOpen.cer = null; if (GOpen.grp) { scene.remove(GOpen.grp); GOpen.grp = null; } }
};
/* a firework: a rising shell, then a burst of sparks in one or two colours */
GOpen.burst = function (x, y, z, big) { GOpen.fw.push({ x, y: y - 40, z, vy: 40, ty: y, big: big || 1 }); };
GOpen.fireworks = function (dt) {
  for (let i = GOpen.fw.length - 1; i >= 0; i--) { const f = GOpen.fw[i]; f.y += f.vy * dt; emit(Part.spark, f.x, f.y, f.z, 0, -2, 0, 0.4, 0.35, 0, 1, 0.8, 0.5, 1, 0);
    if (f.y >= f.ty) { const c1 = [Math.random(), Math.random(), Math.random()], c2 = [1, 0.85, 0.3], n = 60 * f.big;
      for (let k = 0; k < n; k++) { const a = Math.random() * TAU, e = Math.acos(Math.random() * 2 - 1), v = 14 + Math.random() * 10 * f.big, c = k & 1 ? c1 : c2; emit(Part.spark, f.x, f.y, f.z, Math.sin(e) * Math.cos(a) * v, Math.cos(e) * v, Math.sin(e) * Math.sin(a) * v, 1.6 + Math.random(), 0.9 * f.big, 0, c[0], c[1], c[2], 1, 4); }
      if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime + Math.hypot(Pl.x - f.x, Pl.z - f.z) / 343, 0.7, 0.3 * f.big, 0, 800, Snd.sfx); GOpen.fw.splice(i, 1); } }
};

/* ---------- styles ---------- */
GOpen.css = function () {
  if (GOpen.cssOn) return; GOpen.cssOn = true; const st = document.createElement('style');
  st.textContent = '#goBan{position:fixed;inset:0;z-index:60;display:flex;overflow:auto;background:linear-gradient(135deg,rgba(255,45,135,.88),rgba(255,122,47,.85) 35%,rgba(255,210,58,.82) 60%,rgba(34,214,196,.88));background-size:300% 300%;animation:goBg 6s ease infinite;transition:opacity .6s}#goBan.out{opacity:0}' +
    '@keyframes goBg{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}#goFx{position:fixed;inset:0;pointer-events:none}' +
    '#goBan .goIn{position:relative;margin:auto;text-align:center;color:#fff;padding:20px 16px;max-width:900px;animation:goPop .8s cubic-bezier(.2,1.6,.4,1)}@keyframes goPop{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}' +
    '#goBan .goKick{font-weight:900;letter-spacing:.3em;font-size:clamp(12px,2vw,18px);text-shadow:0 2px 10px rgba(0,0,0,.35);animation:goPulse 1s ease-in-out infinite}@keyframes goPulse{50%{transform:scale(1.08)}}' +
    '#goBan h1{margin:10px 0 16px;font:900 clamp(34px,min(9vw,12vh),104px)/1 Georgia,serif;letter-spacing:.03em;text-shadow:0 6px 0 #c4155e,0 10px 30px rgba(0,0,0,.35)}#goBan h1 span{display:inline-block;animation:goDrop .7s cubic-bezier(.2,1.8,.4,1) both,goWave 1.6s ease-in-out infinite}' +
    '@keyframes goDrop{0%{transform:translateY(-120px) rotate(-20deg);opacity:0}100%{transform:none;opacity:1}}@keyframes goWave{0%,100%{translate:0 0}50%{translate:0 -8px}}' +
    '#goBan .goChips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}#goBan .goChips span{background:rgba(255,255,255,.22);border:2px solid rgba(255,255,255,.6);border-radius:30px;padding:6px 14px;font-weight:800;font-size:clamp(12px,1.7vw,16px);backdrop-filter:blur(4px)}' +
    '#goBan .goGift{display:flex;gap:16px;align-items:center;text-align:left;margin:min(22px,3vh) auto 0;max-width:640px;background:rgba(20,10,40,.55);border:3px solid #ffd23a;border-radius:16px;padding:14px;box-shadow:0 0 40px rgba(255,210,58,.6);animation:goGlow 1.4s ease-in-out infinite}' +
    '@keyframes goGlow{50%{box-shadow:0 0 70px rgba(255,45,135,.8)}}#goBan .goGift b{color:#ffd23a;letter-spacing:.18em;font-size:13px}#goBan .goGift h2{margin:4px 0;font:900 clamp(22px,3.6vw,34px) Georgia,serif}#goBan .goGift p{margin:0;font-size:14px;opacity:.92}' +
    '#goBan .goCar{flex:0 0 auto;width:min(36vw,220px);font-size:70px;text-align:center}#goBan .goCar img{width:100%;border-radius:10px;animation:goSpin 3s ease-in-out infinite}@keyframes goSpin{50%{transform:scale(1.06) rotate(-2deg)}}' +
    '#goBan .goBtns{margin-top:min(22px,3vh);display:flex;gap:12px;justify-content:center;flex-wrap:wrap}#goBan button{border:0;border-radius:40px;font-weight:900;cursor:pointer}#goBan .go1{font-size:clamp(18px,3vw,28px);padding:16px 34px;background:#fff;color:#e0105a;box-shadow:0 6px 0 #b80c4a,0 10px 30px rgba(0,0,0,.3);animation:goPulse .9s ease-in-out infinite}' +
    '#goBan .go2{font-size:16px;padding:12px 22px;background:rgba(0,0,0,.25);color:#fff}#goBan .goWeek{margin-top:16px;font-weight:800;font-size:14px;text-shadow:0 1px 6px rgba(0,0,0,.4)}' +
    'body.goOn #hud,body.goOn #phBtn{visibility:hidden}@media (max-width:600px){#goBan .goGift{flex-direction:column;text-align:center}}' +
    '#goChip{position:fixed;left:50%;top:calc(92px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:12;background:linear-gradient(90deg,#ff2d87,#ff7a2f,#ffd23a,#22d6c4);color:#fff;font-size:12px;padding:5px 14px;border-radius:14px;white-space:nowrap;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,.4);max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis}';
  document.head.appendChild(st);
};
