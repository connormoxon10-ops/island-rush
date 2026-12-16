/* ================= MAIN: boot, game loop ================= */
const tick = () => new Promise((res) => { let d = false; const f = () => { if (!d) { d = true; res(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
const _np2 = {}, _gs2 = {};
const Fx = { speed: 0, damage: 0, chroma: 0, expo: 1 };
const Adapt = { ema: 0.016, cool: 6 };

function makeCarMats() {
  MAT.carHead = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.8) });
  MAT.carTail = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.03, 0.03) });
  MAT.paintPlayer = new THREE.MeshPhysicalMaterial({ color: lc(curColor() || PAINTS[0]), roughness: 0.45, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.16, envMapIntensity: 0.45 });
}
function buildPlayer() {
  car.body = new THREE.Group(); car.ext = buildPlayerCar(CUR, save.car); car.ext.userData.wrec.player = true; car.body.add(car.ext); Dmg.attach(car.ext);
  car.body.add(buildCockpit());
  L.head = new THREE.SpotLight(0xfff0d8, 0, 170, 0.75, 0.8, 1.0); L.head.position.set(0, 0.85, 2.1); car.body.add(L.head);
  L.headT = new THREE.Object3D(); L.headT.position.set(0, -0.3, 40); car.body.add(L.headT); L.head.target = L.headT;
  L.nitro = new THREE.PointLight(0xff8a3a, 0, 3.5, 2); L.nitro.position.set(0, 0.5, -(CUR.hl || 2.3) - 0.6); car.body.add(L.nitro);   /* the glow of the nitro flame */
  scene.add(car.body);
  applyCar(save.car, false);
}
App.applyPaint = function () { Cosm.paintPlayer(); const V = cosView(cosSave().car[save.car]), p = car.ext.userData.paint; p.color.copy(lc(curColor())); if (V.fin && V.fin.val.fin !== 'gloss') applyFinish(p, V.fin.val.fin); };

function applyQuality() {
  Q = QUAL[save.set.quality] || QUAL.high;
  Chunks.radius = Q.view; Chunks.dirty = true;
  L.sun.castShadow = Q.shadow > 0;
  if (Q.shadow > 0 && L.sun.shadow.mapSize.x !== Q.shadow) { L.sun.shadow.mapSize.set(Q.shadow, Q.shadow); if (L.sun.shadow.map) { L.sun.shadow.map.dispose(); L.sun.shadow.map = null; } }
  { const R = Q.shadowR || 110, C = L.sun.shadow.camera; C.left = -R; C.right = R; C.top = R; C.bottom = -R; C.updateProjectionMatrix(); L.sun.shadow.bias = Q.hyper ? -0.00025 : -0.0004; L.sun.shadow.normalBias = Q.hyper ? 0.3 : 0.5; }
  Post.dyn = 1; Adapt.cool = 5; resizeRenderer(); setupMirrorRT(); Env.t = 99;
}
function devReset() {
  Dev.god = Dev.nit = Dev.hud = Dev.hbox = Dev.free = false; Dev.power = Dev.grip = Dev.ts = 1; Dev.paleRate = 1; Dev.paleOut = 'auto'; refreshTune();
}
App.onSetting = function (k) {
  if (k === 'season') Season.apply();
  if (k === 'quality') {   /* Auto: measure again (14_autoq.js); a level picked by hand turns Auto off */
    if (save.set.quality === 'auto') { save.set.autoq = true; save.set.autoPick = null; save.set.quality = 'high'; applyQuality(); AutoQ.start(true); }
    else { save.set.autoq = false; AutoQ.st = 'off'; applyQuality(); }
  }
  else if (k === 'vol') { if (Snd.ok) Snd.master.gain.value = save.set.vol; }
  else if (k === 'hud') UI.setMode(App.mode);
  else if (k === 'dev') { if (!save.set.dev) devReset(); else UI.toast('Developer mode on · Dev tab added to the pause menu', 'info'); UI.tabTo(App.tab); }
};

