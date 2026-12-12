/* ===== The derelict station (Sta): dock at the station in orbit (15_secretorb.js) and press E to board it. A first-person horror level:
   dark halls with failing lights and your flashlight, crawlers that burst out of vents, a hunter that stalks you between sections (lock doors to
   hold it back), and the queen in the reactor core. Weapons: the suit's arm blaster (recharges) and a pulse rifle found in the armory (scarce
   ammo). Health packs and ammo lie about. Beaten aliens spew green goo and dissolve. If they get you, you're dragged off into the dark and start
   again at the last checkpoint. Beat the queen (her five glowing sacs, then lure her onto the reactor vent and hit the switch) and the Anomaly
   gets the Bio-shell livery. W/A/S/D move, mouse (click to capture) or arrows look, Shift runs, click/F fires, Q swaps weapon, R reloads,
   E uses (doors, the switch, the airlock), Esc pauses. ===== */
const Sta = { on: false, CELL: 3, WALLH: 3.1, EYE: 1.6, W: 34, H: 28, lv: 'station' };
/* two levels run on this engine: the derelict station, and the biolab under Fairhaven (15_secretlab.js). Each keeps its own map and built scene;
   switching swaps them in and out of these fields. */
Sta.LKEYS = ['ROOMS', 'DOORS', 'CPS', 'PICK', 'VENT', 'CONSOLE', 'W', 'H', 'g', 'room', 'scene', 'amb', 'lamps', 'lampMesh', 'pool', 'flash', 'fill', 'doors', 'doorAt', 'tanks', 'ventG', 'ventRing', 'ventBlades', 'ventHole', 'console', 'btn', 'gooM', 'splatM', 'dustM', 'puddles', 'ghostM', 'dist', 'distH', 'aliens', 'blobs', 'dusts', 'picks', 'spits'];
Sta.cache = {};
Sta.useLevel = function (lv) {
  if (Sta.lv === lv) return; const o = Sta.cache[Sta.lv] = {}; for (const k of Sta.LKEYS) o[k] = Sta[k];
  Sta.lv = lv; const n = Sta.cache[lv]; if (n) { for (const k of Sta.LKEYS) Sta[k] = n[k]; return; }
  for (const k of Sta.LKEYS) Sta[k] = undefined; const L = lv === 'lab' ? Lab : Sta.ST; Object.assign(Sta, { ROOMS: L.ROOMS, DOORS: L.DOORS, CPS: L.CPS, PICK: L.PICK, VENT: L.VENT, CONSOLE: L.CONSOLE, W: L.W, H: L.H });
};
const _stV = new THREE.Vector3(), _stW = new THREE.Vector3(), _stR = new THREE.Raycaster();
/* the plan, in 3 m cells: rooms and halls carved out of solid; [x, z, w, h, name] */
Sta.ROOMS = [[1, 1, 3, 3, 'airlock'], [4, 2, 9, 1, 'hall A'], [13, 1, 5, 4, 'crew quarters'], [15, 5, 1, 5, 'hall B'], [11, 10, 9, 4, 'lab'], [9, 12, 2, 1, 'armory hall'], [5, 11, 4, 3, 'armory'],
  [20, 12, 11, 1, 'long hall'], [30, 13, 1, 6, 'hall E'], [26, 19, 6, 4, 'med bay'], [24, 20, 2, 1, 'hall H'], [18, 19, 6, 5, 'hydroponics'], [12, 21, 6, 1, 'core hall'], [2, 16, 10, 10, 'reactor core']];
Sta.DOORS = [[4, 2, 'x'], [15, 6, 'z'], [9, 12, 'x'], [24, 12, 'x'], [25, 20, 'x'], [13, 21, 'x']];
Sta.CPS = [{ i: 2, j: 2, yaw: -Math.PI / 2 }, { i: 15, j: 8, yaw: Math.PI }, { i: 29, j: 20, yaw: Math.PI / 2 }, { i: 16, j: 21, yaw: Math.PI / 2 }];
Sta.PICK = [['H', 17, 4, 0], ['R', 5, 12, 1], ['A', 6, 13, 1], ['H', 8, 11, 1], ['A', 14, 13, 1], ['A', 28, 12, 1], ['H', 27, 21, 2], ['A', 28, 22, 2], ['A', 19, 23, 2], ['H', 22, 19, 2], ['A', 17, 21, 3], ['H', 3, 17, 3], ['A', 11, 25, 3], ['H', 2, 25, 3], ['H', 11, 16, 3], ['A', 2, 16, 3], ['H', 7, 25, 3], ['A', 10, 22, 3]];
Sta.VENT = { i: 6, j: 21 }; Sta.CONSOLE = { i: 11, j: 17 };
Sta.ST = { ROOMS: Sta.ROOMS, DOORS: Sta.DOORS, CPS: Sta.CPS, PICK: Sta.PICK, VENT: Sta.VENT, CONSOLE: Sta.CONSOLE, W: 34, H: 28 };
Sta.cx = (i) => (i + 0.5) * Sta.CELL; Sta.cz = (j) => (j + 0.5) * Sta.CELL;

