/* ================= COMBAT: fluid, physical fighting for the game's Humans =================
   A fighter is a Human (06_human.js) driven through 25 pose channels (shoulders, elbows, forearm twist, wrists, the lean, twist and side-bend of
   the trunk, the hips, thighs, knees, the head) instead of bone by bone. Every frame a TARGET pose is built in layers:
     stance     the weapon's guard (fists high, a blade cocked, a spear levelled, a hammer across the body), breathing and a slow weight shift;
     footwork   a step cycle driven by the fighter's real velocity: forward, back and sideways, knees lifting, the hips bobbing over the feet;
     move       the attack, kick, dodge, block or reaction being played: keyframes on some channels, eased, with the trunk winding up before the arm
                and following through after it;
     look       the head and eyes stay on the opponent whatever the body does.
   The body then CHASES that target through damped springs (each channel its own stiffness: legs quick, trunk heavy, arms snappy, a strike's keys
   stiffer still), so motion overshoots and settles like muscle instead of snapping between poses. Hits add impulses straight into the springs:
   the head snaps, the trunk recoils, the knees give. Knockouts hand the body to the ragdoll.
   Moves carry their own hit window, reach, arc, damage, poise damage, knockback, lunge and stamina cost; weapons carry their move lists.
   Used by the colosseum (08_int_zcolo.js). */
const CB_CH = ['aL', 'aR', 'sL', 'sR', 'eL', 'eR', 'tL', 'tR', 'wL', 'wR', 'yL', 'yR', 'lean', 'twist', 'roll', 'hipY', 'thL', 'thR', 'kL', 'kR', 'lsL', 'lsR', 'crouch', 'hy', 'hp'];
const CBI = {}; CB_CH.forEach((n, i) => { CBI[n] = i; });
const CBN = CB_CH.length;
/* spring frequency (Hz) and damping per channel: arms snappy and a little springy, the trunk heavier, legs quick, the head steady */
const CB_HZ = [6.5, 6.5, 6, 6, 7, 7, 6, 6, 7, 7, 5, 5, 3.6, 4.2, 3.6, 4, 7.5, 7.5, 8, 8, 6, 6, 4.5, 5, 5];
const CB_Z = [0.55, 0.55, 0.6, 0.6, 0.55, 0.55, 0.65, 0.65, 0.6, 0.6, 0.7, 0.7, 0.62, 0.58, 0.62, 0.66, 0.72, 0.72, 0.7, 0.7, 0.7, 0.7, 0.68, 0.8, 0.8];
const CB_REST = { aL: 0.06, aR: 0.06, sL: 0.06, sR: 0.06, eL: 0.2, eR: 0.2, kL: 0.04, kR: 0.04 };
function cbPose(o, base) { const P = base ? Float32Array.from(base) : new Float32Array(CBN); if (!base) for (const k in CB_REST) P[CBI[k]] = CB_REST[k]; for (const k in o) P[CBI[k]] = o[k]; return P; }

/* ---------- weapons: how each is held, how far it reaches, what it does ---------- */
const CB_GUARD = {
  fists: cbPose({ aL: 0.78, eL: 2.05, sL: 0.12, tL: 0.55, wL: 0.15, aR: 0.62, eR: 2.2, sR: 0.14, tR: -0.55, wR: 0.15, lean: 0.12, twist: -0.28, thL: 0.32, thR: -0.2, kL: 0.36, kR: 0.32, hp: -0.12, lsL: 0.05, lsR: 0.08 }),
  sword: cbPose({ aL: 0.6, eL: 1.75, sL: 0.18, tL: 0.6, aR: 0.55, eR: 1.3, sR: 0.08, tR: -0.15, wR: 0.35, lean: 0.1, twist: -0.32, thL: 0.32, thR: -0.24, kL: 0.36, kR: 0.32, hp: -0.06, lsL: 0.05, lsR: 0.08 }),
  shield: cbPose({ aL: 0.95, eL: 1.55, sL: 0.08, tL: 1.1, aR: 0.4, eR: 1.65, sR: 0.28, tR: 0.0, wR: 0.55, lean: 0.14, twist: -0.12, thL: 0.36, thR: -0.25, kL: 0.4, kR: 0.34, hp: -0.06, lsL: 0.06, lsR: 0.1 }),
  axe: cbPose({ aL: 0.6, eL: 1.7, sL: 0.2, tL: 0.6, aR: 0.95, eR: 1.6, sR: 0.25, tR: -0.1, wR: 0.5, lean: 0.12, twist: -0.3, thL: 0.32, thR: -0.24, kL: 0.38, kR: 0.33, hp: -0.06, lsL: 0.05, lsR: 0.08 }),
  spear: cbPose({ aL: 0.95, eL: 0.7, sL: -0.05, tL: 0.95, aR: 0.28, eR: 1.45, sR: 0.3, tR: 0.0, wR: 0.15, lean: 0.16, twist: -0.6, thL: 0.38, thR: -0.3, kL: 0.4, kR: 0.34, hp: -0.04, lsL: 0.04, lsR: 0.1 }),
  hammer: cbPose({ aL: 0.85, eL: 1.15, sL: -0.45, tL: 0.6, aR: 0.55, eR: 1.3, sR: -0.25, tR: 0.2, wR: 0.4, lean: 0.14, twist: -0.4, thL: 0.34, thR: -0.26, kL: 0.4, kR: 0.34, hp: -0.04, lsL: 0.06, lsR: 0.1 })
};
/* moves: dur (s), keys [[t, {channel: value}]], hit [t0, t1], reach (m from the body), arc (half-angle), dmg, poise, kb (knockback m/s), st (stamina),
   lunge [t0, t1, metres], spin (turns), heavy (breaks a guard), next (the move a second press chains into) and when (from what time it may). */
