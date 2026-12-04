/* ================= THE COLOSSEUM =================
   A full city block of Fairhaven holds an amphitheatre: three tiers of arches round an oval, an attic with the masts for the awning, banners and
   braziers at the gate. Walk in and you stand on the sand of the arena (an interior, 08_int_core.js): an oval floor inside a marble podium wall,
   seventeen rows of seats in three bands rising to a colonnade, the emperor's box under a purple canopy, sails of the awning overhead, braziers
   round the wall, and some two thousand spectators who sit, stand, wave and roar with the fight (instanced bodies baked in two poses from the
   game's own Humans, blended on the GPU).
   At the lanista's table you choose your weapon (fists, gladius, sword and shield, axe, spear, warhammer) and what you face: five gladiators,
   each with their own weapon, armour and way of fighting, or a lion, a bear or a bull. The fight uses the combat engine (07_combat.js): light
   combos, heavies, kicks, blocks with a parry window, dodges with invulnerable frames, stamina, poise and staggers, knockback, hit-stop, slow
   motion on the knockout and a ragdoll for whoever goes down. The crowd's excitement rises with every clean hit, combo, parry and dodge and pays
   out with the purse. */
const COLO = { TI: 6, BI: 4, BJ: 1, A: 23, B: 16.5, GATE: 2.6 };
const Colo = { on: false, phase: null, P: null, E: null, foe: null, wpn: 'sword', pick: 'tiro', t: 0, ts: 1, tsT: 0, shake: 0, hype: 0.25, combo: 0, comboT: 0, msg: '', msgT: 0, cam: null, look: null,
  fx: [], crowd: [], snd: null, ref: null, K: null, mouse: null, hold: {}, hits: 0, res: null };
function coloSave() { const s = save.colo || (save.colo = { wins: {}, fights: 0, won: 0, fame: 0, earned: 0, best: 0 }); s.wins = s.wins || {}; return s; }

/* ---------- who you can fight ---------- */
const CO_FOES = [
  { id: 'tiro', name: 'Tiro', title: 'the Novice', kind: 'human', wpn: 'fists', hp: 80, power: 0.8, speed: 0.92, prize: 250, stars: 1, ai: { agg: 0.35, block: 0.15, dodge: 0.1, heavy: 0.15, react: 0.45 }, look: { skin: 0xd8a882, hair: 0x3a2a1a, hst: 'short' }, arm: { belt: 1 }, desc: 'A first-season recruit. Brave, slow and wide open.' },
  { id: 'brutus', name: 'Brutus', title: 'the Brute', kind: 'human', wpn: 'hammer', hp: 150, power: 1.0, speed: 0.85, prize: 700, stars: 2, stout: 1.22, s: 1.06, ai: { agg: 0.55, block: 0.1, dodge: 0.05, heavy: 0.45, react: 0.35 }, look: { skin: 0xb07850, hair: 0x1a1410, hst: 'buzz', beard: 1 }, arm: { helm: 'bronze', visor: 1, belt: 1, greaves: 1 }, desc: 'Huge and patient. Every swing of that hammer can end it; make him miss.' },
  { id: 'livia', name: 'Livia', title: 'the Swift', kind: 'human', fem: 1, wpn: 'sword', hp: 95, power: 0.95, speed: 1.15, prize: 1000, stars: 3, ai: { agg: 0.7, block: 0.25, dodge: 0.45, heavy: 0.2, react: 0.75 }, look: { skin: 0xe0b08a, hair: 0x8a3a1a, hst: 'pony' }, arm: { manica: 1, belt: 'gold', greaves: 1 }, desc: 'Fast feet and a faster sword. She dodges what she cannot block.' },
  { id: 'cassius', name: 'Cassius', title: 'the Spear', kind: 'human', wpn: 'spear', hp: 115, power: 1.0, speed: 1.0, prize: 1400, stars: 3, ai: { agg: 0.5, block: 0.3, dodge: 0.25, heavy: 0.3, react: 0.65, keep: 1 }, look: { skin: 0x8a5a3a, hair: 0x0e0c0a, hst: 'short', beard: 1 }, arm: { helm: 'bronze', belt: 1, greaves: 1, manica: 1 }, desc: 'Keeps you at the point of a spear three metres long. Get inside it.' },
  { id: 'ferox', name: 'Ferox', title: 'Champion of the Island', kind: 'human', wpn: 'shield', hp: 170, power: 1.15, speed: 1.05, prize: 3000, stars: 5, s: 1.04, ai: { agg: 0.65, block: 0.6, dodge: 0.25, heavy: 0.35, react: 0.9 }, look: { skin: 0xc8906a, hair: 0x2a1a10, hst: 'short', beard: 1 }, arm: { helm: 'gold', visor: 1, manica: 1, belt: 'gold', greaves: 1 }, desc: 'Undefeated in forty bouts. Reads every swing; the shield is a wall until you break it.' },
  { id: 'lion', name: 'The Lion', title: 'of the Southern Plains', kind: 'beast', beast: 'lion', hp: 130, power: 1, speed: 1, prize: 1600, stars: 4, desc: 'Circles, crouches and leaps. Dodge the pounce and punish the landing.' },
  { id: 'bear', name: 'The Bear', title: 'from the Frost Hills', kind: 'beast', beast: 'bear', hp: 190, power: 1, speed: 1, prize: 1800, stars: 4, desc: 'Slow, enormous, relentless. When it rears up, get out of the way.' },
  { id: 'bull', name: 'The Bull', title: 'of Eastvale', kind: 'beast', beast: 'bull', hp: 160, power: 1, speed: 1, prize: 1300, stars: 3, desc: 'Charges in a straight line. Sidestep at the last moment and it hits the wall.' },
  { id: 'gaius', name: 'Gaius', title: 'the Brawler', kind: 'human', wpn: 'fists', hp: 110, power: 1.05, speed: 1.0, prize: 450, stars: 2, stout: 1.1, ai: { agg: 0.7, block: 0.15, dodge: 0.15, heavy: 0.35, react: 0.5 }, look: { skin: 0xc89070, hair: 0x5a3a20, hst: 'buzz', beard: 1 }, arm: { belt: 1 }, desc: 'A docker who fights for beer money. Throws haymakers all day and never blocks.' },
  { id: 'priscus', name: 'Priscus', title: 'the Wall', kind: 'human', wpn: 'shield', hp: 160, power: 0.9, speed: 0.85, prize: 1100, stars: 3, s: 1.05, ai: { agg: 0.3, block: 0.75, dodge: 0.05, heavy: 0.25, react: 0.6 }, look: { skin: 0xa8704a, hair: 0x1a1410, hst: 'short' }, arm: { helm: 'bronze', visor: 1, belt: 1, greaves: 1, manica: 1 }, desc: 'Hides behind his scutum and waits for you to tire. Break his guard with heavies.' },
  { id: 'vera', name: 'Vera', title: 'the Northern Axe', kind: 'human', fem: 1, wpn: 'axe', hp: 120, power: 1.1, speed: 1.0, prize: 1250, stars: 3, ai: { agg: 0.65, block: 0.2, dodge: 0.3, heavy: 0.4, react: 0.6 }, look: { skin: 0xf0c8a8, hair: 0xd8b060, hst: 'long' }, arm: { belt: 1, greaves: 1 }, desc: 'Came south on a trading ship and never left. Her spinning axe clears the sand around her.' },
  { id: 'lioness', name: 'The Lioness', title: 'of the Red Dunes', kind: 'beast', beast: 'lion', hp: 105, power: 0.9, speed: 1.15, prize: 1500, stars: 4, desc: 'Lighter than the lion and twice as eager. She pounces again before you are up.' },
  { id: 'nyx', name: 'Nyx', title: 'the Shadow', kind: 'human', fem: 1, wpn: 'sword', hp: 90, power: 1.0, speed: 1.28, prize: 1700, stars: 4, ai: { agg: 0.75, block: 0.2, dodge: 0.65, heavy: 0.15, react: 0.85 }, look: { skin: 0x7a4a30, hair: 0x0a0808, hst: 'bun' }, arm: { manica: 1, belt: 'gold' }, desc: 'Never where you swing. Fragile if you can catch her: wait for her attack, then punish it.' },
  { id: 'otho', name: 'Otho', title: 'the Hammer of Rome', kind: 'human', wpn: 'hammer', hp: 200, power: 1.25, speed: 0.8, prize: 2000, stars: 4, stout: 1.3, s: 1.1, ai: { agg: 0.5, block: 0.15, dodge: 0.05, heavy: 0.55, react: 0.4 }, look: { skin: 0xd8a080, hair: 0x2a2018, hst: 'bald', beard: 1 }, arm: { helm: 'bronze', belt: 'gold', greaves: 1, manica: 1 }, desc: 'Brutus\'s older brother, and bigger. Two hits from that hammer and you are done.' },
  { id: 'aurochs', name: 'The Black Aurochs', title: 'of the Old Forest', kind: 'beast', beast: 'bull', hp: 200, power: 1.2, speed: 1.1, prize: 2100, stars: 4, desc: 'The bull\'s wild ancestor: bigger, angrier, and it turns faster after a charge.' },
  { id: 'cavebear', name: 'The Cave Bear', title: 'of the Mountain', kind: 'beast', beast: 'bear', hp: 240, power: 1.2, speed: 1, prize: 2400, stars: 5, desc: 'Woken early and starving. It shrugs off blows that would floor a man.' },
  { id: 'flamma', name: 'Flamma', title: 'Four Times Freed', kind: 'human', wpn: 'axe', hp: 165, power: 1.2, speed: 1.1, prize: 2700, stars: 5, s: 1.03, ai: { agg: 0.7, block: 0.45, dodge: 0.3, heavy: 0.4, react: 0.9 }, look: { skin: 0x9a6040, hair: 0x1a1410, hst: 'short', beard: 1 }, arm: { helm: 'gold', manica: 1, belt: 'gold', greaves: 1 }, desc: 'Won his freedom four times and came back for the crowd every time. He reads every feint.' },
  { id: 'spartacus', name: 'Spartacus', title: 'the Unbroken', kind: 'human', wpn: 'spear', hp: 190, power: 1.2, speed: 1.12, prize: 4500, stars: 5, s: 1.05, ai: { agg: 0.7, block: 0.55, dodge: 0.35, heavy: 0.35, react: 0.95, keep: 1 }, look: { skin: 0xc08860, hair: 0x3a2412, hst: 'short', beard: 1 }, arm: { helm: 'bronze', visor: 1, manica: 1, belt: 'gold', greaves: 1 }, desc: 'The legend himself, the hardest fight on the island. Beat Ferox first, then come and try.' }
];
const CO_BY = {}; CO_FOES.forEach((f) => { CO_BY[f.id] = f; });

