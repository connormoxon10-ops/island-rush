/* ================= SKYDIVING, WINGSUITS AND BASE JUMPS =================
   Three ways up:
     - bail out of any aircraft in flight: F in a plane, helicopter or blimp more than 60 m up (you always carry a parachute; the aircraft goes
       back to its stand)
     - a base jump: run or fall off anything high enough (more than 28 m to the ground below: the Solana Gateway's deck, a roof) and you are
       falling with a parachute on your back
     - the Drop Zone at the airfield: a beam over a bullseye on the grass between the runway and the taxiway. E there and you are taken up to
       1,300 m, upwind of it. Land on the bullseye for the big money.
   In the air:
     FREEFALL  belly to earth, real drag: about 200 km/h is terminal. W tracks head-down (faster, and you move across the ground), S slows you,
               A/D turn.
     WINGSUIT  E spreads the wings: a glide of about 2.5 to 1 at 150-200 km/h. W dives for speed, S pulls up (trading speed for height),
               A/D bank and turn. Fly within 30 m of the ground, trees or buildings for proximity points, paid when you land.
     CANOPY    Space opens the parachute: a ram-air canopy that inflates over a couple of seconds with an opening shock. A/D pull the toggles to
               turn (a turning canopy sinks faster), W dives on the front risers, S brakes. A good flare (S held just before the ground) turns
               the last of your speed into lift for a soft, stand-up landing.
   Landing: under a canopy, a soft touchdown is a stand-up landing; a fast one hurts. Into the water you swim ashore. Onto a roof you can land.
   Hitting the ground or a wall fast without a canopy kills you. Below 400 m in freefall the altimeter flashes PULL and beeps.
   The diver is a full skinned Human posed bone by bone (box position, tracking dive, spread wingsuit, sitting in the harness with hands on the
   toggles), the wingsuit's membranes are stretched between the wrists, hips and ankles every frame, and the canopy is a nine-cell ram-air wing
   on its lines. */
const PARA = { G: 9.81, TV: 55, TVD: 80, PULL: 400, BAIL: 60, BASE: 28, DZR: [3, 8, 16], DZPAY: [1500, 700, 300], PRICE: 250, ALT: 1300, PROX: 30 };
const Para = { on: false, mode: 'free', p: null, t: 0, open: 0, wing: false, built: false, hu: null, grp: null, can: null, lines: null, memb: null, cam: null, dz: null, dzOn: false, near: false,
  prox: 0, proxT: 0, proxK: 0, fe: 1, roll: 0, pitch: 0, beepT: 0, hudT: 0, msg: '', S: null, last: null };
const _skq = new THREE.Quaternion(), _skq2 = new THREE.Quaternion(), _ske = new THREE.Euler(0, 0, 0, 'YXZ'), _skv = new THREE.Vector3(), _skw = new THREE.Vector3(), _sku = new THREE.Vector3(), _skY = new THREE.Vector3(0, -1, 0);
const _skg = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false }, _skg2 = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false };
const _skIn = { f: 0, r: 0 };

/* the save: jumps, best landing, best proximity */
Para.save = function () { if (save.sky) return save.sky; let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.sky; } catch (e) { r = null; } save.sky = { jumps: (r && r.jumps | 0) || 0, best: r && r.best != null ? +r.best : null, prox: (r && +r.prox) || 0, free: !!(r && r.free) }; return save.sky; };

