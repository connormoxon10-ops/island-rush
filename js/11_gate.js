/* ================= THE PASSWORD GATE =================
   Before you can play, the game is locked. A lock screen comes up the moment the page opens (the island keeps loading behind it) and only one
   password opens it: up, up, down, down on the arrow keys. Each arrow you press lights a slot; any other key, or the right keys in the wrong
   order, shakes the lock, says "Wrong password" and clears it. On a touch screen (or with the mouse) the four arrow buttons on the lock do the
   same. It asks every time the page is opened. Nothing gets past it: keys, the title's buttons and a gamepad's start are all held until it opens.
   (Automated test browsers skip it unless a test asks for it with window.__gateTest.) */
const GATE = { SEQ: ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown'], ICON: { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' } };
const Gate = { lock: false, got: [], el: null, pend: false };
Gate.init = function () {
  if (navigator.webdriver && !window.__gateTest) return;
  Gate.lock = true; Gate.got = []; Gate.css();
  const el = Gate.el = document.createElement('div'); el.id = 'gate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Enter the password');
  el.innerHTML = '<div class="gBox"><div class="gLock" aria-hidden="true"><svg viewBox="0 0 48 56" width="56" height="64"><path class="gShack" d="M12 26V16a12 12 0 0 1 24 0v10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><rect x="4" y="25" width="40" height="29" rx="6" fill="currentColor"/><circle cx="24" cy="37" r="4" fill="#0b0f17"/><rect x="22" y="39" width="4" height="8" rx="2" fill="#0b0f17"/></svg></div>' +
    '<div class="gT">ISLAND RUSH</div><div class="gS">Enter the password to play</div>' +
    '<div class="gSlots">' + GATE.SEQ.map(() => '<span></span>').join('') + '</div><div class="gMsg" aria-live="polite">Use the arrow keys</div>' +
    '<div class="gPad">' + ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].map((k) => '<button type="button" data-k="' + k + '" aria-label="' + k.slice(5) + '">' + GATE.ICON[k] + '</button>').join('') + '</div></div>';
  el.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-k]'); if (b) { e.preventDefault(); Gate.key(b.dataset.k); } });
  document.body.appendChild(el);
};
/* one key: an arrow fills the next slot; the fourth checks the password */
Gate.key = function (code) {
  if (!Gate.lock || Gate.el.classList.contains('open')) return true;
  if (!GATE.ICON[code]) { Gate.wrong(); return true; }
  Gate.got.push(code); Gate.draw(); Gate.blip(520 + Gate.got.length * 90, 0.05);
  if (Gate.got.length < GATE.SEQ.length) { Gate.msg('Use the arrow keys', ''); return true; }
  if (Gate.got.every((k, i) => k === GATE.SEQ[i])) Gate.open(); else Gate.wrong();
  return true;
};
Gate.wrong = function () {
  Gate.got = []; Gate.draw(); Gate.msg('Wrong password', 'bad'); Gate.blip(160, 0.22, 'sawtooth');
  const b = Gate.el.querySelector('.gBox'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
};
Gate.open = function () {
  Gate.msg('Unlocked', 'good'); Gate.el.classList.add('open'); Gate.blip(880, 0.1); setTimeout(() => Gate.blip(1320, 0.16), 110);
  setTimeout(() => { Gate.lock = false; for (const k in Keys) Keys[k] = false; Gate.el.classList.add('gone'); setTimeout(() => { Gate.el.remove(); }, 450); if (Gate.pend) { Gate.pend = false; App.start(); } }, 650);
};
Gate.draw = function () { Gate.el.querySelectorAll('.gSlots span').forEach((s, i) => { s.textContent = Gate.got[i] ? GATE.ICON[Gate.got[i]] : ''; s.classList.toggle('on', !!Gate.got[i]); }); };
Gate.msg = function (t, c) { const m = Gate.el.querySelector('.gMsg'); m.textContent = t; m.className = 'gMsg ' + (c || ''); };
/* a little click of the lock, without waiting for the game's sound to start */
Gate.blip = function (f, d, type) {
  try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = Gate.ac || (Gate.ac = new A()); if (c.state === 'suspended') c.resume();
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = type || 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* ignore */ }
};
Gate.css = function () {
  const st = document.createElement('style');
  st.textContent = '#gate{position:fixed;inset:0;z-index:200;display:flex;overflow:auto;background:radial-gradient(ellipse at 50% 35%,#1b2a44 0%,#0b0f17 70%);color:#e8eef8;font-family:var(--ui);transition:opacity .45s}#gate.gone{opacity:0;pointer-events:none}' +
    '#gate .gBox{margin:auto;padding:28px 16px;text-align:center;max-width:420px;width:100%}#gate .gBox.shake{animation:gShake .45s}@keyframes gShake{20%,60%{transform:translateX(-12px)}40%,80%{transform:translateX(12px)}}' +
    '#gate .gLock{color:#ffc53d;filter:drop-shadow(0 0 18px rgba(255,197,61,.45))}#gate .gShack{transition:transform .35s cubic-bezier(.3,1.6,.5,1)}#gate.open .gShack{transform:translateY(-7px) rotate(-14deg);transform-origin:36px 26px}#gate.open .gLock{color:#3ddc84;filter:drop-shadow(0 0 22px rgba(61,220,132,.6))}' +
    '#gate .gT{font-family:var(--display);font-style:italic;font-size:clamp(30px,8vw,44px);letter-spacing:.04em;margin-top:10px}#gate .gS{opacity:.75;margin-top:2px}' +
    '#gate .gSlots{display:flex;gap:10px;justify-content:center;margin:22px 0 8px}#gate .gSlots span{width:54px;height:62px;border-radius:10px;border:2px solid rgba(255,255,255,.22);background:rgba(255,255,255,.05);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700;transition:border-color .15s,background .15s}' +
    '#gate .gSlots span.on{border-color:#ffc53d;background:rgba(255,197,61,.12)}#gate.open .gSlots span{border-color:#3ddc84;background:rgba(61,220,132,.16)}' +
    '#gate .gMsg{min-height:1.4em;opacity:.7}#gate .gMsg.bad{color:#ff5d6c;opacity:1}#gate .gMsg.good{color:#3ddc84;opacity:1}' +
    '#gate .gPad{display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,56px);gap:8px;justify-content:center;margin-top:18px}#gate .gPad button{border:1px solid rgba(255,255,255,.2);border-radius:10px;background:rgba(255,255,255,.07);color:inherit;font-size:24px;cursor:pointer;touch-action:manipulation}' +
    '#gate .gPad button:active{background:rgba(255,197,61,.25)}#gate .gPad [data-k=ArrowUp]{grid-column:2}#gate .gPad [data-k=ArrowLeft]{grid-column:1;grid-row:2}#gate .gPad [data-k=ArrowDown]{grid-column:2;grid-row:2}#gate .gPad [data-k=ArrowRight]{grid-column:3;grid-row:2}';
  document.head.appendChild(st);
};
