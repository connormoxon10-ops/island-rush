/* ================= GAMEPAD: MENUS AND THE BITS THE MODES DID NOT COVER =================
   Driving, walking, flying, sailing and the interiors each read the sticks and triggers themselves. This adds what they lacked:
   - Every menu and panel can be worked with the pad: the D-pad or left stick moves a highlighted focus between the buttons on screen
     (to the nearest one in that direction), A presses it, B backs out (Escape), LB / RB step through tabs, left / right change a slider or
     a drop-down, the right stick scrolls a long list. Screens with no buttons (a dialogue, a mini-game) get A as Space and B as Escape.
   - The right stick looks around from the car, the boat and the plane (it springs back when you let go).
   - A toast when a pad is plugged in, naming the main controls. No rumble. */
const Pad = { prev: [], focus: null, menu: false, repT: 0, repDir: '', known: false, scT: 0 };
const PAD_SEL = 'button, a[href], select, input[type=range], input[type=checkbox], [data-act], [data-i], [data-d], [data-p], [data-tab], [data-ib], [data-ia], [data-g], [data-c], [data-b], [data-a]';
const PAD_SKIP = '#touch, #hud, #fhud, #rhud, #intHud, #venHud, #speedo, #minibox';
/* panels that can be open over the game while it is still in 'play' (or walking about an interior) */
const PAD_OVER = ['#phone', '#talk', '#result', '#intPan', '#gedit', '#wkModal', '#cutOpts'];