/* ---------- stone: travertine blocks, mapped in world space ---------- */
function coloStoneTex() {
  const S = 512, c = mkCanvas(S, S), g = c.getContext('2d'), r = mulberry32(753);
  g.fillStyle = '#ddd2bc'; g.fillRect(0, 0, S, S);
  const rows = 8, h = S / rows;
  for (let j = 0; j < rows; j++) {
    let x = -((j * 37) % 97); const y = j * h;
    while (x < S) { const w = 70 + r() * 90, v = 205 + r() * 30 | 0, t = r() * 10 | 0; g.fillStyle = `rgb(${v - t},${v - 8 - t},${v - 30 - t})`; g.fillRect(x + 2, y + 2, w - 4, h - 4);
      for (let k = 0; k < 28; k++) { const px = x + r() * w, py = y + r() * h, q = 150 + r() * 60 | 0; g.fillStyle = `rgba(${q},${q - 12},${q - 30},0.35)`; g.fillRect(px, py, 1 + r() * 5, 1 + r() * 1.5); }   /* travertine pits */
      if (r() < 0.3) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(60,50,35,0.18)'); gr.addColorStop(1, 'rgba(60,50,35,0)'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, w - 4, h - 4); }
      g.fillStyle = 'rgba(70,60,45,0.55)'; g.fillRect(x, y, 2, h); x += w; }
    g.fillStyle = 'rgba(70,60,45,0.6)'; g.fillRect(0, y, S, 2);
  }
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, gr = g.createLinearGradient(0, y, 0, y + 90); gr.addColorStop(0, 'rgba(40,34,26,0.16)'); gr.addColorStop(1, 'rgba(40,34,26,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 14, 90); }   /* rain streaks */
  return canvasTex(c);
}
/* vertex colours times the stone, sampled on whichever world plane a face is closest to */
function coloStoneMat() {
  if (MAT.coloStone) return MAT.coloStone;
  const tex = coloStoneTex(), m = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: 0.88, metalness: 0 });
  m.customProgramCacheKey = () => 'coloStone';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWp_; varying vec3 vWn_;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp_ = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn_ = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'varying vec3 vWp_; varying vec3 vWn_;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec3 tw_ = pow(abs(vWn_), vec3(5.0)); tw_ /= (tw_.x + tw_.y + tw_.z + 1e-4); vec3 p_ = vWp_ / 4.5;
      vec4 st_ = texture2D(map, p_.zy) * tw_.x + texture2D(map, p_.xz) * tw_.y + texture2D(map, p_.xy) * tw_.z;
      diffuseColor *= mapTexelToLinear(st_) * 1.15;`);
  };
  Env.mats.add(m); m.envMapIntensity = 0.2;
  return (MAT.coloStone = m);
}
/* a box (w, h, d) placed at (x, y, z) turned by yaw, into a GB with a colour */
const _coM = new THREE.Matrix4(), _coQ = new THREE.Quaternion(), _coP = new THREE.Vector3(), _coS = new THREE.Vector3(), _coE = new THREE.Euler(), _coC = new THREE.Color();
let _coBox = null, _coCyl = null;
function coBox(G, x, y, z, w, h, d, yaw, c, k) {
  coInit();
  _coQ.setFromEuler(_coE.set(0, yaw, 0)); _coM.compose(_coP.set(x, y + h / 2, z), _coQ, _coS.set(w, h, d)); G.geo(_coBox, _coM, _coC.setRGB(c[0] * (k || 1), c[1] * (k || 1), c[2] * (k || 1)), 0);
}
function coInit() { if (!_coBox) { _coBox = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); _coCyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1).toNonIndexed(); } }
function coCyl(G, x, y, z, r, h, c, k) { coInit(); _coM.compose(_coP.set(x, y + h / 2, z), _coQ.identity(), _coS.set(r, h, r)); G.geo(_coCyl, _coM, _coC.setRGB(c[0] * (k || 1), c[1] * (k || 1), c[2] * (k || 1)), 0); }
/* one bay of an arcade (an arch between two piers with half columns), built once per size and reused */
const _coArch = {};
function coArchGeo(w, h, open, depth) {
  const key = [w, h, open, depth].map((v) => v.toFixed(2)).join(','); if (_coArch[key]) return _coArch[key];
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  const ow = open / 2, sp = h * 0.62, hole = new THREE.Path(); hole.moveTo(-ow, 0); hole.lineTo(-ow, sp); hole.absarc(0, sp, ow, Math.PI, 0, true); hole.lineTo(ow, 0); hole.lineTo(-ow, 0); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return (_coArch[key] = g.toNonIndexed());
}

/* ---------- the building in Fairhaven ---------- */
Colo.isTown = function (T) { return towns.indexOf(T) === COLO.TI; };
Colo.block = function (T, i, j) { return Colo.isTown(T) && i === COLO.BI && j === COLO.BJ; };
Colo.lot = function (T, i, j) { return Colo.block(T, i, j); };
Colo.centre = function (T) { return [T.x0 + COLO.BI * T.cell + T.cell / 2, T.z0 + COLO.BJ * T.cell + T.cell / 2]; };
Colo.site = function (T) { const [x, z] = Colo.centre(T); return { kind: 'colosseum', name: 'The Colosseum', ti: COLO.TI, T, i: COLO.BI, j: COLO.BJ, a: 0, b: 0, x, z: z - 27, key: T.id + ':colo', n: 0 }; };
Colo.build = function (ch, T, gbP) {
  const [cx, cz] = Colo.centre(T), g0 = T.baseH - 0.4, A = 31, B = 26, NB = 56, G = new GB(ch.x0, ch.z0, false), mat = coloStoneMat();
  const ST = [0.95, 0.92, 0.84], DK = [0.2, 0.18, 0.16], WARM = [1.0, 0.96, 0.86], RED = [0.55, 0.06, 0.05], GOLD = [0.85, 0.65, 0.22];
  const P = (t, a, b) => [cx + Math.cos(t) * a, cz + Math.sin(t) * b], yawAt = (t, a, b) => { const tx = -Math.sin(t) * a, tz = Math.cos(t) * b; return Math.atan2(tx, tz) + Math.PI / 2; };
  const per = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), bw = per(A, B) / NB;
  /* plaza */
  G.box(cx - 34.5, g0 - 0.3, cz - 34.5, cx + 34.5, g0 + 0.42, cz + 34.5, 0.78, 0.74, 0.66);
  /* three tiers of arcades and the attic, a dark gallery behind every arch */
  const TH = 7.4;
  for (let tier = 0; tier < 3; tier++) {
    const y = g0 + 0.42 + tier * TH, ag = coArchGeo(bw + 0.02, TH, bw * 0.56, 1.6);
    for (let k = 0; k < NB; k++) {
      const t = (k + 0.5) / NB * TAU, [x, z] = P(t, A, B), yw = yawAt(t, A, B), ent = tier === 0 && Math.abs(angDiff(t, -Math.PI / 2)) < TAU / NB * 0.6;
      _coQ.setFromEuler(_coE.set(0, yw, 0)); _coM.compose(_coP.set(x, y, z), _coQ, _coS.set(1, 1, 1)); G.geo(ag, _coM, _coC.setRGB(ST[0] * (0.92 + 0.08 * ((k * 7) % 5) / 4), ST[1], ST[2]), 0);
      /* half columns on the piers, an inner wall in shadow, the gallery floor */
      const t2 = k / NB * TAU, [px, pz] = P(t2, A + 0.95, B + 0.95); coCyl(G, px, y, pz, 0.38, TH * 0.86, tier === 0 ? WARM : ST, 0.98);
      const [ix, iz] = P(t, A - 3.2, B - 3.2); coBox(G, ix, y, iz, bw * 0.98, TH, 0.4, yw, DK);
      const [fx, fz] = P(t, A - 1.6, B - 1.6); coBox(G, fx, y - 0.05, fz, bw, 0.12, 3.2, yw, [0.45, 0.42, 0.38]);
      if (ent) { /* the great gate: banners either side, braziers */
        for (const s of [-1, 1]) { const tt = t + s * (TAU / NB) * 0.5, [bx, bz] = P(tt, A + 1.4, B + 1.4); coBox(G, bx, y + 2.2, bz, 0.9, 4.4, 0.06, yw, RED, 1.1); coBox(G, bx, y + 6.4, bz, 1.0, 0.18, 0.1, yw, GOLD); coCyl(G, bx, g0 + 0.42, bz, 0.45, 1.2, [0.25, 0.22, 0.2]); }
      }
    }
    /* the cornice between tiers */
    for (let k = 0; k < NB; k++) { const t = (k + 0.5) / NB * TAU, [x, z] = P(t, A + 0.65, B + 0.65); coBox(G, x, y + TH - 0.45, z, bw + 0.06, 0.45, 1.4, yawAt(t, A, B), WARM, 1.02); }
  }
  /* the attic: solid, with small windows and corbels for the masts */
  const ya = g0 + 0.42 + 3 * TH;
  for (let k = 0; k < NB; k++) {
    const t = (k + 0.5) / NB * TAU, [x, z] = P(t, A + 0.1, B + 0.1), yw = yawAt(t, A, B); coBox(G, x, ya, z, bw + 0.04, 4.2, 1.5, yw, ST, 0.97);
    if (k % 2) { const [wx, wz] = P(t, A + 0.85, B + 0.85); coBox(G, wx, ya + 1.6, wz, 1.1, 1.3, 0.05, yw, DK); }
    const t2 = k / NB * TAU, [mx, mz] = P(t2, A + 1.0, B + 1.0); coBox(G, mx, ya + 3.3, mz, 0.5, 0.5, 0.6, yw, ST, 0.9); if (k % 4 === 0) coCyl(G, mx, ya + 3.8, mz, 0.12, 6, [0.45, 0.32, 0.2]);
  }
  /* what you see over the top: the cavea stepping down to the sand */
  for (let r = 0; r < 9; r++) { const a = A - 2.5 - r * 1.25, b = B - 2.5 - r * 1.25, y = ya + 2.5 - r * 2.6; for (let k = 0; k < NB; k++) { const t = (k + 0.5) / NB * TAU, [x, z] = P(t, a, b); coBox(G, x, y - 2.6, z, per(a, b) / NB + 0.1, 2.6, 1.3, yawAt(t, a, b), ST, 0.86 + (r & 1) * 0.06); } }
  { const sm = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: lc(0xd8b880), roughness: 1 })); sm.rotation.x = -Math.PI / 2; sm.scale.set(A - 12, B - 12, 1); sm.position.set(cx - ch.x0, g0 + 0.5, cz - ch.z0); sm.receiveShadow = true; ch.group.add(sm); }
  /* lettering over the gate */
  {
    const [x, z] = P(-Math.PI / 2, A + 1.5, B + 1.5), m = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshBasicMaterial({ map: ikText('COLOSSEVM · LVDI INSVLAE', { w: 1400, h: 160, fg: '#3a2a14' }), transparent: true, toneMapped: true }));
    m.position.set(x - ch.x0, g0 + 0.42 + TH - 1.0, z - ch.z0 - 0.15); m.rotation.y = Math.PI; ch.group.add(m);
  }
  const mesh = G.mesh(mat, true, true); ch.group.add(mesh);
  /* solid: piers round the oval */
  for (let k = 0; k < 40; k++) { const t = k / 40 * TAU, [x, z] = P(t, A - 0.6, B - 0.6); colCyl(ch, x, z, 2.4, g0, g0 + 30); }
  colCyl(ch, cx, cz, B - 3, g0, g0 + 30);
  /* the door (on the street side), registered like any building's */
  const [dx, dz] = P(-Math.PI / 2, A + 0.8, B + 0.8), key = T.id + ':colo';
  let rec = Bld.lots.get(key);
  if (!rec) { rec = { key, kind: 'colosseum', name: 'The Colosseum', sub: 'Arena · fight for the crowd', seed: 4242, ti: COLO.TI, tid: T.id, town: T.name, reg: 'city', x0: cx - A, z0: cz - B, x1: cx + A, z1: cz + B, y: T.baseH, h: 26, cat: 'down', W: 2 * A, D: 2 * B, special: true, door: { x: dx, z: dz, nx: 0, nz: -1, ox: dx, oz: dz - 1.6 } }; Bld.lots.set(key, rec); }
  (ch.doors || (ch.doors = [])).push(rec);
};

/* ---------- the arena (interior) ---------- */
function coloSandTex() {
  const S = 512, c = mkCanvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), r = mulberry32(31), n1 = tileNoise(8, 61), n2 = tileNoise(32, 62);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, n = n1(u, v) * 0.5 + n2(u, v) * 0.3 + r() * 0.2, k = (y * S + x) * 4; im.data[k] = 196 + n * 46; im.data[k + 1] = 162 + n * 40; im.data[k + 2] = 112 + n * 34; im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, a = r() * TAU; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(90,64,36,0.16)'; g.beginPath(); g.ellipse(0, 0, 5, 9, 0, 0, TAU); g.fill(); g.restore(); }   /* footprints */
  for (let i = 0; i < 10; i++) { g.strokeStyle = 'rgba(120,90,50,0.12)'; g.lineWidth = 2; g.beginPath(); const y = r() * S; g.moveTo(0, y); for (let x = 0; x <= S; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 6); g.stroke(); }   /* rake lines */
  const t = canvasTex(c); t.repeat.set(1, 1); return t;
}
function coloBannerTex(col, trim) {
  const c = mkCanvas(128, 512), g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 128, 480);
  g.beginPath(); g.moveTo(0, 480); g.lineTo(64, 512); g.lineTo(128, 480); g.fill();
  g.fillStyle = trim; g.fillRect(0, 0, 128, 14); g.fillRect(0, 466, 128, 10); g.fillRect(8, 0, 6, 480); g.fillRect(114, 0, 6, 480);
  g.strokeStyle = trim; g.lineWidth = 5; for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(64, 200, 34, Math.PI * (0.62 + k * 0.76), Math.PI * (1.38 + k * 0.76)); g.stroke(); }   /* a laurel wreath */
  g.fillStyle = trim; g.font = 'bold 44px Georgia,serif'; g.textAlign = 'center'; g.fillText('IR', 64, 216); g.font = 'bold 22px Georgia,serif'; g.fillText('LVDI', 64, 330);
  return canvasTex(c, true, false);
}
function coloFlameTex() { const c = mkCanvas(64, 128), g = c.getContext('2d'), gr = g.createRadialGradient(32, 92, 2, 32, 80, 60); gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,0.9)'); gr.addColorStop(0.6, 'rgba(255,110,30,0.45)'); gr.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(32, 78, 26, 50, 0, 0, TAU); g.fill(); return canvasTex(c, true, false); }

/* an oval ring of stepped stone: tread width `tr` at height y from radii (a, b) outward */
function coRing(G, a, b, y0, y1, tr, n, c, k) {
  const per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), seg = n || Math.max(48, Math.round(per / 1.4));
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg * TAU, t1 = (i + 1) / seg * TAU, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
    const A0 = [c0 * a, y1, s0 * b], A1 = [c1 * a, y1, s1 * b], B0 = [c0 * (a + tr), y1, s0 * (b + tr)], B1 = [c1 * (a + tr), y1, s1 * (b + tr)], L0 = [c0 * a, y0, s0 * b], L1 = [c1 * a, y0, s1 * b];
    const q = (k || 1) * (0.95 + 0.05 * ((i * 13) % 7) / 6);
    G.quadA([...A0, 0, 0], [...A1, 0, 0], [...B1, 0, 0], [...B0, 0, 0], 0, 1, 0, c[0] * q, c[1] * q, c[2] * q);   /* tread */
    const nx = -(c0 + c1) / 2 / a, nz = -(s0 + s1) / 2 / b, l = Math.hypot(nx, nz) || 1;
    G.quadA([...L0, 0, 0], [...L1, 0, 0], [...A1, 0, 0], [...A0, 0, 0], nx / l, 0, nz / l, c[0] * q * 0.82, c[1] * q * 0.82, c[2] * q * 0.82);   /* riser, facing the arena */
  }
}
/* the seats: rows of [a, b, y] for the crowd and the steps */
function coloRows() {
  const R = [], A = COLO.A, B = COLO.B; let a = A + 1.6, b = B + 1.6, y = 4.0;
  for (let band = 0; band < 3; band++) { for (let r = 0; r < (band === 2 ? 5 : 6); r++) { R.push({ a, b, y, band }); a += 0.86; b += 0.86; y += 0.56; } a += 0.9; b += 0.9; y += 1.3; }
  return R;
}
INT_KINDS.colosseum = {
  name: 'Colosseum',
  rooms: { main(K, rec) { coloArena(K, rec); } },
  onRoom() { Colo.enterRoom(); },
  leave() { Colo.leaveRoom(); },
  tick(dt) { Colo.tick(dt); },
  hud() { return Colo.hudHtml(); },
  key(code) { Colo.key(code, true); }
};
function coloArena(K, rec) {
  const A = COLO.A, B = COLO.B, sc = K.sc, G = new GB(0, 0, false), stone = coloStoneMat(), ST = [0.95, 0.92, 0.84], MARBLE = [1.02, 1.0, 0.97], DK = [0.22, 0.2, 0.18];
  Colo.K = K; K.expo = 1.0; sc.background = null;
  /* sky, sun and fill */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), MAT.sky); sky.scale.setScalar(900); sky.frustumCulled = false; sky.renderOrder = 1000; sc.add(sky); K.extra = (K.extra || []); K.extra.push(() => { sky.geometry.dispose(); });
  sky.geometry.__keep = false; sky.material.__own = false;
  const sun = new THREE.DirectionalLight(0xfff0dd, 3.0); sun.castShadow = true; const sc2 = sun.shadow.camera; sc2.left = -48; sc2.right = 48; sc2.top = 48; sc2.bottom = -48; sc2.near = 10; sc2.far = 260;
  sun.shadow.mapSize.set(Q.shadow ? Math.min(4096, Q.shadow * 2) : 1024, Q.shadow ? Math.min(4096, Q.shadow * 2) : 1024); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.4; sc.add(sun); sc.add(sun.target);
  const hemi = new THREE.HemisphereLight(0xbcd4f0, 0x8a6a40, 0.9); sc.add(hemi); Colo.lights = { sun, hemi, sky };
  /* sand */
  const sand = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshStandardMaterial({ map: coloSandTex(), roughness: 1, metalness: 0 })); sand.material.__own = true; sand.material.map.repeat.set(5, 4);
  sand.rotation.x = -Math.PI / 2; sand.scale.set(A + 0.4, B + 0.4, 1); sand.receiveShadow = true; sc.add(sand);
  /* the podium wall: marble facing with painted panels, a parapet and a bronze net rail */
  coRing(G, A, B, -0.1, 3.4, 1.5, 96, MARBLE, 0.98);
  { const per = Math.PI * (3 * (A + B) - Math.sqrt((3 * A + B) * (A + 3 * B))), n = Math.round(per / 4.2);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, x = Math.cos(t) * (A - 0.03), z = Math.sin(t) * (B - 0.03), yw = Math.atan2(-Math.sin(t) * A, Math.cos(t) * B) + Math.PI / 2;
      if (Math.abs(x) > A - 3) continue; coBox(G, x, 0.7, z, 2.9, 1.9, 0.04, yw, i & 1 ? [0.55, 0.12, 0.08] : [0.2, 0.32, 0.4]); coBox(G, x, 0.62, z, 3.1, 0.08, 0.06, yw, [0.85, 0.65, 0.22]); coBox(G, x, 2.62, z, 3.1, 0.08, 0.06, yw, [0.85, 0.65, 0.22]); } }
  coRing(G, A + 1.3, B + 1.3, 3.4, 4.3, 0.3, 96, MARBLE, 1.03);
  /* the seats: three bands of stepped stone with a wall between bands, then the colonnade */
  const rows = coloRows(); let prev = null;
  for (const R of rows) { if (prev && R.band !== prev.band) coRing(G, R.a - 0.9, R.b - 0.9, prev.y, R.y - 0.56, 0.9, null, ST, 0.85); coRing(G, R.a, R.b, R.y - 0.56, R.y, 0.86, null, ST, R.band === 0 ? 1.04 : 0.98); prev = R; }
  const top = rows[rows.length - 1], ca = top.a + 1.2, cb = top.b + 1.2, cy = top.y;
  coRing(G, ca - 0.34, cb - 0.34, cy - 0.56, cy, 1.6, null, ST, 0.9);
  { const per = Math.PI * (3 * (ca + cb) - Math.sqrt((3 * ca + cb) * (ca + 3 * cb))), n = Math.round(per / 3.4), ag = coArchGeo(per / n + 0.02, 6.2, per / n * 0.6, 0.9);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, x = Math.cos(t) * (ca + 1.4), z = Math.sin(t) * (cb + 1.4), yw = Math.atan2(-Math.sin(t) * ca, Math.cos(t) * cb) + Math.PI / 2;
      _coQ.setFromEuler(_coE.set(0, yw, 0)); _coM.compose(_coP.set(x, cy, z), _coQ, _coS.set(1, 1, 1)); G.geo(ag, _coM, _coC.setRGB(ST[0], ST[1], ST[2]), 0);
      coBox(G, Math.cos(t) * (ca + 2.6), cy, Math.sin(t) * (cb + 2.6), per / n, 7.5, 0.5, yw, DK);   /* the back wall in shadow */
      if (i % 3 === 0) coCyl(G, Math.cos(t) * (ca + 1.9), cy + 6.2, Math.sin(t) * (cb + 1.9), 0.14, 9, [0.42, 0.3, 0.18]); } }
  coRing(G, ca + 0.95, cb + 0.95, cy + 6.2, cy + 7.6, 1.2, null, ST, 1.0);
  /* gates at both ends of the long axis: an arch in the podium, an iron grille that lifts */
  Colo.grilles = [];
  for (const s of [1, -1]) {
    const x = s * (A + 0.1); coBox(G, x + s * 0.8, 0, -COLO.GATE - 0.6, 1.6, 4.4, 0.6, 0, MARBLE); coBox(G, x + s * 0.8, 0, COLO.GATE + 0.6, 1.6, 4.4, 0.6, 0, MARBLE); coBox(G, x + s * 0.8, 3.4, 0, 1.7, 4.2, 2 * COLO.GATE + 1.8, 0, MARBLE, 1.02); coBox(G, x + s * 0.8, 7.6, 0, 2.0, 0.35, 2 * COLO.GATE + 2.2, 0, [0.85, 0.65, 0.22]); coBox(G, x + s * 0.02, 4.2, 0, 0.06, 2.2, 2 * COLO.GATE + 0.6, 0, [0.55, 0.06, 0.05]);   /* the gate tower hides the raised grille; a red hanging on its face */
    coBox(G, x + s * 2.4, -0.1, 0, 2.0, 3.5, 2 * COLO.GATE, 0, DK, 0.6);
    const gr = new THREE.Group(), im = new THREE.MeshStandardMaterial({ color: lc(0x2a2624), roughness: 0.5, metalness: 0.8 }); im.__own = true;
    for (let k = -4; k <= 4; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.3, 0.07), im); bar.position.set(0, 1.65, k * COLO.GATE / 4.5); gr.add(bar); }
    for (const y of [0.4, 1.4, 2.4, 3.2]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2 * COLO.GATE), im); bar.position.set(0, y, 0); gr.add(bar); }
    gr.position.set(x + s * 0.25, 0, 0); sc.add(gr); Colo.grilles.push(gr);
  }
  /* the emperor's box on the north side: columns, a purple canopy, gold */
  { const z = -(rows[0].b + 0.3), y = rows[0].y;
    coBox(G, 0, y - 0.6, z - 1.8, 9, 0.6, 3.8, 0, MARBLE); for (const x of [-4.2, -1.4, 1.4, 4.2]) coCyl(G, x, y, z - 0.2, 0.2, 3.6, MARBLE);
    coBox(G, 0, y + 3.6, z - 1.6, 9.4, 0.4, 4.0, 0, [0.85, 0.65, 0.22]); coBox(G, 0, y + 4.0, z - 1.6, 9.0, 0.1, 3.8, 0, [0.32, 0.06, 0.3]);
    coBox(G, 0, y, z + 0.1, 9, 1.0, 0.2, 0, [0.32, 0.06, 0.3]); coBox(G, 0, y + 0.95, z + 0.1, 9.1, 0.08, 0.26, 0, [0.85, 0.65, 0.22]); }
  /* the lanista's table and a weapon rack by our gate */
  coBox(G, A - 3.6, 0, -3.2, 1.6, 0.9, 0.8, 0, [0.4, 0.26, 0.14]); coBox(G, A - 3.6, 0.9, -3.2, 1.8, 0.06, 1.0, 0, [0.5, 0.34, 0.2]);
  coBox(G, A - 2.2, 0, 3.6, 2.4, 0.08, 0.5, 0, [0.4, 0.26, 0.14]); coBox(G, A - 2.2, 1.8, 3.6, 2.4, 0.08, 0.5, 0, [0.4, 0.26, 0.14]); for (const x of [-1.1, 1.1]) coBox(G, A - 2.2 + x, 0, 3.6, 0.1, 1.9, 0.1, 0, [0.4, 0.26, 0.14]);
  const geo = G.mesh(stone, true, true); sc.add(geo);
  { let k = 0; for (const w of ['sword', 'axe', 'spear', 'hammer']) { const m = cbWeaponMesh(CB_W[w].mesh); m.position.set(A - 3.0 + (k++) * 0.42, 0.25, 3.45); m.rotation.set(-Math.PI / 2 + 0.25, 0, 0); m.scale.setScalar(w === 'spear' ? 0.75 : 1); sc.add(m); } }
  /* banners from the parapet and braziers round the wall */
  { const bt = [coloBannerTex('#8a1610', '#e0b040'), coloBannerTex('#2a1a5a', '#e0b040')], n = 16;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, x = Math.cos(t) * (A + 0.02), z = Math.sin(t) * (B + 0.02); if (Math.abs(x) > A - 3.5) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.2), new THREE.MeshStandardMaterial({ map: bt[i & 1], roughness: 0.85, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 })); m.material.__own = true;
      m.position.set(Math.cos(t) * (A + 1.34), 2.15 + 2.1, Math.sin(t) * (B + 1.34)); m.lookAt(0, m.position.y, 0); m.position.y = 6.0; sc.add(m); } }
  Colo.flames = []; { const ft = coloFlameTex(), n = 10;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, x = Math.cos(t) * (A - 1.0), z = Math.sin(t) * (B - 1.0); if (Math.abs(Math.sin(t)) < 0.25) continue;
      const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.35, 12), new THREE.MeshStandardMaterial({ color: lc(0x3a2a1a), roughness: 0.5, metalness: 0.7 })); bm.material.__own = true; bm.position.set(x, 1.15, z); sc.add(bm);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.0, 6), bm.material); leg.position.set(x, 0.5, z); sc.add(leg);
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffffff })); f.material.__own = true; f.scale.set(0.9, 1.6, 1); f.position.set(x, 1.95, z); sc.add(f);
      const L = new THREE.PointLight(0xff9a40, 0, 11, 1.6); L.position.set(x, 2.3, z); sc.add(L); Colo.flames.push({ f, L, ph: i * 1.7 }); } }
  /* the awning: striped sails from the masts toward the middle, leaving the arena open */
  { const vt = (() => { const c = mkCanvas(256, 32), g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i & 1 ? '#e8dcc0' : '#a8281c'; g.fillRect(i * 32, 0, 32, 32); } return canvasTex(c, true, true); })(), n = 24, geo2 = new THREE.BufferGeometry(), pos = [], uv = [];
    for (let i = 0; i < n; i++) { if (i % 6 === 0) continue; const t0 = i / n * TAU, t1 = (i + 0.85) / n * TAU, ro = [ca + 1.9, cb + 1.9], ri = [A + 6, B + 6], yo = cy + 14.5, yi = cy + 9.5;
      const P0 = [Math.cos(t0) * ro[0], yo, Math.sin(t0) * ro[1]], P1 = [Math.cos(t1) * ro[0], yo, Math.sin(t1) * ro[1]], P2 = [Math.cos(t1) * ri[0], yi, Math.sin(t1) * ri[1]], P3 = [Math.cos(t0) * ri[0], yi, Math.sin(t0) * ri[1]];
      pos.push(...P0, ...P1, ...P2, ...P0, ...P2, ...P3); uv.push(0, 0, 1, 0, 1, 3, 0, 0, 1, 3, 0, 3); }
    geo2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo2.computeVertexNormals();
    const vm = new THREE.MeshStandardMaterial({ map: vt, side: THREE.DoubleSide, roughness: 0.9, transparent: true, opacity: 0.92 }); vm.__own = true; const vel = new THREE.Mesh(geo2, vm); vel.castShadow = true; sc.add(vel); }
  /* the crowd */
  coloCrowd(K, rows);
  /* walking about before a fight */
  K.bounds = [-A + 0.6, -B + 0.6, A - 0.6, B - 0.6];
  K.spawn('door', A - 2.0, 0, -Math.PI / 2);
  K.act(A - 3.6, -3.2, 2.2, 'Talk to the lanista · choose your fight', () => Colo.menu());
  K.act(A - 0.8, 0, 1.8, 'Leave the arena', () => Int.leave());
  /* the lanista himself */
  K.person({ x: A - 3.6, z: -4.0, yaw: 0, shirt: 0x6a2a20, pants: 0x3a2a1a, app: { hst: 'bald', beard: true, old: true, fem: false, glasses: false, hat: null }, kind: 'stand', face: true });
  coloFx(K); coloTrails(K);
}
/* ---------- the crowd: posed Humans baked to plain geometry in two poses, instanced, blended in the vertex shader ---------- */
function coloCrowdPose(h, up) {
  const b = h.b; h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0);
  for (const bn of h.bones) bn.rotation.set(0, 0, 0);
  b.hips.position.set(0, 0.47, 0); b.tor.rotation.set(up ? -0.12 : 0.08, 0, 0); b.chest.rotation.set(up ? -0.1 : 0.05, 0, 0); b.head.rotation.set(up ? -0.25 : 0.05, 0, 0);
  b.legL.rotation.set(-1.5, 0, -0.08); b.knL.rotation.set(1.0, 0, 0); b.footL.rotation.set(0.5, 0, 0); b.legR.rotation.set(-1.5, 0, 0.08); b.knR.rotation.set(1.0, 0, 0); b.footR.rotation.set(0.5, 0, 0);
  if (up) { b.armL.rotation.set(-2.7, 0, -0.45); b.elL.rotation.set(-0.35, 0, 0); b.armR.rotation.set(-2.9, 0, 0.35); b.elR.rotation.set(-0.25, 0, 0); b.jaw.rotation.x = 0.18; }
  else { b.armL.rotation.set(-0.55, 0, -0.12); b.elL.rotation.set(-1.1, 0, 0); b.armR.rotation.set(-0.55, 0, 0.12); b.elR.rotation.set(-1.1, 0, 0); }
  h.root.updateMatrixWorld(true);
}
function coloCrowd(K, rows) {
  Colo.crowdU = { uT: { value: 0 }, uHype: { value: 0.3 }, uWave: { value: 0 } };
  /* the near bands are people (as many as the quality allows), the top band a painted crowd that bobs with the noise */
  const cap = Q.hyper ? 1700 : Q.shadow >= 2048 ? 1150 : Q.shadow ? 750 : 380, NV = 8, groups = [], r = mulberry32(99);
  let seats = 0; for (const R of rows) if (R.band < 2) seats += Math.floor(Math.PI * (3 * (R.a + R.b) - Math.sqrt((3 * R.a + R.b) * (R.a + 3 * R.b))) / 0.72);
  const dens = Math.min(0.92, cap / Math.max(1, seats * 0.9));
  coloCrowdPaint(K, rows.filter((R) => R.band === 2 || (!Q.shadow && R.band === 1)));
  for (let v = 0; v < NV; v++) {
    const look = pedRandomLook(); look.kid = false; look.hat = null; look.bag = false;
    const h = Human.make(pedSpec(look, v)); Human.lod(h, true); K.sc.add(h.root);
    coloCrowdPose(h, false); const gA = Human.bake(h); coloCrowdPose(h, true); const gB = Human.bake(h); Human.dispose(h);
    gA.setAttribute('p2', gB.attributes.position); gB.dispose(); groups.push({ geo: gA, list: [] });
  }
  for (let ri = 0; ri < rows.length; ri++) {
    const R = rows[ri]; if (R.band === 2 || (!Q.shadow && R.band === 1)) continue; const per = Math.PI * (3 * (R.a + R.b) - Math.sqrt((3 * R.a + R.b) * (R.a + 3 * R.b))), n = Math.floor(per / 0.72);
    for (let i = 0; i < n; i++) {
      const t = (i + (ri & 1) * 0.5) / n * TAU, ct = Math.cos(t), st = Math.sin(t);
      if (Math.abs(ct) > 0.94 && R.band === 0) continue;   /* above the gates */
      if (((t / TAU * 16) % 1) < 0.05) continue;   /* the stairways */
      if (st < -0.9 && ri < 3 && Math.abs(ct * R.a) < 5) continue;   /* the emperor's box */
      if (r() > dens) continue;
      const x = ct * (R.a + 0.38), z = st * (R.b + 0.38), yaw = Math.atan2(-x, -z) + (r() - 0.5) * 0.4;
      groups[(r() * NV) | 0].list.push([x, R.y - 0.4, z, yaw, r(), 0.94 + r() * 0.12]);
    }
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }); mat.__own = true;
  mat.customProgramCacheKey = () => 'coloCrowd';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, Colo.crowdU);
    sh.vertexShader = 'attribute vec3 p2; attribute float aPh; uniform float uT, uHype, uWave;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      float wv_ = uWave > 0.0 ? smoothstep(0.0, 0.25, 1.0 - abs(fract(aPh * 0.9 - uT * 0.35) - 0.5) * 2.0 - 0.6) * uWave : 0.0;
      float c_ = clamp(uHype * 1.35 - 0.35 + 0.55 * sin(uT * (2.2 + aPh * 3.1) + aPh * 41.0), 0.0, 1.0);
      c_ = max(c_ * step(0.25, fract(aPh * 7.3) + uHype * 0.6), wv_);
      vec3 transformed = mix(position, p2, c_); transformed.y += c_ * (0.08 + 0.1 * uHype) * abs(sin(uT * 7.0 + aPh * 19.0));`);
  };
  for (const gq of groups) {
    const n = gq.list.length; if (!n) { gq.geo.dispose(); continue; }
    const im = new THREE.InstancedMesh(gq.geo, mat, n), ph = new Float32Array(n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    gq.list.forEach((o, i) => { M4.compose(p.set(o[0], o[1], o[2]), q.setFromEuler(e.set(0, o[3], 0)), s.setScalar(o[5])); im.setMatrixAt(i, M4); ph[i] = o[4]; });
    gq.geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1)); im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; K.sc.add(im);
  }
  Colo.crowdN = groups.reduce((a, g) => a + g.list.length, 0);
}
/* the far rows: a strip of painted spectators along each row, standing up and sitting down with the crowd's mood */
function coloCrowdPaint(K, rows) {
  if (!rows.length) return;
  const c = mkCanvas(1024, 128), g = c.getContext('2d'), r = mulberry32(4711), pal = ['#c23a2a', '#e8e0d0', '#3a5a9a', '#d8a838', '#2a6a3a', '#6a3a7a', '#f0f0ea', '#8a5a3a', '#2a2a30', '#d87a3a'], skin = ['#e8c0a0', '#c89070', '#8a5a3a', '#f0d0b0', '#5a3a22'];
  for (let i = 0; i < 64; i++) { if (r() < 0.06) continue; const x = i * 16 + 8 + (r() - 0.5) * 3, y = 128;
    g.fillStyle = pal[(r() * pal.length) | 0]; g.beginPath(); g.ellipse(x, y - 34, 7, 22, 0, 0, TAU); g.fill(); g.fillRect(x - 7, y - 34, 14, 34);
    g.fillStyle = skin[(r() * skin.length) | 0]; g.beginPath(); g.arc(x, y - 62, 5.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(30,20,10,0.8)'; g.beginPath(); g.arc(x, y - 64, 5.5, Math.PI, TAU); g.fill();
    if (r() < 0.5) { g.strokeStyle = skin[(r() * skin.length) | 0]; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y - 50); g.lineTo(x - 10, y - 78); g.moveTo(x + 6, y - 50); g.lineTo(x + 10, y - 76); g.stroke(); } }
  const tex = canvasTex(c, true, true), pos = [], uv = [], ph = [];
  for (const R of rows) {
    const a = R.a + 0.4, b = R.b + 0.4, per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), n = Math.round(per / 2), y0 = R.y - 0.05, y1 = R.y + 1.0;
    for (let i = 0; i < n; i++) { const t0 = i / n * TAU, t1 = (i + 1) / n * TAU, u0 = i * 2 / 16 * 1.0, u1 = (i + 1) * 2 / 16, q = r();
      const A0 = [Math.cos(t0) * a, y0, Math.sin(t0) * b], A1 = [Math.cos(t1) * a, y0, Math.sin(t1) * b], B1 = [Math.cos(t1) * a, y1, Math.sin(t1) * b], B0 = [Math.cos(t0) * a, y1, Math.sin(t0) * b];
      pos.push(...A0, ...B1, ...A1, ...A0, ...B0, ...B1); uv.push(u0, 0, u1, 1, u1, 0, u0, 0, u0, 1, u1, 1); for (let k = 0; k < 6; k++) ph.push(q); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1)); geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }); m.__own = true; m.customProgramCacheKey = () => 'coloPaint';
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, Colo.crowdU); sh.vertexShader = 'attribute float aPh; uniform float uT, uHype;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += (0.05 + 0.18 * uHype) * max(0.0, sin(uT * (2.5 + aPh * 2.0) + aPh * 30.0)) * uHype;'); };
  const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; K.sc.add(mesh);
}
/* sparks, sand and dust: a pool of sprites */
function coloFx(K) {
  const dust = (() => { const c = mkCanvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return canvasTex(c, true, false); })();
  Colo.fx = [];
  for (let i = 0; i < 70; i++) { const m = new THREE.SpriteMaterial({ map: dust, transparent: true, depthWrite: false, color: 0xffffff }); m.__own = true; const s = new THREE.Sprite(m); s.visible = false; K.sc.add(s); Colo.fx.push({ s, t: 0, life: 0, vx: 0, vy: 0, vz: 0, g: 0, add: false }); }
}
/* swing trails: a ribbon between the weapon's grip and its point, kept for a few frames through the strike, fading at the tail */
const CO_TN = 14;
function coloTrails(K) {
  Colo.trails = [0, 1].map(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(CO_TN * 2 * 3), col = new Float32Array(CO_TN * 2 * 3), idx = [];
    for (let i = 0; i < CO_TN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); m.__own = true;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; K.sc.add(mesh); return { mesh, pts: [], k: 0 };
  });
}
const _coT1 = new THREE.Vector3(), _coT2 = new THREE.Vector3();
Colo.trailStep = function (T, F, dt) {
  const M = F.mv, on = !F.beast && M && M.hit && F.mt >= M.hit[0] - 0.1 && F.mt <= M.hit[1] + 0.04;
  if (on) { Cbt.tip(F, _coT1); const h = F.h, hand = M.kick ? h.b.knR : F.mesh ? h.b.handR : (M.keys.some((k) => k[1].aL != null && k[1].aR == null) ? h.b.elL : h.b.elR); hand.updateWorldMatrix(true, false); _coT2.setFromMatrixPosition(hand.matrixWorld); if (F.mesh && !M.kick) _coT2.lerp(_coT1, 0.35); T.pts.unshift([_coT1.x, _coT1.y, _coT1.z, _coT2.x, _coT2.y, _coT2.z]); if (T.pts.length > CO_TN) T.pts.length = CO_TN; T.k = 1; T.c = M.heavy ? [1.0, 0.62, 0.25] : F.mesh ? [0.75, 0.85, 1.0] : [1.0, 0.92, 0.75]; }
  else { T.k -= dt * 6; if (T.pts.length && T.k <= 0) T.pts.length = 0; }
  const n = T.pts.length; T.mesh.visible = n > 1; if (n < 2) return;
  const P = T.mesh.geometry.attributes.position, C = T.mesh.geometry.attributes.color, k = Math.max(0, T.k);
  for (let i = 0; i < CO_TN; i++) { const q = T.pts[Math.min(i, n - 1)], f = i < n ? (1 - i / (n - 1)) ** 1.5 * k * 0.85 : 0; P.setXYZ(i * 2, q[0], q[1], q[2]); P.setXYZ(i * 2 + 1, q[3], q[4], q[5]); C.setXYZ(i * 2, T.c[0] * f, T.c[1] * f, T.c[2] * f); C.setXYZ(i * 2 + 1, T.c[0] * f * 0.15, T.c[1] * f * 0.15, T.c[2] * f * 0.15); }
  P.needsUpdate = true; C.needsUpdate = true; T.mesh.geometry.computeBoundingSphere();
};
Colo.puff = function (x, y, z, n, kind) {
  for (let i = 0; i < n; i++) {
    const p = Colo.fx.find((q) => q.t >= q.life); if (!p) return; const sp = kind === 'spark';
    p.t = 0; p.life = sp ? 0.25 + Math.random() * 0.2 : 0.7 + Math.random() * 0.6; p.vx = (Math.random() - 0.5) * (sp ? 9 : 2.2); p.vy = sp ? 1 + Math.random() * 4 : 0.3 + Math.random() * 1.1; p.vz = (Math.random() - 0.5) * (sp ? 9 : 2.2); p.g = sp ? 9 : 0.4;
    p.s.position.set(x, y, z); p.s.visible = true; p.kind = kind; p.s.material.blending = sp ? THREE.AdditiveBlending : THREE.NormalBlending; p.s.material.color.set(sp ? 0xffd080 : kind === 'hit' ? 0xb89a78 : 0xb89870); p.s.material.needsUpdate = true;
    p.sz = sp ? 0.1 : kind === 'hit' ? 0.22 : 0.45;
  }
};

