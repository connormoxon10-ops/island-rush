/* ===== The Anomaly in space (Orbit). Climb in the jet (3) past 2,000 m: the sky darkens on the way up, then you are in orbit, 6 km above
   the islands, in a scene of its own: stars and the sun, the planet below with the real islands on it (coloured from the terrain), clouds and a
   glowing rim of air; satellites, a field of drifting junk you can shoot for salvage, and a space station whose docking port pays out.
   W thrusts, S brakes, A/D yaw, Space/Z pitch up/down, Shift boosts, B or a click fires. Dive at the planet to come home: below 4,200 m the
   re-entry glow wraps the ship and at 3,000 m you drop back over the island, still glowing, at 1,950 m. ===== */
const Orbit = { on: false, ENTER: 2000, H0: 6000, R: 16000, BACK: 4200, OUT: 3000, LIM: 9000, haze: 0 };
const _obV = new THREE.Vector3(), _obW = new THREE.Vector3(), _obQ = new THREE.Quaternion(), _obE = new THREE.Euler(0, 0, 0, 'YXZ');

/* ---------- the island seen from orbit: a texture coloured from the real terrain heights ---------- */
Orbit.mapTex = function () {
  if (Orbit.tex) return Orbit.tex; const N = 320, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  const pal = (h, n) => h < -40 ? [12, 44, 96] : h < -12 ? [18, 70, 130] : h < -2.5 ? [30, 110, 160] : h < 0.2 ? [70, 170, 185] : h < 3 ? [226, 212, 160] : h < 45 ? [62 + n * 10, 128 + n * 10, 58] : h < 130 ? [92, 116 + n * 20, 66] : h < 240 ? [128, 120, 108] : [236, 238, 242];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * 2 * WORLD_R - WORLD_R, z = (j + 0.5) / N * 2 * WORLD_R - WORLD_R, h = terrainHeight(x, z), n = (Math.sin(x * 0.013) * Math.cos(z * 0.011) + 1) * 0.5, c = pal(h, n), o = (j * N + i) * 4;
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
  g.putImageData(im, 0, 0);
  /* the towns show as grey smudges */
  try { for (const T of towns) { if (!T || T.cx === undefined) continue; const px = (T.cx + WORLD_R) / (2 * WORLD_R) * N, pz = (T.cz + WORLD_R) / (2 * WORLD_R) * N, r = Math.max(3, (T.r || 300) / (2 * WORLD_R) * N * 0.7); const gr = g.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, 'rgba(150,150,155,0.8)'); gr.addColorStop(1, 'rgba(150,150,155,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, pz, r, 0, TAU); g.fill(); } } catch (e) { /* no towns: fine */ }
  const t = Orbit.tex = new THREE.CanvasTexture(cv); t.minFilter = THREE.LinearFilter; return t;
};
Orbit.glowTex = function (r0, g0, b0) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(' + r0 + ',' + g0 + ',' + b0 + ',0.8)'); gr.addColorStop(1, 'rgba(' + r0 + ',' + g0 + ',' + b0 + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); };
Orbit.panelTex = function () { if (Orbit.pTex) return Orbit.pTex; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#0d1a44'; g.fillRect(0, 0, 64, 128);
  g.strokeStyle = '#5a7ad0'; g.lineWidth = 1.5; for (let x = 0; x <= 64; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } for (let y = 0; y <= 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); }
  return (Orbit.pTex = new THREE.CanvasTexture(cv)); };

/* ---------- building the scene (once) ---------- */
Orbit.build = function () {
  const S = Orbit.scene = new THREE.Scene(); S.background = new THREE.Color(0x000004);
  Orbit.sunDir = new THREE.Vector3(0.75, 0.42, 0.5).normalize();
  const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.copy(Orbit.sunDir).multiplyScalar(100); S.add(sun); S.add(sun.target); Orbit.sun = sun;
  S.add(new THREE.AmbientLight(0x6070a0, 0.55)); S.add(new THREE.HemisphereLight(0x223355, 0x4a80c0, 0.9));   /* light off the planet below */
  /* stars */
  const n = 3200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - u * u), r = 42000; pos[i * 3] = s * Math.cos(a) * r; pos[i * 3 + 1] = u * r; pos[i * 3 + 2] = s * Math.sin(a) * r; const w = 0.6 + Math.random() * 0.4, tint = Math.random(); col[i * 3] = w * (tint < 0.15 ? 1 : 0.85 + tint * 0.15); col[i * 3 + 1] = w * 0.92; col[i * 3 + 2] = w * (tint > 0.8 ? 1 : 0.85); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  Orbit.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false })); Orbit.stars.frustumCulled = false; S.add(Orbit.stars);
  const sunS = Orbit.sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: Orbit.glowTex(255, 230, 170), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sunS.scale.setScalar(5200); S.add(sunS);
  /* the planet: ocean, the islands at the top, a lit and a night side; clouds; the glowing rim of air */
  const R = Orbit.R, uni = { uMap: { value: Orbit.mapTex() }, uSun: { value: Orbit.sunDir }, uC: { value: new THREE.Vector3() }, uR: { value: R }, uW: { value: WORLD_R }, uT: { value: 0 } };
  const NOISE = 'float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  const VS = 'varying vec3 vW;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
  Orbit.planet = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 96), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS,
    fragmentShader: 'uniform sampler2D uMap;uniform vec3 uSun;uniform vec3 uC;uniform float uR;uniform float uW;varying vec3 vW;varying vec3 vN;' + NOISE +
      'void main(){vec3 n=normalize(vW-uC);vec3 col=mix(vec3(0.03,0.14,0.32),vec3(0.05,0.2,0.4),n3(n*40.0));' +
      'vec2 p=vec2(n.x,n.z)*uR/max(n.y,0.2);vec2 uv=p/(2.0*uW)+0.5;if(n.y>0.5&&uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0){vec3 m=texture2D(uMap,uv).rgb;float e=smoothstep(0.0,0.04,min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y)));col=mix(col,m,e);}' +
      'float l=dot(n,uSun);vec3 lit=col*(0.06+1.05*max(l,0.0));vec3 sp=vec3(1.0,0.95,0.8)*pow(max(dot(reflect(-uSun,n),normalize(cameraPosition-vW)),0.0),40.0)*0.35*step(0.0,l);' +
      'gl_FragColor=vec4(lit+sp,1.0);}' }));
  Orbit.planet.frustumCulled = false; S.add(Orbit.planet);
  Orbit.clouds = new THREE.Mesh(new THREE.SphereGeometry(R + 140, 128, 80), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, transparent: true, depthWrite: false,
    fragmentShader: 'uniform vec3 uSun;uniform vec3 uC;uniform float uT;varying vec3 vW;varying vec3 vN;' + NOISE +
      'void main(){vec3 n=normalize(vW-uC);vec3 q=n*18.0+vec3(uT*0.01,0.0,uT*0.006);float c=n3(q)*0.6+n3(q*2.3)*0.3+n3(q*5.1)*0.1;float a=smoothstep(0.55,0.75,c);float l=max(dot(n,uSun),0.0);gl_FragColor=vec4(vec3(0.95)*(0.08+0.95*l),a*0.85);}' }));
  Orbit.clouds.frustumCulled = false; S.add(Orbit.clouds);
  Orbit.air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, 128, 80), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    fragmentShader: 'uniform vec3 uSun;uniform vec3 uC;varying vec3 vW;varying vec3 vN;void main(){vec3 v=normalize(cameraPosition-vW);float f=pow(1.0-abs(dot(v,normalize(vW-uC))),5.0);float l=0.25+0.75*max(dot(normalize(vW-uC),uSun),0.0);gl_FragColor=vec4(vec3(0.3,0.6,1.0)*f*l*1.6,1.0);}' }));
  Orbit.air.frustumCulled = false; S.add(Orbit.air); Orbit.uni = uni;
  Orbit.buildStation(); Orbit.buildSats(); Orbit.buildJunk();
  Orbit.bolts = []; Orbit.bits = [];
  Orbit.boltGeo = new THREE.CylinderGeometry(0.12, 0.12, 4, 6); Orbit.boltGeo.rotateX(Math.PI / 2); Orbit.boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.95, 1.4) });
  Orbit.bitGeo = new THREE.BoxGeometry(0.5, 0.3, 0.4); Orbit.sparkMat = new THREE.SpriteMaterial({ map: Orbit.glowTex(255, 190, 90), blending: THREE.AdditiveBlending, depthWrite: false });
  /* the engine flames and the re-entry glow ride on the ship (they come back to the island with it) */
  Orbit.flameMat = new THREE.SpriteMaterial({ map: Orbit.glowTex(120, 200, 255), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
};
Orbit.std = (c, rough, metal, em) => { const o = { color: lc(c), roughness: rough, metalness: metal }; if (em) o.emissive = lc(em); return new THREE.MeshStandardMaterial(o); };
Orbit.buildStation = function () {
  const G = Orbit.station = new THREE.Group(), add = (geo, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); G.add(o); return o; };
  const white = Orbit.std(0xe8eaf0, 0.45, 0.2), grey = Orbit.std(0x8a909c, 0.5, 0.6), dark = Orbit.std(0x30343c, 0.6, 0.5), gold = Orbit.std(0xd8a640, 0.3, 0.9), panel = new THREE.MeshStandardMaterial({ map: Orbit.panelTex(), roughness: 0.3, metalness: 0.5, emissive: lc(0x0a1430), side: THREE.DoubleSide });
  /* the core runs along z; the docking port is at its +z end */
  add(new THREE.CylinderGeometry(9, 9, 70, 24), white, 0, 0, 0, Math.PI / 2); add(new THREE.SphereGeometry(12, 20, 14), white, 0, 0, -38);
  add(new THREE.CylinderGeometry(6, 6, 12, 18), grey, 0, 0, 41, Math.PI / 2); add(new THREE.CylinderGeometry(7, 7, 5, 18), gold, 0, 0, -14, Math.PI / 2);
  for (const [x, y, z] of [[14, 0, -10], [-14, 0, -10], [0, 14, 8]]) add(new THREE.CylinderGeometry(5, 5, 24, 16), white, x, y, z, x ? 0 : Math.PI / 2, 0, x ? Math.PI / 2 : 0);
  /* the turning ring with its spokes */
  const ring = Orbit.ring = new THREE.Group(); ring.position.z = -4; G.add(ring); const rm = new THREE.Mesh(new THREE.TorusGeometry(62, 5, 12, 72), white); ring.add(rm);
  for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 56, 8), grey); const a = i / 6 * TAU; sp.position.set(Math.cos(a) * 33, Math.sin(a) * 33, 0); sp.rotation.z = a - Math.PI / 2; ring.add(sp); }
  for (let i = 0; i < 24; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.85, 0.5) })); const a = i / 24 * TAU; w.position.set(Math.cos(a) * 62, Math.sin(a) * 62, 5.05); w.rotation.z = a; ring.add(w); }
  /* rows of lit windows down the core and round the hub */
  const win = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.86, 0.55) });
  for (let i = 0; i < 9; i++) for (let k = 0; k < 8; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.2), win), a = k / 8 * TAU; w.position.set(Math.cos(a) * 9.05, Math.sin(a) * 9.05, -30 + i * 7); w.rotation.set(0, Math.PI / 2, 0); w.lookAt(Math.cos(a) * 20, Math.sin(a) * 20, w.position.z); G.add(w); }
  /* the solar wings on a truss */
  add(new THREE.BoxGeometry(150, 2.2, 2.2), dark, 0, 0, -30);
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const p = add(new THREE.PlaneGeometry(26, 54), panel, s * (95 + k * 30), 0, -30, -Math.PI / 2); p.rotation.y = 0; }
  /* the docking port: a ring of green lights and a line of approach lights that run in towards it */
  const port = Orbit.portRing = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.8, 10, 32), Orbit.std(0x30343c, 0.4, 0.6, 0x0a3a14)); port.position.set(0, 0, 47.5); G.add(port);
  Orbit.portLights = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Orbit.glowTex(80, 255, 120), blending: THREE.AdditiveBlending, depthWrite: false })); const a = i / 12 * TAU; s.position.set(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 48.4); s.scale.setScalar(2.4); G.add(s); Orbit.portLights.push(s); }
  Orbit.guide = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Orbit.glowTex(80, 255, 120), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(0, -9, 60 + i * 14); s.scale.setScalar(3); G.add(s); Orbit.guide.push(s); }
  Orbit.nav = []; for (const [x, y, z, c] of [[-170, 0, -30, [255, 60, 60]], [170, 0, -30, [60, 255, 90]], [0, 18, -38, [255, 255, 255]]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Orbit.glowTex(c[0], c[1], c[2]), blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(6); G.add(s); Orbit.nav.push(s); }
  Orbit.scene.add(G);
};
Orbit.buildSats = function () {
  Orbit.sats = []; const foil = Orbit.std(0xd9a23a, 0.25, 1.0), white = Orbit.std(0xe0e2e8, 0.5, 0.2), panel = new THREE.MeshStandardMaterial({ map: Orbit.panelTex(), roughness: 0.3, metalness: 0.5, emissive: lc(0x0a1430), side: THREE.DoubleSide });
  for (let i = 0; i < 10; i++) { const G = new THREE.Group(), s = 0.8 + Math.random() * 0.8; G.add(new THREE.Mesh(new THREE.BoxGeometry(3, 3, 4), i % 2 ? foil : white));
    for (const side of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 3), panel); p.position.x = side * 7; G.add(p); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 6), white); arm.rotation.z = Math.PI / 2; arm.position.x = side * 2.3; G.add(arm); }
    const dish = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 8, 0, TAU, 0, 1.0), white); dish.material = Orbit.std(0xf0f0f0, 0.4, 0.3); dish.material.side = THREE.DoubleSide; dish.position.z = 3; dish.rotation.x = -Math.PI / 2; G.add(dish);
    const blink = new THREE.Sprite(new THREE.SpriteMaterial({ map: Orbit.glowTex(255, 70, 60), blending: THREE.AdditiveBlending, depthWrite: false })); blink.position.y = 2.2; blink.scale.setScalar(2.5); G.add(blink);
    G.scale.setScalar(s); Orbit.scene.add(G); Orbit.sats.push({ g: G, blink, v: new THREE.Vector3((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 16), spin: new THREE.Vector3((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2), r: 9 * s, ph: Math.random() * 6 }); }
};
Orbit.buildJunk = function () {
  Orbit.junk = []; const geos = [new THREE.BoxGeometry(1.6, 0.9, 2.4), new THREE.CylinderGeometry(0.7, 0.9, 2.6, 8), new THREE.TetrahedronGeometry(1.4), new THREE.BoxGeometry(3.2, 0.2, 1.8), new THREE.TorusGeometry(1.1, 0.3, 6, 12)];
  const mats = [Orbit.std(0x8c8f96, 0.6, 0.7), Orbit.std(0x5c5f66, 0.7, 0.6), Orbit.std(0xb08a50, 0.4, 0.8), Orbit.std(0xd8d8dc, 0.6, 0.2)];
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(geos[i % geos.length], mats[(i * 7) % mats.length]); m.scale.setScalar(0.8 + Math.random() * 1.6); Orbit.scene.add(m);
    Orbit.junk.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 10), spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.6), r: 2.2 * m.scale.x, dead: false }); }
};
/* where things start round you: the station ahead along your heading, satellites and junk scattered round the route */
Orbit.place = function () {
  const fx = Math.sin(Orbit.yaw), fz = Math.cos(Orbit.yaw), R = (a, b) => a + Math.random() * (b - a);
  const st = Orbit.station; st.position.set(fx * 900 + fz * 170, 110, fz * 900 - fx * 170); st.rotation.set(0, Orbit.yaw + Math.PI, 0); st.updateMatrixWorld(true);
  for (const S of Orbit.sats) { const a = R(-1.2, 1.2) + Orbit.yaw, d = R(250, 1800); S.g.position.set(Math.sin(a) * d, R(-200, 260), Math.cos(a) * d); }
  for (const J of Orbit.junk) { const a = R(-1.4, 1.4) + Orbit.yaw, d = R(120, 1500); J.m.position.set(Math.sin(a) * d, R(-160, 200), Math.cos(a) * d); J.dead = false; J.m.visible = true; }
  /* the planet's centre: the islands' middle is straight below the point (−x0, −z0) of this local frame */
  Orbit.C = new THREE.Vector3(-Orbit.x0, -Orbit.H0 - Orbit.R, -Orbit.z0); for (const m of [Orbit.planet, Orbit.clouds, Orbit.air]) m.position.copy(Orbit.C); Orbit.uni.uC.value.copy(Orbit.C);
};