/* put the car somewhere, at rest */
function spawnAt(x, z, yaw) {
  if (Fly.on) Fly.end();
  if (Boat.on) Boat.end();
  if (AF.fly) AF.land(true);
  if (Foot.on) Foot.board(true);
  const c = car; groundAt(x, z, _gs2);
  c.x = x; c.z = z; c.yaw = yaw; c.vx = c.vz = c.w = c.speed = 0; c.y = _gs2.h; c.vy = c.vyPrev = 0; c.air = false; c.airT = 0; c.pitch = c.roll = 0; c.sY = c.sV = 0;
  c.steer = c.steerIn = 0; c.thr = c.brk = 0; c.gear = 1; c.rpm = 900; c.shift = 0; c.rev = false; c.axL = c.ayL = 0; c.wrecked = 0; c.waterT = 0; c.crashFlag = 0;
  c.safe.x = x; c.safe.z = z; c.safe.yaw = yaw; c.safeT = 1;
  Cam.lookYaw = Cam.lookPitch = 0; Cam.chaseYaw = yaw;
}
App.setCar = function (id) {
  if (Rally.on) { UI.toast('Leave the stage first', 'bad'); return false; }
  if (Drag.on) { UI.toast('Leave the strip first', 'bad'); return false; }
  if (Derby.on) { UI.toast('Leave the bowl first', 'bad'); return false; }
  if (!CAR_BY_ID[id] || !save.owned[id]) return false;
  if (save.jack && id !== save.car) { UI.toast('Stash the stolen ' + Jack.name(save.jack.id) + ' in your garage first', 'bad'); return false; }
  if (Mi) { UI.toast('Finish or abort the run before swapping cars', 'bad'); return false; }
  applyCar(id, true); car.nitro = Math.min(car.nitro, tune.nitroMax); writeSave(); return true;
};
function loadAround(x, z, n) { Chunks.update(x, z, 0); for (let i = 0; i < n && Chunks.pending.length; i++) Chunks.update(x, z, 1); }
App.respawn = function (toRoad) {
  if (Rally.on) { Rally.reset(); return; }
  if (Drag.on) { Drag.again(); return; }
  if (Derby.on) return;   /* no resets in a derby: you are where you got knocked */
  const c = car;
  if (toRoad || !c.safe.x) {
    if (findNearestRoadPoint(c.x, c.z, _np2)) {
      let yaw = Math.atan2(_np2.tx, _np2.tz); if (Math.abs(angDiff(yaw, c.yaw)) > Math.PI / 2) yaw += Math.PI;
      loadAround(_np2.x, _np2.z, 12); spawnAt(_np2.x, _np2.z, yaw); UI.toast('Back on the road', 'info');
    }
  } else { loadAround(c.safe.x, c.safe.z, 12); spawnAt(c.safe.x, c.safe.z, c.safe.yaw); }
};
App.warp = function (m) {
  let yaw = 0;
  if (m.road) { routePos(m, 28, _np2); yaw = Math.atan2(_np2.tx, _np2.tz); }
  else if (m.cps && m.cps[0]) yaw = Math.atan2(m.cps[0].x - m.x, m.cps[0].z - m.z);
  const x = m.x - Math.sin(yaw) * 13, z = m.z - Math.cos(yaw) * 13;
  loadAround(x, z, 14); spawnAt(x, z, yaw); UI.toast('Warped to ' + m.title.replace(/^[^:]+: /, ''), 'info');
};

function placeBody() {
  const c = car, b = car.body; b.position.set(c.x, c.y, c.z); b.rotation.set(-c.pitch, c.yaw, c.roll, 'YXZ'); b.updateMatrixWorld(true);
}
const _tr = new THREE.Vector3(), _td = new THREE.Vector3();
function titleCamera(dt) {
  const c = car, a = App.time * 0.1 + 0.9; placeBody(); car.ext.visible = true; Cockpit.group.visible = false;
  if (Cam.hold) return;   /* screenshots and tests place the camera themselves */
  const R = 8.2; camera.position.set(c.x + Math.sin(a) * R, c.y + 1.7 + Math.sin(App.time * 0.27) * 0.35, c.z + Math.cos(a) * R);
  _td.set(c.x - camera.position.x, 0, c.z - camera.position.z).normalize(); _tr.set(_td.z, 0, -_td.x);
  camera.lookAt(c.x + _tr.x * 2.1, c.y + 0.9, c.z + _tr.z * 2.1);
  if (Math.abs(camera.fov - 52) > 0.1) { camera.fov = 52; camera.updateProjectionMatrix(); }
  Cam.fov = 52;
}