Pad.get = function () {
  let ps = null; try { ps = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { ps = null; }
  if (ps) for (const p of ps) if (p && p.connected) return p; return null;
};
const padVisible = (el) => { if (!el || el.disabled) return false; const r = el.getClientRects(); if (!r.length) return false; const b = r[0]; if (b.width < 2 || b.height < 2 || b.bottom < 0 || b.right < 0 || b.top > innerHeight || b.left > innerWidth) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.pointerEvents !== 'none'; };   /* (not opacity: panels fade in, and are usable while they do) */
Pad.overOpen = function () { for (const s of PAD_OVER) { const e = document.querySelector(s); if (e && !e.hidden && padVisible(e)) return e; } return null; };
/* is a menu or panel up (the pad drives the buttons, not the game)? */
Pad.inMenu = function () {
  const m = App.mode; if (m === 'load') return false;
  if (m === 'play' || m === 'int') return !!Pad.overOpen() || (typeof Cut !== 'undefined' && Cut.choosing);
  return m !== 'court' && m !== 'bust';   /* the court's quick-time events and the arrest read the pad themselves */
};
Pad.cands = function () {
  const root = (App.mode === 'play' || App.mode === 'int') ? Pad.overOpen() || document : document, out = [];
  for (const el of root.querySelectorAll(PAD_SEL)) {
    if (el.closest(PAD_SKIP)) continue; let inner = el.parentElement && el.parentElement.closest(PAD_SEL); if (inner && inner !== el && root.contains(inner)) continue;   /* a clickable inside a clickable: the outer one is the button */
    if (padVisible(el)) out.push(el);
  }
  return out;
};
Pad.setFocus = function (el) {
  if (Pad.focus === el) return; if (Pad.focus) Pad.focus.classList.remove('padf'); Pad.focus = el;
  if (el) { el.classList.add('padf'); try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* ignore */ } }
};
/* the nearest button in direction (dx, dy) from the focused one: along the direction counts once, sideways twice, and nothing behind */
Pad.move = function (C, dx, dy) {
  const f = Pad.focus; if (!f || !C.includes(f)) { Pad.setFocus(Pad.first(C)); return; }
  const a = f.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
  for (const el of C) {
    if (el === f) continue; const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, ex = bx - ax, ey = by - ay;
    const along = ex * dx + ey * dy; if (along <= 4) continue; const side = Math.abs(ex * dy - ey * dx);
    /* overlapping rows / columns count as straight ahead */
    const lap = dx ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const s = along + (lap > 0 ? 0 : side * 2); if (s < bs) { bs = s; best = el; }
  }
  if (best) { Pad.setFocus(best); Snd.ok && Snd.beep && Snd.beep(880, 0.02); }
};
Pad.first = function (C) { return C.find((el) => /(^|\s)(primary|pri|on|sel)(\s|$)/.test(el.className)) || C[0] || null; };
Pad.press = function (el) {
  if (!el) return; if (el.tagName === 'SELECT') { el.selectedIndex = (el.selectedIndex + 1) % el.options.length; el.dispatchEvent(new Event('change', { bubbles: true })); return; }
  if (el.tagName === 'INPUT' && el.type === 'checkbox') { el.click(); return; }
  if (el.tagName === 'INPUT' && el.type === 'range') return;
  if (el.closest('#cutOpts') && typeof Cut !== 'undefined') { Cut.choose(+el.dataset.k); return; }   /* those answer to pointerdown, not click */
  el.click();
};
Pad.adjust = function (el, d) {
  if (el.tagName === 'INPUT' && el.type === 'range') { const st = +el.step || (+el.max - +el.min) / 20 || 1; el.value = clamp(+el.value + d * st, +el.min, +el.max); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  if (el.tagName === 'SELECT') { el.selectedIndex = clamp(el.selectedIndex + d, 0, el.options.length - 1); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }
  return false;
};
/* LB / RB: the tab row the focused button is in (or any visible one) */
Pad.tab = function (C, d) {
  const tabs = C.filter((el) => el.matches('[data-tab], .tab, .tabs button, [role=tab]') || (el.parentElement && /tab/i.test(el.parentElement.id + ' ' + el.parentElement.className)));
  if (tabs.length < 2) return false; let i = tabs.findIndex((el) => /(^|\s)(on|sel|active)(\s|$)/.test(el.className) || el.getAttribute('aria-selected') === 'true'); if (i < 0) i = 0;
  const t = tabs[(i + d + tabs.length) % tabs.length]; t.click(); Pad.setFocus(null); return true;
};
Pad.poll = function (dt) {
  const gp = Pad.get();
  if (!gp) { if (Pad.focus) Pad.setFocus(null); Pad.menu = false; Pad.known = false; return; }
  if (!Pad.known) { Pad.known = true; if (App.mode !== 'load' && UI.toast) UI.toast('🎮 Controller connected · Start for the menu · A press · B back', 'info'); }
  const bv = (i) => (gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0), P = Pad.prev, edge = (i) => { const on = bv(i) > 0.5, e = on && !P[i]; P[i] = on; return e; };
  const ax = (i) => { const v = gp.axes[i] || 0; return Math.abs(v) > 0.35 ? v : 0; };
  Pad.menu = Pad.inMenu();
  if (!Pad.menu) {
    if (Pad.focus) Pad.setFocus(null);
    for (let i = 0; i < gp.buttons.length; i++) P[i] = bv(i) > 0.5;   /* keep the edges current so nothing fires on the way into a menu (Start opens it: it must not close it again) */
    Pad.look(gp, dt); return;
  }
  /* and the other way: whatever is held when a menu closes must not fire in the game behind it */
  for (let i = 0; i < gp.buttons.length; i++) { const on = bv(i) > 0.5; padPrev[i] = on; padPrev[100 + i] = on; }
  const C = Pad.cands();
  if (Pad.focus && !C.includes(Pad.focus)) Pad.setFocus(null);
  if (!Pad.focus && C.length) Pad.setFocus(Pad.first(C));
  /* direction: D-pad, or the left stick with a repeat while held */
  let dir = edge(12) ? 'u' : edge(13) ? 'd' : edge(14) ? 'l' : edge(15) ? 'r' : '';
  const sx = ax(0), sy = ax(1), sd = Math.abs(sx) > Math.abs(sy) ? (sx < 0 ? 'l' : sx > 0 ? 'r' : '') : (sy < 0 ? 'u' : sy > 0 ? 'd' : '');
  if (sd) { if (sd !== Pad.repDir) { Pad.repDir = sd; Pad.repT = 0.38; dir = dir || sd; } else if ((Pad.repT -= dt) <= 0) { Pad.repT = 0.12; dir = dir || sd; } } else Pad.repDir = '';
  if (dir) {
    const f = Pad.focus;
    if (f && (dir === 'l' || dir === 'r') && Pad.adjust(f, dir === 'l' ? -1 : 1)) { /* a slider or a list moved */ }
    else if (C.length) Pad.move(C, dir === 'l' ? -1 : dir === 'r' ? 1 : 0, dir === 'u' ? -1 : dir === 'd' ? 1 : 0);
    else onKey(dir === 'u' ? 'ArrowUp' : dir === 'd' ? 'ArrowDown' : dir === 'l' ? 'ArrowLeft' : 'ArrowRight');
  }
  if (edge(0)) { if (Pad.focus) Pad.press(Pad.focus); else { onKey('Space'); onKey('Enter'); } }
  if (edge(1)) onKey(App.mode === 'int' ? 'Backspace' : 'Escape');
  if (edge(9)) onKey('Escape');
  if (edge(4)) Pad.tab(C, -1); if (edge(5)) Pad.tab(C, 1);
  /* right stick: scroll whatever list the focus is in */
  const ry = ax(3); if (ry && Pad.focus) { let s = Pad.focus.parentElement; while (s && s !== document.body && !(s.scrollHeight > s.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement; if (s && s !== document.body) s.scrollTop += ry * 900 * dt; }
};
/* the right stick swings the view from the car, boat or plane; let go and it settles back */
Pad.look = function (gp, dt) {
  if (App.mode !== 'play' || Foot.on) { return; }
  const lx = Math.abs(gp.axes[2] || 0) > 0.18 ? gp.axes[2] : 0, ly = Math.abs(gp.axes[3] || 0) > 0.18 ? gp.axes[3] : 0;
  if (lx || ly) { Pad.looking = true; Cam.dragging = true; Cam.lookYaw += (-lx * 2.6 - Cam.lookYaw) * Math.min(1, dt * 8); Cam.lookPitch += (-ly * 0.55 - Cam.lookPitch) * Math.min(1, dt * 8); }
  else if (Pad.looking) { Pad.looking = false; Cam.dragging = false; }
};
Pad.init = function () {
  const st = document.createElement('style');
  st.textContent = '.padf{outline:3px solid #ffd23a !important;outline-offset:2px;box-shadow:0 0 0 6px rgba(255,210,58,.28) !important;position:relative;z-index:2}';
  document.head.appendChild(st);
  addEventListener('gamepaddisconnected', () => { if (!Pad.get()) { Pad.setFocus(null); Pad.known = false; UI.toast && UI.toast('Controller disconnected', 'warn'); } });
};
