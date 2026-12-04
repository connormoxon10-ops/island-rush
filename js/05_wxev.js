/* ================= WEATHER EVENTS: storms, an eruption, fog banks =================
   Every so often something big happens to the weather (Settings › World › Weather events turns it off):
   - A tropical storm rolls in over a couple of minutes: black sky, sheets of rain, gusts that shove the car sideways, lightning and thunder (the
     thunder late by how far away the strike was). The low roads flood: brown water collects in the dips and near the sea, deepening as the storm
     goes on; drive into it and it drags at the car and throws up spray. After the storm it drains away.
   - Mount Cinder erupts: the ground shakes near it, a column of ash and smoke rises from the crater, ash falls (thickest close by), glowing
     lava bombs arc out and burst where they land, and lava runs across the roads round the mountain: driving into it sets the car alight.
   - A fog bank at dawn: a thick ground fog between about five and nine in the morning that thins as the sun gets up.
   A banner says what is coming; each event lasts a few minutes, then the weather goes back to the regions' own. */
const WxEv = { kind: null, t: 0, dur: 0, k: 0, cool: 360, pools: [], lava: [], bombs: [], flash: 0, flashT: 4, gust: 0, mat: null, lavaMat: null, geo: null };
const WXEV = {
  storm: { name: 'Tropical storm', icon: '⛈', banner: 'STORM WARNING', sub: 'A tropical storm is coming in · low roads will flood', dur: [220, 320] },
  erupt: { name: 'Eruption', icon: '🌋', banner: 'MOUNT CINDER IS ERUPTING', sub: 'Ash fall and lava on the roads round the mountain', dur: [200, 300] },
  fog: { name: 'Fog bank', icon: '🌫', banner: 'FOG', sub: 'Thick fog this morning · it lifts as the sun gets up', dur: [400, 600] }
};
const _wxP = new THREE.Vector3();

WxEv.on = function () { return save.set.wxev !== false; };
WxEv.start = function (kind) {
  if (WxEv.kind) WxEv.stop(true); const E = WXEV[kind]; if (!E) return;
  WxEv.kind = kind; WxEv.t = 0; WxEv.dur = E.dur[0] + Math.random() * (E.dur[1] - E.dur[0]); WxEv.k = 0; WxEv.flashT = 6;
  if (App.mode === 'play') { UI.banner(E.banner, E.sub); UI.toast(E.icon + ' ' + E.name, 'info'); }
  if (kind === 'storm') WxEv.floodSites(); if (kind === 'erupt') WxEv.lavaSites();
};
WxEv.stop = function (now) {
  const was = WxEv.kind; WxEv.kind = null; WxEv.k = 0;
  if (now) { for (const p of WxEv.pools) scene.remove(p.m); WxEv.pools.length = 0; }
  for (const l of WxEv.lava) { scene.remove(l.m); scene.remove(l.cr); } WxEv.lava.length = 0;
  for (const b of WxEv.bombs) scene.remove(b.m); WxEv.bombs.length = 0;
  if (was && !now && App.mode === 'play') UI.toast(WXEV[was].icon + ' The ' + WXEV[was].name.toLowerCase() + ' has passed', 'info');
};
WxEv.res = function () {
  if (WxEv.mat) return;
  WxEv.mat = new THREE.MeshStandardMaterial({ color: 0x5a5444, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  WxEv.lavaMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.36, 0.06).multiplyScalar(2.2), toneMapped: false });
  WxEv.crustMat = new THREE.MeshStandardMaterial({ color: 0x2a1a14, roughness: 0.95, emissive: new THREE.Color(0.5, 0.12, 0.02), emissiveIntensity: 0.6 });
  WxEv.bombMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.5, 0.1).multiplyScalar(2.5), toneMapped: false });
  WxEv.geo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2); WxEv.bombGeo = new THREE.IcosahedronGeometry(1, 1);
};