/* ---------- input: keys, the touch pad, a gamepad's left stick ---------- */
function paraIn() {
  const K = Keys, T = TouchIn, I = _skIn;
  I.f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + (T.gas || 0) - (T.brk || 0); I.r = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + (T.r || 0) - (T.l || 0);
  let pads = null; try { pads = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { pads = null; }
  if (pads) for (const p of pads) if (p && p.connected) { const dz = (v) => (Math.abs(v) > 0.15 ? v : 0); I.r += dz(p.axes[0]); I.f -= dz(p.axes[1]);
    const a = p.buttons[0] && p.buttons[0].pressed, x = p.buttons[2] && p.buttons[2].pressed; if (a && !Para.padA) Para.key('Space'); if (x && !Para.padX) Para.key('KeyE'); Para.padA = a; Para.padX = x; break; }
  /* the touch pad: CHUTE (the jump button) opens the parachute, WINGS (the run button) spreads the suit */
  if (T.hand && !Para.tH) Para.key('Space'); if (T.nit && !Para.tN) Para.key('KeyE'); Para.tH = !!T.hand; Para.tN = !!T.nit;
  I.f = clamp(I.f, -1, 1); I.r = clamp(I.r, -1, 1); return I;
}

/* ---------- the diver, the wingsuit and the canopy ---------- */
Para.build = function () {
  if (Para.built) return; Para.built = true; const grp = Para.grp = new THREE.Group(); grp.visible = false; scene.add(grp);
  /* the wingsuit membranes: arm wings (shoulder, wrist, hip, knee) and the leg wing (both hips, both ankles), refitted to the bones every frame */
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3 * 3), 3));
  Para.memb = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.6, side: THREE.DoubleSide })); Para.memb.frustumCulled = false; Para.memb.visible = false; grp.add(Para.memb);
  /* the canopy: nine cells across an arched span, alternating colours, a little thicker at the leading edge */
  const span = 8.6, chord = 3.1, nx = 18, nz = 6, g = new THREE.BufferGeometry(), pos = [], col = [], idx = [], cA = new THREE.Color(0xe8213a), cB = new THREE.Color(0xf4f1ea), cC = new THREE.Color(0x1a3a8f);
  const arch = (x) => -0.075 * x * x, prof = (z) => { const u = (z / chord) + 0.5; return 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - 0.35 * u); };
  for (const side of [1, -1]) { const b0 = pos.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * span, z = (j / nz - 0.5) * chord, y = arch(x) + (side > 0 ? prof(z) : 0); pos.push(x, y, z); const cell = Math.min(8, Math.floor(i / nx * 9)); const c = cell === 4 ? cC : cell % 2 ? cB : cA; col.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b0 + j * (nx + 1) + i; if (side > 0) idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); else idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  Para.can = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })); Para.can.castShadow = true; Para.can.visible = false; grp.add(Para.can);
  /* the lines: from points under the canopy down to the risers at the shoulders */
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 2 * 3), 3));
  Para.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2b2b2b, transparent: true, opacity: 0.7 })); Para.lines.frustumCulled = false; Para.lines.visible = false; grp.add(Para.lines);
};
Para.makeDiver = function () {
  if (Para.hu) { Para.grp.remove(Para.hu.root); }
  const a = footApp(), hu = Para.hu = Human.make(pedSpec(a, 3.7)); hu.root.rotation.order = 'YXZ'; Para.grp.add(hu.root);
};
/* aim a bone (rest pose hanging down its parent's -y) along a direction given in its parent's frame */
function paraAim(bone, x, y, z) { _sku.set(x, y, z).normalize(); bone.quaternion.setFromUnitVectors(_skY, _sku); }
/* aim the child bone along a direction given in the parent bone's parent frame (so a forearm can be pointed in the body's terms) */
function paraAim2(par, bone, x, y, z) { _sku.set(x, y, z).normalize(); _skq2.copy(par.quaternion).invert(); _sku.applyQuaternion(_skq2); bone.quaternion.setFromUnitVectors(_skY, _sku); }
const _skL = (a, b, k) => a + (b - a) * k;
/* the pose: k* are 0..1 blends: dive (tracking), back (slowing), wing (wingsuit spread), can (sitting in the harness), brL/brR (toggles down) */
Para.pose = function (dt, time) {
  const hu = Para.hu, b = hu.b, P = Para.p, S = Para.S; if (!hu) return;
  const dv = S.dive, bk = S.back, wg = S.wing, cn = S.can, fl = 1 - cn, wob = Math.sin(time * 11) * 0.03 * fl;
  /* arms. Box: upper arms out and a little toward the head, forearms toward the head. Tracking: swept back along the sides. Wingsuit: straight out.
     Canopy: raised to the toggles, pulled down to brake or turn */
  for (const sd of [-1, 1]) {
    const L = sd < 0, arm = L ? b.armL : b.armR, el = L ? b.elL : b.elR, br = L ? S.brL : S.brR;
    let ux = _skL(0.82, 0.32, dv) * sd, uy = _skL(0.5, -0.92, dv), uz = _skL(-0.15, -0.12, dv), fx = _skL(0.15, 0.3, dv) * sd, fy = _skL(1, -0.95, dv), fz = 0.05;
    ux = _skL(ux, 0.97 * sd, wg); uy = _skL(uy, -0.12, wg); uz = _skL(uz, -0.05, wg); fx = _skL(fx, 1 * sd, wg); fy = _skL(fy, -0.14, wg); fz = _skL(fz, -0.05, wg);
    uy += bk * 0.3 * fl; ux += sd * wob;
    /* in the harness: hands on the toggles above the shoulders; a pulled toggle comes down to the hip */
    const cux = 0.3 * sd, cuy = _skL(0.92, -0.35, br), cuz = _skL(0.08, 0.35, br), cfx = 0.08 * sd, cfy = _skL(1, 0.35, br), cfz = _skL(0.05, 0.6, br);
    ux = _skL(ux, cux, cn); uy = _skL(uy, cuy, cn); uz = _skL(uz, cuz, cn); fx = _skL(fx, cfx, cn); fy = _skL(fy, cfy, cn); fz = _skL(fz, cfz, cn);
    paraAim(arm, ux, uy, uz); paraAim2(arm, el, fx, fy, fz);
    /* legs. Box: thighs spread a little and back, knees bent so the shins point to the sky. Tracking: straight together. Wingsuit: straight, spread.
       Canopy: sitting in the harness, legs hanging; flaring, the knees come up to land */
    const leg = L ? b.legL : b.legR, kn = L ? b.knL : b.knR, ft = L ? b.footL : b.footR;
    let tx = _skL(0.3, 0.06, dv) * sd, ty = -0.92, tz = _skL(-0.28, -0.04, dv), sx = _skL(0.18, 0.06, dv) * sd, sy = _skL(-0.3, -1, dv), sz = _skL(-0.95, -0.06, dv);
    tx = _skL(tx, 0.34 * sd, wg); tz = _skL(tz, -0.02, wg); sx = _skL(sx, 0.36 * sd, wg); sy = _skL(sy, -1, wg); sz = _skL(sz, -0.02, wg);
    const fla = S.flare || 0, ctx = 0.12 * sd, cty = -0.8, ctz = _skL(0.55, 0.75, fla), csx = 0.1 * sd, csy = -1, csz = _skL(0.05, 0.45, fla);
    tx = _skL(tx, ctx, cn); ty = _skL(ty, cty, cn); tz = _skL(tz, ctz, cn); sx = _skL(sx, csx, cn); sy = _skL(sy, csy, cn); sz = _skL(sz, csz, cn);
    paraAim(leg, tx, ty, tz); paraAim2(leg, kn, sx, sy, sz); ft.rotation.set(_skL(0.7, 0.2, cn), 0, 0);
  }
  /* trunk: arched in the box, straight tracking and in the suit; the head looks ahead (back, since the body lies flat) */
  b.hips.position.set(0, 0.955, 0); b.hips.rotation.set(0, 0, 0);
  b.tor.rotation.set(_skL(_skL(-0.22, 0.02, Math.max(dv, wg)), 0.08, cn), 0, 0); b.chest.rotation.set(_skL(_skL(-0.18, 0.0, Math.max(dv, wg)), 0.05, cn), 0, 0);
  b.neck.rotation.set(_skL(-0.45 + 0.2 * dv, -0.05, cn), 0, 0); b.head.rotation.set(_skL(-0.55 + 0.3 * dv, -0.1 + 0.25 * Math.max(0, -P.vy / 30) * cn, cn), -S.turn * 0.4, 0);
  b.handL.rotation.set(-0.2, 0, 0); b.handR.rotation.set(-0.2, 0, 0);
  /* the whole body: heading, then pitch (lying flat, head-down tracking, upright under the canopy), then roll into turns; placed by its hips */
  _ske.set(Para.pitch, P.yaw, Para.roll, 'YXZ'); hu.root.quaternion.setFromEuler(_ske); _skv.set(0, 0.955 * (hu.app ? hu.app.s || 1 : 1), 0).applyQuaternion(hu.root.quaternion); hu.root.position.set(P.x - _skv.x, P.y - _skv.y, P.z - _skv.z);
  Human.alive(hu, dt, time, 3.7); Human.physics(hu, dt);
};
/* stretch the wingsuit membranes between the bones */
Para.membrane = function () {
  const m = Para.memb, on = Para.S.wing > 0.05 && Para.mode !== 'canopy'; m.visible = on; if (!on) return;
  const b = Para.hu.b, A = m.geometry.attributes.position.array, P = (bone, o) => { bone.getWorldPosition(o); return o; };
  const sL = P(b.armL, new THREE.Vector3()), hL = P(b.handL, new THREE.Vector3()), pL = P(b.legL, new THREE.Vector3()), kL = P(b.knL, new THREE.Vector3()), aL = P(b.footL, new THREE.Vector3());
  const sR = P(b.armR, new THREE.Vector3()), hR = P(b.handR, new THREE.Vector3()), pR = P(b.legR, new THREE.Vector3()), kR = P(b.knR, new THREE.Vector3()), aR = P(b.footR, new THREE.Vector3());
  const k = Para.S.wing, mix = (o, p, q) => o.lerpVectors(p, o, k);   /* the membrane folds in toward the body as the arms close */
  mix(hL, sL); mix(hR, sR); mix(aL, pL); mix(aR, pR);
  const T = [sL, hL, pL, hL, kL, pL, sR, pR, hR, hR, pR, kR, pL, aL, aR, pL, aR, pR, kL, aL, pL, kR, pR, aR];
  for (let i = 0; i < 24; i++) { A[i * 3] = T[i].x; A[i * 3 + 1] = T[i].y; A[i * 3 + 2] = T[i].z; }
  m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
};
/* the canopy over the diver, swinging with the turns, inflating as it opens */
Para.canopy = function (time) {
  const C = Para.can, Ln = Para.lines, P = Para.p, on = Para.mode === 'canopy'; C.visible = Ln.visible = on; if (!on) return;
  const o = Para.open, e = sm01(clamp(o, 0, 1)), flap = (1 - e) * Math.sin(time * 23) * 0.25;
  _ske.set(-0.12 + 0.1 * (Para.S.brL + Para.S.brR) / 2, P.yaw, Para.roll * 0.6, 'YXZ'); C.quaternion.setFromEuler(_ske);
  _skv.set(0, 6.8 * (0.45 + 0.55 * e), -0.4).applyQuaternion(C.quaternion); C.position.set(P.x + _skv.x, P.y + 0.75 + _skv.y, P.z + _skv.z);
  C.scale.set(0.18 + 0.82 * e + flap, 0.4 + 0.6 * e, 0.35 + 0.65 * e);
  /* six line groups each side, from the underside to the shoulders */
  const A = Ln.geometry.attributes.position.array, b = Para.hu.b; b.armL.getWorldPosition(_skw); const lx = _skw.x, ly = _skw.y, lz = _skw.z; b.armR.getWorldPosition(_skw);
  let n = 0; for (let i = 0; i < 12; i++) { const sd = i < 6 ? -1 : 1, j = i % 6, x = sd * (0.6 + j % 3 * 1.4) * C.scale.x, z = (j < 3 ? 0.9 : -0.9) * C.scale.z; _skv.set(x, -0.075 * x * x, z).applyQuaternion(C.quaternion);
    A[n++] = C.position.x + _skv.x; A[n++] = C.position.y + _skv.y; A[n++] = C.position.z + _skv.z; if (sd < 0) { A[n++] = lx; A[n++] = ly; A[n++] = lz; } else { A[n++] = _skw.x; A[n++] = _skw.y; A[n++] = _skw.z; } }
  Ln.geometry.attributes.position.needsUpdate = true;
};