function step(dt) {
  const c = car;
  syncPl();
  if (Park.ride) { Foot.parkCar(c); Park.step(dt); } else if (Para.on) { Foot.parkCar(c); Para.step(dt); syncPl(); } else if (Surf.on) { Foot.parkCar(c); Surf.step(dt); } else if (Fly.on) { Foot.parkCar(c); Fly.step(dt); syncPl(); } else if (Boat.on) { Foot.parkCar(c); Boat.step(dt); syncPl(); } else if (Foot.on) { Foot.parkCar(c); Foot.step(dt); syncPl(); } else { readControls(dt); if (Vit.dead) { c.thr = 0; c.brk = 1; } else Vit.drive(c); }
  const n = Math.min(10, Math.ceil(dt / (1 / 120))), h = dt / n;
  c.crashFlag = 0; c.landImpact = 0; c.hitB = null; Police.ram = false;
  if (Bots.on) Bots.update(dt, Race.refProg());
  if (Heist.ride) Heist.rideStep(dt);   /* in the heist wagon: the train carries the car */
  else for (let i = 0; i < n; i++) { if (BR.hold(c, h)) { /* the Brood, coming apart or splattered, stays put (15_secretbrood.js) */ } else if (AF.fly || AF.su) AF.sub(c, h); else if (AF.mk) AF.mechSub(c, h); else if (AF.spi) AF.spiderSub(c, h); else if (AF.bl) AF.ballSub(c, h); else if (AF.sb) AF.subSub(c, h); else if (AF.bt) AF.boatSub(c, h); else stepCar(h); if (Rally.on) { Rally.sub(c, h); continue; } if (Drag.on) { Drag.sub(c, h); continue; } if (Derby.on) { Derby.sub(c, h); continue; } if (Bots.on) Bots.step(h); if (Dunes.on) Dunes.step(h); if (Gorge.on) Gorge.step(h); if (!AF.mk && !(AF.spi && AF.spMode === 'wall')) { Crash.run(c); collideDyn(c); } if (Rail.built && !Rally.on && !Drag.on && !Derby.on) Rail.collide(c); }
  c.kmh = Math.abs(c.speed) * 3.6;
  Vit.update(dt);   /* health, stamina, food, water, intoxication (07_vit.js) */
  /* impacts */
  const v = c.crashFlag;
  if (v > 2.2 && App.time - c.lastImpact > 0.12 && c.wrecked <= 0) {
    c.lastImpact = App.time; const hpB = c.health;
    if (AF.absorb(c, v)) { /* The Anomaly's force field takes it (15_anomfly.js) */ } else {
    c.health -= Math.pow(v - 2, 1.35) * 1.3 * tune.dmg * (Police.ram ? 0.55 : 1) * (Race.on || Split.on ? 0.4 : Rally.on ? 0.3 : Derby.on ? DD.ARMOUR : 1); Dmg.hit(c, v, hpB - c.health); if (c === car && v > 12 && AF.brood() && !Race.on && !Derby.on) BR.startSplat(c, v);   /* the Brood splatters (15_secretbrood.js) */
    Cam.shake = Math.max(Cam.shake, Math.min(2.5, v * 0.12)); App.dmg = Math.min(1, App.dmg + v / 24);
    Snd.crash(v); sparks(c.cx, c.y + 0.6, c.cz, Math.min(34, Math.round(v * 2.2)), 2 + v * 0.45); if (c.hitB && !Race.on && !Split.on && !Rally.on && !Derby.on && !Drag.on) BDmg.carHit(c, c.hitB, v); if (!devOn('god')) onMissionCrash(v);
    if (!Foot.on && !Race.on && !Split.on && !Rally.on && !Derby.on && !Drag.on) { if (isBike(CUR) && v > 7 && !devOn('god')) Vit.bail(v); else if (v > 6) Vit.hurt((v - 6) * (isBike(CUR) ? 3 : 1.1), 'A hard crash'); }   /* you feel it too; a bike throws you off */
    }
  } else if (v > 0.6 && Math.abs(c.speed) > 6 && c.wrecked <= 0 && !AF.up()) Dmg.scrape(c);
  if (Rumble.soft > 0 && c === car) c.landImpact = Math.min(c.landImpact, 4);   /* the mega jump's landing ramp takes the hit */
  if (c.landImpact > 0 && AF.absorb(c, c.landImpact * 0.6, true)) c.landImpact = 0;
  if (c.landImpact > 0) {
    const li = c.landImpact; Cam.shake = Math.max(Cam.shake, Math.min(2, li * 0.12)); Snd.crash(li * 0.6); sparks(c.x, c.y + 0.2, c.z, 10, 5);
    if (li > 11) { c.health -= (li - 11) * 3 * tune.dmg * (Rally.on ? 0.12 : Derby.on ? DD.ARMOUR : 1); App.dmg = Math.min(1, App.dmg + (Rally.on ? 0.1 : 0.3)); if (!Rally.on && !Derby.on) Vit.hurt((li - 11) * (isBike(CUR) ? 2.5 : 1), 'A heavy landing'); }
  }
  if (devOn('god')) c.health = 100; else if ((Race.on || Split.on || Rally.on || Drag.on) && c.health < 12) c.health = 12;   /* no tow trucks mid-race */
  else if (Derby.on && c.health < 0.5) c.health = 0.5;   /* the derby decides when you are out */
  /* the Brood doesn't get wrecked: it comes apart and pulls itself back together (15_secretbrood.js) */
  if (c === car && AF.brood() && AF.hp0 != null && c.health < AF.hp0 - 0.01 && c.wrecked <= 0 && !devOn('god')) { c.health += (AF.hp0 - c.health) * AF.TOUGH; AF.hp0 = c.health; }   /* it's tough: it takes about a third of any hit */
  if (c === car && c.health <= 0 && c.wrecked <= 0 && AF.brood() && !Foot.on && !Race.on && !Derby.on) BR.startDie();
  if (c === car && AF.brood() && BR.busy()) { c.health = Math.max(c.health, 1); c.landImpact = 0; }   /* nothing hurts a puddle */
  /* wreck */
  if (c.health <= 0 && c.wrecked <= 0) {
    c.health = 0; c.wrecked = 3; Snd.fail(); Dmg.explode(c);
    /* you were in it: the blast hurts, and if it is the end of you the hospital takes over (no tow truck) */
    if (!Foot.on && !Race.on && !Rally.on && !Derby.on && !Drag.on && !devOn('god')) Vit.hurt(isBike(CUR) ? 30 : 45, 'Your car exploded');
    if (Vit.dead) c.wrecked = 30;   /* no mechanic: you are out cold, and the hospital (07_vit.js, 08_int_zhosp.js) brings the car round */
    else if (Wanted.stars > 0 && Police.phase !== 'busted') { Police.arrest('Wrecked while wanted', WANT.fine[Wanted.stars] || 300); c.wrecked = Bust.on ? 900 : 3.4; }
    else if (Tow.begin()) { c.wrecked = 120; UI.banner('DESTROYED', Tow.ufo ? 'Something is coming for it · R to skip' : 'Tow truck on the way · R to skip'); } else UI.banner('WRECKED', 'Calling a tow truck');
    if (Mi && Mi.phase !== 'done') endMission(false, 'WRECKED', ['Your car was destroyed.'], 0);
  }
  if (c.wrecked > 0) {
    if (Tow.on) { if (Tow.update(dt)) Tow.finish(); }
    else { c.wrecked -= dt; if (c.wrecked <= 0) Tow.mechanic(); }
  } else if (Tow.on) Tow.abort();
  /* water */
  if (c.surf.water && !Rumble.fly && !AF.bt && !AF.sb && !AF.bl) {   /* (not while the mega jump carries you over the sea) */
    c.waterT = (c.waterT || 0) + dt; c.vx *= 1 - 1.8 * dt; c.vz *= 1 - 1.8 * dt;
    if (c.waterT > 0.4 && !c.splashed) { c.splashed = true; Snd.splash(); Cam.shake = 1.2; App.dmg = Math.min(1, App.dmg + 0.2); }
    if (c.waterT > 2.2) { c.splashed = false; c.waterT = 0; App.respawn(false); UI.toast('Fished out of the water', 'bad'); }
  } else { c.waterT = 0; c.splashed = false; }
  /* safe spot memory */
  c.safeT -= dt; if (c.safeT <= 0 && c.surf.road && !c.air && !c.surf.water && Math.abs(c.speed) > 2) { c.safe.x = c.x; c.safe.z = c.z; c.safe.yaw = c.yaw; c.safeT = 1; }
  /* nitro */
  if (devOn('nit')) c.nitro = tune.nitroMax; else if (c.nitroUse) c.nitro = Math.max(0, c.nitro - (CARP.nitDrain || 24) * dt); else c.nitro = Math.min(tune.nitroMax, c.nitro + (c.drifting ? 14 : 3.2) * dt);
  if (Rally.on) { Rally.update(dt); carFx(dt); return; }
  if (Drag.on) { Drag.update(dt); carFx(dt); return; }
  if (Derby.on) { Derby.update(dt); carFx(dt); return; }   /* and the derby bowl */   /* so is the drag strip */   /* the stage is its own little world: no traffic, people, police or missions */
  /* world */
  if (!(Fly.on && Fly.agl > 25) && !(Para.on && Para.p.agl > 40)) { updateTraffic(dt); updatePeds(dt); } Police.update(dt); if (Foot.on) Foot.scan(); Fly.scan(); Boat.scan(dt); if (!Rally.on && !Derby.on && !Drag.on) { Rail.update(dt); Heist.update(dt); Surf.update(dt); Surf.visual(dt, App.time); Para.update(); Para.visual(dt, App.time); Zom.update(dt); Timber.update(dt); Rumble.update(dt); Bastion.update(dt); Guards.update(dt); Heli.update(dt); Tank.update(dt); AF.update(dt); Suit.update(dt); Rex.update(dt); Net.update(dt); Park.update(dt); Dunes.update(dt); Gorge.update(dt); Volc.update(dt); Wild.update(dt); } Talk.tick(dt); Rel.tick(dt); Home.tick(dt); Shop.tick(); Wk.tick(); Ven.tick(); Bld.tick(); Race.tick(); Race.update(dt); Split.update(dt); Jack.tick(dt); Fare.tick(dt); Court.tick(dt); updateMission(dt); Story.tick(dt); VM.update(dt); updateGPS(dt);
  if (Waypoint.on && !Mi && Math.hypot(Waypoint.x - Pl.x, Waypoint.z - Pl.z) < 28) { Waypoint.on = false; GPS.t = 0; UI.toast('Destination reached', 'good'); }
  carFx(dt);
}