/* the low points of the roads near you: dips (lower than the road either side) and stretches close to sea level */
WxEv.floodSites = function () {
  WxEv.res(); const cand = [], px = Pl.x, pz = Pl.z;
  for (const r of roads) { if (r.bridge) continue; const P = r.pts; for (let i = 2; i < P.length - 2; i += 2) { const p = P[i]; if (Math.abs(p.x - px) > 1300 || Math.abs(p.z - pz) > 1300) continue;
    const dip = Math.min(P[i - 2].h, P[i + 2].h) - p.h; cand.push({ x: p.x, z: p.z, h: p.h, s: -p.h * 0.15 + Math.max(0, dip) * 3 + Math.random() * 0.4, w: r.halfW || 4 }); } }   /* the lowest stretches and the dips */
  cand.sort((a, b) => b.s - a.s); const out = [];
  for (const c of cand) { if (out.length >= 10) break; if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 45)) continue; out.push(c); }
  for (const c of out) { const R = 8 + Math.random() * 8 + c.w, m = new THREE.Mesh(WxEv.geo, WxEv.mat); m.scale.set(R, 1, R * (0.7 + Math.random() * 0.5)); m.rotation.y = Math.random() * TAU; m.position.set(c.x, c.h - 0.5, c.z); m.renderOrder = 2; m.receiveShadow = true; scene.add(m);
    WxEv.pools.push({ x: c.x, z: c.z, h: c.h, R, d: 0, max: 0.35 + Math.random() * 0.45, m }); }
};
/* lava across the roads within reach of the mountain */
WxEv.lavaSites = function () {
  WxEv.res(); const V = VOLC, cand = [];
  for (const r of roads) { if (r.bridge) continue; const P = r.pts; for (let i = 0; i < P.length; i += 3) { const p = P[i], d = Math.hypot(p.x - V.x, p.z - V.z); if (d > V.R * 0.9 && d < V.R + 900) cand.push({ x: p.x, z: p.z, h: p.h, d }); } }
  cand.sort((a, b) => a.d - b.d); const out = [];
  for (const c of cand) { if (out.length >= 5) break; if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 220)) continue; out.push(c); }
  for (const c of out) { const R = 9 + Math.random() * 5, m = new THREE.Mesh(WxEv.geo, WxEv.lavaMat), h = new THREE.Mesh(WxEv.geo, WxEv.crustMat);
    m.scale.set(R, 1, R * 0.8); m.position.set(c.x, c.h + 0.18, c.z); h.scale.set(R * 1.25, 1, R * 1.05); h.position.set(c.x, c.h + 0.1, c.z); const yaw = Math.random() * TAU; m.rotation.y = h.rotation.y = yaw; scene.add(h); scene.add(m);
    WxEv.lava.push({ x: c.x, z: c.z, h: c.h, R, m, cr: h }); }
};

