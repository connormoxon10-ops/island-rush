/* ================= service vehicles: an ambulance, a fire engine and a tow truck =================
   Driven on emergency shifts (08_duty.js), never sold. Each has a light bar whose lenses flash (red / blue, or amber on the tow truck) when
   car.siren is on, and sit dark otherwise: the flashing lamps are their own small meshes, added by the rig the first time it runs. */
const SVC_LAMP = { on: {}, off: {} };
function svcLampMat(hex, on) {
  const k = on ? 'on' : 'off'; let m = SVC_LAMP[k][hex]; if (m) return m;
  const c = new THREE.Color(hex); if (!on) c.multiplyScalar(0.22);
  m = SVC_LAMP[k][hex] = new THREE.MeshBasicMaterial({ color: c, toneMapped: !on }); if (on) m.color.multiplyScalar(2.4); return m;
}
/* the rig: lamps = [[x, y, z, w, h, d, hex, group]]; groups 0 and 1 alternate with a double strobe, group 2 (amber) rotates round */
function svcLights(lamps) {
  const box = new THREE.BoxGeometry(1, 1, 1); let t = 0;
  return (g, sus, cs, dt) => {
    let L = g.userData.svcL;
    if (!L) { L = g.userData.svcL = []; for (const l of lamps) { const m = new THREE.Mesh(box, svcLampMat(l[6], false)); m.position.set(l[0], l[1], l[2]); m.scale.set(l[3], l[4], l[5]); m.userData.l = l; g.add(m); L.push(m); } }
    if (dt > 0) t += dt; const on = !!(cs && cs.siren);
    const ph = t % 0.8, a = ph < 0.4 ? (ph % 0.2 < 0.12) : false, b = ph >= 0.4 ? (ph % 0.2 < 0.12) : false;
    for (let i = 0; i < L.length; i++) { const l = L[i].userData.l, grp = l[7]; let lit = false;
      if (on) lit = grp === 0 ? a : grp === 1 ? b : ((t * 3 + i * 0.37) % 1) < 0.45;
      const want = svcLampMat(l[6], lit); if (L[i].material !== want) L[i].material = want; }
  };
}

