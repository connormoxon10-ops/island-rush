/* ================= ONLINE PLAY (part 2: the game side) =================
   Two players, each on their own computer, drive the island together through the relay (server/, part 1).
   - Title screen → Online: enter the group password, then Host (you get a room code to send your friend) or Join (type their code).
     A Cloudflare Turnstile check runs once per connection; its script is only loaded when this panel opens.
   - The password is kept in memory only, never saved to the computer; it is forgotten when the tab closes.
   - Each game sends its own car about 10 times a second (2 when parked) and draws the other player's car from what arrives,
     drawn a moment behind real time and smoothed between updates. Every incoming message is checked: a bad one is ignored.
   - Bumping the other car pushes yours off it; each game looks after its own car.
   - A chip shows the room code and whether your friend is there; Leave ends it. The other car is on both maps.
   Driving only for now: on foot, flying and so on, your car simply waits where you left it. */
const NET = { URL: 'https://island-rush-relay.connormoxon10.workers.dev', SITEKEY: '0x4AAAAAAGlcMgh1z1CygNbz', PROTO: 1, HZ: 10, IDLE_HZ: 2, DELAY: 0.15, R: 2.4, LIM: 30000,
  TS_SRC: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
  WHY: { 4001: 'That room code is already in use: host again for a new one', 4004: 'No game with that code: check it with your friend', 4009: 'That game is already full', 4010: 'The host left the game',
    4029: 'Disconnected: too many messages', 4022: 'Disconnected: the game sent bad messages', 4040: 'The room closed after an hour with nothing happening' } };
const Net = { on: false, ws: null, role: '', code: '', pw: '', peer: false, el: null, chip: null, busy: false, tsId: null, tsWait: null, sendT: 0, clock: 0, buf: [], rem: null, hello: null, bumpT: 0, retry: 0 };

/* ---------- the panel on the title screen ---------- */
const NET_CSS = '#netP{position:fixed;inset:0;z-index:160;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.6)}#netP[hidden]{display:none}' +
  '#netP .card{width:min(420px,92vw);background:#0d141d;border:1px solid rgba(255,255,255,.14);border-top:3px solid #4ad7ff;padding:18px 20px;color:#e8eef5;font:15px/1.4 var(--ui,system-ui)}' +
  '#netP h2{margin:0 0 4px;font:700 22px var(--display,inherit);letter-spacing:.04em}#netP p{margin:4px 0 12px;opacity:.8;font-size:13px}#netP label{display:block;font-size:12px;letter-spacing:.1em;text-transform:uppercase;opacity:.75;margin:10px 0 4px}' +
  '#netP input{width:100%;box-sizing:border-box;background:#05090e;border:1px solid rgba(255,255,255,.2);color:#fff;padding:9px 10px;font:16px var(--ui,system-ui)}#netP .row{display:flex;gap:8px;margin-top:10px}#netP .row input{flex:1}' +
  '#netP .st{min-height:20px;margin-top:12px;font-size:14px}#netP .st.bad{color:#ff8a7a}#netP .st.good{color:#7dffb0}#netP .ts{margin-top:10px;min-height:0}#netP .foot{display:flex;justify-content:flex-end;margin-top:12px}' +
  '#netChip{position:fixed;left:50%;transform:translateX(-50%);top:calc(max(8px,env(safe-area-inset-top,0px)) + 8px);z-index:7;display:flex;gap:10px;align-items:center;background:rgba(6,10,16,.78);border:1px solid rgba(74,215,255,.5);color:#dff6ff;font:600 13px var(--ui,system-ui);padding:5px 6px 5px 12px}#netChip[hidden]{display:none}#netChip b{letter-spacing:.08em}#netChip i{font-style:normal;opacity:.8}' +
  '.netTag{position:fixed;left:0;top:0;z-index:5;pointer-events:none;background:rgba(6,10,16,.72);color:#4ad7ff;border:1px solid rgba(74,215,255,.5);font:700 12px var(--ui,system-ui);letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;white-space:nowrap}.netTag[hidden]{display:none}';