/* every frame (from 99_main): the event's clock, its effects on the car and the world */
WxEv.tick = function (dt) {
  if (App.mode !== 'play') return;
  if (!WxEv.kind) {
    /* drain what the last storm left */
    for (let i = WxEv.pools.length - 1; i >= 0; i--) { const p = WxEv.pools[i]; p.d -= dt * 0.006; p.m.position.y = p.h - 0.5 + Math.max(0, p.d) + 0.5 * Math.min(1, p.d / 0.05); if (p.d <= -0.05) { scene.remove(p.m); WxEv.pools.splice(i, 1); } }
    if (!WxEv.on()) return; WxEv.cool -= dt; if (WxEv.cool > 0) return; WxEv.cool = 480 + Math.random() * 360;
    const tod = App.tod, dawn = tod > 4.5 && tod < 7.5, nearV = Math.hypot(Pl.x - VOLC.x, Pl.z - VOLC.z) < 4500;
    WxEv.start(dawn && Math.random() < 0.7 ? 'fog' : nearV && Math.random() < 0.4 ? 'erupt' : 'storm'); return;
  }
  WxEv.t += dt; const T = WxEv.t, D = WxEv.dur; WxEv.k = clamp(Math.min(T / 70, (D - T) / 60), 0, 1); if (T >= D) { WxEv.stop(false); return; }
  const k = WxEv.k, c = car, driving = !Foot.on && !Fly.on && !Boat.on;
  if (WxEv.kind === 'storm') {
    /* gusts: a slow wind with sharper gusts on top, across the car */
    WxEv.gust = k * (0.55 + 0.45 * noise2(App.time * 0.15, 3.3)) * (1 + 0.8 * Math.max(0, noise2(App.time * 0.9, 7.1)));
    if (driving && Math.abs(c.speed) > 1) { const wa = 0.9, f = WxEv.gust * 8 * dt; c.vx += Math.cos(wa) * f; c.vz += Math.sin(wa) * f; c.w = (c.w || 0) + Math.sin(wa - c.yaw) * WxEv.gust * 2.0 * dt; }   /* a shove across the car and a nudge to its heading; the tyres fight back */
    /* lightning: a flash now, thunder a little later */
    WxEv.flashT -= dt; WxEv.flash = Math.max(0, WxEv.flash - dt * 5);
    if (WxEv.flashT <= 0 && k > 0.5) { WxEv.flashT = 4 + Math.random() * 10; WxEv.flash = 1; const dist = 300 + Math.random() * 2500; if (Snd.ok && Snd.noiseHit) { const t0 = Snd.ctx.currentTime + dist / 343; Snd.noiseHit(t0, 2.6, 0.55 * clamp(1.6 - dist / 2500, 0.3, 1), 0, 160, Snd.sfx); Snd.noiseHit(t0 + 0.15, 1.8, 0.3, 0, 90, Snd.sfx); } }
    for (const p of WxEv.pools) { p.d = Math.min(p.max, p.d + dt * 0.005 * k); p.m.position.y = p.h - 0.5 + 0.5 * Math.min(1, p.d / 0.05) + p.d; }
  } else if (WxEv.kind === 'erupt') {
    const V = VOLC, dv = Math.hypot(Pl.x - V.x, Pl.z - V.z), near = clamp(1 - (dv - V.R) / 2500, 0, 1);
    if (near > 0.2 && App.mode === 'play') Cam.shake = Math.max(Cam.shake, near * k * (0.15 + 0.35 * Math.max(0, noise2(App.time * 2.1, 1.7))));
    /* the column over the crater */
    if (Math.random() < dt * 14 * k) emit(Part.smoke, V.x + (Math.random() - 0.5) * 40, (V.B || 30) + V.H + 10 + Math.random() * 30, V.z + (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 4, 14 + Math.random() * 10, (Math.random() - 0.5) * 4, 14, 20 + Math.random() * 12, 5, 0.12, 0.11, 0.1, 0.85, -0.2);
    /* lava bombs */
    if (Math.random() < dt * 2.2 * k) { WxEv.res(); const a = Math.random() * TAU, sp = 25 + Math.random() * 45, m = new THREE.Mesh(WxEv.bombGeo, WxEv.bombMat), s = 0.8 + Math.random() * 1.6; m.scale.setScalar(s); m.position.set(V.x, (V.B || 30) + V.H + 8, V.z); scene.add(m);
      WxEv.bombs.push({ m, vx: Math.cos(a) * sp * 0.55, vy: 40 + Math.random() * 35, vz: Math.sin(a) * sp * 0.55, s }); }
    for (let i = WxEv.bombs.length - 1; i >= 0; i--) { const b = WxEv.bombs[i], p = b.m.position; b.vy -= 9.8 * dt; p.x += b.vx * dt; p.y += b.vy * dt; p.z += b.vz * dt;
      if (Math.random() < dt * 20) emit(Part.smoke, p.x, p.y, p.z, 0, 1, 0, 2.5, 3 * b.s, 4, 0.15, 0.13, 0.12, 0.6, -0.2);
      const g = terrainHeight(p.x, p.z); if (p.y < g) { for (let j = 0; j < 10; j++) emit(Part.fire, p.x, g + 0.5, p.z, (Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6, 0.6, 1.5 * b.s, 1, 1, 0.5, 0.1, 0.9, 3);
        if (driving && Math.hypot(p.x - c.x, p.z - c.z) < 7) { c.health -= 18 * b.s; App.dmg = Math.min(1, App.dmg + 0.4); Snd.crash(10); }
        scene.remove(b.m); WxEv.bombs.splice(i, 1); } }
    /* lava on the roads: it burns */
    for (const l of WxEv.lava) { if (Math.random() < dt * 3) emit(Part.fire, l.x + (Math.random() - 0.5) * l.R, l.h + 0.4, l.z + (Math.random() - 0.5) * l.R, 0, 1.4, 0, 0.7, 1.2, 1, 1, 0.45, 0.1, 0.7, -0.5);
      if (driving && Math.hypot(c.x - l.x, c.z - l.z) < l.R * 0.9) { c.health -= 28 * dt; App.dmg = Math.min(1, App.dmg + dt); if (Math.random() < dt * 30) emit(Part.fire, c.x, c.y + 0.6, c.z, (Math.random() - 0.5), 2, (Math.random() - 0.5), 0.5, 1.2, 1, 1, 0.5, 0.1, 0.9, -0.5); if (!WxEv.lavaWarn) { WxEv.lavaWarn = 1; UI.toast('Lava! Get off it', 'bad'); } } }
    if (!WxEv.lava.some((l) => Math.hypot(c.x - l.x, c.z - l.z) < l.R)) WxEv.lavaWarn = 0;
  }
  /* flood water: drags at the car and throws up spray */
  if (driving) for (const p of WxEv.pools) { if (p.d < 0.05) continue; const dx = c.x - p.x, dz = c.z - p.z; if (dx * dx + dz * dz > p.R * p.R) continue;
    const sp = Math.hypot(c.vx, c.vz), drag = Math.exp(-dt * (0.6 + p.d * 4.5) * Math.min(1, sp / 6)); c.vx *= drag; c.vz *= drag;
    if (sp > 3 && Math.random() < dt * 40) for (const s of [-1, 1]) emit(Part.smoke, c.x + Math.cos(c.yaw) * s * 1.1, p.h + p.d + 0.2, c.z - Math.sin(c.yaw) * s * 1.1, Math.cos(c.yaw) * s * sp * 0.25 + c.vx * 0.2, 1.5 + sp * 0.12, -Math.sin(c.yaw) * s * sp * 0.25 + c.vz * 0.2, 0.9, 0.6, 2.2, 0.78, 0.78, 0.74, 0.55, 6); }
};
/* the event's share of the weather (after Biome.tick each frame) */
WxEv.atm = function (A) {
  A.fogX = 0; A.ash = 0; const k = WxEv.k; if (!WxEv.kind || k <= 0) return;
  if (WxEv.kind === 'storm') { A.rainA = Math.max(A.rainA, k); A.rain = A.rainA; A.grey = Math.max(A.grey, k * 0.9); A.over = Math.max(A.over, k); }
  else if (WxEv.kind === 'erupt') { const near = clamp(1 - (Math.hypot(Pl.x - VOLC.x, Pl.z - VOLC.z) - VOLC.R) / 3000, 0, 1) * k; A.dustA = Math.max(A.dustA, near * 0.9); A.wdust = A.dustA; A.smog = Math.max(A.smog, near * 0.8); A.over = Math.max(A.over, near * 0.6); A.ash = near; }
  else if (WxEv.kind === 'fog') { const lift = sstep(8.5, 7.0, App.tod); A.fogX = k * lift; A.mist = Math.max(A.mist, k * lift * 0.8); }
};
WxEv.light = function (L) {
  if (WxEv.kind === 'storm') { const k = WxEv.k; L.sun.intensity *= 1 - 0.75 * k; L.hemi.intensity *= 1 - 0.3 * k; env.exposure *= 1 - 0.2 * k; }
  if (WxEv.flash > 0) { L.hemi.intensity *= 1 + WxEv.flash * 4; L.sun.intensity *= 1 + WxEv.flash * 1.5; }
};
/* a storm's sky is low and dark; ash darkens it near the mountain (after Biome.atmSky) */
WxEv.sky = function (env) {
  const k = WxEv.k; if (!WxEv.kind || k <= 0) return;
  if (WxEv.kind === 'storm') { env.zen.multiplyScalar(1 - 0.55 * k); env.hor.multiplyScalar(1 - 0.42 * k); }
  else if (WxEv.kind === 'erupt') { const a = Biome.atm.ash || 0; env.zen.multiplyScalar(1 - 0.5 * a); env.hor.lerp(_wxAsh, 0.5 * a); }
};
const _wxAsh = new THREE.Color(0.32, 0.28, 0.25);
