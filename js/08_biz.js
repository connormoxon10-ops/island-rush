/* ================= A BUSINESS EMPIRE =================
   The restaurants, clothes shops, gyms, pools, car dealerships and casinos round the island can be bought. Walk in and the owner's desk is
   by the door: buy the place, then it earns money into its till while you play (more in the big towns, more for the grander kinds). Empty the
   till when you call in, or hire a manager who banks it for you every minute and keeps a tenth. Three upgrades, three levels each:
   a refit (the place earns more), advertising (more customers, and a better chance of a busy night) and a bigger till (it holds more before it
   stops filling). Now and then something happens: a busy night doubles the takings for a while, a burst pipe or a bad review wants paying
   for. The phone's Business app lists what you own (with the tills), and what is for sale nearby with a GPS route. */
const Biz = { t: 0, evT: 60, el: null };
const BIZ = {
  resto: { name: 'Restaurant', price: 6000, icon: '🍽' }, clothes: { name: 'Clothes shop', price: 5000, icon: '👕' }, gym: { name: 'Gym', price: 9000, icon: '🏋' },
  pool: { name: 'Swimming pool', price: 8000, icon: '🏊' }, dealer: { name: 'Car dealership', price: 30000, icon: '🚗' }, casino: { name: 'Casino', price: 75000, icon: '🎰' }
};
const BIZ_UP = [['refit', 'Refit', 'Earns more (+30% a level)'], ['ads', 'Advertising', 'More customers (+20% a level), more busy nights'], ['till', 'Bigger till', 'Holds more before it is full (+60% a level)']];
Biz.S = function () { if (!save.biz) save.biz = { own: {}, earned: 0 }; return save.biz; };
Biz.site = function (key) { Bld.prep(); return Bld.sites.find((s) => s.key === key) || null; };
/* a town's size sets its trade: Fairhaven and Neo Haven pay best */
Biz.townK = function (T) { return T ? clamp(0.75 + (T.N || 6) * 0.06 + (T.id === 6 || T.id === 13 ? 0.35 : 0), 0.8, 1.7) : 1; };
Biz.price = function (S) { const B = BIZ[S.kind]; return B ? Math.round(B.price * Biz.townK(S.T) / 100) * 100 : 0; };
/* earnings a minute */
Biz.rate = function (S, o) { const lv = o.lv || [0, 0, 0]; return Biz.price(S) / 42 * (1 + 0.3 * lv[0]) * (1 + 0.2 * lv[1]) * (o.boom > 0 ? 2 : 1); };
Biz.cap = function (S, o) { const lv = o.lv || [0, 0, 0]; return Biz.rate(S, Object.assign({}, o, { boom: 0 })) * 25 * (1 + 0.6 * lv[2]); };
Biz.upCost = function (S, k, lv) { return Math.round(Biz.price(S) * (0.22 + 0.18 * lv) * (k === 2 ? 0.7 : 1) / 50) * 50; };
Biz.mgrCost = function (S) { return Math.round(Biz.price(S) * 0.3 / 50) * 50; };

