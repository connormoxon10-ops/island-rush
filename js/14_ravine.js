/* ================= THE RAVINE RUN =================
   A new rally stage made of ravines, and a prize car for beating it.
   - "Ravine Run": 2.7 km along a canyon floor with five ravine gaps to clear (the last one, the Maw, wider and deeper than any other on the island),
     a rock gorge, plank gates and a finish jump. It is in the rally lobby at the race office like the other stages.
   - Beat it (win against Pro or Elite rivals, or take gold) and the Ironback is yours: an original lifted military-style 4x4 with an armoured
     wedge nose, an open cockpit under a roll cage, separate angular fenders over huge knobby tyres and long-travel coilovers you can see.
     Nobody can buy one; until it is won it doesn't show in the garage.
   - It takes the Isla Solana grand opening's place: the first time you play after this update a banner features the Ravine Run and its prize, and
     "Race it now" takes you to the race office with the stage picked (14_gopen.js). */
const RAVINE = { STAGE: 'ravines', ID: 'ironback', NEED: 2 };
const Ravine = {};

/* ---------- the stage: long straights for the gaps, a gorge in the middle ---------- */
RY_STAGES.push({
  id: RAVINE.STAGE, name: 'Ravine Run', sub: 'Canyon ravine stage', theme: 'canyon', seed: 105, pace: 25.5,
  obs: [{ k: 'ravine', e: 0, at: 96, name: 'First gap' }, { k: 'ravine', e: 2, at: 62, name: 'Split rock' }, { k: 'ravine', e: 5, at: 66, name: 'Rattlesnake cut' },
    { k: 'ravine', e: 9, at: 110, name: 'The Maw', span: 16, depth: 9, land: 30 }, { k: 'ravine', e: 13, at: 64, name: 'Last leap' }],
  elems: [['S', 220], ['C', 130, -36], ['S', 170], ['C', 100, 58], ['C', 90, -44], ['S', 190], ['C', 84, -96], ['S', 150], ['C', 110, 64], ['S', 210], ['C', 120, -40], ['S', 140], ['C', 90, 80], ['S', 180], ['C', 120, -52], ['S', 120], ['C', 100, 44], ['S', 300]],
  feats: [{ k: 'whoops', e: 11, at: 20, n: 4, lam: 13, amp: 0.5 }, { k: 'dip', e: 15, at: 30, depth: 1.3, len: 22 }, { k: 'jump', e: 17, at: 230, rise: 1.3, up: 18, down: 12, drop: 1.5, land: 40, name: 'Finish jump' }],
  walls: [{ e: 7, at: 110 }, { e: 11, at: 100 }, { e: 17, at: 90 }], secs: [[0, 0], [480, 1], [900, 0], [1350, 3], [1650, 0], [2050, 1], [2350, 0]],
  rails: [{ e: 7, at: 0, len: 90, side: 0, k: 'rock', h: 5.6, gap: 1.6 }],
  info: 'A 2.7 km run down a canyon floor with five ravines to clear, the last of them the Maw, the widest gap on the island. Hard clay, loose gravel, drifted sand and a narrow rock gorge. Commit to every jump.'
});
Ravine.idx = () => RY_STAGES.findIndex((s) => s.id === RAVINE.STAGE);