/* ---------- textures ---------- */
Sta.tex = function (kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), rn = (a, b) => a + Math.random() * (b - a);
  if (kind === 'wall') { g.fillStyle = '#3a4146'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2b3135'; g.fillRect(0, 0, 128, 10); g.fillRect(0, 118, 128, 10); g.strokeStyle = '#1c2124'; g.lineWidth = 2; g.strokeRect(6, 14, 116, 100); g.strokeRect(6, 14, 56, 100);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,' + rn(0.05, 0.18) + ')'; g.fillRect(rn(0, 128), rn(0, 128), rn(2, 30), rn(1, 6)); } g.fillStyle = '#c8a020'; g.fillRect(0, 112, 128, 3); }
  if (kind === 'floor') { g.fillStyle = '#1b1f22'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2a3034'; for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) g.fillRect(x + 2, y + 2, 12, 12); g.fillStyle = '#0e1012'; for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) g.fillRect(x + 5, y + 5, 6, 6); }
  if (kind === 'ceil') { g.fillStyle = '#16191b'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#0b0d0e'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 16 + i * 32); g.lineTo(128, 16 + i * 32); g.stroke(); } }
  if (kind === 'resin') { g.fillStyle = '#0d1210'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { const gr = g.createRadialGradient(rn(0, 128), rn(0, 128), 0, 64, 64, 0); void gr; g.fillStyle = 'rgba(' + (20 + rn(0, 20)) + ',' + (40 + rn(0, 30)) + ',30,0.8)'; g.beginPath(); g.arc(rn(0, 128), rn(0, 128), rn(6, 22), 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(110,255,140,0.55)'; g.lineWidth = 1.5; for (let i = 0; i < 8; i++) { g.beginPath(); let x = rn(0, 128), y = rn(0, 128); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rn(-20, 20); y += rn(-20, 20); g.lineTo(x, y); } g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
};
Sta.glowTex = function (r, gC, b) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(' + r + ',' + gC + ',' + b + ',0.7)'); gr.addColorStop(1, 'rgba(' + r + ',' + gC + ',' + b + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

/* ---------- building the station (once) ---------- */
Sta.build = function () {
  const W = Sta.W, H = Sta.H, C = Sta.CELL, WH = Sta.WALLH, g = Sta.g = new Uint8Array(W * H), room = Sta.room = new Int8Array(W * H).fill(-1);
  Sta.ROOMS.forEach((r, k) => { for (let j = r[1]; j < r[1] + r[3]; j++) for (let i = r[0]; i < r[0] + r[2]; i++) { g[j * W + i] = 1; room[j * W + i] = k; } });
  const S = Sta.scene = new THREE.Scene(); S.background = new THREE.Color(0x000000); S.fog = new THREE.Fog(0x000000, 3, 30);
  Sta.amb = new THREE.AmbientLight(0x334044, 0.12); S.add(Sta.amb); S.add(new THREE.HemisphereLight(0x2a3438, 0x050606, 0.12));
  const LAB = Sta.lv === 'lab', TX = (k) => LAB ? Lab.tex(k) : Sta.tex(k), wallM = new THREE.MeshStandardMaterial({ map: TX('wall'), roughness: LAB ? 0.5 : 0.75, metalness: LAB ? 0.1 : 0.35 }), floorM = new THREE.MeshStandardMaterial({ map: TX('floor'), roughness: 0.6, metalness: LAB ? 0.2 : 0.6 }), ceilM = new THREE.MeshStandardMaterial({ map: TX('ceil'), roughness: 0.9, metalness: 0.2 });
  const ribM = new THREE.MeshStandardMaterial({ color: lc(0x15191c), roughness: 0.6, metalness: 0.6 }), resinM = new THREE.MeshStandardMaterial({ map: Sta.tex('resin'), roughness: 0.25, metalness: 0.1, emissive: lc(0x0a2a12), emissiveIntensity: 0.6 });
  const walls = [], floors = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (g[j * W + i]) { floors.push([i, j]); continue; } let edge = false; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < W && b < H && g[b * W + a]) edge = true; } if (edge) walls.push([i, j]); }
  const M = new THREE.Matrix4(), inst = (geo, mat, list, fn) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, k) => { fn(M, q); m.setMatrixAt(k, M); }); m.instanceMatrix.needsUpdate = true; S.add(m); return m; };
  inst(new THREE.BoxGeometry(C, WH, C), wallM, walls, (m, q) => m.makeTranslation(Sta.cx(q[0]), WH / 2, Sta.cz(q[1])));
  const fl = new THREE.PlaneGeometry(C, C); fl.rotateX(-Math.PI / 2); inst(fl, floorM, floors, (m, q) => m.makeTranslation(Sta.cx(q[0]), 0, Sta.cz(q[1])));
  const ce = new THREE.PlaneGeometry(C, C); ce.rotateX(Math.PI / 2); inst(ce, ceilM, floors, (m, q) => m.makeTranslation(Sta.cx(q[0]), WH, Sta.cz(q[1])));
  /* ribs across the halls (every cell in a one-wide hall), pipes along some walls */
  const ribs = []; for (const [i, j] of floors) { const nX = Sta.open(i - 1, j) || Sta.open(i + 1, j), nZ = Sta.open(i, j - 1) || Sta.open(i, j + 1); if (!Sta.open(i - 1, j) && !Sta.open(i + 1, j) && nZ) ribs.push([i, j, 0]); else if (!Sta.open(i, j - 1) && !Sta.open(i, j + 1) && nX) ribs.push([i, j, 1]); }
  const ribG = new THREE.BoxGeometry(C + 0.1, 0.22, 0.3); inst(ribG, ribM, ribs, (m, q) => { m.makeRotationY(q[2] ? Math.PI / 2 : 0); m.setPosition(Sta.cx(q[0]), WH - 0.11, Sta.cz(q[1])); });
  const postG = new THREE.BoxGeometry(0.28, WH, 0.3), posts = []; for (const q of ribs) for (const s of [-1, 1]) posts.push([q[0], q[1], q[2], s]);
  inst(postG, ribM, posts, (m, q) => { const off = s => s * (C / 2 - 0.14); m.makeRotationY(q[2] ? Math.PI / 2 : 0); m.setPosition(Sta.cx(q[0]) + (q[2] ? 0 : off(q[3])), WH / 2, Sta.cz(q[1]) + (q[2] ? off(q[3]) : 0)); });
  /* the lamps: a panel in the ceiling of every other cell; a few real lights follow the player round the nearest ones */
  Sta.lamps = []; floors.forEach(([i, j], k) => { if ((i + j) % 2 === 0 && k % 1 === 0) Sta.lamps.push({ i, j, x: Sta.cx(i), z: Sta.cz(j), ph: Math.random() * 50, bad: Math.random() < (LAB ? 0.5 : 0.35), red: false, on: 1 }); });
  if (!LAB) for (const L of Sta.lamps) { const rm = Sta.ROOMS[room[L.j * W + L.i]][4]; if (rm === 'long hall' || rm === 'core hall' || rm === 'reactor core') L.red = (L.i + L.j) % 4 === 0; }
  const lg = new THREE.BoxGeometry(1.2, 0.06, 0.4); Sta.lampMesh = inst(lg, new THREE.MeshBasicMaterial({ color: 0xffffff }), Sta.lamps, (m, q) => m.makeTranslation(q.x, WH - 0.04, q.z));
  Sta.lampMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Sta.lamps.length * 3), 3);
  Sta.pool = []; for (let k = 0; k < 6; k++) { const L = new THREE.PointLight(0xcfe6ff, 0, 9, 2); S.add(L); Sta.pool.push(L); }
  /* the flashlight, and a faint fill round you */
  Sta.flash = new THREE.SpotLight(0xfff2dc, 10.0, LAB ? 20 : 45, LAB ? 0.4 : 0.62, 0.35, 1.0); S.add(Sta.flash);   /* the lab's torch is weaker: shorter and narrower */ S.add(Sta.flash.target); Sta.fill = new THREE.PointLight(0x8aa0b0, LAB ? 0.15 : 0.5, 7, 2); S.add(Sta.fill);
  /* doors: sliding panels with a light that shows locked (red) or open (green) */
  const doorM = new THREE.MeshStandardMaterial({ color: lc(0x5a4a2a), roughness: 0.5, metalness: 0.7 }), stripe = new THREE.MeshStandardMaterial({ color: lc(0x111111), roughness: 0.5, metalness: 0.5 });
  Sta.doors = Sta.DOORS.map(([i, j, ax]) => { const G = new THREE.Group(); G.position.set(Sta.cx(i), 0, Sta.cz(j)); if (ax === 'z') G.rotation.y = Math.PI / 2; S.add(G);
    const L = new THREE.Mesh(new THREE.BoxGeometry(0.25, WH - 0.2, C / 2), doorM), R = L.clone(); L.position.set(0, (WH - 0.2) / 2, -C / 4); R.position.set(0, (WH - 0.2) / 2, C / 4); G.add(L); G.add(R);
    for (const p of [L, R]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.3, C / 2), stripe); s.position.y = 0.6 - (WH - 0.2) / 2; p.add(s); }
    const lt = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.5), new THREE.MeshBasicMaterial({ color: 0x40ff70 })); lt.position.set(0, WH - 0.3, 0); G.add(lt);
    return { i, j, ax, G, L, R, lt, open: 0, lock: 0, forced: false, bang: 0 }; });
  Sta.doorAt = new Map(); Sta.doors.forEach((d) => Sta.doorAt.set(d.j * W + d.i, d));
  /* props: bunks, lab benches, crates, grow tanks, med beds; alien resin creeping over the walls nearer the core */
  const P = (geo, m, x, y, z, ry) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry || 0; S.add(o); return o; }, metal = new THREE.MeshStandardMaterial({ color: lc(0x50585e), roughness: 0.6, metalness: 0.6 }), crateM = new THREE.MeshStandardMaterial({ color: lc(0x4a5040), roughness: 0.8, metalness: 0.3 });
  Sta.tanks = []; Sta.ventG = null; if (LAB) Lab.props(S, P, floors, room); else {
  for (let k = 0; k < 4; k++) { P(new THREE.BoxGeometry(2.0, 0.12, 0.9), metal, Sta.cx(13) + k * 3.2 + 0.4, 0.6, Sta.cz(1) - 0.6); P(new THREE.BoxGeometry(2.0, 0.12, 0.9), metal, Sta.cx(13) + k * 3.2 + 0.4, 1.7, Sta.cz(1) - 0.6); }
  for (let k = 0; k < 3; k++) P(new THREE.BoxGeometry(3.6, 0.9, 1.2), metal, Sta.cx(12) + k * 7, 0.45, Sta.cz(10) - 0.6);
  for (const [i, j] of [[5, 13], [8, 13], [19, 13], [11, 13], [27, 22], [31, 19]]) P(new THREE.BoxGeometry(1.2, 1.2, 1.2), crateM, Sta.cx(i) + 0.6, 0.6, Sta.cz(j) + 0.5, Math.random());
  const tankM = new THREE.MeshStandardMaterial({ color: lc(0x204030), roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.55, emissive: lc(0x1a6030), emissiveIntensity: 0.6 });
  for (const [i, j] of [[19, 20], [22, 22], [20, 23], [23, 19]]) { const t = P(new THREE.CylinderGeometry(0.8, 0.8, 2.4, 16), tankM.clone(), Sta.cx(i), 1.2, Sta.cz(j)); Sta.tanks.push({ m: t, i, j, broke: false }); }
  for (const [i, j] of [[27, 19], [29, 22]]) P(new THREE.BoxGeometry(1.0, 0.7, 2.2), new THREE.MeshStandardMaterial({ color: lc(0xb8c0c4), roughness: 0.5 }), Sta.cx(i), 0.45, Sta.cz(j));
  for (let k = 0; k < 40; k++) { const [i, j] = floors[(Math.random() * floors.length) | 0], rm = Sta.ROOMS[room[j * W + i]][4]; if (!/core|hydro|core hall|med/.test(rm)) continue; const b = P(new THREE.SphereGeometry(1, 12, 8), resinM, Sta.cx(i) + (Math.random() - 0.5) * 2.4, Math.random() < 0.5 ? WH : 0, Sta.cz(j) + (Math.random() - 0.5) * 2.4); b.scale.set(0.6 + Math.random(), 0.25 + Math.random() * 0.3, 0.6 + Math.random()); }
  /* the reactor vent in the core floor, and the switch on the wall */
  const vx = Sta.cx(Sta.VENT.i), vz = Sta.cz(Sta.VENT.j); Sta.ventG = new THREE.Group(); Sta.ventG.position.set(vx, 0.02, vz); S.add(Sta.ventG);
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.7, 48), new THREE.MeshBasicMaterial({ color: 0xffb020 })); ring.rotation.x = -Math.PI / 2; Sta.ventG.add(ring); Sta.ventRing = ring;
  Sta.ventBlades = []; for (let k = 0; k < 8; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 1.6), new THREE.MeshStandardMaterial({ color: lc(0x2a2e30), roughness: 0.5, metalness: 0.8 })); const p = new THREE.Group(); p.rotation.y = k / 8 * TAU; b.position.x = 2.1; p.add(b); Sta.ventG.add(p); Sta.ventBlades.push(b); }
  Sta.ventHole = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshBasicMaterial({ color: 0x000000 })); Sta.ventHole.rotation.x = -Math.PI / 2; Sta.ventHole.position.y = -0.01; Sta.ventG.add(Sta.ventHole);
  const kx = Sta.cx(Sta.CONSOLE.i) + 1.2, kz = Sta.cz(Sta.CONSOLE.j); Sta.console = P(new THREE.BoxGeometry(0.5, 1.3, 1.2), metal, kx, 0.65, kz); Sta.btn = P(new THREE.BoxGeometry(0.1, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xff3020 }), kx - 0.3, 1.1, kz);
  }
  /* pickups */
  Sta.pickM = { H: new THREE.MeshStandardMaterial({ color: lc(0xe8ecef), emissive: lc(0x206040), roughness: 0.4 }), A: new THREE.MeshStandardMaterial({ color: lc(0x3a4a3a), emissive: lc(0x205020), roughness: 0.5, metalness: 0.5 }), R: new THREE.MeshStandardMaterial({ color: lc(0x2a2e33), roughness: 0.4, metalness: 0.7 }) };
  Sta.crossM = new THREE.MeshBasicMaterial({ color: 0x40ff70 }); Sta.halo = Sta.glowTex(80, 255, 120);
  /* goo: blobs that fly and splat into puddles */
  /* (the lab's experiments ooze pale grey instead of the aliens' green) */
  Sta.gooM = new THREE.MeshStandardMaterial({ color: lc(LAB ? 0xd8d2c8 : 0x5cff4a), emissive: lc(LAB ? 0x2a2620 : 0x1a8010), emissiveIntensity: 0.8, roughness: 0.15, metalness: 0 }); Sta.gooG = new THREE.SphereGeometry(1, 8, 6);
  Sta.splatM = new THREE.MeshStandardMaterial({ color: lc(LAB ? 0xc8c2b6 : 0x48e83a), emissive: lc(LAB ? 0x1c1a16 : 0x146a0c), emissiveIntensity: 0.6, roughness: 0.1, transparent: true, opacity: 0.85, depthWrite: false }); Sta.splatG = new THREE.CircleGeometry(1, 14); Sta.splatG.rotateX(-Math.PI / 2);
  Sta.dustM = new THREE.SpriteMaterial({ map: LAB ? Sta.glowTex(230, 225, 210) : Sta.glowTex(110, 255, 120), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  if (!Sta.vm) Sta.buildView();
};
Sta.open = (i, j) => i >= 0 && j >= 0 && i < Sta.W && j < Sta.H && Sta.g[j * Sta.W + i] === 1;

/* ---------- the view model: the rifle in your right hand, the suit arm blaster on your left, drawn on top ---------- */
Sta.buildView = function () {
  const V = Sta.vm = new THREE.Scene(); V.add(new THREE.AmbientLight(0xffffff, 0.5)); const k = new THREE.DirectionalLight(0xfff0dd, 1.3); k.position.set(0.5, 1, 1); V.add(k); const k2 = new THREE.DirectionalLight(0x9fd8ff, 0.5); k2.position.set(-1, 0.3, -0.5); V.add(k2);
  Sta.vmCam = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
  const m = (geo, mat, p, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); p.add(o); return o; };
  const gm = new THREE.MeshStandardMaterial({ color: lc(0x6a737c), roughness: 0.35, metalness: 0.6 }), gd = new THREE.MeshStandardMaterial({ color: lc(0x2a2f34), roughness: 0.5, metalness: 0.5 }), gl = new THREE.MeshBasicMaterial({ color: 0x7dff9a });
  const R = Sta.rifle = new THREE.Group(); V.add(R); m(new THREE.BoxGeometry(0.09, 0.11, 0.55), gm, R, 0, 0, -0.1); m(new THREE.BoxGeometry(0.06, 0.16, 0.08), gm, R, 0, -0.1, 0.05, -0.3); m(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 10), gm, R, 0, 0.02, -0.48, Math.PI / 2);
  m(new THREE.BoxGeometry(0.05, 0.04, 0.2), gd, R, 0, 0.075, -0.15); Sta.ammoBar = m(new THREE.BoxGeometry(0.006, 0.03, 0.14), gl, R, 0.047, 0.02, -0.05); m(new THREE.BoxGeometry(0.05, 0.12, 0.06), gd, R, 0, -0.1, -0.2);
  Sta.mzR = new THREE.Sprite(new THREE.SpriteMaterial({ map: Sta.glowTex(255, 220, 140), blending: THREE.AdditiveBlending, depthWrite: false })); Sta.mzR.position.set(0, 0.02, -0.66); Sta.mzR.scale.setScalar(0.25); R.add(Sta.mzR);
  R.position.set(0.24, -0.21, -0.5);
  const A = Sta.arm = new THREE.Group(); V.add(A); const wm = new THREE.MeshStandardMaterial({ color: lc(0xf3f0f7), roughness: 0.3, metalness: 0.15 }), vm = new THREE.MeshStandardMaterial({ color: lc(0x9a55ff), roughness: 0.3, emissive: lc(0x5a1aa8) });
  m(new THREE.CylinderGeometry(0.07, 0.075, 0.5, 14), wm, A, 0, 0, 0, Math.PI / 2 - 0.12, 0, 0.18); m(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 14), vm, A, 0.02, 0.03, -0.25, Math.PI / 2 - 0.12, 0, 0.18);
  A.scale.setScalar(0.72); Sta.blCore = m(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc49bff }), A, 0.045, 0.05, -0.32); A.position.set(-0.28, -0.23, -0.5);
  Sta.mzB = new THREE.Sprite(new THREE.SpriteMaterial({ map: Sta.glowTex(190, 140, 255), blending: THREE.AdditiveBlending, depthWrite: false })); Sta.mzB.position.set(0.05, 0.05, -0.38); Sta.mzB.scale.setScalar(0.22); A.add(Sta.mzB);
};

/* ---------- the aliens ---------- */
Sta.mats = function () { if (Sta.am) return Sta.am; const s = (c, r, m, e, ei) => { const o = { color: lc(c), roughness: r, metalness: m, emissiveIntensity: ei || 1 }; if (e) o.emissive = lc(e); return new THREE.MeshStandardMaterial(o); };
  return (Sta.am = { shell: s(0x14181a, 0.25, 0.4), shell2: s(0x22282a, 0.35, 0.3), eye: new THREE.MeshBasicMaterial({ color: 0x7dff9a }), vio: new THREE.MeshBasicMaterial({ color: 0xb070ff }), claw: s(0x2a2630, 0.2, 0.6) }); };