/* ---------- fighters ---------- */
function coloHuman(def) {
  const R0 = Math.random, r = mulberry32((def.id.length * 977 + def.id.charCodeAt(0) * 31) >>> 0); let a; Math.random = r; try { a = pedRandomLook(); for (let k = 0; k < 12 && !!a.fem !== !!def.fem; k++) a = pedRandomLook(); } finally { Math.random = R0; }
  const L = def.look || {}; a.kid = false; a.old = false; a.hat = null; a.bag = false; a.glasses = false; a.coat = false; a.skirt = 0; a.tights = false; a.s = def.s || 1; a.stout = def.stout || 1; a.hs = 1;
  if (L.skin) a.skin = lc(L.skin); if (L.hair) a.hair = lc(L.hair); if (L.hst) a.hst = L.hst; a.beard = !!L.beard && !def.fem;
  a.shoe = lc(0x5a3a1e); a.sleeve = false; a.shorts = true;
  if (def.fem) { a.shirt = lc(0x5a3418); a.pants = lc(0x4a2a14); } else { a.swim = true; a.shirt = a.skin; a.pants = lc(def.stars >= 5 ? 0x7a1010 : 0x5a3418); }
  const h = Human.make(pedSpec(a, def.id.length)); h.app = a; return h;
}
/* the beasts: built from the wildlife kit, a mane for the lion */
function coloBeastModel(k) {
  let m;
  if (k === 'lion') { m = wildQuad({ L: 1.9, H: 0.66, W: 0.6, BH: 0.62, col: 0x9a6c34, belly: 0xc49a66, neckL: 0.32, neckA: 0.45, headS: 0.32, tailL: 0.85, tip: 0x4a2a10, legT: 0.14, snout: 0xd8b07a }); wp(m.head, 'sph', wildMat(0x4a2a10), 0, 0.02, 0.0, 0.62, 0.62, 0.5); wp(m.neck, 'sph', wildMat(0x4a2a10), 0, -0.15, 0, 0.42, 0.5, 0.42); }
  else if (k === 'bear') { m = wildQuad({ L: 1.85, H: 0.62, W: 0.92, BH: 0.98, col: 0x4a3020, neckL: 0.22, neckA: 0.25, headS: 0.4, tailL: 0.1, legT: 0.24, snout: 0x8a6a48 }); }
  else { m = wildQuad({ L: 2.2, H: 0.78, W: 0.82, BH: 0.88, col: 0x2a1c14, dark: 0x120c08, neckL: 0.3, neckA: 0.25, headS: 0.38, horns: true, hornL: 0.65, hornCol: 0xe8dcc0, tailL: 0.7, tip: 0x120c08, hoof: true, legT: 0.15, snout: 0x3a2a22 }); }
  m.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return m;
}
const CO_BM = {
  lion: { swipe: { dur: 0.7, hit: [0.3, 0.45], reach: 1.6, arc: 0.9, dmg: 12, poise: 30, kb: 2.5 }, pounce: { dur: 1.2, hit: [0.4, 0.8], reach: 1.4, arc: 1.0, dmg: 17, poise: 40, kb: 6, lunge: [0.3, 0.78, 6.5], air: 1, heavy: 1 } },
  bear: { maul: { dur: 1.0, hit: [0.36, 0.64], reach: 1.9, arc: 1.1, dmg: 18, poise: 45, kb: 3, heavy: 1 }, rear: { dur: 1.7, hit: [1.1, 1.26], reach: 2.3, arc: 1.0, dmg: 34, poise: 90, kb: 4.5, heavy: 1, shake: 2 } },
  bull: { charge: { dur: 1.9, hit: [0.25, 1.75], reach: 1.5, arc: 0.8, dmg: 26, poise: 90, kb: 9, heavy: 1, charge: 1 }, toss: { dur: 0.9, hit: [0.3, 0.5], reach: 2.0, arc: 0.9, dmg: 16, poise: 50, kb: 5.5, heavy: 1 } }
};
Colo.makeFoe = function (def) {
  const sc = Colo.K.sc;
  if (def.kind === 'beast') {
    const m = coloBeastModel(def.beast); sc.add(m.root);
    return { beast: def.beast, m, x: -COLO.A + 1.5, z: 0, y: 0, yaw: Math.PI / 2, r: def.beast === 'bull' ? 1.0 : def.beast === 'bear' ? 0.95 : 0.8, hp: def.hp, hpMax: def.hp, st: 100, stMax: 100, mv: null, mt: 0, move: null, hitDone: false, inv: 0, block: false, ko: false, stun: 0, vx: 0, vz: 0, ph: 0, freeze: 0, koT: 0, cd: 1.5, mode: 'circle', modeT: 2, def, name: def.name, chDir: null };
  }
  const h = coloHuman(def); sc.add(h.root); const F = Cbt.make(h, { wpn: def.wpn, hp: def.hp, speed: def.speed, power: def.power, poise: def.stars >= 4 ? 90 : 60, name: def.name, seed: def.id.length * 1.7 });
  F.armour = cbArmour(h, def.arm || {}); F.x = -COLO.A + 1.5; F.yaw = Math.PI / 2; F.def = def; F.ai = { t: 0, cd: 1.0, chain: 0, react: false, blockT: 0, strafe: Math.random() < 0.5 ? 1 : -1, sT: 2 };
  return F;
};