Net.dom = function () {
  if (Net.el) return; const st = document.createElement('style'); st.textContent = NET_CSS; document.head.appendChild(st);
  const p = document.createElement('div'); p.id = 'netP'; p.hidden = true;
  p.innerHTML = '<div class="card" role="dialog" aria-label="Online play"><h2>Online</h2><p>Drive the island with a friend on another computer. You both need the group password.</p>' +
    '<label for="netPw">Group password</label><input id="netPw" type="password" autocomplete="new-password" spellcheck="false" maxlength="200">' +
    '<div class="row"><button class="btn primary" type="button" data-n="host">Host a game</button></div>' +
    '<label for="netCode">Or join with a room code</label><div class="row" style="margin-top:0"><input id="netCode" type="text" autocomplete="off" spellcheck="false" maxlength="12" placeholder="XXXX-XXXX"><button class="btn" type="button" data-n="join">Join</button></div>' +
    '<div class="ts" id="netTs"></div><div class="st" id="netSt" role="status"></div><div class="foot"><button class="btn sm" type="button" data-n="close">Close</button></div></div>';
  document.body.appendChild(p);
  const c = document.createElement('div'); c.id = 'netChip'; c.hidden = true; c.innerHTML = '<span>🌐 <b></b> <i></i></span><button class="btn sm" type="button">Leave</button>'; document.body.appendChild(c);
  Net.el = { root: p, pw: p.querySelector('#netPw'), code: p.querySelector('#netCode'), st: p.querySelector('#netSt'), ts: p.querySelector('#netTs') }; Net.chip = c;
  p.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || Net.busy) return; const n = b.dataset.n; if (n === 'close') Net.close(); else if (n === 'host') Net.go('host'); else if (n === 'join') Net.go('join'); });
  p.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && !Net.busy) Net.go(e.target === Net.el.code ? 'join' : 'host'); if (e.key === 'Escape') Net.close(); });
  c.querySelector('button').addEventListener('click', () => Net.leave('You left the online game'));
};
Net.say = function (t, cls) { if (!Net.el) return; Net.el.st.textContent = t; Net.el.st.className = 'st' + (cls ? ' ' + cls : ''); };
Net.initTitle = function () {
  const b = document.getElementById('btnStart'); if (!b || document.getElementById('btnOnline')) return;
  const o = document.createElement('button'); o.className = 'btn'; o.id = 'btnOnline'; o.type = 'button';
  o.innerHTML = 'Online<small style="display:block;font-size:11px;opacity:.75;font-weight:500">' + (PLAY_MODE === 'story' ? 'Free roam with a friend' : 'Drive with a friend') + '</small>';
  const anchor = document.getElementById('btnStory') || b; anchor.after(o);
  o.onclick = () => {
    if (PLAY_MODE === 'story') { try { writeSave(); localStorage.setItem(MODE_KEY, 'sandbox'); } catch (e) { /* ignore */ } location.hash = 'mode=sandbox&online=1'; location.reload(); return; }   /* online is free roam: switch saves first */
    Net.open();
  };
  if (/(?:^|[#&])online=1/.test(location.hash)) setTimeout(Net.open, 50);
};
Net.open = function () { if (App.mode !== 'title' || Net.on) return; Net.dom(); Net.el.root.hidden = false; Net.say(''); Net.el.pw.value = Net.pw; setTimeout(() => (Net.pw ? Net.el.code : Net.el.pw).focus(), 30); };
Net.close = function () { if (Net.el) Net.el.root.hidden = true; if (window.turnstile && Net.tsId != null) { try { window.turnstile.remove(Net.tsId); } catch (e) { /* ignore */ } Net.tsId = null; } };

/* ---------- the Turnstile check: Cloudflare's script, loaded on first use, a fresh token per connection ---------- */
Net.loadTs = function () {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = NET.TS_SRC; s.async = true; s.onload = () => (window.turnstile ? res(window.turnstile) : rej(new Error('ts'))); s.onerror = () => rej(new Error('ts')); document.head.appendChild(s); });
};
Net.token = async function () {
  const T = await Net.loadTs();
  return new Promise((res, rej) => {
    const done = (fn, v) => { clearTimeout(to); fn(v); }, to = setTimeout(() => rej(new Error('ts-timeout')), 60000);
    if (Net.tsId != null) { try { T.remove(Net.tsId); } catch (e) { /* ignore */ } }
    Net.tsId = T.render(Net.el.ts, { sitekey: NET.SITEKEY, theme: 'dark', callback: (t) => done(res, t), 'error-callback': () => done(rej, new Error('ts')), 'expired-callback': () => done(rej, new Error('ts')) });
  });
};

/* ---------- connecting ---------- */
Net.base = () => window.__netURL || NET.URL;
Net.go = async function (mode) {
  const pw = Net.el.pw.value, code = Net.el.code.value.trim();
  if (!pw) { Net.say('Enter the group password', 'bad'); Net.el.pw.focus(); return; }
  if (mode === 'join' && code.replace(/[^A-Za-z0-9]/g, '').length !== 8) { Net.say('Room codes have 8 letters and numbers, like K7QM-24XP', 'bad'); Net.el.code.focus(); return; }
  Net.busy = true; Net.pw = pw;
  try {
    Net.say('Checking you are human…'); let ts; try { ts = await Net.token(); } catch (e) { Net.say('Couldn\'t verify you\'re human. Try again, or another browser or network', 'bad'); return; }
    Net.say(mode === 'host' ? 'Opening a room…' : 'Joining…');
    const r = await Net.auth({ v: NET.PROTO, pw, ts, mode, code: mode === 'join' ? code : undefined }); if (!r) return;
    await Net.connect(mode, r);
  } finally { Net.busy = false; }
};
Net.auth = async function (body) {
  let res, j = {};
  try { res = await fetch(Net.base() + '/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit' }); } catch (e) {
    try { console.warn('Online: the request to ' + Net.base() + '/auth failed:', e); } catch (x) { /* ignore */ } Net.say('Can\'t reach the online server. It may be resting for the day (until 4 pm Pacific), or you are offline', 'bad'); return null; }
  try { j = await res.json(); } catch (e) { j = {}; }
  if (res.ok && typeof j.ticket === 'string' && typeof j.code === 'string') return j;
  const E = { 'bad-password': 'Wrong password', 'bad-check': 'Couldn\'t verify you\'re human. Try again', blocked: 'Too many wrong tries. Wait ' + Math.ceil((j.retry || 900) / 60) + ' minutes',
    version: 'This game is a different version from the online server. Refresh the page', 'not-set-up': 'Online play isn\'t set up yet', 'check-unavailable': 'Cloudflare\'s check isn\'t answering. Try again soon',
    origin: 'Online play only works from the game\'s website', 'bad-code': 'That room code doesn\'t look right', 'server-error': 'The online server hit a problem. Try again in a minute' };
  if (j.err === 'server-error' && typeof j.detail === 'string') { Net.say(E[j.err] + ' (' + j.detail.slice(0, 160) + ')', 'bad'); return null; }
  Net.say(E[j.err] || (res.status === 429 || res.status >= 500 ? 'The online server is resting for the day (until 4 pm Pacific) or busy. Try later' : 'Couldn\'t connect (' + res.status + ')'), 'bad');
  return null;
};
Net.connect = function (mode, r) {
  return new Promise((resolve) => {
    let ws; try { ws = new WebSocket(Net.base().replace(/^http/, 'ws') + '/ws?t=' + encodeURIComponent(r.ticket)); } catch (e) { Net.say('Couldn\'t connect', 'bad'); resolve(false); return; }
    /* the room accepts every connection and then closes the ones it refuses, with a reason: so a guest is only in once
       the room says the host is there, and a host once the room has not refused it for a moment */
    let opened = false, wait = null;
    const seated = () => {
      if (opened) return; opened = true; clearTimeout(wait); Net.ws = ws; Net.on = true; Net.role = mode; Net.code = r.code; Net.buf = []; Net.clock = 0; Net.sendT = 0;
      Net.sendHello(); Net.close(); Net.chipUpd(); if (App.mode === 'title') App.start();
      UI.toast(mode === 'host' ? 'Room ' + r.code + ': send this code to your friend' : 'Joined room ' + r.code, 'good'); resolve(true);
    };
    ws.onopen = () => { if (mode === 'host') wait = setTimeout(seated, 500); else wait = setTimeout(() => { if (!opened) { try { ws.close(); } catch (e) { /* ignore */ } } }, 8000); };
    ws.onmessage = (e) => { if (!opened) { let m = null; try { m = JSON.parse(e.data); } catch (x) { /* ignore */ } if (mode === 'join' && m && m.t === 'peer' && m.on) { Net.peer = true; seated(); } return; } Net.recv(e.data); };
    ws.onclose = (e) => {
      clearTimeout(wait); if (!opened) { Net.say(NET.WHY[e.code] || 'Couldn\'t connect to the room', 'bad'); resolve(false); return; }
      if (Net.ws !== ws) return; const why = NET.WHY[e.code] || (e.code === 1000 ? '' : 'Lost the connection to the online game');
      Net.end(); if (why) UI.toast(why, 'bad');
      if (App.mode === 'title' && Net.el) { Net.open(); Net.say(why, 'bad'); }
    };
  });
};
Net.leave = function (msg) { if (!Net.on) return; const ws = Net.ws; Net.end(); try { ws.close(1000, 'bye'); } catch (e) { /* ignore */ } if (msg) UI.toast(msg, 'info'); };
Net.end = function () { Net.on = false; Net.role = ''; Net.ws = null; Net.peer = false; Net.buf = []; Net.hello = null; Net.dropRemote(); if (Net.chip) Net.chip.hidden = true; };
Net.chipUpd = function () {
  if (!Net.chip) return; Net.chip.hidden = !Net.on; if (!Net.on) return;
  Net.chip.querySelector('b').textContent = Net.code; Net.chip.querySelector('i').textContent = Net.peer ? '· friend connected' : Net.role === 'host' ? '· waiting for your friend' : '· waiting for the host';
};