Sta.limb = function (p, m, a, b, r) { const d = _stV.subVectors(b, a), o = new THREE.Mesh(Sta.CYL || (Sta.CYL = new THREE.CylinderGeometry(1, 1, 1, 8)), m); o.position.copy(a).addScaledVector(d, 0.5); o.scale.set(r, d.length(), r); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); p.add(o); return o; };
Sta.ball = function (p, m, x, y, z, sx, sy, sz, rx) { const o = new THREE.Mesh(Sta.SPH || (Sta.SPH = new THREE.SphereGeometry(1, 14, 10)), m); o.position.set(x, y, z); o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); o.rotation.x = rx || 0; p.add(o); return o; };
Sta.mkCrawler = function () { const M = Sta.mats(), G = new THREE.Group(), B = new THREE.Group(); G.add(B); B.position.y = 0.32; const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  Sta.ball(B, M.shell, 0, 0, 0, 0.38, 0.16, 0.55); for (let i = 0; i < 3; i++) Sta.ball(B, M.shell2, 0, 0.1, -0.25 + i * 0.2, 0.24, 0.06, 0.1); Sta.ball(B, M.shell, 0, 0.02, 0.55, 0.2, 0.12, 0.18);
  for (const [x, y] of [[-0.07, 0.07], [0.07, 0.07], [-0.11, 0.02], [0.11, 0.02]]) Sta.ball(B, M.eye, x, 0.04 + y * 0.4, 0.7, 0.035);
  let pv = V3(0, 0.05, -0.5); for (let i = 1; i <= 4; i++) { const a = i / 4, nv = V3(0, 0.05 + Math.sin(a * 2.6) * 0.45, -0.5 - Math.sin(a * 1.6) * 0.5); Sta.limb(B, M.shell2, pv, nv, 0.05 * (1 - a * 0.6)); pv = nv; } Sta.ball(B, M.eye, pv.x, pv.y, pv.z, 0.06);
  const legs = []; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const L = new THREE.Group(); L.position.set(sd * 0.3, 0, 0.3 - i * 0.3); B.add(L); const k = V3(sd * 0.45, 0.25, 0), f = V3(sd * 0.8, -0.32, (1 - i) * 0.1); Sta.limb(L, M.shell2, V3(0, 0, 0), k, 0.035); Sta.limb(L, M.shell2, k, f, 0.025); legs.push({ L, sd, i }); }
  G.userData = { B, legs }; return G; };
Sta.mkHunter = function () { const M = Sta.mats(), G = new THREE.Group(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), spine = new THREE.MeshStandardMaterial({ color: lc(0x1a1520), roughness: 0.3, metalness: 0.4, emissive: lc(0x4a2080), emissiveIntensity: 0.6 });
  const T = new THREE.Group(); G.add(T); for (let i = 0; i < 7; i++) { const y = 1.45 + i * 0.14, z = -0.1 + i * 0.07, r = new THREE.Mesh(new THREE.TorusGeometry(0.22 - i * 0.01, 0.08, 8, 16), M.shell); r.position.set(0, y, z); r.rotation.x = Math.PI / 2 - 0.5; T.add(r); const sp = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 8), spine); sp.position.set(0, y + 0.05, z - 0.2); sp.scale.set(0.06, 0.38, 0.06); sp.rotation.x = -1.1; T.add(sp); }
  Sta.ball(T, M.shell, 0, 1.38, -0.12, 0.22, 0.2, 0.2); Sta.limb(T, M.shell2, V3(0, 2.3, 0.3), V3(0, 2.42, 0.42), 0.1);
  const hd = new THREE.Group(); hd.position.set(0, 2.42, 0.42); T.add(hd); Sta.ball(hd, M.shell, 0, 0, 0.22, 0.2, 0.17, 0.5, 0.35); const slit = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.03), M.vio); slit.position.set(0, 0.05, 0.62); slit.rotation.x = 0.35; hd.add(slit);
  const legs = [], arms = []; for (const sd of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(sd * 0.16, 1.32, -0.1); G.add(hip); const kn = new THREE.Group(); kn.position.set(sd * 0.06, -0.47, 0.38); hip.add(kn);
    Sta.limb(hip, M.shell2, V3(0, 0, 0), V3(sd * 0.06, -0.47, 0.38), 0.12); Sta.ball(kn, M.shell, 0, 0, 0, 0.13); Sta.limb(kn, M.shell2, V3(0, 0, 0), V3(-sd * 0.02, -0.55, -0.5), 0.085); Sta.limb(kn, M.shell2, V3(-sd * 0.02, -0.55, -0.5), V3(-sd * 0.02, -0.83, -0.16), 0.07); legs.push({ hip, kn, sd });
    const sh = new THREE.Group(); sh.position.set(sd * 0.24, 2.2, 0.18); T.add(sh); Sta.limb(sh, M.shell2, V3(0, 0, 0), V3(sd * 0.26, -0.55, 0.27), 0.075); Sta.limb(sh, M.shell2, V3(sd * 0.26, -0.55, 0.27), V3(sd * 0.18, -1.05, 0.57), 0.06); Sta.limb(sh, M.claw, V3(sd * 0.18, -1.05, 0.57), V3(sd * 0.11, -1.25, 0.87), 0.035); arms.push({ sh, sd }); }
  G.userData = { T, hd, legs, arms, spine }; return G; };
Sta.mkQueen = function () { const M = Sta.mats(), G = new THREE.Group(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), sacM = new THREE.MeshStandardMaterial({ color: lc(0xff7a4a), emissive: lc(0xff5a20), emissiveIntensity: 1, roughness: 0.3 });
  Sta.ball(G, M.shell, 0, 2.0, -1.1, 1.1, 0.95, 1.5); for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.9 - Math.abs(i - 2) * 0.15, 0.06, 8, 20), M.shell2); r.position.set(0, 2.0, -1.9 + i * 0.4); r.scale.y = 1.05; G.add(r); }
  const sacs = [[0, 3.0, -1.0], [-0.95, 2.5, -1.4], [0.95, 2.5, -1.4], [-0.8, 2.75, -0.4], [0.8, 2.75, -0.4]].map(([x, y, z]) => ({ m: Sta.ball(G, sacM.clone(), x, y, z, 0.3), hp: 30, p: V3(x, y, z) }));
  Sta.ball(G, M.shell, 0, 2.4, 0.4, 0.55, 0.6, 0.5); const hd = new THREE.Group(); hd.position.set(0, 3.2, 0.85); G.add(hd); Sta.ball(hd, M.shell, 0, 0, 0.15, 0.3, 0.24, 0.45, 0.2); const eye = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), M.eye); eye.position.set(0, 0.06, 0.58); eye.rotation.x = 0.2; hd.add(eye);
  const tend = []; for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4, T = new THREE.Group(); T.position.set(Math.sin(a) * 0.25, 0.18, -0.05); hd.add(T); tend.push(T); let pv = V3(0, 0, 0); for (let k = 1; k <= 4; k++) { const nv = V3(Math.sin(a) * k * 0.18, k * 0.22, -k * 0.16); Sta.limb(T, M.shell2, pv, nv, 0.05 * (1 - k * 0.18)); pv = nv; } }
  const legs = []; for (const sd of [-1, 1]) { for (let i = 0; i < 3; i++) { const L = new THREE.Group(); L.position.set(sd * 0.6, 1.7, 0.2 - i * 0.7); G.add(L); const kn = V3(sd * 0.9, -0.1, 0.1 - i * 0.1), ft = V3(sd * 1.3, -1.7, 0.2 - i * 0.2); Sta.limb(L, M.shell2, V3(0, 0, 0), kn, 0.09); Sta.limb(L, M.shell2, kn, ft, 0.07); legs.push({ L, sd, i }); }
    const A = new THREE.Group(); A.position.set(sd * 0.5, 2.7, 0.6); G.add(A); Sta.limb(A, M.shell2, V3(0, 0, 0), V3(sd * 0.7, -0.4, 0.8), 0.12); Sta.limb(A, M.shell2, V3(sd * 0.7, -0.4, 0.8), V3(sd * 0.4, -1.1, 1.5), 0.1); const cl = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 10), M.claw); cl.position.set(sd * 0.4, -1.3, 1.6); cl.scale.set(0.12, 0.6, 0.12); cl.rotation.x = 0.9; A.add(cl); legs.push({ A, sd, arm: true }); }
  G.userData = { sacs, hd, tend, legs, sacM, eye }; return G; };
/* a fresh alien: kind 'c' crawler, 'h' hunter, 'q' queen */
Sta.spawn = function (kind, x, z, opt) {
  opt = opt || {}; const m = kind === 'c' ? Sta.mkCrawler() : kind === 'h' ? Sta.mkHunter() : kind === 'q' ? Sta.mkQueen() : Lab.mk(kind); m.position.set(x, opt.y || 0, z); Sta.scene.add(m);
  const K = Lab.KIND[kind], a = { kind, m, x, z, y: opt.y || 0, vy: 0, yaw: Math.random() * TAU, hp: K ? K.hp : kind === 'c' ? 30 : kind === 'h' ? 420 : 1, r: K ? K.r : kind === 'c' ? 0.55 : kind === 'h' ? 0.6 : 2.2, state: opt.state || 'idle', t: 0, ph: Math.random() * 9, cool: 0, drop: !!opt.drop, dead: false, sec: opt.sec || 0 };
  if (opt.drop) { a.y = Sta.WALLH - 0.4; a.vy = 0; } if (opt.ceil) { a.ceil = true; a.y = Sta.WALLH; } Sta.aliens.push(a); return a;
};

/* ---------- entering and leaving ---------- */
Sta.SV = () => { if (Sta.lv === 'lab') return Lab.SV(); const O = Orbit.S(); return O.sta || (O.sta = { cp: 0, won: false, tries: 0 }); };
Sta.enter = function (lv) {
  if (Sta.on) return; Sta.useLevel(lv || 'station'); if (!Sta.scene) Sta.build(); const sv = Sta.SV();
  Sta.on = true; App.mode = 'station'; Sta.paused = false; Sta.cam0 = { fov: camera.fov, near: camera.near, far: camera.far, order: camera.rotation.order };
  camera.near = 0.05; camera.far = 60; camera.fov = 75; camera.rotation.order = 'YXZ'; camera.updateProjectionMatrix();
  document.body.classList.add('station'); Sta.ui(true); if (Sta.lv === 'lab') { Lab.enter(sv); return; } Sta.reset(sv.won ? 0 : sv.cp);
  UI.toast(sv.won ? 'The station is quiet now. E at the airlock to leave' : sv.cp ? 'Back aboard · checkpoint ' + sv.cp : 'ABOARD THE STATION · click to look with the mouse · find what happened here', sv.won ? 'info' : 'good');
  Sta.say(sv.won ? 'The queen is gone. Explore, or leave by the airlock (E).' : 'Find out what happened to the crew. Something is moving in the vents.');
};
Sta.exit = function () {
  if (!Sta.on) return; Sta.on = false; const LAB = Sta.lv === 'lab'; App.mode = LAB ? 'play' : 'space'; document.body.classList.remove('station'); Sta.ui(false); Sta.firing = false;
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignore */ }
  const c0 = Sta.cam0 || {}; camera.fov = c0.fov || 76; camera.near = Orbit.on ? 0.5 : (c0.near || 0.1); camera.far = Orbit.on ? 60000 : (c0.far || 5000); camera.rotation.order = c0.order || 'XYZ'; camera.updateProjectionMatrix(); Orbit.camP = null;
  if (Snd.ok) { Snd.loopSet('staAmb', 40, 0); Snd.loopSet('staHum', 60, 0); }
  if (LAB) Lab.exited(); else UI.toast('Back in the Anomaly, docked', 'info');
};
/* (re)start at a checkpoint: the player, weapons, and everything from that section on */
Sta.reset = function (cp) {
  const sv = Sta.SV(); for (const a of Sta.aliens || []) Sta.scene.remove(a.m); Sta.aliens = []; for (const b of Sta.blobs || []) Sta.scene.remove(b.m); Sta.blobs = []; for (const d of Sta.dusts || []) Sta.scene.remove(d.m); Sta.dusts = [];
  for (const p of Sta.picks || []) Sta.scene.remove(p.m); Sta.picks = []; for (const s of Sta.spits || []) Sta.scene.remove(s.m); Sta.spits = [];
  if (Sta.queen && Sta.queen.m.parent) Sta.scene.remove(Sta.queen.m); Sta.queen = null; Sta.hunter = null; Sta.hunterT = 0;
  const P = Sta.CPS[cp]; Sta.cp = cp; Sta.p = new THREE.Vector3(Sta.cx(P.i), 0, Sta.cz(P.j)); Sta.yaw = P.yaw; Sta.pitch = 0; Sta.hp = 100; Sta.dead = null; Sta.bob = 0; Sta.shake = 0; Sta.hurtA = 0; Sta.vel = new THREE.Vector3();
  Sta.hasRifle = Sta.lv === 'lab' ? Lab.hasRifle(cp) : cp >= 2 || sv.won; Sta.wep = Sta.hasRifle ? 'rifle' : 'blaster'; Sta.mag = 30; Sta.res = Sta.hasRifle ? 30 : 0; Sta.charge = 6; Sta.reload = 0; Sta.fireT = 0; Sta.swapT = 0;
  for (const d of Sta.doors) { d.lock = 0; d.forced = false; d.open = 0; d.bang = 0; } Sta.blackout = 0; Sta.events = new Set(); Sta.ventArmed = false; Sta.ventT = 0; Sta.ventFx = 0;
  for (const t of Sta.tanks) { t.broke = false; t.m.visible = true; } if (Sta.ventG) { for (const b of Sta.ventBlades) b.rotation.z = 0; Sta.ventHole.visible = false; }
  /* pickups from this checkpoint's section on (and anything not yet found before it stays found) */
  for (const [k, i, j, sec] of Sta.PICK) { if (sec < (Sta.lv === 'lab' ? Math.min(cp, 3) : cp) || (k === 'R' && Sta.hasRifle)) continue; const g = new THREE.Group(); g.position.set(Sta.cx(i) + 0.4, 0.35, Sta.cz(j) - 0.3);
    if (k === 'H') { g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.36), Sta.pickM.H)); const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.31, 0.08), Sta.crossM), c2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.31, 0.3), Sta.crossM); g.add(c1); g.add(c2); }
    else if (k === 'A') { for (let n = 0; n < 3; n++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.2), Sta.pickM.A); b.position.x = (n - 1) * 0.15; g.add(b); } }
    else { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.9), Sta.pickM.R); g.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.3), Sta.crossM); s.position.set(0.07, 0.03, 0.1); g.add(s); }
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: Sta.halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 })); h.scale.setScalar(1.4); g.add(h); Sta.scene.add(g); Sta.picks.push({ k, m: g, x: g.position.x, z: g.position.z }); }
  /* sleeping crawlers already about (scares spawn the rest) */
  if (Sta.lv === 'lab') { Lab.reset(cp); Sta.objective(); Sta.blackout = 0; return; }
  const lurk = [[14, 4, 0], [17, 1, 0], [12, 13, 1], [18, 10, 1], [30, 17, 1], [26, 22, 2]]; for (const [i, j, sec] of lurk) if (sec >= cp && !sv.won) Sta.spawn('c', Sta.cx(i), Sta.cz(j), { state: 'idle', sec });
  if (cp >= 2 && !sv.won) { Sta.hunterT = 25; }   /* past the long hall it's already hunting you */
  if (!sv.won && cp <= 3) Sta.queen = null;
  Sta.objective(); Sta.blackout = 0;
};
Sta.objective = function () { if (Sta.lv === 'lab') { Sta.obj = Lab.objective(); return; } const sv = Sta.SV(); Sta.obj = sv.won ? 'The station is clear · E at the airlock to leave' : Sta.queen && Sta.queen.onVent ? 'She\'s on the vent · hit the switch (E) by the core door' : Sta.queen && Sta.queen.phase === 2 ? 'Survive while she crawls onto the reactor vent, then hit the switch (E)' : Sta.queen ? 'Shoot the queen\'s five glowing sacs' : !Sta.hasRifle && Sta.cp >= 1 ? 'Find a weapon in the armory (west of the lab)' : Sta.cp >= 3 ? 'Something huge is in the reactor core' : 'Find out what happened · head deeper into the station'; };