/* ---------- entering, the menu, starting a fight ---------- */
Colo.enterRoom = function () {
  Colo.on = true; Colo.phase = null; Colo.hype = 0.3; Colo.res = null; Colo.cam = null;
  Colo.css(); Colo.sound(true);
  if (!Colo.mouse) {
    Colo.mouse = (e) => { if (App.mode !== 'int' || !Colo.on || Colo.phase !== 'fight' || Int.pan) return; if (e.button === 0) Colo.input('light'); else if (e.button === 2) Colo.input('heavy'); };
    E.gl.addEventListener('mousedown', Colo.mouse);
  }
  Int.say('The crowd is waiting. Talk to the lanista at the table to choose your fight', 5);
};
Colo.leaveRoom = function () { Colo.on = false; Colo.phase = null; Colo.sound(false); document.body.classList.remove('coloFight'); Colo.clearFight(); return true; };
Colo.clearFight = function () {
  const E0 = Colo.E; if (E0) { if (E0.beast) { if (E0.m.root.parent) E0.m.root.parent.remove(E0.m.root); } else Human.dispose(E0.h); }
  const P = Colo.P; if (P) Human.dispose(P.h);
  Colo.E = Colo.P = null; Int.busy = null; document.body.classList.remove('coloFight');
  if (Colo.trails) for (const T of Colo.trails) { T.pts.length = 0; T.mesh.visible = false; }
};
Colo.menu = function () {
  if (Colo.phase === 'fight' || Colo.phase === 'intro' || Colo.phase === 'ko') return;
  const S = coloSave(), f = CO_BY[Colo.pick] || CO_FOES[0], w = CB_W[Colo.wpn] || CB_W.sword;
  const wc = CB_WLIST.map((k) => { const W = CB_W[k]; return '<button type="button" class="coW' + (k === Colo.wpn ? ' on' : '') + '" data-ia="w:' + k + '"><i>' + W.ico + '</i><b>' + W.name + '</b></button>'; }).join('');
  const fc = CO_FOES.slice().sort((a, b) => a.stars - b.stars || a.prize - b.prize).map((F) => { const n = S.wins[F.id] || 0; return '<button type="button" class="coF' + (F.id === Colo.pick ? ' on' : '') + '" data-ia="f:' + F.id + '"><b>' + F.name + '</b><small>' + F.title + '</small><em>' + '★'.repeat(F.stars) + '<span>' + '★'.repeat(5 - F.stars) + '</span></em><u>' + money(F.prize) + (n ? ' · won ' + n : '') + '</u></button>'; }).join('');
  const fw = f.kind === 'beast' ? 'claws, teeth and horns' : CB_W[f.wpn].name;
  const body = '<div class="coMenu"><h4>Your weapon</h4><div class="coWs">' + wc + '</div><p class="coD">' + w.desc + '</p><h4>Your opponent</h4><div class="coFs">' + fc + '</div><p class="coD"><b>' + f.name + ' ' + f.title + '</b> · ' + fw + ' · ' + f.hp + ' health. ' + f.desc + '</p>' +
    '<p class="coK"><em>Click / J</em> light attack (press again to combo) · <em>Right click / K</em> heavy · <em>Q</em> kick · <em>Shift</em> hold to block, tap just before a hit to parry · <em>Space</em> dodge · <em>R</em> play to the crowd · <em>WASD</em> move</p>' +
    '<p class="coD">Record: ' + S.won + ' won of ' + S.fights + ' · fame ' + S.fame + (S.earned ? ' · ' + money(S.earned) + ' earned' : '') + '</p></div>';
  Int.panel({ title: 'The Lanista', sub: 'Choose your weapon and what you face', body, btns: [['⚔ Enter the arena', () => Colo.begin(), true]], pick: (id) => { const [t, v] = id.split(':'); if (t === 'w') Colo.wpn = v; else Colo.pick = v; Colo.menu(); } });
};
Colo.begin = function () {
  Int.panel(null); Colo.clearFight();
  const def = CO_BY[Colo.pick] || CO_FOES[0], A = COLO.A;
  /* you: your own look, a fighter's body */
  const h = Human.make(pedSpec(footApp(), 3.7)); h.app = footApp(); Colo.K.sc.add(h.root);
  const P = Colo.P = Cbt.make(h, { wpn: Colo.wpn, hp: 100, speed: 1, power: 1, poise: 65, name: 'You', seed: 3.7 }); P.x = A - 1.2; P.z = 0; P.yaw = -Math.PI / 2; P.me = true;
  Colo.E = Colo.makeFoe(def); Colo.foe = def;
  Colo.phase = 'intro'; Colo.t = 0; Colo.ts = 1; Colo.combo = 0; Colo.hits = 0; Colo.hype = Math.max(Colo.hype, 0.35); Colo.cam = null; Colo.res = null;
  Int.tp = false; if (Int.ped && Int.ped.hu) Int.ped.hu.root.visible = false; document.body.classList.add('coloFight');
  Int.busy = { freeze: true, lock: 'Finish the fight first (Esc to yield)', tick: (dt) => Colo.fight(dt), cam: (cam, dt) => Colo.camera(cam, dt), hud: () => Colo.hudHtml(), hint: () => Colo.hint(), cancel: () => Colo.yieldAsk() };
  Colo.say(def.name.toUpperCase() + ' ' + def.title.toUpperCase(), 2.4); Colo.fanfare();
};
Colo.yieldAsk = function () { if (Colo.phase !== 'fight') return; Colo.end(false, 'You raise a finger and yield. The crowd jeers.'); };