/* ---------- starting a jump ---------- */
Para.start = function (x, y, z, vx, vy, vz, yaw, how) {
  Para.build(); Para.makeDiver(); const R = Para.save();
  Grap.cut(); Para.on = true; Para.mode = 'free'; Para.t = 0; Para.open = 0; Para.wing = false; Para.prox = 0; Para.proxK = 0; Para.fe = 1; Para.roll = 0; Para.pitch = Math.PI / 2; Para.beepT = 0; Para.hudT = 0; Para.how = how || 'bail'; Para.ended = false;
  Para.p = { x, y, z, vx, vy, vz, yaw, agl: 999, speed: 0 }; Para.S = { dive: 0, back: 0, wing: 0, can: 0, brL: 0, brR: 0, turn: 0, flare: 0 };
  Para.grp.visible = true; Para.cam = null; R.jumps++; Foot.parkCar(car);
  if (Talk.on) Talk.close(true); Fight.reset(); Foot.on = false; Foot.state = 'walk'; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignore */ }
  UI.footMode(true); document.body.classList.add('para'); Para.hud(true); syncPl(); Snd.whoosh();
  const t = (id, s) => { if (E[id]) E[id].textContent = s; }; t('tGas', 'DIVE'); t('tBrk', 'SLOW'); t('tNit', 'WINGS'); t('tHand', 'CHUTE');
  UI.toast(how === 'base' ? 'BASE JUMP! Space opens the parachute, quick' : TouchIn.on ? 'CHUTE opens the parachute · WINGS spreads the wingsuit' : 'Space opens the parachute · E wingsuit · W dive · S slow · A D turn', how === 'base' ? 'bad' : 'info');
};
/* bail out of an aircraft in flight */
Para.bail = function (P) {
  _skv.set(0, 0, 1).applyQuaternion(P.q); const fx = _skv.x, fz = _skv.z, l = Math.hypot(fx, fz) || 1, nx = fz / l, nz = -fx / l;
  const x = P.x + nx * 3, y = P.y - 1.5, z = P.z + nz * 3, vx = P.vx || 0, vy = Math.min(P.vy || 0, 2), vz = P.vz || 0;
  Fly.leave(P); Fly.home(P); UI.flyMode(false); Para.start(x, y, z, vx, vy, vz, Math.atan2(fx, fz), 'bail');
};
/* stepping off something high on foot */
Para.fromFoot = function () { const F = Foot; Para.start(F.x, F.y + 0.95, F.z, F.vx, F.vy, F.vz, F.body, 'base'); };
/* the drop zone: taken up above and upwind of the target */
Para.dropZone = function () {
  const D = Para.dz, R = Para.save(); if (!D || Para.on) return; const fee = R.free ? PARA.PRICE : 0;
  if (save.money < fee) { UI.toast('A jump costs ' + money(PARA.PRICE), 'bad'); return; }
  if (Fly.on || Boat.on) return; save.money -= fee; R.free = true; writeSave();
  const a = 0.6, x = D.x - Math.sin(a) * 420, z = D.z - Math.cos(a) * 420; loadAround(x, z, 4);
  UI.fade(true, 'DROP ZONE', fee ? 'Jump ' + money(fee) : 'First jump on the house'); Para.pend = true;
  setTimeout(() => { Para.pend = false; if (Foot.on) Foot.on = false; Para.start(x, D.h + PARA.ALT, z, Math.sin(a) * 30, 0, Math.cos(a) * 30, a, 'dz'); Para.dzOn = true; setTimeout(() => UI.fade(false), 250);
    UI.banner('DROP ZONE', 'Freefall to 450 m, open your canopy, and land on the bullseye'); }, 700);
};