/* ---------- every frame ---------- */
Sta.frame = function (dt) {
  dt = Math.min(dt, 0.05); if (!Sta.paused) { App.time += dt; Sta.t = (Sta.t || 0) + dt;
    if (Sta.dead) Sta.dying(dt); else if (Sta.lv === 'lab' && Lab.tube) Lab.tubeTick(dt); else { Sta.move(dt); Sta.weapons(dt); Sta.triggers(); }
    Sta.stepDoors(dt); Sta.flow(dt); for (const a of Sta.aliens) if (!a.dead) Sta.think(a, dt); if (Sta.lv === 'lab') Lab.brain(dt); else { Sta.hunterBrain(dt); if (Sta.queen) Sta.queenBrain(dt); } Sta.fx(dt); Sta.lights(dt); Sta.sounds(dt); }
  Sta.camera(dt); Sta.hud(); renderer.setRenderTarget(null); renderer.toneMappingExposure = 1.0; const ac = renderer.autoClear; renderer.autoClear = true; renderer.render(Sta.scene, camera);
  if (!Sta.dead && !(Sta.lv === 'lab' && Lab.tube)) { renderer.autoClear = false; renderer.clearDepth(); Sta.vmCam.aspect = camera.aspect; Sta.vmCam.updateProjectionMatrix(); renderer.render(Sta.vm, Sta.vmCam); } renderer.autoClear = ac;
};
Sta.cell = (x, z) => [Math.floor(x / Sta.CELL), Math.floor(z / Sta.CELL)];
/* can a body stand here? walls and shut doors block */
Sta.solid = function (x, z, who) { const i = Math.floor(x / Sta.CELL), j = Math.floor(z / Sta.CELL); if (!Sta.open(i, j)) return true; const d = Sta.doorAt.get(j * Sta.W + i); if (d) { if (d.open < 0.8) return true; } void who; return false; };
Sta.slide = function (o, dx, dz, r, who) { const nx = o.x + dx; if (!Sta.solid(nx + Math.sign(dx) * r, o.z - r * 0.7, who) && !Sta.solid(nx + Math.sign(dx) * r, o.z + r * 0.7, who)) o.x = nx; else if (who === 'p') o.hitW = true;
  const nz = o.z + dz; if (!Sta.solid(o.x - r * 0.7, nz + Math.sign(dz) * r, who) && !Sta.solid(o.x + r * 0.7, nz + Math.sign(dz) * r, who)) o.z = nz; else if (who === 'p') o.hitW = true; };
Sta.move = function (dt) {
  const K = Keys; let f = ((K.KeyW || TouchIn.gas) ? 1 : 0) - ((K.KeyS || TouchIn.brk) ? 1 : 0), s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0); const run = (K.ShiftLeft || K.ShiftRight || TouchIn.nit) && f > 0;
  Sta.yaw -= (((K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0)) + TouchIn.r - TouchIn.l) * 2.2 * dt; Sta.pitch = clamp(Sta.pitch + ((K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0)) * 1.6 * dt, -1.3, 1.3);
  const sp = run ? 6.0 : 3.6, fx = -Math.sin(Sta.yaw), fz = -Math.cos(Sta.yaw), rx = Math.cos(Sta.yaw), rz = -Math.sin(Sta.yaw); let vx = (fx * f + rx * s), vz = (fz * f + rz * s); const l = Math.hypot(vx, vz); if (l > 1) { vx /= l; vz /= l; }
  Sta.vel.x += (vx * sp - Sta.vel.x) * Math.min(1, dt * 10); Sta.vel.z += (vz * sp - Sta.vel.z) * Math.min(1, dt * 10); const o = { x: Sta.p.x, z: Sta.p.z }; Sta.slide(o, Sta.vel.x * dt, Sta.vel.z * dt, 0.35, 'p'); Sta.p.x = o.x; Sta.p.z = o.z;
  const v = Math.hypot(Sta.vel.x, Sta.vel.z); Sta.speed = v; const b0 = Sta.bob; Sta.bob += v * dt * 1.9; if (Math.floor(b0 / Math.PI) !== Math.floor(Sta.bob / Math.PI) && v > 1 && Snd.ok) Snd.tone(Snd.ctx.currentTime, 90 + Math.random() * 20, 0.06, 'square', 0.05, 500, 0.002, Snd.sfx);
  /* pickups */
  for (let k = Sta.picks.length - 1; k >= 0; k--) { const P = Sta.picks[k]; P.m.rotation.y += dt * 1.4; P.m.position.y = 0.35 + Math.sin(Sta.t * 2 + k) * 0.05; if (Math.hypot(P.x - Sta.p.x, P.z - Sta.p.z) > 1.1) continue;
    if (P.k === 'H') { if (Sta.hp >= 100) continue; Sta.hp = Math.min(100, Sta.hp + 40); UI.toast('Med kit +40 health', 'good'); }
    else if (P.k === 'A') { if (!Sta.hasRifle) continue; Sta.res += 30; UI.toast('Rifle ammo +30', 'good'); }
    else { Sta.hasRifle = true; Sta.wep = 'rifle'; Sta.mag = 30; Sta.res = 30; Sta.swapT = 0.4; UI.toast('PULSE RIFLE · click/F fires · R reloads · Q swaps to the arm blaster', 'good'); Sta.objective(); Sta.event('rifle'); Sta.hunterT = Math.max(Sta.hunterT, 35); }
    if (Snd.ok) Snd.beep(880, 0.08); Sta.scene.remove(P.m); Sta.picks.splice(k, 1); }
};
/* the camera: eye height, head bob, shake */
Sta.camera = function (dt) {
  const sh = Sta.shake; Sta.shake = Math.max(0, Sta.shake - dt * 2.5);
  if (!Sta.dead) { camera.position.set(Sta.p.x + (Math.random() - 0.5) * sh * 0.15, Sta.EYE + Math.sin(Sta.bob * 2) * 0.04 * Math.min(1, Sta.speed / 3) + (Math.random() - 0.5) * sh * 0.15, Sta.p.z); camera.rotation.set(Sta.pitch + (Math.random() - 0.5) * sh * 0.05, Sta.yaw, 0, 'YXZ'); }
  camera.updateMatrixWorld(); const f = _stV.set(0, 0, -1).applyQuaternion(camera.quaternion);
  Sta.flash.position.copy(camera.position).addScaledVector(_stW.set(0.25, -0.2, 0).applyQuaternion(camera.quaternion), 1); Sta.flash.target.position.copy(camera.position).addScaledVector(f, 8); Sta.flash.target.updateMatrixWorld();
  Sta.flash.intensity = (Sta.lv === 'lab' ? 0.35 : 1) * (Sta.dead ? (Math.random() < 0.3 ? 0 : 7.0) : 10.0) * (Sta.flick > 0 ? (Math.random() < 0.5 ? 0.1 : 1) : 1); Sta.flick = Math.max(0, (Sta.flick || 0) - dt); Sta.fill.position.copy(camera.position);
  /* the weapons sway with your steps */
  const bx = Math.sin(Sta.bob) * 0.012 * Math.min(1, Sta.speed / 3), by = Math.abs(Math.cos(Sta.bob)) * 0.012 * Math.min(1, Sta.speed / 3), kick = Math.max(0, Sta.kick || 0); Sta.kick = Math.max(0, kick - dt * 6);
  const sw = Sta.swapT > 0 ? Sta.swapT / 0.4 : 0, rl = Sta.reload > 0 ? Math.sin(Math.min(1, (1.5 - Sta.reload) / 1.5) * Math.PI) : 0;
  Sta.rifle.visible = Sta.hasRifle; Sta.rifle.position.set(0.24 + bx, -0.21 - by - (Sta.wep === 'rifle' ? sw * 0.4 : 0.5) - rl * 0.12, -0.5 + (Sta.wep === 'rifle' ? kick * 0.05 : 0)); Sta.rifle.rotation.x = rl * 0.6;
  Sta.arm.position.set(-0.27 + bx, -0.25 - by - (Sta.wep === 'blaster' ? sw * 0.4 : Sta.hasRifle ? 0.06 : 0), -0.5 + (Sta.wep === 'blaster' ? kick * 0.05 : 0)); Sta.ammoBar.scale.x = 1; Sta.ammoBar.scale.z = Math.max(0.02, Sta.mag / 30);
  Sta.blCore.scale.setScalar(0.4 + 0.6 * Sta.charge / 6); Sta.mzR.visible = (Sta.mzT || 0) > 0 && Sta.wep === 'rifle'; Sta.mzB.visible = (Sta.mzT || 0) > 0 && Sta.wep === 'blaster'; Sta.mzT = Math.max(0, (Sta.mzT || 0) - dt);
};

