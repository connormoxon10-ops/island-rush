/* ================= SPLIT-SCREEN RACING =================
   Two players, one screen, the grand-prix circuit. Start it at the race office: Split screen ▸.
   - Player 1 drives the car you arrived in: W A S D, Space handbrake, left Shift nitro, R back on the track.
   - Player 2 drives a car picked in the lobby: arrow keys, right Ctrl (or /) handbrake, right Shift (or .) nitro, Enter back on the track.
   - A gamepad can take either seat; with two pads plugged in, one each.
   The screen splits top and bottom (side by side on a tall screen). The world is drawn twice a frame, once from each player's chase camera,
   into the two halves of one frame, and the bloom and colour pass then runs over both halves at once. Player 2's car is a race bot
   (07_racers.js) with its AI switched off and the keys driving it instead, so both cars share the same physics, car-to-car contact and
   visuals. AI rivals can join to make it a bigger race. */
const SPLIT = { LAPS: [1, 3, 5], RIV: [0, 2, 4], WAIT: 30, COL: ['#ffc53d', '#4ad7ff'], NAME: ['Player 1', 'Player 2'] };
const Split = { on: false, lobby: false, phase: 'off', hold: false, cfg: { laps: 3, riv: 0, pad: 1 }, pl: [], rv: [], b2: null, cam2: null, t: 0, clock: 0, ct: 0, goAt: 0, greenT: 0,
  fov2: 70, cy: 0, ch: 0, el: null, res: null, v0: 2, endT: 0, padP: [], doneT: 0 };
const _spO = { x: 0, z: 0, yaw: 0, i: 0 }, _spL = { i: 0, t: 0, s: 0, d: 0, l: 0 }, _spV = new THREE.Vector2(), _spSun = new THREE.Vector3(), _spTgt = new THREE.Vector3(), _spSky = new THREE.Vector3(), _spRain = new THREE.Vector3();
const _spIn = { st: 0, th: 0, br: 0, hand: 0, nit: false, analog: false, reset: false, pause: false };