/* ---------- messages ---------- */
Net.send = function (o) { const ws = Net.ws; if (!ws || ws.readyState !== 1) return; try { ws.send(JSON.stringify(o)); } catch (e) { /* closing */ } };
Net.sendHello = function () { let paint = 0xffffff; try { const p = PAINTS[curPaint()]; if (typeof p === 'number') paint = p; } catch (e) { /* default */ } Net.send({ t: 'hello', v: NET.PROTO, car: CUR.id, paint }); };
const netR2 = (v) => Math.round(v * 100) / 100;
Net.sendState = function () { const c = car; Net.send({ t: 's', x: netR2(c.x), y: netR2(c.y), z: netR2(c.z), yw: netR2(c.yaw), p: netR2(c.pitch), r: netR2(c.roll), v: netR2(c.speed), st: netR2(clamp(c.delta || 0, -0.6, 0.6)), n: c.nitroUse ? 1 : 0, b: c.brk > 0.25 ? 1 : 0 }); };
/* everything from the other side is checked before it is used */
const netNum = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
Net.recv = function (data) {
  if (typeof data !== 'string' || data.length > 1024) return; let m; try { m = JSON.parse(data); } catch (e) { return; }
  if (!m || typeof m !== 'object') return;
  if (m.t === 'peer') { const was = Net.peer; Net.peer = m.on === true; Net.chipUpd(); if (Net.peer && !was) { UI.toast('Your friend is here', 'good'); Net.sendHello(); } if (!Net.peer && was) { UI.toast('Your friend left', 'info'); Net.dropRemote(); Net.buf = []; Net.hello = null; } return; }
  if (m.t === 'hello') {
    if (m.v !== NET.PROTO) { UI.toast('Your friend\'s game is a different version: both refresh the page', 'bad'); return; }
    const def = typeof m.car === 'string' && CAR_BY_ID[m.car] && !isBike(CAR_BY_ID[m.car]) ? CAR_BY_ID[m.car] : CARS[0], paint = netNum(m.paint, 0, 0xffffff) && Number.isInteger(m.paint) ? m.paint : 0xffffff;
    if (!Net.hello || Net.hello.def !== def || Net.hello.paint !== paint) { Net.hello = { def, paint }; Net.dropRemote(); }
    if (!Net.peer) { Net.peer = true; Net.chipUpd(); }
    return;
  }
  if (m.t === 's') {
    const L = NET.LIM; if (!netNum(m.x, -L, L) || !netNum(m.z, -L, L) || !netNum(m.y, -500, 5000) || !netNum(m.yw, -1e4, 1e4)) return;
    const s = { x: m.x, y: m.y, z: m.z, yw: m.yw, p: netNum(m.p, -4, 4) ? m.p : 0, r: netNum(m.r, -4, 4) ? m.r : 0, v: netNum(m.v, -200, 200) ? m.v : 0, st: netNum(m.st, -1, 1) ? m.st : 0, n: m.n === 1, b: m.b === 1, t: Net.clock };
    Net.buf.push(s); if (Net.buf.length > 40) Net.buf.splice(0, Net.buf.length - 40);
  }
};