/* ---------- each frame ---------- */
Para.step = function (dt) {
  const P = Para.p, S = Para.S, I = paraIn(), G = PARA.G; if (!P || Para.ended) return; Para.t += dt;
  const fwdX = Math.sin(P.yaw), fwdZ = Math.cos(P.yaw), hv = Math.hypot(P.vx, P.vz);
  const dive = Math.max(0, I.f), back = Math.max(0, -I.f), k = 1 - Math.exp(-dt * 6);
  S.dive += ((Para.mode === 'free' ? dive : 0) - S.dive) * k; S.back += (back - S.back) * k; S.wing += ((Para.mode === 'wing' ? 1 : 0) - S.wing) * (1 - Math.exp(-dt * 3)); S.turn += (I.r - S.turn) * k;
  let tf = 0, tau = 2.2, turnR = 1.5;
  if (Para.mode === 'free') {
    /* gravity against drag: the terminal speed is set by the body's shape */
    const TV = _skL(PARA.TV, PARA.TVD, S.dive) - 7 * S.back, a = P.vy < 0 ? -G + G * (P.vy * P.vy) / (TV * TV) : -G - G * (P.vy * P.vy) / (TV * TV); P.vy += a * dt;
    tf = 24 * S.dive - 5 * S.back; tau = 2.2; turnR = 1.5;
    Para.pitch += ((Math.PI / 2 + 0.75 * S.dive - 0.3 * S.back) - Para.pitch) * k; Para.roll += (-S.turn * 0.35 - Para.roll) * k;
  } else if (Para.mode === 'wing') {
    /* the wingsuit: sink and airspeed head for the glide's targets, with pulling up paid for in speed */
    const sp = Math.hypot(hv, P.vy), pull = S.back * clamp((sp - 30) / 25, 0, 1), sink = _skL(17, 32, dive) - 26 * pull;
    const ay = clamp((-sink - P.vy) / 1.2, -G, 6 + clamp(sp / 8, 0, 8)); P.vy += ay * dt;   /* (the faster the suit flies, the more lift it has to pull out of a dive) */
    tf = _skL(44, 60, dive) - 18 * S.back; tau = 2.6; turnR = 0.95;
    Para.pitch += ((Math.PI / 2 + 0.12 + 0.3 * dive - 0.35 * S.back) - Para.pitch) * k; Para.roll += (-S.turn * 0.75 - Para.roll) * k;
  } else {
    /* under the canopy: it inflates over about two seconds (an opening shock of three g, no more), then flies at its trim speed */
    Para.open = Math.min(1.2, Para.open + dt / 2.1); const e = sm01(clamp(Para.open, 0, 1));
    const kb = 1 - Math.exp(-dt * 10); S.brL += ((Math.max(back, I.r < 0 ? -I.r : 0)) - S.brL) * kb; S.brR += ((Math.max(back, I.r > 0 ? I.r : 0)) - S.brR) * kb; S.can += (1 - S.can) * (1 - Math.exp(-dt * 4));
    const brake = Math.min(S.brL, S.brR), front = dive;
    /* the flare: braking hard with speed in hand turns it into lift for a second or so */
    if (brake < 0.3) Para.fe = Math.min(1, Para.fe + dt * 0.35 * clamp(hv / 10, 0, 1.5)); const flareLift = brake > 0.55 ? 7 * Para.fe * brake : 0; if (brake > 0.55) Para.fe = Math.max(0, Para.fe - dt * 0.6 * brake);
    S.flare += ((brake > 0.55 ? 1 : 0) - S.flare) * k;
    const sink = Math.max(0.4, _skL(55, 7 + 5 * front - 3 * brake + 3.2 * Math.abs(S.turn), e) - flareLift), ay = clamp((-sink - P.vy) / (brake > 0.55 ? 0.22 : 0.5), -G, 3.2 * G); P.vy += ay * dt;
    tf = _skL(0, 13 + 5 * front - 8 * brake, e); tau = _skL(1.2, 1.6, e); turnR = 0.85 * e;
    Para.pitch += (0.05 * Math.sin(Para.t * 1.3) - Para.pitch) * (1 - Math.exp(-dt * 3)); Para.roll += (S.turn * 0.32 - Para.roll) * (1 - Math.exp(-dt * 2.5));
  }
  P.yaw += S.turn * turnR * dt;
  const kh = 1 - Math.exp(-dt / tau); P.vx += (Math.sin(P.yaw) * tf - P.vx) * kh; P.vz += (Math.cos(P.yaw) * tf - P.vz) * kh;
  P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt; P.speed = Math.hypot(P.vx, P.vy, P.vz);
  /* where the ground is */
  groundAt(P.x, P.z, _skg); const gh = _skg.water ? Math.max(_skg.h, 0) : _skg.h; P.agl = P.y - gh;
  const reach = Para.mode === 'canopy' ? 0.95 : 0.3;
  /* proximity flying in the suit */
  Para.proxK = 0; if (Para.mode === 'wing' && P.speed > 25) { const c = Para.clearance(P); if (c < PARA.PROX) { Para.proxK = clamp(PARA.PROX / Math.max(2, c), 1, 8); Para.prox += dt * 40 * Para.proxK; } }
  /* hitting things: the ground, a roof, a wall or a tree */
  const sh = solidHit(P.x, P.y - reach + 0.2, P.z, 0.35);
  if (sh) { const o = SolidLast.o; if (sh === 3 && o && P.y - reach >= o[4] - 0.8 && P.vy <= 0) { Para.land(o[4], false, true); return; } Para.impact(sh === 1 || sh === 2 || sh === 4 || sh === 5 ? 'tree' : 'wall'); return; }
  if (P.y - reach <= gh) { Para.land(gh, _skg.water, false); return; }
  /* the altimeter: PULL below 400 m in freefall */
  if (Para.mode !== 'canopy' && P.agl < PARA.PULL && P.vy < -10) { Para.beepT -= dt; if (Para.beepT <= 0) { Para.beepT = P.agl < 200 ? 0.18 : 0.45; Snd.beep(P.agl < 200 ? 1760 : 1320, 0.07); } }
};
/* how close the nearest thing is: the ground below and ahead, and anything solid beside or below */
Para.clearance = function (P) {
  let c = P.agl; const fx = P.vx / (Math.hypot(P.vx, P.vz) || 1), fz = P.vz / (Math.hypot(P.vx, P.vz) || 1);
  for (const d of [12, 24]) { groundAt(P.x + fx * d, P.z + fz * d, _skg2); c = Math.min(c, Math.hypot(d * 0.35, P.y - _skg2.h)); }
  for (const r of [6, 14, 24]) { if (r >= c) break; if (solidHit(P.x - fz * r, P.y, P.z + fx * r, 0) || solidHit(P.x + fz * r, P.y, P.z - fx * r, 0) || solidHit(P.x, P.y - r, P.z, 0)) { c = Math.min(c, r); break; } }
  return c;
};