/* the record: how many races, and the head-to-head */
Split.S = function () {
  if (save.split) return save.split;
  let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.split; } catch (e) { r = null; }
  save.split = { races: (r && r.races | 0) || 0, p1: (r && r.p1 | 0) || 0, p2: (r && r.p2 | 0) || 0, best: (r && +r.best) || 0, car2: r && typeof r.car2 === 'string' ? r.car2 : '', car1: r && typeof r.car1 === 'string' ? r.car1 : '' };
  return save.split;
};
/* the cars player 2 can take: every dealership car with four wheels */
Split.cars = function () { const out = []; for (let i = 0; i < BASE_N; i++) if (!isBike(CARS[i])) out.push(CARS[i]); return out; };
/* player 1 also races a stock dealership car, picked in the lobby: none of their upgrades, tuning or own cars, so it is a fair fight */
Split.car1 = function () {
  const L = Split.cars(), id = Split.S().car1, d = id && L.find((c) => c.id === id);
  if (d) return d; return L.indexOf(CUR) >= 0 ? CUR : L[0];
};
Split.car2 = function () {
  const L = Split.cars(), id = Split.S().car2, d = id && L.find((c) => c.id === id);
  if (d) return d; return L.indexOf(CUR) >= 0 ? CUR : L[0];
};
/* which gamepad belongs to which player: two pads, one each; one pad goes to the seat picked in the lobby */
Split.pads = function () { const out = []; let ps = null; try { ps = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { ps = null; } if (ps) for (const p of ps) if (p && p.connected) out.push(p); return out; };
Split.pad = function (who) { const P = Split.pads(); if (P.length >= 2) return P[who] || null; if (P.length === 1) return who === Split.cfg.pad ? P[0] : null; return null; };

/* ---------- the lobby (inside the race office's panel) ---------- */
Split.open = function () { if (App.mode !== 'rlobby') return; Split.lobby = true; Split.paint(); Snd.beep(620, 0.06); };
Split.paint = function () {
  const R = Split.S(), c = Split.cfg, d1 = Split.car1(), d2 = Split.car2(), np = Split.pads().length;
  const seg = (k, opts) => '<div class="rseg" data-k="' + k + '">' + opts.map(([v, l]) => '<button type="button" class="' + (c[k] === v ? 'on' : '') + '" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
  E.rlTitle.textContent = 'Split-screen race'; E.rlCash.textContent = money(save.money); E.rlSub.textContent = 'Two players · one screen'; E.rlPanel.classList.remove('jk');
  E.rlFoot.innerHTML = '<button class="btn" type="button" data-sp="back">◂ Circuit</button><button class="btn primary" type="button" data-sp="start">Start the race</button>';
  E.rlBody.innerHTML = '<p class="rlp">Race a friend on the grand-prix circuit, side by side on one screen. Player 1 gets the top half, player 2 the bottom. Both cars are stock, straight from the dealer: no upgrades, no tuning. Same physics, same contact, no mercy.</p>' +
    '<div class="rlrow"><label>Laps</label>' + seg('laps', SPLIT.LAPS.map((n) => [n, String(n)])) + '</div>' +
    '<div class="rlrow"><label>AI rivals</label>' + seg('riv', SPLIT.RIV.map((n) => [n, n ? String(n) : 'None'])) + '</div>' +
    '<div class="rlrow"><label>P1 car</label><div class="rseg spcar"><button type="button" data-sp="p-" aria-label="Previous car for player 1">◂</button><button type="button" class="on" disabled>' + esc(d1.name) + '</button><button type="button" data-sp="p+" aria-label="Next car for player 1">▸</button></div></div>' +
    '<div class="rlrow"><label>P2 car</label><div class="rseg spcar"><button type="button" data-sp="c-" aria-label="Previous car">◂</button><button type="button" class="on" disabled>' + esc(d2.name) + '</button><button type="button" data-sp="c+" aria-label="Next car">▸</button></div></div>' +
    (np === 1 ? '<div class="rlrow"><label>Gamepad</label>' + seg('pad', [[0, 'Player 1'], [1, 'Player 2']]) + '</div>' : '') +
    '<div class="spkeys"><div style="--pc:' + SPLIT.COL[0] + '"><b>P1 · ' + esc(d1.name) + '</b><span>W A S D to drive</span><span>Space handbrake · left Shift nitro</span><span>R back on the track</span></div>' +
    '<div style="--pc:' + SPLIT.COL[1] + '"><b>P2 · ' + esc(d2.name) + '</b><span>Arrow keys to drive</span><span>right Ctrl or / handbrake · right Shift or . nitro</span><span>Enter back on the track</span></div></div>' +
    '<p class="rlp dim">' + (np >= 2 ? 'Two gamepads found: pad 1 drives player 1, pad 2 player 2.' : np === 1 ? 'One gamepad found: it drives ' + (c.pad ? 'player 2' : 'player 1') + ', the other player uses the keyboard.' : 'Plug in a gamepad or two if you like: triggers for throttle and brake, A handbrake, B nitro.') + '</p>' +
    '<div class="rlrec"><span>Races <b>' + R.races + '</b></span><span>Player 1 wins <b>' + R.p1 + '</b></span><span>Player 2 wins <b>' + R.p2 + '</b></span><span>Best lap <b>' + fmtLap(R.best) + '</b></span></div>';
};
Split.lobbyClick = function (b) {
  const a = b.dataset.sp;
  if (a === 'back') { Split.lobby = false; Race.paint(); Snd.beep(420, 0.05); return; }
  if (a === 'start') { Split.start(); return; }
  if (a === 'p-' || a === 'p+') { const L = Split.cars(), i = L.indexOf(Split.car1()), j = (i + (a === 'p+' ? 1 : -1) + L.length) % L.length; Split.S().car1 = L[j].id; writeSave(); Split.paint(); Snd.beep(560, 0.04); return; }
  if (a === 'c-' || a === 'c+') { const L = Split.cars(), i = L.indexOf(Split.car2()), j = (i + (a === 'c+' ? 1 : -1) + L.length) % L.length; Split.S().car2 = L[j].id; writeSave(); Split.paint(); Snd.beep(560, 0.04); return; }
  if (b.parentNode && b.parentNode.dataset.k && b.dataset.v != null) { Split.cfg[b.parentNode.dataset.k] = +b.dataset.v; Split.paint(); Snd.beep(520, 0.04); }
};
Split.lobbyKey = function (code) { if (code === 'Escape') { Split.lobby = false; Race.paint(); } else if (code === 'Enter') Split.start(); };

/* ---------- the HUD: one panel per half ---------- */
const SPLIT_CSS = '#spHud{position:fixed;inset:0;pointer-events:none;z-index:6;font-family:var(--ui,system-ui)}#spHud[hidden]{display:none}' +
  '#spHud .sph{position:absolute;left:0;right:0;overflow:hidden}#spHud .sph.a{top:0;height:50%}#spHud .sph.b{top:50%;height:50%}' +
  '#spHud.v .sph.a{top:0;bottom:0;left:0;right:50%;height:auto}#spHud.v .sph.b{top:0;bottom:0;left:50%;right:0;height:auto}' +
  '#spHud .spbar{position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;background:#05070b;box-shadow:0 0 0 1px rgba(255,255,255,.12)}#spHud.v .spbar{top:0;bottom:0;left:50%;right:auto;width:4px;height:auto;margin:0 0 0 -2px}' +
  '#spHud .spp{position:absolute;left:max(12px,env(safe-area-inset-left,0px));top:10px;display:flex;gap:12px;align-items:flex-start;background:rgba(6,9,14,.62);border-left:4px solid var(--pc);padding:6px 12px 7px 10px;color:#fff;text-shadow:0 1px 2px #000}' +
  '#spHud .spn{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--pc);font-weight:700}#spHud .spos{font-family:var(--display,inherit);font-size:44px;line-height:.9}#spHud .spos small{font-size:18px;opacity:.75}' +
  '#spHud .spi{display:flex;flex-direction:column;gap:1px;font-size:14px;font-variant-numeric:tabular-nums}#spHud .spi b{font-size:17px}#spHud .spgap{opacity:.85}' +
  '#spHud .spv{position:absolute;right:max(14px,env(safe-area-inset-right,0px));bottom:10px;text-align:right;color:#fff;text-shadow:0 1px 3px #000;font-variant-numeric:tabular-nums}#spHud .spv b{font-family:var(--display,inherit);font-size:40px;line-height:1}#spHud .spv small{font-size:13px;opacity:.75;margin-left:4px}' +
  '#spHud .spnit{width:130px;height:6px;background:rgba(255,255,255,.18);margin-top:4px;margin-left:auto}#spHud .spnit i{display:block;height:100%;background:linear-gradient(90deg,#3fa9ff,#a3f0ff);width:50%}' +
  '#spHud .spm{position:absolute;left:0;right:0;top:40%;transform:translateY(-50%);text-align:center;font-family:var(--display,inherit);font-size:min(46px,9vh);color:#fff;text-shadow:0 3px 14px rgba(0,0,0,.8);letter-spacing:.04em}#spHud .spm.go{color:#4dff88;font-size:min(72px,14vh)}#spHud .spm.warn{color:#ff5d5d;font-size:min(36px,7vh)}#spHud .spm.fin{color:var(--pc)}#spHud .spm small{display:block;font-size:18px;font-family:var(--ui,system-ui);opacity:.85}' +
  '#spHud.res .spm,#spHud.res .spq{display:none}#spHud.v .spq{right:auto;left:50%;top:auto;bottom:64px;transform:translateX(-50%)}#spHud .spq{position:absolute;right:max(12px,env(safe-area-inset-right,0px));top:10px;pointer-events:auto}' +
  'body.split #phBtn,body.split #vit,body.split #minibox,body.split #info,body.split #speedo,body.split #mp,body.split #tr,body.split #btns,body.split #fhud,body.split #touch{display:none!important}' +
  '.spkeys{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}.spkeys div{border-left:3px solid var(--pc);background:rgba(255,255,255,.04);padding:6px 9px;display:flex;flex-direction:column;gap:2px;font-size:13px}.spkeys b{color:var(--pc);font-size:14px}.spkeys span{opacity:.85}' +
  '.rseg.spcar button[disabled]{opacity:1;min-width:150px}@media (max-width:700px){.spkeys{grid-template-columns:1fr}#spHud .spos{font-size:32px}#spHud .spv b{font-size:28px}#spHud .spm{font-size:38px}}';
Split.dom = function () {
  if (Split.el) return; const st = document.createElement('style'); st.textContent = SPLIT_CSS; document.head.appendChild(st);
  const h = document.createElement('div'); h.id = 'spHud'; h.hidden = true;
  const half = (k, i) => '<div class="sph ' + k + '" style="--pc:' + SPLIT.COL[i] + '"><div class="spp"><div><div class="spn">' + SPLIT.NAME[i] + '</div><div class="spos">–</div></div><div class="spi"><b class="splap">Lap 1/3</b><span class="sptime">0:00.00</span><span class="spbest">Best –</span><span class="spgap"></span></div></div>' +
    '<div class="spv"><b>0</b><small>km/h</small><div class="spnit"><i></i></div></div><div class="spm"></div></div>';
  h.innerHTML = half('a', 0) + half('b', 1) + '<div class="spbar"></div><div class="spq"><button class="btn sm" type="button" data-sp="quit">✕ Quit</button></div>';
  document.body.appendChild(h);
  const grab = (s) => ({ root: s, pos: s.querySelector('.spos'), lap: s.querySelector('.splap'), time: s.querySelector('.sptime'), best: s.querySelector('.spbest'), gap: s.querySelector('.spgap'), spd: s.querySelector('.spv b'), unit: s.querySelector('.spv small'), nit: s.querySelector('.spnit i'), msg: s.querySelector('.spm'), _m: '' });
  Split.el = { root: h, half: [grab(h.querySelector('.sph.a')), grab(h.querySelector('.sph.b'))] };
  h.querySelector('[data-sp=quit]').addEventListener('click', () => { if (Split.on) Split.end(true); });
  E.rres.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !b.dataset.sp) return; if (b.dataset.sp === 'again') Split.end(false, true); else if (b.dataset.sp === 'done') Split.end(false); });
};
Split.say = function (i, txt, cls) { const H = Split.el.half[i], k = txt + '|' + (cls || ''); if (H._m === k) return; H._m = k; H.msg.innerHTML = txt; H.msg.className = 'spm' + (cls ? ' ' + cls : ''); };

