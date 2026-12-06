/* ================= DAILY CHALLENGES =================
   Three new challenges every day (one easy, one medium, one hard), the same three for everyone on a given date: picked from a pool by the date.
   They count whatever you do anywhere in the game (driving, drifting, air time, races, missions, collectibles, venues, wrecking a building, the
   bridge, skydiving, the grappling hook, the coaster, Zombie Night...), and each pays when it is done. Do all three and your streak grows: the
   streak bonus is $1,000 a day of streak, up to $7,000. Miss a day and the streak starts again.
   The phone's DAILY app shows the three, their progress and the time until the next ones; a toast tells you when you first open the game each
   day, a banner when one is done.
   Progress comes in as events (Daily.ev(kind, n)) from the systems that know (a race result, a landing, a kill...) and, for the continuous
   ones (distance, top speed, drift, air time, flying), from Daily.tick each frame. */
const DAILY_POOL = [
  /* tier 0: easy */
  { id: 'drive10', t: 0, k: 'driveKm', n: 10, pay: 600, ico: '🚗', txt: 'Drive 10 km' },
  { id: 'foot1', t: 0, k: 'footKm', n: 1, pay: 500, ico: '🏃', txt: 'Cover 1 km on foot' },
  { id: 'col2', t: 0, k: 'collect', n: 2, pay: 700, ico: '💎', txt: 'Find 2 collectibles' },
  { id: 'bridge', t: 0, k: 'bridge', n: 1, pay: 600, ico: '🌉', txt: 'Cross the Solana Gateway' },
  { id: 'coaster', t: 0, k: 'coaster', n: 1, pay: 600, ico: '🎢', txt: 'Ride the Solana Screamer' },
  { id: 'mis2', t: 0, k: 'mission', n: 2, pay: 800, ico: '📋', txt: 'Complete 2 missions' },
  { id: 'venue1', t: 0, k: 'venueWin', n: 1, pay: 700, ico: '🎯', txt: 'Win a game at any venue' },
  /* tier 1: medium */
  { id: 'spd220', t: 1, k: 'topSpeed', n: 220, pay: 1500, ico: '⚡', txt: 'Hit 220 km/h' },
  { id: 'drift800', t: 1, k: 'driftM', n: 800, pay: 1500, ico: '🌀', txt: 'Drift 800 m' },
  { id: 'air6', t: 1, k: 'airS', n: 6, pay: 1400, ico: '🛫', txt: 'Spend 6 s airborne in a car' },
  { id: 'race1', t: 1, k: 'raceWin', n: 1, pay: 2000, ico: '🏁', txt: 'Win a race' },
  { id: 'sky1', t: 1, k: 'skydive', n: 1, pay: 1600, ico: '🪂', txt: 'Land a skydive on your feet' },
  { id: 'roof3', t: 1, k: 'roof', n: 3, pay: 1500, ico: '🪝', txt: 'Grapple onto 3 roofs' },
  { id: 'fly3', t: 1, k: 'flyS', n: 180, pay: 1400, ico: '✈️', txt: 'Fly for 3 minutes' },
  /* tier 2: hard */
  { id: 'dz8', t: 2, k: 'dzLand', n: 1, pay: 3500, ico: '🎯', txt: 'Land within 8 m of the Drop Zone bullseye' },
  { id: 'zom25', t: 2, k: 'zombie', n: 25, pay: 4000, ico: '🧟', txt: 'Put down 25 zombies' },
  { id: 'wreck', t: 2, k: 'wreck', n: 1, pay: 3000, ico: '🏚', txt: 'Bring down a building' },
  { id: 'mis5', t: 2, k: 'mission', n: 5, pay: 3500, ico: '📋', txt: 'Complete 5 missions' },
  { id: 'spd300', t: 2, k: 'topSpeed', n: 300, pay: 4000, ico: '🚀', txt: 'Hit 300 km/h' },
  { id: 'drive50', t: 2, k: 'driveKm', n: 50, pay: 3500, ico: '🛣', txt: 'Drive 50 km' }
];
const DAILY = { STREAK: 1000, STREAK_MAX: 7 };
const Daily = { day: null, list: null, chkT: 0, toastDay: null, today: null };