/* ---------- weapons ---------- */
Sta.weapons = function (dt) {
  Sta.swapT = Math.max(0, Sta.swapT - dt); Sta.fireT = Math.max(0, Sta.fireT - dt); Sta.charge = Math.min(6, Sta.charge + dt / 2);
  if (Sta.reload > 0) { Sta.reload -= dt; if (Sta.reload <= 0) { const n = Math.min(30 - Sta.mag, Sta.res); Sta.mag += n; Sta.res -= n; } }
  const want = Sta.firing || Keys.KeyF || TouchIn.fire; if (!want || Sta.swapT > 0 || Sta.fireT > 0) return;
  if (Sta.wep === 'rifle') { if (Sta.reload > 0) return; if (Sta.mag <= 0) { if (Sta.res > 0) Sta.doReload(); else if ((Sta.clickT || 0) < Sta.t) { Sta.clickT = Sta.t + 0.6; if (Snd.ok) Snd.tone(Snd.ctx.currentTime, 1600, 0.03, 'square', 0.05, 4000, 0.001, Snd.sfx); UI.toast('Out of rifle ammo · Q for the arm blaster', 'bad'); } return; }
    Sta.mag--; Sta.fireT = 0.11; Sta.shoot(12, 0.018, 0x9fe8ff); Sta.kick = 1; Sta.shake = Math.max(Sta.shake, 0.08); if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.07, 0.3, 900, 7000, Snd.sfx); Snd.tone(t, 130, 0.07, 'square', 0.1, 1400, 0.001, Snd.sfx); } }
  else { if (Sta.charge < 1) return; Sta.charge -= 1; Sta.fireT = 0.38; Sta.shoot(34, 0.004, 0xc49bff); Sta.kick = 1; if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.tone(t, 1300, 0.14, 'sawtooth', 0.1, 4200, 0.002, Snd.sfx); Snd.tone(t + 0.02, 520, 0.2, 'sine', 0.12, 2000, 0.002, Snd.sfx); } }
  Sta.mzT = 0.05; Sta.shots = (Sta.shots || 0) + 1; Sta.noise = 1;
};
Sta.doReload = function () { if (Sta.wep !== 'rifle' || Sta.reload > 0 || Sta.mag >= 30 || Sta.res <= 0) return; Sta.reload = 1.5; if (Snd.ok) Snd.ratchet(); };
/* a shot: the first thing along the line (an alien, a sac, a wall) takes it; a tracer flashes */
Sta.shoot = function (dmg, spread, col) {
  camera.updateMatrixWorld(); const o = camera.position.clone(), d = new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, -1).normalize().applyQuaternion(camera.quaternion);
  let best = Sta.rayWall(o, d, 40), hit = null;
  const test = (c, r, what) => { const oc = _stV.subVectors(c, o), t = oc.dot(d); if (t < 0 || t > best) return; const d2 = oc.lengthSq() - t * t; if (d2 < r * r) { best = t; hit = what; } };
  for (const a of Sta.aliens) { if (a.dead || a.drop) continue; if (a.kind === 'c') test(_stW.set(a.x, a.y + 0.35, a.z), 0.55, { a }); else if (a.kind === 'h') { for (const y of [0.9, 1.6, 2.3]) test(_stW.set(a.x, y, a.z), 0.5, { a }); } else if (Lab.KIND[a.kind]) for (const [y, r] of Lab.KIND[a.kind].hit) test(_stW.set(a.x, a.y + y, a.z), r, { a }); }
  const Q = Sta.queen; if (Q && !Q.dead) { Q.m.updateMatrixWorld(true); for (const [y, r] of [[1.4, 1.4], [2.6, 1.1]]) test(_stW.set(Q.x, y, Q.z), r, { q: Q }); const wall = Sta.rayWall(o, d, 40), b0 = best, h0 = hit; best = wall;
    for (const s of Q.sacs) if (s.hp > 0) test(s.m.getWorldPosition(new THREE.Vector3()), 0.62, { q: Q, s }); if (!(hit && hit.s)) { best = b0; hit = h0; } }
  const end = o.clone().addScaledVector(d, best); Sta.tracer(o.clone().addScaledVector(d, 0.6).add(_stW.set(0, -0.15, 0)), end, col);
  if (hit && hit.a) Sta.hurtAlien(hit.a, dmg, end, d); else if (hit && hit.s) { hit.s.hp -= dmg; Sta.splash(end, 4, 0.5); hit.s.m.scale.setScalar(0.3 * (0.6 + 0.4 * Math.max(0, hit.s.hp) / 30)); if (hit.s.hp <= 0) Sta.popSac(hit.q, hit.s); }
  else if (hit && hit.q) { Sta.sparks(end, 4); if (Sta.queen.phase === 2 && (Sta.armorT || 0) < Sta.t) { Sta.armorT = Sta.t + 4; Sta.say('Her shell is too thick. Use the reactor vent!'); } }
  else Sta.sparks(end, 3);
};
Sta.rayWall = function (o, d, max) { for (let t = 0.2; t < max; t += 0.15) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < 0 || y > Sta.WALLH || Sta.solid(x, z)) return t; } return max; };
Sta.los = function (ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.5); for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (Sta.solid(x, z)) return false; } return true; };
Sta.tracer = function (a, b, col) { const g = new THREE.BufferGeometry().setFromPoints([a, b]), l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9 })); Sta.scene.add(l); Sta.dusts.push({ m: l, t: 0.06, t0: 0.06, line: true }); };
Sta.sparks = function (at, n) { for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Sta.halo, color: 0xffd080, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(at); s.scale.setScalar(0.2); Sta.scene.add(s); Sta.dusts.push({ m: s, v: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5), t: 0.25, t0: 0.25 }); } };

/* ---------- hurting and beating aliens: goo ---------- */
Sta.hurtAlien = function (a, dmg, at, dir) {
  if (a.kind === 'p') { Lab.hurtPale(a, dmg, at, dir); return; }
  a.hp -= dmg; a.state = a.kind === 'h' && a.state === 'retreat' ? 'retreat' : 'chase'; a.flinch = 0.15; Sta.splash(at, a.kind === 'c' ? 3 : 4, 0.4);
  if (a.kind === 'c') { a.x += dir.x * 0.25; a.z += dir.z * 0.25; }
  if (a.kind === 'h') { a.taken = (a.taken || 0) + dmg; if (a.taken > 220 && a.state !== 'retreat') { a.state = 'retreat'; a.taken = 0; Sta.say('It\'s backing off into the vents...'); if (Snd.ok) Sta.screech(0.7); } if (a.hp <= 0) a.hp = 1; return; }
  if (a.hp <= 0) Sta.kill(a);
};
Sta.kill = function (a) {
  a.dead = true; a.dieT = 1.0; Sta.kills = (Sta.kills || 0) + 1; const at = new THREE.Vector3(a.x, a.y + (a.kind === 'q' ? 2.2 : 0.4), a.z); Sta.splash(at, a.kind === 'q' ? 60 : 22, a.kind === 'q' ? 2 : 1);
  if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.4, 0.35, 150, 1600, Snd.sfx); Snd.tone(t, 95, 0.35, 'sine', 0.18, 400, 0.01, Snd.sfx); Snd.tone(t + 0.05, 1500, 0.2, 'sawtooth', 0.05, 3000, 0.01, Snd.sfx); }
};
/* green goo: blobs spray out, arc down and splat into puddles on the floor */
Sta.splash = function (at, n, k) {
  for (let i = 0; i < n; i++) { if (Sta.blobs.length > 160) break; const m = new THREE.Mesh(Sta.gooG, Sta.gooM); m.position.copy(at); const s = (0.04 + Math.random() * 0.08) * (k > 1 ? 1.8 : 1); m.scale.setScalar(s); Sta.scene.add(m);
    Sta.blobs.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 6 * k, 1.5 + Math.random() * 4 * k, (Math.random() - 0.5) * 6 * k), s, t: 3 }); }
};
Sta.splat = function (x, z, s) { if (!Sta.puddles) Sta.puddles = []; const m = new THREE.Mesh(Sta.splatG, Sta.splatM); m.position.set(x, 0.015 + Math.random() * 0.01, z); m.scale.set(s * (3 + Math.random() * 3), 1, s * (3 + Math.random() * 3)); m.rotation.y = Math.random() * TAU; Sta.scene.add(m); Sta.puddles.push(m); if (Sta.puddles.length > 140) Sta.scene.remove(Sta.puddles.shift()); };
Sta.fx = function (dt) {
  for (let i = Sta.blobs.length - 1; i >= 0; i--) { const B = Sta.blobs[i]; B.t -= dt; B.v.y -= 9.8 * dt; B.m.position.addScaledVector(B.v, dt); B.m.scale.y = B.s * (1 + Math.abs(B.v.y) * 0.08);
    if (B.m.position.y <= 0.02 || B.t <= 0 || Sta.solid(B.m.position.x, B.m.position.z)) { if (B.m.position.y <= 0.3) Sta.splat(B.m.position.x, B.m.position.z, B.s); Sta.scene.remove(B.m); Sta.blobs.splice(i, 1); } }
  for (let i = Sta.dusts.length - 1; i >= 0; i--) { const D = Sta.dusts[i]; D.t -= dt; if (D.v) D.m.position.addScaledVector(D.v, dt); if (D.m.material) D.m.material.opacity = Math.max(0, D.t / D.t0) * (D.line ? 0.9 : 1); if (D.t <= 0) { Sta.scene.remove(D.m); Sta.dusts.splice(i, 1); } }
  /* beaten aliens slump, then dissolve into green dust */
  for (let i = Sta.aliens.length - 1; i >= 0; i--) { const a = Sta.aliens[i]; if (!a.dead) continue; a.dieT -= dt; const k = Math.max(0, a.dieT); a.m.scale.set(1 + (1 - k) * 0.3, Math.max(0.05, k), 1 + (1 - k) * 0.3); a.m.rotation.z = (1 - k) * 0.6;
    if (Math.random() < 0.6) { const s = new THREE.Sprite(Sta.dustM.clone()); s.position.set(a.x + (Math.random() - 0.5) * a.r * 2, a.y + Math.random() * (a.kind === 'c' ? 0.5 : 2.5), a.z + (Math.random() - 0.5) * a.r * 2); s.scale.setScalar(0.3); Sta.scene.add(s); Sta.dusts.push({ m: s, v: new THREE.Vector3(0, 0.8 + Math.random(), 0), t: 0.8, t0: 0.8 }); }
    if (a.dieT <= 0) { Sta.scene.remove(a.m); Sta.aliens.splice(i, 1); } }
  for (let i = Sta.spits.length - 1; i >= 0; i--) { const S = Sta.spits[i]; S.t -= dt; S.v.y -= 6 * dt; S.m.position.addScaledVector(S.v, dt); const p = S.m.position;
    if (Math.hypot(p.x - Sta.p.x, p.z - Sta.p.z) < 0.6 && p.y < 2 && !Sta.dead) { Sta.hurt(7, 'goo'); Sta.splash(p.clone(), 6, 0.5); Sta.scene.remove(S.m); Sta.spits.splice(i, 1); continue; }
    if (p.y <= 0.05 || S.t <= 0 || Sta.solid(p.x, p.z)) { Sta.splash(p.clone().setY(0.3), 5, 0.5); Sta.scene.remove(S.m); Sta.spits.splice(i, 1); } }
};

/* ---------- where to go: a flow field from the player across the open cells (rebuilt a few times a second) ---------- */
Sta.flow = function (dt) {
  Sta.flowT = (Sta.flowT || 0) - dt; if (Sta.flowT > 0 && Sta.dist) return; Sta.flowT = 0.3; const W = Sta.W, N = W * Sta.H; Sta.dist = Sta.dist || new Int16Array(N); Sta.distH = Sta.distH || new Int16Array(N);
  const [pi, pj] = Sta.cell(Sta.p.x, Sta.p.z);
  for (const [D, locks] of [[Sta.dist, true], [Sta.distH, false]]) { D.fill(-1); const q = [pj * W + pi]; D[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const c = q[h], i = c % W, j = (c / W) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (!Sta.open(a, b)) continue; const n = b * W + a; if (D[n] >= 0) continue; const dr = Sta.doorAt.get(n); if (locks && dr && dr.lock > 0) continue; D[n] = D[c] + 1; q.push(n); } } }
};
/* the next step towards the player from a point (or straight at them when in sight) */
Sta.toward = function (x, z, thruLocks) {
  if (Sta.los(x, z, Sta.p.x, Sta.p.z)) return [Sta.p.x - x, Sta.p.z - z]; const W = Sta.W, [i, j] = Sta.cell(x, z), D = thruLocks ? Sta.distH : Sta.dist; let best = null, bv = D[j * W + i] >= 0 ? D[j * W + i] : 9999;
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (!Sta.open(a, b)) continue; const v = D[b * W + a]; if (v >= 0 && v < bv) { bv = v; best = [a, b]; } }
  return best ? [Sta.cx(best[0]) - x, Sta.cz(best[1]) - z] : null;
};
/* the door in a cell an alien is pushing at (so the hunter can bang on a locked one) */
Sta.doorNear = function (x, z, r) { for (const d of Sta.doors) if (Math.hypot(Sta.cx(d.i) - x, Sta.cz(d.j) - z) < r) return d; return null; };

