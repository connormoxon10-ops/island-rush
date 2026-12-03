/* ================= SEASONS =================
   The island follows the calendar (Settings › World › Season: Auto uses today's date; or pick one). Each region takes the season its own way:
   - the cold north (Summit Ridge, Frostholm) is snowbound in winter, its woods gold in autumn;
   - the temperate towns (Port Marlow, Eastvale, Lakeshore, Fairhaven, Vellano, Neo Haven) get snow on the hills and frost in the valleys in
     winter, pines heavy with snow, rain turning to snow; autumn turns the oaks and birches red and gold and the grass to straw; spring puts
     blossom on some of the trees and freshens the grass;
   - the warm south (the desert, the tropics, the swamp, the savanna, the jungle, the volcano coast) barely notices.
   Two seasonal events: in winter the Winter Rally Cup runs on a snowy loop in Frostholm's hills; in summer the Beach Festival sets up on the
   sand at Cape Harlow (a stage with lights and a screen, stalls, string lights, fireworks after dark) with a Festival Sprint along the coast.
   The ground and trees are coloured when each piece of the world is built, so changing the season rebuilds what is round you. */
const SEASONS = ['spring', 'summer', 'autumn', 'winter'], SEASON_NAME = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
const SEASON_ZONE = { alpine: 'cold', tundra: 'cold', harbor: 'temp', farm: 'temp', lake: 'temp', city: 'temp', vineyard: 'temp', metro: 'temp' };
const Season = { kind: 'summer', fest: null, fw: [], fwT: 0 };
Season.pick = function () { const s = save.set.season; if (SEASONS.includes(s)) return s; const m = new Date().getMonth(); return m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; };
Season.init = function () { Season.kind = Season.pick(); };
/* the region in charge at (x, z): 'cold', 'temp' or 'warm' (the nearest town's; it leaves the Biome blend alone) */
Season.zone = function (x, z) { let b = -1, bd = 1e18; for (let i = 0; i < towns.length; i++) { const T = towns[i], d = (T.cx - x) ** 2 + (T.cz - z) ** 2; if (d < bd) { bd = d; b = i; } } const R = b >= 0 ? REG[b % REG.length] : null; return R && SEASON_ZONE[R.key] || 'warm'; };
/* the ground: called from terrainColor after the region's own colours and snow */
const _snC = new THREE.Color(0xeef1f5), _frC = new THREE.Color(0xc8d0d6), _auC = new THREE.Color(0xb8923e), _spC = new THREE.Color(0x5aa83a);
Season.ground = function (x, z, h, slope, c, n1) {
  const S = Season.kind; if (S === 'summer') return; const zn = Season.zone(x, z), flat = 1 - sstep(0.2, 0.42, slope);
  if (zn === 'warm') return;
  if (S === 'winter') {
    const line = zn === 'cold' ? -40 : 34;   /* snow down to the sea in the north, on the hills further south */
    const s = sstep(line, line + 18, h + n1 * 14) * flat; c.lerp(_frC, (1 - s) * (zn === 'cold' ? 0.5 : 0.22)); c.lerp(_snC, s * 0.95);
  } else if (S === 'autumn') c.lerp(_auC, (zn === 'cold' ? 0.35 : 0.5) * flat * (0.75 + 0.25 * n1));
  else if (S === 'spring' && zn === 'temp') c.lerp(_spC, 0.12 * flat);
};
/* a tree: maybe another kind (autumn oaks, snowy pines), maybe a different leaf colour; returns false to leave it out */
const _seaT = { kind: '', r: 1, g: 1, b: 1 };
Season.tree = function (kind, x, y, z) {
  const T = _seaT; T.kind = kind; T.r = T.g = T.b = 1; const S = Season.kind; if (S === 'summer') return T;
  const zn = Season.zone(x, z); if (zn === 'warm') return T;
  const hsh = ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1, leafy = kind === 'oak' || kind === 'birch' || kind === 'bush';
  if (S === 'autumn') { if ((kind === 'oak' || kind === 'birch') && hsh < 0.78) T.kind = 'autumn'; else if (leafy) { T.r = 1.35; T.g = 0.95; T.b = 0.55; } else if (kind === 'grass') { T.r = 1.25; T.g = 1.05; T.b = 0.6; } }
  else if (S === 'winter') {
    if (kind === 'grass' && (zn === 'cold' || y > 30)) return null;   /* under the snow */
    if (kind === 'pine' && (zn === 'cold' || y > 22 || hsh < 0.45)) T.kind = 'snowpine';
    else if (leafy) { T.r = 0.62 + 0.25 * hsh; T.g = 0.58 + 0.2 * hsh; T.b = 0.5 + 0.2 * hsh; }   /* bare and brown */
  } else if (S === 'spring' && zn === 'temp' && (kind === 'oak' || kind === 'birch') && hsh < 0.28) { T.r = 1.55; T.g = 0.95; T.b = 1.25; }   /* blossom */
  return T;
};
/* rain falls as snow in a temperate winter */
Season.wx = function (A) { if (Season.kind !== 'winter' || Season.zone(Pl.x, Pl.z) !== 'temp') return; A.snowA = Math.max(A.snowA, A.rainA * 0.9); A.snow = A.snowA; A.rainA *= 0.1; A.rain = A.rainA; };

