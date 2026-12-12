/* ===== The pale thing, out in the world (Pale). Only while you drive the Anomaly (which is grown from the biolab's core, 15_secretlab.js), and only
   on the ground: every few minutes something tall and starved is waiting ahead. Long fingers curl round a tree trunk or the corner of a building
   one at a time and tap, then a gaunt head slides out on a neck much too long, on its side, twitching, and its jaw unhinges. Look straight at it
   (or get close) and it snaps back out of sight, then peeks once more from the other side, low and upside down. Sometimes it stands half behind
   a tree far off across a field, turning its head upside down. Very rarely, when you've stopped, it is suddenly right in front of you: a flash
   and a screech, then nothing. It never touches you. (Inspired by SCP-096. No gore: it is only ever a pale shape that hides.) ===== */
const Pale = (function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const K = 1.45;   /* it is much taller than a person */
  const P = { on: false, mode: null, lt: 0, rt: null, seen: 0, cool: 100 + Math.random() * 80, site: null, built: false, sightings: 0, retry: 0, force: null };

  /* ---------- skin: pale, mottled, faint veins ---------- */
  function skinTex(bump) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R = Math.random; g.fillStyle = bump ? '#808080' : '#d9d3ca'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { g.fillStyle = bump ? 'rgba(' + (R() < 0.5 ? 0 : 255) + ',' + (R() < 0.5 ? 0 : 255) + ',' + (R() < 0.5 ? 0 : 255) + ',.03)' : 'rgba(' + (170 + R() * 60 | 0) + ',' + (150 + R() * 50 | 0) + ',' + (140 + R() * 50 | 0) + ',.07)'; g.beginPath(); g.arc(R() * 512, R() * 512, 4 + R() * 30, 0, TAU); g.fill(); }
    for (let v = 0; v < 46; v++) { let x = R() * 512, y = R() * 512, a = R() * TAU; g.lineWidth = 0.6 + R() * 1.6; g.strokeStyle = bump ? 'rgba(255,255,255,.55)' : 'rgba(' + (110 + R() * 30 | 0) + ',' + (110 + R() * 30 | 0) + ',' + (150 + R() * 30 | 0) + ',.3)'; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 40; k++) { a += (R() - 0.5) * 0.7; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); if (R() < 0.05) { g.stroke(); g.lineWidth *= 0.7; g.beginPath(); g.moveTo(x, y); } } g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!bump) t.encoding = THREE.sRGBEncoding; return t;
  }
  let M = null;
  function mats() {
    if (M) return M; const S = (o) => new THREE.MeshStandardMaterial(o);
    const skin = S({ color: lc(0xc9c2b8), map: skinTex(false), bumpMap: skinTex(true), bumpScale: 0.004, roughness: 0.6, metalness: 0, emissive: lc(0x24211d) }), skinH = skin.clone(); skinH.vertexColors = true;
    return (M = { skin, skinH, spit: S({ color: lc(0xe9e2da), roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }), mouthD: S({ color: lc(0x2a0204), roughness: 0.3, side: THREE.DoubleSide }),
      cheek: S({ color: lc(0x6a3634), roughness: 0.5, side: THREE.DoubleSide, emissive: lc(0x0a0202) }), tooth: S({ color: lc(0xe8e2d0), roughness: 0.35 }), eye: S({ color: 0x000000, roughness: 1, metalness: 0 }) });
  }

  /* ---------- a smooth limb: a tapered tube along a curve through its joints, rebuilt each frame so it bends like flesh ---------- */
  class Tube {
    constructor(mat, ns, nr) { ns = ns || 26; nr = nr || 14; this.ns = ns; this.nr = nr; const g = this.g = new THREE.BufferGeometry(), nv = (ns + 1) * (nr + 1); this.p = new Float32Array(nv * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
      const uv = new Float32Array(nv * 2), ix = []; for (let i = 0; i <= ns; i++) for (let j = 0; j <= nr; j++) { const k = i * (nr + 1) + j; uv[k * 2] = j / nr; uv[k * 2 + 1] = i / ns * 2; if (i < ns && j < nr) { const a = k, b = k + nr + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); this.m = new THREE.Mesh(g, mat); this.m.castShadow = true; this.m.frustumCulled = false; this.m.visible = false; }
    set(pts, rad, o) {
      o = o || {}; const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), ns = this.ns, nr = this.nr, e = 1.6 / ns, sx = o.sx || 1, sz = o.sz || 1, ref = o.ref || V(1, 0, 0), Pp = V(0, 0, 0), T = V(0, 0, 0), B = V(0, 0, 0), q = V(0, 0, 0); let N = null;
      for (let i = 0; i <= ns; i++) { const t = i / ns, tc = Math.min(t, 0.99999); cv.getPoint(tc, Pp); cv.getTangent(tc, T);
        if (!N) { N = ref.clone().addScaledVector(T, -ref.dot(T)); if (N.lengthSq() < 1e-6) N = V(0, 0, 1).addScaledVector(T, -T.z); N.normalize(); } else N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
        const m = Math.min(t, 1 - t), cap = m < e ? Math.sqrt(Math.max(0, 1 - ((e - m) / e) ** 2)) : 1;
        for (let j = 0; j <= nr; j++) { const a = j / nr * TAU, r = rad(t, a) * cap; q.copy(Pp).addScaledVector(N, Math.cos(a) * r * sx).addScaledVector(B, Math.sin(a) * r * sz); const k = (i * (nr + 1) + j) * 3; this.p[k] = q.x; this.p[k + 1] = q.y; this.p[k + 2] = q.z; } }
      this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); fixN(this.g);
    }
  }
  /* degenerate triangles (a closed jaw, a limb's tip) give zero normals, which shade as NaN; the bloom would smear that over the whole screen */
  function fixN(geo) { const n = geo.attributes.normal.array; for (let i = 0; i < n.length; i += 3) if (!(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2] > 1e-8)) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; } }
  const knob = (t, at, w, h) => 1 + h * Math.exp(-(((t - at) / w) ** 2));
  const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  /* sudden glitch-like snaps of the head: hold a wrong angle for a moment, then snap back */
  function jerk(t, sc) { const u = t * 1.8, k = Math.floor(u), f = u - k; if (hsh(k) > 0.55) return [0, 0, 0]; const a = sm(0, 0.025, f) * (1 - sm(0.42, 0.46, f)) * (sc || 1); return [(hsh(k + 0.1) - 0.5) * 0.8 * a, (hsh(k + 0.2) - 0.5) * 1.1 * a, (hsh(k + 0.3) - 0.5) * a]; }
  function chain(base, dir, axis, lens, curls) { const pts = [base.clone()], d = dir.clone().normalize(), q = new THREE.Quaternion(); let p = base.clone(); lens.forEach((L, i) => { q.setFromAxisAngle(axis, curls[i] || 0); d.applyQuaternion(q); p = p.clone().addScaledVector(d, L); pts.push(p); }); return pts; }

  /* ---------- the head: a gaunt, narrow skull, empty black eyes, no nose but two slits, and a jaw hinged so far back it drops much too far ---------- */
  function mkHead() {
    const m = mats(), g = new THREE.Group(), v = V(0, 0, 0), TC = Math.PI * 0.6, sk = new THREE.SphereGeometry(1, 64, 40, 0, TAU, 0, TC), p = sk.attributes.position, rim = Math.sin(TC), ry = Math.cos(TC), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let { x, y, z } = v, dark = 0; const ax = Math.abs(x);
      if (z < 0) z *= 1.12; if (y > 0) y *= 1.12;
      if (ax > 0.7 && y > 0.1 && y < 0.6) { const k = 0.1 * sm(0.7, 0.95, ax) * sm(0.1, 0.3, y) * sm(0.6, 0.4, y); x *= 1 - k; dark += k * 3; }
      if (y < 0 && y > -0.55 && z > 0.05 && ax > 0.3) { const k = 0.22 * sm(0.3, 0.8, ax) * sm(0, -0.15, y) * sm(-0.55, -0.35, y); x *= 1 - k; dark += k * 2.6; }
      { const d = Math.hypot(ax - 0.55, y + 0.02, z - 0.75); if (d < 0.22) { const k = (0.22 - d) / 0.22 * 0.08; x += Math.sign(x) * k; z += k * 0.5; dark -= k * 2; } }
      if (z > 0.55 && y > 0.2 && y < 0.42) { const k = 0.07 * sm(0.2, 0.3, y) * sm(0.42, 0.32, y) * sm(0.55, 0.8, z); z += k; y += k * 0.3; dark -= k * 3; }
      const d = Math.hypot(ax - 0.33, y - 0.13, z - 0.86); if (d < 0.31) { const k = (0.31 - d) / 0.31 * 0.36; x -= v.x * k; y -= v.y * k; z -= v.z * k; dark += k * 3.2; }
      if (z > 0.2 && y < 0) z *= 1 + 0.08 * sm(0, -0.3, y);
      const c = clamp(1 - dark * 0.9, 0.25, 1) * (0.92 + 0.08 * Math.random()); col[i * 3] = c; col[i * 3 + 1] = c * 0.98; col[i * 3 + 2] = c * 0.97;
      p.setXYZ(i, x * 0.115, y * 0.24, z * 0.165); }
    sk.setAttribute('color', new THREE.BufferAttribute(col, 3)); sk.computeVertexNormals(); fixN(sk); const skull = new THREE.Mesh(sk, m.skinH); skull.castShadow = true; g.add(skull);
    const Y0 = ry * 0.24, RX = rim * 0.115 * 0.97, RZ = rim * 0.165 * 1.05;
    const palate = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, Math.PI / 2), m.mouthD); palate.scale.set(RX, 0.07, RZ); palate.position.set(0, Y0 + 0.001, 0.005); g.add(palate);
    const glint = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m.eye); e.scale.set(0.019, 0.015, 0.01); e.position.set(s * 0.043, 0.03, 0.112); g.add(e);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); gl.position.set(s * 0.046, 0.033, 0.121); g.add(gl); glint.push(gl);
      const sl = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), m.eye); sl.scale.set(0.003, 0.009, 0.003); sl.position.set(s * 0.008, -0.012, 0.168); g.add(sl); }
    const HZ = -0.09, hinge = new THREE.Group(); hinge.position.set(0, Y0, HZ); g.add(hinge);
    const jg = new THREE.SphereGeometry(1, 48, 20, 0, TAU, Math.PI / 2, Math.PI / 2), jp = jg.attributes.position;
    for (let i = 0; i < jp.count; i++) { v.fromBufferAttribute(jp, i); let { x, y, z } = v; y *= 0.6; if (z > 0) { y -= z * z * 0.35; z *= 1.06; } x *= 1 - 0.32 * sm(0.1, 1, z); jp.setXYZ(i, x * RX, y * 0.12, z * RZ - HZ); }
    jg.computeVertexNormals(); fixN(jg); const jaw = new THREE.Mesh(jg, m.skin); jaw.castShadow = true; hinge.add(jaw);
    const floor = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 10, 0, TAU, Math.PI / 2, Math.PI / 2), m.mouthD); floor.scale.set(RX * 0.92, 0.035, RZ * 0.92); floor.position.set(0, 0.001, -HZ); hinge.add(floor);
    const row = (par, y, dz, up, n, sc) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.7, L = (0.026 + 0.024 * Math.cos(a) + Math.random() * 0.016) * sc, t = new THREE.Mesh(new THREE.ConeGeometry(0.0036, L, 5), m.tooth);
      t.position.set(Math.sin(a) * RX * 0.96, y + (up ? L / 2 : -L / 2), dz + Math.cos(a) * RZ * 0.95); if (!up) t.rotation.x = Math.PI; t.rotation.z = (Math.random() - 0.5) * 0.4; t.rotation.x += (Math.random() - 0.5) * 0.35; par.add(t); } };
    row(g, Y0, 0, false, 34, 1); row(hinge, 0, -HZ, true, 30, 0.9); row(g, Y0 + 0.002, -0.012, false, 22, 0.6);
    const ch = [-1, 1].map((sd) => { const geo = new THREE.BufferGeometry(), n = 8, pos = new Float32Array(n * 2 * 3), ix = []; for (let k = 0; k < n - 1; k++) { const a = k, b = k + 1, c = n + k, d = n + k + 1; ix.push(a, c, b, b, c, d); }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(ix); const me = new THREE.Mesh(geo, m.cheek); me.frustumCulled = false; g.add(me); return { sd, geo, pos, n, me }; });
    const tmp = V(0, 0, 0), strands = [0, 1, 2, 3, 4].map(() => { const t = new Tube(m.spit, 10, 5); t.m.castShadow = false; g.add(t.m); return t; });
    function open(j) {
      hinge.rotation.x = j * 1.22; hinge.position.y = Y0 - j * 0.055; hinge.scale.set(1 + j * 0.1, 1 + j * 1.05, 1 + j * 0.14); hinge.updateMatrix();
      strands.forEach((st, i) => { const a = (i / (strands.length - 1) - 0.5) * 1.7, x = Math.sin(a) * RX * 0.7, z = Math.cos(a) * RZ * 0.72, top = V(x, Y0 - 0.004, z), bot = V(x, 0, z - HZ).applyMatrix4(hinge.matrix), mid = top.clone().lerp(bot, 0.55);
        mid.y -= 0.012 + 0.02 * j; mid.z -= 0.01; mid.x *= 0.9; st.m.visible = j > 0.22; if (st.m.visible) st.set([top, top.clone().lerp(mid, 0.5), mid, mid.clone().lerp(bot, 0.5), bot], (t) => 0.0016 * (1 - 0.75 * Math.sin(t * Math.PI)) * (1.3 - j * 0.4)); });
      for (const c of ch) { for (let k = 0; k < c.n; k++) { const u = k / (c.n - 1), a = c.sd * (0.55 + u * 1.05), x = Math.sin(a) * RX * 0.98, z = Math.cos(a) * RZ * 0.98; c.pos.set([x, Y0, z], k * 3); tmp.set(x, 0, z - HZ).applyMatrix4(hinge.matrix); c.pos.set([tmp.x, tmp.y, tmp.z], (c.n + k) * 3); }
        c.geo.attributes.position.needsUpdate = true; c.geo.computeVertexNormals(); fixN(c.geo); c.me.visible = j > 0.03; }
    }
    g.visible = false; return { g, glint, open };
  }

  /* ---------- the parts ---------- */
  let head, fingers, arm, neck, body, BODY, allBody, flash;
  function build() {
    if (P.built) return; P.built = true; const m = mats(); head = mkHead(); head.g.scale.setScalar(K); scene.add(head.g);
    fingers = [0, 1, 2, 3, 4].map(() => new Tube(m.skin, 22, 10)); arm = new Tube(m.skin, 28, 12); neck = new Tube(m.skin, 26, 12);
    body = { torso: new Tube(m.skin, 30, 18), arms: [new Tube(m.skin, 34, 12), new Tube(m.skin, 34, 12)], legs: [new Tube(m.skin, 34, 12), new Tube(m.skin, 34, 12)], hands: [0, 1].map(() => [0, 1, 2, 3, 4].map(() => new Tube(m.skin, 18, 9))) };
    allBody = [body.torso, ...body.arms, ...body.legs, ...body.hands[0], ...body.hands[1]]; [...fingers, arm, neck, ...allBody].forEach((t) => scene.add(t.m));
    BODY = new THREE.Group(); scene.add(BODY); P.lamp = new THREE.PointLight(0xc8d4ff, 0, 5, 2); scene.add(P.lamp);   /* a cold light on its face for the jump scare */
    flash = document.createElement('div'); flash.id = 'paleFlash'; flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:40'; document.body.appendChild(flash);
  }
  function hideAll() { if (!P.built) return; P.lamp.intensity = 0; head.g.visible = false; [...fingers, arm, neck, ...allBody].forEach((t) => t.m.visible = false); }

  /* ---------- the edge of its cover: a point s along the surface (s<0 hidden behind, s>0 round into view), y above the ground, o off the surface.
     Worked out again every frame from where the camera is, so it always keeps the cover between you and the rest of it. ---------- */
  function treeEdge(T, sgn, C) {
    const bx = T.x - C.x, bz = T.z - C.z, bl = Math.hypot(bx, bz) || 1, b0 = bx / bl, b1 = bz / bl, p0 = -b1 * sgn, p1 = b0 * sgn, R = T.r, S0 = -0.32 * K;
    return (s, y, o) => { const ss = Math.max(s, S0), r = R + o, th = -ss / R, c = Math.cos(th), sn = Math.sin(th); let x = T.x + r * (p0 * c + b0 * sn), z = T.z + r * (p1 * c + b1 * sn);
      if (s < S0) { x -= (-p0 * sn + b0 * c) * (s - S0); z -= (-p1 * sn + b1 * c) * (s - S0); } return V(x, T.y + y, z); };
  }
  function cornerEdge(B, ci, C) {
    const cx = ci & 1 ? B[2] : B[0], cz = ci & 2 ? B[3] : B[1], nx = ci & 1 ? 1 : -1, nz = ci & 2 ? 1 : -1, visX = (C.x - cx) * nx > 0, visZ = (C.z - cz) * nz > 0; if (visX === visZ) return null;
    const Nv = visX ? [nx, 0] : [0, nz], Nh = visX ? [0, nz] : [nx, 0], y0 = B[5];
    return (s, y, o) => { const q = o * Math.PI / 2; let x, z;
      if (s < 0) { x = cx + Nh[0] * o + Nv[0] * s; z = cz + Nh[1] * o + Nv[1] * s; }
      else if (s < q) { const a = s / o; x = cx + o * (Nh[0] * Math.cos(a) + Nv[0] * Math.sin(a)); z = cz + o * (Nh[1] * Math.cos(a) + Nv[1] * Math.sin(a)); }
      else { x = cx + Nv[0] * o - Nh[0] * (s - q); z = cz + Nv[1] * o - Nh[1] * (s - q); }
      return V(x, y0 + y, z); };
  }
  function edgeOf(site, C, other) { return site.kind === 'tree' ? treeEdge(site.T, other ? -site.sgn : site.sgn, C) : cornerEdge(site.B, site.ci, C); }

  /* ---------- the peek ---------- */
  const FY = [2.02, 1.98, 1.94, 1.9].map((y) => y * K), taps = [0, 0, 0, 0];
  function sndAt(v) { return v * clamp(1 - P.dist / 50, 0.15, 1); }
  function peek(E, lt, rt, cx, low) {
    const wrapOf = (i) => { const a = 0.6 + i * 0.32, w = sm(a, a + 1.1, lt), back = rt == null ? 0 : sm(0.35 + (3 - i) * 0.07, 0.75 + (3 - i) * 0.07, lt - rt); return w * (1 - back); };
    for (let i = 0; i < 4; i++) { const w = wrapOf(i), sb = (-0.4 + 0.26 * w + 0.01 * Math.sin(lt * 1.7 + i)) * K, pts = [], n = 7;
      const tp = rt == null && lt > 4.6 ? ((lt * 2.1 - i * 0.21) % 1.7) : 9, tap = tp < 0.3 ? Math.sin(tp / 0.3 * Math.PI) * 0.045 * K : 0;
      if (tp >= 0.3 && tp < 9 && taps[i] < 0.3 && Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.03, sndAt(0.05), 600 + i * 90, 3500, Snd.sfx); taps[i] = tp;
      for (let k = 0; k <= n; k++) { const u = k / n, s = sb + u * (0.36 + 0.03 * i) * K, seg = u * u, lift = ((1 - w) * 0.09 * seg + 0.012 + 0.018 * Math.max(0, Math.sin(u * Math.PI * 3 - 0.5)) * w) * K + tap * seg;
        pts.push(E(s, FY[i] - (u * 0.03 + (1 - w) * 0.04 * u) * K, lift + 0.015)); }
      fingers[i].set(pts, (t) => (0.0088 - 0.003 * t) * K * knob(t, 0.36, 0.045, 0.4) * knob(t, 0.68, 0.045, 0.32)); fingers[i].m.visible = w > 0.01; }
    { const w = wrapOf(1) * 0.8, sb = (-0.36 + 0.08 * w) * K, pts = []; for (let k = 0; k <= 4; k++) { const u = k / 4; pts.push(E(sb + u * 0.17 * K, (1.86 - u * 0.03) * K, (0.02 + (1 - w) * 0.06 * u) * K + 0.014)); }
      fingers[4].set(pts, (t) => (0.01 - 0.004 * t) * K * knob(t, 0.5, 0.06, 0.35)); fingers[4].m.visible = w > 0.01; }
    const wa = Math.max(wrapOf(0), wrapOf(1), wrapOf(2), wrapOf(3));
    arm.set([E(-1.2 * K, 1.55 * K, 0.2 * K), E(-0.8 * K, 1.75 * K, 0.12 * K), E(-0.52 * K, 1.9 * K, 0.05 * K), E(-0.38 * K, 1.96 * K, 0.025 * K)], (t) => (0.042 - 0.018 * t) * K * knob(t, 0.98, 0.05, 0.6) * knob(t, 0.6, 0.05, 0.3)); arm.m.visible = wa > 0.01;
    const d = rt == null ? -1 : lt - rt, sec = d < 0 || !low ? 0 : sm(1.3, 1.9, d) * (1 - sm(2.65, 2.8, d));
    if (sec > 0) {   /* the second peek: from the other side, low down, upside down */
      const E2 = low, hp = E2((-0.75 + 0.95 * sec) * K, (1.02 + 0.05 * sec) * K, (0.12 + 0.06 * sec) * K); head.g.position.copy(hp); head.g.lookAt(cx); head.g.rotateZ(Math.PI + 0.25 * Math.sin(lt * 1.3));
      const j = jerk(lt + 7, 1.2); head.g.rotateX(j[0]); head.g.rotateY(j[1]); head.g.rotateZ(j[2]); head.open(0.75 * sec); head.g.updateMatrixWorld();
      neck.set([E2(-1.4 * K, 0.95 * K, 0.25 * K), E2(-1.0 * K, 1.0 * K, 0.2 * K), E2((-0.6 + 0.5 * sec) * K, 1.04 * K, 0.14 * K), head.g.localToWorld(V(0, -0.07, -0.15))], (t) => (0.04 - 0.01 * t) * K * knob(t, 0.92, 0.06, 0.3));
      head.g.visible = neck.m.visible = true; return true;
    }
    const out = sm(2.6, 5.8, lt) * (rt == null ? 1 : 1 - sm(0, 0.26, d)), s = (-0.8 + 1.12 * out) * K, hp = E(s, (1.76 + 0.16 * out) * K, (0.14 + 0.12 * out) * K);
    head.g.position.copy(hp); head.g.lookAt(cx); head.g.rotateZ(1.3 * sm(3.2, 5.8, lt) * (P.site && P.site.sgn < 0 ? -1 : 1));
    const j = rt == null && lt > 5.4 ? jerk(lt) : [0, 0, 0]; head.g.rotateX(j[0] - 0.1); head.g.rotateY(0.15 * Math.sin(lt * 0.7) * out + j[1]); head.g.rotateZ(j[2]);
    head.open(rt == null ? sm(6.0, 8.4, lt) * (1 + 0.05 * Math.sin(lt * 31)) : (1 - sm(0, 0.18, d)) * sm(6.0, 8.4, rt));
    head.g.updateMatrixWorld(); const nb = head.g.localToWorld(V(0, -0.07, -0.15));
    neck.set([E(-1.4 * K, 1.5 * K, 0.3 * K), E(-1.0 * K, 1.6 * K, 0.22 * K), E((-0.62 + 0.4 * out) * K, (1.66 + 0.08 * out) * K, (0.16 + 0.04 * out) * K), E((-0.3 + 0.5 * out) * K, (1.7 + 0.12 * out) * K, (0.15 + 0.09 * out) * K), nb],
      (t) => (0.038 - 0.012 * t) * K * knob(t, 0.94, 0.05, 0.3) * (1 + 0.12 * Math.max(0, Math.sin(t * 46)) ** 3));
    head.g.visible = out > 0.01; neck.m.visible = out > 0.01; return out > 0.01 || wa > 0.01;
  }

  /* ---------- the whole body: tall, starved, arms hanging past its knees ---------- */
  function pose(G, o) {
    const L = (x, y, z) => G.localToWorld(V(x, y, z)), D = (x, y, z) => L(x, y, z).sub(G.position), h = o.hunch || 0, sw = o.sway || 0;
    const sp = [L(0, 1.22, 0), L(0, 1.5, 0.02), L(0, 1.8, -0.03 + 0.05 * h), L(sw * 0.03, 2.04, 0.04 + 0.14 * h), L(sw * 0.05, 2.16, 0.1 + 0.22 * h)];
    body.torso.set(sp, (t, a) => (0.1 - 0.052 * Math.exp(-(((t - 0.33) / 0.12) ** 2)) + 0.05 * Math.exp(-(((t - 0.8) / 0.11) ** 2))) * K * (1 + (t > 0.46 && t < 0.9 ? 0.17 * Math.max(0, Math.sin(t * 64)) ** 3 * Math.cos(a) ** 2 : 0) + (Math.sin(a) > 0.88 ? 0.2 * Math.max(0, Math.sin(t * 92)) ** 2 : 0) + (Math.sin(a) > 0.25 && Math.abs(Math.cos(a)) > 0.3 ? 0.16 * Math.exp(-(((t - 0.8) / 0.06) ** 2)) : 0)), { sz: 0.62, ref: D(1, 0, 0).normalize() });
    const top = L(sw * 0.05, 2.16, 0.1 + 0.22 * h);
    for (const sd of [-1, 1]) { const k = sd < 0 ? 0 : 1, ar = o.arms ? o.arms[k] : null, S0 = L(sd * 0.25, 2.1, 0.06 + 0.2 * h), sw2 = Math.sin(o.t * 0.9 + k) * 0.05;
      const E = ar ? L(sd * Math.abs(ar[0][0]), ar[0][1], ar[0][2]) : L(sd * 0.33, 1.26, 0.1 + sw2 + 0.15 * h), Wr = ar ? L(sd * Math.abs(ar[1][0]), ar[1][1], ar[1][2]) : L(sd * 0.3, 0.42, 0.22 + sw2 * 1.5 + 0.12 * h);
      body.arms[k].set([S0, S0.clone().lerp(E, 0.5), E, E.clone().lerp(Wr, 0.5), Wr], (t) => (0.033 - 0.015 * t) * K * knob(t, 0.02, 0.05, 0.65) * knob(t, 0.5, 0.035, 0.6) * knob(t, 0.98, 0.03, 0.55));
      const dn = Wr.clone().sub(E).normalize(), fwd = D(0, 0, 1).normalize(), side = new THREE.Vector3().crossVectors(dn, fwd).normalize().multiplyScalar(sd), ax = new THREE.Vector3().crossVectors(dn, side).normalize();
      body.hands[k].forEach((f, i) => { const b = Wr.clone().addScaledVector(dn, 0.06 * K).addScaledVector(side, (i < 4 ? (i - 1.5) * 0.017 : 0.03) * K).addScaledVector(ax, i === 4 ? 0.02 * K : 0);
        const c = (o.curl || 0.3) + 0.1 * Math.sin(o.t * 1.3 + i + k); f.set(chain(b, dn.clone().addScaledVector(side, i < 4 ? (i - 1.5) * 0.08 : 0.5), ax.clone().multiplyScalar(-sd), (i === 4 ? [0.07, 0.06] : [0.1, 0.09, 0.08]).map((x) => x * K), [c * 0.5, c, c * 1.1]), (t) => (0.012 - 0.004 * t) * K * knob(t, 0.34, 0.05, 0.25) * knob(t, 0.67, 0.05, 0.2)); }); }
    for (const sd of [-1, 1]) { const k = sd < 0 ? 0 : 1, lg = o.legs ? o.legs[k] : [[sd * 0.13, 0.68, 0.1], [sd * 0.1, 0.08, -0.04]], H = L(sd * 0.11, 1.24, 0), Kn = L(...lg[0]), A = L(...lg[1]), Tt = A.clone().add(D(0, 0, 0.2)); Tt.y = A.y - 0.06 * K;
      body.legs[k].set([H, H.clone().lerp(Kn, 0.5), Kn, Kn.clone().lerp(A, 0.5), A, Tt], (t) => (0.046 - 0.026 * t) * K * knob(t, 0.42, 0.035, 0.55) * knob(t, 0.8, 0.03, 0.5)); }
    head.g.position.copy(o.headAt ? L(...o.headAt) : L(0, 2.66, 0.3 + 0.38 * h)); head.g.quaternion.copy(G.quaternion); head.g.rotateY(o.hy || 0); head.g.rotateZ(o.hr || 0); head.g.rotateX(o.hx || 0); head.open(o.jaw || 0); head.g.updateMatrixWorld();
    neck.set([top, o.headAt ? L(0, 2.32, 0.45) : L(0, 2.36, 0.1 + 0.3 * h), L(0, 2.52, 0.22 + 0.36 * h), head.g.localToWorld(V(0, -0.07, -0.15))], (t) => (0.04 - 0.01 * t) * K * knob(t, 0.9, 0.06, 0.2));
    allBody.forEach((t) => t.m.visible = true); head.g.visible = neck.m.visible = true;
  }

  /* ---------- when and where ---------- */
  P.eligible = () => App.mode === 'play' && save.car === ANOM.ID && !Foot.on && !Fly.on && !Boat.on && !Suit.on && !Mech.on && !Race.on && !car.inWater && !(typeof Hatch !== 'undefined' && Hatch.on);
  const night = () => App.tod < 5.5 || App.tod > 19.5;
  function camFwd() { const f = V(0, 0, 0); camera.getWorldDirection(f); f.y = 0; return f.lengthSq() > 1e-6 ? f.normalize() : V(0, 0, -1); }
  function solidAt(x, z, skip) { for (const ch of Chunks.map.values()) { if (!ch.cols) continue; for (const b of ch.cols.b) if (b !== skip && x > b[0] - 0.3 && x < b[2] + 0.3 && z > b[1] - 0.3 && z < b[3] + 0.3) return true; } return false; }
  /* somewhere ahead and a little off to the side, with cover between it and you */
  function findSite(mode) {
    const C = camera.position, F = camFwd(), out = [], v = Math.min(Math.abs(car.speed), 40), dMin = mode === 'stand' ? 45 + v : 16 + v * 1.2, dMax = mode === 'stand' ? 90 + v * 1.5 : 34 + v * 2.2,   /* further ahead the faster you go */ aMin = mode === 'stand' ? 0.22 : 0.3, aMax = mode === 'stand' ? 0.55 : 0.65;
    const ang = (x, z) => { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz); return [d, Math.acos(clamp((dx * F.x + dz * F.z) / (d || 1), -1, 1))]; };
    for (const ch of Chunks.map.values()) {
      if (ch.trees) for (const t of ch.trees) { if (t.dead || t.r < 0.32 || t.r > 1.4 || t.kind === 'palm' || t.top < 3.2 || !t.can || t.can[2] - t.y < 2.7 || Math.abs(t.y - car.y) > 7) continue;   /* a bare trunk up to above its head (not a pine whose branches reach the ground) */ const [d, a] = ang(t.x, t.z); if (d < dMin || d > dMax || a < aMin || a > aMax) continue; out.push({ kind: 'tree', T: t, d }); }
      if (mode === 'peek' && ch.cols) for (const b of ch.cols.b) { if (b[6] || b[7] || b[8] || b[4] - b[5] < 4 || b[2] - b[0] < 4 || b[3] - b[1] < 4 || Math.abs(b[5] - car.y) > 6) continue;
        for (let ci = 0; ci < 4; ci++) { const cx = ci & 1 ? b[2] : b[0], cz = ci & 2 ? b[3] : b[1], [d, a] = ang(cx, cz); if (d < dMin || d > dMax || a < aMin || a > aMax) continue; const E = cornerEdge(b, ci, C); if (!E) continue;
          const behind = E(-1.0, 0, 0.5), outP = E(0.6, 0, 0.3); if (solidAt(behind.x, behind.z, b) || solidAt(outP.x, outP.z, b)) continue; out.push({ kind: 'corner', B: b, ci, d }); } } }
    if (!out.length) return null; const s = out[(Math.random() * out.length) | 0];
    if (s.kind === 'tree') { const T = s.T, t = (T.x - C.x) * F.x + (T.z - C.z) * F.z, vx = C.x + F.x * t - T.x, vz = C.z + F.z * t - T.z, bx = T.x - C.x, bz = T.z - C.z; s.sgn = (-bz * vx + bx * vz) >= 0 ? 1 : -1; }
    else s.sgn = 1;
    return s;
  }
  function start(mode) {
    build(); const site = mode === 'jump' ? {} : findSite(mode); if (!site) return false;
    P.on = true; P.home = null; P.mode = mode; P.site = site; P.lt = mode === 'peek' && Math.abs(car.speed) > 6 ? 4.4 : 0;   /* at speed it's already looking out when you see it */
    P.rt = null; P.seen = 0; P.sightings++; P.flashed = false; hideAll(); return true;
  }
  function stop() { if (P.built) head.g.scale.setScalar(K); P.on = false; P.mode = null; P.site = null; hideAll(); P.cool = (160 + Math.random() * 140) * (night() ? 0.6 : 1); }
  P.force = (mode) => { if (!P.eligible()) return false; P.cool = 0; return start(mode || 'peek'); };
  P.stop = stop;

  P.tick = function (dt) {
    if (!P.on) {
      if (!P.eligible()) return; P.cool -= dt; if (P.cool > 0) return; P.cool = 4;   /* nowhere to hide right now: look again in a moment */
      const slow = car.speed < 2.5, r = Math.random(), mode = slow && r < 0.35 ? 'jump' : r < (night() ? 0.7 : 0.55) ? 'peek' : 'stand'; start(mode); return;
    }
    if (!P.eligible()) { stop(); return; }
    P.lt += dt; const lt = P.lt, C = camera.position, site = P.site;
    if (P.mode === 'jump') {   /* a flash, and it's right in front of you */
      const F = V(0, 0, 0); camera.getWorldDirection(F); const k = sm(0, 0.6, lt), base = C.clone().addScaledVector(F, 1.8 - 0.95 * k + (1.05 - 0.1 * k) * K); head.g.scale.setScalar(K * 1.45);   /* right at the windscreen */ base.y -= 1.62 * K; BODY.position.copy(base); BODY.scale.setScalar(K); BODY.lookAt(C.x, base.y, C.z); BODY.updateMatrixWorld();
      pose(BODY, { t: App.time, hunch: 0.5, hr: 0.2 + 0.08 * Math.sin(App.time * 30), hx: -0.05, jaw: 1, curl: 0.1, headAt: [0, 1.6, 1.05 - 0.1 * k], arms: [[0.8, 1.95, 0.35], [1.15, 1.8, 0.9]], legs: [[[-0.25, 0.85, 0.5], [-0.2, 0.08, 0.05]], [[0.25, 0.85, 0.5], [0.2, 0.08, 0.05]]] });
      if (!P.flashed) { P.flashed = true; flash.style.transition = 'none'; flash.style.opacity = '0.75'; requestAnimationFrame(() => { flash.style.transition = 'opacity .7s'; flash.style.opacity = '0'; }); if (Snd.ok) { Sta.screech(1.4); Snd.noiseHit(Snd.ctx.currentTime, 0.5, 0.25, 900, 6000, Snd.sfx); } }
      P.lamp.intensity = 3; P.lamp.position.copy(C).addScaledVector(F, 0.4); if (lt > 0.8) { P.lamp.intensity = 0; stop(); } return;
    }
    let E, low = null;
    if (site.kind === 'tree') { E = edgeOf(site, C, false); low = edgeOf(site, C, true); } else { E = cornerEdge(site.B, site.ci, C); low = E; if (!E) { stop(); return; } }
    const anchor = site.kind === 'tree' ? V(site.T.x, site.T.y, site.T.z) : E(0, 0, 0); P.dist = Math.hypot(anchor.x - C.x, anchor.z - C.z);
    const carD = Math.hypot(anchor.x - car.x, anchor.z - car.z);
    if (P.mode === 'stand') {   /* half behind a tree far off, swaying; it turns its head upside down; watched too long, it slips behind */
      const T = site.T, bx = T.x - C.x, bz = T.z - C.z, bl = Math.hypot(bx, bz) || 1, b0 = bx / bl, b1 = bz / bl, p0 = -b1 * site.sgn, p1 = b0 * site.sgn;
      if (!P.home) P.home = { x: T.x + b0 * (T.r + 0.35) + p0 * (T.r + 0.15), z: T.z + b1 * (T.r + 0.35) + p1 * (T.r + 0.15) };
      const back = P.rt == null ? 0 : sm(0, 0.6, lt - P.rt), hx = T.x + b0 * (T.r + 0.6), hz = T.z + b1 * (T.r + 0.6);
      BODY.position.set(P.home.x + (hx - P.home.x) * back, T.y, P.home.z + (hz - P.home.z) * back); BODY.scale.setScalar(K); BODY.rotation.set(0, Math.atan2(C.x - BODY.position.x, C.z - BODY.position.z), -0.1 * back); BODY.updateMatrixWorld();
      const jk = jerk(App.time); pose(BODY, { t: App.time, hunch: 0.35 + 0.25 * back, sway: Math.sin(App.time * 0.6), hr: Math.PI * sm(2, 7, lt) * (1 - back) + 0.2 * Math.sin(App.time * 0.5) + jk[2], hx: -0.15 + jk[0], hy: 0.3 * Math.sin(App.time * 0.37) + jk[1], jaw: 0.15 + 0.25 * sm(5, 8, lt), curl: 0.4 });
      if (P.rt == null && (carD < 28 || lt > 15)) { P.rt = lt; if (Snd.ok) Sta.scratch(); }
      if (P.rt != null && lt - P.rt > 0.6) { P.home = null; stop(); return; }
    } else {
      const showing = peek(E, lt, P.rt, C, low);
      if (P.rt == null && (carD < 11 || lt > 12.5)) { P.rt = lt; if (Snd.ok) Sta.scratch(); }
      if (P.rt != null && (lt - P.rt > 3.2 || (lt - P.rt > 1 && carD < 7)) || (!showing && P.rt == null && lt > 6)) { stop(); return; }
    }
    /* look straight at its face for a moment and it snaps away */
    if (head.g.visible && P.rt == null) { const tp = head.g.getWorldPosition(V(0, 0, 0)).project(camera), c = Math.abs(tp.x) < 0.13 && Math.abs(tp.y) < 0.28 && tp.z < 1; P.seen = c ? P.seen + dt : Math.max(0, P.seen - dt * 0.6);
      if (P.seen > 0.7) { P.rt = lt; if (Snd.ok) Sta.scratch(); } }
    if (P.mode === 'peek' && P.rt == null && lt > 6 && lt < 8.4 && Snd.ok && Math.random() < dt * 5) Snd.noiseHit(Snd.ctx.currentTime, 0.025, sndAt(0.04), 1800 + Math.random() * 1200, 6000, Snd.sfx);   /* wet clicks as the jaw unhinges */
    head.glint.forEach((m) => m.visible = !!car.lights || !night());
  };
  P.st = () => ({ on: P.on, mode: P.mode, lt: P.lt, rt: P.rt, cool: P.cool, kind: P.site && P.site.kind, sightings: P.sightings, head: P.built && head.g.visible ? head.g.position.toArray() : null, fingers: P.built ? fingers.filter((f) => f.m.visible).length : 0, body: P.built && body.torso.m.visible });
  return P;
})();
