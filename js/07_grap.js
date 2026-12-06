/* ================= THE GRAPPLING HOOK =================
   On foot, B (gamepad RT, the HOOK button on a touch screen) fires a grappling hook at whatever the crosshair is on, up to 90 m away: a building,
   a tree, a cliff or a vehicle. The crosshair turns green when there is something to grab in range.
   Hold B and the winch reels you in (fast, a zip line up a tower); let go and the rope locks at its length and you swing on it as a pendulum:
   W/S/A/D pump and steer the swing. Press B again to let go (you fly on with your speed), or Space to let go with a kick upward, which is how you
   chain swings or fling yourself onto a roof. Reel all the way to a roof edge and you climb over it onto the roof.
   Hook a car and it tows you: skiing on your shoes behind it, or reel in until you are hanging off its back.
   The rope is real: it goes slack and sags when you are closer than its length, and pulls taut when you swing out. Slam into a wall too fast and it
   hurts; let go high enough above the ground and you are base jumping (08_para.js).
   The body: the hooking arm reaches up along the rope, the other balances, the legs swing with the airborne poses. */
const GRAP = { RANGE: 90, HOOKV: 150, REEL: 20, PULL: 26, G: 12, AIRC: 4.5, SLAM: 12 };
const Grap = { on: false, fly: null, a: null, L: 0, held: false, aim: null, aimT: 0, rope: null, hook: null, slackT: 0, reelS: 0, built: false, x: null };
const _gv = new THREE.Vector3(), _gw = new THREE.Vector3(), _gd = new THREE.Vector3(), _gg = { h: 0, mu: 1, rr: 0, rough: 0, road: false, water: false };

Grap.build = function () {
  if (Grap.built) return; Grap.built = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3));
  Grap.rope = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x2a2018 })); Grap.rope.frustumCulled = false; Grap.rope.visible = false; scene.add(Grap.rope);
  /* the hook: a steel shank and three curved prongs */
  const hk = Grap.hook = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.8, roughness: 0.35 });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), steel); sh.rotation.x = Math.PI / 2; hk.add(sh);
  for (let i = 0; i < 3; i++) { const pr = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 10, Math.PI * 0.9), steel); pr.rotation.set(0, i * TAU / 3, 0); pr.rotateX(Math.PI / 2); pr.position.set(Math.cos(i * TAU / 3) * 0.06, Math.sin(i * TAU / 3) * 0.06, 0.15); hk.add(pr); }
  hk.visible = false; scene.add(hk);
  /* the crosshair */
  const x = Grap.x = document.createElement('div'); x.id = 'grapX'; document.body.appendChild(x);
  const st = document.createElement('style'); st.textContent = '#grapX{position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid rgba(255,255,255,.55);border-radius:50%;pointer-events:none;z-index:8;display:none;transition:border-color .1s,transform .1s}#grapX::after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:rgba(255,255,255,.8)}#grapX.ok{border-color:#3ddc84;transform:scale(1.15)}#grapX.ok::after{background:#3ddc84}#grapX.on{border-color:#ffc53d}body.foot #grapX.show{display:block}#tHook{display:none;right:calc(max(14px, env(safe-area-inset-right, 0px)) + 104px);bottom:276px;width:62px!important;height:62px!important;border-color:rgba(255,197,61,.75);color:#ffd36b}body.foot #tHook{display:grid}';
  document.head.appendChild(st);
  /* a HOOK button on the touch pad, held to reel */
  const tp = document.getElementById('touch'); if (tp) { const b = document.createElement('button'); b.id = 'tHook'; b.type = 'button'; b.textContent = 'HOOK'; b.setAttribute('aria-label', 'Grappling hook'); tp.appendChild(b);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); TouchIn.hook = 1; Grap.key('KeyB'); }); const up = () => { TouchIn.hook = 0; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); }
};