/* an ambulance: a tall white box body behind a van cab, a red band and a checkered strip, a red cross, light bars front and rear */
function ambulanceVan(S, gP, gG, gT, gD, gLt, tl, lod) {
  const K = carKit(lod), DK = [0.035, 0.035, 0.04], GL = [1, 1, 1], RED = [0.75, 0.04, 0.05], YEL = [0.98, 0.82, 0.08], GRN = [0.05, 0.45, 0.25], CHR = [0.8, 0.8, 0.82];
  /* the van: nose and hood, the cab, then the box */
  K.blk(gP, 0, 0.72, 1.95, 1.98, 0.62, 1.9, K.WH); K.blk(gP, 0, 1.12, 2.35, 1.9, 0.22, 1.05, K.WH, 0.16);   /* front body and sloped hood */
  K.blk(gP, 0, 1.62, 1.25, 1.96, 1.08, 1.05, K.WH);   /* cab */
  K.blk(gG, 0, 1.68, 1.86, 1.84, 0.74, 0.04, GL, -0.42); for (const sx of [-1, 1]) K.blk(gG, sx * 0.985, 1.72, 1.3, 0.02, 0.56, 0.8, GL);   /* windscreen, side windows */
  K.blk(gP, 0, 1.78, -1.2, 2.1, 2.0, 3.55, K.WH);   /* the box */
  K.blk(gD, 0, 0.62, -1.2, 2.06, 0.3, 3.6, DK);   /* the skirt under the box */
  /* livery: a red band, a checkered strip under it, a red cross on each side and the back, red rear doors' edges */
  for (const sx of [-1, 1]) { const x = sx * 1.056;
    K.blk(gT, x, 1.42, -0.4, 0.012, 0.2, 5.0, RED);
    for (let k = 0; k < 10; k++) K.blk(gT, x, 1.13, -2.85 + k * 0.36 + 0.18, 0.012, 0.32, 0.34, k % 2 ? YEL : GRN);
    K.blk(gT, x, 2.2, -1.3, 0.014, 0.62, 0.18, RED); K.blk(gT, x, 2.2, -1.3, 0.014, 0.18, 0.62, RED); }
  K.blk(gT, 0, 2.2, -2.985, 0.5, 0.15, 0.012, RED); K.blk(gT, 0, 2.2, -2.985, 0.15, 0.5, 0.012, RED);
  K.blk(gD, 0, 1.75, -2.98, 0.02, 1.9, 0.012, DK); for (const sx of [-1, 1]) K.blk(gG, sx * 0.45, 2.3, -2.982, 0.6, 0.4, 0.01, GL);   /* rear door split and windows */
  K.blk(gT, 0, 1.42, -2.98, 2.02, 0.2, 0.012, RED);
  /* grille, lamps, bumpers, mirrors */
  K.blk(gD, 0, 0.82, 2.905, 1.2, 0.3, 0.02, DK); for (let k = 0; k < 4; k++) K.blk(gT, 0, 0.72 + k * 0.07, 2.915, 1.16, 0.015, 0.012, CHR);
  for (const sx of [-1, 1]) { K.blk(gLt, sx * 0.76, 0.9, 2.905, 0.32, 0.16, 0.02, GL); K.blk(gLt, sx * 0.76, 0.6, 2.91, 0.18, 0.06, 0.02, [1, 0.6, 0.2]); K.blk(tl, sx * 0.92, 0.95, -2.99, 0.14, 0.42, 0.02, GL);
    K.blk(gD, sx * 1.12, 1.78, 1.55, 0.06, 0.3, 0.16, DK); K.tube(gD, [sx * 0.98, 1.7, 1.55], [sx * 1.1, 1.72, 1.55], 0.015, DK); }
  K.blk(gD, 0, 0.45, 2.92, 2.0, 0.22, 0.14, DK); K.blk(gD, 0, 0.45, -3.0, 2.0, 0.2, 0.14, DK); K.blk(gD, 0, 0.62, -3.12, 1.2, 0.05, 0.25, DK);   /* bumpers and the rear step */
  K.blk(gD, 0, 2.2, 1.25, 1.5, 0.07, 0.3, DK);   /* the light bar's base on the cab */
  K.done();
  return svcLights([[-0.5, 2.27, 1.25, 0.42, 0.12, 0.22, 0xff1a1a, 0], [-0.08, 2.27, 1.25, 0.32, 0.12, 0.22, 0xffffff, 1], [0.5, 2.27, 1.25, 0.42, 0.12, 0.22, 0x1a4dff, 1], [0.08, 2.27, 1.25, 0.12, 0.12, 0.22, 0xffffff, 0],
    [-0.96, 2.72, 0.6, 0.16, 0.14, 0.1, 0xff1a1a, 0], [0.96, 2.72, 0.6, 0.16, 0.14, 0.1, 0xff1a1a, 1], [-0.96, 2.72, -2.99, 0.16, 0.14, 0.04, 0xff1a1a, 1], [0.96, 2.72, -2.99, 0.16, 0.14, 0.04, 0xff1a1a, 0],
    [-0.35, 0.82, 2.925, 0.12, 0.08, 0.02, 0x1a4dff, 0], [0.35, 0.82, 2.925, 0.12, 0.08, 0.02, 0xff1a1a, 1], [-1.06, 1.42, 1.9, 0.02, 0.1, 0.18, 0xff1a1a, 0], [1.06, 1.42, 1.9, 0.02, 0.1, 0.18, 0x1a4dff, 1]]);
}