/* ---------- crawlers and the hunter ---------- */
Sta.think = function (a, dt) {
  a.t += dt; a.cool = Math.max(0, a.cool - dt); a.flinch = Math.max(0, (a.flinch || 0) - dt); const dx = Sta.p.x - a.x, dz = Sta.p.z - a.z, d = Math.hypot(dx, dz);
  if (a.kind === 'q') return;
  /* dropping out of a ceiling vent */
  if (a.drop) { a.vy -= 14 * dt; a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; a.drop = false; if (a.kind === 'h') { a.wait = 1.4; if (Snd.ok) Sta.roar(0.7); } else a.state = 'chase'; if (Snd.ok) Sta.screech(0.6); Sta.shake = Math.max(Sta.shake, 0.6); } Sta.pose(a, dt, 0); return; }
  if (a.kind === 'p') return;
  if (a.ceil) { Lab.ceilThink(a, dt, d); return; }
  if (a.kind === 'c' || Lab.KIND[a.kind]) { const KD = Lab.KIND[a.kind] || { sp: 4.8, dmg: 12, reach: 1.9 };
    if (a.state === 'idle') { if ((d < 10 && Sta.los(a.x, a.z, Sta.p.x, Sta.p.z)) || d < 4 || (Sta.noise > 0.5 && d < 16)) { a.state = 'chase'; if (Snd.ok) Sta.screech(0.35); } Sta.pose(a, dt, 0); return; }
    let sp = 0; if (d > KD.reach - 0.3 && !a.flinch && !(KD.twitch && Math.sin(a.t * 2.3 + a.ph) > 0.55)) { const s = Sta.toward(a.x, a.z); if (s) { const l = Math.hypot(s[0], s[1]) || 1; sp = KD.sp + Math.sin(a.t * 3 + a.ph) * 0.8; const jx = Math.sin(a.t * 7 + a.ph) * 0.35; const mx = s[0] / l, mz = s[1] / l; const o = { x: a.x, z: a.z }; Sta.slide(o, (mx + mz * jx) * sp * dt, (mz - mx * jx) * sp * dt, a.r * 0.6, 'c'); a.x = o.x; a.z = o.z; a.yaw = Math.atan2(mx, mz); } }
    else a.yaw = Math.atan2(dx, dz);
    if (d < KD.reach && !a.cool && !Sta.dead) { a.cool = 1.1; a.lunge = 0.25; Sta.hurt(KD.dmg, 'crawler', a); }
    a.lunge = Math.max(0, (a.lunge || 0) - dt); Sta.pose(a, dt, sp); return;
  }
};
Sta.pose = function (a, dt, sp) {
  const m = a.m, U = m.userData; m.position.set(a.x, a.y, a.z); m.rotation.y = a.yaw; if (Lab.KIND[a.kind]) { Lab.pose(a, dt, sp); return; }
  if (a.kind === 'c') { a.ph += dt * (sp * 3 + 1); U.B.position.y = 0.32 + Math.sin(a.ph * 2) * 0.02 + (a.lunge || 0) * 1.2; U.B.rotation.x = -(a.lunge || 0) * 1.2; for (const L of U.legs) { const w = a.ph + L.i * 2 + (L.sd > 0 ? Math.PI : 0); L.L.rotation.y = Math.sin(w) * 0.35 * Math.min(1, sp / 3 + 0.2); L.L.rotation.z = Math.max(0, Math.sin(w)) * 0.2 * L.sd; } }
  if (a.kind === 'h') { a.ph += dt * sp * 1.6; for (const L of U.legs) { const w = a.ph + (L.sd > 0 ? Math.PI : 0); L.hip.rotation.x = Math.sin(w) * 0.5 * Math.min(1, sp / 3); L.kn.rotation.x = Math.max(0, -Math.cos(w)) * 0.6 * Math.min(1, sp / 3); }
    const ch = a.state === 'chase' ? 1 : 0; for (const A of U.arms) A.sh.rotation.x = -0.6 * ch + Math.sin(a.ph + (A.sd > 0 ? 0 : Math.PI)) * 0.3 * Math.min(1, sp / 3) - (a.swipe || 0) * 1.6; U.T.rotation.x = 0.15 + ch * 0.25;
    U.hd.rotation.y = clamp(Math.atan2(Sta.p.x - a.x, Sta.p.z - a.z) - a.yaw, -0.8, 0.8); U.spine.emissiveIntensity = ch ? 0.9 + 0.5 * Math.sin(Sta.t * 8) : 0.3; }
};
/* the hunter: out of sight in the vents, then stalking you, chasing when it sees you, banging on locked doors, backing off when hurt enough */
Sta.hunterBrain = function (dt) {
  const sv = Sta.SV(); if (sv.won || Sta.cp < 1 || !Sta.events.has('rifle') && Sta.cp < 2) return; const H = Sta.hunter;
  if (!H) { Sta.hunterT -= dt; if (Sta.hunterT > 0 || Sta.queen || Sta.dead) return;
    /* come out of a vent somewhere behind the player, out of sight, 12-30 m away by the halls */
    let pick = null; for (let tries = 0; tries < 60 && !pick; tries++) { const i = (Math.random() * Sta.W) | 0, j = (Math.random() * Sta.H) | 0; if (!Sta.open(i, j) || Sta.doorAt.has(j * Sta.W + i)) continue; const dv = Sta.dist[j * Sta.W + i]; if (dv < 4 || dv > 10) continue; if (Sta.los(Sta.cx(i), Sta.cz(j), Sta.p.x, Sta.p.z)) continue; const rm = Sta.ROOMS[Sta.room[j * Sta.W + i]][4]; if (rm === 'reactor core' || rm === 'airlock') continue; pick = [i, j]; }
    if (!pick) { Sta.hunterT = 3; return; } Sta.hunter = Sta.spawn('h', Sta.cx(pick[0]), Sta.cz(pick[1]), { state: 'stalk', drop: true }); Sta.hunter.life = 50; if (Snd.ok) Sta.thud(1); return; }
  const a = H; if (a.drop) { Sta.think(a, dt); return; } a.t += dt; a.life -= dt; a.swipe = Math.max(0, (a.swipe || 0) - dt * 3); a.cool = Math.max(0, a.cool - dt); const dx = Sta.p.x - a.x, dz = Sta.p.z - a.z, d = Math.hypot(dx, dz), see = d < 22 && Sta.los(a.x, a.z, Sta.p.x, Sta.p.z);
  if (a.state === 'retreat' || a.life <= 0 || Sta.queen) { a.state = 'retreat'; a.y += dt * 1.6; a.m.position.y = a.y; Sta.pose(a, dt, 0); if (a.y > Sta.WALLH) { Sta.scene.remove(a.m); Sta.aliens.splice(Sta.aliens.indexOf(a), 1); Sta.hunter = null; Sta.hunterT = 30 + Math.random() * 25; } return; }
  if (a.wait > 0) { a.wait -= dt; a.yaw = Math.atan2(dx, dz); Sta.pose(a, dt, 0); return; }
  if (see && a.state !== 'chase') { a.state = 'chase'; a.life = Math.max(a.life, 20); if (Snd.ok) Sta.screech(1); Sta.say('RUN. Lock a door behind you (E).'); }
  if (!see && a.state === 'chase' && d > 26) a.state = 'stalk';
  let sp = a.state === 'chase' ? 5.7 : 2.8; let s = Sta.toward(a.x, a.z, true);
  /* a locked door in the way: bang on it until it gives */
  const dr = Sta.doorNear(a.x, a.z, 2.4); if (dr && dr.lock > 0 && !Sta.los(a.x, a.z, Sta.p.x, Sta.p.z) && Sta.dist[Sta.cell(a.x, a.z)[1] * Sta.W + Sta.cell(a.x, a.z)[0]] < 0) { s = null; sp = 0; a.yaw = Math.atan2(Sta.cx(dr.i) - a.x, Sta.cz(dr.j) - a.z); dr.bang += dt; if ((a.bangT || 0) < Sta.t) { a.bangT = Sta.t + 0.9; a.swipe = 1; if (Snd.ok) { Snd.tone(Snd.ctx.currentTime, 70, 0.3, 'square', 0.25, 500, 0.003, Snd.sfx); Snd.noiseHit(Snd.ctx.currentTime, 0.25, 0.3, 0, 1200, Snd.sfx); } if (d < 20) Sta.shake = Math.max(Sta.shake, 0.3); }
    if (dr.bang > 12) { dr.lock = 0; dr.forced = true; dr.bang = 0; Sta.say('It broke through the door!'); if (Snd.ok) Snd.crash(1); } }
  else if (!s) { sp = 0; a.life -= dt * 2; }
  if (s && sp) { const l = Math.hypot(s[0], s[1]) || 1, o = { x: a.x, z: a.z }; Sta.slide(o, s[0] / l * sp * dt, s[1] / l * sp * dt, 0.5, 'h'); a.x = o.x; a.z = o.z; const ty = Math.atan2(s[0], s[1]); a.yaw += Math.atan2(Math.sin(ty - a.yaw), Math.cos(ty - a.yaw)) * Math.min(1, dt * 6); }
  if (Math.floor(a.ph / Math.PI) !== Math.floor((a.ph + dt * sp * 1.6) / Math.PI) && Snd.ok) Sta.thud(clamp(1 - d / 30, 0.1, 1));
  if (d < 1.5 && !Sta.dead && a.state === 'chase') { a.swipe = 1; Sta.caught('hunter', a); }
  Sta.pose(a, dt, sp);
};

/* ---------- the queen ---------- */
Sta.wakeQueen = function () {
  if (Sta.queen) return; const Q = Sta.spawn('q', Sta.cx(3), Sta.cz(24), { state: 'q' }); Sta.aliens.splice(Sta.aliens.indexOf(Q), 1); Sta.queen = Q; Q.phase = 1; Q.sacs = Q.m.userData.sacs; Q.yaw = Math.PI * 0.75; Q.spitT = 3; Q.callT = 8;
  const d = Sta.doors.find((q) => q.i === 13 && q.j === 21); if (d) { d.lock = 999; d.open = 0; } if (Sta.hunter) Sta.hunter.state = 'retreat';
  if (Snd.ok) Sta.roar(); Sta.shake = 1.2; Sta.say('THE QUEEN. Shoot the five glowing sacs on her back!'); UI.toast('The door seals behind you', 'bad'); Sta.objective();
};
Sta.popSac = function (Q, s) { s.m.visible = false; Sta.splash(s.m.getWorldPosition(new THREE.Vector3()), 26, 1.4); if (Snd.ok) { Snd.noiseHit(Snd.ctx.currentTime, 0.5, 0.4, 100, 1500, Snd.sfx); Sta.roar(0.6); } Q.stagger = 1.2;
  const left = Q.sacs.filter((q) => q.hp > 0).length; if (left) Sta.say(left + ' sac' + (left > 1 ? 's' : '') + ' left'); else { Q.phase = 2; Sta.ventArmed = true; Q.callT = 5; Q.toVent = true; Sta.say('She\'s ENRAGED and crawling for the reactor vent. When she\'s on it, hit the switch (E)!'); Sta.objective(); Sta.roar(1.2); Sta.blackout = 3; } };
Sta.queenBrain = function (dt) {
  const Q = Sta.queen; if (Q.dead) { Q.dieT -= dt; if (Q.vented) { Q.y -= dt * (6 + (1.6 - Q.dieT) * 14); Q.m.position.y = Q.y; Q.m.rotation.y += dt * 4; Q.m.scale.setScalar(Math.max(0.05, Q.dieT / 1.6)); } if (Q.dieT <= 0 && Q.m.parent) { Sta.scene.remove(Q.m); Sta.win(); } return; }
  const U = Q.m.userData, dx = Sta.p.x - Q.x, dz = Sta.p.z - Q.z, d = Math.hypot(dx, dz); Q.t += dt; Q.stagger = Math.max(0, (Q.stagger || 0) - dt); Q.cool = Math.max(0, Q.cool - dt); Q.swipe = Math.max(0, (Q.swipe || 0) - dt * 2);
  /* in phase 2 she heads for the reactor vent (the warmth draws her) and settles on it; otherwise she comes at you, slowly */
  const vx = Sta.cx(Sta.VENT.i), vz = Sta.cz(Sta.VENT.j), dv = Math.hypot(vx - Q.x, vz - Q.z), going = Q.toVent && dv > 0.4; if (Q.toVent && dv <= 0.4 && !Q.onVent) { Q.onVent = true; Sta.say('She\'s ON THE VENT. Hit the switch (E)!'); Sta.objective(); if (Snd.ok) Sta.roar(0.8); }
  const ty = going ? Math.atan2(vx - Q.x, vz - Q.z) : Math.atan2(dx, dz); Q.yaw += Math.atan2(Math.sin(ty - Q.yaw), Math.cos(ty - Q.yaw)) * Math.min(1, dt * (Q.phase === 2 ? 3 : 1.5));
  const sp = Q.stagger || Q.onVent ? 0 : going ? 3.0 : 1.4; if (sp && (going || d > 3.2)) { const step = going ? Math.min(sp * dt, dv) : sp * dt; if (going) { Q.x += (vx - Q.x) / dv * step; Q.z += (vz - Q.z) / dv * step; } else { const o = { x: Q.x, z: Q.z }; Sta.slide(o, Math.sin(Q.yaw) * step, Math.cos(Q.yaw) * step, 1.6, 'q'); Q.x = o.x; Q.z = o.z; } }
  if (d < 4 && !Q.cool && !Sta.dead) { Q.cool = 1.6; Q.swipe = 1; Sta.hurt(Q.phase === 2 ? 18 : 14, 'queen', Q); }
  Q.spitT -= dt; if (Q.spitT <= 0 && d > 5 && !Q.stagger) { Q.spitT = Q.phase === 2 ? 3.2 : 4.2; const o = new THREE.Vector3(Q.x, 3.2, Q.z), tg = new THREE.Vector3(Sta.p.x, 1.2, Sta.p.z), t = d / 14, v = tg.sub(o).divideScalar(t); v.y += 3 * t; const m = new THREE.Mesh(Sta.gooG, Sta.gooM); m.scale.setScalar(0.25); m.position.copy(o); Sta.scene.add(m); Sta.spits.push({ m, v, t: 3 }); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.3, 0.25, 100, 1200, Snd.sfx); }
  if (Q.phase === 2) { Q.callT -= dt; if (Q.callT <= 0) { Q.callT = 15; const n = Sta.aliens.filter((a) => a.kind === 'c' && !a.dead).length; for (let k = 0; k < Math.min(2, 3 - n); k++) Sta.spawn('c', Sta.cx(2 + Math.random() * 9), Sta.cz(16 + Math.random() * 9), { drop: true, sec: 3 }); if (n < 3) Sta.say('She called her brood!'); } }
  /* pose: the sacs pulse, legs step, claws swing */
  Q.m.position.set(Q.x, 0, Q.z); Q.m.rotation.y = Q.yaw; const w = Q.t * (sp * 1.5 + 1); U.sacs.forEach((s, i) => { if (s.hp > 0) s.m.scale.setScalar(0.3 * (0.6 + 0.4 * s.hp / 30) * (1 + 0.12 * Math.sin(Q.t * 4 + i))); }); U.tend.forEach((T, i) => { T.rotation.x = Math.sin(Q.t * 2 + i) * 0.3; });
  for (const L of U.legs) { if (L.arm) L.A.rotation.x = -Q.swipe * 1.2 + Math.sin(Q.t * 1.5) * 0.1; else L.L.rotation.x = Math.sin(w + L.i * 2 + (L.sd > 0 ? Math.PI : 0)) * 0.25 * Math.min(1, sp); }
  U.eye.material.color.setRGB(Q.phase === 2 ? 1 : 0.5, Q.phase === 2 ? 0.25 : 1, Q.phase === 2 ? 0.2 : 0.6);
};
Sta.pullSwitch = function () {
  if (!Sta.queen || Sta.queen.dead || !Sta.ventArmed) { Sta.say(Sta.queen ? 'The vent isn\'t armed yet. Her sacs first.' : 'A reactor vent switch. It\'s dead for now.'); return; }
  if (Sta.ventT > 0) { Sta.say('Recharging...'); return; } Sta.ventT = 6; Sta.ventFx = 1.6; if (Snd.ok) { Snd.noiseHit(Snd.ctx.currentTime, 1.6, 0.6, 60, 2200, Snd.sfx); Snd.tone(Snd.ctx.currentTime, 50, 1.5, 'sawtooth', 0.2, 300, 0.05, Snd.sfx); } Sta.shake = 1;
  const Q = Sta.queen, vx = Sta.cx(Sta.VENT.i), vz = Sta.cz(Sta.VENT.j);
  if (Math.hypot(Q.x - vx, Q.z - vz) < 5.5) { Q.dead = true; Q.vented = true; Q.dieT = 1.6; Q.y = 0; Q.x = vx; Q.z = vz; Sta.splash(new THREE.Vector3(vx, 2, vz), 70, 2.2); Sta.say('VENTED!'); if (Snd.ok) Sta.roar(1.5); }
  else Sta.say('Missed! She has to be ON the vent. It\'s recharging...');
  if (Math.hypot(Sta.p.x - vx, Sta.p.z - vz) < 4.6 && !Sta.dead) Sta.caught('vent');
};
Sta.win = function () {
  const sv = Sta.SV(); if (sv.won) return; sv.won = true; sv.cp = 0; const O = Orbit.S(); O.bio = true; O.liv = 'bio'; save.money += 25000; save.owned[ANOM.BROOD] = true; if (typeof GAR !== 'undefined') GAR.dirty = true; writeSave(); if (car.ext && !AF.brood()) Secret.livery(car.ext);
  for (const a of Sta.aliens) if (!a.dead) Sta.kill(a); Sta.blackout = 0; for (const d of Sta.doors) { d.lock = 0; d.forced = false; }
  if (Snd.ok) Snd.win(); UI.toast('👽 THE QUEEN IS GONE · THE BROOD, a living ship, joins your garage · Bio-shell livery for the Anomaly · +$25,000', 'good'); Sta.say('You did it. Something grew from her brood: THE BROOD is waiting in your garage. Head back to the airlock (E).'); Sta.objective();
};