/* ---------- input ---------- */
Colo.key = function (code) {
  if (!Colo.P || Colo.phase !== 'fight') return;
  if (code === 'KeyJ') Colo.input('light'); else if (code === 'KeyK') Colo.input('heavy'); else if (code === 'KeyQ') Colo.input('kick'); else if (code === 'Space') Colo.input('dodge'); else if (code === 'KeyR') Colo.input('taunt');
};
Colo.input = function (what) {
  const P = Colo.P; if (!P || P.ko || Colo.phase !== 'fight') return;
  if (what === 'dodge') { if (P.st < 10 || (P.mv && !P.mv.react && P.mt < (P.mv.hit ? P.mv.hit[1] : 0))) return; const f = (Keys.KeyW ? 1 : 0) - (Keys.KeyS ? 1 : 0), r = (Keys.KeyD ? 1 : 0) - (Keys.KeyA ? 1 : 0); const d = f || r ? [-r, f] : [0, -1], l = Math.hypot(d[0], d[1]); P.queue = null; Cbt.start(P, 'dodge', [d[0] / l, d[1] / l]); Snd.whoosh(); Colo.puff(P.x, 0.15, P.z, 4, 'dust'); return; }
  if (what === 'taunt') { if (P.move) return; Cbt.start(P, 'taunt'); Colo.hype = Math.min(1, Colo.hype + 0.1); P.st = Math.min(P.stMax, P.st + 12); Colo.roar(0.6); return; }
  if (P.st < 6) { Colo.say('Out of breath', 0.8, true); return; }
  if (Cbt.attack(P, what) && P.mv) Snd.whoosh();
};