/* ---------- starting ---------- */
Split.start = function () {
  if (Split.on || (App.mode !== 'rlobby' && !Split.again)) return; Split.again = false; Split.lobby = false;
  Split.dom(); const cfg = Split.cfg, N = cfg.laps, D = RACE_DIFF[0];
  Bots.clear(); Split.rv = [];
  /* player 2: a bot with the AI switched off */
  /* player 1 swaps into a stock car for the race; their own car, health and upgrades come back when it ends */
  const def1 = Split.car1(); Split.mine = { id: save.car, hp: car.health }; tune.stock = true; applyCar(def1.id, true); save.car = Split.mine.id;
  const def2 = Split.car2(), p1hex = PAINTS[curPaint(def1.id)] != null ? PAINTS[curPaint(def1.id)] : PAINTS[0], hexes = PAINTS.filter((h) => h !== p1hex);
  const b2 = Bots.make(def2, hexes[1 % hexes.length], SPLIT.NAME[1], 1, 90);
  scene.remove(b2.mesh); disposeCar(b2.mesh); b2.mesh = buildCarModel(def2, b2.hex); scene.add(b2.mesh);   /* full detail: it is right in front of player 2's camera */
  b2.ctl = Split.drive; b2.human = true; Split.b2 = b2;
  /* the grid: the two players on the front row, any rivals behind */
  Track.slot(0, _spO); const o1 = Object.assign({}, _spO);
  Track.slot(1, _spO); Bots.place(b2, _spO); b2.slot = 1; Bots.list.push(b2);
  const rank = CUR.stolen ? CUR.rank : Math.max(0, CARS.indexOf(CUR)), pr = Math.max(0, RACE_ORDER.indexOf(clamp(rank, 0, BASE_N - 1)));
  for (let k = 0; k < cfg.riv; k++) {
    const def = CARS[RACE_ORDER[clamp(pr - D.off[k % D.off.length], 0, RACE_ORDER.length - 1)]], hex = hexes[(k + 3) % hexes.length];
    const b = Bots.make(def, hex, RACE_NAMES[k % RACE_NAMES.length], clamp(D.sk + (Math.random() - 0.5) * 0.03, 0.7, 1), k); Bots.tier(b, D);
    Track.slot(2 + k, _spO); Bots.place(b, _spO); b.slot = 2 + k; Bots.list.push(b);
    Split.rv.push({ name: b.name, bot: b, c: b.c, prog: b.prog, k: -1, cross: [], laps: [], best: 0, fin: false, tFin: 0, pos: 0, col: '#' + hex.toString(16).padStart(6, '0') });
  }
  loadAround(o1.x, o1.z, 14); spawnAt(o1.x, o1.z, o1.yaw); car.nitro = tune.nitroMax; car.health = 100;
  Track.locate(car.x, car.z, o1.i, _spL);
  const mk = (i, c, b) => ({ i, name: SPLIT.NAME[i], c, bot: b || null, idx: _spL.i, sPrev: _spL.s, prog: _spL.s > Track.L / 2 ? _spL.s - Track.L : _spL.s, k: -1, cross: [], laps: [], best: 0, fin: false, tFin: 0, pos: 0, wrongT: 0, offT: 0, l: 0, col: SPLIT.COL[i] });
  const p1 = mk(0, car); Track.locate(b2.c.x, b2.c.z, b2.idx, _spL); const p2 = mk(1, b2.c, b2); b2.prog = p2.prog;
  Split.pl = [p1, p2];
  /* the second camera */
  if (!Split.cam2) Split.cam2 = new THREE.PerspectiveCamera(70, 2, camera.near, camera.far);
  Split.cy = b2.c.yaw; Split.ch = b2.c.y + 2.1; Split.fov2 = save.set.fov || 70;
  Split.v0 = Cam.view; Cam.view = 2; Cam.chaseYaw = car.yaw;   /* a chase view for player 1 too: from the cockpit player 2 would see an empty seat driving round */
  Bots.on = true; Bots.go = false; Bots.time = 0;
  Split.on = true; Split.phase = 'grid'; Split.hold = true; Split.t = 0; Split.ct = 0; Split.clock = 0; Split.greenT = 0; Split.res = null; Split.endT = 0; Split.doneT = 0; Split.N = N;
  Split.goAt = 0.9 + 5 * 0.8 + 0.5 + Math.random() * 0.8; Split.padP = [[], []];
  for (const k in Keys) Keys[k] = false;
  document.body.classList.add('split'); if (App.mode === 'rlobby') UI.setMode('play');
  Split.el.root.hidden = false; Split.el.root.classList.remove('res'); Split.el.root.classList.toggle('v', innerWidth < innerHeight * 0.9); E.rres.hidden = true;
  for (const H of Split.el.half) H._m = '';
  Track.setLights(0, false); UI.banner('SPLIT SCREEN', Track.name + ' · ' + N + (N === 1 ? ' lap' : ' laps'));
  const S = Split.S(); S.races++; writeSave();
};
Split.again = false;