/* ---------- the other player's car ---------- */
Net.makeRemote = function () {
  if (Net.rem || !Net.hello) return; const m = buildCarModel(Net.hello.def, Net.hello.paint); m.visible = false; scene.add(m);
  const tag = document.createElement('div'); tag.className = 'netTag'; tag.textContent = Net.role === 'host' ? 'Player 2' : 'Player 1'; tag.hidden = true; document.body.appendChild(tag);
  Net.rem = { mesh: m, tag, c: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, speed: 0, vx: 0, vz: 0 } };
};
Net.dropRemote = function () { if (!Net.rem) return; scene.remove(Net.rem.mesh); Net.rem.tag.remove(); try { disposeCar(Net.rem.mesh); } catch (e) { /* ignore */ } Net.rem = null; };
/* where the other car is now: NET.DELAY behind the newest update, in between the two updates either side */
Net.sample = function () {
  const B = Net.buf; if (!B.length) return null; const rt = Net.clock - NET.DELAY;
  if (rt <= B[0].t) return B[0]; const last = B[B.length - 1]; if (rt >= last.t) return last;
  let i = B.length - 1; while (i > 0 && B[i - 1].t > rt) i--; const a = B[i - 1], b = B[i], k = (rt - a.t) / Math.max(1e-3, b.t - a.t);
  if (Math.hypot(b.x - a.x, b.z - a.z) > 60) return b;   /* a reset or a teleport: jump, don't glide */
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), yw: a.yw + angDiff(a.yw, b.yw) * k, p: lerp(a.p, b.p, k), r: lerp(a.r, b.r, k), v: lerp(a.v, b.v, k), st: lerp(a.st, b.st, k), n: b.n, b: b.b };
};

