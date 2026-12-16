/* ===== The track builder (TB), opened from the race office: build your own track, Polytrack style, on a grid floating in the sky, then drive it
   in the car you came in. Pieces: road (straights, turns, start, finish, checkpoints), hills (slopes, jump ramps, banked turns), stunts (loops,
   wall turns, boosters: on those you're carried round the curve if you're fast enough), scenery (walls, barriers, signs, trees, blocks).
   Driving it: the clock starts when you move, every checkpoint must be passed, your first finish sets the author time and the medals are
   measured against it (author, gold, silver, bronze); your best run comes back as a ghost. Tracks are kept in save.tracks (as many as you
   like); their ghosts in a localStorage key of their own (they are big). Share a track as a code (IR1:...) and load anyone's.
   It is its own world: the island is frozen while you are here (App.mode 'tb'), and the driving is an arcade model fitted to your car's speed. ===== */
const TB = (function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, CELL = 10, HS = 2.5, W = 8, GHK = 'island-rush-tb-ghosts';
  const T = { on: false, mode: 'edit', built: false };
  let S, cam, sun, grid, lvlPlane, M, CAR, GHO, root, el = {};

  /* ---------- the sky world ---------- */
  function buildWorld() {
    S = new THREE.Scene(); S.fog = new THREE.Fog(0xbfe4fb, 320, 1700);
    { const g = new THREE.SphereGeometry(1500, 32, 16), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 1500, k = clamp(y * 1.6 + 0.35, 0, 1), m = new THREE.Color(0xe9f6ff).lerp(new THREE.Color(0x58aef0), k); c.push(m.r, m.g, m.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); S.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }))); }
    cam = new THREE.PerspectiveCamera(60, 1, 0.1, 3000);
    S.add(new THREE.HemisphereLight(0xffffff, 0x8fb3d0, 0.75)); sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(120, 220, 80); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, far: 700 }); S.add(sun, sun.target);
    /* the ground: a grassy field with the building grid marked faintly on it (you can drive on it, slowly), rolling hills and woods out to the horizon */
    { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), id = g.createImageData(128, 128);
      for (let i = 0; i < 128 * 128; i++) { const v = 214 + Math.random() * 36; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } g.putImageData(id, 0, 0);
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 0, 128, 2); g.fillRect(0, 0, 2, 128);
      const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(400, 400); tx.offset.set(0.5, 0.5); tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const geo = new THREE.PlaneGeometry(4000, 4000, 100, 100), pp = geo.attributes.position, col = [], h = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); },
        vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
      const A = new THREE.Color(0x4a7c3e), B = new THREE.Color(0x5e9a4a), D = new THREE.Color(0x7d9450);   /* (the light here is bright: these come out a soft field green) */
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), n = vn(x / 260 + 7, y / 260 + 3) * 0.7 + vn(x / 70, y / 70) * 0.3, c = A.clone().lerp(B, n); if (vn(x / 150 + 40, y / 150) > 0.78) c.lerp(D, 0.5); col.push(c.r, c.g, c.b); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const gr = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, vertexColors: true, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(195, -0.12, 195); gr.receiveShadow = true; gr.userData.drive = gr.userData.grass = true; S.add(gr); T.groundMesh = gr; }
    { const hm = new THREE.MeshStandardMaterial({ color: 0x4f8346, roughness: 1, flatShading: true }), hg = new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2);
      for (let k = 0; k < 30; k++) { const a = k / 30 * TAU + Math.sin(k * 7.3) * 0.08, r = 1150 + Math.sin(k * 3.7) * 180, m = new THREE.Mesh(hg, hm); m.position.set(195 + Math.cos(a) * r, -1, 195 + Math.sin(a) * r); m.scale.set(230 + 90 * Math.sin(k * 5.1), 70 + 45 * Math.abs(Math.sin(k * 2.3)), 200 + 80 * Math.cos(k * 4.4)); m.rotation.y = a; S.add(m); }
      const tg = new THREE.CylinderGeometry(0.5, 0.7, 4, 5), lg = new THREE.IcosahedronGeometry(3.4, 0), N = 260, tr = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x8a5e3c, roughness: 1, flatShading: true }), N), lf = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: 0x3d7f45, roughness: 0.9, flatShading: true }), N), o = new THREE.Object3D();
      for (let k = 0; k < N; k++) { const a = Math.random() * TAU, r = 480 + Math.pow(Math.random(), 0.7) * 620, sc = 0.8 + Math.random() * 0.9, x = 195 + Math.cos(a) * r, z = 195 + Math.sin(a) * r;
        o.position.set(x, 2 * sc - 0.1, z); o.rotation.set(0, Math.random() * TAU, 0); o.scale.setScalar(sc); o.updateMatrix(); tr.setMatrixAt(k, o.matrix); o.position.y = 5.6 * sc; o.scale.set(sc, sc * (0.9 + Math.random() * 0.5), sc); o.updateMatrix(); lf.setMatrixAt(k, o.matrix); }
      S.add(tr, lf); }
    grid = new THREE.GridHelper(400, 40, 0x7fa8c8, 0xa9c9e2); grid.position.set(195, 0, 195); grid.material.transparent = true; grid.material.opacity = 0.55; S.add(grid);
    lvlPlane = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x2b7bd6, transparent: true, opacity: 0.06, depthWrite: false })); lvlPlane.rotation.x = -Math.PI / 2; lvlPlane.position.set(195, 0, 195); S.add(lvlPlane);
    const st = (c, r, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, flatShading: true }, o || {}));
    const chk = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 4, j * 4, 4, 4); } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; })();
    M = { road: st(0x3d434c, 0.85), edge: st(0xffffff, 0.6, { flatShading: false }), side: st(0xdfe7ee, 0.7), sideD: st(0xdfe7ee, 0.7, { side: THREE.DoubleSide }), pil: st(0xc8d4de, 0.8), green: st(0x2fbf71, 0.5, { emissive: 0x0b3d22 }), yellow: st(0xffc928, 0.5, { emissive: 0x3d2c00 }),
      dark: st(0x222831, 0.5), check: new THREE.MeshBasicMaterial({ map: chk }), boost: new THREE.MeshBasicMaterial({ color: 0x33e0ff }), red: st(0xff4b3a, 0.5), white: st(0xf4f7fa, 0.6), blue: st(0x3b82f6, 0.5), leaf: st(0x5cc46b, 0.8), trunk: st(0x9a6b45, 0.9), block: st(0xf1f4f8, 0.75),
      inv: new THREE.MeshBasicMaterial({ visible: false }), ghost: new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.35, depthWrite: false }), bad: new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.35, depthWrite: false }) };
  }

  /* ---------- a road ribbon along samples {p, side (to the left), up} ---------- */
  function samples(fn, n) {
    const out = []; for (let i = 0; i <= n; i++) { const t = i / n, a = fn(t), b = fn(Math.min(1, t + 0.001)), c0 = fn(Math.max(0, t - 0.001)), tan = b.p.clone().sub(c0.p).normalize(); let up, side;
      if (a.up) { up = a.up.clone(); side = new THREE.Vector3().crossVectors(up, tan).normalize(); up = new THREE.Vector3().crossVectors(tan, side).normalize(); }
      else { side = new THREE.Vector3().crossVectors(V(0, 1, 0), tan).normalize(); up = new THREE.Vector3().crossVectors(tan, side).normalize(); if (a.bank) { const q = new THREE.Quaternion().setFromAxisAngle(tan, a.bank); side.applyQuaternion(q); up.applyQuaternion(q); } }
      out.push({ p: a.p, tan, side, up }); }
    return out;
  }
  function ribbon(S_, mat, w0, w1, lift) {
    const pos = [], idx = []; S_.forEach((s, i) => { for (const w of [w0, w1]) { const q = s.p.clone().addScaledVector(s.side, w).addScaledVector(s.up, lift || 0); pos.push(q.x, q.y, q.z); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = m.castShadow = true; return m;
  }
  function strip(A, B, mat) { const pos = [], idx = []; A.forEach((a, i) => { const b = B[i]; pos.push(a.x, a.y, a.z, b.x, b.y, b.z); if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
  /* base: the piece is solid down to its foot (slopes and ramps are wedges, not thin sheets you could drive under); otherwise a 0.7 m slab (loops, wall turns) */
  function road(S_, base) {
    const G = new THREE.Group(), h = W / 2, top = ribbon(S_, M.road, -h, h); top.userData.drive = true; G.add(top); G.add(ribbon(S_, M.edge, h - 0.55, h - 0.25, 0.03)); G.add(ribbon(S_, M.edge, -h + 0.25, -h + 0.55, 0.03));
    const L = S_.map((s) => s.p.clone().addScaledVector(s.side, h)), R = S_.map((s) => s.p.clone().addScaledVector(s.side, -h)), foot = (a, s) => base ? V(a.x, -0.7, a.z) : a.clone().addScaledVector(s.up, -0.7), Lb = L.map((a, i) => foot(a, S_[i])), Rb = R.map((a, i) => foot(a, S_[i]));
    G.add(strip(Rb, Lb, M.sideD));   /* underneath */
    for (const [A, B] of [[L, Lb], [R, Rb]]) { const m = strip(A, B, M.sideD); m.userData.solid = true; G.add(m); }   /* the sides: you bump off them */
    for (const n of [0, S_.length - 1]) { const m = strip([L[n], Lb[n]], [R[n], Rb[n]], M.sideD); m.userData.solid = true; G.add(m); }   /* the ends */
    return G;
  }
  const arcL = (R0, cx, cz, bank) => (t) => { const th = t * Math.PI / 2; return { p: V(cx - R0 * Math.cos(th), 0, cz + R0 * Math.sin(th)), bank: bank ? bank(t) : 0 }; }, str = () => samples((t) => ({ p: V(0, 0, -5 + 10 * t) }), 4);
  function gate(G, mat, label) {
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6, 0.7), mat); p.position.set(sd * 4.8, 3, 0); p.castShadow = true; p.userData.solid = true; G.add(p); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(10.3, 1.2, 0.8), mat); b.position.set(0, 6.2, 0); b.castShadow = true; b.userData.solid = true; G.add(b);
    if (label) { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '800 24px system-ui'; g.textAlign = 'center'; g.fillText(label, 128, 25);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); s.position.set(0, 6.2, 0.42); G.add(s); const s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -0.42; G.add(s2); }
  }
  /* the pieces: each built in its own frame (anchor cell centred at 0,0; road runs along +z), with the cells it fills */
  const P = {
    straight: { cat: 'Road', name: 'Straight', ic: '┃', fp: [[0, 0]], path: str },
    turn: { cat: 'Road', name: 'Turn', ic: '↱', fp: [[0, 0]], path: () => samples(arcL(5, 5, -5), 12) },
    wide: { cat: 'Road', name: 'Wide turn', ic: '⤴', fp: [[0, 0], [1, 0], [0, 1], [1, 1]], path: () => samples(arcL(15, 15, -5), 24) },
    start: { cat: 'Road', name: 'Start', ic: '🟢', fp: [[0, 0]], path: str, deco: (G) => { gate(G, M.green, 'START'); const l = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.8), M.check); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.04, 0); G.add(l); } },
    finish: { cat: 'Road', name: 'Finish', ic: '🏁', fp: [[0, 0]], path: str, deco: (G) => { gate(G, M.dark, 'FINISH'); const l = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.6), M.check); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.04, 0); G.add(l); } },
    cp: { cat: 'Road', name: 'Checkpoint', ic: '🟨', fp: [[0, 0]], path: str, deco: (G) => gate(G, M.yellow, 'CHECKPOINT') },
    up: { cat: 'Hills', name: 'Slope', ic: '⟋', fp: [[0, 0]], path: () => samples((t) => ({ p: V(0, HS * sm(0, 1, t), -5 + 10 * t) }), 10) },
    steep: { cat: 'Hills', name: 'Steep slope', ic: '⫽', fp: [[0, 0]], path: () => samples((t) => ({ p: V(0, 2 * HS * sm(0, 1, t), -5 + 10 * t) }), 12) },
    ramp: { cat: 'Hills', name: 'Jump ramp', ic: '⤒', fp: [[0, 0]], path: () => samples((t) => ({ p: V(0, HS * t * t, -5 + 10 * t) }), 12) },   /* ends one height step up, kicking upward: carry on at the next height, or leave a gap and fly */
    bank: { cat: 'Hills', name: 'Banked turn', ic: '◜', fp: [[0, 0], [1, 0], [0, 1], [1, 1]], path: () => samples(arcL(15, 15, -5, (t) => -0.42 * Math.sin(t * Math.PI)), 24) },
    loop: { cat: 'Stunts', name: 'Loop', ic: '➰', fp: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]], guided: true, path: () => { const r = 7.5, sh = 10; return samples((t) => { const a = 0.16, b = 0.84; if (t < a) return { p: V(0, 0, -5 + (t / a) * 7) }; if (t > b) return { p: V(sh, 0, 2 + ((t - b) / (1 - b)) * 23) };
      const th = (t - a) / (b - a) * TAU, p = V(sh * (th / TAU), r - r * Math.cos(th), 2 + r * Math.sin(th)); return { p, up: V(sh * (th / TAU), r, 2).sub(p).normalize() }; }, 90); } },
    wall: { cat: 'Stunts', name: 'Wall turn', ic: '◟', fp: [[0, 0], [1, 0], [0, 1], [1, 1]], guided: true, path: () => samples(arcL(15, 15, -5, (t) => -1.25 * Math.sin(t * Math.PI)), 28) },
    boost: { cat: 'Stunts', name: 'Booster', ic: '⏩', fp: [[0, 0]], path: str, deco: (G) => { for (let k = 0; k < 3; k++) { const s = new THREE.Shape(); s.moveTo(-2.4, 0); s.lineTo(0, 1.6); s.lineTo(2.4, 0); s.lineTo(2.4, -0.9); s.lineTo(0, 0.7); s.lineTo(-2.4, -0.9); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), M.boost); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.05, -3 + k * 2.8); G.add(m); } } },
    wallS: { cat: 'Scenery', name: 'Wall', ic: '▭', fp: [[0, 0]], scen: (G) => { const b = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 1), M.white); b.position.set(0, 1.5, 4.5); b.castShadow = b.receiveShadow = true; G.add(b); } },
    barrier: { cat: 'Scenery', name: 'Barrier', ic: '▤', fp: [[0, 0]], scen: (G) => { for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 0.6), k % 2 ? M.white : M.red); b.position.set(-4 + k * 2, 0.5, 4.6); b.castShadow = true; G.add(b); } } },
    sign: { cat: 'Scenery', name: 'Arrow sign', ic: '➡', fp: [[0, 0]], scen: (G) => { for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.3), M.white); p.position.set(sd * 1.6, 1.5, 4.6); G.add(p); }
      const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ffc928'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#16324a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(14 + k * 36, 12); g.lineTo(40 + k * 36, 32); g.lineTo(14 + k * 36, 52); g.lineTo(26 + k * 36, 32); g.fill(); }
      const f = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }), b = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 0.2), [M.white, M.white, M.white, M.white, f, f]); b.position.set(0, 3.6, 4.6); b.castShadow = true; G.add(b); const cb = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.6, 0.6), M.inv); cb.position.set(0, 2.3, 4.6); cb.userData.inv = true; G.add(cb); } },
    tree: { cat: 'Scenery', name: 'Tree', ic: '🌳', fp: [[0, 0]], scen: (G) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3, 6), M.trunk); t.position.y = 1.5; t.castShadow = true; G.add(t); const l = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), M.leaf); l.position.y = 4.6; l.castShadow = true; G.add(l); } },
    block: { cat: 'Scenery', name: 'Block', ic: '⬜', fp: [[0, 0]], scen: (G) => { const b = new THREE.Mesh(new THREE.BoxGeometry(10, HS, 10), M.block); b.position.y = HS / 2 - 0.001; b.castShadow = b.receiveShadow = true; b.userData.drive = true; G.add(b); } }
  };
  const ORDER = ['straight', 'turn', 'wide', 'start', 'finish', 'cp', 'up', 'steep', 'ramp', 'bank', 'loop', 'wall', 'boost', 'wallS', 'barrier', 'sign', 'tree', 'block'];
  const RISE = { up: 1, steep: 2, ramp: 1, loop: 6, wall: 2, start: 2, finish: 2, cp: 2, tree: 2, sign: 1, wallS: 1 }; for (const k in RISE) P[k].rise = RISE[k];
  T.P = P; T.ORDER = ORDER;

  /* ---------- the track: placed pieces {t, i, k, h, r} ---------- */
  let track = [], built = [], occ = new Map(), undo = [], drives = [], solids = [];
  const rotXZ = (x, z, r) => { for (let n = 0; n < r; n++) { const t = x; x = z; z = -t; } return [x, z]; };
  const cellsOf = (pc) => P[pc.t].fp.map(([a, b]) => { const [x, z] = rotXZ(a, b, pc.r); return [pc.i + x, pc.k + z]; });
  function buildPiece(pc) {
    const D = P[pc.t], G = new THREE.Group(); G.position.set(pc.i * CELL, pc.h * HS, pc.k * CELL); G.rotation.y = pc.r * Math.PI / 2; let path = null;
    if (D.path) { path = D.path(); G.add(road(path, !D.guided)); if (D.deco) D.deco(G); const y0 = pc.h * HS;
      if (y0 > 0.5 && !D.guided) for (const f of [0.25, 0.75]) { const s = path[Math.round(f * (path.length - 1))], h = y0 - 0.7; if (h > 0.3) { const c = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, 1.4), M.pil); c.position.set(s.p.x, -0.7 - h / 2, s.p.z); c.castShadow = true; c.userData.solid = true; G.add(c); } } }
    if (D.scen) { D.scen(G); G.traverse((o) => { if (o.isMesh) o.userData.solid = true; }); }   /* scenery is solid */
     if (pc.t === 'loop') G.traverse((o) => { if (o.isMesh && o.material === M.edge) o.material = M.blue; });
    S.add(G); G.updateMatrixWorld(true);
    const wp = path ? path.map((s) => ({ p: s.p.clone().applyMatrix4(G.matrixWorld), tan: s.tan.clone().transformDirection(G.matrixWorld), side: s.side.clone().transformDirection(G.matrixWorld), up: s.up.clone().transformDirection(G.matrixWorld) })) : null;
    const drive = [], solid = []; G.traverse((o) => { if (o.userData.solid) solid.push(o); if (o.userData.drive) { drive.push(o); if (pc.t === 'bank') o.userData.grip = 1.6; } });   /* a banked turn holds you in */ return { pc, G, wp, drive, solid, D };
  }
  function rebuild() { for (const b of built) S.remove(b.G); built = track.map(buildPiece); occ.clear(); track.forEach((pc, n) => { for (const [i, k] of cellsOf(pc)) for (let hh = pc.h; hh <= pc.h + (P[pc.t].rise || 0); hh++) occ.set(i + ',' + k + ',' + hh, n); }); drives = built.flatMap((b) => b.drive).concat([T.groundMesh]); solids = built.flatMap((b) => b.solid); if (T.sel) selPc(track.includes(T.sel) ? T.sel : null); status(); }
  function edited() { rebuild(); const t = curTrack(); if (t) { t.c = code(); writeSave(); } }
  const SAMPLE = [['start', 0, 0, 0, 0], ['straight', 0, 1, 0, 0], ['straight', 0, 2, 0, 0], ['straight', 0, 3, 0, 0], ['up', 0, 4, 0, 0], ['straight', 0, 5, 1, 0], ['ramp', 0, 6, 1, 0], ['straight', 0, 8, 0, 0], ['straight', 0, 9, 0, 0], ['straight', 0, 10, 0, 0], ['straight', 0, 11, 0, 0], ['straight', 0, 12, 0, 0], ['straight', 0, 13, 0, 0],
    ['cp', 0, 14, 0, 0], ['wide', 0, 15, 0, 0], ['straight', 2, 16, 0, 1], ['boost', 3, 16, 0, 1], ['loop', 4, 16, 0, 1], ['straight', 7, 15, 0, 1], ['straight', 8, 15, 0, 1], ['bank', 9, 15, 0, 1], ['straight', 10, 13, 0, 2], ['cp', 10, 12, 0, 2], ['straight', 10, 11, 0, 2], ['straight', 10, 10, 0, 2], ['finish', 10, 9, 0, 2],
    ['tree', 2, 3, 0, 0], ['tree', -2, 6, 0, 0], ['barrier', 1, 14, 0, 3], ['sign', 1, 15, 0, 3], ['tree', 6, 13, 0, 0], ['block', 12, 11, 0, 0], ['block', 12, 11, 1, 0], ['tree', 12, 11, 2, 0], ['wallS', 11, 8, 0, 0], ['tree', -2, 12, 0, 0], ['tree', 8, 7, 0, 0], ['tree', -3, 9, 0, 0]];

  /* ---------- your tracks (save.tracks) and share codes ---------- */
  const TR = () => save.tracks || (save.tracks = []);
  const curTrack = () => TR().find((t) => t.id === T.cur);
  function code() { return 'IR1:' + btoa(unescape(encodeURIComponent(JSON.stringify([el.name ? el.name.value.slice(0, 40) : 'Track', track.map((p) => [ORDER.indexOf(p.t), p.i, p.k, p.h, p.r])])))); }
  function parse(c) { try { const [n, a] = JSON.parse(decodeURIComponent(escape(atob(String(c).trim().replace(/^IR1:/, ''))))); if (!Array.isArray(a)) return null;
    return { n: String(n || 'Track').slice(0, 40), pcs: a.filter((x) => Array.isArray(x) && ORDER[x[0]]).slice(0, 2000).map((x) => ({ t: ORDER[x[0]], i: clamp(x[1] | 0, -200, 200), k: clamp(x[2] | 0, -200, 200), h: clamp(x[3] | 0, 0, 12), r: (x[4] | 0) & 3 })) }; } catch (e) { return null; } }
  function openTrack(t) { const d = parse(t.c) || { n: t.n, pcs: [] }; T.cur = t.id; save.tbLast = t.id; track = d.pcs; el.name.value = t.n; undo = []; rebuild(); writeSave(); }
  function newTrack(name, c) { const t = { id: 't' + Date.now().toString(36) + ((Math.random() * 1e4) | 0), n: name || 'New track', c: c || 'IR1:' + btoa(JSON.stringify([name || 'New track', []])) }; TR().push(t); return t; }
  /* bests, author time and ghost belong to one exact version of the track: change it and they reset */
  function ghosts() { try { return JSON.parse(localStorage.getItem(GHK) || '{}'); } catch (e) { return {}; } }
  const sig = () => JSON.stringify(track.map((p) => [ORDER.indexOf(p.t), p.i, p.k, p.h, p.r]));   /* the layout alone: renaming keeps your times */
  function rec() { const t = curTrack(); if (!t) return {}; const c = sig(); if (t.rc !== c) { t.rc = c; t.best = t.author = null; const g = ghosts(); delete g[t.id]; try { localStorage.setItem(GHK, JSON.stringify(g)); } catch (e) { /* full */ } } return t; }

  /* ---------- the page around it ---------- */
  function buildUI() {
    const st = document.createElement('style'); st.textContent = '#tb{position:fixed;inset:0;z-index:35;pointer-events:none;font:15px/1.35 system-ui,sans-serif;color:#16324a}#tb .pan{position:fixed;background:rgba(255,255,255,.93);border-radius:12px;box-shadow:0 4px 18px rgba(20,50,80,.18);pointer-events:auto}' +
      '#tb [hidden]{display:none!important}body.touch #tb .tbHelp{display:none!important}#tb.drv .ed,#tb:not(.drv) .dr{display:none!important}#tb button{font:600 14px system-ui;border:1px solid #c9d9e6;background:#fff;color:#16324a;border-radius:9px;padding:7px 11px;min-height:38px;cursor:pointer}#tb button.on{background:#16324a;color:#fff;border-color:#16324a}#tb button.go{background:#ff5a36;color:#fff;border-color:#ff5a36}' +
      '#tbTop{left:12px;right:12px;top:12px;display:flex;gap:8px;align-items:center;padding:8px 10px;flex-wrap:wrap}#tbTop b{font-size:17px;margin-right:6px}#tb #tbName{font:600 15px system-ui;border:1px solid #c9d9e6;border-radius:8px;padding:6px 8px;width:170px;color:#16324a;background:#fff;box-shadow:none;text-transform:none;letter-spacing:0}' +
      '#tbPal{left:12px;top:76px;bottom:62px;width:196px;padding:10px;overflow-y:auto}#tbPal h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5a7690;margin:10px 2px 6px}#tbPal .g{display:grid;grid-template-columns:1fr 1fr;gap:6px}#tbPal button{padding:6px;min-height:52px;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:2px}#tbPal button span{font-size:20px;line-height:1}' +
      '#tbBot{left:220px;right:12px;bottom:12px;padding:8px 12px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:13px;color:#46627a}#tbBot kbd{background:#eef4f9;border:1px solid #c9d9e6;border-radius:5px;padding:1px 6px;font:600 12px system-ui;color:#16324a}' +
      '#tbHud{left:50%;top:76px;transform:translateX(-50%);padding:8px 18px;text-align:center}#tbHud .t{font:800 34px system-ui;font-variant-numeric:tabular-nums}#tbHud .s{font-size:13px;color:#46627a}#tbSpd{right:16px;bottom:16px;padding:8px 14px;font:800 26px system-ui;font-variant-numeric:tabular-nums}' +
      '#tbRes{left:50%;top:50%;transform:translate(-50%,-50%);padding:18px 22px;min-width:300px;text-align:center}#tbRes h2{margin:0 0 6px;font-size:22px}#tbRes .m{display:flex;gap:6px;justify-content:center;margin:12px 0}#tbRes .m div{padding:6px 8px;border-radius:8px;background:#eef4f9;font-size:12px;opacity:.45}#tbRes .m div.got{opacity:1;font-weight:700}' +
      '#tbModal{left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,520px);padding:16px;max-height:80vh;overflow-y:auto}#tbModal textarea{width:100%;height:110px;font:12px ui-monospace,monospace;border:1px solid #c9d9e6;border-radius:8px;padding:8px;box-sizing:border-box}#tbModal .r{display:flex;gap:6px;align-items:center;padding:6px 0;border-bottom:1px solid #e3edf5}#tbModal .r span{flex:1;font-weight:600}' +
      '#tbTip{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);background:rgba(22,50,74,.9);color:#fff;padding:7px 14px;border-radius:10px;font-size:14px;opacity:0;transition:opacity .3s}#tbTouch button{position:fixed;bottom:18px;width:76px;height:76px;border-radius:50%!important;font-size:26px!important;pointer-events:auto;opacity:.85}' +
      '@media (max-width:700px){#tbPal{width:150px}#tbBot{left:170px}}body.tbon #hud,body.tbon #phBtn,body.tbon #orb,body.tbon #orbMk,body.tbon #toasts,body.tbon #touch{display:none!important}';
    document.head.appendChild(st); root = document.createElement('div'); root.id = 'tb'; root.hidden = true;
    root.innerHTML = '<div id="tbTop" class="pan"><b>🏁 Track builder</b><input id="tbName" aria-label="Track name" maxlength="40"><button id="tbDrive" class="go ed">▶ Test drive</button><button id="tbRe" class="go dr">↻ Restart</button><button id="tbCk" class="dr">⟲ Checkpoint</button><button id="tbEd" class="dr">✎ Back to editor</button><button id="tbUndo" class="ed">↶ Undo</button><button id="tbClear" class="ed">Clear</button><button id="tbShare" class="ed">Share code</button><button id="tbMine" class="ed">My tracks</button><button id="tbExit">◀ Race office</button></div>' +
      '<div id="tbPal" class="pan"></div><div id="tbBot" class="pan"><button id="tbRot" title="Rotate (R)">⟳ Rotate</button><button id="tbUp" title="Higher (E)">▲</button><button id="tbDn" title="Lower (Q)">▼</button><button id="tbEr" title="Delete pieces by clicking them">🧽 Erase</button><button id="tbMove" title="Pick up a placed piece and move it with the arrow keys (M)">✋ Move</button><button id="tbSnap" class="on" title="New pieces come in at the height of the road they join (H)">🧲 Match height</button><button id="tbZi" title="Zoom in">＋</button><button id="tbZo" title="Zoom out">－</button><span id="tbMv" hidden style="display:inline-flex;gap:4px"><button data-mv="ArrowLeft" title="Move left">←</button><button data-mv="ArrowUp" title="Move away">↑</button><button data-mv="ArrowDown" title="Move nearer">↓</button><button data-mv="ArrowRight" title="Move right">→</button><button data-mv="del" title="Delete it">🗑</button></span><span id="tbStat"></span><span><kbd>Click</kbd> place</span><span><kbd>R</kbd> rotate</span><span><kbd>Q</kbd>/<kbd>E</kbd> height</span><span><kbd>Right-click</kbd> delete</span><span><kbd>Drag</kbd> orbit · <kbd>Shift-drag</kbd>/<kbd>WASD</kbd> pan · wheel zoom</span><span><kbd>M</kbd> move tool: click a piece, then <kbd>←↑↓→</kbd></span><span><kbd>Ctrl+Z</kbd> undo</span></div>' +
      '<div class="pan dr tbHelp" style="left:12px;bottom:12px;padding:7px 12px;font-size:13px;color:#46627a;max-width:calc(100vw - 200px)">W/S or ↑/↓ drive · A/D steer · Space handbrake · R back to checkpoint · Enter restart · C camera · Esc editor</div><div id="tbHud" class="pan" hidden><div class="t" id="tbTm">0:00.000</div><div class="s" id="tbCp"></div></div><div id="tbSpd" class="pan" hidden>0 km/h</div>' +
      '<div id="tbRes" class="pan" hidden><h2 id="tbRT">Finished!</h2><div id="tbRTime" style="font:800 30px system-ui"></div><div id="tbRBest" style="font-size:13px;color:#46627a"></div><div class="m" id="tbRMed"></div><button id="tbAgain" class="go">Drive again</button> <button id="tbBack">Back to editor</button></div>' +
      '<div id="tbModal" class="pan" hidden></div><div id="tbTip"></div><div id="tbTouch" hidden><button data-k="L" style="left:18px">◀</button><button data-k="R" style="left:104px">▶</button><button data-k="B" style="right:104px">▼</button><button data-k="G" style="right:18px">▲</button></div>';
    document.body.appendChild(root); root.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) b.blur(); });   /* so Space/Enter don't press it again */
     for (const id of ['Top', 'Pal', 'Bot', 'Hud', 'Spd', 'Res', 'Modal', 'Tip', 'Touch', 'Name', 'Stat', 'Tm', 'Cp', 'RT', 'RTime', 'RBest', 'RMed', 'Mv']) el[id.toLowerCase()] = root.querySelector('#tb' + id);
    let h = '', cat = ''; for (const id of ORDER) { const D = P[id]; if (D.cat !== cat) { if (cat) h += '</div>'; cat = D.cat; h += '<h3>' + cat + '</h3><div class="g">'; } h += '<button type="button" data-p="' + id + '"><span>' + D.ic + '</span>' + D.name + '</button>'; } el.pal.innerHTML = h + '</div>';
    el.pal.onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; T.piece = b.dataset.p; setTool('place'); selUI(); makeGhost(); };
    const on = (id, f) => { root.querySelector('#tb' + id).onclick = f; };
    on('Drive', startDrive); on('Undo', doUndo); on('Clear', () => { undo.push({ a: 'set', prev: track.slice() }); track = []; edited(); }); on('Share', showShare); on('Mine', showList); on('Exit', T.close); on('Rot', () => { if (T.sel) movePc(0, 0, 0, 1); else T.rot = (T.rot + 1) % 4; }); on('Up', () => { if (T.sel) movePc(0, 0, 1, 0); else { T.lvl = Math.min(12, T.lvl + 1); status(); } }); on('Dn', () => { if (T.sel) movePc(0, 0, -1, 0); else { T.lvl = Math.max(0, T.lvl - 1); status(); } });
    on('Er', () => setTool(T.tool === 'erase' ? 'place' : 'erase')); on('Move', () => setTool(T.tool === 'move' ? 'place' : 'move')); on('Snap', () => { T.snapH = !T.snapH; root.querySelector('#tbSnap').classList.toggle('on', T.snapH); tip(T.snapH ? 'Match height: on' : 'Match height: off'); });
    el.mv.onclick = (e) => { const b = e.target.closest('[data-mv]'); if (!b || !T.sel) return; if (b.dataset.mv === 'del') delPc(T.sel); else moveDir(b.dataset.mv); }; on('Again', startDrive); on('Re', startDrive); on('Ck', respawn); on('Zi', () => { orbit.dist = clamp(orbit.dist / 1.25, 25, 420); }); on('Zo', () => { orbit.dist = clamp(orbit.dist * 1.25, 25, 420); }); on('Ed', toEdit); on('Back', toEdit);
    el.name.onchange = () => { const t = curTrack(); if (t) { t.n = el.name.value.slice(0, 40) || t.n; t.c = code(); writeSave(); } };
    root.querySelectorAll('#tbTouch button').forEach((b) => { b.onpointerdown = () => { tk[b.dataset.k] = 1; }; b.onpointerup = b.onpointerleave = () => { tk[b.dataset.k] = 0; }; });
    const cv = renderer.domElement;
    cv.addEventListener('contextmenu', (e) => { if (T.on) e.preventDefault(); });
    cv.addEventListener('pointerdown', (e) => { if (!T.on || T.mode !== 'edit') return; downAt = [e.clientX, e.clientY, e.button]; if (e.button <= 2) drag = { x: e.clientX, y: e.clientY, yaw: orbit.yaw, pitch: orbit.pitch, tx: orbit.tx, tz: orbit.tz, pan: e.button === 1 || e.shiftKey, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } });
    cv.addEventListener('pointermove', (e) => { if (!T.on) return; mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); if (drag && T.mode === 'edit') { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 6) return; drag.moved = true;
      if (drag.pan) { const c = Math.cos(orbit.yaw), s = Math.sin(orbit.yaw), k = orbit.dist / 500; orbit.tx = drag.tx - (dx * c + dy * s) * k; orbit.tz = drag.tz - (-dx * s + dy * c) * k; } else { orbit.yaw = drag.yaw - dx * 0.006; orbit.pitch = clamp(drag.pitch + dy * 0.005, 0.15, 1.45); } } });
    cv.addEventListener('pointerup', (e) => { if (!T.on) return; const d = downAt, moved = d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 5; drag = null; downAt = null; if (!d || T.mode !== 'edit') return; if (!moved) { if (d[2] === 0 && !e.shiftKey) { if (T.tool === 'move') selPc(pickPc()); else if (T.tool === 'erase') del(); else place(); } else if (d[2] === 2) del(); } });
    cv.addEventListener('wheel', (e) => { if (!T.on || T.mode !== 'edit') return; orbit.dist = clamp(orbit.dist * (1 + Math.sign(e.deltaY) * 0.1), 25, 420); e.preventDefault(); }, { passive: false });
  }
  let tipT = 0; function tip(s) { el.tip.textContent = s; el.tip.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => { el.tip.style.opacity = 0; }, 1800); }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  function showShare() {
    const m = el.modal; m.innerHTML = '<h3 style="margin:0 0 8px">Share code</h3><p style="margin:0 0 8px;font-size:13px">Copy this and send it to a friend. To load a code someone sent you, paste it here and press Load (it opens as a new track).</p><textarea id="tbCode"></textarea><div style="display:flex;gap:8px;margin-top:8px"><button id="tbCopy">Copy</button><button id="tbLoad" class="go">Load</button><button id="tbCls">Close</button></div>';
    m.hidden = false; const ta = m.querySelector('#tbCode'); ta.value = code();
    m.querySelector('#tbCopy').onclick = () => { try { navigator.clipboard.writeText(ta.value).then(() => tip('Copied'), () => { ta.select(); tip('Selected: copy it with Ctrl+C'); }); } catch (e) { ta.select(); } };
    m.querySelector('#tbLoad').onclick = () => { const d = parse(ta.value); if (!d) { tip('That code doesn\'t look right'); return; } const t = newTrack(d.n, ta.value.trim()); openTrack(t); m.hidden = true; tip('Loaded "' + d.n + '"'); };
    m.querySelector('#tbCls').onclick = () => { m.hidden = true; };
  }
  function showList() {
    const m = el.modal, L = TR(); m.innerHTML = '<h3 style="margin:0 0 8px">My tracks</h3><div>' + L.map((t, i) => '<div class="r"><span>' + esc(t.n) + (t.id === T.cur ? ' <small style="color:#5a7690">(open)</small>' : '') + (t.best ? ' <small style="color:#5a7690">· best ' + fmt(t.best) + '</small>' : '') + '</span><button data-l="' + i + '">Open</button><button data-c="' + i + '">Copy</button><button data-d="' + i + '">Delete</button></div>').join('') +
      '</div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button id="tbNew" class="go">New track</button><button id="tbSamp">New from the sample</button><button id="tbCls">Close</button></div>'; m.hidden = false;
    m.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => { openTrack(L[+b.dataset.l]); m.hidden = true; }; });
    m.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { const s = L[+b.dataset.c], t = newTrack(s.n + ' (copy)', s.c); writeSave(); showList(); void t; }; });
    m.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { const t = L[+b.dataset.d]; if (b.dataset.sure) { L.splice(+b.dataset.d, 1); const g = ghosts(); delete g[t.id]; try { localStorage.setItem(GHK, JSON.stringify(g)); } catch (e) { /* ignore */ } if (t.id === T.cur) { if (!L.length) newTrack('New track'); openTrack(L[0]); } writeSave(); showList(); } else { b.dataset.sure = 1; b.textContent = 'Sure?'; } }; });
    m.querySelector('#tbNew').onclick = () => { openTrack(newTrack('New track')); m.hidden = true; };
    m.querySelector('#tbSamp').onclick = () => { const t = newTrack('Sky Circuit'); track = SAMPLE.map(([t2, i, k, h, r]) => ({ t: t2, i, k, h, r })); el.name.value = t.n; T.cur = t.id; t.c = code(); openTrack(t); m.hidden = true; };
    m.querySelector('#tbCls').onclick = () => { m.hidden = true; };
  }

  /* ---------- the editor ---------- */
  let orbit = { yaw: -0.75, pitch: 0.72, dist: 210, tx: 48, tz: 88 }, ghost = null, downAt = null, drag = null; const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), tk = {};
  T.piece = 'straight'; T.rot = 0; T.lvl = 0;
  function selUI() { el.pal.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('on', b.dataset.p === T.piece)); status(); }
  function status() { if (!el.stat) return; let h; if (T.tool === 'move') h = T.sel ? '<b>' + P[T.sel.t].name + '</b> picked up · arrows move · R turn · Q/E height · Del delete · Esc drop' : '<b>Move:</b> click a piece to pick it up';
    else if (T.tool === 'erase') h = '<b>Erase:</b> click pieces to delete them'; else h = '<b>' + P[T.piece].name + '</b> · height ' + (T.mh != null ? T.mh + ' <span style="color:#2f9e5a">(matched)</span>' : T.lvl); el.stat.innerHTML = h + ' · ' + track.length + ' pieces'; }
  function makeGhost() { if (ghost) S.remove(ghost); const b = buildPiece({ t: T.piece, i: 0, k: 0, h: 0, r: 0 }); S.remove(b.G); ghost = b.G; ghost.traverse((o) => { if (o.isMesh) { if (o.userData.inv) o.visible = false; o.material = M.ghost; o.castShadow = false; } }); S.add(ghost); }
  function hoverCell() { ray.setFromCamera(mouse, cam); const e = T.tool === 'place' && P[T.piece].path ? endSnap() : null; if (e) return e; const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -T.lvl * HS), p)) return null; return [Math.round(p.x / CELL), Math.round(p.z / CELL)]; }
  /* point near the open end of a road (even one up in the air) and the next piece goes on there */
  function endSnap() { let best = null, bd = 7; for (const b of built) { if (!b.wp) continue; for (const [s, sg] of [[b.wp[0], -1], [b.wp[b.wp.length - 1], 1]]) { const E = s.p, d = ray.ray.distanceToPoint(E); if (d >= bd) continue; const lv = Math.round(E.y / HS); if (Math.abs(E.y / HS - lv) > 0.05) continue;
      const out = s.tan.clone().multiplyScalar(sg); out.y = 0; if (out.lengthSq() < 0.01) continue; out.normalize(); const q = E.clone().addScaledVector(out, CELL / 2), i = Math.round(q.x / CELL), k = Math.round(q.z / CELL); if (occ.has(i + ',' + k + ',' + lv)) continue; bd = d; best = [i, k, lv]; } } return best; }
  const fits = (pc, ign) => cellsOf(pc).every(([i, k]) => { for (let hh = pc.h; hh <= pc.h + (P[pc.t].rise || 0); hh++) { const o = occ.get(i + ',' + k + ',' + hh); if (o !== undefined && o !== ign) return false; } return true; });
  /* "match height": a piece put against the open end of a road comes in at that road's height (a straight after a slope goes up a step by itself) */
  function matchH(t, i, k, r) { const D = P[t]; if (!D.path || !T.snapH) return null; if (!D.ends) { const p = D.path(); D.ends = [p[0].p, p[p.length - 1].p]; } const a = r * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    for (const e of D.ends) { const x = i * CELL + e.x * ca + e.z * sa, z = k * CELL - e.x * sa + e.z * ca; for (const b of built) { if (!b.wp) continue; for (const E of [b.wp[0].p, b.wp[b.wp.length - 1].p]) { if (Math.hypot(E.x - x, E.z - z) > 1) continue; const hh = (E.y - e.y) / HS, hr = Math.round(hh); if (Math.abs(hh - hr) < 0.05 && hr >= 0 && hr <= 12) return hr; } } }
    return null; }
  /* the move tool: pick up a placed piece, then arrows move it (as you're looking), R turns it, Q/E lift it, Delete bins it */
  let selBox = null; T.sel = null; T.tool = 'place'; T.snapH = true;
  function pickPc() { ray.setFromCamera(mouse, cam); const hits = ray.intersectObjects(built.map((b) => b.G), true); if (!hits.length) return null; const o0 = hits[0].object, g = built.find((b) => { let o = o0; while (o) { if (o === b.G) return true; o = o.parent; } return false; }); return g ? g.pc : null; }
  function selPc(pc) { T.sel = pc || null; if (selBox) { S.remove(selBox); selBox = null; } const b = pc && built.find((x) => x.pc === pc); if (b) { selBox = new THREE.BoxHelper(b.G, 0xff9f1a); selBox.material.depthTest = false; selBox.renderOrder = 5; S.add(selBox); } if (el.mv) el.mv.hidden = !T.sel; status(); }
  function movePc(di, dk, dh, dr) { const p = T.sel; if (!p) return false; const n = track.indexOf(p), q = { t: p.t, i: p.i + di, k: p.k + dk, h: p.h + dh, r: (p.r + dr) & 3 }; if (q.h < 0 || q.h > 12) return false; if (!fits(q, n)) { tip('Something is in the way'); return false; }
    undo.push({ a: 'mv', pc: p, prev: { i: p.i, k: p.k, h: p.h, r: p.r } }); Object.assign(p, q); edited(); Snd.beep(500, 0.02); return true; }
  function moveDir(code) { let fx = -Math.sin(orbit.yaw), fz = -Math.cos(orbit.yaw); if (Math.abs(fx) > Math.abs(fz)) { fx = Math.sign(fx); fz = 0; } else { fz = Math.sign(fz); fx = 0; } const m = { ArrowUp: [fx, fz], ArrowDown: [-fx, -fz], ArrowRight: [-fz, fx], ArrowLeft: [fz, -fx] }[code]; return m ? movePc(m[0], m[1], 0, 0) : false; }
  function setTool(t) { T.tool = t; T.erase = t === 'erase'; root.querySelector('#tbEr').classList.toggle('on', t === 'erase'); root.querySelector('#tbMove').classList.toggle('on', t === 'move'); if (ghost) ghost.visible = t === 'place'; if (t !== 'move') selPc(null); status(); }
  function place() { const c = hoverCell(); if (!c) return; const mh0 = matchH(T.piece, c[0], c[1], T.rot), mh = mh0 != null ? mh0 : c[2], pc = { t: T.piece, i: c[0], k: c[1], h: mh != null ? mh : T.lvl, r: T.rot }; if (!fits(pc)) { tip('Something is already there'); return; } if (track.length >= 2000) { tip('That\'s the most pieces a track can have'); return; } track.push(pc); undo.push({ a: 'add', pc }); edited(); Snd.beep(560, 0.03); }
  function delPc(pc) { const n = track.indexOf(pc); if (n < 0) return; track.splice(n, 1); undo.push({ a: 'del', pc, n }); if (T.sel === pc) T.sel = null; edited(); Snd.beep(330, 0.03); }
  function del() { const pc = pickPc(); if (pc) delPc(pc); }
  function doUndo() { const u = undo.pop(); if (!u) return; if (u.a === 'add') track.splice(track.indexOf(u.pc), 1); else if (u.a === 'del') track.splice(u.n, 0, u.pc); else if (u.a === 'set') track = u.prev; else if (u.a === 'mv') Object.assign(u.pc, u.prev); edited(); }

  /* ---------- driving: an arcade model fitted to your car ---------- */
  let cr = null, run = null, best = null, fpView = false, rt = 0; const dn = new THREE.Raycaster();
  function carStats() { const d = CUR || {}, vmax = clamp((d.dial || 260) / 3.6 * 0.72, 32, 90), acc = clamp(((d.t && d.t.Tmax) || 450) / ((d.p && d.p.m) || 1400) * 50, 12, 34), grip = clamp((d.t && d.t.mu) || 1.1, 0.8, 1.5); return { vmax, acc, grip }; }
  /* a copy of your car's looks only (the real one carries game state in userData that won't clone) */
  function cloneVis(o) { const n = o.isMesh ? new THREE.Mesh(o.geometry, o.material) : new THREE.Group(); n.position.copy(o.position); n.quaternion.copy(o.quaternion); n.scale.copy(o.scale); n.visible = o.visible;
    for (const ch of o.children) if (ch.isMesh || ch.type === 'Group' || ch.type === 'Object3D') n.add(cloneVis(ch)); return n; }
  function makeCar() {
    if (CAR) { S.remove(CAR); S.remove(GHO); } CAR = new THREE.Group(); let m = null; try { m = cloneVis(car.ext || car.body); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.visible = true;   /* (hidden on the island in the cockpit view) */ } catch (e) { m = null; }
    if (!m) { m = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 4.2), M.red); m.position.y = 0.7; } CAR.add(m); CAR.traverse((o) => { if (o.isMesh) o.castShadow = true; }); S.add(CAR); CAR.visible = false;
    GHO = CAR.clone(true); const gm = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.35, depthWrite: false }); GHO.traverse((o) => { if (o.isMesh) o.material = gm; }); GHO.visible = false; S.add(GHO);
  }
  function spawnAt(b) { const s = b.wp[Math.floor(b.wp.length / 2)]; cr = { p: s.p.clone().addScaledVector(s.up, 0.02), yaw: Math.atan2(s.tan.x, s.tan.z), v: 0, vy: 0, ground: true, q: new THREE.Quaternion(), guided: null }; }
  function startDrive() { if (selBox) selBox.visible = false;
    const st = built.find((b) => b.pc.t === 'start'); if (!st) { tip('Place a Start piece first'); return; } T.mode = 'drive'; root.classList.add('drv'); grid.visible = lvlPlane.visible = false; el.res.hidden = true; el.modal.hidden = true; el.pal.hidden = el.bot.hidden = true; el.hud.hidden = el.spd.hidden = false; if (ghost) ghost.visible = false;
    el.touch.hidden = !TouchIn.on; makeCar(); CAR.visible = true; spawnAt(st); const R0 = rec(); best = R0; run = { t: 0, go: false, cps: new Set(), need: built.filter((b) => b.pc.t === 'cp').length, last: st, lastCp: null, rec: [], done: false };
    const g = ghosts()[(curTrack() || {}).id]; T.gh = R0.best && g ? g : null; GHO.visible = !!T.gh; T.stats = carStats(); for (const k in Keys) Keys[k] = false;
  }
  function toEdit() { T.mode = 'edit'; grid.visible = lvlPlane.visible = true; root.classList.remove('drv'); engine(false); if (CAR) CAR.visible = GHO.visible = false; el.pal.hidden = el.bot.hidden = false; el.hud.hidden = el.spd.hidden = el.res.hidden = el.touch.hidden = true; if (ghost) ghost.visible = T.tool === 'place'; if (selBox) selBox.visible = true; }
  function respawn() { if (run) spawnAt(run.lastCp || run.last); }
  function ground(p, maxY) { dn.set(p.clone().add(V(0, 2.2, 0)), V(0, -1, 0)); dn.far = 4.5; const hs = dn.intersectObjects(drives, false); return hs.find((h) => h.point.y <= maxY) || null; }   /* (nothing higher than a kerb: you don't hop up walls) */
  /* solid things: rays out of the car's nose (or tail, reversing) at two heights across its width; hit something and you stop short of it, then bounce back (head on) or slide along it */
  const cray = new THREE.Raycaster();
  function bump(c, mv, fwd) {
    if (!solids.length || Math.abs(mv) < 1e-4) return mv; const sg = mv < 0 ? -1 : 1, up = V(0, 1, 0).applyQuaternion(c.q), f = fwd.clone().addScaledVector(up, -fwd.dot(up)).normalize(), side = new THREE.Vector3().crossVectors(up, f).normalize(), dir = f.clone().multiplyScalar(sg);
    const HL = (CUR && CUR.hl) || 2.2, HW = ((CUR && CUR.body && CUR.body.W) || 1.9) / 2, far = HL + Math.abs(mv) + 0.1; let best = null;
    for (const hy of [0.6, 1.1]) for (const o of [-0.9, -0.45, 0, 0.45, 0.9]) { cray.set(c.p.clone().addScaledVector(up, hy).addScaledVector(side, o * HW), dir); cray.far = far; const h = cray.intersectObjects(solids, false)[0]; if (h && (!best || h.distance < best.distance)) best = h; }
    if (!best || !best.face) return mv; const n = best.face.normal.clone().transformDirection(best.object.matrixWorld); n.y = 0; if (n.lengthSq() < 1e-4) return mv; n.normalize();
    const md = V(fwd.x * sg, 0, fwd.z * sg); if (md.dot(n) > 0) n.negate(); const dd = -md.dot(n); if (dd < 0.08) return mv;
    const ok = Math.max(0, best.distance - HL - 0.08) * sg, imp = Math.abs(c.v) * dd;
    if (dd > 0.8) c.v = -c.v * 0.25; else { const t = md.clone().addScaledVector(n, dd).normalize(); c.yaw = sg > 0 ? Math.atan2(t.x, t.z) : Math.atan2(-t.x, -t.z); c.v *= 1 - dd * 0.85; }
    if (imp > 3) { T.shake = Math.min(1, imp / 25); Snd.beep(70 + Math.random() * 30, 0.07); } T.bumps = (T.bumps || 0) + 1;
    return Math.abs(ok) < Math.abs(mv) ? ok : mv;
  }
  function guide(w, d) { const L = [0]; for (let i = 1; i < w.length; i++) L.push(L[i - 1] + w[i].p.distanceTo(w[i - 1].p)); return { w, L, i: 0, dist: 0, s: 0, d }; }
  const fmt = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(3); };
  function drive(dt) {
    const c = cr, K = Keys, ST = T.stats, thr = (K.KeyW || K.ArrowUp || tk.G) ? 1 : 0, brk = (K.KeyS || K.ArrowDown || tk.B) ? 1 : 0, st = ((K.KeyA || K.ArrowLeft || tk.L) ? 1 : 0) - ((K.KeyD || K.ArrowRight || tk.R) ? 1 : 0);
    if (!run.go && (thr || st)) run.go = true; if (run.go && !run.done) run.t += dt;
    if (c.guided) {   /* loops and wall turns: carried along the curve if you're fast enough */
      const g = c.guided, w = g.w, L = g.L; let i = g.i; c.v += (thr * ST.acc * 0.8 - brk * 26) * dt - 9.8 * w[i].tan.y * dt; g.dist += c.v * dt; while (i < w.length - 1 && L[i + 1] <= g.dist) i++; g.i = i; g.s = i < w.length - 1 ? i + (g.dist - L[i]) / Math.max(1e-6, L[i + 1] - L[i]) : i;
      if (i >= w.length - 1) { const e = w[w.length - 1]; c.p.copy(e.p).addScaledVector(e.side, g.d); c.yaw = Math.atan2(e.tan.x, e.tan.z); c.guided = null; c.ground = true; c.vy = 0; }
      else if (c.v < 7 && w[i].up.y < 0.25) { const s = w[i]; c.guided = null; c.ground = false; c.vy = s.tan.y * c.v; c.yaw = Math.atan2(s.tan.x, s.tan.z); tip('Too slow!'); }
      else { const a = w[i], b = w[i + 1], f = g.s - i, p = a.p.clone().lerp(b.p, f), up = a.up.clone().lerp(b.up, f).normalize(), tan = a.tan.clone().lerp(b.tan, f).normalize(), side = new THREE.Vector3().crossVectors(up, tan).normalize(); c.p.copy(p).addScaledVector(side, g.d);
        c.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, tan)); c.yaw = Math.atan2(tan.x, tan.z); return; }
    }
    const fwd = V(Math.sin(c.yaw), 0, Math.cos(c.yaw));
    const gv = c.grass ? ST.vmax * 0.4 : ST.vmax; if (c.ground) { c.v += (thr * (c.v < gv ? ST.acc * (c.grass ? 0.6 : 1) : 0) - brk * (c.v > 0 ? 32 : 12)) * dt; if (c.grass && c.v > gv) c.v *= 1 - 1.6 * dt;   /* off the road, on the grass: slow going */
       c.v *= 1 - 0.12 * dt; if (!thr && !brk) c.v *= 1 - 0.25 * dt; c.v = clamp(c.v, -12, ST.vmax * 1.4); const hb = (K.Space || tk.H) ? 1 : 0; if (hb) c.v *= 1 - 0.9 * dt;   /* Space: handbrake, to swing round the tight ones */
      c.yaw += st * dt * (2.4 * ST.grip * Math.min(1, Math.abs(c.v) / 6)) * (1 + hb * 0.6) * (c.sg || 1) * (c.grass ? 0.8 : 1) * (c.v < 0 ? -1 : 1) / (1 + Math.abs(c.v) / 90); }
    else c.yaw += st * dt * 0.6;
    const y0 = c.p.y; c.p.addScaledVector(fwd, bump(c, c.v * dt, fwd)); const hit = ground(c.p, y0 + (c.ground ? Math.max(0.7, Math.abs(c.v) * dt * 1.1) : 0.7));
    if (c.ground) { if (hit && hit.point.y > c.p.y - 1.4) { c.sg = hit.object.userData.grip || 1; c.grass = !!hit.object.userData.grass; c.vy = (hit.point.y - y0) / dt; c.p.y = hit.point.y; const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), yq = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), c.yaw); c.q.slerp(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n).multiply(yq), Math.min(1, dt * 12)); }
      else c.ground = false; }
    else { c.vy -= 30 * dt; c.p.y += c.vy * dt; if (hit && c.vy < 0 && c.p.y <= hit.point.y + 0.05) { c.p.y = hit.point.y; c.ground = true; c.vy = 0; c.grass = !!hit.object.userData.grass; c.sg = hit.object.userData.grip || 1; Snd.beep(160, 0.04); } c.q.slerp(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), c.yaw).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -clamp(c.vy / 40, -0.5, 0.5))), Math.min(1, dt * 3)); }
    if (c.p.y < -25) respawn();
    /* the special pieces: into a loop or wall turn (either way round), boosters, checkpoints, the finish */
    for (const b of built) { if (!b.D.guided || !b.wp || !c.ground) continue; const w = b.wp, s0 = w[0], s1 = w[w.length - 1];
      if (s0.p.distanceTo(c.p) < 4.5 && s0.tan.dot(fwd) > 0.6) { const side = new THREE.Vector3().crossVectors(s0.up, s0.tan).normalize(); c.guided = guide(w, clamp(c.p.clone().sub(s0.p).dot(side), -3, 3)); break; }
      if (s1.p.distanceTo(c.p) < 4.5 && s1.tan.dot(fwd) < -0.6) { const r = w.slice().reverse().map((s) => ({ p: s.p, tan: s.tan.clone().negate(), up: s.up, side: s.side })), side = new THREE.Vector3().crossVectors(r[0].up, r[0].tan).normalize(); c.guided = guide(r, clamp(c.p.clone().sub(r[0].p).dot(side), -3, 3)); break; } }
    if (c.ground && built.some((b) => b.pc.t === 'boost' && b.wp.some((s) => s.p.distanceTo(c.p) < 5.5))) c.v = Math.min(ST.vmax * 1.45, c.v + 45 * dt);
    const cp = built.find((b) => b.pc.t === 'cp' && b.G.position.distanceTo(c.p) < 6.5 && Math.abs(b.G.position.y - c.p.y) < 4); if (cp && !run.cps.has(cp)) { run.cps.add(cp); run.lastCp = cp; tip('Checkpoint ' + run.cps.size + ' / ' + run.need + '  ' + fmt(run.t)); Snd.beep(880, 0.05); }
    const fin = built.find((b) => b.pc.t === 'finish' && b.G.position.distanceTo(c.p) < 5.5 && Math.abs(b.G.position.y - c.p.y) < 4); if (fin && run.go && !run.done) { if (run.cps.size < run.need) tip('You missed a checkpoint'); else finish(); }
  }
  function engine(on) {
    if (!Snd.ok || !Snd.eng) return; const t = Snd.ctx.currentTime; if (!on || !cr) { Snd.eng.gain.setTargetAtTime(0, t, 0.05); Snd.wind.g.gain.setTargetAtTime(0, t, 0.05); Snd.rumble.g.gain.setTargetAtTime(0, t, 0.05); return; }
    const sn = (CUR && CUR.snd) || { f: 1, lp: 1 }, v = Math.abs(cr.v), r = clamp(v / T.stats.vmax, 0, 1.2) * 5, g = Math.min(4, Math.floor(r)), rpm = 1100 + (r - g) * 4600 + (g ? 900 : 0), f0 = rpm / 60 * 2 * sn.f, thr = (Keys.KeyW || Keys.ArrowUp || tk.G) ? 1 : 0;
    Snd.o1.frequency.setTargetAtTime(f0, t, 0.03); Snd.o2.frequency.setTargetAtTime(f0 * 0.5, t, 0.03); Snd.o3.frequency.setTargetAtTime(f0 * 1.007, t, 0.03); Snd.o4.frequency.setTargetAtTime(f0 * 0.25, t, 0.03);
    Snd.lp.frequency.setTargetAtTime((380 + thr * 1500 + rpm * 0.28) * sn.lp, t, 0.05); Snd.eng.gain.setTargetAtTime(0.07 + 0.15 * thr, t, 0.04); Snd.wind.g.gain.setTargetAtTime(Math.pow(clamp(v / 70, 0, 1), 1.6) * 0.5, t, 0.1); Snd.wind.f.frequency.setTargetAtTime(350 + v * 18, t, 0.1); Snd.rumble.g.gain.setTargetAtTime((cr.grass ? 0.3 : 0.04) * clamp(v / 25, 0, 1) * (cr.ground ? 1 : 0), t, 0.1);
  }
  const MED = [['Author', 1], ['Gold', 1.1], ['Silver', 1.25], ['Bronze', 1.5]];
  function finish() {
    run.done = true; const t = rec(); let msg = ''; if (!t.author) { t.author = run.t; msg = 'Author time set! Medals are measured against it.'; }
    const pb = !t.best || run.t < t.best; if (pb) { t.best = run.t; const g = ghosts(); g[t.id] = run.rec; try { localStorage.setItem(GHK, JSON.stringify(g)); } catch (e) { /* no room for the ghost */ } }
    writeSave(); el.rt.textContent = pb ? 'New best!' : 'Finished'; el.rtime.textContent = fmt(run.t); el.rbest.textContent = (msg ? msg + ' · ' : '') + 'Best ' + fmt(t.best) + ' · Author ' + fmt(t.author);
    el.rmed.innerHTML = MED.map(([n, f]) => '<div class="' + (t.best <= t.author * f + 1e-6 ? 'got' : '') + '">' + n + '<br>' + fmt(t.author * f) + '</div>').join(''); el.res.hidden = false; Snd.ok && Snd.beep(990, 0.12);
  }

  /* ---------- in and out ---------- */
  T.open = function () {
    if (!T.built) { T.built = true; buildWorld(); buildUI(); }
    if (App.mode === 'rlobby') { Split.lobby = Rally.lobby = Drag.lobby = Derby.lobby = false; Race.phase = 'off'; }
    T.enc = renderer.outputEncoding; T.tm = renderer.toneMapping; T.tme = renderer.toneMappingExposure; renderer.outputEncoding = THREE.LinearEncoding; renderer.toneMapping = THREE.NoToneMapping;   /* as the preview was drawn */
    UI.setMode('tb'); document.body.classList.add('tbon'); root.hidden = false; T.on = true; for (const k in Keys) Keys[k] = false;
    let t = TR().find((x) => x.id === save.tbLast) || TR()[0]; if (!t) { t = newTrack('Sky Circuit'); el.name.value = t.n; track = SAMPLE.map(([a, i, k, h, r]) => ({ t: a, i, k, h, r })); T.cur = t.id; t.c = code(); }
    openTrack(t); toEdit(); selUI(); makeGhost(); Snd.beep(620, 0.06);
  };
  T.close = function () { if (!T.on) return; engine(false); T.on = false; root.hidden = true; document.body.classList.remove('tbon'); renderer.outputEncoding = T.enc; renderer.toneMapping = T.tm; renderer.toneMappingExposure = T.tme; writeSave(); UI.setMode('play'); if (Race.near) Race.open(); };   /* back into the race office */
  T.key = function (code, ev) {
    if (!T.on) return; if (!el.modal.hidden && code === 'Escape') { el.modal.hidden = true; return; }
    if (T.mode === 'edit') { if (code === 'Escape') { if (T.sel) selPc(null); else if (T.tool !== 'place') setTool('place'); else T.close(); return; }
      if (T.sel && !(ev && (ev.ctrlKey || ev.metaKey))) { if (code.startsWith('Arrow')) { moveDir(code); return; } if (code === 'KeyR') { movePc(0, 0, 0, 1); return; } if (code === 'KeyE' || code === 'PageUp') { movePc(0, 0, 1, 0); return; } if (code === 'KeyQ' || code === 'PageDown') { movePc(0, 0, -1, 0); return; } if (code === 'Delete' || code === 'Backspace' || code === 'KeyX') { delPc(T.sel); return; } }
      if (code === 'KeyM') setTool(T.tool === 'move' ? 'place' : 'move'); if (code === 'KeyH') root.querySelector('#tbSnap').click();
      if (code === 'KeyR') T.rot = (T.rot + 1) % 4; if (code === 'KeyE' || code === 'PageUp') { T.lvl = Math.min(12, T.lvl + 1); status(); } if (code === 'KeyQ' || code === 'PageDown') { T.lvl = Math.max(0, T.lvl - 1); status(); }
      if (code === 'KeyZ' && ev && (ev.ctrlKey || ev.metaKey)) doUndo(); if (code === 'Delete' || code === 'KeyX') del(); if (code === 'KeyT' || code === 'Enter') startDrive(); return; }
    if (code === 'Escape' || code === 'Tab') toEdit(); else if (code === 'KeyR') respawn(); else if (code === 'Enter') startDrive(); else if (code === 'KeyC') fpView = !fpView;
  };
  T.frame = function (dt) {
    dt = Math.min(dt, 0.05); App.time += dt; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    if (T.mode === 'edit') { const K = Keys, c = Math.cos(orbit.yaw), s = Math.sin(orbit.yaw), k = orbit.dist * 0.6 * dt; const ar = !T.sel; if (K.KeyW || (ar && K.ArrowUp)) { orbit.tx -= s * k; orbit.tz -= c * k; } if (K.KeyS || (ar && K.ArrowDown)) { orbit.tx += s * k; orbit.tz += c * k; } if (K.KeyA || (ar && K.ArrowLeft)) { orbit.tx -= c * k; orbit.tz += s * k; } if (K.KeyD || (ar && K.ArrowRight)) { orbit.tx += c * k; orbit.tz -= s * k; }
      const tg = V(orbit.tx, T.lvl * HS, orbit.tz); cam.up.set(0, 1, 0); cam.position.set(tg.x + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist, tg.y + Math.sin(orbit.pitch) * orbit.dist, tg.z + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist); cam.lookAt(tg);
      lvlPlane.position.y = T.lvl * HS + 0.02; grid.position.y = T.lvl * HS; const hc = T.tool === 'place' ? hoverCell() : null, mh0 = hc ? matchH(T.piece, hc[0], hc[1], T.rot) : null, mh = mh0 != null ? mh0 : (hc && hc[2] != null ? hc[2] : null); if (mh !== T.mh) { T.mh = mh; status(); } if (ghost && hc) { const gh = mh != null ? mh : T.lvl; ghost.position.set(hc[0] * CELL, gh * HS, hc[1] * CELL); ghost.rotation.y = T.rot * Math.PI / 2; const ok = fits({ t: T.piece, i: hc[0], k: hc[1], h: gh, r: T.rot }); ghost.traverse((o) => { if (o.isMesh) o.material = ok ? M.ghost : M.bad; }); } }
    else if (cr) {
      drive(dt); engine(true); CAR.position.copy(cr.p); CAR.quaternion.copy(cr.q); el.spd.textContent = Math.round(Math.abs(cr.v) * 3.6) + ' km/h'; el.tm.textContent = fmt(run.t); el.cp.textContent = 'Checkpoints ' + run.cps.size + ' / ' + run.need + (best && best.best ? ' · Best ' + fmt(best.best) : '');
      if (run.go && !run.done) { rt += dt; if (rt > 0.1) { rt = 0; run.rec.push([+run.t.toFixed(2), +cr.p.x.toFixed(2), +cr.p.y.toFixed(2), +cr.p.z.toFixed(2), +cr.q.x.toFixed(3), +cr.q.y.toFixed(3), +cr.q.z.toFixed(3), +cr.q.w.toFixed(3)]); } }
      if (T.gh && run.go) { const g = T.gh; let i = 0; while (i < g.length - 1 && g[i + 1][0] < run.t) i++; const a = g[i], b = g[Math.min(i + 1, g.length - 1)], f = b[0] > a[0] ? clamp((run.t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
        GHO.position.set(a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f); GHO.quaternion.set(a[4], a[5], a[6], a[7]).slerp(new THREE.Quaternion(b[4], b[5], b[6], b[7]), f); GHO.visible = true; }
      const up = V(0, 1, 0).applyQuaternion(cr.q), f = V(0, 0, 1).applyQuaternion(cr.q), L = (CUR && CUR.hl) || 2.2, top = (CUR && CUR.top) || 1.4;
      if (fpView) { cam.position.copy(cr.p).addScaledVector(up, top * 0.8).addScaledVector(f, 0.3); cam.up.copy(up); cam.lookAt(cam.position.clone().add(f)); }
      else { const want = cr.guided ? cr.p.clone().addScaledVector(f, -(L * 2 + 5)).addScaledVector(up, top + 2.6) : cr.p.clone().addScaledVector(V(Math.sin(cr.yaw), 0, Math.cos(cr.yaw)), -(L * 2 + 5.5)).add(V(0, top + 2.8, 0)); cam.position.lerp(want, Math.min(1, dt * 6)); cam.up.lerp(cr.guided ? up : V(0, 1, 0), Math.min(1, dt * 4)); cam.lookAt(cr.p.clone().addScaledVector(up, top * 0.8).addScaledVector(f, 4)); }
      if (cr.grass && cr.ground) cam.position.y += (Math.random() - 0.5) * 0.08 * Math.min(1, Math.abs(cr.v) / 10);   /* bumpy */
      if (T.shake > 0) { cam.position.x += (Math.random() - 0.5) * T.shake * 0.7; cam.position.y += (Math.random() - 0.5) * T.shake * 0.7; T.shake = Math.max(0, T.shake - dt * 3); }   /* a knock */
    }
    renderer.setRenderTarget(null); renderer.render(S, cam);
  };
  /* for the tests */
  T.st = () => ({ on: T.on, mode: T.mode, pieces: track.length, cur: T.cur, car: cr && { p: cr.p.toArray(), v: cr.v, ground: cr.ground, grass: !!cr.grass, guided: !!cr.guided, yaw: cr.yaw }, run: run && { t: run.t, cps: run.cps.size, need: run.need, done: run.done } });
  T.dbg = { selPc, movePc, moveDir, setTool, matchH, fits, solids: () => solids.length, built: () => built, stats: () => T.stats, place: (pc) => { if (!fits(pc)) return false; track.push(pc); undo.push({ a: 'add', pc }); edited(); return true; }, undo: doUndo, code, parse, setCar: (p, yaw, v) => { cr.p.set(p[0], p[1], p[2]); cr.yaw = yaw; cr.v = v; cr.guided = null; cr.ground = true; cr.vy = 0; cr.q.setFromAxisAngle(V(0, 1, 0), yaw); }, tk, startDrive, toEdit, orbit, rec, cam: () => cam };
  return T;
})();
