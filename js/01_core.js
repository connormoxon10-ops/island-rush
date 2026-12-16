/* ================= CORE UTILS ================= */
const TAU = Math.PI * 2, DEG = Math.PI / 180, G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const $ = (id) => document.getElementById(id);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ihash(a, b, c) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c | 0) + 1013, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }

const PERM = new Uint8Array(512);
(function () { const r = mulberry32(90210); const p = []; for (let i = 0; i < 256; i++) p.push(i); for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; })();
const GX = [1, -1, 1, -1, 1, -1, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1, -1];
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const X = xi & 255, Y = yi & 255;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = PERM[PERM[X] + Y] & 7, b = PERM[PERM[X + 1] + Y] & 7, c = PERM[PERM[X] + Y + 1] & 7, d = PERM[PERM[X + 1] + Y + 1] & 7;
  const n00 = GX[a] * xf + GY[a] * yf, n10 = GX[b] * (xf - 1) + GY[b] * yf, n01 = GX[c] * xf + GY[c] * (yf - 1), n11 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
  const x1 = n00 + (n10 - n00) * u, x2 = n01 + (n11 - n01) * u;
  return x1 + (x2 - x1) * v;
}
function fbm(x, y, o) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }

const lc = (hex) => new THREE.Color(hex).convertSRGBToLinear();

/* ================= SAVE ================= */
/* two games in one browser, each with its own save: the sandbox (free roam, the original save) and Story Mode. Which one this page is playing was
   chosen on the title screen (switching reloads the page into the other one); the settings are shared between them */