/* ---------- you getting hurt, and being dragged off into the dark ---------- */
Sta.hurt = function (dmg, why, by) { if (Sta.dead) return; Sta.hp -= dmg; Sta.hurtA = 1; Sta.shake = Math.max(Sta.shake, 0.5); Sta.flick = 0.15; if (Snd.ok) Snd.tone(Snd.ctx.currentTime, 160, 0.12, 'sawtooth', 0.12, 700, 0.003, Snd.sfx); if (Sta.hp <= 0) { Sta.hp = 0; Sta.caught(why, by); } };
Sta.caught = function (why, by) {
  if (Sta.dead) return; Sta.dead = { t: 0, why, by, yaw: Sta.yaw, x: Sta.p.x, z: Sta.p.z }; Sta.firing = false; Sta.hp = 0; Sta.SV().tries++;
  if (by) Sta.dead.yaw = Math.atan2(-(by.x - Sta.p.x), -(by.z - Sta.p.z)); if (Snd.ok) { Sta.screech(1.2); Snd.noiseHit(Snd.ctx.currentTime + 0.3, 2.4, 0.2, 200, 2000, Snd.sfx); }
};
Sta.dying = function (dt) {
  const D = Sta.dead; D.t += dt; const t = D.t, fx = -Math.sin(D.yaw), fz = -Math.cos(D.yaw);
  /* knocked flat looking up at it, then hauled backwards along the floor, away into the dark */
  const h = t < 0.4 ? lerp(Sta.EYE, 0.35, t / 0.4) : 0.35, pull = t < 0.7 ? 0 : (t - 0.7) * (t - 0.7) * 3.2;
  camera.position.set(D.x - fx * pull + (Math.random() - 0.5) * 0.04, h + Math.sin(t * 18) * 0.02, D.z - fz * pull + (Math.random() - 0.5) * 0.04); camera.rotation.set(Math.min(0.75, t * 1.8), D.yaw + Math.sin(t * 9) * 0.05, Math.sin(t * 5) * 0.15, 'YXZ');
  Sta.flick = 0.2; if (t > 3.6) { Sta.reset(Sta.cp); Sta.say('...you wake at the last checkpoint.'); }
};

/* ---------- doors: open for whatever is close unless locked; E locks and unlocks the nearest ---------- */
Sta.stepDoors = function (dt) {
  for (const d of Sta.doors) { const x = Sta.cx(d.i), z = Sta.cz(d.j); let near = Math.hypot(Sta.p.x - x, Sta.p.z - z) < 3.6; if (!near) for (const a of Sta.aliens) if (!a.dead && Math.hypot(a.x - x, a.z - z) < 3.2) { near = true; break; }
    if (d.lock > 0 && !d.forced) { d.lock = Math.max(0, d.lock - (d.lock > 900 ? 0 : 0)); near = false; } if (d.forced) near = true;
    const o0 = d.open; d.open = clamp(d.open + (near ? 1 : -1) * dt * 2.6, 0, 1); if (Snd.ok && ((o0 === 0 && d.open > 0) || (o0 === 1 && d.open < 1)) && Math.hypot(Sta.p.x - x, Sta.p.z - z) < 14) Snd.hiss();
    d.L.position.z = -Sta.CELL / 4 - d.open * Sta.CELL / 2 * 0.95; d.R.position.z = Sta.CELL / 4 + d.open * Sta.CELL / 2 * 0.95; d.lt.material.color.setHex(d.forced ? 0x553311 : d.lock > 0 ? 0xff2a20 : 0x40ff70); }
};
Sta.use = function () {
  if (Sta.dead) return; const sv = Sta.SV();
  /* the airlock: leave */
  const [pi, pj] = Sta.cell(Sta.p.x, Sta.p.z); if (Sta.room[pj * Sta.W + pi] === 0) { Sta.exit(); return; }
  if (Sta.lv === 'lab') { if (Lab.use()) return; } else if (Math.hypot(Sta.p.x - (Sta.cx(Sta.CONSOLE.i) + 1.2), Sta.p.z - Sta.cz(Sta.CONSOLE.j)) < 2.4) { Sta.pullSwitch(); return; }
  const d = Sta.doorNear(Sta.p.x, Sta.p.z, 3.8); if (d) { if (d.forced) { Sta.say('This door is wrecked. It won\'t lock.'); return; } if (d.lock > 900) { Sta.say('Sealed tight.'); return; }
    d.lock = d.lock > 0 ? 0 : 1; if (d.lock && Math.hypot(Sta.p.x - Sta.cx(d.i), Sta.p.z - Sta.cz(d.j)) < 1.4) { d.lock = 0; Sta.say('Step clear of the door to lock it.'); return; }
    Sta.say(d.lock ? 'Door locked. It will hold the hunter for a while.' : 'Door unlocked.'); if (Snd.ok) Snd.clank(); Sta.locks = (Sta.locks || 0) + 1; return; }
  void sv;
};

/* ---------- scares and checkpoints, by where you are ---------- */
Sta.event = function (k) { if (Sta.events.has(k)) return false; Sta.events.add(k); return true; };
Sta.triggers = function () {
  const [i, j] = Sta.cell(Sta.p.x, Sta.p.z), sv = Sta.SV(); if (sv.won) return; const at = (a, b, r) => Math.hypot(i - a, j - b) <= (r || 0);
  /* checkpoints */
  for (let k = 1; k < Sta.CPS.length; k++) { if (Sta.CPS[k].esc) continue; const P = Sta.CPS[k]; if (k > Sta.cp && at(P.i, P.j, 0)) { Sta.cp = k; sv.cp = k; writeSave(); UI.toast('Checkpoint', 'info'); Sta.objective(); } }
  if (Sta.lv === 'lab') { Lab.triggers(i, j, at); return; }
  if (at(8, 2) && Sta.event('hallA')) { Sta.blackout = 2.5; Sta.spawn('c', Sta.cx(12), Sta.cz(2), { state: 'chase' }); if (Snd.ok) Sta.scratch(); Sta.say('The lights... something is in the hall.'); }
  if (at(14, 2) && Sta.event('crew')) { Sta.spawn('c', Sta.cx(15) + 0.5, Sta.cz(2), { drop: true }); Sta.shake = 0.8; }
  if (at(15, 11) && Sta.event('lab')) { Sta.blackout = 3.2; Sta.ghost = { x: Sta.cx(19), z: Sta.cz(12), t: 1.6 }; if (Snd.ok) { Sta.breath(1); Sta.thud(0.8); } Sta.say('Was that... something tall, by the far door?'); }
  if (Sta.events.has('rifle') && Sta.event('armory')) { Sta.spawn('c', Sta.cx(7), Sta.cz(11), { drop: true }); Sta.spawn('c', Sta.cx(8), Sta.cz(13), { drop: true }); }
  if (at(23, 12) && Sta.hasRifle && Sta.event('hall')) { if (Sta.hunter) { Sta.scene.remove(Sta.hunter.m); Sta.aliens.splice(Sta.aliens.indexOf(Sta.hunter), 1); } Sta.hunter = Sta.spawn('h', Sta.cx(20), Sta.cz(12), { state: 'chase', drop: true }); Sta.hunter.life = 40; Sta.say('BEHIND YOU. Run through the door and lock it (E)!'); if (Snd.ok) Sta.screech(1.2); }
  if (at(28, 20) && Sta.event('med')) { Sta.spawn('c', Sta.cx(30), Sta.cz(22), { drop: true }); }
  for (const T of Sta.tanks) if (!T.broke && Math.hypot(Sta.cx(T.i) - Sta.p.x, Sta.cz(T.j) - Sta.p.z) < 4.5 && Sta.cp >= 2) { T.broke = true; T.m.visible = false; Sta.splash(new THREE.Vector3(Sta.cx(T.i), 1.2, Sta.cz(T.j)), 18, 1.2); Sta.spawn('c', Sta.cx(T.i), Sta.cz(T.j), { state: 'chase' }); if (Snd.ok) { Snd.noiseHit(Snd.ctx.currentTime, 0.4, 0.4, 1500, 8000, Snd.sfx); Sta.screech(0.8); } Sta.shake = 0.6; }
  if (at(15, 21) && Sta.event('roar')) { if (Snd.ok) Sta.roar(0.5); Sta.say('Something huge is breathing behind that door.'); }
  if (Sta.room[j * Sta.W + i] === 13 && i <= 10 && !Sta.queen && Sta.event('queen')) Sta.wakeQueen();
};