/* a fire engine: a tall cab-over cab, lockers with roller shutters down the sides, a ladder on top, a white band, chrome bumper and reel */
function fireEngine(S, gP, gG, gT, gD, gLt, tl, lod) {
  const K = carKit(lod), DK = [0.035, 0.035, 0.04], GL = [1, 1, 1], WHT = [0.92, 0.92, 0.9], CHR = [0.82, 0.83, 0.85], ALU = [0.7, 0.72, 0.74], YEL = [0.98, 0.8, 0.1];
  K.blk(gP, 0, 1.62, 2.55, 2.3, 1.75, 1.6, K.WH);   /* cab */
  K.blk(gG, 0, 2.05, 3.36, 2.12, 0.78, 0.03, GL, -0.08); for (const sx of [-1, 1]) { K.blk(gG, sx * 1.152, 2.05, 2.75, 0.02, 0.66, 0.9, GL); K.blk(gG, sx * 1.152, 2.05, 1.95, 0.02, 0.66, 0.6, GL); }
  K.blk(gD, 0, 2.55, 2.45, 2.24, 0.06, 1.5, DK);   /* roof edge */
  K.blk(gP, 0, 1.55, -1.0, 2.36, 1.6, 4.6, K.WH);   /* body */
  K.blk(gD, 0, 0.7, -0.5, 2.3, 0.22, 6.0, DK);   /* frame under it */
  /* lockers: aluminium roller shutters, three a side */
  for (const sx of [-1, 1]) { const x = sx * 1.186;
    for (const z of [0.6, -0.9, -2.4]) { K.blk(gT, x, 1.55, z, 0.012, 1.2, 1.3, ALU); for (let k = 0; k < 9; k++) K.blk(gT, x + sx * 0.003, 1.0 + k * 0.13, z, 0.008, 0.012, 1.28, [0.55, 0.57, 0.6]); K.blk(gT, x + sx * 0.006, 1.02, z, 0.01, 0.05, 0.5, CHR); }
    K.blk(gT, x, 2.36, -1.0, 0.014, 0.12, 4.6, WHT); K.blk(gT, sx * 1.152, 1.15, 2.55, 0.014, 0.14, 1.6, WHT); K.blk(gT, sx * 1.152, 1.3, 2.55, 0.014, 0.04, 1.6, YEL); }
  /* the ladder on the roof (two rails and rungs) and a hose reel at the back */
  for (const sx of [-1, 1]) { K.blk(gT, sx * 0.42, 2.48, -0.8, 0.06, 0.12, 5.6, ALU); for (const z of [1.6, -3.0]) K.blk(gD, sx * 0.42, 2.38, z, 0.08, 0.1, 0.1, DK); }
  for (let k = 0; k < 18; k++) K.blk(gT, 0, 2.48, 1.9 - k * 0.31, 0.84, 0.035, 0.035, ALU);
  K.drum(gD, 0, 1.75, -3.34, 0.42, 0.16, [0.3, 0.3, 0.32], 'z'); K.drum(gT, 0, 1.75, -3.36, 0.36, 0.14, YEL, 'z');
  /* nose: chrome bumper, grille, lamps; the back: tail lamps and a step */
  K.blk(gT, 0, 0.62, 3.42, 2.3, 0.3, 0.16, CHR); K.blk(gT, 0, 1.12, 3.36, 1.3, 0.52, 0.02, CHR); for (let k = 0; k < 6; k++) K.blk(gD, 0, 0.92 + k * 0.08, 3.37, 1.24, 0.02, 0.02, DK);
  for (const sx of [-1, 1]) { K.drum(gLt, sx * 0.85, 1.0, 3.37, 0.13, 0.03, GL, 'z'); K.blk(gLt, sx * 1.02, 0.66, 3.51, 0.14, 0.06, 0.02, [1, 0.6, 0.2]); K.blk(tl, sx * 1.0, 0.95, -3.31, 0.16, 0.38, 0.02, GL); K.blk(gD, sx * 1.3, 2.2, 3.1, 0.05, 0.4, 0.2, DK); }
  K.blk(gD, 0, 0.55, -3.38, 2.2, 0.18, 0.2, DK);
  K.blk(gD, 0, 2.6, 2.6, 1.8, 0.08, 0.3, DK);
  K.done();
  return svcLights([[-0.65, 2.68, 2.6, 0.5, 0.13, 0.24, 0xff1a1a, 0], [0, 2.68, 2.6, 0.36, 0.13, 0.24, 0xffffff, 1], [0.65, 2.68, 2.6, 0.5, 0.13, 0.24, 0xff1a1a, 1],
    [-1.1, 2.4, -3.32, 0.14, 0.18, 0.04, 0xff1a1a, 0], [1.1, 2.4, -3.32, 0.14, 0.18, 0.04, 0xff1a1a, 1], [-0.5, 1.12, 3.38, 0.14, 0.1, 0.02, 0xff1a1a, 1], [0.5, 1.12, 3.38, 0.14, 0.1, 0.02, 0xff1a1a, 0],
    [-1.19, 1.0, 3.0, 0.02, 0.12, 0.22, 0xff1a1a, 0], [1.19, 1.0, 3.0, 0.02, 0.12, 0.22, 0xff1a1a, 1]]);
}