/* ---------- player 2's controls: keys, or a gamepad ---------- */
Split.in2 = function () {
  const K = Keys, o = _spIn;
  o.st = (K.ArrowLeft ? 1 : 0) - (K.ArrowRight ? 1 : 0); o.th = K.ArrowUp ? 1 : 0; o.br = K.ArrowDown ? 1 : 0;
  o.hand = (K.ControlRight || K.Slash || K.Numpad0) ? 1 : 0; o.nit = !!(K.ShiftRight || K.Period || K.NumpadDecimal); o.analog = false; o.reset = false; o.pause = false;
  const gp = Split.pad(1);
  if (gp) {
    const ax = Math.abs(gp.axes[0]) > 0.1 ? gp.axes[0] : 0; if (ax) { o.st = -ax; o.analog = true; }
    const bv = (i) => (gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0), P = Split.padP[1];
    o.th = Math.max(o.th, bv(7)); o.br = Math.max(o.br, bv(6)); o.hand = Math.max(o.hand, bv(0)); o.nit = o.nit || bv(1) > 0.5 || bv(5) > 0.5;
    const r = bv(13) > 0.5, p = bv(9) > 0.5; o.reset = r && !P[13]; o.pause = p && !P[9]; P[13] = r; P[9] = p;   /* D-pad down: back on the track; Start: pause */
  }
  return o;
};
/* Bots.update calls this for player 2's car in place of the AI */
Split.drive = function (b, dt) {
  const c = b.c, I = Split.in2(); let st = I.st, th = I.th, br = I.br, hand = I.hand, nit = I.nit;
  if (I.reset && Split.on && !Split.hold) Split.reset(1);
  if (I.pause && App.mode === 'play') onKey('Escape');
  if (Split.hold) { th = 0; br = 1; hand = 1; nit = false; st = 0; }
  const spd = Math.abs(c.speed), rate = I.analog ? 5 : lerp(3.4, 1.7, clamp(spd / 40, 0, 1)) * (Math.sign(st) !== Math.sign(c.steer) && c.steer !== 0 ? 1.7 : 1) * (st === 0 ? 1.5 : 1);
  c.steerIn = clamp(st, -1, 1); c.steer = approach(c.steer, c.steerIn, rate * dt);
  c.thr = approach(c.thr, th, (th > c.thr ? 5 : 9) * dt); c.brk = approach(c.brk, br, (br > c.brk ? 7 : 12) * dt);
  c.hand = hand; c.nit = nit && c.nitro > 1;
  b.go = true;
};