/* ---------- light: the lamps flicker (some badly), blackouts, the red emergency lights; a few real lights follow you ---------- */
Sta.lights = function (dt) {
  Sta.blackout = Math.max(0, Sta.blackout - dt); const t = Sta.t, col = Sta.lampMesh.instanceColor, near = [];
  Sta.lamps.forEach((L, k) => { let on = 1; if (L.bad) { const f = Math.sin(t * 23 + L.ph) * Math.sin(t * 7.3 + L.ph * 2); on = f > -0.3 ? 1 : 0.05; } if (Sta.blackout > 0 && !L.red) on = 0; if (Sta.ventFx > 0) on *= Math.random() < 0.5 ? 0 : 1; const red = L.red || (Sta.lv === 'lab' && Lab.lock);
    if (red) { const p = 0.5 + 0.5 * Math.sin(t * 4 + L.ph); col.setXYZ(k, p, 0.05, 0.03); L.on = p; } else { col.setXYZ(k, on, on * 0.97, on * 0.92); L.on = on; }
    const d = Math.abs(L.x - Sta.p.x) + Math.abs(L.z - Sta.p.z); if (d < 26 && L.on > 0.1) near.push([d, L]); });
  col.needsUpdate = true; near.sort((a, b) => a[0] - b[0]);
  Sta.pool.forEach((P, k) => { const q = near[k]; if (!q) { P.intensity = 0; return; } const L = q[1]; P.position.set(L.x, Sta.WALLH - 0.3, L.z); const red = L.red || (Sta.lv === 'lab' && Lab.lock); P.color.setRGB(red ? 1 : 0.82, red ? 0.1 : 0.9, red ? 0.06 : 1); P.intensity = (red ? 1.1 : 0.85) * L.on * (Sta.lv === 'lab' ? 0.4 : 1); });
  Sta.amb.intensity = Sta.blackout > 0 ? 0.03 : Sta.lv === 'lab' ? 0.04 : 0.12;
  /* the hunter's shape glimpsed in the lab blackout */
  if (Sta.ghost) { Sta.ghost.t -= dt; if (!Sta.ghostM) { Sta.ghostM = Sta.mkHunter(); Sta.scene.add(Sta.ghostM); } Sta.ghostM.visible = Sta.ghost.t > 0; Sta.ghostM.position.set(Sta.ghost.x, 0, Sta.ghost.z); Sta.ghostM.rotation.y = Math.atan2(Sta.p.x - Sta.ghost.x, Sta.p.z - Sta.ghost.z); if (Sta.ghost.t <= 0) Sta.ghost = null; }
  /* the reactor vent */
  if (!Sta.ventG) return;
  Sta.ventT = Math.max(0, Sta.ventT - dt); Sta.ventFx = Math.max(0, Sta.ventFx - dt); const open = Sta.ventFx > 0 ? 1 : 0; Sta.ventHole.visible = Sta.ventFx > 0.05; for (const b of Sta.ventBlades) b.rotation.z += ((open ? 1.4 : 0) - b.rotation.z) * Math.min(1, dt * 8);
  Sta.ventRing.material.color.setHex(Sta.ventArmed ? (Math.sin(t * 6) > 0 ? 0xff3020 : 0xffb020) : 0x554020); Sta.btn.material.color.setHex(Sta.ventArmed && Sta.ventT <= 0 ? (Math.sin(t * 8) > 0 ? 0x40ff70 : 0x105020) : 0xff3020);
  if (Sta.ventFx > 0) { const vx = Sta.cx(Sta.VENT.i), vz = Sta.cz(Sta.VENT.j), dx = vx - Sta.p.x, dz = vz - Sta.p.z, d = Math.hypot(dx, dz); if (d < 10 && d > 0.1 && !Sta.dead) { Sta.p.x += dx / d * 3 * dt; Sta.p.z += dz / d * 3 * dt; } }
};

/* ---------- sound: the hum of the station, scratching in the walls, the hunter breathing, your heart when you're hurt ---------- */
Sta.screech = function (v) { if (!Snd.ok) return; const t = Snd.ctx.currentTime; v = v || 1; for (let k = 0; k < 5; k++) Snd.tone(t + k * 0.04, 2300 - k * 320, 0.4, 'sawtooth', 0.05 * v, 5200, 0.01, Snd.sfx); Snd.noiseHit(t, 0.4, 0.15 * v, 1800, 7000, Snd.sfx); };
Sta.scratch = function () { if (!Snd.ok) return; const t = Snd.ctx.currentTime; for (let k = 0; k < 6; k++) Snd.noiseHit(t + k * 0.06 + Math.random() * 0.03, 0.04, 0.06, 2600, 7000, Snd.sfx); };
Sta.thud = function (v) { if (!Snd.ok) return; const t = Snd.ctx.currentTime; Snd.tone(t, 52, 0.28, 'sine', 0.35 * v, 260, 0.004, Snd.sfx); Snd.noiseHit(t, 0.1, 0.1 * v, 0, 380, Snd.sfx); };
Sta.breath = function (v) { if (!Snd.ok) return; const t = Snd.ctx.currentTime; Snd.noiseHit(t, 1.1, 0.08 * v, 250, 900, Snd.sfx); Snd.noiseHit(t + 1.3, 0.9, 0.06 * v, 300, 1100, Snd.sfx); };
Sta.roar = function (v) { if (!Snd.ok) return; const t = Snd.ctx.currentTime; v = v || 1; for (let k = 0; k < 4; k++) Snd.tone(t + k * 0.03, 62 + k * 11, 1.5, 'sawtooth', 0.07 * v, 650, 0.12, Snd.sfx); Snd.noiseHit(t, 1.5, 0.28 * v, 80, 900, Snd.sfx); };
Sta.sounds = function (dt) {
  if (!Snd.ok) return; Snd.loopSet('staAmb', 41 + Math.sin(Sta.t * 0.3) * 2, 0.05, 'sawtooth', 160); Snd.loopSet('staHum', 60, Sta.blackout > 0 ? 0 : 0.012, 'square', 260);
  Sta.sT = (Sta.sT || 3) - dt; if (Sta.sT <= 0) { Sta.sT = 5 + Math.random() * 9; const r = Math.random(); if (r < 0.5) Sta.scratch(); else if (r < 0.75) { const t = Snd.ctx.currentTime; Snd.tone(t, 900 + Math.random() * 600, 1.2, 'sine', 0.015, 2000, 0.4, Snd.sfx); } else Sta.thud(0.25); }
  const H = Sta.hunter; if (H && !H.drop) { const d = Math.hypot(H.x - Sta.p.x, H.z - Sta.p.z); Sta.brT = (Sta.brT || 0) - dt; if (d < 16 && Sta.brT <= 0) { Sta.brT = 2.6; Sta.breath(clamp(1 - d / 16, 0.2, 1)); } }
  Sta.hbT = (Sta.hbT || 0) - dt; const scared = Sta.hp < 40 || (H && Math.hypot(H.x - Sta.p.x, H.z - Sta.p.z) < 10) || (Sta.queen && !Sta.queen.dead); if (scared && Sta.hbT <= 0) { Sta.hbT = Sta.hp < 25 ? 0.55 : 0.8; const t = Snd.ctx.currentTime; Snd.tone(t, 58, 0.12, 'sine', 0.3, 220, 0.005, Snd.sfx); Snd.tone(t + 0.2, 50, 0.12, 'sine', 0.22, 220, 0.005, Snd.sfx); }
  Sta.noise = Math.max(0, (Sta.noise || 0) - dt * 2);
};

/* ---------- keys, mouse and the HUD ---------- */
Sta.key = function (code) {
  if (code === 'Escape' || code === 'KeyP') { Sta.paused = !Sta.paused; Sta.firing = false; UI.toast(Sta.paused ? 'Paused · Esc to carry on · E at the airlock leaves the station' : 'Carrying on', 'info'); return; }
  if (Sta.paused || Sta.dead) return;
  if (code === 'KeyE') Sta.use(); else if (code === 'KeyR') Sta.doReload(); else if ((code === 'KeyQ' || code === 'Digit1' || code === 'Digit2') && Sta.hasRifle) { const w = code === 'Digit1' ? 'rifle' : code === 'Digit2' ? 'blaster' : Sta.wep === 'rifle' ? 'blaster' : 'rifle'; if (w !== Sta.wep) { Sta.wep = w; Sta.swapT = 0.4; Sta.reload = 0; } }
};
Sta.say = function (s) { Sta.msg = s; Sta.msgT = 5; };
Sta.ui = function (on) {
  if (!Sta.el) {
    const st = document.createElement('style'); st.textContent = '#sta{position:fixed;inset:0;z-index:30;pointer-events:none;font:600 15px Rajdhani,system-ui,sans-serif;color:#d6f5e0}#sta .x{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border:1.5px solid rgba(200,255,220,.75);border-radius:50%}#sta .x::after{content:"";position:absolute;left:6px;top:6px;width:2px;height:2px;background:#cfe}#sta .hp{position:absolute;left:22px;bottom:20px}#sta .bar{width:180px;height:7px;background:rgba(20,40,30,.8);border-radius:4px;margin-top:4px;overflow:hidden}#sta .bar i{display:block;height:100%;background:#7dff9a;border-radius:4px;transition:width .2s}#sta .am{position:absolute;right:22px;bottom:18px;text-align:right}#sta .am b{font-size:30px;color:#7dff9a}#sta .ob{position:absolute;left:22px;top:18px;max-width:46ch;color:#a9d8b8}#sta .ms{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);text-align:center;max-width:70ch;font-size:19px;color:#e8fff0;text-shadow:0 0 8px #000;transition:opacity .4s}#sta .vg{position:absolute;inset:0;box-shadow:inset 0 0 160px 60px rgba(0,0,0,.9)}#sta .rd{position:absolute;inset:0;box-shadow:inset 0 0 140px 50px rgba(160,0,0,.75);opacity:0}#sta .bk{position:absolute;inset:0;background:#000;opacity:0;display:flex;align-items:center;justify-content:center;font-size:26px;color:#9a9;letter-spacing:.05em}#sta .pr{position:absolute;left:50%;top:58%;transform:translateX(-50%);color:#cfe;font-size:16px}body.station #hud,body.station #phBtn,body.station #orb,body.station #orbMk{display:none!important}';
    document.head.appendChild(st); const el = Sta.el = document.createElement('div'); el.id = 'sta'; el.innerHTML = '<div class="vg"></div><div class="rd"></div><div class="x"></div><div class="ob"></div><div class="ms"></div><div class="pr"></div><div class="hp">HEALTH<div class="bar"><i></i></div></div><div class="am"></div><div class="bk"></div>'; document.body.appendChild(el);
    const gl = renderer.domElement; gl.addEventListener('pointerdown', (e) => { if (App.mode !== 'station' || Sta.paused) return; if (e.pointerType === 'mouse' && document.pointerLockElement !== gl) { try { const r = gl.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (er) { /* ignore */ } } if (e.button === 0) Sta.firing = true; });
    window.addEventListener('pointerup', () => { Sta.firing = false; });
    gl.addEventListener('pointermove', (e) => { if (App.mode !== 'station' || Sta.paused || Sta.dead) return; if (document.pointerLockElement === gl) { const k = 0.0022 * ((save.set && save.set.sens) || 1); Sta.yaw -= e.movementX * k; Sta.pitch = clamp(Sta.pitch - e.movementY * k, -1.3, 1.3); } });
  }
  Sta.el.hidden = !on;
};
Sta.hud = function () {
  if (!Sta.el) return; const q = (s) => Sta.el.querySelector(s); Sta.msgT = Math.max(0, (Sta.msgT || 0) - 1 / 60);
  q('.bar i').style.width = Math.max(0, Sta.hp) + '%'; q('.bar i').style.background = Sta.hp < 35 ? '#ff5a4a' : '#7dff9a';
  q('.am').innerHTML = Sta.wep === 'rifle' ? 'PULSE RIFLE<br><b>' + Sta.mag + '</b> / ' + Sta.res + (Sta.reload > 0 ? '<br>RELOADING' : '') : 'ARM BLASTER<br><b>' + Math.floor(Sta.charge) + '</b> / 6';
  q('.ob').textContent = (Sta.obj || '') + (Sta.lv === 'lab' && Lab.lock ? ' · ' + Math.max(0, Math.ceil(Lab.lock.t)) + ' s' : ''); const ms = q('.ms'); ms.textContent = Sta.msg || ''; ms.style.opacity = Sta.msgT > 0 ? 1 : 0;
  Sta.hurtA = Math.max(0, Sta.hurtA - 1 / 40); q('.rd').style.opacity = (Sta.dead ? 0.9 : Math.max(Sta.hurtA, Sta.hp < 30 ? 0.35 + 0.15 * Math.sin(Sta.t * 5) : 0)).toFixed(2);
  const D = Sta.dead, bk = q('.bk'); bk.style.opacity = D ? clamp((D.t - 1.6) / 1.2, 0, 1).toFixed(2) : 0; bk.textContent = D && D.t > 2.2 ? 'Dragged into the dark...' : '';
  let pr = ''; if (!D && !Sta.paused) { const [pi, pj] = Sta.cell(Sta.p.x, Sta.p.z); if (Sta.room[pj * Sta.W + pi] === 0) pr = Sta.lv === 'lab' ? 'E · climb back up to the park' : 'E · leave the station'; else if (Sta.lv === 'lab' && Lab.prompt()) pr = Lab.prompt(); else if (Sta.lv !== 'lab' && Math.hypot(Sta.p.x - (Sta.cx(Sta.CONSOLE.i) + 1.2), Sta.p.z - Sta.cz(Sta.CONSOLE.j)) < 2.4) pr = 'E · reactor vent switch'; else { const d = Sta.doorNear(Sta.p.x, Sta.p.z, 3.8); if (d && !d.forced && d.lock < 900) pr = d.lock > 0 ? 'E · unlock door' : 'E · lock door'; } }
  q('.pr').textContent = pr;
};
