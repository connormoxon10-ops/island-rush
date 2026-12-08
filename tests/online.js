/* Online play, end to end: two copies of the game in one browser talking through a local copy of the relay.
   The relay here is the real server/ code (its login checks and its Room) run in Node with the `ws` library; Turnstile
   is stood in for on both sides (the page gets a fake widget, the relay a fake Cloudflare that accepts its token).
   - the title screen has Online; an empty password, a bad code, a wrong password and a failed check are each explained
   - Host opens a room and starts the game with the code showing; Join with that code puts the friend in
   - each sees the other's car, in the right place, moving smoothly as it drives; it's on the map
   - the password is never written to the computer
   - a third player is told the game is full; the friend leaving and the host leaving are both explained
   usage: node tests/online.js ; env OUT=dir for pictures */
const { chromium } = require('playwright'); const path = require('path'); const http = require('http'); const fs = require('fs');
const WS = require('ws');
const OUT = process.env.OUT || '';
const PW = 'test-only-pelican-quartz';

(async () => {
  const S = await import(path.resolve(__dirname, '../server/src/index.js')), C = await import(path.resolve(__dirname, '../server/src/core.js')), RoomM = await import(path.resolve(__dirname, '../server/src/room.js')), GuardM = await import(path.resolve(__dirname, '../server/src/guard.js'));
  /* ---------- the local relay ---------- */
  let port = 0; const rooms = new Map(), guards = new Map(), wss = new WS.Server({ noServer: true });
  const ctxFor = () => { const socks = [], store = new Map(); let al = null; return { acceptWebSocket(ws, tags) { socks.push({ ws, tags }); }, getWebSockets(tag) { return socks.filter((s) => !s.ws.gone && (!tag || s.tags.includes(tag))).map((s) => s.ws); }, storage: { get: async (k) => store.get(k), put: async (k, v) => { store.set(k, v); }, deleteAll: async () => store.clear(), getAlarm: async () => al, setAlarm: async (t) => { al = t; } } }; };
  const env = { ROOM_PASSWORD: PW, TURNSTILE_SECRET: 'local-ts-secret', ALLOWED_ORIGINS: '' };
  env.GUARD = { idFromName: (n) => n, get: (id) => { if (!guards.has(id)) guards.set(id, new GuardM.Guard(ctxFor(), env)); const g = guards.get(id); return { fetch: (u, i) => g.fetch(new Request(u, i)) }; } };
  env.ROOMS = { idFromName: (n) => n, get: () => null };
  const deps = { now: () => Date.now(), fetch: async (u, init) => { const ok = init.body.get('secret') === env.TURNSTILE_SECRET && init.body.get('response') === 'fake-ts-token'; return new Response(JSON.stringify(ok ? { success: true, hostname: 'localhost' } : { success: false })); } };
  const page0 = fs.readFileSync(path.resolve(__dirname, '../dist/test.html'));
  const server = http.createServer(async (req, res) => {
    if (req.url === '/' || req.url.startsWith('/test.html')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end(page0); return; }
    if (req.url.startsWith('/auth')) {
      const body = await new Promise((r) => { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => r(b)); });
      const h = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') h.set(k, v); h.set('CF-Connecting-IP', '127.0.0.1');
      const r = await S.handle(new Request('http://localhost:' + port + req.url, { method: req.method, headers: h, body: req.method === 'POST' ? body : undefined }), env, deps);
      const out = {}; r.headers.forEach((v, k) => { out[k] = v; }); res.writeHead(r.status, out); res.end(await r.text()); return;
    }
    res.writeHead(404); res.end();
  });
  /* the WebSocket side: the Worker's ticket check, then the real Room class with each `ws` socket wrapped to look like Cloudflare's */
  server.on('upgrade', async (req, sock, head) => {
    const u = new URL(req.url, 'http://localhost'); if (u.pathname !== '/ws' || req.headers.origin !== env.ALLOWED_ORIGINS) { sock.destroy(); return; }
    const t = await C.readTicket(env, u.searchParams.get('t'), Date.now()); if (!t) { sock.destroy(); return; }
    wss.handleUpgrade(req, sock, head, (ws) => {
      if (!rooms.has(t.c)) { const r = new RoomM.Room(ctxFor(), env, null); rooms.set(t.c, r); }
      const room = rooms.get(t.c), a = { att: null, gone: false, serializeAttachment(x) { this.att = JSON.parse(JSON.stringify(x)); }, deserializeAttachment() { return this.att; }, send(m) { if (!this.gone) ws.send(m); }, close(c, w) { if (this.gone) return; this.gone = true; ws.close(c, w); } };
      room.deps = { now: () => Date.now(), pair: () => [null, a], upgrade: () => null };
      ws.on('message', (m) => room.webSocketMessage(a, m.toString())); ws.on('close', () => { if (!a.gone) { a.gone = true; room.webSocketClose(a); } else room.webSocketClose(a); });
      room.fetch(new Request('https://room/ws', { headers: { 'X-Role': t.r } }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); port = server.address().port; env.ALLOWED_ORIGINS = 'http://localhost:' + port;
  const URL0 = 'http://localhost:' + port;

  /* ---------- two games ---------- */
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); }; const logs = [];
  async function game(name, ts) {
    const ctx = await browser.newContext({ viewport: { width: 480, height: 270 } }), p = await ctx.newPage();
    p.on('pageerror', (e) => logs.push(name + ' PAGEERROR: ' + String(e.stack || e).slice(0, 500)));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.route(/challenges\.cloudflare\.com/, (r) => { logs.push(name + ' tried to load the real Turnstile'); r.abort(); });
    await p.addInitScript(([u, ts]) => {
      window.__noAdapt = true; window.__netURL = u; try { localStorage.setItem('island-rush-v1', JSON.stringify({ money: 1000, set: { quality: 'low', traffic: 'off', peds: 'off', cycle: 0 } })); } catch (e) { /* ignore */ }
      /* a stand-in Turnstile widget: hands over a token (or fails) a moment after it is drawn */
      window.turnstile = { render: (el, o) => { setTimeout(() => (window.__tsFail ? o['error-callback']() : o.callback(ts)), 30); return 'w' + Math.random(); }, remove() {}, reset() {} };
    }, [URL0, ts || 'fake-ts-token']);
    await p.goto(URL0 + '/test.html'); await p.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 600000 });
    await p.evaluate(() => { const g = window.__game; window.requestAnimationFrame = () => 0; window.__now = performance.now(); window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 33; g.frame(window.__now); } }; g.App.tod = 12; });
    return p;
  }
  const st = (p) => p.evaluate(() => document.getElementById('netSt') ? document.getElementById('netSt').textContent : '');
  const run = async (p, n) => { await p.evaluate((n) => window.__run(n), n); };
  async function both(n, ms) { for (let i = 0; i < n; i++) { await run(A, 1); await run(B, 1); await new Promise((r) => setTimeout(r, ms || 15)); } }
  async function tryGo(p, mode, pw, code) {
    await p.evaluate(([mode, pw, code]) => { document.getElementById('netPw').value = pw; document.getElementById('netCode').value = code || ''; document.querySelector('#netP [data-n=' + mode + ']').click(); }, [mode, pw, code]);
    await p.waitForFunction(() => !window.__game.Net.busy, null, { timeout: 20000 }); await new Promise((r) => setTimeout(r, 150));
  }

  const A = await game('A'); const B = await game('B');
  const t0 = await A.evaluate(() => { const b = document.getElementById('btnOnline'); b.click(); return { btn: !!b, txt: b.textContent, panel: !document.getElementById('netP').hidden, mode: window.__game.App.mode }; });
  ok(t0.btn && t0.panel && t0.mode === 'title', 'the title screen has Online, and it opens the online panel');
  await tryGo(A, 'host', ''); ok(/Enter the group password/.test(await st(A)), 'no password: "' + await st(A) + '"');
  await B.evaluate(() => document.getElementById('btnOnline').click());
  await tryGo(B, 'join', PW, 'K7Q'); ok(/8 letters/.test(await st(B)), 'a short code: "' + await st(B) + '"');
  await tryGo(A, 'host', 'wrong-password'); ok(/Wrong password/.test(await st(A)), 'a wrong password: "' + await st(A) + '"');
  await A.evaluate(() => { window.__tsFail = true; }); await tryGo(A, 'host', PW); ok(/verify you.re human/.test(await st(A)), 'a failed human check: "' + await st(A) + '"');
  await A.evaluate(() => { window.__tsFail = false; });
  await tryGo(B, 'join', PW, 'ABCD-EFGH'); ok(/No game with that code/.test(await st(B)), 'a code with no game behind it: "' + await st(B) + '"');

  /* host */
  await tryGo(A, 'host', PW);
  const h = await A.evaluate(() => { const g = window.__game, N = g.Net; return { on: N.on, code: N.code, mode: g.App.mode, panel: document.getElementById('netP').hidden, chip: document.getElementById('netChip').textContent, saved: JSON.stringify(localStorage).includes('pelican') }; });
  console.log(JSON.stringify(h));
  ok(h.on && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(h.code) && h.mode === 'play' && h.panel && h.chip.includes(h.code) && /waiting/.test(h.chip), 'Host opens room ' + h.code + ' and starts the game, the code in the chip');
  ok(!h.saved, 'the password is not written to the computer');
  /* join */
  await tryGo(B, 'join', PW, h.code.toLowerCase().replace('-', ' '));
  await both(10, 30);
  const j = await B.evaluate(() => { const N = window.__game.Net; return { on: N.on, peer: N.peer, chip: document.getElementById('netChip').textContent }; }), jA = await A.evaluate(() => ({ peer: window.__game.Net.peer, chip: document.getElementById('netChip').textContent }));
  ok(j.on && j.peer && jA.peer && /friend connected/.test(j.chip) && /friend connected/.test(jA.chip), 'Join with the code (typed any old way) puts the friend in; both chips say so');

  /* each sees the other's car where it is */
  await A.evaluate(() => { const g = window.__game; let best = null, bd = 1e9; for (const r of g.roads) for (let i = 1; i < r.pts.length - 1; i++) { const p = r.pts[i], d = Math.abs(Math.hypot(p.x - g.car.x, p.z - g.car.z) - 60); if (d < bd && !r.bridge) { bd = d; best = [p, r.pts[i + 1]]; } }
    const [p, q] = best; g.loadAround(p.x, p.z, 6); g.spawnAt(p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z)); });
  await both(25, 30);
  const see = async (p, q) => { const me = await q.evaluate(() => ({ x: window.__game.car.x, z: window.__game.car.z })); const r = await p.evaluate(() => { const R = window.__game.Net.rem; return R ? { x: R.c.x, z: R.c.z, vis: R.mesh.visible } : null; }); return r && { d: +Math.hypot(r.x - me.x, r.z - me.z).toFixed(2), vis: r.vis }; };
  const ab = await see(B, A), ba = await see(A, B);
  console.log(JSON.stringify({ ab, ba }));
  ok(ab && ab.vis && ab.d < 1.5, 'B sees A\'s car where A is (' + (ab && ab.d) + ' m off)');
  ok(ba && ba.vis && ba.d < 1.5, 'A sees B\'s car where B is (' + (ba && ba.d) + ' m off)');
  /* driving: B's copy of A's car follows smoothly, never jumping */
  await A.evaluate(() => { window.__game.key('KeyW', true); });
  let maxJump = 0, prev = null; for (let i = 0; i < 45; i++) { await run(A, 1); await run(B, 1); await new Promise((r) => setTimeout(r, 25)); const p = await B.evaluate(() => { const R = window.__game.Net.rem; return R && { x: R.c.x, z: R.c.z }; }); if (prev && p) maxJump = Math.max(maxJump, Math.hypot(p.x - prev.x, p.z - prev.z)); if (p) prev = p; }
  await A.evaluate(() => { window.__game.key('KeyW', false); });
  const sp = await A.evaluate(() => Math.abs(window.__game.car.speed)); await both(12, 30);
  const after = await see(B, A); console.log(JSON.stringify({ sp, maxJump, after }));
  ok(sp > 5 && maxJump < sp * 0.033 * 4 + 0.5 && after.d < 3, 'as A drives (' + sp.toFixed(1) + ' m/s), B\'s copy follows smoothly (largest step ' + maxJump.toFixed(2) + ' m) and catches up (' + after.d + ' m)');
  if (OUT) { await B.evaluate(() => { const g = window.__game, R = g.Net.rem; g.spawnAt(R.c.x - Math.sin(R.c.yaw) * 14, R.c.z - Math.cos(R.c.yaw) * 14, R.c.yaw); g.Cam.view = 2; }); await both(6, 30); await B.screenshot({ path: path.join(OUT, 'online_B.jpg'), quality: 85 }); }
  const map = await B.evaluate(() => { let hit = false; const g = { fillStyle: '', strokeStyle: '', lineWidth: 0, beginPath() {}, arc() { hit = true; }, fill() {}, stroke() {} }; window.__game.Net.drawMini(g); return hit; });
  ok(map, 'the friend is drawn on the minimap');
  const tag = await B.evaluate(() => { const t = document.querySelector('.netTag'); return t && !t.hidden && t.textContent; }); ok(/Player 1/.test(tag || ''), 'their car is labelled: "' + tag + '"');

  /* a third player */
  const Cp = await game('C'); await Cp.evaluate(() => document.getElementById('btnOnline').click()); await tryGo(Cp, 'join', PW, h.code);
  ok(/already full/.test(await st(Cp)), 'a third player is told: "' + await st(Cp) + '"'); await Cp.context().close();
  /* the friend leaves, then the host leaves */
  await B.evaluate(() => document.querySelector('#netChip button').click()); await new Promise((r) => setTimeout(r, 300)); await both(3, 30);
  const left = await A.evaluate(() => { const N = window.__game.Net; return { peer: N.peer, rem: !!N.rem, chip: document.getElementById('netChip').textContent, toast: document.getElementById('toasts').textContent }; });
  ok(!left.peer && !left.rem && /waiting/.test(left.chip) && /friend left/i.test(left.toast), 'when the friend leaves, the host is told and their car goes');
  await tryGo2(); async function tryGo2() { await B.evaluate(() => { window.__game.Net.el.root.hidden = false; }); }
  await B.evaluate(([pw, code]) => { const N = window.__game.Net; N.el.pw.value = pw; N.el.code.value = code; return N.go('join'); }, [PW, h.code]); await both(5, 40);
  await A.evaluate(() => window.__game.Net.leave()); await new Promise((r) => setTimeout(r, 400)); await both(2, 30);
  const hl = await B.evaluate(() => ({ on: window.__game.Net.on, toast: document.getElementById('toasts').textContent }));
  ok(!hl.on && /host left/i.test(hl.toast), 'when the host leaves, the friend is told: the game carries on alone');

  console.log(logs.length ? logs.join('\n') : 'no page errors'); if (logs.length) fails++;
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await browser.close(); server.close(); process.exit(fails ? 1 : 0);
})();