/* every frame of play: the tills fill, managers bank them, and now and then something happens */
Biz.tick = function (dt) {
  const B = Biz.S(), keys = Object.keys(B.own); if (!keys.length) return;
  Biz.t += dt; const step = Biz.t >= 1; if (!step) return; const sec = Biz.t; Biz.t = 0;
  let banked = 0, full = 0;
  for (const k of keys) {
    const o = B.own[k], S = Biz.site(k); if (!S) continue;
    if (o.boom > 0) o.boom = Math.max(0, o.boom - sec);
    if (o.dn > 0) { o.dn = Math.max(0, o.dn - sec); continue; }   /* shut for repairs */
    const cap = Biz.cap(S, o); if (o.till < cap) o.till = Math.min(cap, (o.till || 0) + Biz.rate(S, o) * sec / 60); else full++;
    if (o.mgr) { o.mt = (o.mt || 0) + sec; if (o.mt >= 60 && o.till >= 1) { o.mt = 0; const n = Math.floor(o.till * 0.9); save.money += n; B.earned += n; banked += n; o.till = 0; } }
  }
  if (banked) { UI.toast('💼 Your managers banked ' + money(banked), 'good'); writeSave(); }
  if (full && !Biz.fullT) { Biz.fullT = 1; UI.toast('💼 ' + full + ' of your tills ' + (full === 1 ? 'is' : 'are') + ' full · call in to empty ' + (full === 1 ? 'it' : 'them') + ', or hire a manager', 'info'); } else if (!full) Biz.fullT = 0;
  Biz.evT -= sec; if (Biz.evT <= 0) { Biz.evT = 90 + Math.random() * 150; Biz.event(); }
  if ((Biz.saveT = (Biz.saveT || 0) + sec) > 20) { Biz.saveT = 0; writeSave(); }
};
Biz.event = function () {
  const B = Biz.S(), keys = Object.keys(B.own); if (!keys.length) return; const k = pickOf(keys), o = B.own[k], S = Biz.site(k); if (!S || o.dn > 0) return;
  const ads = (o.lv || [0, 0, 0])[1];
  if (Math.random() < 0.55 + ads * 0.1) { o.boom = 120; UI.toast('💼 ' + S.name + ' is packed tonight · takings doubled for two minutes', 'good'); }
  else { const cost = Math.round(Biz.price(S) * (0.03 + Math.random() * 0.04) / 10) * 10, what = pickOf(['A burst pipe', 'A bad review went viral', 'The fridge died', 'A break-in overnight']);
    if (save.money >= cost) { save.money -= cost; UI.toast('💼 ' + S.name + ': ' + what + ' · repairs ' + money(cost), 'bad'); } else { o.dn = 90; UI.toast('💼 ' + S.name + ': ' + what + ' · shut until it is fixed (no money for repairs)', 'bad'); } }
  writeSave();
};

/* ---------- the owner's desk inside ---------- */
Biz.intRoom = function (K, rec, room) {
  if (room !== 'main' || !BIZ[rec.kind]) return; const d = K.spawns.door; if (!d) return;
  const fx = Math.sin(d[2]), fz = Math.cos(d[2]), rx = Math.cos(d[2]), rz = -Math.sin(d[2]), x = d[0] + fx * 1.6 + rx * 1.4, z = d[1] + fz * 1.6 + rz * 1.4;
  const key = Biz.keyOf(rec), S = Biz.site(key); if (!S) return;
  K.act(x, z, 1.3, () => { const o = Biz.S().own[key]; return o ? '💼 Your business · till ' + money(o.till || 0) : '💼 This ' + BIZ[S.kind].name.toLowerCase() + ' is for sale · ' + money(Biz.price(S)); }, () => Biz.panel(key));
};
Biz.keyOf = function (rec) { if (rec.key && Biz.site(rec.key)) return rec.key; Bld.prep(); let best = null, bd = 1e18; for (const S of Bld.sites) if (S.kind === rec.kind) { const d = (S.x - rec.door.ox) ** 2 + (S.z - rec.door.oz) ** 2; if (d < bd) { bd = d; best = S; } } return best ? best.key : ''; };
Biz.panel = function (key) {
  const S = Biz.site(key); if (!S) return; const B = Biz.S(), o = B.own[key], P = Biz.price(S), I = BIZ[S.kind];
  if (!o) {
    Int.panel({ title: S.name, sub: I.icon + ' ' + I.name + ' · ' + S.T.name + ' · for sale', body: '<div class="coMenu"><p class="coBig">' + money(P) + '</p><p>Takes about ' + money(P / 42) + ' a minute (more after upgrades), into a till you empty when you call in.</p><p class="coD">You have ' + money(save.money) + '.</p></div>',
      btns: [['Buy it', () => Biz.buy(key), true, save.money < P], ['Not now', () => Int.panel(null)]] }); return;
  }
  const lv = o.lv || (o.lv = [0, 0, 0]), rate = Biz.rate(S, o), cap = Biz.cap(S, o);
  const ups = BIZ_UP.map((u, i) => lv[i] >= 3 ? [u[1] + ' · done', () => {}, false, true] : [u[1] + ' ' + (lv[i] + 1) + '/3 · ' + money(Biz.upCost(S, i, lv[i])), () => Biz.up(key, i), false, save.money < Biz.upCost(S, i, lv[i])]);
  Int.panel({ title: S.name, sub: I.icon + ' Your ' + I.name.toLowerCase() + ' · ' + S.T.name,
    body: '<div class="coMenu"><p class="coBig">Till ' + money(o.till || 0) + ' <small style="opacity:.7">of ' + money(cap) + '</small></p><p>Earning ' + money(rate) + ' a minute' + (o.boom > 0 ? ' (busy night!)' : '') + (o.dn > 0 ? ' · <b>shut for repairs</b>' : '') + '</p><p class="coD">' + BIZ_UP.map((u, i) => u[1] + ' ' + lv[i] + '/3').join(' · ') + (o.mgr ? ' · manager banks it every minute' : '') + '</p></div>',
    btns: [['Empty the till', () => Biz.collect(key), true, !(o.till >= 1)], ...ups, o.mgr ? ['Manager hired', () => {}, false, true] : ['Hire a manager · ' + money(Biz.mgrCost(S)), () => Biz.hire(key), false, save.money < Biz.mgrCost(S)], ['Close', () => Int.panel(null)]] });
};
Biz.buy = function (key) {
  const S = Biz.site(key), P = Biz.price(S), B = Biz.S(); if (!S || B.own[key] || save.money < P) return;
  save.money -= P; B.own[key] = { lv: [0, 0, 0], till: 0, mgr: false, at: Date.now() }; writeSave(); Snd.win(); UI.toast('💼 You own ' + S.name + '!', 'good'); if (Int.on) Biz.panel(key);
};
Biz.collect = function (key) { const o = Biz.S().own[key]; if (!o) return 0; const n = Math.floor(o.till || 0); o.till = 0; save.money += n; Biz.S().earned += n; writeSave(); if (n) { Snd.beep(1300, 0.05); UI.toast('💼 Took ' + money(n) + ' from the till', 'good'); } if (Int.on && Int.pan) Biz.panel(key); return n; };
Biz.up = function (key, i) { const S = Biz.site(key), o = Biz.S().own[key]; if (!o || o.lv[i] >= 3) return; const c = Biz.upCost(S, i, o.lv[i]); if (save.money < c) return; save.money -= c; o.lv[i]++; writeSave(); Snd.beep(1100, 0.06); UI.toast(BIZ_UP[i][1] + ' level ' + o.lv[i] + ' · ' + BIZ_UP[i][2], 'good'); if (Int.on) Biz.panel(key); };
Biz.hire = function (key) { const S = Biz.site(key), o = Biz.S().own[key]; if (!o || o.mgr) return; const c = Biz.mgrCost(S); if (save.money < c) return; save.money -= c; o.mgr = true; o.mt = 0; writeSave(); UI.toast('💼 A manager runs ' + S.name + ' now: banks the till every minute, keeps 10%', 'good'); if (Int.on) Biz.panel(key); };