/* ---------- going up ---------- */
Orbit.can = () => AF.mine() && AF.fly && !Foot.on && !Fly.on && !Boat.on && App.mode === 'play' && AF.free() && !(typeof Net !== 'undefined' && Net.on);
Orbit.enter = function () {
  if (Orbit.on || !Orbit.can()) return; if (!Orbit.scene) Orbit.build(); const c = car;
  Orbit.on = true; App.mode = 'space'; Orbit.x0 = c.x; Orbit.z0 = c.z; Orbit.yaw = c.yaw; Orbit.pitch = 0.15; Orbit.roll = 0; Orbit.p = new THREE.Vector3(0, 0, 0);
  Orbit.v = new THREE.Vector3(Math.sin(c.yaw), 0.05, Math.cos(c.yaw)).multiplyScalar(Math.max(90, AF.spd)); Orbit.docked = false; Orbit.reT = 0; Orbit.paused = false; Orbit.dockedPaid = false; Orbit.salv = 0;
  Orbit.place(); const b = car.body; Orbit.home = b.parent; Orbit.scene.add(b); Orbit.flames(true); Orbit.glow(0);
  Orbit.far0 = camera.far; Orbit.near0 = camera.near; camera.far = 60000; camera.near = 0.5; camera.updateProjectionMatrix(); Orbit.camP = null;
  document.body.classList.add('orbit'); Orbit.ui(true); Orbit.flash(); const S = Orbit.S(); S.trips++; writeSave();
  UI.toast('🚀 ORBIT · 6 km up · the station is dead ahead · dive at the planet to go home', 'good'); if (Snd.ok) AF.servo(200, 900, 0.8);
};
Orbit.S = () => save.orbit || (save.orbit = { trips: 0, docks: 0, salvage: 0 });
/* ---------- coming home ---------- */
Orbit.exit = function () {
  if (!Orbit.on) return; const c = car, b = car.body; Orbit.on = false; App.mode = 'play';
  if (Orbit.home) Orbit.home.add(b); Orbit.flames(false);
  let x = Orbit.x0 + Orbit.p.x, z = Orbit.z0 + Orbit.p.z; const d = Math.hypot(x, z), lim = WORLD_R * 0.85; if (d > lim) { x *= lim / d; z *= lim / d; }
  c.x = x; c.z = z; c.y = 1950; c.yaw = Orbit.yaw; AF.fly = true; AF.mode = 'fly'; AF.k = 1; AF.spd = clamp(Orbit.v.length(), 60, AFC.BOOST); AF.fp = clamp(Orbit.pitch, AFC.DIVE, 0.2); AF.vv = 0; AF.bank = 0; c.pitch = AF.fp * 0.85; c.roll = 0;
  c.vx = Math.sin(c.yaw) * AF.spd; c.vz = Math.cos(c.yaw) * AF.spd; c.vy = Math.sin(AF.fp) * AF.spd; Orbit.reT = 3.0;
  camera.far = Orbit.far0 || 5000; camera.near = Orbit.near0 || 0.1; camera.updateProjectionMatrix(); document.body.classList.remove('orbit'); Orbit.ui(false); Orbit.haze = 1; Orbit.hazeEl && (Orbit.hazeEl.style.opacity = 1);
  for (const B of Orbit.bolts) Orbit.scene.remove(B.m); Orbit.bolts.length = 0; for (const B of Orbit.bits) Orbit.scene.remove(B.m); Orbit.bits.length = 0;
  if (typeof loadAround === 'function') loadAround(c.x, c.z, 30);
  UI.toast('Re-entry · back over the island', 'info'); writeSave();
};
/* the flames out of the three nozzles, and the re-entry glow round the ship */
Orbit.flames = function (on) {
  const b = car.body; if (!Orbit.fl) { Orbit.fl = []; for (const [x, y] of [[-0.55, 1.52], [0.55, 1.52], [0, 1.75]]) { const s = new THREE.Sprite(Orbit.flameMat); s.position.set(x, y, -2.9); s.scale.setScalar(1.4); Orbit.fl.push(s); } }
  for (const s of Orbit.fl) { if (on) b.add(s); else if (s.parent) s.parent.remove(s); }
};
Orbit.glow = function (k) {
  const b = car.body; if (!Orbit.gl) { Orbit.gl = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform float uK;uniform float uT;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){float f=pow(1.0-abs(dot(vN,vV)),1.5);float front=smoothstep(-1.0,1.0,vP.z);float fl=0.75+0.25*sin(uT*40.0+vP.z*9.0+vP.x*5.0);vec3 c=mix(vec3(1.0,0.25,0.05),vec3(1.0,0.85,0.5),front);gl_FragColor=vec4(c*f*uK*fl*(0.5+front),1.0);}' }));
    Orbit.gl.scale.set(3.4, 2.6, 7.5); Orbit.gl.position.set(0, 1.1, -2.2); Orbit.gl.frustumCulled = false; Orbit.gl.renderOrder = 12; }
  if (k > 0.01) { if (Orbit.gl.parent !== b) b.add(Orbit.gl); Orbit.gl.material.uniforms.uK.value = k; Orbit.gl.material.uniforms.uT.value = App.time; } else if (Orbit.gl.parent) Orbit.gl.parent.remove(Orbit.gl);
};
/* ---------- the climb, every frame in the ordinary world: the sky darkens towards black, and at 2,000 m you are out ---------- */
Orbit.tick = function (dt) {
  if (!Orbit.hazeEl) { Orbit.hazeEl = document.createElement('div'); Orbit.hazeEl.id = 'orbHaze'; Orbit.hazeEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;background:linear-gradient(180deg,#000006 0%,rgba(4,8,30,.85) 45%,rgba(20,40,90,.25) 80%,rgba(0,0,0,0) 100%)'; document.body.appendChild(Orbit.hazeEl); }
  const c = car, up = AF.mine() && AF.fly && !Foot.on && App.mode === 'play', want = up ? clamp((c.y - 1100) / (Orbit.ENTER - 1100), 0, 1) * 0.92 : 0;
  Orbit.haze += (want - Orbit.haze) * Math.min(1, dt * (want > Orbit.haze ? 3 : 0.8)); Orbit.hazeEl.style.opacity = Orbit.haze.toFixed(3);
  if (up && c.y > 1500 && c.vy > 0 && (Orbit.hintT || 0) < App.time) { Orbit.hintT = App.time + 12; UI.toast('The sky is going dark · keep climbing (Space) to reach space', 'info'); }
  if (up && c.y >= Orbit.ENTER && c.vy > 0) Orbit.enter();
  if (Orbit.reT > 0) { Orbit.reT -= dt; Orbit.glow(clamp(Orbit.reT / 2, 0, 1)); }
};

/* ---------- every frame in orbit ---------- */
Orbit.frame = function (dt) {
  dt = Math.min(dt, 0.05); const K = Keys;
  if (!Orbit.paused) {
    App.time += dt; let th = (K.KeyW || K.ArrowUp) ? 1 : 0, br = (K.KeyS || K.ArrowDown) ? 1 : 0, st = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0) + TouchIn.l - TouchIn.r, pu = (K.Space ? 1 : 0) - ((K.KeyZ || K.ControlLeft) ? 1 : 0);
    th = Math.max(th, TouchIn.gas); br = Math.max(br, TouchIn.brk); pu += TouchIn.hand; st = clamp(st, -1, 1); const boost = !!(K.ShiftLeft || K.ShiftRight || TouchIn.nit);
    if (Orbit.docked) { if (th || br) Orbit.undock(); }
    else {
      Orbit.yaw += st * 1.1 * dt; Orbit.pitch = clamp(Orbit.pitch + pu * 0.9 * dt, -1.45, 1.45); Orbit.roll += (-st * 0.45 - Orbit.roll) * Math.min(1, dt * 3);
      const cp = Math.cos(Orbit.pitch), f = _obV.set(Math.sin(Orbit.yaw) * cp, Math.sin(Orbit.pitch), Math.cos(Orbit.yaw) * cp);
      const acc = th ? (boost ? 70 : 38) : 0; Orbit.v.addScaledVector(f, acc * dt); if (br) Orbit.v.multiplyScalar(Math.max(0, 1 - 1.6 * dt));
      /* a touch of steering grip, so it goes where it points (arcade, not Newton) */
      const sp = Orbit.v.length(); if (sp > 1) { _obW.copy(f).multiplyScalar(sp); Orbit.v.lerp(_obW, Math.min(1, dt * 1.2)); }
      const vmax = boost ? 420 : 260; if (Orbit.v.length() > vmax) Orbit.v.multiplyScalar(1 - Math.min(1, dt * 1.5) * 0.5);
      Orbit.p.addScaledVector(Orbit.v, dt);
      /* don't drift off for ever */
      const hd = Math.hypot(Orbit.p.x, Orbit.p.z); if (hd > Orbit.LIM) { Orbit.p.x *= Orbit.LIM / hd; Orbit.p.z *= Orbit.LIM / hd; if ((Orbit.edgeT || 0) < App.time) { Orbit.edgeT = App.time + 5; UI.toast('Too far from home · turn back towards the islands', 'info'); } }
      if (Orbit.p.y > 5000) { Orbit.p.y = 5000; Orbit.v.y = Math.min(0, Orbit.v.y); }
    }
    if (Snd.ok) Snd.loopSet('afjet', 60 + Orbit.v.length() * 0.5, 0.03 + (th ? 0.04 : 0), 'sawtooth', 400 + Orbit.v.length() * 6);
    Orbit.world(dt); Orbit.stepBolts(dt);
    /* the height above the planet: low enough and the air starts to burn; lower and you are home */
    const alt = _obW.copy(Orbit.p).sub(Orbit.C).length() - Orbit.R; Orbit.alt = alt;
    const burn = clamp((Orbit.BACK - alt) / (Orbit.BACK - Orbit.OUT), 0, 1); Orbit.burn = burn; Orbit.glow(burn * 1.2);
    if (burn > 0 && !Orbit.burnSaid) { Orbit.burnSaid = true; UI.toast('🔥 RE-ENTRY · hold the dive', 'bad'); } if (burn === 0) Orbit.burnSaid = false;
    if (alt <= Orbit.OUT) { Orbit.exit(); return; }
  }
  /* the ship and its flames */
  const b = car.body; b.position.copy(Orbit.p); b.rotation.set(-Orbit.pitch, Orbit.yaw, Orbit.roll, 'YXZ');
  const thr = !Orbit.docked && (Keys.KeyW || Keys.ArrowUp || TouchIn.gas) ? 1 : 0.25; for (const s of Orbit.fl) s.scale.setScalar((1.0 + thr * 1.6) * (0.85 + Math.random() * 0.3));
  Orbit.cam(dt); Orbit.hud();
  Orbit.uni.uT.value = App.time; Orbit.stars.position.copy(camera.position); Orbit.sunSprite.position.copy(camera.position).addScaledVector(Orbit.sunDir, 40000);
  Orbit.sun.position.copy(Orbit.p).addScaledVector(Orbit.sunDir, 200); Orbit.sun.target.position.copy(Orbit.p);
  renderer.setRenderTarget(null); renderer.toneMappingExposure = 1.0; renderer.render(Orbit.scene, camera);
};
Orbit.cam = function (dt) {
  const cp = Math.cos(Orbit.pitch), f = _obV.set(Math.sin(Orbit.yaw) * cp, Math.sin(Orbit.pitch), Math.cos(Orbit.yaw) * cp);
  const tx = Orbit.p.x - f.x * 17, ty = Orbit.p.y - f.y * 17 + 5, tz = Orbit.p.z - f.z * 17;
  if (!Orbit.camP) Orbit.camP = new THREE.Vector3(tx, ty, tz); const k = Math.min(1, dt * 5); Orbit.camP.x += (tx - Orbit.camP.x) * k; Orbit.camP.y += (ty - Orbit.camP.y) * k; Orbit.camP.z += (tz - Orbit.camP.z) * k;
  camera.position.copy(Orbit.camP); camera.up.set(0, 1, 0); camera.lookAt(Orbit.p.x + f.x * 20, Orbit.p.y + f.y * 20 + 2, Orbit.p.z + f.z * 20);
  if (Orbit.burn > 0) { camera.position.x += (Math.random() - 0.5) * Orbit.burn * 0.4; camera.position.y += (Math.random() - 0.5) * Orbit.burn * 0.4; }
  if (camera.fov !== (save.set.fov || 76)) { camera.fov = save.set.fov || 76; camera.updateProjectionMatrix(); }
};
/* ---------- the things up here ---------- */
Orbit.portAt = function (out) { return out.set(0, 0, 48).applyMatrix4(Orbit.station.matrixWorld); };
Orbit.world = function (dt) {
  const t = App.time, P = Orbit.p; Orbit.ring.rotation.z += dt * 0.12; Orbit.station.updateMatrixWorld(true);
  for (let i = 0; i < Orbit.guide.length; i++) { const on = ((t * 6 - (Orbit.guide.length - i)) % Orbit.guide.length + Orbit.guide.length) % Orbit.guide.length < 1.5; Orbit.guide[i].material.opacity = on ? 1 : 0.15; }
  for (const s of Orbit.portLights) s.scale.setScalar(2.2 + Math.sin(t * 5) * 0.6); Orbit.nav.forEach((s, i) => { s.visible = Math.sin(t * 3 + i * 2) > 0.2; });
  for (const S of Orbit.sats) { S.g.position.addScaledVector(S.v, dt); S.g.rotation.x += S.spin.x * dt; S.g.rotation.y += S.spin.y * dt; S.g.rotation.z += S.spin.z * dt; S.blink.visible = Math.sin(t * 4 + S.ph) > 0.6; Orbit.bump(S.g.position, S.r, S.v, 'sat'); }
  for (const J of Orbit.junk) { if (J.dead) continue; J.m.position.addScaledVector(J.v, dt); J.m.rotation.x += J.spin.x * dt; J.m.rotation.y += J.spin.y * dt; J.m.rotation.z += J.spin.z * dt; Orbit.bump(J.m.position, J.r, J.v, 'junk'); }
  for (let i = Orbit.bits.length - 1; i >= 0; i--) { const B = Orbit.bits[i]; B.t -= dt; B.m.position.addScaledVector(B.v, dt); B.m.rotation.x += dt * 4; B.m.rotation.y += dt * 3; if (B.spark) B.m.material.opacity = Math.max(0, B.t / B.t0); if (B.t <= 0) { Orbit.scene.remove(B.m); Orbit.bits.splice(i, 1); } }
  /* the station: its hull pushes you off; its port docks you if you come in slowly */
  if (!Orbit.docked) { const port = Orbit.portAt(_obW), d = port.distanceTo(P), sp = Orbit.v.length(); Orbit.portD = d;
    if (d < 9) { if (sp < 14) Orbit.dock(); else if ((Orbit.fastT || 0) < t) { Orbit.fastT = t + 3; UI.toast('Too fast to dock · under 14 m/s', 'bad'); } }
    const lp = _obV.copy(P); Orbit.station.worldToLocal(lp); const inCore = Math.hypot(lp.x, lp.y) < 13 && lp.z > -52 && lp.z < 46, inRing = Math.abs(Math.hypot(lp.x, lp.y) - 62) < 8 && Math.abs(lp.z + 4) < 8, inWing = Math.abs(lp.x) < 172 && Math.abs(lp.z + 30) < 28 && Math.abs(lp.y) < 3;
    if ((inCore || inRing || inWing) && d > 9) { Orbit.v.multiplyScalar(-0.4); Orbit.p.addScaledVector(Orbit.v, dt * 3); Orbit.hurt(Math.min(60, sp * 0.5), P); } }
};
/* something drifting into you (or you into it): both bounce, the force field takes it */
Orbit.bump = function (q, r, v, kind) {
  const P = Orbit.p, dx = P.x - q.x, dy = P.y - q.y, dz = P.z - q.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), rr = r + 3.5; if (d >= rr || d < 1e-3) return;
  const nx = dx / d, ny = dy / d, nz = dz / d, rv = (Orbit.v.x - v.x) * nx + (Orbit.v.y - v.y) * ny + (Orbit.v.z - v.z) * nz; P.x = q.x + nx * rr; P.y = q.y + ny * rr; P.z = q.z + nz * rr;
  if (rv < 0) { Orbit.v.x -= 1.5 * rv * nx; Orbit.v.y -= 1.5 * rv * ny; Orbit.v.z -= 1.5 * rv * nz; v.x += rv * nx * 0.6; v.y += rv * ny * 0.6; v.z += rv * nz * 0.6; if (-rv > 6) Orbit.hurt(Math.min(50, -rv * (kind === 'sat' ? 0.7 : 0.4)), q); }
};
Orbit.hurt = function (dmg, at) { if ((Orbit.hurtT || 0) > App.time) return; Orbit.hurtT = App.time + 0.4; Orbit.hits = (Orbit.hits || 0) + 1; if (AF.shOn) AF.damage(dmg, at ? at.clone() : null); if (Snd.ok) AF.clank(0.7, 0.6); Orbit.sparks(at || Orbit.p, 10); };
Orbit.sparks = function (at, n) { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(Orbit.sparkMat.clone()); s.material.transparent = true; s.position.copy(at); s.scale.setScalar(1.2 + Math.random()); Orbit.scene.add(s); Orbit.bits.push({ m: s, v: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(30), t: 0.6, t0: 0.6, spark: true }); } };
/* ---------- the station ---------- */
Orbit.dock = function () {
  Orbit.docked = true; Orbit.v.set(0, 0, 0); Orbit.station.updateMatrixWorld(true); Orbit.p.copy(_obV.set(0, 0, 53).applyMatrix4(Orbit.station.matrixWorld));
  Orbit.yaw = Orbit.station.rotation.y + Math.PI; Orbit.pitch = 0; Orbit.roll = 0; const S = Orbit.S(); S.docks++; if (AF.mat) { AF.sh = AFC.SH; AF.shOn = true; }
  let pay = 0; if (!Orbit.dockedPaid) { pay = S.docks === 1 ? 5000 : 750; Orbit.dockedPaid = true; save.money += pay; }
  UI.toast(pay ? '🛰 DOCKED · ' + (S.docks === 1 ? 'first visit to the station · ' : 'supply run · ') + '+$' + pay.toLocaleString() + ' · force field recharged · E boards the station · W undocks' : '🛰 DOCKED · force field recharged · E boards the station · W undocks', 'good');
  if (Snd.ok) { AF.clank(1.2, 0.9); AF.servo(500, 300, 0.4); } writeSave();
};
Orbit.undock = function () { Orbit.docked = false; const cp = Math.cos(Orbit.pitch); Orbit.v.set(Math.sin(Orbit.yaw) * cp, 0, Math.cos(Orbit.yaw) * cp).multiplyScalar(-14); Orbit.yaw += Math.PI; Orbit.p.addScaledVector(Orbit.v, 0.5); Orbit.v.multiplyScalar(-1); UI.toast('Undocked', 'info'); };
/* ---------- the turret: bolts break junk up for salvage; satellites and the station just spark ---------- */
Orbit.fire = function () {
  if (!Orbit.on || Orbit.docked || Orbit.paused || (Orbit.fireT || 0) > App.time) return; Orbit.fireT = App.time + 0.14; Orbit.shots = (Orbit.shots || 0) + 1;
  const cp = Math.cos(Orbit.pitch), f = new THREE.Vector3(Math.sin(Orbit.yaw) * cp, Math.sin(Orbit.pitch), Math.cos(Orbit.yaw) * cp);
  /* a little aim help: the nearest junk within a narrow cone */
  let best = null, bd = 0.97; for (const J of Orbit.junk) { if (J.dead) continue; _obV.copy(J.m.position).sub(Orbit.p); const d = _obV.length(); if (d > 700) continue; const c = _obV.dot(f) / d; if (c > bd) { bd = c; best = J; } }
  if (best) f.copy(best.m.position).sub(Orbit.p).normalize();
  const m = new THREE.Mesh(Orbit.boltGeo, Orbit.boltMat); m.position.copy(Orbit.p).addScaledVector(f, 4); m.lookAt(_obV.copy(m.position).add(f)); Orbit.scene.add(m);
  Orbit.bolts.push({ m, v: f.multiplyScalar(650).add(Orbit.v), t: 1.4 }); if (Snd.ok) AF.servo(1400, 500, 0.08);
};
Orbit.stepBolts = function (dt) {
  for (let i = Orbit.bolts.length - 1; i >= 0; i--) { const B = Orbit.bolts[i]; B.t -= dt; const p0 = _obW.copy(B.m.position); B.m.position.addScaledVector(B.v, dt); let hit = false;
    for (const J of Orbit.junk) { if (J.dead) continue; if (Orbit.segHit(p0, B.m.position, J.m.position, J.r + 1)) { Orbit.breakJunk(J); hit = true; break; } }
    if (!hit) for (const S of Orbit.sats) if (Orbit.segHit(p0, B.m.position, S.g.position, S.r)) { Orbit.sparks(S.g.position, 8); S.spin.multiplyScalar(1.6).addScalar(0.3); hit = true; break; }
    if (hit || B.t <= 0) { Orbit.scene.remove(B.m); Orbit.bolts.splice(i, 1); } }
};
Orbit.segHit = function (a, b, c, r) { const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, l2 = abx * abx + aby * aby + abz * abz || 1; let t = ((c.x - a.x) * abx + (c.y - a.y) * aby + (c.z - a.z) * abz) / l2; t = clamp(t, 0, 1); const x = a.x + abx * t - c.x, y = a.y + aby * t - c.y, z = a.z + abz * t - c.z; return x * x + y * y + z * z < r * r; };
Orbit.breakJunk = function (J) {
  J.dead = true; J.m.visible = false; Orbit.sparks(J.m.position, 12);
  for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(Orbit.bitGeo, J.m.material); m.position.copy(J.m.position); m.scale.setScalar(0.5 + Math.random() * J.m.scale.x * 0.5); Orbit.scene.add(m); Orbit.bits.push({ m, v: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(26).add(J.v), t: 2.5 + Math.random() }); }
  const S = Orbit.S(); S.salvage++; Orbit.salv++; save.money += 40; if (Snd.ok) { const t = Snd.ctx.currentTime; Snd.noiseHit(t, 0.3, 0.35, 300, 3000, Snd.sfx); }
  if ((Orbit.salvT || 0) < App.time) { Orbit.salvT = App.time + 2; UI.toast('Salvage +$40 · ' + Orbit.salv + ' pieces this trip', 'good'); }
};
/* ---------- keys and the HUD ---------- */
Orbit.key = function (code) {
  if (code === 'KeyE' && Orbit.docked) { Sta.enter(); return; }
  if (code === 'KeyB' || code === 'KeyF') { Orbit.fire(); return; }
  if (code === 'Escape' || code === 'KeyP') { Orbit.paused = !Orbit.paused; UI.toast(Orbit.paused ? 'Paused · Esc to carry on' : 'Carrying on', 'info'); return; }
  if (/^(?:Digit|Numpad)[0-9]$/.test(code) || /^Key[HNJX]$/.test(code)) { UI.toast('No changing shape in space · dive at the planet to go home', 'info'); return; }
};
Orbit.ui = function (on) {
  if (!Orbit.el) {
    const st = document.createElement('style'); st.textContent = '#orb{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:30;min-width:280px;background:rgba(4,6,20,.62);border:1px solid rgba(150,170,255,.28);border-radius:12px;padding:6px 16px;color:#e6ecff;font:600 14px Rajdhani,system-ui,sans-serif;text-align:center;pointer-events:none;letter-spacing:.04em}#orb small{display:block;color:#a9b6e8;font-weight:500;letter-spacing:0}#orbMk{position:fixed;z-index:30;pointer-events:none;transform:translate(-50%,-50%);color:#7dffa0;font:700 12px Rajdhani,system-ui,sans-serif;text-align:center;text-shadow:0 0 6px #000}#orbMk i{display:block;width:14px;height:14px;margin:0 auto 2px;border:2px solid #7dffa0;transform:rotate(45deg)}body.orbit #hud,body.orbit #phBtn{display:none!important}';
    document.head.appendChild(st); Orbit.el = document.createElement('div'); Orbit.el.id = 'orb'; document.body.appendChild(Orbit.el); Orbit.mk = document.createElement('div'); Orbit.mk.id = 'orbMk'; document.body.appendChild(Orbit.mk);
    renderer.domElement.addEventListener('mousedown', (e) => { if (e.button === 0 && App.mode === 'space') Orbit.fire(); });
  }
  Orbit.el.hidden = !on; Orbit.mk.hidden = !on;
};
Orbit.hud = function () {
  if (!Orbit.el) return; const sp = Orbit.v.length(), alt = Math.max(0, Orbit.alt || Orbit.H0);
  const hint = Orbit.docked ? 'Docked at the station · E to board it · W to undock' : Orbit.burn > 0 ? 'Re-entry · keep diving' : Orbit.portD < 300 ? 'Line up on the green lights · come in under 14 m/s' : 'W thrust · A/D turn · Space/Z nose up/down · B fire · dive at the planet to go home';
  Orbit.el.innerHTML = 'ORBIT · ' + Math.round(alt).toLocaleString() + ' m · ' + Math.round(sp * 3.6) + ' km/h' + (AF.shOn ? ' · FIELD ' + Math.round(AF.sh / AFC.SH * 100) + '%' : '') + '<small>' + hint + '</small>';
  /* the marker on the docking port */
  const p = Orbit.portAt(_obW); const d = p.distanceTo(Orbit.p); p.project(camera); const on = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 && !Orbit.docked;
  Orbit.mk.hidden = !on; if (on) { Orbit.mk.style.left = ((p.x + 1) / 2 * innerWidth).toFixed(0) + 'px'; Orbit.mk.style.top = ((1 - p.y) / 2 * innerHeight).toFixed(0) + 'px'; Orbit.mk.innerHTML = '<i></i>DOCK ' + Math.round(d) + ' m'; }
};
Orbit.flash = function () { const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;background:#fff;opacity:.9;transition:opacity 1.2s'; document.body.appendChild(f); requestAnimationFrame(() => { f.style.opacity = 0; }); setTimeout(() => f.remove(), 1400); };