/* ---------- back on the track: R for player 1, Enter for player 2 (or by itself when a car is lost off the circuit) ---------- */
Split.reset = function (i) {
  const p = Split.pl[i]; if (!p) return; const c = p.c, o = Split.pl[1 - i].c;
  let j = Track.nearestIdx(c.x, c.z), s = Track.cum[j], side = 0;
  if (Math.hypot(o.x - Track.px[j], o.z - Track.pz[j]) < 7) side = 3.2;   /* the other player is sitting right there: drop in beside them */
  Track.at(s, side, _spO);
  c.x = _spO.x; c.z = _spO.z; c.yaw = _spO.yaw; c.vx = Math.sin(c.yaw) * 4; c.vz = Math.cos(c.yaw) * 4; c.w = 0; c.speed = 4; c.pitch = c.roll = 0; c.steer = 0; c.air = false; c.rev = false; c.gear = 1;
  groundAt(c.x, c.z, _gsF); c.y = _gsF.h; c.vy = c.vyPrev = 0;
  Track.locate(c.x, c.z, j, _spL); p.idx = _spL.i; p.sPrev = _spL.s; p.wrongT = 0; p.offT = 0;
  if (p.bot) { p.bot.idx = _spL.i; p.bot.sPrev = _spL.s; } else Cam.chaseYaw = c.yaw;
  if (p.bot) Split.cy = c.yaw;
  Split.say(i, 'BACK ON TRACK', ''); Split.el.half[i].msgT = 1.2; Snd.beep(520, 0.05);
};