/* ---------- aiming: march the camera's ray out to the range and find the first thing it meets ---------- */
Grap.cast = function () {
  const F = Foot; camera.getWorldDirection(_gd); const ox = camera.position.x, oy = camera.position.y, oz = camera.position.z;
  const back = Math.hypot(ox - F.x, oz - F.z), t1 = GRAP.RANGE + back; let prev = 0;
  for (let t = 1.2; t <= t1; t += 0.9) {
    const x = ox + _gd.x * t, y = oy + _gd.y * t, z = oz + _gd.z * t;
    /* a vehicle */
    const v = Grap.carAt(x, y, z); if (v) return Grap.hit(x, y, z, v, F);
    /* buildings, trees, posts */
    if (solidHit(x, y, z, 0)) { let a = prev, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (solidHit(ox + _gd.x * m, oy + _gd.y * m, oz + _gd.z * m, 0)) b = m; else a = m; }
      solidHit(ox + _gd.x * b, oy + _gd.y * b, oz + _gd.z * b, 0); const o = SolidLast.o, H = Grap.hit(ox + _gd.x * a, oy + _gd.y * a, oz + _gd.z * a, null, F); if (H && o && o.length >= 6 && o[4] > H.y - 3) H.top = o[4]; return H; }
    /* the ground (cliffs, hillsides) */
    groundAt(x, z, _gg); if (y < _gg.h && !_gg.water) { let a = prev, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; groundAt(ox + _gd.x * m, oz + _gd.z * m, _gg); if (oy + _gd.y * m < _gg.h) b = m; else a = m; } return Grap.hit(ox + _gd.x * a, oy + _gd.y * a, oz + _gd.z * a, null, F); }
    prev = t;
  }
  return null;
};
Grap.hit = function (x, y, z, v, F) { const d = Math.hypot(x - F.x, y - (F.y + 1.4), z - F.z); if (d > GRAP.RANGE || d < 2) return null; return { x, y, z, v, d }; };
/* traffic and your own car: three circles along each, about a metre and a half tall */
Grap.carAt = function (x, y, z) {
  const test = (c, yaw) => { const s = Math.sin(yaw), co = Math.cos(yaw); if (y < c.y - 0.1 || y > c.y + 1.7) return false; for (let k = 0; k < 3; k++) { const qx = c.x + s * _cs[k], qz = c.z + co * _cs[k]; if ((x - qx) ** 2 + (z - qz) ** 2 < 1.15 * 1.15) return true; } return false; };
  for (const d of Dyn.list) if (Math.abs(d.x - x) < 4 && Math.abs(d.z - z) < 4 && test(d, d.yaw)) return d;
  if (Math.abs(car.x - x) < 4 && Math.abs(car.z - z) < 4 && test(car, car.yaw)) return car;
  return null;
};

/* ---------- firing, holding on, letting go ---------- */
Grap.key = function (code) {
  if (code !== 'KeyB' && code !== 'Space') return false; if (!Foot.on || Foot.state !== 'walk' || Talk.on || App.mode !== 'play') return false;
  Grap.build();
  if (code === 'Space') { if (!Grap.on) return false; Grap.release(true); return true; }
  if (Grap.on || Grap.fly) { Grap.release(false); return true; }
  const T = Grap.cast(); if (!T) { UI.toast('Nothing to hook in range', 'info'); Snd.beep(330, 0.06); return true; }
  const b = Foot.ped && Foot.ped.hu && Foot.ped.hu.b; if (b) b.handR.getWorldPosition(_gv); else _gv.set(Foot.x, Foot.y + 1.4, Foot.z);
  Grap.fly = { x0: _gv.x, y0: _gv.y, z0: _gv.z, T, t: 0, dur: T.d / GRAP.HOOKV }; Grap.held = true; Snd.whoosh(); return true;
};
Grap.attach = function (T) {
  const F = Foot; Grap.fly = null; Grap.on = true; Grap.slackT = 0;
  Grap.a = { x: T.x, y: T.y, z: T.z, v: T.v || null };
  if (T.v) { const s = Math.sin(T.v.yaw), c = Math.cos(T.v.yaw), dx = T.x - T.v.x, dz = T.z - T.v.z; Grap.a.lx = dx * c - dz * s; Grap.a.lz = dx * s + dz * c; Grap.a.ly = T.y - T.v.y; }
  /* is it near the top of what it caught on (a roof edge you can climb over), or part way up a wall? */
  else { Grap.a.top = T.top; Grap.a.edge = T.top != null && T.top - T.y < 3 && !solidHit(T.x, T.top + 1.2, T.z, 0.6); }
  Grap.L = Math.min(GRAP.RANGE, Math.hypot(T.x - F.x, T.y - (F.y + 1.2), T.z - F.z)); F.vy = F.vy || 0;
  if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.12, 0.35, 2600, 0, Snd.sfx); Snd.clank && Snd.clank();
};
Grap.release = function (kick) {
  const F = Foot; if (Grap.fly) { Grap.fly = null; return; } if (!Grap.on) return; Grap.on = false; Grap.a = null;
  if (kick) { F.vy = Math.max(F.vy, 0) + 5.5; F.air = true; Snd.foot(false, 1.4, true); }
};
Grap.cut = function () { Grap.on = false; Grap.fly = null; Grap.a = null; Grap.held = false; if (Grap.rope) Grap.rope.visible = false; if (Grap.hook) Grap.hook.visible = false; };

