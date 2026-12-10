/* ================= THE ANOMALY'S "TOW TRUCK": A HOVERING ALIEN SHIP =================
   Wreck The Anomaly and no tow truck comes for it. A saucer swoops down out of the sky and hovers over the wreck, rim lights chasing round it. The hatch in
   its belly irises open and a green tractor beam comes down; the car lifts, slowly turning, sparkling, up into the ship. The hatch closes, the ship tilts and
   streaks off into the sky, and the car turns up at the garage (the same repair as the tow truck's). R skips it, as with the truck.
   It runs inside the tow truck's job (Tow.on, so everything that waits for a tow waits for it too): Tow.begin picks it for The Anomaly, and Tow.update and
   Tow.camera hand over to it. Nothing here adds a light to the scene: the glow is all unlit materials. */
const Ufo = { g: null, beam: null, rimN: 28, t: 0, phase: 'off', nodes: null };
const _uv = new THREE.Vector3(), _uw = new THREE.Vector3(), _uc = new THREE.Color();
Ufo.want = () => typeof CUR !== 'undefined' && CUR && CUR.id === 'anomaly';

/* ---------- the ship ---------- */
Ufo.build = function () {
  if (Ufo.g) return;
  const g = Ufo.g = new THREE.Group(); g.name = 'ufo'; g.visible = false; scene.add(g);
  const metal = Env.reg(new THREE.MeshStandardMaterial({ color: lc(0xb4bcc6), metalness: 0.6, roughness: 0.28, envMapIntensity: 1.2 })), dark = Env.reg(new THREE.MeshStandardMaterial({ color: lc(0x2a3038), metalness: 0.5, roughness: 0.45 }));
  const glowG = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.0, 0.65) }), glass = Env.reg(new THREE.MeshStandardMaterial({ color: lc(0x0e3328), metalness: 0.3, roughness: 0.05, transparent: true, opacity: 0.72 }));
  const add = (geo, m, x, y, z, sx, sy, sz, rx) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); if (rx) o.rotation.x = rx; g.add(o); return o; };
  /* the hull: a lathed lens, wide and thin, a raised crown and a stepped belly */
  const prof = [[0, -1.25], [1.9, -1.25], [2.3, -1.1], [3.2, -1.05], [5.6, -0.7], [8.2, -0.22], [9.2, 0], [9.0, 0.22], [7.6, 0.55], [5.0, 0.95], [3.3, 1.15], [2.9, 1.2], [0, 1.2]].map(([r, y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(prof, 64), metal, 0, 0, 0, 1, 1, 1);
  add(new THREE.TorusGeometry(9.12, 0.16, 10, 96), dark, 0, 0, 0, 1, 1, 1, Math.PI / 2);
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, o = add(new THREE.BoxGeometry(0.06, 0.05, 5.6), dark, Math.sin(a) * 6.1, 0.73, Math.cos(a) * 6.1, 1, 1, 1); o.rotation.y = a; }
  /* the dome: tinted glass over a dim green glow, a ring of portholes round its base */
  add(new THREE.SphereGeometry(2.8, 40, 20, 0, TAU, 0, Math.PI / 2), glass, 0, 1.15, 0, 1, 0.62, 1);
  Ufo.inner = add(new THREE.SphereGeometry(2.3, 24, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.08, 0.35, 0.22) }), 0, 1.15, 0, 1, 0.5, 1);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; add(new THREE.SphereGeometry(0.16, 10, 8), glowG, Math.sin(a) * 3.15, 1.12, Math.cos(a) * 3.15, 1, 0.7, 1); }
  /* the rim lights: a chase of coloured lamps all the way round */
  Ufo.rim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), Ufo.rimN); g.add(Ufo.rim);
  const M = new THREE.Matrix4(); for (let k = 0; k < Ufo.rimN; k++) { const a = k / Ufo.rimN * TAU; M.makeTranslation(Math.sin(a) * 9.3, 0, Math.cos(a) * 9.3); Ufo.rim.setMatrixAt(k, M); Ufo.rim.setColorAt(k, _uc.setRGB(0.3, 1, 0.6)); }
  /* the underside: a pale belly plate, a glowing ring round it, dark vents between, panel seams */
  const pale = Env.reg(new THREE.MeshStandardMaterial({ color: lc(0xd9dee4), metalness: 0.35, roughness: 0.35 }));
  add(new THREE.RingGeometry(2.3, 5.4, 48), pale, 0, -1.08, 0, 1, 1, 1, Math.PI / 2); add(new THREE.TorusGeometry(5.5, 0.07, 8, 72), glowG, 0, -1.02, 0, 1, 1, 1, Math.PI / 2); add(new THREE.TorusGeometry(7.6, 0.05, 8, 72), glowG, 0, -0.42, 0, 1, 1, 1, Math.PI / 2);
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, o = add(new THREE.BoxGeometry(0.22, 0.08, 1.4), dark, Math.sin(a) * 6.6, -0.62, Math.cos(a) * 6.6, 1, 1, 1); o.rotation.set(-0.16, a, 0, 'YXZ'); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, o = add(new THREE.BoxGeometry(0.04, 0.03, 3.0), dark, Math.sin(a) * 3.9, -1.1, Math.cos(a) * 3.9, 1, 1, 1); o.rotation.y = a; }
  /* the belly: three glowing pods, the hatch (a ring, a glowing well, and iris leaves that slide out to open it) */
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; add(new THREE.SphereGeometry(0.75, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2), dark, Math.sin(a) * 5.2, -0.78, Math.cos(a) * 5.2, 1, 0.8, 1); add(new THREE.CircleGeometry(0.5, 20), glowG, Math.sin(a) * 5.2, -1.38, Math.cos(a) * 5.2, 1, 1, 1, Math.PI / 2); }
  add(new THREE.TorusGeometry(2.25, 0.12, 10, 48), glowG, 0, -1.26, 0, 1, 1, 1, Math.PI / 2);
  Ufo.well = add(new THREE.CircleGeometry(2.15, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 1, 0.8) }), 0, -1.2, 0, 1, 1, 1, Math.PI / 2);
  Ufo.leaves = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, l = new THREE.Mesh(new THREE.CircleGeometry(1.45, 3, -Math.PI / 6, Math.PI / 3), dark); l.rotation.x = Math.PI / 2; const p = new THREE.Group(); p.rotation.y = a; p.position.y = -1.27; p.add(l); g.add(p); Ufo.leaves.push(l); }
  /* the tractor beam: an open cone, its light falling off down its length, bands drifting up it */
  const bg = new THREE.CylinderGeometry(2.1, 4.4, 1, 40, 1, true); bg.translate(0, -0.5, 0);
  Ufo.beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uT; uniform float uA; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float y = vUv.y; float edge = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);\n' +
      ' float bands = 0.5 + 0.5 * sin(y * 40.0 + uT * 6.0); float a = uA * (0.12 + 0.35 * edge + 0.12 * bands) * (0.35 + 0.65 * y); gl_FragColor = vec4(vec3(0.45, 1.0, 0.7) * a, a); }' }));
  Ufo.beam.position.y = -1.25; Ufo.beam.visible = false; Ufo.beam.frustumCulled = false; g.add(Ufo.beam);
  g.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
};