/* ---------- every frame ---------- */
Split.update = function (dt) {
  if (!Split.on) return;
  const L = Track.L, N = Split.N, pl = Split.pl;
  Split.t += dt;
  if (Split.phase === 'grid') { Split.ct += dt; if (Split.ct > 1.4) { Split.phase = 'count'; Split.ct = 0; } }
  else if (Split.phase === 'count') {
    Split.ct += dt; const lit = clamp(Math.floor((Split.ct - 0.9) / 0.8) + 1, 0, 5); if (lit !== Track.lit) { Track.setLights(lit, false); if (lit > 0) Snd.beep(420 + lit * 40, 0.09); }
    if (Split.ct >= Split.goAt) { Split.phase = 'run'; Split.hold = false; Bots.go = true; Split.clock = 0; Track.setLights(0, true); Snd.beep(900, 0.35); Split.greenT = 1.3; }
  } else if (Split.greenT > 0) { Split.greenT -= dt; if (Split.greenT <= 0) Track.setLights(0, false); }
  if (Split.phase === 'run') Split.clock += dt;
  const live = Split.phase === 'run';
  /* progress: the two players by their own tracking, the rivals from their AI */
  for (const p of pl) {
    const c = p.c; Track.locate(c.x, c.z, p.idx, _spL); let ds = _spL.s - p.sPrev; if (ds < -L / 2) ds += L; else if (ds > L / 2) ds -= L;
    p.sPrev = _spL.s; p.idx = _spL.i; p.prog += ds; p.l = _spL.l; if (p.bot) { p.bot.prog = p.prog; p.bot.idx = p.idx; p.bot.sPrev = p.sPrev; p.bot.l = p.l; }
    /* lost: off the far side of a wall, or driving the wrong way */
    const along = Math.sin(c.yaw) * Track.ltx[p.idx] + Math.cos(c.yaw) * Track.ltz[p.idx];
    p.wrongT = live && !p.fin && along < -0.3 && Math.abs(c.speed) > 3 ? p.wrongT + dt : 0;
    p.offT = live && Math.abs(p.l) > TRK.WALL + 2 ? p.offT + dt : 0; if (p.offT > 1.5) Split.reset(p.i);
  }
  for (const e of Split.rv) e.prog = e.bot.prog;
  const all = pl.concat(Split.rv);
  for (const e of all) {
    while (live && e.k < N && e.prog >= (e.k + 1) * L) {
      e.k++; e.cross[e.k] = Split.clock;
      if (e.k >= 1) {
        const lt = e.cross[e.k] - e.cross[e.k - 1], was = e.best; e.laps.push(lt); if (!e.best || lt < e.best) e.best = lt;
        if (!e.bot || e.bot.human) { if (e.k < N) { Split.say(e.i, 'LAP ' + (e.k + 1) + (e.k + 1 === N ? ' · FINAL' : '') + '<small>' + fmtLap(lt) + (!was || lt <= was ? ' · best' : '') + '</small>', ''); Split.el.half[e.i].msgT = 2; } }
      }
      if (e.k >= N) { e.fin = true; e.tFin = Split.clock; if (e.bot) e.bot.fin = true; if (e.i != null) Split.finished(e); }
    }
  }
  /* places: finishers by time, then everyone else by distance */
  all.sort((a, b) => (a.fin && b.fin) ? a.tFin - b.tFin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog);
  for (let k = 0; k < all.length; k++) all[k].pos = k + 1;
  /* the end: both players home, or the second one too slow to get there */
  const [p1, p2] = pl;
  if (live && (p1.fin || p2.fin) && !(p1.fin && p2.fin)) { Split.endT += dt; if (Split.endT > SPLIT.WAIT) { for (const p of pl) if (!p.fin) p.dnf = true; Split.phase = 'done'; Split.doneT = 0; } }
  if (live && p1.fin && p2.fin) { Split.phase = 'done'; Split.doneT = 0; }
  if (Split.phase === 'done') { Split.doneT += dt; Split.hold = Split.doneT > 1.2; if (Split.doneT > 2.2 && !Split.res) Split.results(); }
  Split.camera(dt); Split.hud(dt);
};
Split.finished = function (p) {
  const S = Split.S(); if (p.best && (!S.best || p.best < S.best)) S.best = p.best;
  const first = !Split.pl[1 - p.i].fin, place = Split.pl.concat(Split.rv).filter((e) => e.fin).length;
  Split.say(p.i, (first ? 'WINNER' : 'FINISHED') + '<small>' + spOrd(place) + ' · ' + fmtLap(p.tFin) + '</small>', 'fin'); Snd.beep(first ? 880 : 660, 0.3);
};
const spOrd = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');

/* ---------- player 2's chase camera (the same rig as player 1's third-person view) ---------- */
Split.camera = function (dt) {
  const b = Split.b2, cam = Split.cam2; if (!b || !cam) return;
  const c = b.c, d = b.def, spd = Math.abs(c.speed), top = d.top || 1.46, hl = d.hl || 2.15;
  const drift = (c.slip > 0.2 && c.speed > 4) ? angDiff(c.yaw, Math.atan2(c.vx, c.vz)) * 0.5 : 0, back = !!Keys.Backslash || !!(Split.pad(1) && Split.pad(1).buttons[4] && Split.pad(1).buttons[4].pressed);
  Split.cy += angDiff(Split.cy, c.yaw + drift) * Math.min(1, dt * 4);
  const cy = Split.cy + (back ? Math.PI : 0), dist = 6.2 + (hl - 2.15) * 0.9 + spd * 0.03;
  const wantH = c.y + 2.1 + (top - 1.46) * 0.8 + spd * 0.008 + c.sY;
  if (Math.abs(Split.ch - wantH) > 6) Split.ch = wantH; Split.ch += (wantH - Split.ch) * Math.min(1, dt * 7);
  const px = c.x - Math.sin(cy) * dist, pz = c.z - Math.cos(cy) * dist, camY = Math.max(Split.ch, Math.max(terrainHeight(px, pz), 0.2) + 0.9, c.y + 1.0);
  cam.position.set(px, camY, pz); const ahead = back ? 0 : 4.5;
  cam.lookAt(c.x + Math.sin(c.yaw) * ahead, c.y + 1.2 + (top - 1.46) * 0.5, c.z + Math.cos(c.yaw) * ahead); cam.rotation.z += c.roll * 0.15;
  const want = (save.set.fov || 70) + clamp(spd * 0.1, 0, 10) + (c.nitroUse ? 7 : 0);
  Split.fov2 += (want - Split.fov2) * Math.min(1, dt * 4); cam.updateMatrixWorld();
};