/* today's date where you are, as YYYY-MM-DD (a test can set Daily.today) */
Daily.date = function () { if (Daily.today) return Daily.today; const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
Daily.prev = function (ds) { const [y, m, d] = ds.split('-').map(Number), t = new Date(y, m - 1, d - 1); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
/* the day's three: one of each tier, chosen by the date */
Daily.pick = function (ds) {
  let h = 2166136261; for (let i = 0; i < ds.length; i++) { h ^= ds.charCodeAt(i); h = Math.imul(h, 16777619); } const r = mulberry32(h >>> 0);
  return [0, 1, 2].map((t) => { const P = DAILY_POOL.filter((c) => c.t === t); return P[(r() * P.length) | 0].id; });
};
Daily.S = function () {
  if (!save.daily) { let r = null; try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); r = s && s.daily; } catch (e) { r = null; }
    save.daily = { day: (r && r.day) || null, ids: (r && r.ids) || [], prog: (r && r.prog) || [0, 0, 0], done: (r && r.done) || [false, false, false], all: !!(r && r.all), streak: (r && r.streak | 0) || 0, last: (r && r.last) || null, best: (r && r.best | 0) || 0, total: (r && r.total | 0) || 0 }; }
  return save.daily;
};
/* a new day: new challenges (and a streak that missed yesterday goes back to nothing) */
Daily.roll = function () {
  const S = Daily.S(), ds = Daily.date(); if (S.day === ds) return false;
  S.day = ds; S.ids = Daily.pick(ds); S.prog = [0, 0, 0]; S.done = [false, false, false]; S.all = false; if (S.last && S.last !== Daily.prev(ds)) S.streak = 0; writeSave(); return true;
};
Daily.defs = function () { const S = Daily.S(); return S.ids.map((id) => DAILY_POOL.find((c) => c.id === id)); };

/* progress: n more of kind k (or, for the "reach" kinds, a new best of n) */
Daily.ev = function (k, n) {
  const S = Daily.S(); if (!S.day || App.mode === 'title' || App.mode === 'load') return; if (n == null) n = 1; const D = Daily.defs(); let changed = false;
  D.forEach((c, i) => { if (!c || c.k !== k || S.done[i]) return; if (k === 'topSpeed') { if (n > S.prog[i]) { S.prog[i] = n; changed = true; } } else { S.prog[i] += n; changed = true; } if (S.prog[i] >= c.n) Daily.complete(i); });
  if (changed) Daily.dirty = true;
};
Daily.complete = function (i) {
  const S = Daily.S(), c = Daily.defs()[i]; if (S.done[i]) return; S.done[i] = true; S.prog[i] = c.n; save.money += c.pay; S.total++;
  let msg = c.ico + ' ' + c.txt + ' · +' + money(c.pay);
  if (S.done.every(Boolean) && !S.all) { S.all = true; S.streak = S.last === Daily.prev(S.day) || S.last === S.day ? S.streak + 1 : 1; S.last = S.day; S.best = Math.max(S.best, S.streak); const bonus = DAILY.STREAK * Math.min(S.streak, DAILY.STREAK_MAX); save.money += bonus;
    UI.banner('ALL DAILIES DONE', '🔥 ' + S.streak + '-day streak · bonus +' + money(bonus)); }
  else UI.banner('DAILY CHALLENGE', msg);
  Snd.win(); writeSave();
};

