/* ================= DIVING =================
   Stop your boat over deep water and press E to go over the side with a mask, fins and a tank. Under water the light turns green-blue and
   falls away with depth, the surface shimmers overhead, fish school round you and scatter as you come close, and your bubbles rise.
   Six wreck sites lie off the coast, each marked by an orange buoy (a toast tells you when you are over one): a sunken ship on the sand with
   coral and weed growing on it, a treasure chest somewhere in the wreck and pearls scattered round it. Swim into them to collect them (once
   each; the log keeps count). Watch the tank: it lasts about two and a half minutes (less if you sprint); when it is nearly out a warning
   sounds, and if it runs dry you are hauled back to the boat (and the chest you were reaching for will still be there).
   Controls: W A S D swim, drag to look, Space up, Ctrl or C down, Shift kicks harder, E at the surface beside the boat climbs back aboard.
   Gamepad: left stick swim, right stick look, RT up, LT down, B (or E) climb aboard. */
const Dive = { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, o2: 1, boat: null, sites: [], site: null, grp: null, el: null, fish: null, warned: false, drag: null, sur: null, kickT: 0 };
const DIVE_O2 = 150, DIVE_SITES = 6;
const _dvV = new THREE.Vector3(), _dvM = new THREE.Matrix4(), _dvQ = new THREE.Quaternion(), _dvE = new THREE.Euler(), _dvS = new THREE.Vector3(), _dvP = new THREE.Vector3(), _dvC = new THREE.Color();
Dive.S = function () { if (!save.dive) save.dive = { found: {}, dives: 0, earned: 0 }; return save.dive; };