/* ---------- the phone's Business app ---------- */
Biz.phoneHtml = function () {
  const B = Biz.S(), keys = Object.keys(B.own); let h = '<p class="ph-empty" style="margin:0 0 8px">' + (keys.length ? keys.length + ' owned · ' + money(B.earned) + ' earned so far' : 'Buy a restaurant, a shop, a gym, a pool, a dealership or a casino. Walk in: the owner’s desk is by the door.') + '</p>';
  for (const k of keys) { const S = Biz.site(k), o = B.own[k]; if (!S) continue; const I = BIZ[S.kind]; h += '<div class="ph-row"><span class="ph-av s">' + I.icon + '</span><span><b>' + S.name + '</b><small>' + S.T.name + ' · till ' + money(o.till || 0) + ' · ' + money(Biz.rate(S, o)) + '/min' + (o.mgr ? ' · managed' : '') + '</small></span><button type="button" data-biz="gps:' + k + '" style="background:none;border:0;color:#8fd0ff;cursor:pointer">GPS</button></div>'; }
  /* for sale nearby */
  Bld.prep(); const near = Bld.sites.filter((S) => BIZ[S.kind] && !B.own[S.key]).map((S) => [S, Math.hypot(S.x - Pl.x, S.z - Pl.z)]).sort((a, b) => a[1] - b[1]).slice(0, 5);
  if (near.length) h += '<div class="sect" style="color:#ffd34d;font-size:12px;letter-spacing:.12em;text-transform:uppercase;margin:10px 0 4px">For sale nearby</div>' + near.map(([S, d]) => '<button type="button" class="ph-row" data-biz="gps:' + S.key + '"><span class="ph-av s">' + BIZ[S.kind].icon + '</span><span><b>' + S.name + '</b><small>' + money(Biz.price(S)) + ' · ' + (d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km') + ' · tap for GPS</small></span></button>').join('');
  return h;
};
Biz.phoneAct = function (a) { const i = a.indexOf(':'), k = a.slice(0, i), key = a.slice(i + 1); if (k === 'gps') { const S = Biz.site(key); if (S) { UI.setWaypoint(S.x, S.z); Phone.toggle(false); } } };