/* every frame: the continuous ones, and the date (it may be past midnight) */
Daily.tick = function (dt) {
  Daily.chkT -= dt; if (Daily.chkT <= 0) { Daily.chkT = 5; if (Daily.roll() && App.mode === 'play') UI.toast('📅 New daily challenges · phone → Daily', 'info'); }
  if (App.mode !== 'play') return; const S = Daily.S(); if (!S.day) return;
  if (Daily.toastDay !== S.day) { Daily.toastDay = S.day; const left = S.done.filter((d) => !d).length; if (left) setTimeout(() => UI.toast('📅 ' + left + ' daily challenge' + (left > 1 ? 's' : '') + ' today · phone → Daily' + (S.streak ? ' · 🔥 ' + S.streak : ''), 'info'), 3500); }
  if (Fly.on) { if (Fly.p && !Fly.p.gnd) Daily.ev('flyS', dt); }
  else if (Foot.on) { if (Foot.state === 'walk' && !Foot.air && Foot.speed > 0.5) Daily.ev('footKm', Foot.speed * dt / 1000); }
  else if (!Boat.on && !Para.on && !Park.ride) {
    const sp = Math.abs(car.speed); if (sp > 0.5) Daily.ev('driveKm', sp * dt / 1000); Daily.ev('topSpeed', sp * 3.6);
    if (car.drifting && !car.air) Daily.ev('driftM', sp * dt); if (car.air && sp > 5) Daily.ev('airS', dt);
  }
  if (Daily.dirty) { Daily.saveT = (Daily.saveT || 0) - dt; if (Daily.saveT <= 0) { Daily.saveT = 4; Daily.dirty = false; writeSave(); } }
};

/* the phone app */
Daily.phoneHtml = function () {
  Daily.roll(); const S = Daily.S(), D = Daily.defs(), now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), ms = mid - now, hh = Math.floor(ms / 36e5), mm = Math.floor(ms / 6e4) % 60;
  const tiers = ['Easy', 'Medium', 'Hard'], fmt = (c, v) => c.k === 'driveKm' || c.k === 'footKm' ? v.toFixed(1) + ' / ' + c.n + ' km' : c.k === 'topSpeed' ? Math.round(v) + ' / ' + c.n + ' km/h' : c.k === 'driftM' ? Math.round(v) + ' / ' + c.n + ' m' : c.k === 'airS' ? v.toFixed(1) + ' / ' + c.n + ' s' : c.k === 'flyS' ? Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0') + ' / ' + (c.n / 60) + ':00' : Math.floor(v) + ' / ' + c.n;
  let h = '<div class="dly-top"><span>' + (S.streak ? '🔥 ' + S.streak + '-day streak' : 'No streak yet') + (S.best > S.streak ? ' · best ' + S.best : '') + '</span><small>New ones in ' + hh + 'h ' + mm + 'm</small></div>';
  D.forEach((c, i) => { if (!c) return; const p = Math.min(1, S.prog[i] / c.n);
    h += '<div class="dly' + (S.done[i] ? ' done' : '') + '"><span class="dly-i">' + (S.done[i] ? '✅' : c.ico) + '</span><span class="dly-b"><b>' + c.txt + '</b><small>' + tiers[c.t] + ' · ' + money(c.pay) + ' · ' + (S.done[i] ? 'done' : fmt(c, S.prog[i])) + '</small><i><em style="width:' + (p * 100).toFixed(1) + '%"></em></i></span></div>'; });
  h += '<p class="ph-empty" style="margin:10px 0 0">' + (S.all ? 'All done for today. Come back tomorrow to keep the streak.' : 'Do all three for a streak bonus: ' + money(DAILY.STREAK * Math.min(S.streak + 1, DAILY.STREAK_MAX)) + ' today.') + '</p>';
  Daily.css(); return h;
};
Daily.css = function () {
  if (Daily.cssOn) return; Daily.cssOn = true; const st = document.createElement('style');
  st.textContent = '.dly-top{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;font-weight:700}.dly-top small{font-weight:400;opacity:.7}.dly{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid rgba(255,255,255,.08)}.dly-i{font-size:22px;width:30px;text-align:center}.dly-b{flex:1}.dly-b b{display:block}.dly-b small{display:block;opacity:.75;margin:2px 0 5px}.dly-b i{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}.dly-b em{display:block;height:100%;background:var(--amber);border-radius:3px}.dly.done .dly-b em{background:#3ddc84}.dly.done b{opacity:.75}';
  document.head.appendChild(st);
};