function adapt(dt) {
  if (window.__noAdapt || App.mode !== 'play') return;
  Adapt.ema += (dt - Adapt.ema) * 0.04; Adapt.cool -= dt; if (Adapt.cool > 0) return;
  if (Adapt.ema > 0.027 && Post.dyn > 0.55) { Post.dyn = Math.max(0.55, Post.dyn - 0.12); resizeRenderer(); Adapt.cool = 2.5; }
  else if (Adapt.ema < 0.0175 && Post.dyn < 1) { Post.dyn = Math.min(1, Post.dyn + 0.06); resizeRenderer(); Adapt.cool = 4; }
}

let last = performance.now(), gaugeT = 0, frameN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (!(dt > 0)) return; dt = Math.min(dt, 0.1);
  if (App.mode === 'load') return;
  AutoQ.begin();
  Pad.poll(dt);   /* menus by gamepad, right-stick look (11_pad.js) */
  /* every mode advances the renderer's frame counter: skinned people only re-upload their skeleton when it changes, so a cutscene that skipped this would freeze everyone in it */
  renderer.info.reset();
  if (App.mode === 'court' || App.mode === 'bust' || App.mode === 'shop' || App.mode === 'venue') huCutTick(dt, App.time + now / 1000);
  if (App.mode === 'court') { Court.frame(dt); return; }
  if (App.mode === 'bust') { Bust.frame(dt); return; }
  if (App.mode === 'shop') { Shop.frame(dt); return; }
  if (App.mode === 'venue') { Ven.frame(dt); return; }
  if (App.mode === 'int') { Int.frame(dt); return; }
  if (App.mode === 'mech') { Mech.frame(dt); return; }
  if (App.mode === 'wk') { Wk.frame(dt); return; }
  if (App.mode === 'photo') { Photo.frame(dt); return; }   /* 11_photo.js */
  if (App.mode === 'replay') { Replay.frame(dt); return; }
  if (App.mode === 'dive') { Dive.frame(dt); return; }
  if (App.mode === 'space') { Orbit.frame(dt); return; }
  if (App.mode === 'station') { Sta.frame(dt); return; }
  if (App.mode === 'tb') { TB.frame(dt); return; }   /* the track builder (08_trackb.js) */
  if (App.mode === 'hatch') { Hatch.frame(dt); return; }
  if (App.mode === 'pale') { Pale.cutFrame(dt); return; }   /* the pale thing has you (15_secretpale.js) */   /* the core hatching in your garage (15_secretlab.js) */
  if (App.mode === 'puzzle') return;   /* the fountain's lock is open on screen */   /* inside the station (15_secretsta.js) */   /* The Anomaly in orbit (15_secretorb.js) */
  if (App.mode === 'ruin' || App.mode === 'rebuild') { Ruin.frame(dt); return; }   /* a claim from the city, or rebuilding what you knocked down (07_ruin.js) */   /* under water (08_dive.js) */
  syncPl();
  frameN++; const c = car; Air.tick(dt); Dock.tick(dt); Track.tick(dt);
  adapt(dt);
  if (App.mode === 'pause' || App.mode === 'vm' || App.mode === 'rlobby' || App.mode === 'gopen') {
    if (frameN % 10 !== 0) return;
    HB.update(); updateEnvironment(App.tod, c, App.time); renderFrame(Fx, App.time); return;
  }
  App.time += dt; Biz.tick(dt);   /* your businesses' tills (08_biz.js) */
  if (save.set.cycle) App.tod = (App.tod + dt * 0.02 * save.set.cycle) % 24;
  App.dmg = Math.max(0, App.dmg - dt * 1.1);
  if (App.mode === 'play') {
    step(dt * (save.set.dev ? Dev.ts : 1)); Dmg.update(dt); Birds.update(dt); Deer.update(dt); Dolph.update(dt); Dive.tick(dt); Fount.tick(dt); WxEv.tick(dt); Ghost.tick(dt); Season.tick(dt); Duty.update(dt); if (car.siren && Duty.on && !Foot.on) Snd.siren(0.5); BDmg.update(dt); Ruin.tick(dt); Quake.tick(dt); Bridge.tick(dt); GOpen.tick(dt); Daily.tick(dt); if (Fly.on) Fly.camera(dt); else if (Park.ride) Park.camera(dt); else if (Para.on) Para.camera(dt); else if (Boat.on) Boat.camera(dt); else if (Surf.on) Surf.camera(dt); else updateCamera(dt, Foot.on ? Foot.fovAdd : 0); AF.camera(dt); if (Foot.on) Foot.camera(dt); Pale.tick(dt);   /* (after the camera and the car's body have moved, so it rides on the car without lagging behind) */ Grap.tick(dt); Net.label();   /* (after the camera, so the crosshair and a shot see the same view) */ if (GAR.edit) Home.camera(dt); Tow.camera(dt); Bust.camera(dt); Vit.cam(); Bridge.cam(dt);
    if (!Cam.dragging) { Cam.lookYaw *= Math.exp(-dt * 4); Cam.lookPitch *= Math.exp(-dt * 4); }
  } else { updateTraffic(dt); updatePeds(dt); Rail.update(dt); if (App.mode === 'cut') Cut.frame(dt); else titleCamera(dt); }
  updateMarkerVis(dt, App.time); Story.visual(dt); Phone.tick(); Shop.visual(dt, App.time); Wk.visual(dt, App.time); Ven.visual(dt, App.time); Col.update(dt, App.time); Dunes.visual(dt); Gorge.visual(dt); Bots.visual(dt); updateParticles(dt); if (Rally.on) Rally.visual(dt); if (Drag.on) Drag.visual(dt); if (Derby.on) Derby.visual(dt); Home.visual(dt); Fly.visual(dt); Boat.visual(dt); VM.visual(dt);
  c.lights = env.lampOn > 0.4;
  updateEnvironment(App.tod, Fly.on ? Fly.focus : Para.on ? Para.p : Boat.on ? Boat.focus : c, App.time); Fly.fog(); Para.fog(); Zom.fog(); AF.fog(); Env.update(dt); updateWheels(dt);
  const k = 0.45 + 0.85 * env.lampOn;   /* lens glow: warm and bright, but kept under white so it doesn't bloom into a blob */
  MAT.carHead.color.setRGB(0.62 * k, 0.57 * k, 0.48 * k); if (Cockpit.screen) Cockpit.screen.color.setRGB(0.05 + 0.12 * env.lampOn, 0.12 + 0.3 * env.lampOn, 0.2 + 0.5 * env.lampOn);   /* the cabin's centre screen glows at night */ MAT.carTail.color.setRGB(0.5 + 1.6 * env.lampOn, 0.025, 0.025); Cosm.tick();
  L.head.intensity += ((c.lights && App.mode === 'play' && !Foot.on && !Fly.on && !Boat.on ? (GAR.inside ? 0.25 : GAR.ok && GAR.dist < 80 ? 7 - 5.2 * Math.min(1, (80 - GAR.dist) / 34) : 7) : 0) - L.head.intensity) * Math.min(1, dt * 6);
  if (Rally.on || Drag.on || Derby.on) { /* no streaming on the stage, the strip or in the bowl */ } else if (devOn('free')) Chunks.update(Dev.fx, Dev.fz, 1); else Chunks.update(Pl.x, Pl.z, Fly.on || (Boat.on && Boat.p && Boat.p.speed > 14) ? 2 : 1);
  HB.update();
  gaugeT -= dt; if (gaugeT <= 0 && Cam.view === 0 && App.mode === 'play' && !Foot.on && !Fly.on && !Boat.on) { gaugeT = 0.05; drawGauges(c.kmh || 0, c.rpm, c.gear, c.nitro, c.health, save.set.units === 'mph', c.lights, c.rev && Math.abs(c.speed) > 0.3); }
  /* post fx */
  const sp = Math.abs(c.speed);
  Fx.speed = App.mode === 'play' ? clamp((sp - 26) / 64, 0, 1) * 0.85 + (c.nitroUse ? 0.3 : 0) : 0;
  Fx.chroma = 0.0012 + Fx.speed * 0.004 + App.dmg * 0.01;
  const dmgFx = App.dmg + (c.health < 25 && App.mode === 'play' ? 0.12 * (0.5 + 0.5 * Math.sin(App.time * 6)) : 0);
  Fx.damage = hasPost ? dmgFx : 0; E.flash.style.opacity = hasPost ? '0' : String(Math.min(1, dmgFx));
  if (App.mode === 'play') { Snd.update(c, dt, Foot.on || Fly.on || Boat.on || Para.on || !!Park.ride); if (Fly.on) Fly.sound(dt); else if (Boat.on) Boat.sound(dt); else if (Para.on) Para.sound(dt); else if (Park.ride) Park.sound(); } else Snd.update(c, dt, true);
  /* the scene graph's matrices once per frame, shared by the mirror and the main view (and the shadow pass inside it) */
  pedLate(); Contact.update(); scene.updateMatrixWorld(); scene.autoUpdate = false; renderMirror(); renderFrame(Fx, App.time); scene.autoUpdate = true; Replay.rec(dt); AutoQ.end(dt);
  if (App.mode === 'play' || App.mode === 'title') UI.update(dt);
  UI.devHud(dt);
}