/* ---------- every frame ---------- */
Net.update = function (dt) {
  if (!Net.on) return; Net.clock += dt;
  /* sending: 10 a second, 2 when parked */
  Net.sendT -= dt; if (Net.sendT <= 0) { Net.sendT = 1 / (Math.abs(car.speed) > 0.3 || car.air ? NET.HZ : NET.IDLE_HZ); Net.sendState(); }
  if (!Net.peer || !Net.hello) { if (Net.rem) { Net.rem.mesh.visible = false; Net.rem.tag.hidden = true; } return; }
  Net.makeRemote(); const s = Net.sample(), R = Net.rem; if (!s || !R) return;
  const c = R.c, px = c.x, pz = c.z; c.x = s.x; c.y = s.y; c.z = s.z; c.yaw = s.yw; c.pitch = s.p; c.roll = s.r; c.speed = s.v;
  if (dt > 0) { c.vx = (c.x - px) / dt; c.vz = (c.z - pz) / dt; }
  const m = R.mesh; m.visible = true; m.position.set(c.x, c.y, c.z); m.rotation.set(-c.pitch, c.yaw, c.roll, 'YXZ'); m.userData.cs = c; m.userData.v = c.speed; m.userData.brake = s.b; m.userData.steer = s.st;
  if (s.n && Math.hypot(c.x - Pl.x, c.z - Pl.z) < 160) { try { nitroFlame(c, Net.hello.def, CARP, dt, null, m); } catch (e) { /* cosmetic */ } }
  Net.bump(dt);
};
/* the name over the other car: a label placed on the screen where the car is (called after the camera has moved) */
const _netV = new THREE.Vector3();
Net.label = function () {
  const R = Net.rem; if (!R) return; const c = R.c, d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z);
  _netV.set(c.x, c.y + (Net.hello.def.top || 1.46) + 1.0, c.z).project(camera);
  const show = Net.on && R.mesh.visible && App.mode === 'play' && _netV.z < 1 && Math.abs(_netV.x) < 1.1 && Math.abs(_netV.y) < 1.1 && d < 900; if (R.tag.hidden === show) R.tag.hidden = !show; if (!show) return;
  R.tag.style.transform = 'translate(' + ((_netV.x + 1) / 2 * innerWidth).toFixed(1) + 'px,' + ((1 - _netV.y) / 2 * innerHeight).toFixed(1) + 'px) translate(-50%,-100%)';
  R.tag.textContent = (Net.role === 'host' ? 'Player 2' : 'Player 1') + (d > 60 ? ' · ' + Math.round(d) + ' m' : '');
};
/* touching cars: push ours off theirs and lose the speed we drove into it with (their game does the same for theirs) */
Net.bump = function (dt) {
  Net.bumpT = Math.max(0, Net.bumpT - dt); if (Foot.on) return;
  const o = Net.rem.c, c = car, dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (d >= NET.R || d < 1e-3 || Math.abs(c.y - o.y) > 2.5) return;
  const nx = dx / d, nz = dz / d, push = NET.R - d; c.x += nx * push; c.z += nz * push;
  const rv = (c.vx - o.vx) * nx + (c.vz - o.vz) * nz;
  if (rv < 0) { const j = -rv * 0.8; c.vx += nx * j; c.vz += nz * j; if (Net.bumpT <= 0 && j > 2) { Net.bumpT = 0.4; try { Snd.crash(Math.min(12, j)); } catch (e) { /* ignore */ } Cam.shake = Math.max(Cam.shake, Math.min(1.2, j * 0.08)); } }
};
/* the other car on the minimap and the full map */
Net.drawMini = function (g) { const R = Net.rem; if (!Net.on || !R || !R.mesh.visible) return; g.fillStyle = '#4ad7ff'; g.strokeStyle = '#05090e'; g.lineWidth = 4; g.beginPath(); g.arc(R.c.x, R.c.z, 14, 0, Math.PI * 2); g.fill(); g.stroke(); };
Net.drawFull = function (g, k) {
  const R = Net.rem; if (!Net.on || !R || !R.mesh.visible) return; const s = FM.toScreen(R.c.x, R.c.z);
  g.save(); g.fillStyle = '#4ad7ff'; g.strokeStyle = '#05090e'; g.lineWidth = 2 * k; g.beginPath(); g.arc(s[0], s[1], 6 * k, 0, Math.PI * 2); g.fill(); g.stroke();
  g.font = '700 ' + Math.round(12 * k) + 'px Rajdhani, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3.5 * k; g.strokeText('FRIEND', s[0], s[1] - 12 * k); g.fillText('FRIEND', s[0], s[1] - 12 * k); g.restore();
};