const CB_MOVES = {
  /* fists */
  jab: { dur: 0.36, keys: [[0.07, { aL: 1.5, eL: 0.12, sL: 0.02, tL: 0.15, wL: 0, twist: 0.12, lean: 0.2, hy: -0.15 }], [0.17, { aL: 1.45, eL: 0.18 }]], hit: [0.06, 0.15], reach: 1.2, arc: 0.7, dmg: 6, poise: 9, kb: 1.0, st: 6, lunge: [0.0, 0.1, 0.22], stiff: 2.2, next: 'cross', when: 0.16, snd: 'jab' },
  cross: { dur: 0.42, keys: [[0.04, { twist: -0.45, aR: 0.55, eR: 2.1 }], [0.13, { aR: 1.55, eR: 0.08, sR: 0.0, tR: -0.15, twist: 0.5, lean: 0.3, thR: -0.42, kR: 0.14, hipY: 0.25 }], [0.24, { aR: 1.45, eR: 0.15 }]], hit: [0.1, 0.19], reach: 1.3, arc: 0.6, dmg: 9, poise: 14, kb: 1.4, st: 8, lunge: [0.04, 0.14, 0.3], stiff: 2.2, next: 'hook', when: 0.2, snd: 'cross' },
  hook: { dur: 0.5, keys: [[0.09, { aL: 0.85, eL: 1.65, sL: 1.0, tL: 0.0, twist: 0.38, lean: 0.06 }], [0.21, { aL: 1.35, eL: 1.5, sL: 0.15, tL: 0.3, twist: -0.75, lean: 0.2, hipY: -0.3, kL: 0.5 }], [0.32, { aL: 1.15, eL: 1.6, sL: -0.2, twist: -0.85 }]], hit: [0.17, 0.27], reach: 1.15, arc: 1.2, dmg: 11, poise: 18, kb: 1.6, st: 10, lunge: [0.08, 0.2, 0.2], stiff: 1.9, next: 'jab', when: 0.32, snd: 'hook' },
  upper: { dur: 0.64, keys: [[0.16, { aR: 0.2, eR: 2.25, sR: 0.1, crouch: 0.14, lean: 0.32, twist: -0.35, kL: 0.6, kR: 0.6 }], [0.31, { aR: 1.95, eR: 1.6, sR: 0.0, tR: -0.4, crouch: -0.04, lean: -0.08, twist: 0.38, hp: -0.25, kL: 0.15, kR: 0.15 }], [0.44, { aR: 2.1, eR: 1.5 }]], hit: [0.27, 0.38], reach: 1.15, arc: 0.7, dmg: 18, poise: 40, kb: 3.2, st: 16, lunge: [0.12, 0.3, 0.35], stiff: 1.8, heavy: 1, launch: 1, snd: 'heavy' },
  haymaker: { dur: 0.78, keys: [[0.24, { aR: 1.3, eR: 1.3, sR: 1.3, twist: 0.75, lean: -0.1, crouch: 0.05, thR: -0.3 }], [0.42, { aR: 1.5, eR: 0.5, sR: -0.4, twist: -0.95, lean: 0.35, hipY: 0.45, thL: 0.55, kL: 0.6 }], [0.56, { aR: 1.2, sR: -0.7, twist: -1.0 }]], hit: [0.36, 0.48], reach: 1.35, arc: 1.3, dmg: 22, poise: 50, kb: 4, st: 18, lunge: [0.25, 0.42, 0.45], stiff: 1.6, heavy: 1, snd: 'heavy' },
  fkick: { dur: 0.62, keys: [[0.14, { thR: 1.15, kR: 1.95, lean: -0.12, crouch: 0.02, aL: 0.95, aR: 0.8 }], [0.27, { thR: 1.5, kR: 0.12, lean: -0.32, hipY: 0.2, crouch: -0.02 }], [0.4, { thR: 1.0, kR: 1.4 }]], hit: [0.23, 0.35], reach: 1.5, arc: 0.6, dmg: 10, poise: 55, kb: 5.5, st: 12, lunge: [0.1, 0.25, 0.25], stiff: 1.9, kick: 1, guardBreak: 1, snd: 'kick' },
  rkick: { dur: 0.78, keys: [[0.18, { thR: 0.9, kR: 2.0, lsR: 0.9, twist: 0.4, lean: -0.2, hipY: 0.6 }], [0.34, { thR: 1.1, kR: 0.25, lsR: 1.35, twist: -0.6, lean: -0.42, hipY: -0.5, roll: 0.35 }], [0.5, { thR: 0.5, kR: 1.2, lsR: 0.4 }]], hit: [0.28, 0.42], reach: 1.6, arc: 1.1, dmg: 16, poise: 45, kb: 4, st: 16, stiff: 1.7, kick: 1, heavy: 1, snd: 'kick' },
  /* one-handed blades: the sword and the axe */
  slash1: { dur: 0.52, keys: [[0.13, { aR: 2.55, sR: 0.75, eR: 1.45, tR: 0.35, wR: 0.7, twist: 0.6, lean: -0.05 }], [0.27, { aR: 1.1, sR: -0.55, eR: 0.35, tR: -0.35, wR: -0.25, twist: -0.7, lean: 0.27, thL: 0.55, kL: 0.6, hipY: -0.2 }], [0.4, { aR: 0.65, sR: -0.7, eR: 0.55, twist: -0.8 }]], hit: [0.2, 0.31], reach: 1.85, arc: 1.3, dmg: 14, poise: 18, kb: 1.4, st: 10, lunge: [0.12, 0.26, 0.35], stiff: 1.9, next: 'slash2', when: 0.34, blade: 1, snd: 'blade' },
  slash2: { dur: 0.52, keys: [[0.12, { aR: 1.0, sR: -0.85, eR: 1.65, tR: -0.7, wR: 0.3, twist: -0.75, lean: 0.05 }], [0.26, { aR: 1.65, sR: 0.95, eR: 0.25, tR: 0.45, wR: 0.0, twist: 0.55, lean: 0.22, thL: 0.5, kL: 0.55, hipY: 0.2 }], [0.4, { aR: 1.25, sR: 1.15, twist: 0.65 }]], hit: [0.19, 0.3], reach: 1.85, arc: 1.3, dmg: 14, poise: 18, kb: 1.4, st: 10, lunge: [0.1, 0.24, 0.3], stiff: 1.9, next: 'thrust', when: 0.34, blade: 1, snd: 'blade' },
  thrust: { dur: 0.5, keys: [[0.14, { aR: 0.55, eR: 2.15, sR: 0.35, tR: 0.0, wR: 0.1, twist: 0.35, lean: -0.06, crouch: 0.04 }], [0.25, { aR: 1.52, eR: 0.04, sR: 0.04, wR: -0.05, twist: -0.6, lean: 0.38, thL: 0.65, kL: 0.75, thR: -0.55, kR: 0.2, crouch: 0.1 }], [0.36, { aR: 1.45, eR: 0.1 }]], hit: [0.2, 0.3], reach: 2.0, arc: 0.45, dmg: 13, poise: 14, kb: 1.6, st: 10, lunge: [0.14, 0.26, 0.65], stiff: 2.1, next: 'slash1', when: 0.34, blade: 1, snd: 'blade' },
  overhead: { dur: 0.86, keys: [[0.3, { aR: 3.0, eR: 1.25, sR: 0.2, tR: 0.0, wR: 0.85, aL: 2.4, eL: 1.2, lean: -0.22, twist: 0.2, crouch: -0.04 }], [0.46, { aR: 1.05, eR: 0.2, wR: -0.45, aL: 0.9, eL: 0.6, lean: 0.5, crouch: 0.18, thL: 0.62, kL: 0.85, thR: -0.4 }], [0.6, { aR: 0.75, eR: 0.35, lean: 0.48 }]], hit: [0.41, 0.53], reach: 1.95, arc: 0.8, dmg: 30, poise: 60, kb: 2, st: 20, lunge: [0.3, 0.46, 0.45], stiff: 1.6, heavy: 1, shake: 1, blade: 1, snd: 'heavyBlade' },
  spin: { dur: 1.0, keys: [[0.22, { aR: 1.4, sR: 1.25, eR: 0.3, wR: 0.2, twist: 0.7, crouch: 0.08, lean: 0.05, aL: 0.9, sL: 0.9 }], [0.6, { aR: 1.45, sR: 1.3, eR: 0.2, twist: -0.3, crouch: 0.12 }], [0.78, { aR: 0.9, sR: 0.6, twist: -0.4 }]], hit: [0.28, 0.62], reach: 2.15, arc: 3.2, dmg: 24, poise: 45, kb: 3, st: 22, spin: [0.24, 0.66, 1], lunge: [0.24, 0.62, 0.6], stiff: 1.6, heavy: 1, blade: 1, snd: 'heavyBlade' },
  bash: { dur: 0.56, keys: [[0.12, { aL: 0.6, eL: 1.9, twist: -0.45, lean: 0.0 }], [0.24, { aL: 1.3, eL: 0.9, sL: 0.2, twist: 0.35, lean: 0.38, thL: 0.6, kL: 0.65, crouch: 0.08 }], [0.36, { aL: 1.2, eL: 1.0 }]], hit: [0.18, 0.3], reach: 1.3, arc: 0.8, dmg: 7, poise: 60, kb: 5.5, st: 12, lunge: [0.1, 0.24, 0.6], stiff: 2.0, guardBreak: 1, snd: 'bash' },
  /* the spear: quick pokes, a sweeping cut, a long lunge */
  poke: { dur: 0.42, keys: [[0.1, { aR: 0.15, eR: 1.75, aL: 0.75, eL: 1.0, twist: -0.45, lean: 0.06 }], [0.2, { aR: 0.85, eR: 0.45, aL: 1.15, eL: 0.15, twist: -0.75, lean: 0.3, thL: 0.5, kL: 0.55 }], [0.3, { aR: 0.6, eR: 0.9 }]], hit: [0.15, 0.25], reach: 2.7, arc: 0.35, dmg: 11, poise: 12, kb: 1.3, st: 8, lunge: [0.08, 0.2, 0.35], stiff: 2.2, next: 'sweep', when: 0.26, blade: 1, snd: 'blade' },
  sweep: { dur: 0.6, keys: [[0.15, { aR: 0.9, sR: 1.0, eR: 1.0, aL: 1.0, sL: 0.5, twist: 0.5, lean: 0.0 }], [0.32, { aR: 1.1, sR: -0.6, eR: 0.6, aL: 0.9, sL: -0.7, twist: -0.95, lean: 0.25, thL: 0.5, kL: 0.6 }], [0.45, { twist: -1.0 }]], hit: [0.24, 0.36], reach: 2.55, arc: 1.25, dmg: 14, poise: 25, kb: 2, st: 12, stiff: 1.8, next: 'poke', when: 0.4, blade: 1, snd: 'blade' },
  lunge: { dur: 0.84, keys: [[0.28, { aR: 0.05, eR: 2.0, aL: 0.6, eL: 1.3, twist: -0.25, lean: -0.15, crouch: 0.12, kL: 0.7, kR: 0.7 }], [0.44, { aR: 1.0, eR: 0.15, aL: 1.25, eL: 0.05, twist: -0.85, lean: 0.55, thL: 0.85, kL: 1.0, thR: -0.7, kR: 0.15, crouch: 0.2 }], [0.6, { lean: 0.5 }]], hit: [0.38, 0.5], reach: 3.0, arc: 0.4, dmg: 26, poise: 45, kb: 3, st: 18, lunge: [0.3, 0.46, 1.4], stiff: 2.0, heavy: 1, blade: 1, snd: 'heavyBlade' },
  /* the warhammer: slow, wide, crushing */
  hswing: { dur: 0.82, keys: [[0.26, { aR: 1.2, sR: 1.2, eR: 0.9, aL: 1.0, sL: 0.6, eL: 1.0, twist: 0.85, lean: -0.05, crouch: 0.05 }], [0.46, { aR: 1.3, sR: -0.5, eR: 0.35, aL: 1.2, sL: -0.9, eL: 0.6, twist: -1.0, lean: 0.25, thL: 0.55, kL: 0.65, hipY: -0.5 }], [0.62, { twist: -1.1, sR: -0.7 }]], hit: [0.38, 0.52], reach: 2.1, arc: 1.4, dmg: 20, poise: 40, kb: 3.5, st: 16, lunge: [0.25, 0.46, 0.4], stiff: 1.6, heavy: 1, snd: 'heavy' },
  slam: { dur: 1.08, keys: [[0.4, { aR: 3.05, eR: 1.0, sR: 0.0, aL: 2.9, eL: 1.0, sL: 0.0, lean: -0.3, crouch: -0.05, twist: 0.0 }], [0.58, { aR: 1.1, eR: 0.2, aL: 1.05, eL: 0.3, lean: 0.75, crouch: 0.3, thL: 0.75, kL: 1.0, thR: -0.4 }], [0.82, { lean: 0.7, crouch: 0.28 }]], hit: [0.52, 0.64], reach: 2.2, arc: 0.7, dmg: 38, poise: 80, kb: 3, st: 26, lunge: [0.4, 0.58, 0.5], stiff: 1.5, heavy: 1, shake: 2, snd: 'slam' },
  /* everyone: dodge, a reaction when hit, a stagger, a guard knocked open, a taunt, a victory */
  dodge: { dur: 0.48, keys: [[0.1, { crouch: 0.22, kL: 0.8, kR: 0.8, lean: 0.25 }], [0.3, { crouch: 0.12, kL: 0.5, kR: 0.5 }]], st: 14, stiff: 1.4, dodge: 1 },
  hurt: { dur: 0.42, keys: [[0.05, { lean: -0.3, hp: 0.3, kL: 0.55, kR: 0.55, crouch: 0.05 }], [0.22, { lean: -0.05 }]], stiff: 1.4, react: 1 },
  stagger: { dur: 1.0, keys: [[0.12, { lean: -0.45, hp: 0.4, aL: 0.4, eL: 0.6, sL: 0.8, aR: 0.5, eR: 0.5, sR: 0.9, kL: 0.6, kR: 0.4, crouch: 0.1, roll: 0.2 }], [0.45, { lean: -0.15, roll: -0.15, kL: 0.4, kR: 0.6, aL: 0.5, sL: 0.5, aR: 0.6, sR: 0.6 }], [0.75, { lean: 0.15, hp: 0.0 }]], stiff: 1.0, react: 1, stagger: 1 },
  broken: { dur: 0.8, keys: [[0.1, { aL: 0.3, eL: 0.5, sL: 0.9, aR: 0.4, eR: 0.5, sR: 1.0, lean: -0.35, hp: 0.2, kL: 0.5, kR: 0.5 }], [0.5, { lean: -0.1 }]], stiff: 1.1, react: 1, stagger: 1 },
  taunt: { dur: 1.3, keys: [[0.2, { aR: 2.9, eR: 0.3, sR: 0.25, aL: 0.6, eL: 1.2, lean: -0.15, hp: 0.35, twist: 0.0 }], [0.55, { aR: 3.0, eR: 0.2, sR: 0.4, aL: 2.8, eL: 0.4, sL: 0.4, hp: 0.4 }], [0.95, { aR: 2.8, aL: 2.6 }]], stiff: 1.0, taunt: 1 },
  win: { dur: 99, keys: [[0.3, { aR: 2.95, eR: 0.25, sR: 0.35, aL: 2.8, eL: 0.35, sL: 0.35, lean: -0.12, hp: 0.4, twist: 0, thL: 0.05, thR: -0.05, kL: 0.05, kR: 0.05 }]], stiff: 0.8, taunt: 1 }
};
const CB_W = {
  fists: { name: 'Bare fists', guard: 'fists', light: ['jab', 'cross', 'hook'], heavy: 'haymaker', alt: 'upper', kick: 'fkick', kick2: 'rkick', speed: 1.1, dmg: 1, block: 0.7, ico: '👊', desc: 'Fast combos: jab, cross, hook; a haymaker and an uppercut; front and round kicks. Light on your feet, weak against steel.' },
  sword: { name: 'Gladius', guard: 'sword', light: ['slash1', 'slash2', 'thrust'], heavy: 'overhead', kick: 'fkick', speed: 1, dmg: 1, block: 0.8, mesh: 'gladius', ico: '🗡', desc: 'The legionary\'s short sword: a forehand, a backhand and a thrust that flow into each other, and an overhead cleave.' },
  shield: { name: 'Gladius & scutum', guard: 'shield', light: ['slash1', 'thrust', 'slash2'], heavy: 'overhead', kick: 'bash', speed: 0.92, dmg: 0.9, block: 0.95, mesh: 'gladius', off: 'scutum', ico: '🛡', desc: 'Sword and a tall shield: blocks almost everything, and the shield bash knocks guards open.' },
  axe: { name: 'War axe', guard: 'axe', light: ['slash1', 'slash2'], heavy: 'spin', kick: 'fkick', speed: 0.9, dmg: 1.25, block: 0.65, mesh: 'axe', ico: '🪓', desc: 'Heavy chops and a whirling spin that hits all round you. Hard on guards, slow to recover.' },
  spear: { name: 'Spear', guard: 'spear', light: ['poke', 'sweep'], heavy: 'lunge', kick: 'fkick', speed: 1, dmg: 1, block: 0.7, mesh: 'spear', ico: '🔱', desc: 'The longest reach in the arena: keep them at the point, sweep them back, and a lunge from three metres.' },
  hammer: { name: 'Warhammer', guard: 'hammer', light: ['hswing'], heavy: 'slam', kick: 'fkick', speed: 0.85, dmg: 1.3, block: 0.75, mesh: 'hammer', ico: '🔨', desc: 'Slow, wide and crushing: every swing staggers, and the overhead slam shakes the sand.' }
};
const CB_WLIST = ['fists', 'sword', 'shield', 'axe', 'spear', 'hammer'];