/* ---------- landing ---------- */
Para.land = function (h, water, roof) {
  const P = Para.p, vs = -P.vy, hv = Math.hypot(P.vx, P.vz), tot = Math.hypot(vs, hv), can = Para.mode === 'canopy' && Para.open > 0.8, kmh = Math.round(tot * 3.6);
  if (water) {
    if (tot > 34 && !can) { Para.finish(P.x, Math.max(h, 0), P.z, 'dead', 'Hit the water at ' + kmh + ' km/h'); return; }
    Snd.splash && Snd.splash(); const L = Para.shore(P.x, P.z); Para.finish(L.x, L.h, L.z, 'swim', 'Splashdown · you swim ashore'); return;
  }
  if (!can) {
    if (tot > 20) { Para.finish(P.x, h, P.z, 'dead', 'Hit the ' + (roof ? 'roof' : 'ground') + ' at ' + kmh + ' km/h'); return; }
    Para.finish(P.x, h, P.z, 'hurt', 'A hard landing', tot * 3); return;
  }
  if (vs < 3.6 && hv < 11) Para.finish(P.x, h, P.z, 'stand', vs < 1.8 ? 'Perfect flare! Stand-up landing' : 'Stand-up landing');
  else if (vs < 7.5) Para.finish(P.x, h, P.z, 'roll', 'A fast landing · you roll it out', 6 + vs * 2);
  else Para.finish(P.x, h, P.z, 'hurt', 'A hard landing at ' + kmh + ' km/h', 12 + vs * 4);
};
Para.impact = function (what) {
  const P = Para.p, tot = P.speed, kmh = Math.round(tot * 3.6); groundAt(P.x, P.z, _skg);
  if (tot > 18) { Para.finish(P.x, _skg.h, P.z, 'dead', 'Hit ' + (what === 'tree' ? 'a tree' : 'a building') + ' at ' + kmh + ' km/h'); return; }
  Para.finish(P.x, _skg.h, P.z, 'hurt', what === 'tree' ? 'Caught in a tree · you climb down' : 'Into a wall · you drop to the ground', 15 + tot * 2);
};
/* the nearest dry land: out along rings until a spot is not water */
Para.shore = function (x, z) {
  for (let r = 10; r < 3000; r += 15) for (let a = 0; a < TAU; a += Math.max(0.04, 6 / r)) { const qx = x + Math.sin(a) * r, qz = z + Math.cos(a) * r; groundAt(qx, qz, _skg2); if (!_skg2.water && _skg2.h > 0.5) return { x: qx, z: qz, h: _skg2.h }; }
  return { x: 0, z: 0, h: terrainHeight(0, 0) };
};
/* back on your feet (or not): leaves the canopy lying on the ground for a while */
Para.finish = function (x, h, z, how, why, hurt) {
  const P = Para.p; Para.ended = true; Para.on = false; Para.dzOn = Para.dzOn && how !== 'dead';
  document.body.classList.remove('para'); Para.hud(false); Para.memb.visible = false;
  if (Para.mode === 'canopy' && how !== 'swim') { const C = Para.can; C.visible = true; Para.lines.visible = false; _skv.set(Math.sin(P.yaw) * 4, 0, Math.cos(P.yaw) * 4); C.position.set(x + _skv.x, h + 0.15, z + _skv.z); C.scale.set(1, 0.08, 0.7); C.quaternion.setFromEuler(_ske.set(0, P.yaw + 0.3, 0, 'YXZ')); Para.lieT = 8; }
  else { Para.can.visible = Para.lines.visible = false; }
  if (Para.hu) Para.hu.root.visible = false;
  /* on foot where you came down */
  if (!Foot.ped) Foot.ped = footNewPed(); Foot.ped.app = footApp(); loadAround(x, z, 6);
  Foot.on = true; Foot.x = x; Foot.z = z; Foot.y = h; Foot.vx = Foot.vz = Foot.vy = 0; Foot.air = false; Foot.state = 'walk'; Foot.speed = 0; Foot.dip = 0.2; Foot.hitCool = 1;
  Foot.yaw = Foot.body = Foot.dir = P.yaw; Foot.pitch = 0; Foot.camD = 3.4; Foot.tp = true; Foot.prevView = Cam.view; Cam.lookYaw = Cam.lookPitch = 0;
  UI.footMode(true); syncPl(); Para.last = { how, why, x, z, vs: +(-P.vy).toFixed(2), hv: +Math.hypot(P.vx, P.vz).toFixed(2) };
  const R = Para.save(); let pay = 0; const lines = [why];
  if (how === 'dead' || how === 'hurt') { Foot.knock({ vx: P.vx * 0.5, vz: P.vz * 0.5 }, why); if (how === 'dead') Vit.hurt(9999, why); } else if (how === 'roll') { Vit.hurt(hurt || 8, why, true); Foot.dip = 0.22; }
  if (how !== 'dead') {
    if (Para.prox > 0) { const p = Math.round(Para.prox); pay += Math.round(p / 2); lines.push('Proximity ' + p + ' pts'); if (p > R.prox) R.prox = p; }
    if (how === 'stand' || how === 'roll') Daily.ev('skydive');
    if (Para.dzOn && Para.dz && (how === 'stand' || how === 'roll')) { const d = Math.hypot(x - Para.dz.x, z - Para.dz.z); if (d <= 8) Daily.ev('dzLand'); let i = PARA.DZR.findIndex((r) => d <= r); const p = i >= 0 ? PARA.DZPAY[i] : d < 100 ? 50 : 0; pay += p; lines.push((i === 0 ? 'BULLSEYE! ' : '') + d.toFixed(1) + ' m from the target'); if (R.best == null || d < R.best) R.best = +d.toFixed(1); }
    if (pay > 0) { save.money += pay; lines.push('+' + money(pay)); Snd.win(); }
    UI.banner(how === 'stand' ? 'TOUCHDOWN' : how === 'swim' ? 'SPLASHDOWN' : how === 'roll' ? 'LANDED' : 'OUCH', lines.join(' · '));
  }
  Para.dzOn = false; writeSave();
};
Para.key = function (code) {
  if (!Para.on) { if (Para.near && (code === 'KeyE' || code === 'Enter')) { Para.dropZone(); return true; } return false; }
  if (code === 'Space' || code === 'KeyH') { if (Para.mode !== 'canopy') { if (Para.p.agl < 8) return true; Para.mode = 'canopy'; Para.open = 0; Para.wing = false; Snd.noiseHit && Snd.ok && Snd.noiseHit(Snd.ctx.currentTime, 0.5, 0.5, 300, 60, Snd.sfx); Cam.shake = Math.max(Cam.shake, 0.6); UI.toast('Canopy open · A D steer · S brakes, flare just before the ground', 'good'); } return true; }
  if (code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight') { if (Para.mode === 'free') { Para.mode = 'wing'; Snd.whoosh(); } else if (Para.mode === 'wing') Para.mode = 'free'; return true; }
  return /^(KeyF|KeyG|KeyQ|KeyR|KeyX|KeyZ|KeyT)$/.test(code);
};

/* ---------- camera: a chase from above and behind in freefall and the suit, from behind and below the canopy under it ---------- */
Para.camera = function (dt) {
  const P = Para.p; if (!P) return; Cockpit.group.visible = false; car.ext.visible = true;
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), cn = Para.S.can, back = _skL(_skL(6.2, 7.5, Para.S.wing), 11, cn), up = _skL(_skL(3.0, 2.0, Para.S.wing), 1.6, cn);
  /* the camera's offset from the diver is what eases (not its position), so it keeps up at 200 km/h */
  const ox = -fx * back, oy = up, oz = -fz * back;
  if (!Para.cam) Para.cam = { x: ox, y: oy, z: oz }; const C = Para.cam, k = 1 - Math.exp(-dt * 4); C.x += (ox - C.x) * k; C.y += (oy - C.y) * k; C.z += (oz - C.z) * k;
  const cx = P.x + C.x, cz = P.z + C.z; groundAt(cx, cz, _skg2); const cy = Math.max(P.y + C.y, _skg2.h + 1.2);
  const sh = save.set.shake ? Cam.shake : 0; camera.position.set(cx + (Math.random() - 0.5) * sh * 0.08, cy + (Math.random() - 0.5) * sh * 0.08, cz + (Math.random() - 0.5) * sh * 0.08);
  camera.lookAt(P.x + fx * _skL(5, 2, cn), P.y + _skL(-2.2, 2.4, cn), P.z + fz * _skL(5, 2, cn));
  const fov = save.set.fov + clamp(P.speed - 20, 0, 60) * 0.3; camera.fov += (fov - camera.fov) * k; camera.updateProjectionMatrix();
};
/* the haze thins as you climb, as it does in an aircraft (Fly.fog) */
Para.fog = function () { if (!Para.on || !Para.p) return; const a = Math.max(0, Para.p.agl - 20); scene.fog.density *= 1 / (1 + a / 170); };
Para.sound = function () {
  if (!Snd.ok) return; const t = Snd.ctx.currentTime, P = Para.p, V = P ? P.speed : 0;
  Snd.wind.g.gain.setTargetAtTime(Math.min(0.75, Math.pow(clamp(V / 60, 0, 1.3), 1.4) * 0.6 + Para.proxK * 0.04), t, 0.1); Snd.wind.f.frequency.setTargetAtTime(250 + V * 16 + Para.proxK * 120, t, 0.1);
};
/* the visuals, every frame (also after landing: the canopy lies on the ground for a few seconds) */
Para.visual = function (dt, time) {
  if (!Para.built) return;
  if (Para.on) { Para.pose(dt, time); Para.membrane(); Para.canopy(time); Para.hu.root.visible = true; Para.hudTick(dt); return; }
  if (Para.lieT > 0) { Para.lieT -= dt; if (Para.lieT <= 0) { Para.can.visible = false; } }
  if (!Para.can.visible && Para.grp.visible) Para.grp.visible = false;
};