/* ---------- the seasonal events ---------- */
Season.missions = function () {
  if (Season.kind === 'winter') {   /* a snowy rally loop in Frostholm's hills */
    const T = towns[11] || towns[4]; const rr = mulberry32(4417);
    for (let tries = 0; tries < 600; tries++) {
      const a = rr() * TAU, d = 500 + rr() * 900, cx = T.cx + Math.cos(a) * d, cz = T.cz + Math.sin(a) * d, h0 = rawHeight(cx, cz); if (h0 < 15 || h0 > 140 || townAt(cx, cz, 300)) continue;
      const R = 260 + rr() * 120, pts = []; let ok = true;
      for (let k = 0; k < 8; k++) { const aa = k * TAU / 8 + rr() * 0.3, x = cx + Math.cos(aa) * R * (0.8 + rr() * 0.4), z = cz + Math.sin(aa) * R * (0.8 + rr() * 0.4), h = terrainHeight(x, z); if (h < 4 || townAt(x, z, 80)) { ok = false; break; } pts.push({ x, z, h }); }
      if (!ok) continue; let len = 0; for (let k = 0; k < 8; k++) len += Math.hypot(pts[k].x - pts[(k + 1) % 8].x, pts[k].z - pts[(k + 1) % 8].z);
      const cps = []; for (let k = 1; k <= 8; k++) { const p = pts[k % 8]; cps.push({ x: p.x, z: p.z, h: p.h, r: 22, finish: k === 8 }); }
      missions.push({ id: 'sw1', type: 'rally', season: 'winter', from: T.name + ' hills', to: 'Loop', x: pts[0].x, z: pts[0].z, h: pts[0].h, cps, limit: len / 12 + 30, bonus: 5, reward: 1800 + Math.round(len / 3), title: '❄ Winter Rally Cup: ' + T.name, desc: 'A seasonal event: a timed loop through the snowy hills. Winter only. (' + Math.round(len) + ' m)' });
      break;
    }
  } else if (Season.kind === 'summer') {   /* the Festival Sprint, from Cape Harlow along a coast road */
    const ti = 3, L = links.find((l) => l.a === ti || l.b === ti); if (!L) return; const r = roads[L.road], dir = L.a === ti ? 1 : -1, B = towns[L.a === ti ? L.b : L.a], A = towns[ti];
    const m = { id: 'ss1', type: 'sprint', season: 'summer', road: r, dir, from: A.name, to: B.name, cps: [], s0: 50 }, sEnd = r.len - 14, span = sEnd - m.s0; routePos(m, 28, _mp); m.x = _mp.x; m.z = _mp.z; m.h = _mp.h;
    const n = Math.max(3, Math.round(span / 240)); for (let i = 1; i <= n; i++) { const s = m.s0 + span * i / n; routePos(m, s, _mp); m.cps.push({ x: _mp.x, z: _mp.z, h: _mp.h, r: 18, s, tx: _mp.tx, tz: _mp.tz, finish: i === n }); }
    m.limit = span / 40 + 14; m.bonus = 3; m.reward = 900 + Math.round(span / 5); m.title = '☀ Beach Festival Sprint: ' + A.name + ' → ' + B.name; m.desc = 'A seasonal event: from the Beach Festival to ' + B.name + ' against the clock. Summer only. (' + Math.round(r.len) + ' m)'; missions.push(m);
  }
};
/* the festival on the sand near Cape Harlow */
Season.build = function () {
  if (Season.kind !== 'summer' || Season.fest) return; const T = towns[3]; if (!T) return; let site = null;
  /* the sand: walk out from the town in every direction to the sea, and take the beach just above the waterline, flat enough for a stage,
     off the road but within reach of one; the nearest such spot wins */
  let bd = 1e9;
  for (let k = 0; k < 96; k++) { const a = k / 96 * TAU, ca = Math.cos(a), sa = Math.sin(a); let last = null;
    for (let d = T.half; d < 4500; d += 6) { const x = T.cx + ca * d, z = T.cz + sa * d, h = terrainHeight(x, z); if (h < 0.4) break; if (h >= 0.9 && h <= 3.2) last = { x, z, h, d }; else if (h > 3.2) last = null; }
    if (!last || last.d >= bd) continue; const { x, z, h } = last; let flat = true; for (const [ox, oz] of [[12, 0], [-12, 0], [0, 9], [0, -9]]) { const hh = terrainHeight(x + ox, z + oz); if (hh < 0.2 || Math.abs(hh - h) > 2) flat = false; } if (!flat || townAt(x, z, 4)) continue;
    if (!findNearestRoadPoint(x, z, _np) || _np.dist < 12 || _np.dist > 700) continue; bd = last.d; site = { x, z, h, yaw: Math.atan2(_np.x - x, _np.z - z) }; }
  if (!site) return; const g = new THREE.Group(); g.position.set(site.x, site.h, site.z); g.rotation.y = site.yaw;
  const M = (hex, e) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.7, emissive: e ? new THREE.Color(hex) : undefined, emissiveIntensity: e ? 0.9 : 0 });
  const box = new THREE.BoxGeometry(1, 1, 1), B = (m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(box, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const dk = M(0x1e2228), tr = M(0x8a8e96), wood = M(0x9a7048);
  B(dk, 0, 0.6, -6, 12, 1.2, 6);   /* the stage */
  for (const x of [-6, 6]) B(tr, x, 4, -8.8, 0.3, 8, 0.3); B(tr, 0, 8, -8.8, 12.3, 0.3, 0.3); B(tr, 0, 8, -3.2, 12.3, 0.3, 0.3); for (const x of [-6, 6]) B(tr, x, 4, -3.2, 0.3, 8, 0.3);
  /* the screen */
  const cv = mkCanvas(512, 256), x2 = cv.getContext('2d'), gr = x2.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, '#ff3a8a'); gr.addColorStop(0.5, '#ffb23a'); gr.addColorStop(1, '#3ad8ff'); x2.fillStyle = gr; x2.fillRect(0, 0, 512, 256);
  x2.fillStyle = '#fff'; x2.font = '800 72px Rajdhani, Arial, sans-serif'; x2.textAlign = 'center'; x2.fillText('BEACH FEST', 256, 130); x2.font = '600 34px Rajdhani, Arial, sans-serif'; x2.fillText('CAPE HARLOW · ALL SUMMER', 256, 190);
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; const scr = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 5.4, -8.6); g.add(scr);
  /* speaker stacks, stage lights, stalls with striped awnings, poles of string lights */
  for (const x of [-7.6, 7.6]) { B(dk, x, 1.5, -6, 1.6, 3, 1.4); B(dk, x, 3.7, -6, 1.3, 1.4, 1.1); }
  const lc_ = [0xff3a8a, 0x3ad8ff, 0xffd23a, 0x7aff5a]; for (let k = 0; k < 8; k++) B(M(lc_[k % 4], true), -5.2 + k * 1.5, 7.6, -3.4, 0.4, 0.4, 0.5);
  for (let k = 0; k < 3; k++) { const x = -10 + k * 10, z = 8; B(wood, x, 1.1, z, 3.2, 2.2, 2); const aw = new THREE.Group(); for (let s = 0; s < 6; s++) { const o = new THREE.Mesh(box, M(s % 2 ? 0xffffff : [0xe8343a, 0x2a8ad8, 0xf0a020][k])); o.position.set(-1.4 + s * 0.56, 2.5, 0.4); o.scale.set(0.56, 0.08, 2.6); o.rotation.x = 0.18; aw.add(o); } aw.position.set(x, 0, z); g.add(aw); }
  const bulbs = [], bm = [0xffe0a0, 0xff9ad0, 0xa0d8ff].map((h) => M(h, true)), sph = new THREE.SphereGeometry(0.12, 8, 6);
  for (const x of [-14, -7, 0, 7, 14]) B(wood, x, 2.5, 2, 0.15, 5, 0.15);
  for (let k = 0; k < 56; k++) { const t = k / 55, x = -14 + t * 28, seg = (t * 4) % 1, y = 4.9 - Math.sin(seg * Math.PI) * 0.7; const o = new THREE.Mesh(sph, bm[k % 3]); o.position.set(x, y, 2); g.add(o); bulbs.push(o); }
  scene.add(g); Season.fest = { g, x: site.x, z: site.z, h: site.h, yaw: site.yaw, bulbs, screen: scr };
};
/* fireworks over the festival after dark */
Season.tick = function (dt) {
  const F = Season.fest; if (!F) return; const night = App.tod > 20.5 || App.tod < 4.5, near = Math.hypot(Pl.x - F.x, Pl.z - F.z) < 1600; if (!night || !near) return;
  Season.fwT -= dt; if (Season.fwT <= 0) { Season.fwT = 0.6 + Math.random() * 1.6; Season.fw.push({ x: F.x + (Math.random() - 0.5) * 60, y: F.h + 2, z: F.z + (Math.random() - 0.5) * 60, vy: 28 + Math.random() * 10, t: 0, c: [[1, 0.3, 0.5], [0.3, 0.8, 1], [1, 0.85, 0.3], [0.5, 1, 0.4]][(Math.random() * 4) | 0] }); }
  for (let i = Season.fw.length - 1; i >= 0; i--) { const f = Season.fw[i]; f.t += dt; f.vy -= 9.8 * dt; f.y += f.vy * dt;
    if (Math.random() < 0.8) emit(Part.spark, f.x, f.y, f.z, (Math.random() - 0.5), -1, (Math.random() - 0.5), 0.4, 0.25, 0.2, 1, 0.8, 0.5, 0.9, 2);
    if (f.vy < 2) { const c = f.c; for (let k = 0; k < 60; k++) { const a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), s = 9 + Math.random() * 5; emit(Part.spark, f.x, f.y, f.z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, 1.4 + Math.random() * 0.6, 1.1, 0.3, c[0] * 2, c[1] * 2, c[2] * 2, 1, 4); }
      if (Snd.ok && Snd.noiseHit) Snd.noiseHit(Snd.ctx.currentTime + Math.hypot(Pl.x - f.x, Pl.z - f.z) / 343, 0.6, 0.25, 0, 900, Snd.sfx); Season.fw.splice(i, 1); } }
};
/* a new season picked in Settings: rebuild the world round you (ground, trees, the far hills) */
Season.apply = function () {
  const k = Season.pick(); if (k === Season.kind) return; Season.kind = k;
  for (const [key, ch] of Chunks.map) { Chunks.group.remove(ch.group); ch.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); Chunks.map.delete(key); }
  Chunks.dirty = true; if (Far.group) { scene.remove(Far.group); Far.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); buildFarWorld(); scene.add(Far.group); }
  if (k === 'summer') Season.build(); else if (Season.fest) { scene.remove(Season.fest.g); Season.fest = null; }
  loadAround(Pl.x, Pl.z, 16); UI.toast(SEASON_NAME[k] + ' on the island' + (k === 'winter' || k === 'summer' ? ' · its seasonal event appears next time you start the game' : ''), 'info');
};