/* ---------- the prize car ---------- */
(function ravineCar() {
  if (CAR_BY_ID[RAVINE.ID]) return;
  const d = { id: RAVINE.ID, name: 'Ironback', cls: 'Prize · lifted military 4x4', price: 0, paint: 3, olive: 0x59633b, dy: 0.95, snd: { f: 0.6, lp: 0.7 }, dial: 220, rank: 0, exclusive: true, ravine: true,
    blurb: 'The Ravine Run prize. A lifted military-style 4x4: an armoured wedge nose with a winch and brush guard, an open cockpit under a roll cage, angular fenders over huge knobby tyres and long-travel coilovers. Fast for its size and unstoppable off the road.',
    p: { crawl: 0.8, m: 2080, a: 1.5, b: 1.45, Iz: 4400, rw: 0.63, fd: 3.9, gears: [3.6, 2.2, 1.5, 1.12, 0.9, 0.74], idle: 800, red: 5600, track: 1.86, cgh: 0.95, rd: 0.7, awd: true, rsf: 0.5, ab: 0.5, cf: 9.4, cr: 11 },
    t: { Tmax: 760, mu: 1.12, cd: 0.9, brk: 1.0, off: 1.6, cl: 0 }, stats: { spd: 7, acc: 8, hdl: 6, off: 10 },
    body: { susp: 0.4, L: 4.72, W: 2.3, H: 0.55, C: 0.5, wr: 0.63, y0: 1.28, tw: 0.46, rim: [0.2, 0.22, 0.18], rimStyle: 'steel', tire: 'knobby', custom: 'ironback' } };
  CARS.push(d); CAR_BY_ID[d.id] = d; const b = d.body; d.top = (b.y0 != null ? b.y0 : 0.36) + b.H + 0.1 + b.C; d.hl = b.L / 2;
})();
/* the body, built from the car kit like the other hand-built cars (06_carmodel_more.js). Paint goes on the tub, the nose plate and the fenders. */
function ironbackRig(S, gP, gG, gT, gD, gLt, tl, lod) {
  /* the lift: everything but the suspension is built LIFT higher than its numbers say, through builders that add it to every vertex */
  const LIFT = 0.3, _lm = new THREE.Matrix4(), up = (gb) => ({ vtx: (x, y, z, ...a) => gb.vtx(x, y + LIFT, z, ...a), geo: (g, m, c, s) => { _lm.makeTranslation(0, LIFT, 0).multiply(m); gb.geo(g, _lm, c, s); }, box: (x0, y0, z0, x1, y1, z1, ...a) => gb.box(x0, y0 + LIFT, z0, x1, y1 + LIFT, z1, ...a) });
  const gS = gD; gP = up(gP); gG = up(gG); gT = up(gT); gD = up(gD); gLt = up(gLt); tl = up(tl);
  const K = carKit(lod), BLK = [0.012, 0.012, 0.014], DK = [0.035, 0.035, 0.04], STL = [0.09, 0.095, 0.1], GUN = [0.15, 0.16, 0.16], CHR = [0.62, 0.63, 0.65], ORG = [0.95, 0.42, 0.06], GL = [1, 1, 1], WH = K.WH, sg = lod ? 16 : 28, P = Math.PI;
  const wf = S.wheels.find((w) => w.front), wr = S.wheels.find((w) => !w.front), AX = [wf, wr].map((w) => Object.assign({}, w, { r: w.r - LIFT * 0.55 })), pad = 0.14;
  /* the tub: a low sloping bonnet up to the cowl, an open cockpit, a raised rear deck */
  const B = { top: [[2.36, 1.4], [2.3, 1.48], [1.9, 1.56], [0.8, 1.7], [0.7, 1.74], [0.62, 1.48], [-0.95, 1.48], [-1.04, 1.64], [-2.28, 1.64], [-2.36, 1.56]],
    bot: [[2.36, 1.18], [2.2, 1.06], [-2.2, 1.06], [-2.36, 1.14]],
    wid: [[2.36, 0.78], [2.24, 0.9], [1.6, 0.96], [0.6, 1.0], [-2.36, 0.98]], exp: [[2.36, 7], [-2.36, 8]] };
  const body = bodySec(B, AX, pad), aw = (z) => tabZ(B.wid, z);
  K.loft(gP, bodyZs(2.36, -2.36, 0.07, AX, pad).map((z) => body(z)), WH, { seg: sg, cap: [1, 1] });
  wheelWells(K, gD, { wheels: S.wheels.map((w) => Object.assign({}, w, { r: w.r - LIFT * 0.55 })) }, pad, 1.1, aw);
  /* the cockpit floor, seats, wheel and dash */
  K.blk(gD, 0, 1.5, -0.16, 1.86, 0.03, 1.5, DK);
  for (const sx of [-1, 1]) { K.blk(gD, sx * 0.46, 1.62, -0.25, 0.52, 0.14, 0.56, BLK); K.blk(gD, sx * 0.46, 1.96, -0.56, 0.5, 0.62, 0.12, BLK, 0.16); K.blk(gD, sx * 0.46, 2.3, -0.6, 0.3, 0.12, 0.1, BLK, 0.16); }
  K.blk(gD, 0, 1.66, 0.58, 1.84, 0.2, 0.2, DK); K.drum(gD, -0.46, 1.9, 0.34, 0.19, 0.035, BLK, 'z'); K.tube(gD, [-0.46, 1.9, 0.34], [-0.46, 1.72, 0.55], 0.03, BLK);
  /* the windscreen: a flat pane in a steel frame, leaning back */
  K.blk(gG, 0, 2.0, 0.62, 1.66, 0.5, 0.02, GL, -0.32);
  for (const sx of [-1, 1]) K.tube(gD, [sx * 0.86, 1.74, 0.72], [sx * 0.86, 2.26, 0.53], 0.035, GUN);
  K.tube(gD, [-0.86, 2.26, 0.53], [0.86, 2.26, 0.53], 0.035, GUN); K.tube(gD, [-0.86, 1.74, 0.72], [0.86, 1.74, 0.72], 0.03, GUN);
  /* roll cage: a main hoop behind the seats, bars forward to the screen and back to the deck, a cross brace, a light bar on top */
  K.path(gD, [[0.94, 1.48, -0.8], [0.84, 2.36, -0.84], [-0.84, 2.36, -0.84], [-0.94, 1.48, -0.8]], 0.055, GUN);
  for (const sx of [-1, 1]) { K.tube(gD, [sx * 0.84, 2.36, -0.84], [sx * 0.86, 2.26, 0.53], 0.045, GUN); K.tube(gD, [sx * 0.84, 2.36, -0.84], [sx * 0.82, 1.64, -2.0], 0.045, GUN); }
  K.tube(gD, [0.84, 2.36, -0.84], [-0.9, 1.6, -0.8], 0.04, GUN);
  K.blk(gD, 0, 2.44, 0.42, 1.36, 0.1, 0.1, BLK); for (let k = 0; k < 6; k++) K.blk(gLt, -0.56 + k * 0.224, 2.44, 0.475, 0.17, 0.06, 0.01, GL);
  for (const sx of [-1, 1]) K.tube(gD, [sx * 0.6, 2.39, 0.42], [sx * 0.62, 2.28, 0.53], 0.02, BLK);
  /* the nose: an armour plate sloping down to a heavy bumper with a winch, tow hooks, a brush guard and four square lamps in dark pods */
  K.blk(gP, 0, 1.3, 2.43, 1.62, 0.42, 0.08, WH, -0.55);
  K.blk(gD, 0, 1.04, 2.5, 2.04, 0.18, 0.22, STL); K.drum(gT, 0, 1.04, 2.64, 0.09, 0.6, DK, 'x'); K.blk(gD, 0, 1.04, 2.7, 0.26, 0.09, 0.05, CHR);
  for (const sx of [-1, 1]) {
    K.drum(gT, sx * 0.74, 0.96, 2.63, 0.05, 0.04, ORG, 'x');
    K.path(gD, [[sx * 0.82, 1.12, 2.6], [sx * 0.78, 1.58, 2.55], [sx * 0.32, 1.66, 2.52]], 0.04, GUN);
    for (const x of [0.5, 0.74]) { K.blk(gD, sx * x, 1.42, 2.5, 0.19, 0.15, 0.06, BLK, -0.55); K.blk(gLt, sx * x, 1.425, 2.535, 0.14, 0.1, 0.01, GL, -0.55); }
    K.blk(gLt, sx * 0.9, 1.2, 2.47, 0.1, 0.05, 0.01, [1, 0.62, 0.2]);
  }
  K.tube(gD, [-0.32, 1.66, 2.52], [0.32, 1.66, 2.52], 0.04, GUN);
  /* bonnet: two raised vents and tie-down latches */
  for (const sx of [-1, 1]) { K.blk(gD, sx * 0.4, 1.66, 1.4, 0.38, 0.05, 0.6, DK, -0.06); for (let k = 0; k < 4; k++) K.blk(gD, sx * 0.4, 1.69, 1.18 + k * 0.14, 0.34, 0.012, 0.03, BLK, -0.06); K.blk(gT, sx * 0.9, 1.56, 1.9, 0.05, 0.08, 0.12, CHR); }
  /* fenders: separate angular guards over each wheel, a flat shelf each side of the arch */
  for (const sx of [-1, 1]) for (const w of AX) {
    const R = w.r + pad + 0.06, x = sx * (Math.abs(w.x) + 0.02);
    K.arc(gP, x, w.r, w.z, R, 0.52, 0.22, P - 0.22, WH);
    K.blk(gP, x, w.r + R + 0.02, w.z, 0.56, 0.06, R * 1.25, WH); for (const s of [-1, 1]) K.blk(gP, x, w.r + R * 0.72, w.z + s * R * 0.86, 0.56, 0.06, R * 0.5, WH, s * 0.78);   /* a flat top and two chamfers: an angular guard */
    K.blk(gD, x + sx * 0.27, w.r + 0.2, w.z, 0.02, 0.08, R * 1.6, BLK);
  }
  /* sides: sloped armour panels, rock sliders, grab handles, a jerry can each side of the deck */
  for (const sx of [-1, 1]) {
    K.blk(gD, sx * 1.02, 1.2, 0, 0.07, 0.36, 1.3, GUN, 0, 0, sx * 0.32); for (const z of [-0.5, 0, 0.5]) K.ball(gT, sx * 1.07, 1.32, z, 0.025, 0.025, 0.025, CHR);   /* bolted gunmetal armour */
    K.tube(gD, [sx * 1.02, 0.98, wf.z - wf.r - pad - 0.1], [sx * 1.02, 0.98, wr.z + wr.r + pad + 0.1], 0.05, STL); for (const z of [0.45, -0.45]) K.tube(gD, [sx * 1.02, 0.98, z], [sx * 0.7, 1.08, z], 0.035, STL);
    K.path(gD, [[sx * 0.98, 1.5, 0.1], [sx * 1.04, 1.62, 0.0], [sx * 1.04, 1.62, -0.4], [sx * 0.98, 1.5, -0.5]], 0.022, GUN);
    K.blk(gD, sx * 0.7, 1.86, -1.25, 0.18, 0.4, 0.3, [0.14, 0.18, 0.08]); K.blk(gD, sx * 0.7, 2.09, -1.18, 0.06, 0.06, 0.1, [0.14, 0.18, 0.08]);
    K.tube(gD, [sx * 0.95, 1.86, 0.62], [sx * 1.12, 1.98, 0.6], 0.015, BLK); K.blk(gD, sx * 1.16, 2.0, 0.58, 0.06, 0.18, 0.13, BLK); K.blk(gG, sx * 1.16, 2.0, 0.51, 0.05, 0.15, 0.005, GL);
  }
  /* the lift you can see: frame rails, a skid plate, A-arms out to each hub and a long orange coilover per wheel */
  for (const sx of [-1, 1]) K.tube(gD, [sx * 0.5, 1.02, 2.3], [sx * 0.5, 1.02, -2.3], 0.06, STL);
  K.blk(gD, 0, 0.94, 1.5, 1.1, 0.04, 1.1, STL, 0.08);
  for (const w of S.wheels) {
    const sx = w.side, hx = sx * (Math.abs(w.x) - w.w / 2 - 0.08), hub = [hx, w.r, w.z];
    for (const dz of [-0.3, 0.3]) { K.tube(gS, [sx * 0.5, 1.0 + LIFT, w.z + dz], hub, 0.035, STL); K.tube(gS, [sx * 0.52, 0.8 + LIFT, w.z + dz * 0.8], [hx, w.r - 0.12, w.z], 0.03, STL); }
    const top = [sx * 0.62, 1.34 + LIFT, w.z + (w.front ? -0.12 : 0.12)], mid = [hx * 0.82, w.r + 0.08, w.z];
    K.tube(gS, top, mid, 0.085, ORG); K.tube(gS, mid, [hx * 0.9, w.r - 0.02, w.z], 0.035, CHR);
    for (let k = 0; k < 6; k++) { const t = 0.12 + k * 0.14; K.tube(gS, [lerp(top[0], mid[0], t) , lerp(top[1], mid[1], t), lerp(top[2], mid[2], t)], [lerp(top[0], mid[0], t + 0.07), lerp(top[1], mid[1], t + 0.07) + 0.02, lerp(top[2], mid[2], t + 0.07)], 0.1, [0.75, 0.3, 0.04]); }
  }
  /* the rear deck: a spare lying flat under straps; the back: bumper, square tail lamps, a hitch and twin exhausts */
  K.drum(gD, 0, 1.78, -1.7, 0.5, 0.26, BLK, 'y'); K.drum(gT, 0, 1.79, -1.7, 0.27, 0.27, [0.2, 0.22, 0.18], 'y'); K.drum(gT, 0, 1.8, -1.7, 0.08, 0.28, CHR, 'y');
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; K.blk(gD, Math.cos(a) * 0.5, 1.78 + (i % 2 ? 0.05 : -0.05), -1.7 + Math.sin(a) * 0.5, 0.12, 0.1, 0.05, BLK, 0, -a); }
  for (const x of [-0.25, 0.25]) K.blk(gD, x, 1.93, -1.7, 0.05, 0.02, 1.06, [0.75, 0.55, 0.08]);
  K.blk(gD, 0, 1.06, -2.44, 2.0, 0.2, 0.18, STL); K.blk(gD, 0, 0.96, -2.58, 0.2, 0.1, 0.24, STL); K.ball(gT, 0, 1.03, -2.68, 0.05, 0.05, 0.05, CHR);
  for (const sx of [-1, 1]) {
    K.blk(gD, sx * 0.78, 1.42, -2.37, 0.24, 0.18, 0.04, BLK); K.blk(tl, sx * 0.78, 1.42, -2.392, 0.18, 0.12, 0.01, GL); K.blk(gLt, sx * 0.55, 1.42, -2.392, 0.08, 0.12, 0.01, [1, 0.62, 0.2]);
    K.drum(gT, sx * 0.45, 1.1, -2.5, 0.055, 0.2, DK, 'z'); carExh(sx * 0.45, 1.1 + LIFT, -2.6, 0, 0, -1);
  }
  K.done();
}
CUSTOM_CARS.ironback = ironbackRig;