/* ---------- weapon models (attached to the hand bones) ---------- */
const CBM = {};
function cbMats() {
  if (CBM.steel) return CBM;
  const std = (c, r, m) => { const o = new THREE.MeshStandardMaterial({ color: lc(c), roughness: r, metalness: m }); if (typeof Env !== 'undefined' && Env.reg) Env.reg(o); return o; };
  CBM.steel = std(0xc8ccd2, 0.28, 0.9); CBM.dark = std(0x4a4c52, 0.45, 0.8); CBM.gold = std(0xd8a838, 0.3, 0.9); CBM.wood = std(0x6a4224, 0.7, 0); CBM.leather = std(0x4a2a16, 0.8, 0); CBM.red = std(0x8a1a14, 0.75, 0); CBM.bronze = std(0xb07a3a, 0.35, 0.85);
  return CBM;
}
/* a weapon's group: the grip at the origin, the blade or head along +z (forward out of a closed fist when the arm hangs down) */
function cbWeaponMesh(kind) {
  const M = cbMats(), g = new THREE.Group(), add = (geo, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; g.add(o); return o; }, H = Math.PI / 2;
  if (kind === 'gladius') {
    add(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 8), M.wood, 0, 0, 0, H);   /* grip */
    add(new THREE.SphereGeometry(0.032, 10, 8), M.gold, 0, 0, -0.08);   /* pommel */
    add(new THREE.BoxGeometry(0.12, 0.03, 0.03), M.gold, 0, 0, 0.08);   /* guard */
    const bl = new THREE.Shape(); bl.moveTo(-0.028, 0); bl.lineTo(-0.032, 0.42); bl.lineTo(-0.02, 0.5); bl.lineTo(0, 0.56); bl.lineTo(0.02, 0.5); bl.lineTo(0.032, 0.42); bl.lineTo(0.028, 0); bl.lineTo(-0.028, 0);
    const bg = new THREE.ExtrudeGeometry(bl, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }); bg.translate(0, 0, -0.004);
    add(bg, M.steel, 0, 0, 0.09, H); g.userData.len = 0.66;
  } else if (kind === 'axe') {
    add(new THREE.CylinderGeometry(0.02, 0.024, 0.72, 8), M.wood, 0, 0, 0.26, H);
    const hd = new THREE.Shape(); hd.moveTo(0, -0.05); hd.lineTo(0.06, -0.06); hd.quadraticCurveTo(0.2, -0.14, 0.22, -0.02); hd.lineTo(0.22, 0.12); hd.quadraticCurveTo(0.2, 0.2, 0.06, 0.1); hd.lineTo(0, 0.09); hd.lineTo(0, -0.05);
    const hg = new THREE.ExtrudeGeometry(hd, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 }); hg.translate(0, 0, -0.01);
    add(hg, M.steel, 0.0, 0.0, 0.52, H, 0, 0); add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), M.dark, 0, 0, 0.56, H); g.userData.len = 0.72;
  } else if (kind === 'spear') {
    add(new THREE.CylinderGeometry(0.018, 0.02, 2.2, 8), M.wood, 0, 0, 0.55, H);
    add(new THREE.ConeGeometry(0.045, 0.3, 4), M.steel, 0, 0, 1.78, H); add(new THREE.CylinderGeometry(0.024, 0.024, 0.08, 8), M.bronze, 0, 0, 1.61, H); add(new THREE.ConeGeometry(0.025, 0.1, 6), M.bronze, 0, 0, -0.58, -H);
    g.userData.len = 1.95;
  } else if (kind === 'hammer') {
    add(new THREE.CylinderGeometry(0.024, 0.028, 1.15, 8), M.wood, 0, 0, 0.32, H);
    add(new THREE.BoxGeometry(0.15, 0.15, 0.3), M.dark, 0, 0, 0.88, 0, H, 0); add(new THREE.BoxGeometry(0.17, 0.17, 0.04), M.steel, 0.15, 0, 0.88, 0, H, 0); add(new THREE.ConeGeometry(0.06, 0.18, 4), M.dark, -0.2, 0, 0.88, 0, 0, H);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), M.leather, 0, 0, 0.0, H); g.userData.len = 0.95;
  } else if (kind === 'scutum') {   /* a curved tall shield, red with a gold boss and trim; held on the forearm */
    const sh = new THREE.CylinderGeometry(0.62, 0.62, 1.05, 16, 1, true, -0.55, 1.1), m = new THREE.MeshStandardMaterial({ color: lc(0x9a1e18), roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide });
    const o = new THREE.Mesh(sh, m); o.position.set(0, -0.05, -0.55); o.castShadow = true; g.add(o);
    add(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.gold, 0, -0.05, 0.07, H);
    for (const y of [-0.57, 0.47]) add(new THREE.BoxGeometry(0.62, 0.03, 0.03), M.gold, 0, y, 0.03);
    g.userData.len = 0.4;
  }
  g.userData.kind = kind; return g;
}
/* gladiator kit on a body: a crested helmet, an armguard on the weapon arm, a belt, greaves */
function cbArmour(h, o) {
  const M = cbMats(), b = h.b, parts = [], add = (bone, geo, m, x, y, z, rx, ry, rz, sx, sy, sz) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.set(rx || 0, ry || 0, rz || 0); if (sx) k.scale.set(sx, sy, sz); k.castShadow = true; bone.add(k); parts.push(k); return k; };
  if (o.helm) {
    add(b.head, new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), o.helm === 'gold' ? M.gold : M.bronze, 0, 0.1, 0.0, 0, 0, 0, 1, 1.05, 1.1);
    add(b.head, new THREE.CylinderGeometry(0.16, 0.16, 0.012, 20), o.helm === 'gold' ? M.gold : M.bronze, 0, 0.07, 0.0);   /* brim */
    if (o.crest !== false) add(b.head, new THREE.BoxGeometry(0.03, 0.1, 0.28), o.crestM || M.red, 0, 0.27, -0.02);
    if (o.visor) for (let i = -2; i <= 2; i++) add(b.head, new THREE.BoxGeometry(0.006, 0.08, 0.006), M.dark, i * 0.02, 0.07, 0.125);
  }
  if (o.manica) { for (let k = 0; k < 4; k++) add(b.elR, new THREE.CylinderGeometry(0.052 - k * 0.003, 0.055 - k * 0.003, 0.07, 10), M.steel, 0, -0.04 - k * 0.065, 0); add(b.armR, new THREE.SphereGeometry(0.085, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.steel, 0.02, 0.0, 0, 0, 0, -0.4); }
  if (o.belt) { add(b.hips, new THREE.TorusGeometry(0.165, 0.025, 6, 20), o.belt === 'gold' ? M.gold : M.leather, 0, 0.05, 0, Math.PI / 2, 0, 0, 1, 0.75, 1); }
  if (o.greaves) for (const k of ['knL', 'knR']) add(b[k], new THREE.CylinderGeometry(0.058, 0.05, 0.3, 10, 1, true, -1.3, 2.6), M.bronze, 0, -0.2, 0.0);
  return parts;
}