/* ---------- the drop zone ---------- */
Para.plan = function () {
  if (!Air.s || Para.dz) return; const A = Air.s, x = A.cx - 240, z = A.cz + 45; Para.dz = { x, z, h: A.H0 };
};
Para.buildDZ = function () {
  const D = Para.dz; if (!D || Para.dzBuilt) return; Para.dzBuilt = true; const g = new THREE.Group();
  const ring = (r0, r1, c, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 - y * 10, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(D.x, D.h + 0.06 + y, D.z); m.receiveShadow = true; g.add(m); };
  ring(13.5, 16, 0xffffff, 0); ring(8, 13.5, 0xe0262f, 0.005); ring(5.5, 8, 0xffffff, 0.01); ring(3, 5.5, 0xe0262f, 0.015); ring(0.01, 3, 0xffd23a, 0.02);
  const beam = Para.beam = makeBeam('#3fd0ff', 3, 60); beam.position.set(D.x, D.h + 30, D.z); g.add(beam);
  /* a windsock and a sign */
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 8), new THREE.MeshStandardMaterial({ color: 0xdddddd })); pole.position.set(D.x + 22, D.h + 3, D.z + 6); g.add(pole);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xff6a1f, side: THREE.DoubleSide })); sock.rotation.z = Math.PI / 2; sock.position.set(D.x + 23.1, D.h + 5.8, D.z + 6); g.add(sock);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const c = cv.getContext('2d'); c.fillStyle = '#0d3b66'; c.fillRect(0, 0, 512, 192); c.fillStyle = '#ffd23a'; c.font = '900 64px Arial'; c.textAlign = 'center'; c.fillText('DROP ZONE', 256, 82); c.fillStyle = '#fff'; c.font = '700 36px Arial'; c.fillText('SKYDIVING · E TO JUMP', 256, 150);
  const tex = new THREE.CanvasTexture(cv), sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.72), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); sign.position.set(D.x + 20, D.h + 2.4, D.z - 8); sign.rotation.y = -0.6; g.add(sign);
  for (const sx of [-2, 2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), new THREE.MeshStandardMaterial({ color: 0x555555 })); p.position.set(D.x + 20 + Math.cos(0.6) * sx, D.h + 1.2, D.z - 8 + Math.sin(0.6) * sx); g.add(p); }
  scene.add(g); Para.dzG = g;
};
Para.update = function () {
  if (!Para.dz) Para.plan(); const D = Para.dz; if (!D) return; Para.buildDZ();
  Para.near = !Para.on && !Para.pend && App.mode === 'play' && !Fly.on && !Boat.on && !Mi && !Race.on && Math.hypot(Pl.x - D.x, Pl.z - D.z) < 9 && (Foot.on || Math.abs(car.speed) < 5);
  if (Para.beam) Para.beam.visible = !Para.on;
};
Para.prompt = function (pr) {
  let h = null;
  if (Para.on) { const P = Para.p; h = '<em>' + (Para.mode === 'canopy' ? 'CANOPY' : Para.mode === 'wing' ? 'WINGSUIT' : 'FREEFALL') + '</em> ' + (Para.mode === 'canopy' ? 'A D steer · S brake, flare to land' : (TouchIn.on ? 'CHUTE' : 'Space') + ' parachute · ' + (TouchIn.on ? 'WINGS' : 'E') + (Para.mode === 'wing' ? ' fold wings' : ' wingsuit')) + (Para.proxK > 0 ? ' · <b style="color:#ff8a3d">PROXIMITY ×' + Para.proxK.toFixed(1) + '</b>' : ''); void P; }
  else if (Para.near) { const R = Para.save(); h = (TouchIn.on ? '<em>TAP</em> ' : '<em>E</em> ') + 'Drop Zone · skydive from ' + PARA.ALT + ' m · ' + (R.free ? money(PARA.PRICE) : 'first jump free') + (R.best != null ? ' · best landing ' + R.best + ' m' : ''); }
  if (!h) return false; if (pr._h !== h) { pr._h = h; pr.innerHTML = h; } pr.hidden = false; return true;
};