/* a tow truck: a pickup-style cab, a deck with a crane boom and a winch hook, and a wheel-lift at the back */
function towTruck(S, gP, gG, gT, gD, gLt, tl, lod) {
  const K = carKit(lod), DK = [0.035, 0.035, 0.04], GL = [1, 1, 1], CHR = [0.8, 0.81, 0.83], STEEL = [0.32, 0.33, 0.35], STRIPE = [0.1, 0.1, 0.1];
  K.blk(gP, 0, 0.82, 2.1, 2.0, 0.66, 1.8, K.WH); K.blk(gP, 0, 1.2, 2.25, 1.94, 0.16, 1.45, K.WH, 0.07);   /* nose and hood */
  K.blk(gP, 0, 1.62, 0.85, 2.0, 1.12, 1.3, K.WH);   /* cab */
  K.blk(gG, 0, 1.75, 1.52, 1.86, 0.6, 0.04, GL, -0.35); for (const sx of [-1, 1]) K.blk(gG, sx * 1.006, 1.78, 0.85, 0.02, 0.5, 1.0, GL); K.blk(gG, 0, 1.8, 0.195, 1.6, 0.42, 0.02, GL);
  K.blk(gD, 0, 0.82, -1.5, 2.02, 0.42, 3.0, STEEL);   /* the deck */
  for (const sx of [-1, 1]) { K.blk(gP, sx * 0.94, 1.15, -1.5, 0.14, 0.36, 3.0, K.WH); for (let k = 0; k < 6; k++) K.blk(gT, sx * 1.016, 1.15, -0.2 - k * 0.5, 0.012, 0.3, 0.22, k % 2 ? STRIPE : [0.95, 0.75, 0.1]); }
  /* the boom: a post, the arm raked back, a cable and the hook */
  K.blk(gD, 0, 1.55, -0.5, 0.42, 1.0, 0.42, STEEL);
  K.blk(gT, 0, 2.15, -1.55, 0.3, 0.26, 2.5, [0.85, 0.15, 0.1], 0.32);
  K.tube(gD, [0, 1.75, -2.72], [0, 1.0, -2.75], 0.012, DK); K.drum(gT, 0, 0.95, -2.75, 0.07, 0.05, CHR, 'x');
  /* the wheel-lift: a low frame sticking out behind */
  K.blk(gD, 0, 0.45, -3.25, 0.2, 0.12, 0.7, STEEL); K.blk(gD, 0, 0.45, -3.6, 1.5, 0.1, 0.15, STEEL); for (const sx of [-1, 1]) K.blk(gD, sx * 0.62, 0.48, -3.48, 0.12, 0.08, 0.35, STEEL);
  /* grille, lamps, bumpers */
  K.blk(gD, 0, 0.88, 3.005, 1.3, 0.42, 0.02, DK); for (let k = 0; k < 5; k++) K.blk(gT, 0, 0.72 + k * 0.08, 3.015, 1.26, 0.02, 0.012, CHR);
  for (const sx of [-1, 1]) { K.blk(gLt, sx * 0.78, 0.98, 3.005, 0.28, 0.16, 0.02, GL); K.blk(tl, sx * 0.9, 1.0, -3.0, 0.12, 0.3, 0.02, GL); K.blk(gD, sx * 1.12, 1.82, 1.25, 0.05, 0.28, 0.14, DK); }
  K.blk(gT, 0, 0.5, 3.06, 2.0, 0.24, 0.14, CHR); K.blk(gD, 0, 0.55, -3.0, 2.0, 0.2, 0.12, DK);
  K.blk(gD, 0, 2.21, 0.85, 1.5, 0.07, 0.3, DK);
  K.done();
  return svcLights([[-0.55, 2.28, 0.85, 0.3, 0.13, 0.22, 0xffa000, 2], [-0.18, 2.28, 0.85, 0.3, 0.13, 0.22, 0xffa000, 2], [0.18, 2.28, 0.85, 0.3, 0.13, 0.22, 0xffa000, 2], [0.55, 2.28, 0.85, 0.3, 0.13, 0.22, 0xffa000, 2],
    [-0.95, 1.4, -3.0, 0.12, 0.1, 0.04, 0xffa000, 2], [0.95, 1.4, -3.0, 0.12, 0.1, 0.04, 0xffa000, 2]]);
}
CUSTOM_CARS.ambulance = ambulanceVan; CUSTOM_CARS.fireengine = fireEngine; CUSTOM_CARS.towtruck = towTruck;