const MODE_KEY = 'island-rush-mode', SANDBOX_KEY = 'island-rush-v1', STORY_KEY = 'island-rush-story-v1';
/* a switch carries the choice in the address (#mode=story) across the reload, so it cannot be lost to a storage write that has not landed yet */
const PLAY_MODE = (() => { try { const h = /(?:^|[#&])mode=(story|sandbox)/.exec(location.hash); if (h) { localStorage.setItem(MODE_KEY, h[1]); return h[1]; } return localStorage.getItem(MODE_KEY) === 'story' ? 'story' : 'sandbox'; } catch (e) { return 'sandbox'; } })();
const SAVE_KEY = PLAY_MODE === 'story' ? STORY_KEY : SANDBOX_KEY;
const save = { money: 600, rep: 0, law: { won: 0, part: 0, lost: 0, settled: 0, paid: 0 }, done: {}, up: { eng: 0, tire: 0, nit: 0, arm: 0 }, color: 0, car: 'rook', owned: { rook: true }, cc: {}, cos: { own: {}, car: {}, out: {} }, rel: {}, gar: { wall: 0, ext: 1, trim: 0, floor: 0, light: 0, neon: 3, sign: 'HOME GARAGE', bays: 4, decor: { posters: 1, tools: 1, tyres: 1, rug: 1, trophies: 1, plants: 1 }, slots: {} },
  air: { own: { sparrow: true }, hrs: 0, ldg: 0, best: 0, view: 1 }, boat: { own: {}, hrs: 0, view: 1 }, vm: { done: {}, kills: 0, rings: 0 }, ven: { rec: {}, souv: {} }, col: { got: {}, n: 0, fish: {}, prize: {} }, race: { races: 0, wins: 0, podiums: 0, bestLap: 0, earned: 0, best: {} }, rally: { runs: 0, best: 0, splits: [], gates: 0, jump: 0, tod: 2, earned: 0 }, drag: { runs: 0, wins: 0, earned: 0, bestRt: 0, tier: 1, best: {} }, setup: {},
  tokens: 0, stolen: {}, jack: null, jn: 0, heist: { prev: null, done: 0 }, int: { apts: {}, fit: 0, gym: 0, meals: 0, swims: 0, jail: 0, nights: 0, rooms: 0, banks: {}, acct: 0 }, surf: { best: 0, sessions: 0 }, dune: { races: 0, wins: 0, best: 0 }, mech: { jobs: 0, sum: 0, rush: 0, best: 0, saved: 0 }, wk: { slots: [null, null, null], cur: null, flights: 0, done: {}, best: { alt: 0, spd: 0 } },
  set: { quality: 'high', autoq: true, autoPick: null, traffic: 'high', music: true, vol: 0.8, units: 'kmh', fov: 76, cycle: 1, shake: true, hud: true, dev: false, suits: 'on', finv: false, fassist: true } };
/* developer mode: session-only cheat/debug state (only active while save.set.dev is on) */
const Dev = { paleRate: 1, paleOut: 'auto', god: false, nit: false, power: 1, grip: 1, ts: 1, hud: false, hbox: false, free: false, fx: 0, fy: 0, fz: 0, fyaw: 0, fpitch: 0, ema: 0.016, t: 0 };
const devOn = (k) => !!(save.set.dev && Dev[k]);
save.story = { ch: 0, st: 0, base: {}, fin: 0 };   /* Story Mode's progress (only used in the story save) */
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s) { save.money = s.money != null ? s.money : save.money; save.rep = s.rep || 0; save.done = s.done || {}; Object.assign(save.up, s.up || {}); save.color = s.color || 0; Object.assign(save.set, s.set || {}); if (s.set && s.set.autoq === undefined) save.set.autoq = !s.set.quality || s.set.quality === 'high';   /* an older save: someone who chose a level by hand keeps it */ Object.assign(save.law, s.law || {});
      if (s.orbit && typeof s.orbit === 'object') { const o = s.orbit, st = o.sta && typeof o.sta === 'object' ? o.sta : null;   /* the Anomaly's space trips, the station and the Bio-shell livery (15_secretorb.js, 15_secretsta.js) */
        save.orbit = { trips: o.trips | 0, docks: o.docks | 0, salvage: o.salvage | 0, bio: o.bio === true, liv: o.liv === 'bio' ? 'bio' : 'pearl', sta: st ? { cp: clamp(st.cp | 0, 0, 3), won: st.won === true, tries: st.tries | 0 } : undefined }; if (!save.orbit.sta) delete save.orbit.sta; else if (save.orbit.sta.won && save.owned) save.owned.brood = true; }
      if (s.gar) { const g = s.gar, d = save.gar; for (const k of ['wall', 'ext', 'trim', 'floor', 'light', 'neon']) if (Number.isInteger(g[k]) && g[k] >= 0) d[k] = g[k]; if (typeof g.sign === 'string' && g.sign) d.sign = g.sign.slice(0, 16); if (g.bays === 6 || g.bays === 8) d.bays = g.bays; d.seen = g.seen ? 1 : 0; Object.assign(d.decor, g.decor || {}); d.slots = Object.assign({}, g.slots || {}); }
      Object.assign(save.owned, s.owned || {}); save.owned.rook = true;
      /* your own tracks from the track builder (08_trackb.js) */
      save.tracks = Array.isArray(s.tracks) ? s.tracks.filter((t) => t && typeof t.c === 'string' && t.c.length < 60000).slice(0, 500).map((t) => ({ id: String(t.id || 't' + Math.random().toString(36).slice(2, 9)).slice(0, 24), n: String(t.n || 'Track').slice(0, 40), c: t.c, rc: typeof t.rc === 'string' && t.rc.length < 60000 ? t.rc : undefined, best: isFinite(t.best) && t.best > 0 ? +t.best : null, author: isFinite(t.author) && t.author > 0 ? +t.author : null })) : [];
      save.tbLast = typeof s.tbLast === 'string' ? s.tbLast.slice(0, 24) : null;
      save.pale = { esc: s.pale && isFinite(s.pale.esc) ? clamp(s.pale.esc | 0, 0, 99) : 0 };   /* how many times you've thrown the pale thing off (15_secretpale.js) */
      /* the biolab under Fairhaven (15_secretlab.js): where the Anomaly is got now. Anyone who had it before it was moved there loses it once */
      { const L = s.lab && typeof s.lab === 'object' ? s.lab : null; save.lab = { puz: L ? clamp(L.puz | 0, 0, 3) : 0, cp: L ? clamp(L.cp | 0, 0, 3) : 0, core: !!(L && L.core === true), done: !!(L && L.done === true), rifle: !!(L && L.rifle === true), tries: L ? Math.max(0, L.tries | 0) : 0, lost: !!(L && L.lost === true) };
        if (save.owned.anomaly && !save.lab.done) { delete save.owned.anomaly; save.lab.lost = true; } } Object.assign(save.cc, s.cc || {}); if (!s.cc && s.color) save.cc.rook = s.color;
      if (s.cos) { const c = s.cos; save.cos = { own: Object.assign({}, c.own || {}), car: {}, out: Object.assign({}, c.out || {}) }; for (const id in (c.car || {})) { const r = c.car[id] || {}; save.cos.car[id] = Object.assign({}, r, { kit: Object.assign({}, r.kit || {}) }); } }
      if (s.rel && typeof s.rel === 'object') { save.rel = {}; for (const id in s.rel) { const r = s.rel[id] || {}; save.rel[id] = { pts: +r.pts || 0, met: r.met | 0, ch: r.ch | 0, cd: Object.assign({}, r.cd || {}), waved: +r.waved || 0, gift: +r.gift || 0, grudge: +r.grudge || 0, last: +r.last || 0, g4: r.g4 | 0, g5: r.g5 | 0 }; } }
      if (s.air && typeof s.air === 'object') { const a = s.air; save.air = { own: Object.assign({ sparrow: true }, a.own || {}), hrs: +a.hrs || 0, ldg: a.ldg | 0, best: +a.best || 0, view: [0, 1, 2].includes(a.view) ? a.view : 1 }; save.air.own.sparrow = true; }
      if (s.boat && typeof s.boat === 'object') { const b = s.boat; save.boat = { own: Object.assign({}, b.own || {}), hrs: +b.hrs || 0, view: [0, 1, 2].includes(b.view) ? b.view : 1 }; }
      if (s.vm && typeof s.vm === 'object') { const v = s.vm, d = {}; for (const id in (v.done || {})) { const r = v.done[id] || {}; d[id] = { stars: clamp(r.stars | 0, 0, 3), best: r.best == null ? null : +r.best, n: r.n | 0 }; } save.vm = { done: d, kills: v.kills | 0, rings: v.rings | 0 }; }
      if (s.ven && typeof s.ven === 'object') { const v = s.ven, rec = {}, so = {}; for (const k in (v.rec || {})) { const r = v.rec[k] || {}; rec[k] = { w: r.w | 0, l: r.l | 0, best: +r.best || 0, n: r.n | 0, earned: +r.earned || 0 }; if (r.x && typeof r.x === 'object') rec[k].x = Object.assign({}, r.x); } for (const k in (v.souv || {})) if (v.souv[k]) so[k] = 1; save.ven = { rec, souv: so }; }
      if (s.col && typeof s.col === 'object') { const c = s.col, got = {}; for (const k in (c.got || {})) if (c.got[k]) got[k] = c.got[k] === 1 ? 1 : +c.got[k] || 1; save.col = { got, n: Object.keys(got).length, fish: Object.assign({}, c.fish || {}), prize: Object.assign({}, c.prize || {}) }; }
      if (s.race && typeof s.race === 'object') { const r = s.race, b = {}; for (const k in (r.best || {})) if (+r.best[k] > 0) b[k] = +r.best[k]; save.race = { races: r.races | 0, wins: r.wins | 0, podiums: r.podiums | 0, bestLap: +r.bestLap || 0, earned: +r.earned || 0, best: b }; }
      if (s.rally && typeof s.rally === 'object') { const r = s.rally; save.rally = { runs: r.runs | 0, best: +r.best > 0 ? +r.best : 0, splits: Array.isArray(r.splits) ? r.splits.slice(0, 4).map((v) => +v || 0) : [], gates: r.gates | 0, jump: Math.max(0, +r.jump || 0), tod: clamp(r.tod | 0, 0, 3), earned: Math.max(0, +r.earned || 0), wins: r.wins | 0, stage: clamp(r.stage | 0, 0, 9), car: r.car === 'buggy' ? 'buggy' : 'ridge', st: {} };
        if (r.rivals != null) save.rally.rivals = clamp(r.rivals | 0, 0, 3); if (r.assist != null) save.rally.assist = r.assist ? 1 : 0;
        if (r.st && typeof r.st === 'object') for (const k of Object.keys(r.st).slice(0, 12)) { const q = r.st[k]; if (q && typeof q === 'object' && /^[a-z]{2,12}$/.test(k)) save.rally.st[k] = { best: +q.best > 0 ? +q.best : 0, splits: Array.isArray(q.splits) ? q.splits.slice(0, 4).map((v) => +v || 0) : [] }; } }
      if (s.derby && typeof s.derby === 'object') { const d = s.derby; save.derby = { runs: d.runs | 0, wins: d.wins | 0, kills: d.kills | 0, earned: Math.max(0, +d.earned || 0), best: clamp(d.best | 0, 0, 12), n: [6, 8, 10].includes(d.n) ? d.n : 8, car: ['own', 'rook', 'hauler'].includes(d.car) ? d.car : 'rook' }; }
      if (s.drag && typeof s.drag === 'object') { const d = s.drag, best = {}; if (d.best && typeof d.best === 'object') for (const k of Object.keys(d.best).slice(0, 64)) if (+d.best[k] > 0) best[String(k).slice(0, 24)] = +d.best[k]; save.drag = { runs: d.runs | 0, wins: d.wins | 0, earned: Math.max(0, +d.earned || 0), bestRt: +d.bestRt > 0 ? +d.bestRt : 0, tier: clamp(d.tier | 0, 0, 3), best }; }
      if (s.setup && typeof s.setup === 'object') { save.setup = {}; for (const id of Object.keys(s.setup).slice(0, 64)) { const o = s.setup[id], r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 40)) if (typeof o[k] === 'number' && isFinite(o[k])) r[String(k).slice(0, 12)] = o[k]; save.setup[String(id).slice(0, 24)] = r; } }
      if (s.wk && typeof s.wk === 'object') { const w = s.wk; save.wk = { slots: [0, 1, 2].map((i) => (w.slots && w.slots[i] && Array.isArray(w.slots[i].parts) ? w.slots[i] : null)), cur: w.cur && Array.isArray(w.cur.parts) ? w.cur : null, flights: Math.max(0, w.flights | 0), done: w.done && typeof w.done === 'object' ? w.done : {}, best: { alt: Math.max(0, +(w.best && w.best.alt) || 0), spd: Math.max(0, +(w.best && w.best.spd) || 0) } }; }
      if (s.mech && typeof s.mech === 'object') { const m = s.mech; save.mech = { jobs: Math.max(0, m.jobs | 0), sum: Math.max(0, +m.sum || 0), rush: Math.max(0, m.rush | 0), best: clamp(+m.best || 0, 0, 1), saved: Math.max(0, m.saved | 0) }; }
      /* stolen cars: every instance lives in save.stolen (kept ones are also owned, the one still in hand is save.jack) */
      save.tokens = Math.max(0, s.tokens | 0); save.jn = Math.max(0, s.jn | 0); save.stolen = {}; save.jack = null;
      if (s.stolen && typeof s.stolen === 'object') for (const id in s.stolen) { const r = s.stolen[id] || {}; if (/^j\d+$/.test(id) && r.vi >= 0 && r.vi <= 3) { save.stolen[id] = { vi: r.vi | 0, cc: clamp(r.cc | 0, 0, 7), v: Math.max(50, +r.v || 300), tok: Math.max(1, r.tok | 0) }; Jack.reg(id, save.stolen[id]); } }
      for (const id of Object.keys(save.owned)) if (/^j\d+$/.test(id) && !save.stolen[id]) delete save.owned[id];
      if (s.jack && s.jack.id && save.stolen[s.jack.id] && !save.owned[s.jack.id]) save.jack = { id: s.jack.id, prev: save.owned[s.jack.prev] ? s.jack.prev : 'rook' };
      for (const id in save.stolen) if (!save.owned[id] && !(save.jack && save.jack.id === id)) delete save.stolen[id];
      if (s.heist && typeof s.heist === 'object') save.heist = { prev: typeof s.heist.prev === 'string' ? s.heist.prev : null, done: s.heist.done | 0 };
      if (s.int && typeof s.int === 'object') { const q = s.int, ap = {}; for (const k of Object.keys(q.apts || {}).slice(0, 200)) if (/^[\d:#-]+$/.test(k)) ap[k] = { t: +((q.apts[k] || {}).t) || 0, p: +((q.apts[k] || {}).p) || 0 }; const bk = {}; for (const k of Object.keys(q.banks || {}).slice(0, 40)) { const b = q.banks[k] || {}; bk[String(k).slice(0, 40)] = { n: b.n | 0, best: Math.max(0, +b.best || 0), stars: clamp(b.stars | 0, 0, 3), t: +b.t || 0 }; }
        save.int = { apts: ap, fit: clamp(+q.fit || 0, 0, 100), gym: q.gym | 0, meals: q.meals | 0, swims: q.swims | 0, jail: q.jail | 0, nights: q.nights | 0, rooms: Object.keys(ap).length, banks: bk, acct: Math.max(0, Math.round(+q.acct || 0)), gymMem: q.gymMem ? 1 : 0, flowers: q.flowers | 0, buzz: 0, delivery: q.delivery && CAR_BY_ID[q.delivery.id] ? { id: q.delivery.id, key: String(q.delivery.key || '') } : null }; }
      if (s.surf && typeof s.surf === 'object') save.surf = { best: +s.surf.best || 0, sessions: s.surf.sessions | 0 };
      if (s.dune && typeof s.dune === 'object') save.dune = { races: s.dune.races | 0, wins: s.dune.wins | 0, best: +s.dune.best || 0 };
      KIT.load(s.kit);
      /* businesses, dive finds and ghost runs (08_biz.js, 08_dive.js, 14_ghost.js) and the car to give back after an emergency shift (08_duty.js): their modules read these as they find them */
      for (const k of ['biz', 'dive', 'ghost']) if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) save[k] = JSON.parse(JSON.stringify(s[k]));
      if (typeof s.dutyPrev === 'string' && CAR_BY_ID[s.dutyPrev]) save.dutyPrev = s.dutyPrev;
      if (s.vit && typeof s.vit === 'object') save.vit = { hp: clamp(+s.vit.hp || 100, 0, 100), food: clamp(isFinite(+s.vit.food) ? +s.vit.food : 100, 0, 100), water: clamp(isFinite(+s.vit.water) ? +s.vit.water : 100, 0, 100), drunk: clamp(+s.vit.drunk || 0, 0, 100) };
      if (s.colo && typeof s.colo === 'object') { const c = s.colo, w = {}; if (c.wins && typeof c.wins === 'object') for (const k of Object.keys(c.wins).slice(0, 32)) if (/^[a-z]{2,12}$/.test(k)) w[k] = Math.max(0, c.wins[k] | 0); save.colo = { wins: w, fights: Math.max(0, c.fights | 0), won: Math.max(0, c.won | 0), fame: Math.max(0, c.fame | 0), earned: Math.max(0, +c.earned || 0), best: clamp(c.best | 0, 0, 5) }; }
      if (s.casino && typeof s.casino === 'object') save.casino = { won: Math.max(0, +s.casino.won || 0), lost: Math.max(0, +s.casino.lost || 0), plays: Math.max(0, s.casino.plays | 0), best: Math.max(0, +s.casino.best || 0) };
      save.car = (s.car && (save.owned[s.car] || (save.jack && save.jack.id === s.car))) ? s.car : save.heist.prev && save.owned[save.heist.prev] ? save.heist.prev : 'rook';
      if (s.story && typeof s.story === 'object') { const q = s.story, ob = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.assign({}, o) : {}); save.story = { ch: clamp(q.ch | 0, 0, 99), st: clamp(q.st | 0, 0, 99), base: ob(q.base), fin: q.fin ? 1 : 0, f: ob(q.f), sq: ob(q.sq), met: ob(q.met), track: typeof q.track === 'string' ? q.track : null, said: Array.isArray(q.said) ? q.said.slice(-40).map(String) : [],
        hang: ob(q.hang), calls: ob(q.calls), pass: typeof q.pass === 'string' ? q.pass : null, day: Math.max(0, q.day | 0), dayT: Math.max(0, +q.dayT || 0), dateDay: q.dateDay == null ? null : q.dateDay | 0, secret: q.secret | 0 }; } }   /* (the hangouts, calls, passenger, days and dates were being dropped on every reload) */
    if (PLAY_MODE === 'story') { const o = JSON.parse(localStorage.getItem(SANDBOX_KEY) || 'null'); if (o && o.set) Object.assign(save.set, o.set); }   /* the settings are the sandbox's */
  } catch (e) { /* storage unavailable */ }
  save.set.dev = false;   /* developer mode never carries over: it is off at every start (11_ui.js: DevCode) */
}
function writeSave() {
  if (PLAY_MODE === 'story' && typeof Story !== 'undefined' && Story.wiping) return;   /* a story reset is on its way: nothing writes the old story back */
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    if (PLAY_MODE === 'story') { const o = JSON.parse(localStorage.getItem(SANDBOX_KEY) || 'null') || { money: 600 }; o.set = save.set; localStorage.setItem(SANDBOX_KEY, JSON.stringify(o)); }   /* settings changed in the story reach the sandbox too */
  } catch (e) { /* ignore */ }
}