/* ---------- its sound: a low warbling hum, and a rising whine while the beam lifts ---------- */
Ufo.sound = function (on) {
  if (!Snd.ok) return; const ctx = Snd.ctx;
  if (on && !Ufo.nodes) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), bo = ctx.createOscillator(), bg = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 62; o2.type = 'triangle'; o2.frequency.value = 124.7; lfo.frequency.value = 5.5; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    g.gain.value = 0; o.connect(g); o2.connect(g); g.connect(Snd.sfx); bo.type = 'sine'; bo.frequency.value = 300; bg.gain.value = 0; bo.connect(bg); bg.connect(Snd.sfx); lg.connect(bo.frequency);
    for (const n of [o, o2, lfo, bo]) n.start(); Ufo.nodes = { o, o2, lfo, bo, g, bg }; }
  if (!on && Ufo.nodes) { const N = Ufo.nodes, t = ctx.currentTime; N.g.gain.setTargetAtTime(0, t, 0.2); N.bg.gain.setTargetAtTime(0, t, 0.1); for (const n of [N.o, N.o2, N.lfo, N.bo]) n.stop(t + 1); Ufo.nodes = null; }
};
Ufo.mix = function (hum, beam, pitch) { const N = Ufo.nodes; if (!N) return; const t = Snd.ctx.currentTime; N.g.gain.setTargetAtTime(0.11 * hum, t, 0.15); N.bg.gain.setTargetAtTime(0.035 * beam, t, 0.1); N.bo.frequency.setTargetAtTime(260 + 500 * pitch, t, 0.1); };