/* ---------- the altimeter ---------- */
Para.hud = function (on) {
  let el = document.getElementById('paraHud');
  if (!el && on) {
    el = document.createElement('div'); el.id = 'paraHud'; el.innerHTML = '<div class="skA"><b>0</b><i>M</i></div><div class="skV"></div><div class="skM"></div><div class="skP">PULL</div><div class="skT"><em></em><span></span></div>'; document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = '#paraHud{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));top:calc(84px + env(safe-area-inset-top,0px));z-index:9;text-align:left;color:#fff;font-family:var(--display);text-shadow:0 2px 6px rgba(0,0,0,.6);pointer-events:none}#paraHud .skA b{font-size:clamp(34px,6vw,56px);font-style:italic}#paraHud .skA i{font-size:16px;margin-left:4px;opacity:.8}#paraHud .skV,#paraHud .skM{font-family:var(--ui);font-size:15px;opacity:.9}#paraHud .skM{color:#ffd23a;letter-spacing:.12em}#paraHud .skP{display:none;margin-top:6px;font-size:40px;color:#ff3b4a;animation:skP .35s steps(2) infinite}#paraHud.pull .skP{display:block}@keyframes skP{50%{opacity:.2}}#paraHud .skT{display:none;margin-top:8px;font-family:var(--ui);font-size:14px}#paraHud .skT span{display:inline-block;margin-left:6px;font-size:20px}#paraHud .skT em{font-style:normal}#paraHud.dz .skT{display:block}body.para #spd,body.para #mp,body.para .gear{visibility:hidden}';
    document.head.appendChild(st);
  }
  if (el) el.hidden = !on;
};
Para.hudTick = function (dt) {
  Para.hudT -= dt; if (Para.hudT > 0) return; Para.hudT = 0.08; const el = document.getElementById('paraHud'); if (!el) return; const P = Para.p, ft = save.set.units === 'mph';
  el.querySelector('.skA b').textContent = Math.max(0, Math.round(ft ? P.agl * 3.281 : P.agl)).toLocaleString(); el.querySelector('.skA i').textContent = ft ? 'FT' : 'M';
  el.querySelector('.skV').textContent = '▼ ' + Math.round(toUnit(Math.max(0, -P.vy) * 3.6)) + ' · ▶ ' + Math.round(toUnit(Math.hypot(P.vx, P.vz) * 3.6)) + ' ' + unitName().toLowerCase();
  el.querySelector('.skM').textContent = Para.mode === 'canopy' ? (Para.open < 1 ? 'OPENING' : 'CANOPY') : Para.mode === 'wing' ? 'WINGSUIT' : 'FREEFALL';
  el.classList.toggle('pull', Para.mode !== 'canopy' && P.agl < PARA.PULL && P.vy < -10);
  const dz = Para.dzOn && Para.dz; el.classList.toggle('dz', !!dz);
  if (dz) { const D = Para.dz, d = Math.hypot(D.x - P.x, D.z - P.z), rel = angDiff(P.yaw, Math.atan2(D.x - P.x, D.z - P.z)), sp = el.querySelector('.skT span'); el.querySelector('.skT em').textContent = 'TARGET ' + Math.round(d) + ' m'; sp.style.transform = 'rotate(' + (rel * 180 / Math.PI).toFixed(0) + 'deg)'; sp.textContent = '↑'; }
};
