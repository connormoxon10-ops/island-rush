/* ================= PHOTO MODE AND REPLAYS =================
   Photo mode (K, or the phone's Camera): the world stops. Fly a free camera round the scene (W A S D move, drag to look, Q / E down and up,
   the wheel zooms, Shift for speed; or the sticks), then set it up from the panel: field of view, focus distance and aperture (a real depth of
   field: the parts of the picture away from the focus blur by how far out they are), exposure, time of day, a colour look (mono, warm, cool,
   vintage, vivid) and a frame (letterbox, vignette). Take Photo saves the picture as a JPEG and keeps it in a strip of recent shots.
   Replays (U): the last thirty seconds of driving are always being recorded (your car exactly as it was drawn, its wheels, and the traffic
   round it). Watch them back with cameras that cut between a chase view, trackside cameras, an orbit and a helicopter shot, or pick one; pause,
   scrub, slow it down, and drop into photo mode on any frame. A big crash or the end of a run reminds you the replay is there. */
const Photo = { on: false, fov: 60, focus: 12, ap: 0, ev: 0, tod: 12, look: 'none', border: 'none', yaw: 0, pitch: 0, x: 0, y: 0, z: 0, el: null, shots: [], drag: null, from: 'play', hud: true };
const PH_LOOKS = { none: 'none', mono: 'grayscale(1) contrast(1.1)', warm: 'sepia(0.25) saturate(1.2) hue-rotate(-8deg)', cool: 'saturate(0.9) hue-rotate(12deg) brightness(1.03)', vintage: 'sepia(0.45) contrast(0.9) saturate(0.8) brightness(1.05)', vivid: 'saturate(1.45) contrast(1.08)' };
const _phV = new THREE.Vector3(), _phE = new THREE.Euler(0, 0, 0, 'YXZ');

/* the depth of field pass (05_sky.js runs it before the final composite while Photo.dof() is on) */
const FS_DOF = `uniform sampler2D tSrc; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uFocus, uAp, uNear, uFar; varying vec2 vUv;
float vz(vec2 uv){ float d=texture2D(tDepth,uv).x*2.0-1.0; return 2.0*uNear*uFar/(uFar+uNear-d*(uFar-uNear)); }
float coc(float z){ return clamp(abs(z-uFocus)/max(z,0.1)*uAp*uRes.y*0.035, 0.0, 14.0); }
void main(){ float z0=vz(vUv), c0=coc(z0); vec4 base=texture2D(tSrc,vUv); if(c0<0.5){ gl_FragColor=base; return; }
  vec3 s=base.rgb; float w=1.0; float ga=2.39996;
  for(int i=1;i<40;i++){ float r=sqrt(float(i)/40.0)*c0; float a=float(i)*ga; vec2 uv=vUv+vec2(cos(a),sin(a))*r/uRes; float zi=vz(uv), ci=coc(zi);
    float k=zi<z0?smoothstep(0.0,1.0,ci/max(r,0.5)):1.0; s+=texture2D(tSrc,uv).rgb*k; w+=k; }
  gl_FragColor=vec4(s/w,base.a); }`;
Photo.dof = function () { return Photo.on && Photo.ap > 0.001 && hasPost; };
Photo.dofPass = function () {
  if (!Photo.dof() || !Post.rt || !Post.rt.depthTexture) return null;
  if (!Post.mDof) Post.mDof = fsMat(FS_DOF, { tSrc: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2() }, uFocus: { value: 10 }, uAp: { value: 0 }, uNear: { value: 0.1 }, uFar: { value: 1000 } });
  if (!Post.dofRT || Post.dofRT.width !== Post.bw || Post.dofRT.height !== Post.bh) { if (Post.dofRT) Post.dofRT.dispose(); Post.dofRT = new THREE.WebGLRenderTarget(Post.bw, Post.bh, rtOpt(false)); }
  const U = Post.mDof.uniforms; U.tSrc.value = Post.rt.texture; U.tDepth.value = Post.rt.depthTexture; U.uRes.value.set(Post.bw, Post.bh); U.uFocus.value = Photo.focus; U.uAp.value = Photo.ap; U.uNear.value = camera.near; U.uFar.value = camera.far;
  pass(Post.mDof, Post.dofRT); return Post.dofRT.texture;
};