/* ---------- the fight, every frame ---------- */
const _coV = new THREE.Vector3();
Colo.fight = function (dt) {
  const P = Colo.P, E0 = Colo.E; if (!P || !E0) return;
  Colo.t += dt; Colo.clk = (Colo.clk || 0) + dt; if (Colo.msgT > 0) Colo.msgT -= dt; Colo.shake = Math.max(0, Colo.shake - dt * 3);
  if (Colo.tsT > 0) { Colo.tsT -= dt; if (Colo.tsT <= 0) Colo.ts = 1; }
  const sdt = dt * Colo.ts, A = COLO.A, B = COLO.B;
  Colo.hype += ((Colo.phase === 'fight' ? 0.22 : 0.3) - Colo.hype) * Math.min(1, dt * 0.04); Colo.comboT -= sdt; if (Colo.comboT <= 0) Colo.combo = 0;
  /* the gates: up for the entrance, down for the fight */
  const gUp = Colo.phase === 'intro' ? sm01(clamp(Colo.t / 1.2, 0, 1)) : Colo.phase === 'fight' ? 1 - sm01(clamp(Colo.t / 1.5, 0, 1)) : 0;
  if (Colo.grilles) for (const g of Colo.grilles) g.position.y = gUp * 3.4;
  if (Colo.phase === 'intro') {
    /* the foe walks out, you step forward, the crowd builds */
    const k = clamp((Colo.t - 0.6) / 2.4, 0, 1); E0.x = -A + 1.5 + 7 * sm01(k); P.x = A - 1.2 - 6 * sm01(clamp((Colo.t - 0.3) / 2.2, 0, 1));
    E0.vx = (Colo.t > 0.6 && Colo.t < 3.0) ? 2.6 : 0; P.vx = (Colo.t > 0.3 && Colo.t < 2.5) ? -2.4 : 0;
    Colo.hype = Math.min(0.75, Colo.hype + dt * 0.12);
    if (Colo.t > 3.4) { Colo.phase = 'fight'; Colo.t = 0; Colo.say('FIGHT!', 1.2); Colo.roar(1); E0.vx = P.vx = 0; }
    Colo.poseAll(sdt, 2.4, 0); return;
  }
  if (Colo.phase === 'fight') {
    /* you */
    const dx = E0.x - P.x, dz = E0.z - P.z, d = Math.hypot(dx, dz) || 1, toYaw = Math.atan2(dx, dz);
    P.block = !!(Keys.ShiftLeft || Keys.ShiftRight) && !P.move && P.stun <= 0 && P.st > 0;
    const f = (Keys.KeyW || Keys.ArrowUp ? 1 : 0) - (Keys.KeyS || Keys.ArrowDown ? 1 : 0), r = (Keys.KeyD ? 1 : 0) - (Keys.KeyA ? 1 : 0), busy = P.move || P.stun > 0, spd = P.block ? 1.5 : 2.9;
    if (!busy || (P.mv && P.mv.react && !P.mv.stagger)) P.yaw += angDiff(P.yaw, toYaw) * Math.min(1, sdt * 10); else if (P.mv && !P.mv.dodge && P.mt < (P.mv.hit ? P.mv.hit[0] : 0)) P.yaw += angDiff(P.yaw, toYaw) * Math.min(1, sdt * 4);
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), k = busy ? 0.15 : 1, tvx = (sy * f - cy * r) * spd * k, tvz = (cy * f + sy * r) * spd * k;
    P.vx += (tvx - P.vx) * Math.min(1, sdt * 9); P.vz += (tvz - P.vz) * Math.min(1, sdt * 9);
    /* them */
    if (E0.beast) Colo.beastAI(E0, P, sdt); else Colo.ai(E0, P, sdt);
    for (const F of [P, E0]) { if (!F.beast) Cbt.update(F, sdt); F.x += F.vx * sdt; F.z += F.vz * sdt; if (!F.move || F.mv.react) { F.vx *= Math.exp(-sdt * 2.5); F.vz *= Math.exp(-sdt * 2.5); } }
    /* bodies don't overlap; nobody leaves the oval */
    { const ex = E0.x - P.x, ez = E0.z - P.z, dd = Math.hypot(ex, ez) || 1, mn = P.r + E0.r; if (dd < mn && !(E0.mv && E0.mv.air && E0.mt > 0.3 && E0.mt < 0.75)) { const push = (mn - dd) / 2; P.x -= ex / dd * push; P.z -= ez / dd * push; E0.x += ex / dd * push; E0.z += ez / dd * push; } }
    for (const F of [P, E0]) { const e = (F.x / (A - 0.7)) ** 2 + (F.z / (B - 0.7)) ** 2; if (e > 1) { const s = 1 / Math.sqrt(e); F.x *= s; F.z *= s; if (F.mv && F.mv.charge && F.mt > 0.3) Colo.wallHit(F); } }
    /* hits both ways */
    Colo.resolve(P, E0); Colo.resolve(E0, P);
    Colo.poseAll(sdt, f, r);
    if (P.ko || E0.ko) { Colo.phase = 'ko'; Colo.t = 0; Colo.ts = 0.28; Colo.tsT = 1.3; Colo.winner = P.ko ? E0 : P; Colo.loser = P.ko ? P : E0; Colo.koStart(Colo.loser, Colo.winner); }
    return;
  }
  if (Colo.phase === 'ko') {
    const W = Colo.winner, L = Colo.loser;
    if (Colo.t > 1.0 && !W.ko && !(W.mv && W.mv.taunt) && !W.beast) Cbt.start(W, 'win');
    if (W.beast) { W.vx *= 0.9; W.vz *= 0.9; }
    for (const F of [W]) { if (!F.beast) Cbt.update(F, sdt); }
    Colo.hype = Math.min(1, Colo.hype + dt * 0.3);
    Colo.poseAll(sdt, 0, 0);
    if (Colo.t > 4.2) Colo.end(W === P);
  }
};
/* pose both fighters (and step any ragdoll) */
Colo.poseAll = function (dt, f, r) {
  const P = Colo.P, E0 = Colo.E, T = App.time;
  for (const [F, O] of [[P, E0], [E0, P]]) {
    if (F.beast) { Colo.beastPose(F, dt, O); continue; }
    if (F.ko) { const h = F.h; if (h.rag) { Human.ragStep(h, dt); Human.ragApply(h); } continue; }
    const sy = Math.sin(F.yaw), cy = Math.cos(F.yaw), fw = F.vx * sy + F.vz * cy, sd = F.vx * cy - F.vz * sy;
    Cbt.pose(F, dt, T, O.x, O.z, fw, sd);
  }
  if (Colo.trails) { Colo.trailStep(Colo.trails[0], P, dt); Colo.trailStep(Colo.trails[1], E0, dt); }
  for (const fx of Colo.fx) if (fx.t < fx.life) { fx.t += dt; fx.vy -= fx.g * dt; fx.s.position.x += fx.vx * dt; fx.s.position.y += fx.vy * dt; fx.s.position.z += fx.vz * dt; const u = fx.t / fx.life, sz = fx.sz * (fx.kind === 'spark' ? 1 : 1 + u * 2.2); fx.s.scale.set(sz, sz, 1); fx.s.material.opacity = (1 - u) * (fx.kind === 'spark' ? 1 : 0.35); if (fx.t >= fx.life) fx.s.visible = false; }
};
/* does A's strike land on B? */
Colo.resolve = function (A0, B0) {
  if (B0.ko || A0.ko) return;
  const M = A0.mv; if (!M || !M.hit || A0.hitDone || A0.mt < M.hit[0] || A0.mt > M.hit[1]) return;
  const S = A0.beast ? { reach: M.reach, arc: M.arc, dmg: M.dmg * ((A0.def && A0.def.power) || 1), poise: M.poise, kb: M.kb, heavy: !!M.heavy, guardBreak: !!M.heavy, shake: M.shake || 0, blade: false } : Cbt.stats(A0);
  const dx = B0.x - A0.x, dz = B0.z - A0.z, d = Math.hypot(dx, dz) || 1, yaw = A0.yaw + (A0.spinYaw || 0), rel = Math.abs(angDiff(yaw, Math.atan2(dx, dz)));
  if (d - B0.r > S.reach || rel > S.arc + 0.15) return;
  const ux = dx / d, uz = dz / d;
  A0.hitDone = true;
  if (B0.inv > 0) { if (B0 === Colo.P) { Colo.hype = Math.min(1, Colo.hype + 0.08); Colo.say('Dodged!', 0.7, true); } return; }
  const face = Math.abs(angDiff(B0.yaw, Math.atan2(-dx, -dz))) < 1.2, blocking = !B0.beast && B0.block && face;
  /* a parry: a block raised in the last moment before the blow turns it back on the attacker */
  if (blocking && B0.blockT < 0.2 && !A0.beast) {
    Cbt.start(A0, 'broken'); A0.stun = 0.9; A0.vx -= ux * 2.5; A0.vz -= uz * 2.5; A0.freeze = B0.freeze = 0.1; Colo.ts = 0.35; Colo.tsT = 0.35;
    Colo.puff(A0.x + ux * 0.6, 1.3, A0.z + uz * 0.6, 14, 'spark'); Colo.clang(true); if (B0 === Colo.P) { Colo.hype = Math.min(1, Colo.hype + 0.15); Colo.say('PARRY!', 1.0); Colo.roar(0.8); }
    return;
  }
  let res;
  if (B0.beast) res = Colo.beastHurt(B0, ux, uz, S); else res = Cbt.hurt(B0, ux, uz, S, blocking);
  const hx = B0.x - ux * B0.r * 0.6, hz = B0.z - uz * B0.r * 0.6, hy = B0.beast ? 0.8 : 1.25;
  A0.freeze = B0.freeze = res === 'blocked' ? 0.05 : S.heavy ? 0.11 : 0.07; Colo.shake = Math.max(Colo.shake, (res === 'blocked' ? 0.25 : 0.5) + S.shake * 0.4 + (S.heavy ? 0.35 : 0));
  if (res === 'blocked' || res === 'broken') { Colo.puff(hx, hy, hz, 10, 'spark'); Colo.clang(false); if (res === 'broken' && B0 !== Colo.P) Colo.say('Guard broken!', 0.9, true); }
  else { Colo.puff(hx, hy, hz, 6, 'hit'); if (S.blade) Colo.puff(hx, hy, hz, 4, 'spark'); Colo.thud(S); }
  if (A0 === Colo.P && res !== 'blocked') { Colo.combo++; Colo.comboT = 1.6; Colo.hits++; Colo.hype = Math.min(1, Colo.hype + 0.045 + (S.heavy ? 0.07 : 0) + Math.min(0.06, Colo.combo * 0.012)); if (Colo.combo >= 3) Colo.say(Colo.combo + ' hit combo', 0.9, true); if (res === 'stagger') { Colo.say('Staggered!', 0.9, true); Colo.roar(0.7); } }
  if (B0 === Colo.P && res !== 'blocked') { Colo.combo = 0; App.dmg = Math.min(1, App.dmg + 0.25); Colo.hype = Math.min(1, Colo.hype + 0.03); }
  if (res === 'ko') { Colo.roar(1.2); Colo.koDir = [ux, uz]; Colo.koKb = S.kb; }
};
/* the bull hits the wall: stunned, wide open */
Colo.wallHit = function (F) { if (!F.beast || F.stun > 0) return; F.mv = null; F.move = null; F.stun = 2.2; F.vx *= -0.2; F.vz *= -0.2; Colo.shake = 1.2; Colo.puff(F.x, 0.6, F.z, 14, 'dust'); Snd.crash(10); Colo.say('It hits the wall!', 1.2, true); Colo.hype = Math.min(1, Colo.hype + 0.12); Colo.roar(0.9); };
Colo.koStart = function (L, W) {
  const d = Colo.koDir || [Math.sin(W.yaw), Math.cos(W.yaw)], kb = Math.max(3, Colo.koKb || 3);
  if (L.beast) { L.koT = 0; L.vx = d[0] * 2; L.vz = d[1] * 2; return; }
  const h = L.h; Human.ragStart(h, d[0] * kb * 1.4, 2.6, d[1] * kb * 1.4, 0); h.rag.gy = 0; h.rag.wall = (x, z) => (x / (COLO.A - 0.3)) ** 2 + (z / (COLO.B - 0.3)) ** 2 > 1; h.rag.fr = 0.3;
  if (L.mesh) { /* the weapon drops from the hand: left where it fell */ }
};
Colo.end = function (won, why) {
  const S = coloSave(), def = Colo.foe; S.fights++; Colo.phase = 'done'; Int.busy = null; document.body.classList.remove('coloFight');
  let body, title;
  if (won) {
    const bonus = Math.round(def.prize * (0.2 + Colo.hype * 0.6)), pay = def.prize + bonus; save.money += pay; S.won++; S.wins[def.id] = (S.wins[def.id] || 0) + 1; S.fame += def.stars; S.earned += pay; S.best = Math.max(S.best, def.stars);
    title = 'Victory!'; body = '<div class="coMenu"><p class="coBig">You beat ' + def.name + ' ' + def.title + '.</p><p>Purse ' + money(def.prize) + ' · the crowd\'s bonus ' + money(bonus) + ' = <b>' + money(pay) + '</b></p><p class="coD">' + Colo.hits + ' clean hits · crowd ' + Math.round(Colo.hype * 100) + '% · fame ' + S.fame + '</p></div>';
    Snd.win();
  } else {
    /* knocked out cold in the sand is a trip to the hospital, with the bill (yielding is not) */
    const hosp = typeof Hosp !== 'undefined' && !why && !devOn('god');
    title = 'Defeated'; body = '<div class="coMenu"><p class="coBig">' + (why || def.name + ' ' + def.title + ' put you in the sand.') + '</p><p class="coD">' + (hosp ? 'The medics carry you out through the Gate of Death on a stretcher. You will come round in hospital.' : 'The medics drag you out through the Gate of Death and patch you up. Rest, choose differently, try again.') + '</p></div>'; Snd.fail();
    if (hosp) { writeSave(); Int.panel({ title, sub: 'The Colosseum', body, btns: [['🏥 Come round in hospital', () => Colo.toHosp(def), true]] }); return; }
  }
  writeSave();
  Int.panel({ title, sub: 'The Colosseum', body, btns: [['⚔ Fight again', () => Colo.begin(), true], ['Choose another fight', () => { Colo.clearFight(); Colo.menu(); }]] });
};