/* ---------- a fighter ---------- */
const Cbt = {};
Cbt.make = function (h, o) {
  const F = { h, x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0, wpn: o.wpn || 'fists', hpMax: o.hp || 100, hp: o.hp || 100, stMax: o.st || 100, st: o.st || 100, poise: 0, poiseMax: o.poise || 60,
    move: null, mt: 0, mv: null, hitDone: false, block: false, blockT: 0, stun: 0, ko: false, inv: 0, freeze: 0, ph: 0, combo: 0, comboT: 0, queue: null, spinYaw: 0,
    x0: cbPose({}), v: new Float32Array(CBN), tg: new Float32Array(CBN), init: false, kick: 0, speed: o.speed || 1, power: o.power || 1, name: o.name || '', seed: o.seed || Math.random() * 10, r: 0.42, mesh: null, off: null, armour: [] };
  Cbt.arm(F, F.wpn); return F;
};
/* give a fighter a weapon (and the shield, for the shield set) */
Cbt.arm = function (F, w) {
  const h = F.h, W = CB_W[w] || CB_W.fists; F.wpn = w;
  for (const k of ['mesh', 'off']) if (F[k]) { F[k].parent && F[k].parent.remove(F[k]); F[k] = null; }
  if (W.mesh) { const g = cbWeaponMesh(W.mesh); g.position.set(0, -0.075, 0.015); h.b.handR.add(g); F.mesh = g; }
  if (W.off) { const g = cbWeaponMesh(W.off); h.b.chest.add(g); F.off = g; }   /* the shield rides on the shield side of the chest, upright; it comes across and forward with the arm (Cbt.apply) */
};
/* start a move (false if busy or out of breath) */
Cbt.can = function (F) { return !F.ko && F.stun <= 0 && (!F.move || (F.mv && F.mv.next && F.mt >= F.mv.when) || (F.mv && (F.mv.taunt || F.mv.react) && !F.mv.stagger)); };
Cbt.start = function (F, name, dir) {
  const M = CB_MOVES[name]; if (!M || F.ko) return false; if (M.st && F.st < M.st * 0.5) return false;
  F.move = name; F.mv = M; F.mt = 0; F.hitDone = false; F.st -= M.st || 0; F.block = false; F.spinYaw = 0;
  if (M.dodge) { const d = dir || [0, -1]; F.dodgeV = [d[0], d[1]]; F.inv = 0.3; }
  return true;
};
/* the next attack of the weapon's chain (light), its heavy, its kick */
Cbt.attack = function (F, kind) {
  const W = CB_W[F.wpn] || CB_W.fists;
  if (kind === 'light') {
    let nm = W.light[0]; if (F.mv && F.mv.next && F.mt >= F.mv.when && W.light.includes(F.mv.next)) nm = F.mv.next; else if (F.comboT > 0) nm = W.light[F.combo % W.light.length];
    if (!Cbt.can(F)) { F.queue = 'light'; return false; }
    if (Cbt.start(F, nm)) { F.combo = W.light.indexOf(nm) + 1; F.comboT = 0.9; return true; }
  } else if (kind === 'heavy') { if (!Cbt.can(F)) { F.queue = 'heavy'; return false; } return Cbt.start(F, W.alt && F.comboT > 0 ? W.alt : W.heavy); }
  else if (kind === 'kick') { if (!Cbt.can(F)) { F.queue = 'kick'; return false; } return Cbt.start(F, W.kick2 && F.comboT > 0 && F.mv && F.mv.kick ? W.kick2 : W.kick); }
  return false;
};
/* what a move is doing now: { on: in its hit window } */
Cbt.active = function (F) { const M = F.mv; return !!(M && M.hit && !F.hitDone && F.mt >= M.hit[0] && F.mt <= M.hit[1]); };
/* the current move's numbers, scaled by the weapon and the fighter */
Cbt.stats = function (F) { const M = F.mv, W = CB_W[F.wpn] || CB_W.fists; return { reach: M.reach, arc: M.arc, dmg: M.dmg * W.dmg * F.power, poise: M.poise * (M.heavy ? 1.2 : 1), kb: M.kb, heavy: !!M.heavy || !!M.guardBreak, guardBreak: !!M.guardBreak, kick: !!M.kick, blade: !!M.blade, shake: M.shake || 0 }; };
/* a hit lands on F from direction (ux, uz) (unit, attacker to F) */
Cbt.hurt = function (F, ux, uz, S, blocked) {
  const V = F.v, k = blocked ? 0.35 : 1, side = Math.sign(Math.sin(F.yaw) * uz - Math.cos(F.yaw) * ux) || 1;
  /* straight into the springs: the head snaps, the trunk recoils away from the blow, the knees give */
  V[CBI.lean] -= 7 * k; V[CBI.hp] += 9 * k; V[CBI.twist] += side * 6 * k; V[CBI.roll] += side * 3.5 * k; V[CBI.crouch] += 1.2 * k; V[CBI.kL] += 5 * k; V[CBI.kR] += 5 * k; V[CBI.hy] += side * 6 * k;
  F.vx += ux * S.kb * (blocked ? 0.5 : 1); F.vz += uz * S.kb * (blocked ? 0.5 : 1);
  if (blocked) { F.st -= S.dmg * 0.9 + (S.heavy ? 14 : 4); if (S.guardBreak || F.st <= 0) { F.st = Math.max(0, F.st); Cbt.start(F, 'broken'); F.stun = 0.75; return 'broken'; } return 'blocked'; }
  F.hp -= S.dmg; F.poise += S.poise;
  if (F.hp <= 0) { F.hp = 0; F.ko = true; F.move = null; F.mv = null; return 'ko'; }
  if (F.poise >= F.poiseMax) { F.poise = 0; Cbt.start(F, 'stagger'); F.stun = 0.9; return 'stagger'; }
  if (!F.mv || !F.mv.heavy || F.mt > F.mv.hit[1]) { Cbt.start(F, 'hurt'); F.stun = 0.22; }   /* heavy swings are not interrupted mid-swing (hyper armour) */
  return 'hit';
};