/* ---------- photo mode ---------- */
Photo.can = function () { return (App.mode === 'play' || App.mode === 'replay') && !Cut.on; };
Photo.open = function () {
  if (!Photo.can() || Photo.on) return; Photo.from = App.mode; Photo.on = true; Photo.tod = App.tod; Photo.fov0 = camera.fov; Photo.fov = camera.fov; Photo.ev = 0;
  camera.updateMatrixWorld(); Photo.x = camera.position.x; Photo.y = camera.position.y; Photo.z = camera.position.z; _phE.setFromQuaternion(camera.quaternion, 'YXZ'); Photo.yaw = _phE.y; Photo.pitch = _phE.x;
  camera.getWorldDirection(_phV); Photo.focus = clamp(Math.hypot(car.x - Photo.x, car.y + 0.8 - Photo.y, car.z - Photo.z), 1, 300);
  if (hasPost && !(Post.rt && Post.rt.depthTexture)) { Post.needDepth = true; resizeRenderer(); }
  App.mode = 'photo'; document.body.classList.add('photoMode'); Photo.ui(); Snd.beep(1400, 0.03);
};
Photo.close = function () {
  if (!Photo.on) return; Photo.on = false; App.tod = Photo.tod0 != null ? Photo.tod0 : App.tod; Photo.tod0 = null; camera.fov = Photo.fov0 || camera.fov; camera.updateProjectionMatrix();
  E.app && (E.app.style.filter = ''); renderer.domElement.style.filter = ''; document.body.classList.remove('photoMode'); Photo.el.hidden = true; Photo.ov.hidden = true;
  if (Post.needDepth) { Post.needDepth = false; resizeRenderer(); }
  App.mode = Photo.from === 'replay' && Replay.on ? 'replay' : 'play'; if (App.mode === 'play') UI.setMode('play'); last = performance.now();
};
Photo.key = function (code) {
  if (code === 'Escape' || code === 'KeyK') { Photo.close(); return true; }
  if (code === 'Enter' || code === 'Space') { Photo.take(); return true; }
  if (code === 'KeyH') { Photo.hud = !Photo.hud; Photo.el.classList.toggle('mini', !Photo.hud); return true; }
  return false;
};
/* every frame while in photo mode: the free camera, and the frozen world drawn through it */
Photo.frame = function (dt) {
  const K = Keys, sp = (K.ShiftLeft || K.ShiftRight ? 22 : 6) * dt, s = Math.sin(Photo.yaw), c = Math.cos(Photo.yaw);
  let f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), r = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), u = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0);
  const gp = typeof Pad !== 'undefined' && Pad.get ? Pad.get() : null;
  if (gp) { const dz = (v) => (Math.abs(v) > 0.15 ? v : 0); f -= dz(gp.axes[1]); r += dz(gp.axes[0]); Photo.yaw -= dz(gp.axes[2] || 0) * dt * 1.8; Photo.pitch = clamp(Photo.pitch - dz(gp.axes[3] || 0) * dt * 1.4, -1.5, 1.5); const bv = (i) => (gp.buttons[i] ? gp.buttons[i].value : 0); u += bv(7) - bv(6); }
  /* the camera looks down -z: forward is (-sin yaw, -cos yaw), right is (cos yaw, -sin yaw) */
  Photo.x += (-s * f + c * r) * sp; Photo.z += (-c * f - s * r) * sp; Photo.y += u * sp;
  /* stay within reach of the car and above the ground */
  const ox = Photo.x - car.x, oz = Photo.z - car.z, od = Math.hypot(ox, oz), R = 220; if (od > R) { Photo.x = car.x + ox / od * R; Photo.z = car.z + oz / od * R; }
  Photo.y = Math.max(Photo.y, terrainHeight(Photo.x, Photo.z) + 0.25);
  camera.position.set(Photo.x, Photo.y, Photo.z); camera.rotation.set(Photo.pitch, Photo.yaw, 0, 'YXZ'); if (Math.abs(camera.fov - Photo.fov) > 0.01) { camera.fov = Photo.fov; camera.updateProjectionMatrix(); }
  if (App.tod !== Photo.tod) { if (Photo.tod0 == null) Photo.tod0 = App.tod; App.tod = Photo.tod; }
  updateEnvironment(App.tod, car, App.time); Env.update(0);
  const ex = env.exposure; env.exposure = ex * Math.pow(2, Photo.ev);
  Chunks.update(Photo.x, Photo.z, 1); HB.update();
  scene.updateMatrixWorld(); scene.autoUpdate = false; renderFrame({ speed: 0, chroma: 0.0012, damage: 0 }, App.time); scene.autoUpdate = true;
  env.exposure = ex;
  renderer.domElement.style.filter = PH_LOOKS[Photo.look] || '';
  Photo.ov.className = 'phOv ' + Photo.border;
};
/* the picture: the canvas as drawn, with the colour look and the frame baked in */
Photo.take = function () {
  Photo.frame(0); const src = renderer.domElement, w = src.width, h = src.height, cv = mkCanvas(w, h), x = cv.getContext('2d');
  try { x.filter = PH_LOOKS[Photo.look] || 'none'; } catch (e) { /* older browsers: no filter */ } x.drawImage(src, 0, 0); x.filter = 'none';
  if (Photo.border === 'vignette') { const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.55); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.65)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  if (Photo.border === 'letterbox') { const b = Math.round((h - w / 2.39) / 2); if (b > 0) { x.fillStyle = '#000'; x.fillRect(0, 0, w, b); x.fillRect(0, h - b, w, b); } }
  let url = ''; try { url = cv.toDataURL('image/jpeg', 0.93); } catch (e) { UI.toast('Could not save the photo', 'bad'); return; }
  try { const a = document.createElement('a'); a.href = url; a.download = 'island-rush-photo-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.jpg'; a.click(); } catch (e) { /* ignore */ }
  const t = mkCanvas(160, Math.round(160 * h / w)); t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height); Photo.shots.unshift(t.toDataURL('image/jpeg', 0.8)); Photo.shots.length = Math.min(Photo.shots.length, 6);
  Photo.flash(); Snd.beep(1800, 0.04); Photo.ui();
};
Photo.flash = function () { const f = Photo.ov; f.style.transition = 'none'; f.style.background = 'rgba(255,255,255,.85)'; requestAnimationFrame(() => { f.style.transition = 'background .35s'; f.style.background = ''; }); setTimeout(() => { f.style.background = ''; }, 400); };
Photo.ui = function () {
  if (!Photo.el) {
    const st = document.createElement('style');
    st.textContent = '#photo{position:fixed;right:max(14px,env(safe-area-inset-right,0px));top:14px;z-index:40;width:min(300px,86vw);max-height:calc(100vh - 28px);overflow:auto;background:rgba(8,12,20,.86);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:12px;color:#fff;font:500 14px Rajdhani,system-ui,sans-serif}#photo h3{margin:0 0 2px;font-size:18px;letter-spacing:.04em}#photo .hint{color:#9fb0c8;font-size:12px;margin-bottom:8px}' +
      '#photo label{display:flex;justify-content:space-between;margin-top:8px;color:#cfd9e8}#photo input[type=range]{width:100%}#photo .seg{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}#photo .seg button{flex:1 0 auto;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:#fff;border-radius:8px;padding:4px 7px;font:600 13px Rajdhani,system-ui,sans-serif;cursor:pointer}#photo .seg button.on{background:#ffd23a;color:#111;border-color:#ffd23a}' +
      '#photo .go{display:flex;gap:6px;margin-top:12px}#photo .go button{flex:1;padding:9px;border-radius:10px;border:0;font:700 15px Rajdhani,system-ui,sans-serif;cursor:pointer}#photo .go .shoot{background:#ffd23a;color:#111}#photo .go .x{background:rgba(255,255,255,.12);color:#fff}#photo .strip{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}#photo .strip img{width:84px;border-radius:5px}#photo.mini>*:not(.go){display:none}' +
      '.phOv{position:fixed;inset:0;pointer-events:none;z-index:39}.phOv.vignette{background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.65) 100%)}.phOv.letterbox{box-shadow:inset 0 calc((100vh - 100vw / 2.39) / 2) 0 #000,inset 0 calc((100vh - 100vw / 2.39) / -2) 0 #000}body.photoMode #hud,body.photoMode #phBtn,body.photoMode #touch,body.photoMode #duty,body.photoMode #rp{display:none!important}';
    document.head.appendChild(st);
    const e = Photo.el = document.createElement('div'); e.id = 'photo'; e.hidden = true; document.body.appendChild(e);
    const o = Photo.ov = document.createElement('div'); o.className = 'phOv'; o.hidden = true; document.body.appendChild(o);
    e.addEventListener('input', (ev) => { const t = ev.target, k = t.dataset.p; if (!k) return; let v = +t.value; if (k === 'focus') v = Math.round(Math.pow(10, v) * 10) / 10; Photo[k] = v; Photo.vals(); });
    e.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.look) Photo.look = b.dataset.look; else if (b.dataset.frame) Photo.border = b.dataset.frame; else if (b.dataset.go === 'shoot') return Photo.take(); else if (b.dataset.go === 'x') return Photo.close(); Photo.ui(); });
    /* drag to look (not over the panel) */
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', (ev) => { if (App.mode !== 'photo') return; Photo.drag = { x: ev.clientX, y: ev.clientY }; });
    addEventListener('pointermove', (ev) => { if (App.mode !== 'photo' || !Photo.drag) return; Photo.yaw -= (ev.clientX - Photo.drag.x) * 0.004; Photo.pitch = clamp(Photo.pitch - (ev.clientY - Photo.drag.y) * 0.004, -1.5, 1.5); Photo.drag = { x: ev.clientX, y: ev.clientY }; });
    addEventListener('pointerup', () => { Photo.drag = null; });
    cv.addEventListener('wheel', (ev) => { if (App.mode !== 'photo') return; Photo.fov = clamp(Photo.fov * (ev.deltaY > 0 ? 1.06 : 1 / 1.06), 12, 110); Photo.ui(); }, { passive: true });
  }
  const seg = (k, opts, cur) => '<div class="seg">' + opts.map((q) => '<button type="button" data-' + k + '="' + q[0] + '" class="' + (cur === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
  const rng = (k, l, min, max, step, v) => '<label>' + l + '<span data-v="' + k + '"></span></label><input type="range" data-p="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '">';
  Photo.el.innerHTML = '<h3>📷 Photo mode</h3><div class="hint">W A S D move · drag to look · Q / E down / up · wheel zoom · Shift faster · Enter shoots · Esc leaves</div>' +
    rng('fov', 'Field of view', 12, 110, 1, Photo.fov) + rng('focus', 'Focus distance', 0, 2.5, 0.01, Math.log10(Math.max(1, Photo.focus))) + rng('ap', hasPost ? 'Aperture (depth of field)' : 'Aperture (needs Medium graphics or better)', 0, 1, 0.01, Photo.ap) +
    rng('ev', 'Exposure', -2, 2, 0.1, Photo.ev) + rng('tod', 'Time of day', 0, 23.9, 0.1, Photo.tod) +
    '<label>Look</label>' + seg('look', [['none', 'Natural'], ['mono', 'Mono'], ['warm', 'Warm'], ['cool', 'Cool'], ['vintage', 'Vintage'], ['vivid', 'Vivid']], Photo.look) +
    '<label>Frame</label>' + seg('frame', [['none', 'None'], ['letterbox', 'Cinema'], ['vignette', 'Vignette']], Photo.border) +
    '<div class="go"><button type="button" class="shoot" data-go="shoot">Take photo</button><button type="button" class="x" data-go="x">Done</button></div>' +
    (Photo.shots.length ? '<div class="strip">' + Photo.shots.map((u) => '<img alt="" src="' + u + '">').join('') + '</div>' : '');
  Photo.el.hidden = false; Photo.ov.hidden = false; Photo.vals();
};
Photo.vals = function () {
  if (!Photo.el) return; const set = (k, t) => { const s = Photo.el.querySelector('[data-v="' + k + '"]'); if (s) s.textContent = t; };
  set('fov', Math.round(Photo.fov) + '°'); set('focus', Photo.focus < 10 ? Photo.focus.toFixed(1) + ' m' : Math.round(Photo.focus) + ' m'); set('ap', Photo.ap < 0.005 ? 'off' : 'f/' + (1.4 / Math.max(0.05, Photo.ap)).toFixed(1));
  set('ev', (Photo.ev > 0 ? '+' : '') + Photo.ev.toFixed(1) + ' EV'); set('tod', String(Math.floor(Photo.tod)).padStart(2, '0') + ':' + String(Math.floor((Photo.tod % 1) * 60)).padStart(2, '0'));
};

/* ---------- replays ---------- */
const Replay = { on: false, buf: [], t: 0, i: 0, rate: 1, pause: false, cam: 'auto', camT: 0, shot: 'chase', fix: null, el: null, recT: 0, hp: 100, hintT: 0, cy: 0 };
const RP_HZ = 30, RP_LEN = 30;
/* record what was drawn this frame (driving only) */
Replay.rec = function (dt) {
  if (App.mode !== 'play' || Foot.on || Fly.on || Boat.on || Surf.on || !car.body) { Replay.hp = car.health; return; }
  Replay.recT += dt; if (Replay.recT < 1 / RP_HZ) return; Replay.recT = 0;
  const b = car.body, q = b.quaternion, tr = [], mesh = [];
  for (const d of Dyn.list) { const m = d.mesh; if (!m || Math.abs(m.position.x - car.x) > 220 || Math.abs(m.position.z - car.z) > 220) continue; mesh.push(m); tr.push(m.position.x, m.position.y, m.position.z, m.quaternion.x, m.quaternion.y, m.quaternion.z, m.quaternion.w, m.userData.v || 0); }
  Replay.buf.push({ t: App.time, p: [b.position.x, b.position.y, b.position.z, q.x, q.y, q.z, q.w, car.ext ? car.ext.rotation.z : 0, car.speed, car.delta || 0, car.yaw], tr, mesh, id: CUR.id });
  while (Replay.buf.length > RP_HZ * RP_LEN) Replay.buf.shift();
  /* a big hit: say the replay is there */
  if (Replay.hp - car.health > 22 && App.time - Replay.hintT > 20) { Replay.hintT = App.time; setTimeout(() => UI.toast('That looked bad · U to watch the replay', 'info'), 900); }
  Replay.hp = car.health;
};
Replay.can = function () { return App.mode === 'play' && Replay.buf.length > RP_HZ * 2 && !Mi && !Cut.on; };
Replay.open = function () {
  if (!Replay.can()) { UI.toast(Replay.buf.length > RP_HZ * 2 ? 'Not right now' : 'Nothing recorded yet: drive a little first', 'info'); return; }
  if (Replay.buf[Replay.buf.length - 1].id !== CUR.id) { UI.toast('The replay was of another car', 'info'); return; }
  Replay.on = true; Replay.i = 0; Replay.t = 0; Replay.pause = false; Replay.rate = 1; Replay.camT = 0; Replay.fix = null; Replay.shot = 'chase'; Replay.speed0 = car.speed; Replay.delta0 = car.delta;
  App.mode = 'replay'; document.body.classList.add('replayMode'); Replay.ui(); last = performance.now();
};
Replay.close = function () {
  if (!Replay.on) return; Replay.on = false; car.speed = Replay.speed0; car.delta = Replay.delta0;
  for (const d of Dyn.list) if (d.mesh) d.mesh.visible = true;
  if (car.ext) car.ext.rotation.z = 0; document.body.classList.remove('replayMode'); Replay.el.hidden = true; App.mode = 'play'; UI.setMode('play'); last = performance.now();
};
Replay.key = function (code) {
  if (code === 'Escape' || code === 'KeyU') { Replay.close(); return true; }
  if (code === 'Space') { Replay.pause = !Replay.pause; Replay.ui(); return true; }
  if (code === 'ArrowLeft') { Replay.seek(Replay.t - 2); return true; } if (code === 'ArrowRight') { Replay.seek(Replay.t + 2); return true; }
  if (code === 'KeyK') { Photo.open(); return true; }
  const n = { Digit1: 'auto', Digit2: 'chase', Digit3: 'track', Digit4: 'orbit', Digit5: 'heli' }[code]; if (n) { Replay.cam = n; Replay.camT = 0; Replay.fix = null; Replay.ui(); return true; }
  return false;
};
Replay.len = function () { const B = Replay.buf; return B.length > 1 ? B[B.length - 1].t - B[0].t : 0; };
Replay.seek = function (t) { Replay.t = clamp(t, 0, Replay.len()); Replay.fix = null; };
/* the recorded frame at time t, blended with the next */
Replay.at = function (t) {
  const B = Replay.buf, t0 = B[0].t + t; let i = Replay.i; if (B[i] && B[i].t > t0) i = 0; while (i < B.length - 2 && B[i + 1].t <= t0) i++; Replay.i = i;
  const a = B[i], b = B[Math.min(B.length - 1, i + 1)], k = b.t > a.t ? clamp((t0 - a.t) / (b.t - a.t), 0, 1) : 0; return { a, b, k };
};
const _rpQ = new THREE.Quaternion(), _rpQ2 = new THREE.Quaternion(), _rpP = new THREE.Vector3(), _rpT = new THREE.Vector3();
Replay.frame = function (dt) {
  if (!Replay.pause) Replay.t += dt * Replay.rate; const L = Replay.len(); if (Replay.t >= L) { Replay.t = L; Replay.pause = true; Replay.ui(); }
  const { a, b, k } = Replay.at(Replay.t), A = a.p, Bp = b.p, body = car.body;
  body.position.set(lerp(A[0], Bp[0], k), lerp(A[1], Bp[1], k), lerp(A[2], Bp[2], k)); _rpQ.set(A[3], A[4], A[5], A[6]); _rpQ2.set(Bp[3], Bp[4], Bp[5], Bp[6]); body.quaternion.copy(_rpQ).slerp(_rpQ2, k);
  if (car.ext) car.ext.rotation.z = lerp(A[7], Bp[7], k);
  /* traffic: only what was there at the time */
  const seen = new Set(); for (let j = 0; j < a.mesh.length; j++) { const m = a.mesh[j], o = j * 8; if (!m.parent) continue; seen.add(m); m.position.set(a.tr[o], a.tr[o + 1], a.tr[o + 2]); m.quaternion.set(a.tr[o + 3], a.tr[o + 4], a.tr[o + 5], a.tr[o + 6]); m.userData.v = a.tr[o + 7]; }
  for (const d of Dyn.list) if (d.mesh) d.mesh.visible = seen.has(d.mesh);
  /* the wheels turn and steer as they did */
  const sp0 = car.speed, de0 = car.delta; car.speed = Replay.pause ? 0 : lerp(A[8], Bp[8], k) * Replay.rate; car.delta = lerp(A[9], Bp[9], k); updateWheels(dt); car.speed = sp0; car.delta = de0;
  Replay.camera(dt, A[10]);
  updateEnvironment(App.tod, { x: body.position.x, y: body.position.y, z: body.position.z }, App.time); Env.update(0);
  Chunks.update(body.position.x, body.position.z, 1); HB.update();
  scene.updateMatrixWorld(); scene.autoUpdate = false; renderFrame({ speed: 0, chroma: 0.0012, damage: 0 }, App.time); scene.autoUpdate = true;
  if ((Replay.uiT = (Replay.uiT || 0) + dt) > 0.2) { Replay.uiT = 0; Replay.bar(); }
};
/* the director: cut between shots every few seconds on Auto */
Replay.camera = function (dt, yaw) {
  const P = car.body.position; Replay.camT -= dt;
  if (Replay.cam === 'auto' && Replay.camT <= 0) { const opts = ['chase', 'track', 'track', 'orbit', 'heli'].filter((s) => s !== Replay.shot); Replay.shot = opts[(Math.random() * opts.length) | 0]; Replay.camT = 3 + Math.random() * 2.5; Replay.fix = null; }
  const shot = Replay.cam === 'auto' ? Replay.shot : Replay.cam; Replay.cy = Replay.cy + angDiff(Replay.cy, yaw) * Math.min(1, dt * 3);
  let fov = 62;
  if (shot === 'chase') { camera.position.set(P.x - Math.sin(Replay.cy) * 7, P.y + 2.4, P.z - Math.cos(Replay.cy) * 7); _rpT.set(P.x, P.y + 1, P.z); }
  else if (shot === 'track') {   /* a camera by the road ahead; it pans as the car goes by, and moves on when the car is far past it */
    if (!Replay.fix || Math.hypot(Replay.fix.x - P.x, Replay.fix.z - P.z) > 70) { const { b } = Replay.at(Math.min(Replay.len(), Replay.t + 2.2)), side = Math.random() < 0.5 ? -1 : 1, yy = b.p[10]; Replay.fix = { x: b.p[0] + Math.cos(yy) * side * 7, z: b.p[2] - Math.sin(yy) * side * 7 }; Replay.fix.y = terrainHeight(Replay.fix.x, Replay.fix.z) + 1.1; }
    camera.position.set(Replay.fix.x, Math.max(Replay.fix.y, terrainHeight(Replay.fix.x, Replay.fix.z) + 0.6), Replay.fix.z); _rpT.set(P.x, P.y + 0.8, P.z); fov = clamp(30 + Math.hypot(Replay.fix.x - P.x, Replay.fix.z - P.z) * -0.3 + 25, 24, 60);
  } else if (shot === 'orbit') { const a = App.time * 0.0 + (Replay.t * 0.35); camera.position.set(P.x + Math.sin(a) * 9, P.y + 2.2, P.z + Math.cos(a) * 9); _rpT.set(P.x, P.y + 0.8, P.z); }
  else { camera.position.set(P.x - Math.sin(Replay.cy) * 22, P.y + 26, P.z - Math.cos(Replay.cy) * 22); _rpT.set(P.x, P.y, P.z); fov = 50; }
  camera.position.y = Math.max(camera.position.y, terrainHeight(camera.position.x, camera.position.z) + 0.5); camera.lookAt(_rpT);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
};
Replay.ui = function () {
  if (!Replay.el) {
    const st = document.createElement('style'); st.textContent = '#rp{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:40;width:min(720px,94vw);background:rgba(8,12,20,.84);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:8px 12px;color:#fff;font:600 14px Rajdhani,system-ui,sans-serif}#rp .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#rp button{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:#fff;border-radius:8px;padding:5px 9px;font:600 14px Rajdhani,system-ui,sans-serif;cursor:pointer}#rp button.on{background:#ffd23a;color:#111;border-color:#ffd23a}#rp input{flex:1;min-width:120px}#rp .tag{position:fixed;left:18px;top:16px;color:#ff4a4a;font:700 18px Rajdhani,system-ui,sans-serif;letter-spacing:.12em}body.replayMode #hud,body.replayMode #phBtn,body.replayMode #touch,body.replayMode #duty{display:none!important}';
    document.head.appendChild(st); const e = Replay.el = document.createElement('div'); e.id = 'rp'; e.hidden = true; document.body.appendChild(e);
    e.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'play') Replay.pause = !Replay.pause; else if (a === 'x') return Replay.close(); else if (a === 'photo') return Photo.open(); else if (a === 'rate') Replay.rate = +b.dataset.v; else if (a === 'cam') { Replay.cam = b.dataset.v; Replay.camT = 0; Replay.fix = null; } else if (a === 'start') Replay.seek(0);
      Replay.ui(); });
    e.addEventListener('input', (ev) => { if (ev.target.dataset.a === 'seek') { Replay.seek(+ev.target.value / 1000 * Replay.len()); } });
  }
  const B = (a, v, l, on) => '<button type="button" data-a="' + a + '"' + (v != null ? ' data-v="' + v + '"' : '') + ' class="' + (on ? 'on' : '') + '">' + l + '</button>';
  Replay.el.innerHTML = '<div class="tag">● REPLAY</div><div class="row">' + B('start', null, '⏮') + B('play', null, Replay.pause ? '▶' : '⏸') + '<input type="range" data-a="seek" min="0" max="1000" value="0"><span data-a="time"></span></div><div class="row" style="margin-top:6px">' +
    [0.25, 0.5, 1].map((r) => B('rate', r, r === 1 ? '1×' : r === 0.5 ? '½×' : '¼×', Replay.rate === r)).join('') + '<span style="width:8px"></span>' +
    [['auto', 'Auto'], ['chase', 'Chase'], ['track', 'Trackside'], ['orbit', 'Orbit'], ['heli', 'Heli']].map((c) => B('cam', c[0], c[1], Replay.cam === c[0])).join('') + '<span style="flex:1"></span>' + B('photo', null, '📷 Photo') + B('x', null, 'Exit') + '</div>';
  Replay.el.hidden = false; Replay.bar();
};
Replay.bar = function () { if (!Replay.el) return; const s = Replay.el.querySelector('[data-a=seek]'), t = Replay.el.querySelector('[data-a=time]'), L = Replay.len(); if (s && document.activeElement !== s) s.value = String(Math.round(Replay.t / Math.max(0.01, L) * 1000)); if (t) t.textContent = Replay.t.toFixed(1) + ' / ' + L.toFixed(1) + ' s'; };