/* ---------- the sites: six wrecks in 9-24 m of water, deterministic, spread round the island ---------- */
Dive.findSites = function () {
  if (Dive.sites.length) return Dive.sites; const r = mulberry32(5150), names = ['The Mariner’s Rest', 'Santa Calma', 'The Iron Gull', 'Lady Marlow', 'The Coral Queen', 'Old Number Nine'];
  /* the island runs out to about 4.5 km; the shelf beyond it drops to the sea floor (-24 m) by about 5.5 km */
  for (let k = 0, tries = 0; k < DIVE_SITES && tries < 20000; tries++) {
    const a = (k + r() * 0.8) / DIVE_SITES * TAU, d = 3600 + r() * 2400, x = Math.cos(a) * d, z = Math.sin(a) * d, h = terrainHeight(x, z);
    if (h > -9 || h < -24.5) continue; let flat = true; for (const [ox, oz] of [[18, 0], [-18, 0], [0, 18], [0, -18]]) if (Math.abs(terrainHeight(x + ox, z + oz) - h) > 4) flat = false; if (!flat) continue;
    if (Dive.sites.some((s) => Math.hypot(s.x - x, s.z - z) < 700)) continue;
    Dive.sites.push({ id: 'w' + k, name: names[k], x, z, h, yaw: r() * TAU, seed: (r() * 1e9) | 0 }); k++;
  }
  return Dive.sites;
};
/* the buoys over the sites, seen from boats */
Dive.buoys = function () {
  if (Dive.bg) return; Dive.bg = new THREE.Group(); scene.add(Dive.bg);
  const m = new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.5 }), w = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }), sph = new THREE.SphereGeometry(0.7, 14, 10), pole = new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8);
  for (const s of Dive.findSites()) { const b = new THREE.Group(); const o = new THREE.Mesh(sph, m); o.scale.y = 0.8; b.add(o); const p = new THREE.Mesh(pole, w); p.position.y = 1.1; b.add(p); const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0xd8282a })); f.position.set(0.25, 1.7, 0); b.add(f); b.position.set(s.x, 0.1, s.z); b.userData.s = s; Dive.bg.add(b); }
};
/* ---------- building a wreck site (only while you are near it) ---------- */
Dive.build = function (s) {
  if (Dive.grp && Dive.grp.userData.s === s) return; Dive.unbuild();
  const g = new THREE.Group(); g.userData.s = s; const r = mulberry32(s.seed), F = Dive.S().found;
  const hull = new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.95 }), rust = new THREE.MeshStandardMaterial({ color: 0x6a4a34, roughness: 0.9 }), dk = new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 1 });
  const box = new THREE.BoxGeometry(1, 1, 1), B = (m, x, y, z, sx, sy, sz, rx, ry, rz) => { const o = new THREE.Mesh(box, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = o.receiveShadow = true; ship.add(o); return o; };
  const ship = new THREE.Group(); ship.position.set(s.x, s.h - 0.6, s.z); ship.rotation.set(0.05, s.yaw, 0.32); g.add(ship);   /* lying on its side a little, half sunk in the sand */
  B(hull, 0, 1.4, 0, 5, 2.6, 18); for (const sd of [-1, 1]) B(hull, sd * 2.4, 2.9, 0, 0.3, 0.8, 18); B(hull, 0, 1.6, 9.6, 3, 2.2, 2, 0, 0, 0); B(hull, 0, 1.3, 11, 1.4, 1.6, 1.6, 0.5);   /* hull, gunwales, bow */
  B(dk, 0, 2.9, 0, 4.4, 0.2, 17); B(rust, 0, 4.2, -5, 3.4, 2.4, 4); B(dk, 0, 4.4, -3.1, 2.8, 1.4, 0.1); B(rust, 0, 4.4, 3, 0.3, 6, 0.3, 0.9, 0, 0.3);   /* deck, wheelhouse, its window, a fallen mast */
  B(dk, 1.2, 1.6, 4, 2.6, 2, 0.2, 0, 0, 0.1);   /* a hole torn in the side */
  /* coral, weed, rocks */
  const cor = [0xff6a5a, 0xffa03a, 0xe85ab8, 0x7a5aff, 0xf0e05a].map((h) => new THREE.MeshStandardMaterial({ color: h, roughness: 0.8 })), sph = new THREE.SphereGeometry(0.5, 9, 7), weed = new THREE.MeshStandardMaterial({ color: 0x2f7a3a, roughness: 0.9, side: THREE.DoubleSide });
  Dive.weeds = [];
  for (let k = 0; k < 46; k++) { const a = r() * TAU, d = 3 + r() * 22, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, y = terrainHeight(x, z);
    if (r() < 0.5) { const o = new THREE.Mesh(sph, cor[(r() * 5) | 0]); const sc = 0.3 + r() * 0.9; o.scale.set(sc * (0.8 + r() * 0.6), sc * (0.5 + r()), sc); o.position.set(x, y + sc * 0.3, z); g.add(o); }
    else { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.6 + r() * 1.6, 1, 4), weed); w.geometry.translate(0, w.geometry.parameters.height / 2, 0); w.position.set(x, y, z); w.rotation.y = r() * TAU; g.add(w); Dive.weeds.push({ m: w, ph: r() * TAU }); } }
  /* the chest and the pearls */
  Dive.items = [];
  const ck = s.id + ':chest'; if (!F[ck]) { const c = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x6a4424, roughness: 0.8 }), gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, roughness: 0.3, metalness: 0.8, emissive: new THREE.Color(0.25, 0.16, 0) });
    const b1 = new THREE.Mesh(box, wood); b1.scale.set(1.1, 0.6, 0.7); b1.position.y = 0.3; c.add(b1); const b2 = new THREE.Mesh(box, wood); b2.scale.set(1.1, 0.3, 0.7); b2.position.set(0, 0.75, -0.25); b2.rotation.x = -0.7; c.add(b2); const gg = new THREE.Mesh(sph, gold); gg.scale.set(0.9, 0.25, 0.5); gg.position.y = 0.62; c.add(gg);
    const a = r() * TAU, cx = s.x + Math.cos(s.yaw) * 2 + Math.cos(a) * 2, cz = s.z - Math.sin(s.yaw) * 2 + Math.sin(a) * 2; c.position.set(cx, terrainHeight(cx, cz), cz); c.rotation.y = r() * TAU; g.add(c);
    Dive.items.push({ key: ck, kind: 'chest', o: c, x: cx, y: c.position.y + 0.5, z: cz, val: 1500 + ((r() * 25) | 0) * 100 }); }
  const pm = new THREE.MeshStandardMaterial({ color: 0xf4f0ea, roughness: 0.15, metalness: 0.1, emissive: new THREE.Color(0.22, 0.22, 0.24) }), shell = new THREE.MeshStandardMaterial({ color: 0xd8b8a8, roughness: 0.7 });
  for (let k = 0; k < 6; k++) { const key = s.id + ':p' + k; const a = r() * TAU, d = 6 + r() * 18, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (F[key]) continue; const y = terrainHeight(x, z);
    const o = new THREE.Group(), sh = new THREE.Mesh(sph, shell); sh.scale.set(0.5, 0.12, 0.4); o.add(sh); const p = new THREE.Mesh(sph, pm); p.scale.setScalar(0.14); p.position.y = 0.1; o.add(p); o.position.set(x, y + 0.05, z); g.add(o);
    Dive.items.push({ key, kind: 'pearl', o, x, y: y + 0.2, z, val: 150 }); }
  scene.add(g); Dive.grp = g;
};
Dive.unbuild = function () { if (!Dive.grp) return; scene.remove(Dive.grp); Dive.grp.traverse((o) => { if (o.geometry && o.geometry.type !== 'BoxGeometry' && o.geometry.type !== 'SphereGeometry') o.geometry.dispose(); }); Dive.grp = null; Dive.items = []; };