/* ---------- drawing both halves (called from renderFrame in 05_sky.js) ---------- */
/* one view: the camera's projection reshaped for its half (the same horizontal field of view as the full screen, a little taller), then drawn into that rectangle */
Split.view = function (rt, r, cam, fov, wide) {
  cam.aspect = r[2] / Math.max(1, r[3]); cam.fov = wide ? 2 * Math.atan(Math.tan(fov * DEG / 2) * 0.56) / DEG : fov; cam.updateProjectionMatrix();
  if (rt) { rt.viewport.set(r[0], r[1], r[2], r[3]); rt.scissor.set(r[0], r[1], r[2], r[3]); rt.scissorTest = true; renderer.setRenderTarget(rt); }
  else { renderer.setRenderTarget(null); renderer.setViewport(r[0], r[1], r[2], r[3]); renderer.setScissor(r[0], r[1], r[2], r[3]); renderer.setScissorTest(true); }
  renderer.render(scene, cam);
};
/* the sky dome, the sun's shadow box and the rain all follow the camera: move them to player 2 for the second pass */
Split.follow = function (cam, c) {
  Sky.mesh.position.copy(cam.position); Sky.mesh.updateMatrixWorld();
  if (c) {
    const sx = Math.round(c.x * 2) / 2, sz = Math.round(c.z * 2) / 2;
    L.sun.position.set(sx + env.sunDir.x * 350, c.y + env.sunDir.y * 350, sz + env.sunDir.z * 350); L.sun.target.position.set(sx, c.y, sz);
    L.sun.updateMatrixWorld(); L.sun.target.updateMatrixWorld();
  }
  for (const o of [Weather.rain, Weather.snow, Weather.dust]) if (o && o.visible && o.material.uniforms.uCam) o.material.uniforms.uCam.value.copy(cam.position);
};
Split.draw = function (rt) {
  const cam2 = Split.cam2; if (!cam2 || !Split.b2) return false;
  let W, H; if (rt) { W = rt.width; H = rt.height; } else { renderer.getSize(_spV); W = _spV.x; H = _spV.y; }
  const wide = W >= H * 0.9; let r1, r2;
  if (wide) { const h2 = H >> 1; r1 = [0, h2, W, H - h2]; r2 = [0, 0, W, h2]; } else { const w2 = W >> 1; r1 = [0, 0, w2, H]; r2 = [w2, 0, W - w2, H]; }
  const f0 = camera.fov, a0 = camera.aspect;
  _spSun.copy(L.sun.position); _spTgt.copy(L.sun.target.position); _spSky.copy(Sky.mesh.position);
  try {
    Split.view(rt, r1, camera, f0, wide);
    Split.follow(cam2, Split.b2.c);
    Split.view(rt, r2, cam2, Split.fov2, wide);
  } finally {
    camera.fov = f0; camera.aspect = a0; camera.updateProjectionMatrix();
    L.sun.position.copy(_spSun); L.sun.target.position.copy(_spTgt); L.sun.updateMatrixWorld(); L.sun.target.updateMatrixWorld();
    Sky.mesh.position.copy(_spSky); Sky.mesh.updateMatrixWorld();
    for (const o of [Weather.rain, Weather.snow, Weather.dust]) if (o && o.visible && o.material.uniforms.uCam) o.material.uniforms.uCam.value.copy(camera.position);
    if (rt) { rt.viewport.set(0, 0, W, H); rt.scissor.set(0, 0, W, H); rt.scissorTest = false; }
    else { renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.setScissorTest(false); }
  }
  return true;
};