/* out of the arena and onto the nearest ward (08_int_zhosp.js); if no hospital can be reached, the arena medics patch you up instead */
Colo.toHosp = function (def) {
  Int.panel(null); Colo.leaveRoom(); Int.leave(true); if (Int.on) return;
  Vit.hp = 25; if (!Hosp.admit('Beaten in the Colosseum by ' + def.name)) { Vit.hp = 60; UI.toast('The arena medics patch you up', 'warn'); }
};
/* ---------- the gladiators' minds ---------- */
Colo.ai = function (E0, P, dt) {
  const A = E0.ai, def = E0.def, D = def.ai, W = CB_W[E0.wpn], dx = P.x - E0.x, dz = P.z - E0.z, d = Math.hypot(dx, dz) || 1, reach = (CB_MOVES[W.light[0]].reach || 1.4);
  A.cd -= dt; A.sT -= dt; A.blockT -= dt;
  if (E0.ko) return;
  const busy = E0.move || E0.stun > 0;
  if (!busy || (E0.mv && E0.mv.react && !E0.mv.stagger)) E0.yaw += angDiff(E0.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * (6 + D.react * 6));
  /* see it coming: block or dodge a swing that is winding up */
  const pm = P.mv;
  if (pm && pm.hit && !P.hitDone && P.mt < pm.hit[0] && d < (pm.reach || 1.5) + 0.9) {
    if (!A.react) { A.react = true; const u = Math.random(); if (u < D.block * (pm.heavy && E0.wpn !== 'shield' ? 0.4 : 1)) A.blockT = 0.55 + Math.random() * 0.3; else if (u < D.block + D.dodge && !E0.move && E0.st > 16) { const s = Math.random() < 0.5 ? 1 : -1; Cbt.start(E0, 'dodge', [s * 0.8, -0.6]); } }
  } else if (!pm) A.react = false;
  E0.block = A.blockT > 0 && !E0.move && E0.stun <= 0 && E0.st > 0;
  /* spacing: the spear keeps you at the point, everyone else closes in; circle; back off to breathe */
  const want = D.keep ? reach * 0.9 : reach * 0.78, tired = E0.st < 22;
  let f = d > want + 0.35 ? 1 : d < want - 0.6 ? -0.7 : 0; if (tired) f = d < 4 ? -0.8 : 0;
  if (A.sT <= 0) { A.sT = 1.2 + Math.random() * 2; A.strafe = Math.random() < 0.3 ? 0 : (Math.random() < 0.5 ? 1 : -1); }
  const r = A.strafe * (d < want + 1.5 ? 0.6 : 0.2), spd = (d > 5 ? 3.2 : 2.3) * def.speed * (E0.block ? 0.5 : 1), k = busy ? 0.12 : 1;
  const sy = Math.sin(E0.yaw), cy = Math.cos(E0.yaw), tvx = (sy * f - cy * r) * spd * k, tvz = (cy * f + sy * r) * spd * k;
  E0.vx += (tvx - E0.vx) * Math.min(1, dt * 7); E0.vz += (tvz - E0.vz) * Math.min(1, dt * 7);
  /* combos already started: press on in rhythm */
  if (A.chain > 0 && E0.mv && E0.mv.next && E0.mt >= E0.mv.when && E0.st > 8) { A.chain--; Cbt.attack(E0, 'light'); }
  /* attack */
  if (!busy && A.cd <= 0 && !tired && d < reach + 0.4 + (D.keep ? 0.6 : 0)) {
    const u = Math.random();
    if (P.block && u < 0.55) Cbt.attack(E0, 'kick');
    else if (u < D.heavy) Cbt.attack(E0, 'heavy');
    else { Cbt.attack(E0, 'light'); A.chain = Math.floor(Math.random() * (1 + D.agg * 3)); }
    A.cd = 1.3 - D.agg * 0.9 + Math.random() * 0.6;
  }
  if (!busy && P.stun > 0.3 && Math.random() < dt * 0.6 && d > 2.5) Cbt.start(E0, 'taunt');
};
/* the beasts: circle and pounce, rear and maul, back off and charge */
Colo.beastAI = function (B0, P, dt) {
  const k = B0.beast, dx = P.x - B0.x, dz = P.z - B0.z, d = Math.hypot(dx, dz) || 1, toYaw = Math.atan2(dx, dz), M = CO_BM[k];
  B0.inv -= dt; B0.cd -= dt; B0.modeT -= dt; if (B0.freeze > 0) { B0.freeze -= dt; return; }
  if (B0.stun > 0) { B0.stun -= dt; B0.vx *= Math.exp(-dt * 3); B0.vz *= Math.exp(-dt * 3); return; }
  if (B0.mv) {
    const m = B0.mv; B0.mt += dt;
    if (m.lunge && B0.mt >= m.lunge[0] && B0.mt <= m.lunge[1]) { const v = m.lunge[2] / (m.lunge[1] - m.lunge[0]); B0.vx = Math.sin(B0.yaw) * v; B0.vz = Math.cos(B0.yaw) * v; }
    if (m.charge) { if (B0.mt < 0.25) { B0.yaw += angDiff(B0.yaw, toYaw) * Math.min(1, dt * 8); } else { B0.yaw += angDiff(B0.yaw, toYaw) * Math.min(1, dt * 0.7); const v = 10.5; B0.vx = Math.sin(B0.yaw) * v; B0.vz = Math.cos(B0.yaw) * v; if (Math.random() < dt * 10) Colo.puff(B0.x, 0.15, B0.z, 1, 'dust'); } }
    if (B0.mt >= m.dur) { B0.mv = null; B0.move = null; B0.cd = k === 'bull' ? (m.charge ? 2.6 : 1.2) : (m.air ? 1.8 : 0.9) + Math.random() * 0.8; if (m.charge) { B0.vx *= 0.3; B0.vz *= 0.3; } }
    return;
  }
  B0.yaw += angDiff(B0.yaw, toYaw) * Math.min(1, dt * 4);
  let f = 0, r = 0, spd = 2.5;
  if (k === 'lion') {
    if (d < 2.2 && B0.cd <= 0) return Colo.beastStart(B0, 'swipe');
    if (d > 3.5 && d < 7.5 && B0.cd <= 0 && Math.random() < dt * 1.2) return Colo.beastStart(B0, 'pounce');
    f = d > 6 ? 1 : d < 4.5 ? -0.5 : 0; r = 0.8; spd = 3.4;
  } else if (k === 'bear') {
    if (d < 2.4 && B0.cd <= 0) return Colo.beastStart(B0, Math.random() < 0.35 ? 'rear' : 'maul');
    f = d > 2.0 ? 1 : 0; spd = 2.1;
  } else {
    /* after a charge it stands and paws the sand, winded: your chance. Then it backs off to run at you again */
    if (B0.cd > 0) { f = 0; r = 0; B0.paw = (B0.paw || 0) + dt; }
    else if (d < 2.3) return Colo.beastStart(B0, 'toss');
    else if (d > 5.5 && Math.random() < dt * 2.2) return Colo.beastStart(B0, 'charge');
    else { f = d < 6.5 ? -1 : 0.3; r = 0.5; spd = 2.4; }
  }
  const sy = Math.sin(B0.yaw), cy = Math.cos(B0.yaw), tvx = (sy * f - cy * r) * spd, tvz = (cy * f + sy * r) * spd;
  B0.vx += (tvx - B0.vx) * Math.min(1, dt * 4); B0.vz += (tvz - B0.vz) * Math.min(1, dt * 4);
};
Colo.beastStart = function (B0, n) { B0.mv = CO_BM[B0.beast][n]; B0.move = n; B0.mt = 0; B0.hitDone = false; if (n === 'rear' || n === 'charge' || n === 'pounce') Colo.growl(B0.beast); };
Colo.beastHurt = function (B0, ux, uz, S) {
  B0.hp -= S.dmg; B0.vx += ux * S.kb * 0.5; B0.vz += uz * S.kb * 0.5; B0.flinch = 1;
  if (B0.hp <= 0) { B0.hp = 0; B0.ko = true; B0.mv = null; return 'ko'; }
  if (S.heavy && (!B0.mv || !B0.mv.heavy)) { B0.mv = null; B0.move = null; B0.stun = 0.6; return 'stagger'; }
  return 'hit';
};
Colo.beastPose = function (B0, dt, O) {
  const m = B0.m, mv = B0.mv, sp = Math.hypot(B0.vx, B0.vz);
  B0.ph += dt * (2 + sp * 2.6); B0.flinch = Math.max(0, (B0.flinch || 0) - dt * 4);
  const sw = Math.min(0.75, sp * 0.18);
  for (const L of m.legs) L.pv.rotation.x = Math.sin(B0.ph + L.ph) * sw;
  let pitch = 0, lift = 0, hx = 0;
  if (B0.ko) { B0.koT += dt; const u = sm01(clamp(B0.koT / 0.6, 0, 1)); m.root.position.set(B0.x, 0, B0.z); m.root.rotation.set(0, B0.yaw, 0); m.bod.rotation.set(0, 0, 1.45 * u); m.bod.position.y = -0.1 * u; for (const L of m.legs) L.pv.rotation.x = 0.3 * u; return; }
  if (mv) {
    const u = B0.mt / mv.dur;
    if (B0.move === 'pounce') { const a = clamp((B0.mt - 0.3) / 0.48, 0, 1); lift = Math.sin(a * Math.PI) * 1.3; pitch = B0.mt < 0.3 ? 0.25 * sm01(B0.mt / 0.3) : -0.35 * Math.sin(a * Math.PI); for (const L of m.legs) L.pv.rotation.x = (L.pv.position.z > 0 ? -1 : 1) * 0.9 * Math.sin(a * Math.PI); }
    else if (B0.move === 'swipe' || B0.move === 'maul' || B0.move === 'toss') { const a = Math.sin(clamp(u * 1.6, 0, 1) * Math.PI); m.legs[B0.move === 'maul' && u > 0.5 ? 1 : 0].pv.rotation.x = -1.5 * a; pitch = -0.15 * a; hx = 0.35 * a; if (B0.move === 'toss') { pitch = 0.2 * a; hx = -0.6 * a; } }
    else if (B0.move === 'rear') { const up = sm01(clamp(B0.mt / 0.7, 0, 1)) * (1 - sm01(clamp((B0.mt - 1.05) / 0.2, 0, 1))); pitch = -1.05 * up; lift = 0.4 * up; for (const L of m.legs) if (L.pv.position.z > 0) L.pv.rotation.x = -1.2 * up + Math.sin(B0.mt * 9) * 0.2 * up; if (B0.mt > 1.05 && B0.mt < 1.3) Colo.shake = Math.max(Colo.shake, 0.6); }
    else if (B0.move === 'charge') { pitch = 0.12; hx = 0.3; B0.ph += dt * 6; }
  }
  if (B0.stun > 0) { hx = -0.3 + Math.sin(App.time * 7) * 0.15; }
  m.root.position.set(B0.x, lift, B0.z); m.root.rotation.set(0, B0.yaw, 0);
  m.bod.rotation.set(pitch, 0, Math.sin(App.time * 30) * 0.06 * B0.flinch);
  if (m.neck) m.neck.rotation.y = hx * 0.5; if (m.head) m.head.rotation.z = hx * 0.3;
  if (m.tail) m.tail.rotation.z = Math.sin(App.time * 3 + B0.ph) * 0.3;
};

/* ---------- camera: over your shoulder, framing you both ---------- */
Colo.camera = function (cam, dt) {
  Colo.camObj = cam;   /* (the HUD puts the opponent's bars over its head) */
  const P = Colo.P, E0 = Colo.E; if (!P || !E0) return;
  const tx = P.x - E0.x, tz = P.z - E0.z, tl = Math.hypot(tx, tz) || 1, ux = tx / tl, uz = tz / tl, rx = -uz, rz = ux, d = tl;
  let px, py, pz, lx, ly, lz;
  if (Colo.phase === 'intro') {   /* close on the opponent stepping out of the gate, then round behind you */
    const a = sm01(clamp((Colo.t - 1.6) / 1.8, 0, 1)), fx = E0.x + 4.2, fz = E0.z + 2.2, bx = P.x + ux * 4.6 + rx * 1.2, bz = P.z + uz * 4.6 + rz * 1.2;
    px = lerp(fx, bx, a); pz = lerp(fz, bz, a); py = lerp(1.1, 2.4, a); lx = lerp(E0.x, (P.x * 0.45 + E0.x * 0.55), a); ly = lerp(1.5, 1.15, a); lz = lerp(E0.z, (P.z * 0.45 + E0.z * 0.55), a); }
  else if (Colo.phase === 'ko') { const W = Colo.winner, L = Colo.loser, ang = Colo.t * 0.35 + Math.atan2(ux, uz); const cx = (W.x + L.x) / 2, cz = (W.z + L.z) / 2; px = cx + Math.sin(ang) * 6; pz = cz + Math.cos(ang) * 6; py = 2.4; lx = cx; ly = 0.9; lz = cz; }
  else { const back = 3.6 + Math.min(2.5, d * 0.35), side = 1.15; px = P.x + ux * back + rx * side; pz = P.z + uz * back + rz * side; py = 2.1 + Math.min(1.2, d * 0.12); lx = (P.x * 0.45 + E0.x * 0.55) - rx * 0.3; ly = 1.15; lz = (P.z * 0.45 + E0.z * 0.55) - rz * 0.3; }
  /* keep the camera inside the stands */
  const e = (px / (COLO.A + 1.0)) ** 2 + (pz / (COLO.B + 1.0)) ** 2; if (e > 1) { const s = 1 / Math.sqrt(e); px *= s; pz *= s; py += (1 - s) * 6; }
  if (!Colo.cam) { Colo.cam = new THREE.Vector3(px, py, pz); Colo.look = new THREE.Vector3(lx, ly, lz); }
  const k = 1 - Math.exp(-dt * (Colo.phase === 'fight' ? 5 : 2.5)); Colo.cam.x += (px - Colo.cam.x) * k; Colo.cam.y += (py - Colo.cam.y) * k; Colo.cam.z += (pz - Colo.cam.z) * k; Colo.look.x += (lx - Colo.look.x) * k * 1.4; Colo.look.y += (ly - Colo.look.y) * k; Colo.look.z += (lz - Colo.look.z) * k * 1.4;
  const sh = Colo.shake * 0.06; cam.position.set(Colo.cam.x + (Math.random() - 0.5) * sh, Colo.cam.y + (Math.random() - 0.5) * sh, Colo.cam.z + (Math.random() - 0.5) * sh); cam.lookAt(Colo.look);
  cam.fov = 60; cam.updateProjectionMatrix();
};