/* ---------- fish: a few schools round the diver, one instanced mesh ---------- */
Dive.fishInit = function () {
  if (Dive.fish) return; const geo = new THREE.SphereGeometry(0.5, 8, 6); geo.scale(0.12, 0.22, 0.5); const tail = new THREE.ConeGeometry(0.16, 0.25, 4); tail.rotateX(-Math.PI / 2); tail.translate(0, 0, -0.32);
  const pos = [...geo.toNonIndexed().attributes.position.array, ...tail.toNonIndexed().attributes.position.array], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.3 }), 90); m.frustumCulled = false; m.count = 0; scene.add(m);
  Dive.fish = { m, list: [] };
};
Dive.fishSpawn = function () {
  const F = Dive.fish; F.list.length = 0; const pals = [[0xffd23a, 0x3a8aff], [0xc8d0d8, 0x8a9aa8], [0xff7a3a, 0xf2f2ee], [0x3ad8c8, 0x2a6aff]];
  for (let s = 0; s < 5; s++) { const a = Math.random() * TAU, d = 8 + Math.random() * 18, cx = Dive.x + Math.cos(a) * d, cz = Dive.z + Math.sin(a) * d, cy = Math.max(terrainHeight(cx, cz) + 2, Math.min(-1.5, Dive.y + (Math.random() - 0.5) * 6)), pal = pals[s % pals.length], n = 10 + ((Math.random() * 8) | 0);
    for (let i = 0; i < n; i++) F.list.push({ s, cx, cy, cz, r: 2 + Math.random() * 3, ph: Math.random() * TAU, sp: 0.5 + Math.random() * 0.3, dy: (Math.random() - 0.5) * 1.5, col: pal[i % 2], x: cx, y: cy, z: cz, yaw: 0, fl: 0 }); }
};
Dive.fishTick = function (dt) {
  const F = Dive.fish; if (!F) return; let n = 0;
  for (const f of F.list) {
    const dx = f.cx - Dive.x, dy = f.cy - Dive.y, dz = f.cz - Dive.z, d = Math.hypot(dx, dy, dz);
    if (d < 5) { f.cx += dx / d * dt * 5; f.cz += dz / d * dt * 5; f.fl = 1; } else f.fl *= Math.exp(-dt);   /* the school shies away */
    f.ph += dt * f.sp * (1 + f.fl * 2); const x = f.cx + Math.cos(f.ph) * f.r, z = f.cz + Math.sin(f.ph) * f.r, y = f.cy + f.dy + Math.sin(f.ph * 2) * 0.3;
    f.yaw = Math.atan2(x - f.x, z - f.z); f.x = x; f.y = y; f.z = z; if (n >= 90) break;
    _dvE.set(0, f.yaw, Math.sin(f.ph * 12) * 0.15); _dvQ.setFromEuler(_dvE); _dvS.setScalar(1); _dvP.set(x, y, z); _dvM.compose(_dvP, _dvQ, _dvS); F.m.setMatrixAt(n, _dvM); _dvC.setHex(f.col); F.m.setColorAt(n, _dvC); n++;
  }
  F.m.count = n; F.m.instanceMatrix.needsUpdate = true; if (F.m.instanceColor) F.m.instanceColor.needsUpdate = true;
};