/* ---------- the job ---------- */
Ufo.begin = function () {
  try { Ufo.build(); } catch (e) { console.error('ufo build failed', e); return false; }
  Ufo.phase = 'wait'; Ufo.t = 0; Ufo.g.visible = false; Ufo.beam.visible = false; Ufo.open = 0; Ufo.lift = 0; return true;
};
Ufo.plan = function () {
  const c = car; c.vx = c.vz = c.speed = 0; Tow.rest = { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch, roll: c.roll };
  Tow.f = [Math.sin(c.yaw), Math.cos(c.yaw)]; Tow.r = [Math.cos(c.yaw), -Math.sin(c.yaw)]; Tow.side = Tow.r; Tow.FP = [c.x, c.z]; Tow.cp = null; Tow.cam2 = null;
  const a = Math.random() * TAU, H = Math.max(c.y, 0) + 15; Ufo.from = [c.x + Math.sin(a) * 320, H + 170, c.z + Math.cos(a) * 320]; Ufo.at = [c.x, H, c.z]; Ufo.away = [Math.sin(a + 2.2), Math.cos(a + 2.2)];
  Ufo.spin = 0; Ufo.phase = 'arrive'; Ufo.t = 0; Ufo.g.visible = true; Ufo.sound(true);
  if (Snd.ok) { const t = Snd.ctx.currentTime; for (let i = 0; i < 4; i++) Snd.tone(t + i * 0.18, [880, 1175, 988, 740][i], 0.35, 'sine', 0.05, 5000, 0.02, Snd.sfx); }
};
Ufo.update = function (dt) {
  const c = car, R = Tow.rest; Ufo.t += dt; const ph = Ufo.phase, G = Ufo.g;
  if (ph === 'wait') { if ((Math.abs(c.speed) < 0.7 && !c.air && Ufo.t > 0.8) || Ufo.t > 5) Ufo.plan(); return false; }
  Ufo.spin += dt * (ph === 'depart' ? 3 : 0.6); G.rotation.y = Ufo.spin;
  const near = Math.hypot(G.position.x - Pl.x, G.position.z - Pl.z);
  if (ph === 'arrive' || ph === 'beam' || ph === 'close') { c.x = R.x; c.z = R.z; c.vx = c.vz = c.speed = 0; c.w = 0; if (ph === 'arrive') { c.y = R.y; c.yaw = R.yaw; c.pitch = R.pitch; c.roll = R.roll; } }
  if (ph === 'arrive') {
    /* swoops down out of the sky along a curve, banked into it, and settles into a hover over the wreck */
    const T = 4.2, k = Math.min(1, Ufo.t / T), e = 1 - Math.pow(1 - k, 3), F = Ufo.from, A = Ufo.at;
    G.position.set(lerp(F[0], A[0], e), lerp(F[1], A[1], 1 - Math.pow(1 - k, 2)), lerp(F[2], A[2], e)); const tilt = (1 - e) * 0.45;
    G.rotation.z = tilt; Ufo.mix(clamp(1.2 - near / 400, 0.1, 1), 0, 0);
    if (k >= 1) { Ufo.phase = 'beam'; Ufo.t = 0; if (Snd.ok) Snd.hiss(); }
  } else {
    const A = Ufo.at; G.rotation.z *= 0.9;
    if (ph !== 'depart') G.position.set(A[0], A[1] + Math.sin(App.time * 1.6) * 0.18, A[2]);
  }
  if (ph === 'beam') {
    /* the hatch opens, the beam comes down, and the car rises into it, turning slowly */
    Ufo.open = Math.min(1, Ufo.t / 0.8); const bk = clamp((Ufo.t - 0.4) / 0.6, 0, 1), L = Math.max(1, G.position.y - 1.25 - R.y + 0.5);
    Ufo.beam.visible = true; Ufo.beam.scale.set(1, L, 1); Ufo.beam.material.uniforms.uA.value = bk;
    const lk = clamp((Ufo.t - 1.2) / 4.8, 0, 1), le = lk * lk * (3 - 2 * lk); Ufo.lift = le;
    c.y = lerp(R.y, G.position.y - 1.25 - 1.6, le) + Math.sin(App.time * 2.2) * 0.08 * le; c.yaw = R.yaw + le * 2.6 + Math.sin(App.time * 1.4) * 0.05 * le; c.pitch = lerp(R.pitch, Math.sin(App.time * 1.7) * 0.1, Math.min(1, le * 3)); c.roll = lerp(R.roll, Math.sin(App.time * 1.3) * 0.12, Math.min(1, le * 3));
    if (bk > 0 && Math.random() < dt * 40) { const ry = R.y + Math.random() * (G.position.y - R.y), rr = Math.random() * 3; const a = Math.random() * TAU; emit(Part.spark, R.x + Math.sin(a) * rr, ry, R.z + Math.cos(a) * rr, 0, 2 + Math.random() * 2, 0, 0.6, 0.25, 0.3, 0.5, 1, 0.75, 1, -1); }
    Ufo.mix(clamp(1.2 - near / 400, 0.1, 1), bk * clamp(1.2 - near / 300, 0.1, 1), le);
    if (lk >= 1) { Ufo.phase = 'close'; Ufo.t = 0; car.ext.visible = false; Ufo.hidden = true; for (let i = 0; i < 24; i++) emit(Part.spark, A_x(), G.position.y - 1.3, A_z(), (Math.random() - 0.5) * 8, -Math.random() * 3, (Math.random() - 0.5) * 8, 0.5, 0.3, 0.4, 0.5, 1, 0.75, 1, 4); if (Snd.ok) Snd.clank(); }
  } else if (ph === 'close') {
    const k = Math.min(1, Ufo.t / 0.7); Ufo.beam.material.uniforms.uA.value = 1 - k; Ufo.open = 1 - k; c.y = G.position.y; Ufo.mix(1, 1 - k, 1);
    if (k >= 1) { Ufo.beam.visible = false; Ufo.phase = 'depart'; Ufo.t = 0; if (Snd.ok) { const t = Snd.ctx.currentTime; for (let i = 0; i < 4; i++) Snd.tone(t + i * 0.12, [740, 988, 1175, 1568][i], 0.3, 'sine', 0.05, 6000, 0.02, Snd.sfx); } }
  } else if (ph === 'depart') {
    /* tilts and streaks away up into the sky */
    const k = Ufo.t, A = Ufo.at, d = 6 * k * k * k + 8 * k * k; G.position.set(A[0] + Ufo.away[0] * d * 6, A[1] + d * 4, A[2] + Ufo.away[1] * d * 6); G.rotation.z = Math.min(0.35, k * 0.5);
    c.x = G.position.x; c.y = G.position.y; c.z = G.position.z; Ufo.mix(clamp(1.2 - near / 600, 0, 1), 0, 1);
    if (Math.random() < dt * 60) emit(Part.fire, G.position.x, G.position.y, G.position.z, 0, 0, 0, 0.3, 3, 1, 0.4, 1, 0.7, 0.6, 0);
    if (Ufo.t > 1.6 && !Tow.fading) { Tow.fading = true; UI.fade(true); }
    if (Ufo.t > 2.4) return true;
  }
  /* the iris leaves slide out to open the hatch; the rim lights chase round */
  for (const l of Ufo.leaves) l.position.z = Ufo.open * 1.6; Ufo.well.material.color.setRGB(0.35 + 0.4 * Ufo.open, 0.7 + 0.3 * Ufo.open, 0.55 + 0.3 * Ufo.open);
  const n = Ufo.rimN, head = (App.time * 14) % n; for (let k = 0; k < n; k++) { const dd = ((k - head) % n + n) % n, on = Math.max(0.12, 1 - dd / 6); Ufo.rim.setColorAt(k, _uc.setRGB(0.25 * on + (dd < 1 ? 0.7 : 0), on, 0.55 * on + 0.15)); }
  Ufo.rim.instanceColor.needsUpdate = true; Ufo.beam.material.uniforms.uT.value = App.time; Ufo.inner.material.color.setRGB(0.08, 0.3 + 0.08 * Math.sin(App.time * 3), 0.2);
  return false;
};
const A_x = () => Ufo.at[0], A_z = () => Ufo.at[2];
Ufo.cleanup = function () { if (Ufo.g) { Ufo.g.visible = false; Ufo.beam.visible = false; } Ufo.phase = 'off'; Ufo.hidden = false; Ufo.sound(false); };

