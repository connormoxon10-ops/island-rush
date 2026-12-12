/* ===== The pale thing, out in the world (Pale). Only while you drive the Anomaly (which is grown from the biolab's core, 15_secretlab.js), and only
   on the ground: every few minutes something tall and starved is waiting ahead. Long fingers curl round a tree trunk or the corner of a building
   one at a time and tap, then a gaunt head slides out on a neck much too long, on its side, twitching, and its jaw unhinges. Look straight at it
   (or get close) and it snaps back out of sight, then peeks once more from the other side, low and upside down. Sometimes it stands half behind
   a tree far off across a field, turning its head upside down. Mostly, though, it comes for the car: it drops onto your roof from a tree you
   pass under, stands in the road ahead in your headlights (and sways aside at the last moment, or leaps on), or gallops after you on all fours,
   keeps up at any speed, runs beside your window looking in, then leaps onto the roof; it clings there, staring at you, then springs off into
   the dark. Very rarely, when you've stopped, it is suddenly right in front of you: a flash
   and a screech, then nothing. It never touches you. (Inspired by SCP-096. No gore: it is only ever a pale shape that hides.) ===== */
const Pale = (function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const K = 1.45;   /* it is much taller than a person */
  const P = { on: false, mode: null, lt: 0, rt: null, seen: 0, gph: 0, R: null, cool: 40 + Math.random() * 40, site: null, built: false, sightings: 0, retry: 0, force: null };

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
    /* drawn after the Anomaly's force field (renderOrder 10, see 15_secretfly.js), so the glowing shell never hides it when it's on the car */
    P.meshes = []; head.g.traverse((o) => { if (o.isMesh) P.meshes.push(o); }); [...fingers, arm, neck, ...allBody].forEach((t) => P.meshes.push(t.m)); P.layer = null;
    BODY = new THREE.Group(); scene.add(BODY); P.lamp = new THREE.PointLight(0xc8d4ff, 0, 5, 2); scene.add(P.lamp);   /* a cold light on its face for the jump scare */
    flash = document.createElement('div'); flash.id = 'paleFlash'; flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:40'; document.body.appendChild(flash);
  }
  /* outside, it's drawn after the Anomaly's force field so the glowing shell never hides it; from the driver's seat it's drawn as solid, so the
     windscreen never does */
  function layer(fp) { if (P.layer === fp) return; P.layer = fp; for (const o of P.meshes) { o.renderOrder = fp ? 0 : 11; if (o.material !== M.spit) o.material.transparent = !fp; } }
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

  /* ========== the road scares: it drops onto the roof, stands in the road, chases the car ==========
     Poses are lists of joints in the world (built below), blended from one to the next, then turned into the smooth limbs by rig(). */
  const _g = { h: 0 }; function gy(x, z) { _g.h = car.y; try { groundAt(x, z, _g); } catch (e) { /* off the map */ } return isFinite(_g.h) ? _g.h : car.y; }
  function rig(J) {
    body.torso.set(J.spine, (t, a) => (0.1 - 0.052 * Math.exp(-(((t - 0.33) / 0.12) ** 2)) + 0.05 * Math.exp(-(((t - 0.8) / 0.11) ** 2))) * K * (1 + (t > 0.46 && t < 0.9 ? 0.17 * Math.max(0, Math.sin(t * 64)) ** 3 * Math.cos(a) ** 2 : 0) + (Math.sin(a) > 0.88 ? 0.2 * Math.max(0, Math.sin(t * 92)) ** 2 : 0) + (Math.sin(a) > 0.25 && Math.abs(Math.cos(a)) > 0.3 ? 0.16 * Math.exp(-(((t - 0.8) / 0.06) ** 2)) : 0)), { sz: 0.62, ref: J.side.clone().normalize() });
    for (let k = 0; k < 2; k++) { const sh = J.sh[k], el = J.el[k], wr = J.wr[k]; body.arms[k].set([sh, sh.clone().lerp(el, 0.5), el, el.clone().lerp(wr, 0.5), wr], (t) => (0.033 - 0.015 * t) * K * knob(t, 0.02, 0.05, 0.65) * knob(t, 0.5, 0.035, 0.6) * knob(t, 0.98, 0.03, 0.55));
      const dn = J.hd[k].clone().normalize(), side = J.side.clone().normalize().multiplyScalar(k ? 1 : -1), ax = new THREE.Vector3().crossVectors(dn, side).normalize();
      body.hands[k].forEach((f, i) => { const b = wr.clone().addScaledVector(dn, 0.05 * K).addScaledVector(side, (i < 4 ? (i - 1.5) * 0.017 : 0.03) * K), c = J.curl + 0.12 * Math.sin(App.time * 1.3 + i + k) + (J.tap ? J.tap(i, k) : 0);
        f.set(chain(b, dn.clone().addScaledVector(side, i < 4 ? (i - 1.5) * 0.1 : 0.5), ax.clone().multiplyScalar(k ? -1 : 1), (i === 4 ? [0.07, 0.06] : [0.1, 0.09, 0.08]).map((x) => x * K), [c * 0.5, c, c * 1.1]), (t) => (0.012 - 0.004 * t) * K * knob(t, 0.34, 0.05, 0.25) * knob(t, 0.67, 0.05, 0.2)); }); }
    for (let k = 0; k < 2; k++) { const h = J.hip[k], kn = J.kn[k], an = J.an[k]; body.legs[k].set([h, h.clone().lerp(kn, 0.5), kn, kn.clone().lerp(an, 0.5), an, J.toe[k]], (t) => (0.046 - 0.026 * t) * K * knob(t, 0.42, 0.035, 0.55) * knob(t, 0.8, 0.03, 0.5)); }
    head.g.position.copy(J.hp); head.g.lookAt(J.look); head.g.rotateZ(J.roll || 0); const j = jerk(App.time, J.jk == null ? 1 : J.jk); head.g.rotateX(j[0]); head.g.rotateY(j[1]); head.g.rotateZ(j[2]); head.open(J.jaw || 0); head.g.updateMatrixWorld();
    neck.set([J.spine[4], J.nk[0], J.nk[1], head.g.localToWorld(V(0, -0.07, -0.15))], (t) => (0.04 - 0.01 * t) * K * knob(t, 0.9, 0.06, 0.2));
    allBody.forEach((t) => t.m.visible = true); head.g.visible = neck.m.visible = true;
  }
  const JK = ['spine', 'sh', 'el', 'wr', 'hd', 'hip', 'kn', 'an', 'toe', 'nk'];
  function blend(A, B, k) { if (k <= 0) return A; if (k >= 1) return B; const L = (a, b) => a.clone().lerp(b, k), o = { side: L(A.side, B.side), hp: L(A.hp, B.hp), look: B.look, roll: A.roll + (B.roll - A.roll) * k, jaw: A.jaw + (B.jaw - A.jaw) * k, curl: A.curl + (B.curl - A.curl) * k, jk: B.jk };
    for (const key of JK) o[key] = A[key].map((a, i) => L(a, B[key][i])); return o; }
  function shift(J, d) { const o = Object.assign({}, J); for (const key of JK) o[key] = J[key].map((p) => p.clone().add(d)); o.hp = J.hp.clone().add(d); return o; }
  /* a frame on the ground: position, heading (the way it faces: local +z goes to (sin yaw, cos yaw), as the car), scale K */
  function frm(px, py, pz, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); return (x, y, z) => V(px + (x * c + z * s) * K, py + y * K, pz + (-x * s + z * c) * K); }
  const dirOf = (F, x, y, z) => F(x, y, z).sub(F(0, 0, 0));
  /* standing tall, arms hanging past its knees */
  function Jstand(px, pz, yaw, o) {
    o = o || {}; const F = frm(px, gy(px, pz), pz, yaw), h = o.hunch == null ? 0.4 : o.hunch, sw = o.sway || 0;
    const J = { side: dirOf(F, 1, 0, 0), spine: [F(0, 1.22, 0), F(0, 1.5, 0.02), F(0, 1.8, -0.03 + 0.05 * h), F(sw * 0.03, 2.04, 0.04 + 0.14 * h), F(sw * 0.05, 2.16, 0.1 + 0.22 * h)], sh: [], el: [], wr: [], hd: [], hip: [], kn: [], an: [], toe: [], curl: 0.4, jaw: o.jaw || 0, roll: o.roll || 0, look: o.look, jk: 1 };
    for (const sd of [-1, 1]) { const k = sd < 0 ? 0 : 1, s2 = Math.sin(App.time * 0.9 + k) * 0.05; J.sh.push(F(sd * 0.25, 2.1, 0.06 + 0.2 * h)); J.el.push(F(sd * 0.33, 1.26, 0.1 + s2 + 0.15 * h)); J.wr.push(F(sd * 0.3, 0.42, 0.22 + s2 * 1.5 + 0.12 * h)); J.hd.push(J.wr[k].clone().sub(J.el[k]));
      J.hip.push(F(sd * 0.11, 1.24, 0)); J.kn.push(F(sd * 0.13, 0.68, 0.1)); J.an.push(F(sd * 0.1, 0.08, -0.04)); J.toe.push(F(sd * 0.11, 0.03, 0.16)); }
    J.nk = [F(0, 2.36, 0.1 + 0.3 * h), F(0, 2.52, 0.22 + 0.36 * h)]; J.hp = F(0, 2.66, 0.3 + 0.38 * h); return J;
  }
  /* running upright on those long legs, hunched, arms swinging, head turned to look down at you (beside the car in first person, where the
     Anomaly's long bonnet would hide anything on all fours) */
  function Jrun(px, pz, yaw, ph, o) {
    o = o || {}; const bob = 0.05 * Math.abs(Math.sin(ph)), F = frm(px, gy(px, pz) + bob * K, pz, yaw), h = 0.75;
    const J = { side: dirOf(F, 1, 0, 0), spine: [F(0, 1.22, 0), F(0, 1.5, 0.05), F(0, 1.8, 0.04 + 0.05 * h), F(0, 2.04, 0.1 + 0.14 * h), F(0, 2.16, 0.18 + 0.22 * h)], sh: [], el: [], wr: [], hd: [], hip: [], kn: [], an: [], toe: [], curl: 0.5, jaw: o.jaw || 0, roll: 0.25, look: o.look, jk: 1 };
    for (const sd of [-1, 1]) { const k = sd < 0 ? 0 : 1, p = ph + k * Math.PI, c = Math.cos(p), sn = Math.max(0, Math.sin(p));
      J.sh.push(F(sd * 0.25, 2.1, 0.12 + 0.2 * h)); J.el.push(F(sd * 0.36, 1.35, 0.15 - 0.35 * c)); J.wr.push(F(sd * 0.32, 0.65, 0.35 - 0.6 * c)); J.hd.push(J.wr[k].clone().sub(J.el[k]));
      J.hip.push(F(sd * 0.11, 1.24, 0)); J.kn.push(F(sd * 0.13, 0.72 + 0.12 * sn, 0.2 + 0.35 * c)); J.an.push(F(sd * 0.1, 0.08 + 0.3 * sn, -0.1 + 0.6 * c)); J.toe.push(F(sd * 0.11, 0.03 + 0.3 * sn, 0.1 + 0.6 * c)); }
    J.nk = [F(0, 2.4, 0.2 + 0.3 * h), F(0, 2.58, 0.34 + 0.36 * h)]; J.hp = F(0, 2.72, 0.44 + 0.38 * h); return J;
  }
  /* on all fours, galloping, elbows and knees jutting up and out like a spider's (ext: limbs flung out for a leap) */
  function Jgallop(px, py, pz, yaw, ph, o) {
    o = o || {}; const F = frm(px, py, pz, yaw), b = 0.06 * Math.sin(2 * ph), pel = F(0, 1.0 + b, -0.75), che = F(0, 1.15 + b, 0.55);
    const J = { side: dirOf(F, 1, 0, 0), spine: [0, 0.25, 0.5, 0.75, 1].map((u) => pel.clone().lerp(che, u).add(V(0, 0.12 * K * Math.sin(Math.PI * u), 0))), sh: [], el: [], wr: [], hd: [], hip: [], kn: [], an: [], toe: [], curl: 0.55, jaw: o.jaw == null ? 0.2 : o.jaw, roll: o.roll || 0, look: o.look, jk: o.jk == null ? 1 : o.jk };
    for (const sd of [-1, 1]) { const k = sd < 0 ? 0 : 1, p1 = ph + (k ? 0.35 : 0), p2 = p1 + Math.PI;
      const sh = F(sd * 0.24, 1.17 + b, 0.55), wr = o.ext ? F(sd * 0.35, 0.6, 1.8) : F(sd * 0.32, 0.05 + 0.32 * Math.max(0, Math.sin(p1)), 1.1 + 0.65 * Math.cos(p1)); J.sh.push(sh); J.wr.push(wr); J.el.push(sh.clone().lerp(wr, 0.5).add(dirOf(F, sd * 0.38, 0.38, -0.15))); J.hd.push(dirOf(F, 0, -0.5, 1));
      const hp = F(sd * 0.14, 1.0 + b, -0.75), an = o.ext ? F(sd * 0.3, 0.5, -1.9) : F(sd * 0.3, 0.05 + 0.3 * Math.max(0, Math.sin(p2)), -0.55 + 0.6 * Math.cos(p2)); J.hip.push(hp); J.an.push(an); J.kn.push(hp.clone().lerp(an, 0.5).add(dirOf(F, sd * 0.32, 0.48, 0.12))); J.toe.push(an.clone().add(dirOf(F, 0, -0.03, 0.18))); }
    J.nk = [F(0, 1.32 + b, 0.8), F(0, 1.45 + b, 1.05)]; J.hp = F(0, 1.55 + b, 1.28); return J;
  }
  /* clinging to the roof: sprawled flat, elbows and knees up, fingers over the windscreen. Laid out on a car 4.4 m long with its roof at 1.52 m
     and the front towards -z (as drawn in the preview), then fitted to the car you're in. In first person its head hangs down over the
     windscreen, upside down, looking in; otherwise it's lifted and turned right round to stare at the camera behind. */
  function Jcling(o) {
    o = o || {}; const b = car.body, top = (CUR.top || 1.46), sl = (CUR.hl || 2.2) / 2.2, sw = ((CUR.body && CUR.body.W) || 1.9) / 1.9, br = 0.015 * Math.sin(App.time * 2.2);
    const L = (x, y, z) => b.localToWorld(V(-x * sw, y - 1.52 + top, -z * sl)), fp = Cam.view === 0;
    const J = { side: b.localToWorld(V(-1, 0, 0)).sub(b.localToWorld(V(0, 0, 0))), spine: [L(0, 1.58, 0.75), L(0, 1.62 + br, 0.35), L(0, 1.66 + br, -0.05), L(0, 1.7 + br, -0.35), L(0, 1.72, -0.55)], sh: [L(-0.3, 1.73, -0.5), L(0.3, 1.73, -0.5)], el: [L(-1.0, 2.05, -0.7), L(1.0, 2.05, -0.7)],
      wr: [L(-0.6, 1.46, -0.96), L(0.55, 1.46, -0.98)], hd: [0, 1].map(() => b.localToWorld(V(0, -0.55, 0.45)).sub(b.localToWorld(V(0, 0, 0)))), hip: [L(-0.16, 1.6, 0.75), L(0.16, 1.6, 0.75)], kn: [L(-1.0, 2.0, 1.05), L(1.0, 2.0, 1.05)], an: [L(-0.88, 1.05, 1.55), L(0.88, 1.05, 1.55)],
      toe: [L(-0.8, 0.9, 1.7), L(0.8, 0.9, 1.7)], curl: 0.75, jaw: o.jaw || 0, look: camera.position.clone(), jk: 1.3, tap: (i, k) => { const p = ((App.time * 2.4 - i * 0.22 - k * 0.5) % 1.8); return p < 0.3 ? -Math.sin(p / 0.3 * Math.PI) * 0.5 : 0; } };
    if (fp) {   /* placed from the camera itself, so it's always right there in front of you */
      const C = camera.position, o0 = b.localToWorld(V(0, 0, 0)), f = b.localToWorld(V(0, 0, 1)).sub(o0), u = b.localToWorld(V(0, 1, 0)).sub(o0), r = b.localToWorld(V(-1, 0, 0)).sub(o0), at = (a, c, d) => C.clone().addScaledVector(f, a).addScaledVector(u, c).addScaledVector(r, d);
      /* everything but its hands and head lies above the top of your view (the cockpit's ceiling is lower than the Anomaly's roof) */
      J.spine = [at(-0.9, 1.3, 0), at(-0.5, 1.3 + br, 0), at(-0.1, 1.28 + br, 0), at(0.3, 1.24 + br, 0), at(0.6, 1.18, 0)]; J.sh = [at(0.5, 1.2, -0.35), at(0.5, 1.2, 0.35)];
      J.hip = [at(-0.9, 1.3, -0.15), at(-0.9, 1.3, 0.15)]; J.kn = [at(-1.1, 1.7, -0.9), at(-1.1, 1.7, 0.9)]; J.an = [at(-0.5, 1.4, -1.2), at(-0.5, 1.4, 1.2)]; J.toe = [at(-0.35, 1.3, -1.2), at(-0.35, 1.3, 1.2)];
      J.nk = [at(0.85, 0.95, 0.05), at(1.05, 0.55, 0.08)]; J.hp = at(1.05, 0.22, 0.1); J.roll = Math.PI; J.wr = [at(0.98, 0.42, -0.5), at(0.98, 0.42, 0.45)]; J.el = [at(1.35, 0.95, -1.0), at(1.35, 0.95, 0.95)]; }
    else { J.nk = [L(0, 1.9, -0.62), L(0, 2.05, -0.55)]; J.hp = L(0, 2.12, -0.42); J.roll = 0.4; }
    return J;
  }
  /* a leap along an arc */
  const arcP = (a, b, u, hgt) => a.clone().lerp(b, u).add(V(0, hgt * 4 * u * (1 - u), 0));
  const fwdOf = () => V(Math.sin(car.yaw), 0, Math.cos(car.yaw)), rightOf = () => V(-Math.cos(car.yaw), 0, Math.sin(car.yaw));
  function land() { Cam.shake = Math.max(Cam.shake, 0.9); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.18, 0.18, 60, 500, Snd.sfx); }
  /* after riding: spring off to the side into the dark, then gallop away while you drive on */
  function leapOff(R, lt) {
    const u = (lt - R.off) / 0.7; if (!R.offTo) { const side = R.side || 1; R.offTo = car.body.localToWorld(V(-side * 5.5, 0, -4)); R.offTo.y = gy(R.offTo.x, R.offTo.z); R.offYaw = car.yaw + Math.PI + side * 0.6; R.offFrom = Jcling(); }
    if (u < 1) { const p = arcP(R.offFrom.hp.clone().setY(car.y + (CUR.top || 1.46)), R.offTo, u, 2.2); rig(blend(Jcling(), Jgallop(p.x, p.y, p.z, R.offYaw, P.gph, { ext: true, look: camera.position, jk: 0 }), sm(0, 0.4, u))); return true; }
    const d = Math.hypot(R.offTo.x - car.x, R.offTo.z - car.z); if (d > 45 || u > 4) return false; rig(Jgallop(R.offTo.x, R.offTo.y, R.offTo.z, R.offYaw, P.gph, { look: camera.position })); return true;
  }
  function roadTick(dt, lt) {
    const R = P.R, v = Math.abs(car.speed), look = camera.position; P.gph += dt * Math.min(17, 7 + v * 0.25);
    if (P.mode === 'roof') {   /* it drops from a tree you pass under (or out of the dark above) */
      if (R.ph === 'wait') { const T = R.tree; let go = lt > 6; if (T) { const f = fwdOf(), along = (T.x - car.x) * f.x + (T.z - car.z) * f.z; go = go || along < 2; } else go = lt > 0.3; if (go) { R.ph = 'drop'; R.t0 = lt; R.from = T ? V(T.x, T.y + (T.can ? T.can[2] - T.y + 0.5 : 5), T.z) : null; } return true; }
      if (R.ph === 'drop') { const u = (lt - R.t0) / 0.55, C = Jcling(); if (u >= 1) { qteBegin(R, lt); rig(C); return true; }
        const top = car.body.localToWorld(V(0, (CUR.top || 1.46), 0)), from = R.from || top.clone().add(V(0, 7, 0)), p = arcP(from, top, u, R.from ? 1.5 : 0), J = Jgallop(p.x, p.y - 1.1 * K, p.z, car.yaw + Math.PI, 0, { ext: true, look });
        rig(blend(J, C, sm(0.35, 1, u))); return true; }
    }
    if (P.mode === 'road') {   /* in the middle of the road, in your headlights */
      const f = fwdOf(), along = (R.x - car.x) * f.x + (R.z - car.z) * f.z, ttr = along / Math.max(v, 1);
      if (R.ph === 'stand') { const J = Jstand(R.x, R.z, Math.atan2(car.x - R.x, car.z - R.z), { look, sway: Math.sin(App.time * 0.6), roll: 0.3 * Math.sin(App.time * 0.5), jaw: 0.25 + 0.4 * sm(1.5, 3, lt) }); rig(J);
        if (along < -4 || lt > 14) return false;
        if (ttr < (R.leap ? 0.38 : 0.42) || along < (R.leap ? 5 : 6)) { R.ph = R.leap ? 'leap' : 'aside'; R.t0 = lt; R.from = J; R.side = Math.sign(((R.x - car.x) * rightOf().x + (R.z - car.z) * rightOf().z)) || 1; R.sx = R.x; R.sz = R.z; } return true; }   /* it steps away from your line */
      if (R.ph === 'aside') { const u = sm(0, 0.3, lt - R.t0), r = rightOf(), x = R.sx + r.x * R.side * 3.2 * u, z = R.sz + r.z * R.side * 3.2 * u; rig(Jstand(x, z, Math.atan2(car.x - x, car.z - z), { look, hunch: 0.4 + 0.3 * u, roll: 0.3, jaw: 0.5 })); return lt - R.t0 < 4 && Math.hypot(x - car.x, z - car.z) < 60; }
      if (R.ph === 'leap') { const u = (lt - R.t0) / 0.5, C = Jcling(); if (u >= 1) { qteBegin(R, lt); rig(C); return true; }
        const lift = 2.4 * 4 * u * (1 - u) * 0.6; rig(shift(blend(R.from, C, sm(0.15, 1, u)), V(0, lift, 0))); return true; }
    }
    if (P.mode === 'chase') {   /* galloping on all fours behind you, then alongside your window, then onto the roof */
      const side = R.side, rel = (x, z) => { const p = car.body.localToWorld(V(-side * x, 0, z)); p.y = gy(p.x, p.z); return p; };
      if (R.ph === 'run') { const u = sm(0, 4.6, lt), p = rel(2.6 + 0.6 * u, -24 + 27 * u); rig(Jgallop(p.x, p.y, p.z, car.yaw, P.gph, { look, jaw: 0.3 })); if (lt > 4.6) { R.ph = 'beside'; R.t0 = lt; } return true; }
      const bz = Cam.view === 0 ? 8.5 : 3, bx = Cam.view === 0 ? 3.4 : 3.2;   /* in first person a little further ahead, where you can see it through the windscreen */
      if (R.ph === 'beside') { const p = rel(bx, bz + 0.3 * Math.sin(lt * 1.3)), jw = 0.4 + 0.4 * sm(1, 2.5, lt - R.t0); rig(Cam.view === 0 ? blend(Jgallop(p.x, p.y, p.z, car.yaw, P.gph, { look, jaw: jw }), Jrun(p.x, p.z, car.yaw, P.gph * 0.6, { look, jaw: jw }), sm(0, 0.5, lt - R.t0)) : Jgallop(p.x, p.y, p.z, car.yaw, P.gph, { look, jaw: jw })); if (lt - R.t0 > 3) { R.ph = roofy() ? 'leap' : 'drop back'; R.t0 = lt; R.from = p; } return true; }
      if (R.ph === 'drop back') { const u = lt - R.t0, p = rel(bx + u, bz - u * u * 9); if (u > 2) return false; rig(Jgallop(p.x, p.y, p.z, car.yaw, P.gph, { look, jaw: 0.6 })); return true; }
      if (R.ph === 'leap') { const u = (lt - R.t0) / 0.5, from = rel(bx, bz), top = car.body.localToWorld(V(0, (CUR.top || 1.46), 0)), p = arcP(from, top, u, 1.6), C = Jcling(); if (u >= 1) { qteBegin(R, lt); rig(C); return true; }
        rig(blend(Jgallop(p.x, p.y - u * (CUR.top || 1.46), p.z, car.yaw, P.gph, { ext: true, look }), C, sm(0.2, 1, u))); return true; }
    }
    if (R.ph === 'qte') return qteTick(R, dt, lt);
    if (R.ph === 'thrown') return thrownTick(R, dt, lt);
    if (R.ph === 'ride') { rig(Jcling({ jaw: sm(1.5, 4, lt - R.t0) })); if (lt - R.t0 > R.ride) { R.ph = 'off'; R.off = lt; } return true; }
    if (R.ph === 'off') return leapOff(R, lt);
    return false;
  }
  /* ========== the quicktime: when it lands on your roof it reaches in through your window. Mash Space (or tap) to fill your bar before
     its bar fills. Win and you throw it off. Lose and it pulls you out, flings you down the road and drags you off into the dark; you come to
     by the road, and it's watching you from the trees before it bounds away. Each escape makes it stronger. ========== */
  const SPV = () => save.pale || (save.pale = { esc: 0 });
  let UIQ = null;
  function qteUI(show, you, it, a, b) {
    if (!UIQ) {
      UIQ = document.createElement('div'); UIQ.id = 'paleQte'; UIQ.style.cssText = 'position:fixed;left:50%;bottom:20%;transform:translateX(-50%);z-index:45;width:min(86vw,460px);text-align:center;font:800 26px Rajdhani,system-ui,sans-serif;color:#fff;text-shadow:0 2px 8px #000;display:none;touch-action:none;cursor:pointer;user-select:none';
      UIQ.innerHTML = '<div style="font-size:30px;letter-spacing:.08em">MASH <span style="border:2px solid #fff;border-radius:8px;padding:0 14px">SPACE</span></div><div style="font:600 14px system-ui;opacity:.8;margin:2px 0 10px">(or tap here)</div>' +
        '<div style="display:flex;gap:10px;align-items:center;font:700 13px system-ui"><span id="pqA" style="width:48px;text-align:left">YOU</span><div style="flex:1;height:16px;background:#0008;border:1px solid #fff6;border-radius:8px;overflow:hidden"><div id="pqY" style="height:100%;width:0;background:#7dffb0"></div></div></div>' +
        '<div style="display:flex;gap:10px;align-items:center;font:700 13px system-ui;margin-top:6px"><span id="pqB" style="width:48px;text-align:left">IT</span><div style="flex:1;height:16px;background:#0008;border:1px solid #fff6;border-radius:8px;overflow:hidden"><div id="pqI" style="height:100%;width:0;background:#ff4a4a"></div></div></div>';
      document.body.appendChild(UIQ); UIQ.addEventListener('pointerdown', (e) => { e.preventDefault(); P.press(); });
    }
    UIQ.style.display = show ? 'block' : 'none'; if (!show) return;
    UIQ.querySelector('#pqY').style.width = (you * 100) + '%'; UIQ.querySelector('#pqI').style.width = (it * 100) + '%'; UIQ.querySelector('#pqA').textContent = a || 'YOU'; UIQ.querySelector('#pqB').textContent = b || 'IT';
  }
  P.qteUI = qteUI;
  let BLK = null; function black(o, txt) { if (!BLK) { BLK = document.createElement('div'); BLK.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:44;display:flex;align-items:center;justify-content:center;font:600 20px system-ui;color:#8a9692'; document.body.appendChild(BLK); } BLK.style.opacity = o; BLK.textContent = txt || ''; }
  P.black = black;
  /* is something waiting for Space? */
  P.mashing = () => (P.on && P.R && P.R.ph === 'qte') || (typeof Lab !== 'undefined' && Sta.on && Sta.lv === 'lab' && !!Lab.tube);
  P.press = function () { if (Sta.on && Sta.lv === 'lab' && Lab.tube) { Lab.mash(); return; } if (P.on && P.R && P.R.ph === 'qte') { P.Q.you = Math.min(1, P.Q.you + 0.075); if (Snd.ok) Snd.noiseHit(Snd.ctx.currentTime, 0.04, 0.08, 400, 2500, Snd.sfx); } };
  /* the forced outcome from the dev panel: mash for you, or don't */
  P.autoMash = (Q, dt) => { const o = save.set.dev && Dev.paleOut; if (o === 'win') { Q.am = (Q.am || 0) + dt; if (Q.am > 0.1) { Q.am = 0; return true; } } return false; };
  /* where things are on the car: right-hand drive, so your window is on the right (-x); half the car's width, its roof, your eye */
  function carFrame() { const b = car.body, hw = ((CUR.body && CUR.body.W) || 1.9) / 2, top = CUR.top || 1.46; return { b, hw, top, l: (x, y, z) => b.localToWorld(V(x, y, z)) }; }
  /* it hangs over the side of the roof, its head upside down at your window, one arm reaching in for you */
  function Jgrab(prog) {
    const { l, hw, top } = carFrame(), E = EYE, br = 0.015 * Math.sin(App.time * 3), sl = (CUR.hl || 2.2) / 2.2;
    const reach = l(-(hw + 0.15), E.y + 0.02, E.z + 0.1).lerp(l(E.x + 0.05, E.y + 0.03, E.z + 0.08), prog); reach.x += 0.03 * Math.sin(App.time * 13); reach.y += 0.03 * Math.sin(App.time * 11);
    return { side: l(-1, 0, 0).sub(l(0, 0, 0)), spine: [l(-0.1, top + 0.08, -0.85 * sl), l(-0.2, top + 0.12 + br, -0.45 * sl), l(-0.32, top + 0.16 + br, -0.05 * sl), l(-0.45, top + 0.2, 0.25 * sl), l(-(hw - 0.1), top + 0.22, 0.4 * sl)],
      sh: [l(-0.3, top + 0.22, 0.45 * sl), l(-(hw + 0.05), top + 0.2, 0.3 * sl)], el: [l(0.3, top + 0.5, 0.7 * sl), l(-(hw + 0.75), top - 0.1, E.z + 0.3)], wr: [l(0.55, top - 0.05, 0.9 * sl), reach], hd: [l(0, -0.55, 0.45).sub(l(0, 0, 0)), l(1, -0.2, 0).sub(l(0, 0, 0))],
      hip: [l(-0.02, top + 0.08, -0.85 * sl), l(-0.27, top + 0.08, -0.85 * sl)], kn: [l(0.7, top + 0.48, -1.1 * sl), l(-(hw + 0.3), top + 0.43, -1.0 * sl)], an: [l(0.75, top - 0.47, -1.5 * sl), l(-(hw + 0.1), top - 0.52, -1.45 * sl)], toe: [l(0.7, top - 0.62, -1.65 * sl), l(-(hw + 0.05), top - 0.64, -1.6 * sl)],
      curl: 0.35 + 0.4 * prog, nk: [l(-(hw + 0.2), top - 0.1, E.z + 0.45), l(-(hw + 0.3), E.y + 0.55, E.z + 0.35)], hp: l(-(hw + 0.28), E.y + 0.16, E.z + 0.25), roll: Math.PI, look: camera.position.clone(), jaw: 0.5 + 0.5 * prog, jk: 1.4 };
  }
  function rotJ(J, c, ax, ang) { const q = new THREE.Quaternion().setFromAxisAngle(ax, ang), f = (p) => p.clone().sub(c).applyQuaternion(q).add(c), o = Object.assign({}, J); for (const key of JK) o[key] = J[key].map(f); o.hp = f(J.hp); o.side = J.side.clone().applyQuaternion(q); o.hd = J.hd.map((d) => d.clone().applyQuaternion(q)); return o; }
  function qteBegin(R, lt) { R.ph = 'qte'; R.t0 = lt; P.Q = { you: 0, it: 0, rate: Math.min(0.6, 0.2 + 0.06 * SPV().esc) }; land(); }
  /* the camera swings round to your window (first person: you turn to look; otherwise a view from beside the car) */
  function qteCam(k) { const { l, hw } = carFrame(); if (Cam.view === 0) { camera.rotateY(-1.05 * k); camera.rotateX(0.08 * k); return; }
    const p = camera.position.clone().lerp(l(-(hw + 3.2), EYE.y + 0.6, EYE.z + 1.8), k); camera.position.copy(p); const q = camera.quaternion.clone(); camera.lookAt(l(-hw, EYE.y + 0.15, EYE.z)); camera.quaternion.copy(q.slerp(camera.quaternion, k)); }
  function qteTick(R, dt, lt) {
    const Q = P.Q, pt = lt - R.t0; if (P.autoMash(Q, dt)) Q.you = Math.min(1, Q.you + 0.075);
    const won = Q.you >= 1; if (!won) Q.you = Math.max(0, Q.you - dt * 0.06); Q.it = Math.min(1, Q.it + dt * Q.rate * (save.set.dev && Dev.paleOut === 'lose' ? 1.6 : 1)); qteUI(true, Q.you, Q.it); Cam.shake = Math.max(Cam.shake, 0.15 + 0.4 * Q.it);
    rig(Jgrab(sm(0, 1, Q.it))); qteCam(sm(0, 0.5, pt));
    if (won) { qteUI(false); SPV().esc++; writeSave(); R.ph = 'thrown'; R.t0 = lt; R.from = Jgrab(0); const { l, hw } = carFrame(); R.to = l(hw + 5, 0, -6); R.to.y = gy(R.to.x, R.to.z); R.spinAx = l(0, 0, 1).sub(l(0, 0, 0)).normalize(); UI.toast('You threw it off!', 'good'); if (Snd.ok) Sta.screech(1); }
    else if (Q.it >= 1) { qteUI(false); startCut('roof'); }
    return true;
  }
  function thrownTick(R, dt, lt) {   /* flung off the car, tumbling away behind you */
    const pt = lt - R.t0, u = Math.min(1, pt / 1.0), from = R.from.spine[2], p = arcP(from, R.to, u, 3); if (pt > 2.6) return false;
    let G = Jgallop(p.x, p.y - 0.9 * K * (1 - u), p.z, car.yaw + 2.4, App.time * 20, { ext: true, look: camera.position, jk: 0 }); G = rotJ(G, G.spine[2], R.spinAx, pt * 9);
    rig(blend(R.from, G, sm(0, 0.25, u))); return true;
  }

  /* ---------- cutscenes: the world holds still while it happens ---------- */
  let ME = null;   /* a stand-in for you, for when it pulls you out of the car */
  function mkMe() {
    const g = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: lc(0x3a5a8c), roughness: 0.8 }), skin = new THREE.MeshStandardMaterial({ color: lc(0xc8987a), roughness: 0.6 }), pants = new THREE.MeshStandardMaterial({ color: lc(0x23262c), roughness: 0.8 }), hairM = new THREE.MeshStandardMaterial({ color: lc(0x2a1a10), roughness: 0.9 });
    const cyl = (r1, r2, h, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), m); o.castShadow = true; return o; }, Me = { g, sh: [], el: [], hp: [], kn: [], ft: [] }; scene.add(g);
    const t = cyl(0.17, 0.14, 0.52, cloth); t.position.y = 0.26; g.add(t); const chest = Me.chest = new THREE.Group(); chest.position.y = 0.5; g.add(chest);
    const hd = Me.head = new THREE.Group(); hd.position.y = 0.12; chest.add(hd); const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), skin); h.position.y = 0.1; hd.add(h); const hr = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 10, 0, TAU, 0, 1.4), hairM); hr.position.y = 0.12; hd.add(hr);
    for (const sd of [-1, 1]) { const s = new THREE.Group(); s.position.set(sd * 0.2, 0.05, 0); chest.add(s); const u = cyl(0.055, 0.048, 0.3, cloth); u.position.y = -0.15; s.add(u); const e = new THREE.Group(); e.position.y = -0.3; s.add(e); const f = cyl(0.045, 0.04, 0.28, cloth); f.position.y = -0.14; e.add(f);
      const hn = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skin); hn.position.y = -0.31; e.add(hn); Me.sh.push(s); Me.el.push(e);
      const p = new THREE.Group(); p.position.set(sd * 0.09, 0, 0); g.add(p); const th = cyl(0.075, 0.06, 0.42, pants); th.position.y = -0.21; p.add(th); const k = new THREE.Group(); k.position.y = -0.42; p.add(k); const sn = cyl(0.055, 0.045, 0.42, pants); sn.position.y = -0.21; k.add(sn);
      const ft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 })); ft.position.set(0, -0.44, 0.06); k.add(ft); Me.hp.push(p); Me.kn.push(k); Me.ft.push(ft); }
    g.visible = false; return Me;
  }
  /* the stand-in faces +z (as the car does): its limbs swing forward with negative x rotations */
  function bendMe(a) { ME.chest.rotation.set(-(a.c || 0), 0, a.cz || 0); ME.head.rotation.set(-(a.h || 0), 0, a.hz || 0); for (let k = 0; k < 2; k++) { const sd = k ? 1 : -1; ME.sh[k].rotation.set(-a.s[k][0], 0, sd * a.s[k][1]); ME.el[k].rotation.x = -a.e[k]; ME.hp[k].rotation.set(-a.p[k][0], 0, sd * a.p[k][1]); ME.kn[k].rotation.x = -a.k[k]; } }
  const T_ = () => App.time;
  const flail = () => { const T = T_(); return { c: 0.5 * Math.sin(T * 9), h: 0.6 * Math.sin(T * 11), s: [[2.2 * Math.sin(T * 7), 0.6 + 0.8 * Math.sin(T * 5)], [2.2 * Math.sin(T * 7 + 2), 0.6 + 0.8 * Math.sin(T * 6 + 1)]], e: [-1.2 * Math.abs(Math.sin(T * 8)), -1.2 * Math.abs(Math.sin(T * 9 + 1))], p: [[1.2 * Math.sin(T * 6), 0.3 + 0.3 * Math.sin(T * 7)], [1.2 * Math.sin(T * 6 + 2.5), 0.3 + 0.3 * Math.sin(T * 5)]], k: [-1.3 * Math.abs(Math.sin(T * 8)), -1.3 * Math.abs(Math.sin(T * 7 + 1))] }; };
  const SEATED = { c: 0.15, h: 0, s: [[1.0, 0.1], [1.0, 0.1]], e: [0.5, 0.5], p: [[1.5, 0.08], [1.5, 0.08]], k: [-1.5, -1.5] }, SPRAWL = { c: 0.1, h: 0.5, hz: 0.4, s: [[-0.4, 1.3], [0.3, 1.0]], e: [-0.4, -0.9], p: [[0.15, 0.35], [-0.1, 0.2]], k: [-0.3, -0.5] };
  const DRAGGED = () => { const T = T_(); return { c: 0.15 * Math.sin(T * 4), h: 0.3 + 0.2 * Math.sin(T * 3), s: [[-2.7, 0.4 + 0.1 * Math.sin(T * 5)], [-2.6, 0.5]], e: [-0.3, -0.2], p: [[1.25, 0.05], [0.2, 0.35 + 0.1 * Math.sin(T * 4)]], k: [-0.05, -0.6] }; };
  P.cut = null;
  function startCut(kind) {
    build(); if (!ME) ME = mkMe(); P.cut = { kind, t: 0, fp: kind === 'grab' ? !Foot.tp : Cam.view === 0 };
    const C = P.cut; App.mode = 'pale'; for (const k in Keys) Keys[k] = false; qteUI(false);
    if (kind === 'roof') { const F = carFrame(); C.F = F; C.rest = F.l(-(F.hw + 6.5), 0, -7); C.rest.y = gy(C.rest.x, C.rest.z); C.out = F.l(-1, 0, 0).sub(F.l(0, 0, 0)).setY(0).normalize(); car.vx = car.vz = car.speed = 0; car.w = 0; if (Snd.ok) Sta.screech(1.2); }
    if (kind === 'grab') { const p = V(Foot.x, Foot.y, Foot.z), bk = camera.position.clone().sub(p).setY(0); if (bk.lengthSq() < 0.01) bk.set(0, 0, 1); bk.normalize(); if (!Foot.tp) { const f = V(0, 0, 0); camera.getWorldDirection(f); bk.set(-f.x, 0, -f.z).normalize(); }
      C.p = p; C.bk = bk; C.sd = V(bk.z, 0, -bk.x); C.cam0 = camera.position.clone(); C.q0 = camera.quaternion.clone(); if (Snd.ok) { Sta.scratch(); } }
  }
  P.cutFrame = function (dt) {
    dt = Math.min(dt, 0.05); App.time += dt; const C = P.cut; C.t += dt; const t = C.t; let J = null; P.lamp.intensity = 0; layer(false);
    if (C.kind === 'roof') {   /* pulled out, flung down the road, dragged into the dark */
      const F = C.F, l = F.l, side = l(-(F.hw + 4.2), EYE.y + 0.8, EYE.z - 2.6);
      if (t < 0.5) { J = Jgrab(1); camera.position.copy(side); camera.lookAt(l(-F.hw, EYE.y + 0.1, EYE.z)); ME.g.visible = true; ME.g.position.copy(l(EYE.x, EYE.y - 0.5, EYE.z)); ME.g.quaternion.copy(car.body.quaternion); bendMe(SEATED); }
      else if (t < 1.1) { const u = (t - 0.5) / 0.6, a = l(EYE.x, EYE.y - 0.5, EYE.z), b = l(-(F.hw + 0.1), EYE.y, EYE.z), c = l(-(F.hw - 0.2), F.top + 0.5, EYE.z), me = u < 0.5 ? a.lerp(b, u * 2) : b.lerp(c, (u - 0.5) * 2);
        ME.g.visible = true; ME.g.position.copy(me); ME.g.quaternion.copy(car.body.quaternion); ME.g.rotateZ(1.2 * u); bendMe(flail()); J = Jgrab(1); J.wr[1] = me.clone().add(V(0, 0.55, 0)); camera.position.copy(side); camera.lookAt(me); }
      else if (t < 2.3) { const u = (t - 1.1) / 1.2, p = arcP(l(-(F.hw - 0.2), F.top + 0.5, EYE.z), C.rest.clone().setY(C.rest.y + 0.14), u, 2.2); ME.g.visible = true; ME.g.position.copy(p); ME.g.rotation.set(t * 7, t * 3, t * 5); bendMe(flail());
        J = Jcling({ jaw: 0.9 }); J.look = p; camera.position.copy(C.rest.clone().add(C.out.clone().multiplyScalar(-2)).add(V(0, 2.2, 0)).add(l(0, 0, 4).sub(l(0, 0, 0)))); camera.lookAt(p); }
      else if (t < 3.0) { const u = (t - 2.3) / 0.7, p = C.rest.clone().add(C.out.clone().multiplyScalar(1.2 * u)).add(V(0, 0.14 + Math.abs(Math.sin(u * Math.PI * 2)) * 0.35 * (1 - u), 0)); ME.g.visible = true; ME.g.position.copy(p);
        ME.g.rotation.set(-Math.PI / 2 * sm(0.5, 1, u) + (1 - u) * t * 4, (1 - u) * t * 2, 0); bendMe(u < 0.6 ? flail() : SPRAWL); C.lie = p.clone();
        const lp = arcP(l(-0.3, F.top, 0), p.clone().add(C.out.clone().multiplyScalar(2.4)).setY(gy(p.x, p.z)), u, 2.5); J = blend(Jcling({}), Jgallop(lp.x, lp.y, lp.z, Math.atan2(-C.out.x, -C.out.z), 0, { ext: true, look: p, jk: 0 }), sm(0, 0.3, u));
        camera.position.copy(p.clone().add(C.out.clone().multiplyScalar(-5)).add(V(0, 2.2, 0))); camera.lookAt(p); }
      else if (t < 5.4) { const u = t - 3.0, d = Math.min(u * 3.4, 8), p = C.lie.clone().add(C.out.clone().multiplyScalar(d)); p.y = gy(p.x, p.z) + 0.14; ME.g.visible = true; ME.g.position.copy(p); ME.g.rotation.set(0, Math.atan2(C.out.x, C.out.z), 0); ME.g.rotateX(-Math.PI / 2); bendMe(DRAGGED()); ME.g.updateMatrixWorld();
        const ank = ME.ft[0].getWorldPosition(V(0, 0, 0)), cx = p.clone().add(C.out.clone().multiplyScalar(1.15 + 1.6 * K * 0.55)); J = Jgallop(cx.x, gy(cx.x, cx.z), cx.z, Math.atan2(C.out.x, C.out.z), App.time * 7, { look: camera.position, jaw: 0.5 }); J.wr[0] = ank; J.hd[0] = C.out.clone().negate();
        camera.position.copy(p.clone().add(C.out.clone().multiplyScalar(-1.5)).add(V(0, 1.6, 0)).add(V(C.out.z, 0, -C.out.x).multiplyScalar(4))); camera.lookAt(p.clone().add(C.out.clone().multiplyScalar(1.6)).add(V(0, 0.5, 0))); black(sm(4.5, 5.4, t)); C.drag = p.clone(); }
      else { black(1, '…'); ME.g.visible = false; hideAll(); if (t > 6.4) { endRoofCut(); return; } }
    } else if (C.kind === 'grab') {   /* from behind: long fingers close over your face, you're lifted, darkness */
      const p = C.p, bk = C.bk, sd = C.sd, face = p.clone().add(V(0, 1.62, 0)).addScaledVector(bk, -0.12), u = sm(0, 1.1, t), root = p.clone().addScaledVector(bk, 0.75 + 0.3 * (1 - u)); root.y = gy(root.x, root.z);
      const yaw = Math.atan2(p.x - root.x, p.z - root.z), low = Jgallop(root.x, root.y - 0.45 * K, root.z, yaw, 0, { look: face, jaw: 0.3 }), hi = Jstand(root.x, root.z, yaw, { look: face, hunch: 1.2, jaw: 0.4 + 0.5 * sm(0.8, 1.6, t) });
      hi.wr = [face.clone().addScaledVector(sd, -0.07), face.clone().addScaledVector(sd, 0.07)]; hi.el = [p.clone().add(V(0, 2.3, 0)).addScaledVector(sd, -0.55).addScaledVector(bk, 0.2), p.clone().add(V(0, 2.3, 0)).addScaledVector(sd, 0.55).addScaledVector(bk, 0.2)]; hi.hd = [bk.clone().negate().add(V(0, -0.4, 0)), bk.clone().negate().add(V(0, -0.4, 0))]; hi.curl = 0.9;
      hi.hp = p.clone().add(V(0, 2.35 + 0.1 * u, 0)).addScaledVector(bk, 0.15); hi.roll = 0.6; J = blend(low, hi, u);
      if (C.fp) { const eye = p.clone().add(V(0, 1.6, 0)), f = bk.clone().negate(); camera.position.copy(eye).add(V((Math.random() - 0.5) * 0.02 * u, 0.15 * sm(1.2, 2, t), 0)); camera.lookAt(eye.clone().add(f).add(V(0, 1.6 * sm(1.0, 1.8, t), 0)));
        hi.wr = [eye.clone().addScaledVector(f, 0.22 - 0.08 * u).addScaledVector(sd, -0.35 + 0.28 * u), eye.clone().addScaledVector(f, 0.22 - 0.08 * u).addScaledVector(sd, 0.35 - 0.28 * u)]; J = blend(low, hi, u); }
      else { const cp = p.clone().addScaledVector(sd, 3.0).addScaledVector(bk, -1.2).add(V(0, 1.7, 0)); camera.position.copy(C.cam0.clone().lerp(cp, sm(0, 0.8, t))); camera.lookAt(p.clone().add(V(0, 1.5, 0))); }
      black(sm(1.8, 2.5, t), t > 2.5 ? '…' : ''); if (t > 2.5) hideAll(); if (t > 3.6) { endGrabCut(); return; }
    }
    if (J) rig(J);
    scene.updateMatrixWorld(); renderFrame(Fx, App.time);
  };
  /* put you on foot (lying down if knocked), facing yaw */
  function footAt(x, z, yaw, knocked) {
    const c = car; if (!Foot.ped) Foot.ped = footNewPed(); Foot.ped.app = footApp(); Foot.on = true; Foot.x = x; Foot.z = z; Foot.y = gy(x, z); Foot.vx = Foot.vz = Foot.vy = 0; Foot.air = false; Foot.state = 'walk'; Foot.speed = 0; Foot.dip = 0; Foot.hitCool = 3;
    Foot.prevView = Cam.view; Foot.tp = Cam.view === 2; Foot.yaw = yaw; Foot.body = yaw; Foot.dir = yaw; Foot.mv = 0; Foot.pitch = 0; Foot.camD = 3.4; c.thr = c.brk = 0; c.hand = 1; c.nit = false; c.steerIn = 0; Cam.lookYaw = Cam.lookPitch = 0;
    syncPl(); UI.footMode(true); if (knocked) { const cr = Snd.crash; Snd.crash = () => {}; try { Foot.knock({ vx: 0, vz: 0 }, 'pale'); } finally { Snd.crash = cr; } }
  }
  function endRoofCut() {   /* you come to where you fell, by the road; it's watching from the trees */
    const C = P.cut; P.cut = null; App.mode = 'play'; black(1); const lie = C.lie || C.rest; car.vx = car.vz = car.speed = 0; car.w = 0;
    footAt(lie.x, lie.z, Math.atan2(C.out.x, C.out.z), true); P.on = true; P.mode = 'wake'; P.lt = 0; P.R = null; P.site = null;
    const w = lie.clone().add(C.out.clone().multiplyScalar(12)); w.y = gy(w.x, w.z); P.W = { at: w, from: lie.clone(), out: C.out.clone() };
  }
  function wakeTick(dt, lt) {
    const W = P.W, eye = V(Foot.x, Foot.y + 0.4, Foot.z); black(1 - sm(0, 1.4, lt)); let J;
    if (lt < 6.2) J = Jstand(W.at.x, W.at.z, Math.atan2(eye.x - W.at.x, eye.z - W.at.z), { look: eye, roll: 0.3 + 0.2 * Math.sin(App.time * 0.7), jaw: 0.3, hunch: 0.5, sway: Math.sin(App.time * 0.6) });
    else if (lt < 8.4) { const u = lt - 6.2, p = W.at.clone().add(W.out.clone().multiplyScalar(u * 9)); J = Jgallop(p.x, gy(p.x, p.z), p.z, Math.atan2(W.out.x, W.out.z), App.time * 14, { look: eye, jaw: 0.3 }); }
    else return false;
    rig(J);
    /* the camera finds it: from the sky as you come to, round to the trees */
    const k = sm(1.2, 3.2, lt) * (1 - sm(7.6, 8.4, lt)); if (k > 0) { const q = camera.quaternion.clone(), tgt = head.g.position.clone(); camera.lookAt(tgt); camera.quaternion.copy(q.slerp(camera.quaternion, k)); }
    return true;
  }
  /* taken on foot: you wake in a tube in the biolab. Meanwhile the Anomaly is left parked by the fountain, where you'll climb out */
  function endGrabCut() { P.cut = null; hideAll(); P.on = false; P.mode = null; App.mode = 'play'; P.toLab(); }
  P.toLab = function () {
    const S = Fount.site(); if (S) { const c = car; c.x = S.x - 17; c.z = S.z; c.yaw = Math.PI / 2; c.y = gy(c.x, c.z); c.vx = c.vz = c.speed = 0; c.w = 0; c.pitch = c.roll = 0; Foot.x = S.x - 8; Foot.z = S.z + 2; Foot.y = gy(Foot.x, Foot.z); Foot.vx = Foot.vz = Foot.vy = 0; Foot.state = 'walk'; }
    if (!Foot.on && S) footAt(S.x - 8, S.z + 2, -Math.PI / 2, false);
    loadAround(car.x, car.z, 60); black(0); Lab.captive = true; Sta.enter('lab'); P.cool = (60 + Math.random() * 60);
  };

  /* where each one starts */
  function startRoad(mode) {
    const f = fwdOf(), v = Math.abs(car.speed), R = { ph: null, ride: 4 + Math.random() * 2, side: Math.random() < 0.5 ? -1 : 1 };
    if (mode === 'roof') { if (!roofy()) return null; R.ph = 'wait'; R.tree = null; let best = 1e9;   /* a tree close beside the road, a little way ahead */
      for (const ch of Chunks.map.values()) if (ch.trees) for (const t of ch.trees) { if (t.dead || !t.can) continue; const dx = t.x - car.x, dz = t.z - car.z, along = dx * f.x + dz * f.z, lat = Math.abs(dx * f.z - dz * f.x); if (along < 12 + v * 0.6 || along > 30 + v * 2.5 || lat > 7 || Math.abs(t.y - car.y) > 4) continue; if (along < best) { best = along; R.tree = t; } } }
    if (mode === 'road') { if (v < 4 && !P.devForce) return null; const d = clamp(v * 3.2, 25, 140), r = rightOf(), off = (Math.random() < 0.5 ? -1 : 1) * 2.2, x = car.x + f.x * d + r.x * off, z = car.z + f.z * d + r.z * off;   /* a little off your line, so the car never hides it in third person */ if (solidAt(x, z)) return null; R.ph = 'stand'; R.x = x; R.z = z; R.leap = roofy() && Math.random() < 0.5; }
    if (mode === 'chase') { if (v < 6 && !P.devForce) return null; R.ph = 'run'; }
    return R;
  }

  /* ---------- when and where ---------- */
  P.eligible = () => App.mode === 'play' && save.car === ANOM.ID && !Foot.on && !Fly.on && !Boat.on && !Suit.on && !Mech.on && !Race.on && !car.inWater && !AF.fly && !AF.bt && !AF.sb && !AF.su && !(typeof Hatch !== 'undefined' && Hatch.on);
  const roofy = () => !AF.bl && !AF.spi && !AF.mk && !AF.hb;   /* a form with a roof to cling to (the car and the hypercar) */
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
    if (mode === 'grab') { build(); P.sightings++; startCut('grab'); return true; }   /* on foot: it takes you */
    build(); const road = mode === 'roof' || mode === 'road' || mode === 'chase', site = mode === 'jump' ? {} : road ? {} : findSite(mode); if (!site) return false;
    P.R = road ? startRoad(mode) : null; if (road && !P.R) return false; if (mode === 'chase' && Cam.view === 0) P.R.side = 1;   /* in first person it runs up beside your window */
    P.on = true; P.home = null; P.mode = mode; P.site = site; P.lt = mode === 'peek' && Math.abs(car.speed) > 6 ? 4.4 : 0;   /* at speed it's already looking out when you see it */
    P.rt = null; P.seen = 0; P.sightings++; P.flashed = false; hideAll(); return true;
  }
  function stop() { if (P.built) head.g.scale.setScalar(K); qteUI(false); if (BLK) black(0); P.Q = null; P.W = null; P.on = false; P.mode = null; P.site = null; P.R = null; hideAll(); P.cool = (60 + Math.random() * 60) * (night() ? 0.7 : 1); }
  P.force = (mode) => { if (!P.eligible()) return false; P.cool = 0; return start(mode || 'peek'); };
  P.stop = stop;

  const footOK = () => App.mode === 'play' && save.car === ANOM.ID && Foot.on && Foot.state === 'walk' && !Race.on && !Suit.on && !Mech.on && !Fly.on && !Mi && !(typeof Hatch !== 'undefined' && Hatch.on);
  P.tick = function (dt) {
    if (P.cut) return;
    if (P.on && P.mode === 'wake') { if (!Foot.on || App.mode !== 'play') { stop(); return; } P.lt += dt; if (!wakeTick(dt, P.lt)) stop(); return; }
    if (!P.on) {
      const onFoot = footOK(); if (!P.eligible() && !onFoot) return; const rate = save.set.dev ? Dev.paleRate : 1; if (!(rate > 0)) return;
      P.cool -= dt * rate; if (P.cool > 0) return; P.cool = 4;   /* nowhere to hide right now: look again in a moment */
      if (onFoot) { start('grab'); return; }
      const slow = Math.abs(car.speed) < 2.5, r = Math.random(), mode = slow ? (r < 0.35 ? 'jump' : r < 0.6 ? 'roof' : r < 0.85 ? 'peek' : 'stand') : r < 0.25 ? 'roof' : r < 0.5 ? 'road' : r < 0.75 ? 'chase' : r < 0.88 ? 'peek' : 'stand';
      if (!start(mode) && mode !== 'peek') start('peek'); return;
    }
    if (!P.eligible()) { stop(); return; }
    P.lt += dt; const lt = P.lt, C = camera.position, site = P.site, nt = night();
    /* at night its skin has a faint pale glow of its own, so you see it out there in the dark */
    M.skin.emissiveIntensity = M.skinH.emissiveIntensity = nt ? 3.2 : 1; layer(Cam.view === 0);
    if (P.R) { if (!roadTick(dt, lt)) { stop(); return; } if (nt && head.g.visible) { P.lamp.intensity = 0.55; P.lamp.position.copy(head.g.position).y += 1.2; } else P.lamp.intensity = 0; return; }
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
  /* the dev panel (11_ui.js, Dev tab): play any of its scares now, force the quicktimes, reset its strength */
  P.dev = function (m) {
    if (m === 'reset') { SPV().esc = 0; writeSave(); UI.toast('The pale thing is back to easy', 'info'); return; }
    if (m.startsWith('out')) { Dev.paleOut = { outA: 'auto', outW: 'win', outL: 'lose' }[m] || 'auto'; return; }
    if (App.mode === 'pause') UI.closeMenu();
    if (m === 'tube') { stop(); P.toLab(); return; }
    if (save.car !== ANOM.ID) { UI.toast('Your car has to be the Anomaly for this', 'bad'); return; }
    if (m === 'grab') { if (!Foot.on) { UI.toast('Get out of the Anomaly first (F)', 'bad'); return; } stop(); start('grab'); return; }
    if (Foot.on) { UI.toast('Get in the Anomaly first (F)', 'bad'); return; }
    stop(); P.devForce = true; const mode = { roadA: 'road', roadL: 'road', qte: 'roof' }[m] || m; let ok = false; try { ok = P.force(mode); } finally { P.devForce = false; }
    if (ok && m === 'roadA') P.R.leap = false; if (ok && m === 'roadL') P.R.leap = roofy(); if (!ok) UI.toast('Nowhere for it to do that here', 'bad');
  };
  P.st = () => ({ cut: P.cut && P.cut.kind, ct: P.cut && P.cut.t, q: P.Q && { you: P.Q.you, it: P.Q.it }, esc: SPV().esc, ph: P.R && P.R.ph, on: P.on, mode: P.mode, lt: P.lt, rt: P.rt, cool: P.cool, kind: P.site && P.site.kind, sightings: P.sightings, head: P.built && head.g.visible ? head.g.position.toArray() : null, fingers: P.built ? fingers.filter((f) => f.m.visible).length : 0, body: P.built && body.torso.m.visible });
  return P;
})();