/* ---------- winning it ---------- */
Ravine.S = function () {
  if (save.ravine) return save.ravine; let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.ravine; } catch (e) { r = null; }
  save.ravine = { runs: (r && r.runs | 0) || 0, won: !!(r && r.won) }; return save.ravine;
};
Ravine.how = 'Win against Pro or Elite rivals, or take gold, to win the Ironback';
/* the line in the rally lobby under the stage's description */
Ravine.lobby = function () {
  const own = !!save.owned[RAVINE.ID];
  return '<div class="rlprize" style="border-color:#ffb020"><small>' + (own ? 'Prize won' : 'Prize car') + '</small><span><b>Ironback</b> · lifted military-style 4x4</span><span>' + (own ? 'It\'s in your garage' : Ravine.how) + '</span></div>';
};
/* called from Rally.finish: pays out the car the first time the stage is beaten, and says what is still needed otherwise */
Ravine.finish = function (medal, place, lvl) {
  if (!RY.st || RY.st.id !== RAVINE.STAGE) return ''; const S = Ravine.S(); S.runs++;
  const beat = medal === 3 || (place === 1 && lvl >= RAVINE.NEED);
  if (beat && !save.owned[RAVINE.ID]) {
    save.owned[RAVINE.ID] = true; S.won = true; if (typeof GAR !== 'undefined') GAR.dirty = true; writeSave();
    setTimeout(() => UI.banner('PRIZE CAR WON', 'The Ironback is yours: drive it from the garage'), 600);
    return '<p class="rlp" style="color:#ffb020;font-weight:700;margin:8px 0">🏆 You beat the Ravine Run: the Ironback is yours! Drive it from the garage.</p>';
  }
  writeSave();
  return save.owned[RAVINE.ID] ? '' : '<p class="rlp dim" style="margin:8px 0">' + Ravine.how + '.</p>';
};
/* "Race it now": to the race office, the rally lobby open on the Ravine Run */
Ravine.go = function () {
  if (!Track.s || App.mode !== 'play') return; if (Foot.on) Foot.board(true);
  const x = Track.s.cx + TRK.OFFICE[0], z = Track.s.cz + TRK.OFFICE[1] - 16; loadAround(x, z, 10); spawnAt(x, z, Math.PI);
  save.rally.stage = Ravine.idx(); Race.near = true; Race.open(); if (App.mode === 'rlobby') Rally.open();
};
Ravine.S();   /* read the record in now, so a save written before it is ever touched keeps it */