/* ---------- its camera: low beside the wreck, looking up at the ship as it comes in, then the beam and the car rising ---------- */
Ufo.camera = function (dt) {
  if (Ufo.phase === 'wait' || Ufo.phase === 'off') return;
  const c = car, R = Tow.rest, G = Ufo.g.position;
  car.body.position.set(c.x, c.y, c.z); car.body.rotation.set(-c.pitch, c.yaw, c.roll, 'YXZ'); car.body.updateMatrixWorld(true); if (Ufo.hidden) car.ext.visible = false;
  if (Foot.on || devOn('free')) return;
  Cockpit.group.visible = false; if (!Ufo.hidden) car.ext.visible = true;
  if (!Tow.cam2) Tow.cam2 = Tow.pickCam(R.x, R.z);
  const K = Tow.cam2, d = Ufo.phase === 'arrive' ? 20 : 28; _uv.set(R.x + K.dx * d, 0, R.z + K.dz * d); _uv.y = Math.max(R.y + 5, terrainHeight(_uv.x, _uv.z) + 1.6);
  if (Ufo.phase === 'arrive') _uw.set(G.x, G.y, G.z); else if (Ufo.phase === 'depart') _uw.set(G.x, G.y, G.z); else _uw.set(R.x, (c.y + G.y) / 2 - 1, R.z);
  if (!Tow.cp) { Tow.cp = new THREE.Vector3().copy(_uv); Tow.lp = new THREE.Vector3().copy(_uw); }
  Tow.cp.lerp(_uv, Math.min(1, dt * 2.5)); Tow.lp.lerp(_uw, Math.min(1, dt * (Ufo.phase === 'depart' ? 6 : 3)));
  camera.position.copy(Tow.cp); camera.lookAt(Tow.lp);
  const fov = 62; const af = camera.aspect < 1.33 ? Math.min(100, 2 * Math.atan(Math.tan(fov * DEG / 2) * 1.33 / camera.aspect) / DEG) : fov;
  if (Math.abs(camera.fov - af) > 0.05) { camera.fov = af; camera.updateProjectionMatrix(); }
};