/* the anchor this frame (a hooked vehicle carries it) */
Grap.anchor = function () {
  const A = Grap.a; if (A.v) { const v = A.v, s = Math.sin(v.yaw), c = Math.cos(v.yaw); A.x = v.x + A.lx * c + A.lz * s; A.z = v.z - A.lx * s + A.lz * c; A.y = v.y + A.ly; A.vx = v.vx != null ? v.vx : Math.sin(v.yaw) * (v.v || v.speed || 0); A.vz = v.vz != null ? v.vz : Math.cos(v.yaw) * (v.v || v.speed || 0); }
  return A;
};

/* ---------- on the rope: a pendulum with a winch ---------- */
Grap.step = function (dt, I, frozen) {
  const F = Foot, A = Grap.anchor(), held = !frozen && (Keys.KeyB || TouchIn.hook || Grap.padHeld), G = GRAP.G;
  /* where the rope pulls from: your hands, about 1.2 m up */
  const px = F.x, py = F.y + 1.2, pz = F.z; let dx = A.x - px, dy = A.y - py, dz = A.z - pz, d = Math.hypot(dx, dy, dz) || 0.001; const ux = dx / d, uy = dy / d, uz = dz / d;
  /* the winch: hold to reel in, pulling you along the rope */
  if (held) { Grap.L = Math.max(1.2, Math.min(Grap.L, d) - GRAP.REEL * dt); const pull = GRAP.PULL * dt; F.vx += ux * pull; F.vy += uy * pull; F.vz += uz * pull; Grap.reelS = 1; } else Grap.reelS = 0;
  /* gravity, and your legs pumping and steering the swing */
  F.vy -= G * dt;
  if (!frozen && (I.f || I.r)) { const s = Math.sin(F.yaw), c = Math.cos(F.yaw); F.vx += (s * I.f - c * I.r) * GRAP.AIRC * dt; F.vz += (c * I.f + s * I.r) * GRAP.AIRC * dt; }
  /* move, then the rope: never longer than it is (it pulls you round the anchor), slack when shorter */
  let nx = F.x + F.vx * dt, ny = F.y + F.vy * dt, nz = F.z + F.vz * dt;
  dx = A.x - nx; dy = A.y - (ny + 1.2); dz = A.z - nz; d = Math.hypot(dx, dy, dz) || 0.001;
  if (d > Grap.L) { const k = (d - Grap.L) / d; nx += dx * k; ny += dy * k; nz += dz * k; const rx = -dx / d, ry = -dy / d, rz = -dz / d, avx = A.vx || 0, avz = A.vz || 0, vr = (F.vx - avx) * rx + F.vy * ry + (F.vz - avz) * rz; if (vr > 0) { F.vx -= rx * vr; F.vy -= ry * vr; F.vz -= rz * vr; } Grap.slackT = 0; }
  else Grap.slackT += dt;
  /* walls and the ground */
  const bx = nx, bz = nz; F.x = nx; F.z = nz; F.y = ny; footResolve();
  const pushX = F.x - bx, pushZ = F.z - bz, pl = Math.hypot(pushX, pushZ);
  if (pl > 1e-4) { const n1 = pushX / pl, n2 = pushZ / pl, vn = F.vx * n1 + F.vz * n2; if (vn < 0) { F.vx -= n1 * vn; F.vz -= n2 * vn; if (-vn > GRAP.SLAM && !held) {   /* (winching, you take the wall on your feet) */ Vit.hurt((-vn - GRAP.SLAM) * 4, 'Slammed into a wall'); Snd.crash(-vn * 0.6); Cam.shake = Math.max(Cam.shake, 0.8); } } }
  groundAt(F.x, F.z, _gg); const gh = F.supp > _gg.h ? F.supp : _gg.h;
  if (F.y <= gh) { const imp = -F.vy; F.y = gh; if (F.vy < 0) F.vy = 0; if (F.air && imp > 2.5) Snd.foot(_gg.road, 1.4, true); if (F.air && imp > 9) Vit.hurt((imp - 9) * 7, 'A bad fall'); F.air = false;
    /* on the ground: dragged by a towing car you ski on your shoes; otherwise your feet grip */
    const fr = A.v ? 0.6 : Grap.reelS ? 1.5 : 7, k = Math.exp(-fr * dt); F.vx *= k; F.vz *= k; } else F.air = true;
  /* reeled right up to it: climb over the edge onto the roof, or let go at the top of a tree or pole */
  const dd = Math.hypot(A.x - F.x, A.y - (F.y + 1.2), A.z - F.z);
  if (held && dd < 1.9) { if (A.edge) {   /* a roof edge: hands over it, and you pull yourself up and over onto the roof */
      const hl = Math.hypot(ux, uz) || 1, hx = ux / hl, hz = uz / hl; let ok = false;
      for (const k of [1.2, 1.8, 2.6]) { const x = A.x + hx * k, z = A.z + hz * k; if (solidHit(x, A.top - 0.4, z, 0) && !solidHit(x, A.top + 1.0, z, 0.3)) { F.x = x; F.z = z; F.y = A.top; ok = true; break; } }
      if (ok) { F.vx = hx * 1.5; F.vz = hz * 1.5; F.vy = 0; F.air = false; F.dip = 0.22; Snd.foot(false, 1.2, true); Grap.release(false); Daily.ev('roof'); } else { F.vx *= 0.5; F.vy *= 0.5; F.vz *= 0.5; } }
    else if (A.v) Grap.release(false); else { F.vx *= 0.5; F.vy *= 0.5; F.vz *= 0.5; } }   /* part way up a wall you hang there on a short rope */
  /* slack on the ground for a while: the rope comes back */
  else if (!F.air && Grap.slackT > 1.2 && !held) Grap.release(false);
  F.speed = Math.hypot(F.vx, F.vz); F.dir = F.speed > 0.5 ? Math.atan2(F.vx, F.vz) : F.dir; F.mv = 0;
  if (F.air && F.vy < -3 && !Grap.on) { /* falling free after letting go: the base jump check in Foot.step takes it from here */ }
};