/* ---------- per frame ---------- */
const _cbT = new Float32Array(CBN);
/* advance the move, stamina, recoveries; movement (vx, vz) is the owner's, a move's lunge and a dodge add to it */
Cbt.update = function (F, dt) {
  if (F.freeze > 0) { F.freeze -= dt; return; }
  F.comboT -= dt; F.inv -= dt; F.stun -= dt; F.poise = Math.max(0, F.poise - dt * 12);
  F.blockT = F.block ? F.blockT + dt : 0;
  F.st = Math.min(F.stMax, F.st + dt * (F.block ? 6 : F.move ? 4 : 16));
  const M = F.mv;
  if (M) {
    const sp = M.react || M.dodge ? 1 : (CB_W[F.wpn] || CB_W.fists).speed * F.speed; F.mt += dt * sp;
    if (M.lunge && F.mt >= M.lunge[0] && F.mt <= M.lunge[1]) { const v = M.lunge[2] / (M.lunge[1] - M.lunge[0]); F.x += Math.sin(F.yaw) * v * dt * sp; F.z += Math.cos(F.yaw) * v * dt * sp; }
    if (M.dodge && F.mt < 0.34) { const d = F.dodgeV, c = Math.cos(F.yaw), s = Math.sin(F.yaw), v = 7.2 * (1 - F.mt / 0.34); F.x += (s * d[1] + c * d[0]) * v * dt; F.z += (c * d[1] - s * d[0]) * v * dt; }
    if (M.spin && F.mt >= M.spin[0] && F.mt <= M.spin[1]) F.spinYaw = -TAU * M.spin[2] * sm01((F.mt - M.spin[0]) / (M.spin[1] - M.spin[0])); else if (M.spin && F.mt > M.spin[1]) F.spinYaw = 0;
    if (F.mt >= M.dur) { F.move = null; F.mv = null; F.spinYaw = 0; if (F.queue && F.stun <= 0) { const q = F.queue; F.queue = null; Cbt.attack(F, q); } }
  } else if (F.queue) { const q = F.queue; F.queue = null; Cbt.attack(F, q); }
};
/* build the target pose and chase it; (lx, lz) the point to look at; mv = [forward, right] speed in m/s for the footwork */
Cbt.pose = function (F, dt, time, lx, lz, fwd, side) {
  const h = F.h, b = h.b, T = _cbT, G = CB_GUARD[(CB_W[F.wpn] || CB_W.fists).guard], sd = F.seed;
  if (F.ko) return;
  T.set(G);
  /* breathing, a slow shift of weight, the guard bobbing */
  const br = Math.sin(time * 2.1 + sd), ws = Math.sin(time * 0.8 + sd * 2);
  T[CBI.lean] += br * 0.02; T[CBI.roll] += ws * 0.03; T[CBI.crouch] += 0.012 + 0.01 * br; T[CBI.aL] += br * 0.03; T[CBI.aR] -= br * 0.025; T[CBI.hipY] += ws * 0.05;
  /* footwork: a step cycle from the real speed; the feet move where the body goes (forward/back and sideways) */
  const spd = Math.hypot(fwd, side), cyc = 1.15;
  F.ph += dt * TAU * Math.max(spd, 0.0) / cyc;
  if (spd > 0.08) {
    const s1 = Math.sin(F.ph), c1 = Math.cos(F.ph), k = Math.min(1, spd / 2.2), f = fwd / (spd || 1), sx = side / (spd || 1), run = clamp((spd - 2.6) / 2, 0, 1);
    T[CBI.thL] += s1 * 0.42 * k * f; T[CBI.thR] -= s1 * 0.42 * k * f;
    T[CBI.lsL] += Math.max(0, -s1) * 0.22 * k * sx; T[CBI.lsR] += Math.max(0, s1) * 0.22 * k * sx;
    T[CBI.kL] += Math.max(0, c1) * 0.6 * k; T[CBI.kR] += Math.max(0, -c1) * 0.6 * k;
    T[CBI.crouch] += Math.abs(c1) * 0.03 * k - 0.02 * k; T[CBI.lean] += f * 0.12 * k + run * 0.15; T[CBI.roll] += c1 * 0.05 * k;
    T[CBI.aL] -= s1 * 0.12 * k * run; T[CBI.aR] += s1 * 0.12 * k * run;
  }
  /* blocking: the guard closes up in front of the face (or the shield comes up) */
  if (F.block && !F.move) {
    const w = F.wpn;
    if (w === 'shield') { T[CBI.aL] = 1.2; T[CBI.eL] = 1.2; T[CBI.sL] = -0.05; T[CBI.tL] = 1.2; T[CBI.twist] = 0.15; }
    else if (w === 'fists') { T[CBI.aL] = 1.0; T[CBI.eL] = 2.4; T[CBI.sL] = -0.15; T[CBI.aR] = 1.0; T[CBI.eR] = 2.4; T[CBI.sR] = -0.15; T[CBI.hp] = -0.25; T[CBI.lean] = 0.2; }
    else if (w === 'spear' || w === 'hammer') { T[CBI.aR] = 1.0; T[CBI.eR] = 1.5; T[CBI.sR] = -0.6; T[CBI.aL] = 1.4; T[CBI.eL] = 1.0; T[CBI.sL] = 0.4; T[CBI.twist] = -0.1; }
    else { T[CBI.aR] = 1.35; T[CBI.eR] = 1.2; T[CBI.sR] = -0.45; T[CBI.tR] = -0.9; T[CBI.wR] = 0.9; T[CBI.aL] = 1.0; T[CBI.eL] = 2.0; T[CBI.twist] = 0.05; }
    T[CBI.crouch] += 0.05; T[CBI.kL] += 0.12; T[CBI.kR] += 0.12;
  }
  /* the move's keys, eased between; before the first key the pose eases out of the stance */
  let stiff = 1; const M = F.mv;
  if (M) {
    stiff = M.stiff || 1; const K = M.keys; let i = 0; while (i < K.length && K[i][0] <= F.mt) i++;
    const pa = i === 0 ? null : K[i - 1][1], pb = i < K.length ? K[i][1] : null, ta = i === 0 ? 0 : K[i - 1][0], tb = i < K.length ? K[i][0] : M.dur;
    const u = sm01(clamp((F.mt - ta) / Math.max(1e-3, tb - ta), 0, 1)), end = M.dur < 50 ? sm01(clamp((M.dur - F.mt) / Math.min(0.22, M.dur * 0.4), 0, 1)) : 1;
    for (let c = 0; c < CBN; c++) {
      const n = CB_CH[c], a = pa && pa[n] != null ? pa[n] : null, bb = pb && pb[n] != null ? pb[n] : null;
      let v = null;
      if (a != null && bb != null) v = a + (bb - a) * u; else if (a != null) v = a + (T[c] - a) * (pb ? u : 0); else if (bb != null) v = T[c] + (bb - T[c]) * u;
      if (v != null) T[c] = T[c] + (v - T[c]) * end;   /* the last stretch hands back to the stance */
    }
  }
  /* the head (and a little of the chest) keeps the opponent in view */
  if (lx != null) { const rel = angDiff(F.yaw + F.spinYaw, Math.atan2(lx - F.x, lz - F.z)); T[CBI.hy] += clamp(rel, -1.1, 1.1) * 0.8; T[CBI.twist] += clamp(rel, -0.6, 0.6) * 0.25; }
  /* springs */
  const X = F.x0, V = F.v;
  if (!F.init) { X.set(T); V.fill(0); F.init = true; }
  if (F.freeze <= 0) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), hdt = Math.min(dt, 0.05) / n;
    for (let s = 0; s < n; s++) for (let c = 0; c < CBN; c++) { const w = TAU * CB_HZ[c] * (c <= 11 || c >= 16 ? stiff : Math.sqrt(stiff)), z = CB_Z[c]; V[c] += (w * w * (T[c] - X[c]) - 2 * z * w * V[c]) * hdt; X[c] += V[c] * hdt; }
  }
  Cbt.apply(F, time);
};
/* the channels onto the bones (same conventions as the pedestrian poses: 07_peds.js) */
Cbt.apply = function (F, time) {
  const h = F.h, b = h.b, X = F.x0, g = (n) => X[CBI[n]];
  const thL = g('thL'), thR = g('thR'), kL = Math.max(0.02, g('kL')), kR = Math.max(0.02, g('kR')), lean = g('lean'), tw = g('twist'), roll = g('roll'), hipY = g('hipY');
  const dL = 0.43 * Math.cos(thL) + 0.43 * Math.cos(thL - kL) + 0.076, dR = 0.43 * Math.cos(thR) + 0.43 * Math.cos(thR - kR) + 0.076, yHip = Math.max(dL, dR) + 0.016 - g('crouch');
  h.root.position.set(F.x, F.y, F.z); h.root.rotation.set(0, F.yaw + F.spinYaw, 0);
  b.hips.position.set(Math.sin(roll) * 0.05, yHip, 0); b.hips.rotation.set(0, hipY + tw * 0.25, roll * 0.5);
  b.tor.position.set(0, 0.085, 0); b.tor.rotation.set(lean * 0.5, tw * 0.35, -roll * 0.4); b.chest.rotation.set(lean * 0.5, tw * 0.45, -roll * 0.3);
  const hy = g('hy') - (hipY + tw) * 0.75, hp = g('hp') - lean * 0.75;
  b.neck.rotation.set(hp * 0.35, hy * 0.35, roll * 0.15); b.head.rotation.set(hp * 0.65, hy * 0.65, roll * 0.2);
  b.armL.rotation.set(-g('aL'), g('yL'), -g('sL')); b.elL.rotation.set(-Math.max(0, g('eL')), g('tL'), 0); b.handL.rotation.set(-g('wL'), 0, -0.04);
  b.armR.rotation.set(-g('aR'), g('yR'), g('sR')); b.elR.rotation.set(-Math.max(0, g('eR')), g('tR'), 0); b.handR.rotation.set(-g('wR'), 0, 0.04);
  if (F.off) { const a = clamp((g('aL') - 0.85) / 0.45, 0, 1), fw = clamp((g('aL') - 1.15) / 0.3, 0, 1); F.off.position.set(-0.3 + 0.2 * a, -0.08 + 0.12 * a, 0.2 + 0.08 * a + 0.22 * fw); F.off.rotation.set(-0.05 - 0.1 * a, 0.35 - 0.35 * a, 0); }
  const lyw = -(hipY + tw * 0.25);
  b.legL.rotation.set(-thL, lyw, -0.04 - g('lsL') - roll * 0.5); b.knL.rotation.set(kL, 0, 0); b.footL.rotation.set(thL - kL, -0.12, 0);
  b.legR.rotation.set(-thR, lyw, 0.04 + g('lsR') - roll * 0.5); b.knR.rotation.set(kR, 0, 0); b.footR.rotation.set(thR - kR, 0.12, 0);
  if (!F.street) { Human.alive(h, 1 / 60, time, F.seed); Human.physics(h, 1 / 60); }
};
/* where the weapon's business end (or the striking fist / foot) is, in the world */
const _cbV = new THREE.Vector3();
Cbt.tip = function (F, out) {
  const M = F.mv, o = out || _cbV, h = F.h;
  if (M && M.kick) { h.b.footR.updateWorldMatrix(true, false); return o.setFromMatrixPosition(h.b.footR.matrixWorld); }
  if (F.mesh && (!M || !M.react)) { F.mesh.updateWorldMatrix(true, false); return o.set(0, 0, (F.mesh.userData.len || 0.5) * 0.85).applyMatrix4(F.mesh.matrixWorld); }
  const hand = M && M.keys && M.keys.some((k) => k[1].aL != null && k[1].aR == null) ? h.b.handL : h.b.handR; hand.updateWorldMatrix(true, false); return o.setFromMatrixPosition(hand.matrixWorld);
};