App.start = function () {
  if (Gate.lock) return;   /* not until the password is in (11_gate.js) */
  News.close();
  if (App.mode !== 'title') return; Vit.load();
  Police.reset(); Snd.init(); AutoQ.start(); Cam.view = save.set.cam != null ? save.set.cam : (window.innerWidth / window.innerHeight < 1 ? 2 : 0); Cam.chaseYaw = car.yaw; Cam.ch = car.y + 2; Cam.fov = save.set.fov; UI.setMode('play');
  if (Story.on) { Story.begin(); return; }
  setTimeout(() => UI.toast('Follow a colored beam to start a run', 'info'), 600);
  setTimeout(() => UI.toast(TouchIn.on ? 'Drag to look · GO starts a run' : 'M map · C camera · Shift nitro', 'info'), 3200);
};

async function boot() {
  Gate.init();   /* the password lock comes up first; the island loads behind it (11_gate.js) */
  News.show();   /* then what's new, over the loading screen (11_news.js) */
  try {
    let first = true; try { first = !localStorage.getItem(SAVE_KEY); } catch (e) { first = true; }
    loadSave(); Season.init(); Duty.restore(); CUR = CAR_BY_ID[save.car] || CARS[0]; refreshTune(); bindUI(); bindInput(); Shop.initUI(); VM.initUI(); Ven.initUI(); Int.initUI(); KIT.initUI(); Pad.init(); UI.resize();
    if (first) { const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; if (coarse) save.set.quality = 'low'; else if (window.innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4) save.set.quality = 'med'; }
    UI.progress(0.03, 'Shaping the island'); await tick();
    genWorld(); Home.setup(); Shop.setup(); Ven.setup(); genMissions(); Season.missions(); Col.setup(); Race.initUI(); Mech.init();
    UI.progress(0.15, 'Starting graphics'); await tick();
    Q = QUAL[save.set.quality] || QUAL.high;
    initRenderer(E.gl); initMaterials(); makeCarMats(); initTreeSources(); initSky(); initLights(); initEnv(); initCarMats(); Env.reg(MAT.paintPlayer); Env.refresh(); initMirror(); initParticles();
    scene.add(Chunks.group); scene.matrixAutoUpdate = false; Chunks.group.matrixAutoUpdate = false;   /* neither ever moves: without this every frame re-forces the whole world's matrices */
    buildFarWorld(); scene.add(Far.group); initMarkers(); Shop.initMarkers(); Ven.initMarkers(); Air.build(); Wk.initMarkers(); Dock.build(); Track.build(); Rail.build(); Heist.setup(); Surf.setup(); Dunes.setup(); Gorge.build(); Volc.build(); Season.build(); Wild.init(); Fly.init(); Boat.init(); VM.init(); buildPlayer(); Home.build(); Home.apply(); Home.refresh();
    applyQuality(); window.addEventListener('resize', () => { resizeRenderer(); });
    UI.progress(0.25, 'Finding the start line'); await tick();
    const T = towns[0]; findNearestRoadPoint(T.cx, T.cz, _np2);
    const x0 = _np2.x, z0 = _np2.z, yaw0 = Math.atan2(_np2.tx, _np2.tz);
    spawnAt(x0, z0, yaw0); car.health = 100; car.nitro = tune.nitroMax;
    Chunks.radius = Q.view; Chunks.dirty = true; Chunks.update(x0, z0, 0); const total = Math.max(1, Chunks.pending.length);
    while (Chunks.pending.length) { Chunks.update(x0, z0, 3); UI.progress(0.28 + 0.5 * (1 - Chunks.pending.length / total), 'Building the world'); await tick(); }
    WorldMap.init(); let done = false;
    while (!done) { done = WorldMap.slice(10); UI.progress(0.78 + 0.18 * (WorldMap.row / WorldMap.S), 'Drawing the map'); await tick(); }
    spawnAt(x0, z0, yaw0); GPS.t = 0;
    for (let i = 0; i < 10; i++) { spawnTrafficOne(); }
    initPeds(); scene.add(Peds.group); Beach.init(); for (let i = 0; i < Math.round((Q.ped || 50) * 0.7); i++) pedSpawn(true);
    try { if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('600 16px Rajdhani'), new Promise((r) => setTimeout(r, 800))]); } catch (e) { /* ignore */ }
    UI.progress(1, 'Ready'); await tick();
    E.tagline.textContent = 'An open island, seven towns and ' + missions.length + ' runs to chase. Pick a beam, or just drive.';
    UI.setMode('title'); Story.initTitle(); Net.initTitle(); Phone.init(); requestAnimationFrame(() => { last = performance.now(); requestAnimationFrame(frame); });
    window.__ready = true; Story.autoStart();
  } catch (err) {
    console.error(err); E.loadmsg.textContent = 'Could not start the 3D view: ' + (err && err.message ? err.message : err); window.__bootError = String(err && err.stack || err);
  }
}
window.__game = { get scene() { return scene; }, Secret, ANOM, AF, AFC, Ufo, Orbit, Sta, BR, Lab, Fount, Puz, Hatch, Inv, Pale, TB, Bastion, BASTION, BS_L, BS_HB, Guards, BSG, Heli, BSH, Tank, TANK, Suit, SUIT, SV, Gorge, GORGE, Rumble, RUMBLE, Timber, TIMB, Ravine, RAVINE, curColor, get CUR() { return CUR; }, Net, NET, Rex, REX, Waypoint, Split, SPLIT, Bridge, BRIDGE, Para, PARA, Park, PARK, Grap, GRAP, Dyn, Zom, ZOM, Fight, Air, GOpen, GOPEN, Gate, GATE, Daily, DAILY_POOL, News, NEWS, segs, NR, nearestRoad, computeRoute, roadPoint, links, ISLE2, FM, Far, bchSite, Quake, Ruin, RUIN_JOBS, AutoQ, Photo, Replay, PH_LOOKS, Dive, Duty, DUTY, pedNodePos, Hosp, renderNow: () => { scene.updateMatrixWorld(); renderFrame(Fx, App.time); }, Birds, Deer, Dolph, townAt, WxEv, WXEV, Ghost, Season, SEASONS, BDmg, SolidLast, Biz, BIZ, Pad, PedV, Colo, COLO, CO_FOES, Cbt, CB_W, CB_MOVES, Contact, RoadU, Gym, GYM_M, Dates, SIDE, Vit, VIT, Moto, isBike, BV, bvStyle, Wild, WILD_KINDS, Casino, csVal, csSlotPay, csRouletteWin, Cockpit, ckThemeOf, Story, STORY, SIDE, Phone, Cut, PLAY_MODE, endMission, Volc, VOLC, VOL, volcLift, volcLakeY, DEV_PLACES, Int, Bld, INT_KINDS, Jail, intSave, BankJob, KIT, kitDef, kitParts, kitDefault, HEIST_PRIZES, Part, L, Surf, Dunes, Rail, Beach, Heist, Wanted, GAR, terrainHeight, NR, Derby, DD, applyCar, buildCarModel, CAR_BY_ID, Env, get renderer() { return renderer; }, writePeds, Cam, Human, HU, Peds, Foot, Setup, TU, TU_PRESETS, CARS, CARP, tune, Drag, DG, DG_TIERS, Rally, RR, RY, RY_STAGES, RYG, RW, RY_FEATS, WK, Wk, WkF, WKSim, WKG, WKS, WkE, qfromAxes3, Dmg, Mech, RACE_DIFF, Wreck, Jack, JACK_MODELS, Race, Bots, Crash, newCarState, Track, TRK, Col, COLK, Ven, VDEF, venSave, VM, VMD, VMK, towns, roads, Dock, MARINA, Boat, Boats, BSPEC, HB, solidHit, TREE, Air, AIR, Fly, Planes, PSPEC, Rel, REL_ROSTER, Shop, COS, Cosm, Biome, Weather, REG, Bust, CR, Fight, Police, Wanted, WANT, footBlockedAt, findNearestRoadPoint, Tow, GAR, Home, GP, Foot, Talk, Fare, Pl, pedHit, getMoney: () => save.money, get save() { return save; }, getLaw: () => save.law, Court, CR, Peds, pedSpawn, Dyn, abortMission, stepSim: step, frame, Env, Wheels, updateWheels, updateCamera, groundAt, buildCarModel, carSpec, TRAFFIC_DEFS, secAt, disposeCar, THREE_: THREE, TREE, GB, addTree, addGrass, terrainHeight, fbm, noise2, sstep, Dev, devReset, CARS, CAR_BY_ID, applyCar, stepCar, CARP, roads, loadAround, carThumb, car, App, UI, Chunks, Post, Cam, Keys, missions, towns, spawnAt, get Mi() { return Mi; }, startMission, applyQuality, get renderer() { return renderer; }, get scene() { return scene; }, get camera() { return camera; }, Snd, WorldMap, MView, Mirror, MAT, Cockpit, Q: () => Q, hasPost: () => hasPost, key(code, down) { Keys[code] = down; if (down) onKey(code); }, tune };
boot();