/* ---------- the arena around you: sun, braziers, crowd ---------- */
Colo.tick = function (dt) {
  const L = Colo.lights; if (!L) return;
  const sd = env.sunDir; L.sun.position.set(sd.x * 120, Math.max(8, sd.y * 120), sd.z * 120); L.sun.target.position.set(0, 0, 0); L.sun.color.copy(env.sunCol); L.sun.intensity = 3.2 * sstep(-0.02, 0.2, sd.y);
  L.hemi.color.copy(env.zen).lerp(env.hor, 0.4); L.hemi.intensity = lerp(0.35, 1.0, env.day);
  if (L.sky) L.sky.position.copy(Int.cam ? Int.cam.position : _coV.set(0, 0, 0));
  const night = 1 - env.day * 0.85;
  for (const F of Colo.flames || []) { const fl = 0.8 + 0.2 * Math.sin(App.time * 13 + F.ph) + 0.1 * Math.sin(App.time * 31 + F.ph * 2); F.f.scale.set(0.8 * fl, 1.6 * fl, 1); F.L.intensity = (0.6 + 2.2 * night) * fl; }
  if (Colo.crowdU) { Colo.crowdU.uT.value = App.time; Colo.crowdU.uHype.value += (Colo.hype - Colo.crowdU.uHype.value) * Math.min(1, dt * 3); Colo.crowdU.uWave.value = Colo.phase === 'fight' || Colo.phase === 'ko' ? 0 : 1; }
  if (Colo.snd) Colo.snd.g.gain.setTargetAtTime(0.025 + 0.11 * Colo.hype * Colo.hype + (Colo.phase === 'ko' ? 0.08 : 0), Snd.ctx.currentTime, 0.4);
  if (Colo.phase !== 'fight' && Colo.phase !== 'intro' && Colo.phase !== 'ko') { const pass = Colo.fx; for (const fx of pass) if (fx.t < fx.life) { fx.t += dt; if (fx.t >= fx.life) fx.s.visible = false; } }
};

/* ---------- the crowd's voice and the clash of steel ---------- */
Colo.sound = function (on) {
  if (!on) { if (Colo.snd) { try { Colo.snd.s.stop(); } catch (e) { /* ignore */ } Colo.snd = null; } return; }
  if (!Snd.ok || Colo.snd || !Snd.nb) return;
  const ctx = Snd.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = Snd.nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.6; f2.type = 'lowpass'; f2.frequency.value = 1800; g.gain.value = 0.02;
  s.connect(f); f.connect(f2); f2.connect(g); g.connect(Snd.sfx); s.start(); Colo.snd = { s, g };
};
Colo.roar = function (k) { if (!Snd.ok) return; const t = Snd.ctx.currentTime; Snd.noiseHit(t, 1.4 * k + 0.6, 0.18 * k, 0, 900, Snd.sfx); Snd.noiseHit(t + 0.1, 1.2 * k, 0.1 * k, 400, 0, Snd.sfx); };
Colo.clang = function (big) { if (!Snd.ok) return; const t = Snd.ctx.currentTime, f = big ? 1400 : 1100 + Math.random() * 300; Snd.tone(t, f, 0.5, 'triangle', 0.16, 6000, 0.001, Snd.sfx); Snd.tone(t, f * 1.47, 0.35, 'sine', 0.1, 6000, 0.001, Snd.sfx); Snd.noiseHit(t, 0.08, 0.3, 2500, 0, Snd.sfx); };
Colo.thud = function (S) { if (!Snd.ok) return; Snd.punch(S.heavy ? 1.3 : 0.9); if (S.heavy) { const t = Snd.ctx.currentTime; Snd.tone(t, 70, 0.3, 'sine', 0.3, 300, 0.002, Snd.sfx); } };
Colo.growl = function (k) { if (!Snd.ok) return; const t = Snd.ctx.currentTime, f = k === 'lion' ? 90 : k === 'bear' ? 70 : 110; Snd.tone(t, f, 0.9, 'sawtooth', 0.16, 420, 0.05, Snd.sfx); Snd.tone(t + 0.05, f * 1.5, 0.7, 'sawtooth', 0.08, 380, 0.05, Snd.sfx); Snd.noiseHit(t, 0.8, 0.12, 0, 600, Snd.sfx); };
Colo.fanfare = function () { if (!Snd.ok) return; const t = Snd.ctx.currentTime; [392, 523, 659, 784, 659, 784].forEach((f, i) => { Snd.tone(t + i * 0.16, f, 0.32, 'sawtooth', 0.09, 1800, 0.02, Snd.sfx); Snd.tone(t + i * 0.16, f / 2, 0.32, 'square', 0.05, 900, 0.02, Snd.sfx); }); Colo.roar(1); };

/* ---------- words on screen ---------- */
Colo.say = function (m, sec, small) { Colo.msg = m; Colo.msgT = sec || 1.2; Colo.msgSmall = !!small; };
Colo.hint = function () { return Colo.phase === 'fight' ? '<em>Click/J</em> light · <em>Right/K</em> heavy · <em>Q</em> kick · <em>Shift</em> block/parry · <em>Space</em> dodge · <em>R</em> crowd · <em>Esc</em> yield' : ''; };
Colo.hudHtml = function () {
  if (!Colo.P || !Colo.E || Colo.phase === 'done' || !Colo.phase) return Colo.on ? '<div id="coloHud"><div class="coHype"><i style="width:' + Math.round(Colo.hype * 100) + '%"></i><span>The crowd</span></div></div>' : '';
  const P = Colo.P, E0 = Colo.E, now = Colo.clk || 0, G = Colo.gh || (Colo.gh = { p: P.hp, e: E0.hp, t: now, ep: E0, pp: P }), gdt = clamp(now - G.t, 0, 0.1); G.t = now;
  if (G.ep !== E0 || G.pp !== P) { G.ep = E0; G.pp = P; G.p = P.hp; G.e = E0.hp; }
  /* the "damage taken" chunk: it hangs on for a moment where the health was, then drains down to it */
  const lag = (g, v) => (g < v ? v : Math.max(v, g - gdt * 40)); G.p = lag(G.p, P.hp); G.e = lag(G.e, E0.hp);
  const pc = (v, m) => clamp(v / m * 100, 0, 100).toFixed(1), pulse = 0.55 + 0.45 * Math.abs(Math.sin(now * 5));
  const hpBar = (v, g, m) => { const low = v / m < 0.25; return '<div class="coLab"><span>HEALTH</span><span>' + Math.max(0, Math.ceil(v)) + ' / ' + m + '</span></div><div class="coBar hp' + (low ? ' low' : '') + '"' + (low ? ' style="box-shadow:0 0 ' + (14 * pulse).toFixed(0) + 'px rgba(255,40,30,' + pulse.toFixed(2) + ')"' : '') + '><b style="width:' + pc(g, m) + '%"></b><i style="width:' + pc(v, m) + '%"></i></div>'; };
  const stBar = (v, m) => { const out = v < m * 0.15; return '<div class="coLab"><span>STAMINA</span><span>' + (out ? '<em style="opacity:' + pulse.toFixed(2) + '">EXHAUSTED</em>' : Math.max(0, Math.round(v)) + ' / ' + m) + '</span></div><div class="coBar st' + (out ? ' out' : '') + '"><i style="width:' + pc(v, m) + '%"></i></div>'; };
  let over = '';
  /* the opponent's bars over its head, where you are looking anyway */
  const cam = Colo.camObj; if (cam && !E0.ko) { const v = Colo._pv || (Colo._pv = new THREE.Vector3()); cam.updateMatrixWorld(); v.set(E0.x, (E0.y || 0) + (E0.beast ? (E0.beast === 'bear' ? 2.0 : 1.6) : 2.25), E0.z).project(cam);
    if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) { const x = (v.x * 0.5 + 0.5) * window.innerWidth, y = (-v.y * 0.5 + 0.5) * window.innerHeight;
      over = '<div class="coOver" style="left:' + x.toFixed(0) + 'px;top:' + (y - 64).toFixed(0) + 'px"><b>' + E0.name + '</b><div class="coBar hp"><b style="width:' + pc(G.e, E0.hpMax) + '%"></b><i style="width:' + pc(E0.hp, E0.hpMax) + '%"></i></div>' + (E0.beast ? '' : '<div class="coBar st"><i style="width:' + pc(E0.st, E0.stMax) + '%"></i></div>') + '</div>'; } }
  return '<div id="coloHud"><div class="coSide"><div class="coName"><b>YOU</b><small>' + CB_W[P.wpn].name + '</small></div>' + hpBar(P.hp, G.p, P.hpMax) + stBar(P.st, P.stMax) + '</div>' +
    '<div class="coHype"><i style="width:' + Math.round(Colo.hype * 100) + '%"></i><span>The crowd</span></div>' +
    '<div class="coSide r"><div class="coName"><b>' + E0.name.toUpperCase() + '</b><small>' + (Colo.foe ? Colo.foe.title : '') + '</small></div>' + hpBar(E0.hp, G.e, E0.hpMax) + (E0.beast ? '' : stBar(E0.st, E0.stMax)) + '</div>' + over +
    (Colo.msgT > 0 ? '<div class="coMsg' + (Colo.msgSmall ? ' s' : '') + '">' + Colo.msg + '</div>' : '') + '</div>';
};
Colo.css = function () {
  if (document.getElementById('coloCss')) return; const st = document.createElement('style'); st.id = 'coloCss';
  st.textContent = '.coloFight #intDot{display:none!important} .coloFight #intHud{left:0;right:0;top:0;transform:none;min-width:0;max-width:none;background:none;border:0;padding:0} #coloHud{position:fixed;left:0;right:0;top:64px;pointer-events:none;font-family:inherit}' +
    '#coloHud .coSide{position:absolute;top:0;left:20px;width:min(40vw,420px);color:#fff;text-shadow:0 1px 3px #000;background:linear-gradient(180deg,rgba(10,6,4,.78),rgba(10,6,4,.55));border:1px solid rgba(255,210,140,.35);border-radius:8px;padding:8px 12px 10px;box-shadow:0 6px 24px rgba(0,0,0,.45)}#coloHud .coSide.r{left:auto;right:20px}' +
    '#coloHud .coName{display:flex;align-items:baseline;gap:8px}#coloHud .coSide.r .coName{flex-direction:row-reverse}#coloHud .coName b{font:900 20px Georgia,serif;letter-spacing:.06em;color:#ffe2a8}#coloHud .coName small{font-size:12px;opacity:.8}' +
    '#coloHud .coLab{display:flex;justify-content:space-between;font-size:11px;font-weight:800;letter-spacing:.14em;margin-top:7px;opacity:.95}#coloHud .coLab em{font-style:normal;color:#ff7a5a}#coloHud .coSide.r .coLab{flex-direction:row-reverse}' +
    '#coloHud .coBar{position:relative;height:24px;margin-top:3px;background:rgba(0,0,0,.7);border:2px solid rgba(255,255,255,.55);border-radius:5px;overflow:hidden}#coloHud .coBar i,#coloHud .coBar b{position:absolute;top:0;bottom:0;left:0;display:block}#coloHud .coSide.r .coBar i,#coloHud .coSide.r .coBar b{left:auto;right:0}' +
    '#coloHud .coBar.hp i{background:linear-gradient(180deg,#ff6a4a,#d4140c 55%,#9a0a06);box-shadow:inset 0 2px 0 rgba(255,255,255,.35)}#coloHud .coBar.hp b{background:#fff3c8}#coloHud .coBar.hp.low{border-color:#ff4a3a}' +
    '#coloHud .coBar.st{height:14px}#coloHud .coBar.st i{background:linear-gradient(180deg,#9cf06a,#36b02a);box-shadow:inset 0 2px 0 rgba(255,255,255,.3)}#coloHud .coBar.st.out{border-color:#ff9a3a}#coloHud .coBar.st.out i{background:#7a6a50}' +
    '#coloHud .coOver{position:absolute;width:150px;margin-left:-75px;text-align:center;color:#fff;text-shadow:0 1px 3px #000}#coloHud .coOver>b{font-size:13px;font-weight:800;letter-spacing:.06em}#coloHud .coOver .coBar{height:11px;border-width:1px;margin-top:2px}#coloHud .coOver .coBar.st{height:6px}' +
    '@media (max-width:700px){#coloHud .coSide{width:44vw;padding:6px 8px}#coloHud .coName b{font-size:15px}#coloHud .coBar{height:18px}#coloHud .coName small{display:none}}' +
    '#coloHud .coHype{position:absolute;left:50%;top:4px;width:220px;margin-left:-110px;height:10px;background:rgba(0,0,0,.5);border-radius:5px;overflow:hidden;border:1px solid rgba(255,214,120,.4)}#coloHud .coHype i{display:block;height:100%;background:linear-gradient(90deg,#8a5a10,#ffd24a)}#coloHud .coHype span{position:absolute;left:0;right:0;top:12px;text-align:center;font-size:11px;color:#ffe0a0;text-shadow:0 1px 2px #000;letter-spacing:.12em;text-transform:uppercase}' +
    '#coloHud .coMsg{position:absolute;left:0;right:0;top:18vh;text-align:center;font:900 54px Georgia,serif;color:#ffe9b0;text-shadow:0 3px 12px #000,0 0 30px rgba(255,160,40,.6);letter-spacing:.06em}#coloHud .coMsg.s{font-size:28px;top:24vh}' +
    '.coMenu h4{margin:10px 0 6px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.7}.coWs,.coFs{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}.coMenu button{all:unset;cursor:pointer;padding:8px;border-radius:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column;gap:2px;font-size:12px}' +
    '.coMenu button.on{background:rgba(255,190,70,.18);border-color:#ffc04a}.coMenu button i{font-style:normal;font-size:22px}.coMenu button small{opacity:.7}.coMenu button em{font-style:normal;color:#ffc04a}.coMenu button em span{opacity:.25}.coMenu button u{text-decoration:none;opacity:.8}.coMenu .coD{font-size:12px;opacity:.85;margin:6px 0}.coMenu .coK{font-size:11px;opacity:.8}.coMenu .coK em{font-style:normal;color:#ffc04a}.coMenu .coBig{font-size:17px}';
  document.head.appendChild(st);
};