/* ---------- each frame: the hook in flight, the crosshair, the rope ---------- */
Grap.tick = function (dt) {
  if (!Grap.built) { if (Foot.on) Grap.build(); else return; }
  const F = Foot, on = Foot.on && F.state === 'walk' && !Talk.on && App.mode === 'play';
  if (!on && (Grap.on || Grap.fly)) Grap.cut();
  /* the crosshair: green when there is something to grab */
  Grap.aimT -= dt; if (on && !Grap.on && Grap.aimT <= 0) { Grap.aimT = 0.1; Grap.aim = Grap.cast(); }
  const x = Grap.x; x.classList.toggle('show', on); x.classList.toggle('ok', !!(on && !Grap.on && Grap.aim)); x.classList.toggle('on', Grap.on);
  /* the hook flying out */
  const fl = Grap.fly; if (fl) { fl.t += dt; const u = Math.min(1, fl.t / fl.dur), T = fl.T; if (T.v) { const s = Math.sin(T.v.yaw), c = Math.cos(T.v.yaw); void s; void c; }
    fl.x = fl.x0 + (T.x - fl.x0) * u; fl.y = fl.y0 + (T.y - fl.y0) * u; fl.z = fl.z0 + (T.z - fl.z0) * u; if (u >= 1) Grap.attach(T); }
  /* the reel's ratchet */
  if (Snd.ok && Grap.on && Grap.reelS) Snd.loopSet('reel', 180 + 40 * Math.sin(App.time * 40), 0.03, 'square', 1200);
  Grap.draw();
};
Grap.draw = function () {
  const R = Grap.rope, H = Grap.hook; if (!R) return; const show = !!(Grap.on || Grap.fly) && Foot.on; R.visible = H.visible = show; if (!show) return;
  const b = Foot.ped && Foot.ped.hu && Foot.ped.hu.b; if (b) b.handR.getWorldPosition(_gv); else _gv.set(Foot.x, Foot.y + 1.5, Foot.z);
  const end = Grap.on ? Grap.anchor() : Grap.fly; const ex = end.x, ey = end.y, ez = end.z, d = Math.hypot(ex - _gv.x, ey - _gv.y, ez - _gv.z);
  /* slack rope sags (a parabola that approximates the catenary for a rope a little longer than the gap) */
  const sag = Grap.on ? Math.sqrt(Math.max(0, Grap.L * Grap.L - d * d)) * 0.45 : 0.15 * d / 10, A = R.geometry.attributes.position.array;
  for (let i = 0; i < 20; i++) { const u = i / 19; A[i * 3] = _gv.x + (ex - _gv.x) * u; A[i * 3 + 1] = _gv.y + (ey - _gv.y) * u - sag * 4 * u * (1 - u); A[i * 3 + 2] = _gv.z + (ez - _gv.z) * u; }
  R.geometry.attributes.position.needsUpdate = true;
  H.position.set(ex, ey, ez); _gw.set(ex - _gv.x, ey - _gv.y, ez - _gv.z).normalize(); H.quaternion.setFromUnitVectors(_gd.set(0, 0, 1), _gw);
};
/* for the body: where the rope goes from the shoulders, in the body's own terms (Foot.sync hands it to the pose) */
Grap.armAim = function (P) {
  const A = Grap.on ? Grap.anchor() : Grap.fly; if (!A) return null; const dx = A.x - Foot.x, dy = A.y - (Foot.y + 1.45), dz = A.z - Foot.z, s = Math.sin(P.yaw), c = Math.cos(P.yaw);
  const fw = dx * s + dz * c, sd = dx * c - dz * s; return { ang: Math.atan2(dy, fw), lat: Math.atan2(sd, Math.hypot(fw, dy)), reel: !!Grap.reelS };
};
