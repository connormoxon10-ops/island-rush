/* ================= AUTOMATIC GRAPHICS =================
   With Quality on Auto, the first minute or so of driving picks the level for this machine. After a few seconds to settle, each frame's
   real cost is timed (the frame's work up to a one-pixel GPU sync, so a 60 Hz screen's vsync does not hide how much room is left) for about
   ten seconds of play, ignoring hitches and moments when the world is still streaming in. Too slow (over 20 ms of work: under 50 fps) and it
   drops a level and measures again; lots of room left (under 7.5 ms at a level) and it tries the next one up, keeping it only if that still
   runs in 14 ms. Hyper is only tried from a machine that runs High in under 6 ms. At most four tries, then it settles and says what it
   picked. Choosing a level by hand turns Auto off; choosing Auto again re-runs it. Dynamic resolution is held still while it measures. */
const AQ_ORDER = ['low', 'med', 'high', 'hyper'], AQ_NAME = { low: 'Low', med: 'Medium', high: 'High', hyper: 'Hyper' };
const AutoQ = { st: 'off', t: 0, smp: [], trials: 0, up: null, t0: 0, px: new Uint8Array(4), last: null };

AutoQ.wanted = function () { return save.set.autoq === true && !window.__noAdapt; };
AutoQ.start = function (force) {
  if (!force && !AutoQ.wanted()) return; if (!force && save.set.autoPick) return;   /* already picked for this machine */
  AutoQ.st = 'warm'; AutoQ.t = 0; AutoQ.smp = []; AutoQ.trials = 0; AutoQ.up = null; AutoQ.last = null;
};
AutoQ.begin = function () { if (AutoQ.st === 'measure') AutoQ.t0 = performance.now(); };
/* after the frame is drawn: wait for the GPU to finish it, and count the time */
AutoQ.end = function (dt) {
  if (AutoQ.st === 'off') return;
  if (App.mode !== 'play' || Chunks.pending.length > 6 || dt > 0.25) return;   /* menus, loading the world, a hitch: not a fair sample */
  AutoQ.t += dt;
  if (AutoQ.st === 'warm') { if (AutoQ.t > (AutoQ.trials ? 3 : 6)) { AutoQ.st = 'measure'; AutoQ.t = 0; AutoQ.smp.length = 0; Post.dyn = 1; resizeRenderer(); } return; }
  try { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, AutoQ.px); } catch (e) { /* ignore */ }
  AutoQ.smp.push(performance.now() - AutoQ.t0); Adapt.cool = 2;   /* hold the dynamic resolution where it is */
  if (AutoQ.t > 10 || AutoQ.smp.length > 900) AutoQ.decide();
};
AutoQ.ms = function () { const s = AutoQ.smp.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length * 0.5)] : 0; };
AutoQ.decide = function () {
  const ms = AutoQ.ms(), q = save.set.quality, i = Math.max(0, AQ_ORDER.indexOf(q)); AutoQ.trials++; AutoQ.last = { q, ms: +ms.toFixed(1) };
  let next = null;
  if (AutoQ.up) {   /* this level was a step up: keep it only if it still has room */
    if (ms > 14) next = AutoQ.up; AutoQ.up = null;
    if (next) { AutoQ.set(next); return AutoQ.done(); }
  }
  if (ms > 20 && i > 0) next = AQ_ORDER[i - 1];
  else if (ms < 7.5 && i < 2) { next = AQ_ORDER[i + 1]; AutoQ.up = q; }
  else if (ms < 6 && i === 2) { next = 'hyper'; AutoQ.up = q; }
  if (!next || AutoQ.trials >= 4) return AutoQ.done();
  AutoQ.set(next); AutoQ.st = 'warm'; AutoQ.t = 0;
};
AutoQ.set = function (q) { if (save.set.quality === q) return; save.set.quality = q; applyQuality(); };
AutoQ.done = function () {
  AutoQ.st = 'off'; save.set.autoPick = save.set.quality; writeSave(); Adapt.cool = 5;
  UI.toast('Graphics set to ' + AQ_NAME[save.set.quality] + ' for this device · Settings › Quality to change it', 'info');
};