/* ---------- the two HUD panels ---------- */
Split.hud = function (dt) {
  const el = Split.el; if (!el) return; Split.hudT = (Split.hudT || 0) - dt; const slow = Split.hudT <= 0; if (slow) Split.hudT = 0.08;
  const pl = Split.pl, N = Split.N, mph = save.set.units === 'mph', all = 1 + 1 + Split.rv.length;
  for (let i = 0; i < 2; i++) {
    const p = pl[i], H = el.half[i], o = pl[1 - i], c = p.c;
    if (slow) {
      H.pos.innerHTML = p.pos + '<small>/' + all + '</small>';
      H.lap.textContent = p.fin ? 'Finished' : 'Lap ' + clamp(p.k + 1, 1, N) + '/' + N;
      H.time.textContent = (p.fin ? p.tFin : Split.clock) > 0 ? fmtLap(p.fin ? p.tFin : Split.clock) : '0:00.00';
      H.best.textContent = 'Best ' + fmtLap(p.best);
      const g = p.prog - o.prog; H.gap.textContent = p.fin || o.fin || Split.phase !== 'run' ? '' : (g >= 0 ? '▲ ' : '▼ ') + Math.round(Math.abs(g)) + ' m ' + (g >= 0 ? 'ahead of ' : 'behind ') + 'P' + (o.i + 1);
      H.spd.textContent = Math.round(Math.abs(c.speed) * (mph ? 2.237 : 3.6)); H.unit.textContent = mph ? 'mph' : 'km/h';
      H.nit.style.width = clamp(c.nitro / (i === 0 ? tune.nitroMax || 100 : 100), 0, 1) * 100 + '%';
    }
    /* the big message in the middle of each half */
    H.msgT = Math.max(0, (H.msgT || 0) - dt);
    if (Split.phase === 'grid' || Split.phase === 'count') Split.say(i, Track.lit >= 5 ? 'LIGHTS…' : Track.lit > 0 ? String(6 - Track.lit) : 'GET READY', '');
    else if (Split.greenT > 0) Split.say(i, 'GO!', 'go');
    else if (p.fin) { /* keeps its finish line */ }
    else if (p.wrongT > 1.2) Split.say(i, 'WRONG WAY', 'warn');
    else if (o.fin && Split.endT > 0) Split.say(i, Math.ceil(SPLIT.WAIT - Split.endT) + ' s to finish', 'warn');
    else if (H.msgT <= 0) Split.say(i, '', '');
  }
};

/* ---------- results ---------- */
Split.results = function () {
  const [p1, p2] = Split.pl, S = Split.S();
  let w = -1; if (p1.fin && (!p2.fin || p1.tFin < p2.tFin)) w = 0; else if (p2.fin && (!p1.fin || p2.tFin < p1.tFin)) w = 1;
  if (w === 0) S.p1++; else if (w === 1) S.p2++; writeSave();
  Split.res = { w };
  const all = Split.pl.concat(Split.rv).slice().sort((a, b) => a.pos - b.pos);
  const rows = all.map((e) => '<tr' + (e.i != null ? ' class="me"' : '') + '><td>' + e.pos + '</td><td><span style="color:' + e.col + '">●</span> ' + esc(e.name) + '</td><td>' + (e.fin ? fmtLap(e.tFin) : e.dnf ? 'DNF' : '–') + '</td><td>' + fmtLap(e.best) + '</td></tr>').join('');
  const head = w < 0 ? 'NOBODY FINISHED' : SPLIT.NAME[w].toUpperCase() + ' WINS';
  const margin = p1.fin && p2.fin ? Math.abs(p1.tFin - p2.tFin) : 0;
  E.rres.innerHTML = '<div id="rresP" class="cham" style="border-top-color:' + (w >= 0 ? SPLIT.COL[w] : '#888') + '"><h2 class="ok">' + head + '</h2><table><thead><tr><th></th><th>Driver</th><th>Time</th><th>Best lap</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<div class="rw">' + (margin > 0 ? 'by ' + margin.toFixed(2) + ' s' : w >= 0 ? 'the other car never made it' : '') + '<small> · head to head ' + S.p1 + ' – ' + S.p2 + '</small></div>' +
    '<div class="racts"><button class="btn" type="button" data-sp="done">Done</button><button class="btn primary" type="button" data-sp="again">Rematch</button></div></div>';
  E.rres.hidden = false; Split.el.root.classList.add('res'); Snd.beep(w >= 0 ? 760 : 380, 0.25);
};

/* ---------- leaving ---------- */
Split.end = function (quit, again) {
  if (!Split.on) return;
  Bots.clear(); Split.on = false; Split.phase = 'off'; Split.hold = false; Split.b2 = null; Split.pl = []; Split.rv = []; Split.res = null;
  Cam.view = Split.v0; document.body.classList.remove('split'); if (Split.el) Split.el.root.hidden = true; E.rres.hidden = true; Track.setLights(0, false);
  tune.stock = false; if (Split.mine) { applyCar(Split.mine.id, true); save.car = Split.mine.id; }
  const x = Track.s.cx + TRK.OFFICE[0], z = Track.s.cz + TRK.OFFICE[1] - 16; loadAround(x, z, 12); spawnAt(x, z, Math.PI);
  if (Split.mine) { car.health = Split.mine.hp; Split.mine = null; }
  if (quit) UI.toast('Split-screen race abandoned', 'bad');
  if (again) { Split.again = true; Split.start(); }
};
/* keys while racing: R and Enter put a car back on the track; everything that would take player 1 out of the car or the chase view is off */
Split.key = function (code) {
  if (!Split.on) return false;
  if (code === 'KeyR') { if (!Split.hold) Split.reset(0); return true; }
  if (code === 'Enter' || code === 'NumpadEnter') { if (Split.res) Split.end(false, true); else if (!Split.hold) Split.reset(1); return true; }
  if (/^(KeyE|KeyF|KeyG|KeyQ|KeyH|KeyC|KeyK|KeyU|KeyT|Digit\d)$/.test(code)) return true;
  return false;
};
Split.S();   /* read the record in now, so a save written before the lobby is ever opened keeps it */