/* ---------- going in and coming out ---------- */
Dive.can = function () { const P = Boat.p; return !!(Boat.on && P && Math.abs(P.speed || 0) < 1.2 && terrainHeight(P.x, P.z) < -3.5 && App.mode === 'play'); };
Dive.start = function () {
  if (!Dive.can()) { if (Boat.on) UI.toast(terrainHeight(Boat.p.x, Boat.p.z) >= -3.5 ? 'Too shallow to dive here' : 'Stop the boat first', 'info'); return false; }
  const P = Boat.p; Dive.boat = P; Dive.on = true; Dive.x = P.x + Math.cos(P.yaw) * 2.4; Dive.z = P.z - Math.sin(P.yaw) * 2.4; Dive.y = -1.2; Dive.yaw = P.yaw + Math.PI / 2; Dive.pitch = -0.5; Dive.vx = Dive.vy = Dive.vz = 0; Dive.o2 = 1; Dive.warned = false;
  P.vx = P.vz = 0; P.speed = 0; P.thr = 0; Dive.S().dives++; App.mode = 'dive'; document.body.classList.add('diving'); Dive.fishInit(); Dive.fishSpawn(); Dive.ui(true); Dive.surf(true); Snd.splash && Snd.splash(); return true;
};
Dive.end = function (why) {
  if (!Dive.on) return; Dive.on = false; App.mode = 'play'; document.body.classList.remove('diving'); Dive.ui(false); Dive.surf(false); if (Dive.fish) Dive.fish.m.count = 0;
  camera.fov = save.set.fov || 76; camera.updateProjectionMatrix(); Boat.snapCam = true; if (why) UI.toast(why, 'info'); writeSave();
};
Dive.key = function (code) {
  if (code === 'KeyE' || code === 'Escape' || code === 'Backspace') { if (Dive.y > -1.4 && Math.hypot(Dive.x - Dive.boat.x, Dive.z - Dive.boat.z) < 7) Dive.end('Back aboard'); else UI.toast('Swim up to the boat to climb aboard (Space rises)', 'info'); return true; }
  return false;
};
/* ---------- every frame under water ---------- */
Dive.frame = function (dt) {
  const K = Keys, s = Math.sin(Dive.yaw), c = Math.cos(Dive.yaw); let f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), r = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), u = (K.Space ? 1 : 0) - (K.ControlLeft || K.ControlRight || K.KeyC ? 1 : 0), fast = !!(K.ShiftLeft || K.ShiftRight);
  f += TouchIn.gas - TouchIn.brk; r += TouchIn.r - TouchIn.l;
  const gp = typeof Pad !== 'undefined' && Pad.get ? Pad.get() : (() => { try { const ps = navigator.getGamepads ? navigator.getGamepads() : null; if (ps) for (const p of ps) if (p && p.connected) return p; } catch (e) { /* ignore */ } return null; })();
  if (gp) { const dz = (v) => (Math.abs(v) > 0.15 ? v : 0), bv = (i) => (gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0); f -= dz(gp.axes[1]); r += dz(gp.axes[0]); Dive.yaw -= dz(gp.axes[2] || 0) * dt * 2; Dive.pitch = clamp(Dive.pitch - dz(gp.axes[3] || 0) * dt * 1.5, -1.4, 1.3); u += bv(7) - bv(6); fast = fast || bv(10) > 0.5;
    const bb = bv(1) > 0.5; if (bb && !Dive.bPrev) Dive.key('KeyE'); Dive.bPrev = bb; }
  /* swim: along where you look (so W while looking down goes down), strafe flat, Space / C straight up / down */
  const cp = Math.cos(Dive.pitch), sp = Math.sin(Dive.pitch), acc = (fast ? 5 : 3.2);
  const ax = (s * cp * f + c * r) * acc, ay = sp * f * acc + u * 3.2, az = (c * cp * f - s * r) * acc;
  const drag = Math.exp(-dt * 1.8); Dive.vx = (Dive.vx + ax * dt) * drag; Dive.vy = (Dive.vy + ay * dt) * drag + 0.12 * dt; Dive.vz = (Dive.vz + az * dt) * drag;
  Dive.x += Dive.vx * dt; Dive.y += Dive.vy * dt; Dive.z += Dive.vz * dt;
  const floor = terrainHeight(Dive.x, Dive.z) + 0.6; if (Dive.y < floor) { Dive.y = floor; Dive.vy = Math.max(0, Dive.vy); } if (Dive.y > -0.7) { Dive.y = -0.7; Dive.vy = Math.min(0, Dive.vy); }
  /* the boat stays put; stay within reach of it */
  const B = Dive.boat, bx = Dive.x - B.x, bz = Dive.z - B.z, bd = Math.hypot(bx, bz); if (bd > 260) { Dive.x = B.x + bx / bd * 260; Dive.z = B.z + bz / bd * 260; }
  /* air: the tank lasts DIVE_O2 seconds at an easy kick, kicking hard uses it faster */
  const moving = Math.hypot(Dive.vx, Dive.vy, Dive.vz); Dive.o2 -= dt / DIVE_O2 * (fast && moving > 1 ? 1.7 : 1);
  if (Dive.o2 < 0.2 && !Dive.warned) { Dive.warned = true; UI.toast('⚠ Air low · head back to the boat', 'bad'); Snd.beep(400, 0.2); }
  if (Dive.o2 <= 0) { Dive.o2 = 0; Dive.x = B.x; Dive.z = B.z; Dive.end('Out of air: your buddy hauled you back aboard'); return; }
  /* the site: built when near, its buoy toast, things to pick up */
  Dive.findSites(); let near = null; for (const st of Dive.sites) if (Math.hypot(st.x - Dive.x, st.z - Dive.z) < 140) near = st; if (near) Dive.build(near); else Dive.unbuild();
  for (let i = (Dive.items || []).length - 1; i >= 0; i--) { const it = Dive.items[i]; if (Math.hypot(it.x - Dive.x, it.y - Dive.y, it.z - Dive.z) < (it.kind === 'chest' ? 2.2 : 1.4)) Dive.take(it, i); }
  for (const w of Dive.weeds || []) w.m.rotation.z = Math.sin(App.time * 1.3 + w.ph) * 0.18;
  /* bubbles from the regulator */
  Dive.kickT -= dt; if (Dive.kickT <= 0) { Dive.kickT = 0.5 + Math.random() * 0.6; for (let k = 0; k < 4; k++) emit(Part.smoke, Dive.x + s * 0.3 + (Math.random() - 0.5) * 0.2, Dive.y + 0.1, Dive.z + c * 0.3, (Math.random() - 0.5) * 0.3, 1.2 + Math.random() * 0.6, (Math.random() - 0.5) * 0.3, 3, 0.07, 0.3, 0.85, 0.95, 1, 0.65, -0.6); }
  App.time += dt; Dive.fishTick(dt); updateParticles(dt);
  /* the camera is your mask */
  camera.position.set(Dive.x, Dive.y, Dive.z); camera.rotation.set(Dive.pitch, Dive.yaw + Math.PI, 0, 'YXZ'); if (camera.fov !== 70) { camera.fov = 70; camera.updateProjectionMatrix(); }
  /* the light under water: blue-green, dimmer and thicker the deeper you go */
  updateEnvironment(App.tod, { x: Dive.x, y: Dive.y, z: Dive.z }, App.time); Env.update(0);
  const dep = -Dive.y, kd = clamp(dep / 25, 0, 1); scene.fog.color.setRGB(0.04 + 0.05 * (1 - kd), 0.22 - 0.1 * kd, 0.27 - 0.1 * kd).multiplyScalar(0.4 + 0.6 * env.day); scene.fog.density = 0.045 + 0.03 * kd;
  L.sun.intensity *= 0.45 * (1 - 0.6 * kd); L.hemi.intensity *= 0.8; L.hemi.color.lerp(_dvC.setRGB(0.3, 0.7, 0.75), 0.6); env.exposure *= 1.15;
  if (Dive.sur) { Dive.sur.position.set(Dive.x, -0.02, Dive.z); Dive.sur.material.opacity = 0.75; }
  Chunks.update(Dive.x, Dive.z, 1); HB.update();
  scene.updateMatrixWorld(); scene.autoUpdate = false; renderFrame({ speed: 0, chroma: 0.002, damage: 0 }, App.time); scene.autoUpdate = true;
  Dive.hud(dep, near);
};
Dive.take = function (it, i) {
  Dive.items.splice(i, 1); Dive.grp.remove(it.o); const D = Dive.S(); D.found[it.key] = true; save.money += it.val; D.earned += it.val; writeSave();
  Snd.beep(it.kind === 'chest' ? 900 : 1300, 0.08); if (it.kind === 'chest') { Snd.win(); UI.banner('TREASURE', 'A sea chest full of old coins · ' + money(it.val)); } else UI.toast('Pearl · ' + money(it.val), 'good');
};
/* the underside of the sea, seen from below */
Dive.surf = function (on) {
  if (!Dive.sur) { const g = new THREE.PlaneGeometry(600, 600, 1, 1); g.rotateX(Math.PI / 2); Dive.sur = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.8, 0.85), transparent: true, opacity: 0.75, depthWrite: false, fog: true })); Dive.sur.renderOrder = 8; scene.add(Dive.sur); }
  Dive.sur.visible = on;
};
Dive.ui = function (on) {
  if (!Dive.el) {
    const st = document.createElement('style'); st.textContent = '#dive{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:30;min-width:240px;background:rgba(4,20,28,.7);border:1px solid rgba(120,220,255,.3);border-radius:12px;padding:6px 14px;color:#dff6ff;font:600 14px Rajdhani,system-ui,sans-serif;text-align:center;pointer-events:none}#dive .bar{height:7px;border-radius:4px;background:rgba(255,255,255,.15);margin-top:5px;overflow:hidden}#dive .bar i{display:block;height:100%;background:linear-gradient(90deg,#ff5a3a,#3ad8ff)}#dive small{display:block;color:#9fd8ec;font-weight:500}' +
      '#diveMask{position:fixed;inset:0;pointer-events:none;z-index:29;background:radial-gradient(ellipse 62% 56% at center,rgba(0,0,0,0) 72%,rgba(0,8,12,.92) 100%)}body.diving #hud,body.diving #phBtn,body.diving #touch{display:none!important}';
    document.head.appendChild(st); Dive.el = document.createElement('div'); Dive.el.id = 'dive'; document.body.appendChild(Dive.el); Dive.mask = document.createElement('div'); Dive.mask.id = 'diveMask'; document.body.appendChild(Dive.mask);
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', (e) => { if (App.mode === 'dive') Dive.drag = { x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', (e) => { if (App.mode !== 'dive' || !Dive.drag) return; Dive.yaw -= (e.clientX - Dive.drag.x) * 0.004; Dive.pitch = clamp(Dive.pitch - (e.clientY - Dive.drag.y) * 0.004, -1.4, 1.3); Dive.drag = { x: e.clientX, y: e.clientY }; });
    addEventListener('pointerup', () => { Dive.drag = null; });
  }
  Dive.el.hidden = !on; Dive.mask.hidden = !on;
};
Dive.hud = function (dep, site) {
  const D = Dive.S(), nItems = (Dive.items || []).length, sec = Math.ceil(Dive.o2 * DIVE_O2);
  const h = 'Depth ' + dep.toFixed(1) + ' m · air ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + '<div class="bar"><i style="width:' + (Dive.o2 * 100).toFixed(0) + '%"></i></div><small>' + (site ? site.name + ' · ' + nItems + ' thing' + (nItems === 1 ? '' : 's') + ' still to find' : 'Look for the wrecks: orange buoys mark them') + (Dive.y > -1.4 && Math.hypot(Dive.x - Dive.boat.x, Dive.z - Dive.boat.z) < 7 ? ' · E climbs aboard' : '') + '</small>';
  if (Dive.el.innerHTML !== h) Dive.el.innerHTML = h;
};
/* in a boat: tell people about dive sites they pass over */
Dive.tick = function (dt) {
  if (!Boat.on || !Boat.p) return; Dive.buoys(); const P = Boat.p; Dive.tipT = (Dive.tipT || 0) - dt; if (Dive.tipT > 0) return; Dive.tipT = 2;
  for (const s of Dive.findSites()) if (Math.hypot(s.x - P.x, s.z - P.z) < 60 && Dive.lastTip !== s.id) { Dive.lastTip = s.id; UI.toast('🤿 Dive site: ' + s.name + ' · stop the boat and press E to dive', 'info'); }
};
