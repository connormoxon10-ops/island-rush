/* ================= WHAT'S NEW =================
   Every time the game is opened, a card comes up over the loading screen (right after the password lock) with the latest update: what was
   added and how to find it. Older updates are folded underneath. "Let's go", the ✕, Escape, Enter or a click outside the card puts it away;
   starting the game puts it away too. The island keeps loading behind it, and the loading bar shows through at the bottom.
   (Automated test browsers skip it unless a test asks for it with window.__newsTest.)
   To announce an update, add an entry at the top of NEWS. */
const NEWS = [
  { title: 'The Ravine Update', when: 'December 2026', items: [
    ['🏁', 'The Ravine Run', 'A new rally stage down a canyon floor with five ravines to clear, including the Maw, the widest gap on the island. Find it in the rally lobby at the race office.'],
    ['🚙', 'Win the Ironback', 'Beat the Ravine Run (win against Pro or Elite rivals, or take gold) to win the Ironback, a lifted military-style 4x4 nobody can buy.'],
    ['🌴', 'Grand opening over', 'Isla Solana\'s grand opening has finished, and the Solana Sunburst can no longer be won. If you have one, it\'s still yours.']
  ] },
  { title: 'The Party Update', when: 'December 2026', items: [
    ['🥚', 'Something hatched', 'There has been an incident at the Paleo Lab in the rainforest outside Verdance. Keep your engine running.'],
    ['🏁', 'Split-screen racing', 'Race a friend on one screen at the circuit: E at the race office, then Split screen. Player 2 drives with the arrow keys, or plug in two gamepads.'],
    ['📅', 'Daily challenges', 'Three new challenges every day, with cash for each and a streak bonus for clearing all three. See the Daily app on your phone.'],
    ['🪩', 'Dance clubs closed', 'The dance clubs are gone. Ordinary buildings stand on their lots now.']
  ] },
  { title: 'The Island Rush Mega Update', when: 'December 2026', items: [
    ['🏝', 'Isla Solana', 'A whole second island the size of the first, 12.8 km east: six tropical towns, beaches, rainforest and Monte Verde.'],
    ['🌉', 'The Solana Gateway', 'A 4.8 km bridge from Neo Haven, 52 m over the sea. Your first crossing plays as a film (C skips).'],
    ['🏎', 'Solana Sunburst', 'An exclusive sunset-painted supercar with neon underglow, waiting in your garage. Grand Opening Week pays $25,000 for your first crossing.'],
    ['🎢', 'Solana Fun Park', 'A roller coaster with a loop, a Ferris wheel and a 60 m drop tower on Isla Solana. Follow Fun Park Road; E at a ride.'],
    ['🪂', 'Skydiving', 'F in any aircraft above 60 m, jump the bridge parapet, or try the Drop Zone at the airfield. Space opens the chute, E the wingsuit.'],
    ['🪝', 'Grappling hook', 'B on foot: zip up buildings and climb onto the roof, swing on the rope, or hook a car and get towed.'],
    ['🧟', 'Zombie Night', 'One night in four the dead rise. Survive until dawn. Or start it from the new phone app.'],
    ['🏃', 'Realistic running', 'A real running stride, smoother starts, stops and turns, and new jump and landing moves.'],
    ['🔒', 'Password lock', 'The game asks for the secret arrow-key password when it opens.']
  ] },
  { title: 'Earlier', when: 'November 2026', items: [
    ['🌋', 'Earthquakes and wrecking', 'Earthquakes can level buildings, and so can you: wreck one and the city sues you, then you rebuild it in quick-time events.'],
    ['✈️', 'Plane crashes', 'Hit a building in a plane and it comes down, whatever you were flying.'],
    ['🏟', 'Colosseum', 'Ten new opponents, and much clearer health and stamina bars for both fighters.'],
    ['🚗', 'Garage', 'The garage tab in the menu opens properly again.']
  ] }
];
const News = { el: null, open: false };
News.show = function () {
  if (News.el || (navigator.webdriver && !window.__newsTest)) return;
  News.css(); const N = NEWS[0], el = News.el = document.createElement('div'); el.id = 'news'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'newsT');
  const row = (it) => '<li><span class="nI" aria-hidden="true">' + it[0] + '</span><span><b>' + it[1] + '</b><small>' + it[2] + '</small></span></li>';
  el.innerHTML = '<div class="nCard"><button type="button" class="nX" aria-label="Close">✕</button>' +
    '<div class="nHead"><span class="nKick">What’s new' + (IR_VERSION && IR_VERSION !== 'dev' ? ' · ' + IR_VERSION : '') + '</span><h2 id="newsT">' + N.title + '</h2><span class="nWhen">' + N.when + '</span></div>' +
    '<ul class="nList">' + N.items.map(row).join('') + '</ul>' +
    NEWS.slice(1).map((U) => '<details class="nOld"><summary>' + U.title + ' · ' + U.when + '</summary><ul class="nList">' + U.items.map(row).join('') + '</ul></details>').join('') +
    '<div class="nFoot"><span class="nLoad"></span><button type="button" class="nGo">Let’s go</button></div></div>';
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.nX') || e.target.closest('.nGo')) News.close(); });
  document.body.appendChild(el); News.open = true; News.tick();
};
/* the loading bar's progress, mirrored at the foot of the card */
News.tick = function () { if (!News.open) return; const m = document.getElementById('loadmsg'), L = News.el.querySelector('.nLoad'), done = App.mode !== 'load'; L.textContent = done ? 'Ready' : (m ? m.textContent : 'Loading') + '…'; L.classList.toggle('ok', done); setTimeout(News.tick, 250); };
News.close = function () { if (!News.open) return; News.open = false; const el = News.el; el.classList.add('out'); setTimeout(() => { el.remove(); }, 300); News.el = null; };
News.key = function (code) { if (!News.open) return false; if (code === 'Escape' || code === 'Enter' || code === 'Space' || code === 'NumpadEnter') News.close(); return true; };
News.css = function () {
  if (News.cssOn) return; News.cssOn = true; const st = document.createElement('style');
  st.textContent = '#news{position:fixed;inset:0;z-index:150;display:flex;overflow:auto;background:rgba(5,7,11,.55);backdrop-filter:blur(2px);transition:opacity .3s}#news.out{opacity:0;pointer-events:none}' +
    '#news .nCard{position:relative;margin:auto;width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;background:#0f1520;border:1px solid rgba(255,255,255,.12);border-top:4px solid var(--amber);border-radius:12px;padding:22px 22px 16px;color:#e8eef8;font-family:var(--ui);box-shadow:0 20px 60px rgba(0,0,0,.5);animation:nIn .35s cubic-bezier(.2,1.3,.4,1)}' +
    '@keyframes nIn{from{transform:translateY(18px);opacity:0}to{transform:none;opacity:1}}' +
    '#news .nX{position:absolute;right:10px;top:8px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:inherit;font-size:18px;opacity:.6;cursor:pointer}#news .nX:hover{opacity:1;background:rgba(255,255,255,.08)}' +
    '#news .nKick{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--amber)}#news h2{font-family:var(--display);font-style:italic;font-size:clamp(26px,5vw,34px);line-height:1.05;margin:4px 0 2px}#news .nWhen{font-size:13px;opacity:.6}' +
    '#news .nList{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}#news .nList li{display:flex;gap:12px;align-items:flex-start}#news .nI{flex:0 0 34px;height:34px;display:grid;place-items:center;font-size:20px;background:rgba(255,255,255,.06);border-radius:8px}' +
    '#news .nList b{display:block;font-size:15px}#news .nList small{display:block;font-size:13.5px;line-height:1.35;opacity:.75;margin-top:1px}' +
    '#news .nOld{margin-top:16px;border-top:1px solid rgba(255,255,255,.1);padding-top:10px}#news .nOld summary{cursor:pointer;font-size:13px;letter-spacing:.06em;opacity:.75}#news .nOld .nList{opacity:.85}' +
    '#news .nFoot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px;position:sticky;bottom:-16px;background:#0f1520;padding:10px 0 2px}#news .nLoad{font-size:13px;opacity:.6}#news .nLoad.ok{color:#3ddc84;opacity:1}' +
    '#news .nGo{border:0;border-radius:8px;background:var(--amber);color:#111;font-weight:700;font-size:16px;padding:10px 22px;cursor:pointer}#news .nGo:focus-visible,#news .nX:focus-visible{outline:2px solid #fff;outline-offset:2px}';
  document.head.appendChild(st);
};
