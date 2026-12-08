/* The relay, run in Node against a small stand-in for Cloudflare's runtime (rooms, guards, WebSockets, Turnstile).
   No Cloudflare account is needed. Run: cd server && node --test test/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/index.js';
import { Room } from '../src/room.js';
import { Guard } from '../src/guard.js';
import { PROTO, LIMITS, normCode, safeEqual, signTicket, readTicket, checkMsg } from '../src/core.js';

const ORIGIN = 'https://connormoxon10-ops.github.io';

/* ---------- the stand-in runtime ---------- */
function makeCtx() {
  const socks = [], store = new Map(); let alarm = null;
  return {
    socks, acceptWebSocket(ws, tags) { socks.push({ ws, tags }); },
    getWebSockets(tag) { return socks.filter((s) => !s.ws.gone && (!tag || s.tags.includes(tag))).map((s) => s.ws); },
    storage: { get: async (k) => store.get(k), put: async (k, v) => { store.set(k, v); }, deleteAll: async () => store.clear(), getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; } },
    get alarmAt() { return alarm; },
  };
}
function makeEnv(clock, over) {
  const env = Object.assign({ ROOM_PASSWORD: 'pelican-quartz-tundra-mango', TURNSTILE_SECRET: 'ts-secret', ALLOWED_ORIGINS: ORIGIN }, over || {});
  const ns = (Cls) => { const objs = new Map(); return { objs, idFromName: (n) => n, get: (id) => { if (!objs.has(id)) { const ctx = makeCtx(), o = Object.assign(new Cls(ctx, env, Cls === Room ? roomDeps(clock) : { now: () => clock.t }), { ctx }); if (Cls === Room) o.deps.room = o; objs.set(id, o); }
    const o = objs.get(id); return { fetch: (input, init) => o.fetch(input instanceof Request ? input : new Request(input, init)) }; } }; };
  env.ROOMS = ns(Room); env.GUARD = ns(Guard); return env;
}
/* a WebSocket pair: the game's end ("client") and the room's end ("server") */
function roomDeps(clock) {
  let room = null;
  const deps = {
    now: () => clock.t, upgrade: (client) => ({ status: 101, client }),
    pair() {
      const client = { inbox: [], closed: null, send: async (m) => { if (client.closed || server.gone) throw new Error('closed'); await deps.room.webSocketMessage(server, m); }, close: async () => { client.closed = 1000; server.gone = true; await deps.room.webSocketClose(server); } };
      const server = { att: null, gone: false, serializeAttachment(a) { this.att = JSON.parse(JSON.stringify(a)); }, deserializeAttachment() { return this.att; },
        send(m) { if (this.gone) throw new Error('closed'); client.inbox.push(JSON.parse(m)); },
        close(code, why) { if (this.gone) return; this.gone = true; client.closed = code; client.why = why; queueMicrotask(() => deps.room.webSocketClose(server)); } };
      return [client, server];
    },
  };
  Object.defineProperty(deps, 'room', { get: () => room, set: (r) => { room = r; } });
  return deps;
}
/* Turnstile, as Cloudflare answers: 'good' passes for the game's site, anything else fails */
function makeDeps(clock, env, calls) {
  return { now: () => clock.t, fetch: async (url, init) => {
    calls && calls.push(url); assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    const f = init.body, ok = f.get('secret') === env.TURNSTILE_SECRET;
    const r = f.get('response');
    return new Response(JSON.stringify(ok && r === 'good' ? { success: true, hostname: 'connormoxon10-ops.github.io' } : ok && r === 'other-site' ? { success: true, hostname: 'example.com' } : { success: false }));
  } };
}
const ip = (n) => '203.0.113.' + n;
function authReq(body, o) { return new Request('https://relay.example/auth', { method: 'POST', headers: { Origin: (o && o.origin) || ORIGIN, 'CF-Connecting-IP': (o && o.ip) || ip(1), 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
function wsReq(ticket, o) { return new Request('https://relay.example/ws?t=' + encodeURIComponent(ticket), { headers: { Origin: (o && o.origin) || ORIGIN, Upgrade: 'websocket' } }); }
async function call(env, deps, req) { const r = await handle(req, env, deps); return { status: r.status, body: r.status === 101 ? r : await r.json() }; }
/* Room instances need to know themselves for the stand-in sockets */
async function setup(over) { const clock = { t: 1_800_000_000_000 }, env = makeEnv(clock, over), calls = []; return { clock, env, calls, deps: makeDeps(clock, env, calls) }; }
const good = (extra) => Object.assign({ v: PROTO, pw: 'pelican-quartz-tundra-mango', ts: 'good', mode: 'host' }, extra || {});
async function connect(S, body, o) {
  const a = await call(S.env, S.deps, authReq(body, o)); if (a.status !== 200) return { auth: a };
  const w = await handle(wsReq(a.body.ticket, o), S.env, S.deps); return { auth: a, ws: w.client, res: w };
}
const tick = () => new Promise((r) => setImmediate(r));

/* ---------- logging in ---------- */
test('the right password and a passed check get a ticket and a fresh room code', async () => {
  const S = await setup(); const a = await call(S.env, S.deps, authReq(good()));
  assert.equal(a.status, 200); assert.match(a.body.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.ok(a.body.ticket);
  assert.equal(S.calls.length, 1, 'Turnstile was asked');
});
test('a wrong, empty or missing password is refused', async () => {
  const S = await setup();
  for (const pw of ['wrong', '', undefined, 123]) { const a = await call(S.env, S.deps, authReq(good({ pw }), { ip: ip(10 + String(pw).length) })); assert.equal(a.status, 401, 'pw ' + pw); assert.equal(a.body.err, 'bad-password'); assert.ok(!a.body.ticket); }
});
test('the Turnstile check is required, even with the right password', async () => {
  const S = await setup();
  for (const ts of ['bad', '', undefined, 'other-site']) { const a = await call(S.env, S.deps, authReq(good({ ts }))); assert.equal(a.status, 403, 'ts ' + ts); assert.equal(a.body.err, 'bad-check'); }
});
test('the check comes before the password: a failed check never reveals whether the password was right', async () => {
  const S = await setup(); const a = await call(S.env, S.deps, authReq(good({ ts: 'bad', pw: 'wrong' }))); assert.equal(a.body.err, 'bad-check');
});
test('with either secret unset, everyone is refused', async () => {
  for (const over of [{ ROOM_PASSWORD: '' }, { TURNSTILE_SECRET: undefined }]) {
    const S = await setup(over); const a = await call(S.env, S.deps, authReq(good())); assert.equal(a.status, 503); assert.equal(a.body.err, 'not-set-up');
  }
});
test('only pages from the game\'s site may use it', async () => {
  const S = await setup(); const a = await call(S.env, S.deps, authReq(good(), { origin: 'https://evil.example' })); assert.equal(a.status, 403); assert.equal(a.body.err, 'origin');
  const b = await call(S.env, S.deps, new Request('https://relay.example/auth', { method: 'POST', body: '{}' })); assert.equal(b.status, 403);
});
test('an old game version is told so', async () => {
  const S = await setup(); const a = await call(S.env, S.deps, authReq(good({ v: PROTO + 1 }))); assert.equal(a.status, 426); assert.equal(a.body.err, 'version');
});
test('ten failed logins block the address for fifteen minutes, even with the right password; others are unaffected', async () => {
  const S = await setup();
  for (let i = 0; i < LIMITS.FAILS; i++) assert.equal((await call(S.env, S.deps, authReq(good({ pw: 'x' + i })))).status, 401);
  const blocked = await call(S.env, S.deps, authReq(good())); assert.equal(blocked.status, 429); assert.equal(blocked.body.err, 'blocked');
  const calls = S.calls.length; await call(S.env, S.deps, authReq(good())); assert.equal(S.calls.length, calls, 'a blocked address does not even reach Turnstile');
  assert.equal((await call(S.env, S.deps, authReq(good(), { ip: ip(2) }))).status, 200, 'another address still gets in');
  S.clock.t += LIMITS.BLOCK_MS + 1; assert.equal((await call(S.env, S.deps, authReq(good()))).status, 200, 'and the block lifts');
});
test('failures spread over more than ten minutes do not add up', async () => {
  const S = await setup();
  for (let i = 0; i < LIMITS.FAILS + 3; i++) { await call(S.env, S.deps, authReq(good({ pw: 'x' }))); S.clock.t += 70_000; }
  assert.equal((await call(S.env, S.deps, authReq(good()))).status, 200);
});
test('join needs a well-formed code', async () => {
  const S = await setup();
  for (const code of [undefined, '', 'ABC', 'O0O0-I1I1', 'x'.repeat(40)]) assert.equal((await call(S.env, S.deps, authReq(good({ mode: 'join', code })))).body.err, 'bad-code');
  assert.equal(normCode('k7qm 24xp'), 'K7QM24XP');
});

/* ---------- tickets ---------- */
test('tickets expire after a minute, cannot be forged, and stop working when the password changes', async () => {
  const S = await setup(); const a = await call(S.env, S.deps, authReq(good()));
  assert.ok(await readTicket(S.env, a.body.ticket, S.clock.t));
  assert.equal(await readTicket(S.env, a.body.ticket, S.clock.t + LIMITS.TICKET_MS + 1), null, 'expired');
  const [p, sig] = a.body.ticket.split('.'); assert.equal(await readTicket(S.env, p + 'x.' + sig, S.clock.t), null, 'tampered');
  const forged = await signTicket({ ROOM_PASSWORD: 'guess', TURNSTILE_SECRET: 'guess' }, { c: 'ABCDEFGH', r: 'host', e: S.clock.t + 9e9, n: 'x' });
  assert.equal(await readTicket(S.env, forged, S.clock.t), null, 'forged');
  assert.equal(await readTicket(Object.assign({}, S.env, { ROOM_PASSWORD: 'changed' }), a.body.ticket, S.clock.t), null, 'password changed');
  const w = await call(S.env, S.deps, wsReq('nonsense')); assert.equal(w.status, 401);
});

/* ---------- rooms ---------- */
test('host and guest are seated together and each one\'s messages reach the other', async () => {
  const S = await setup(); const h = await connect(S, good()); assert.equal(h.res.status, 101);
  const g = await connect(S, good({ mode: 'join', code: h.auth.body.code, }), { ip: ip(5) }); assert.equal(g.res.status, 101);
  assert.deepEqual(h.ws.inbox.at(-1), { t: 'peer', on: true }); assert.deepEqual(g.ws.inbox.at(-1), { t: 'peer', on: true });
  await h.ws.send(JSON.stringify({ t: 's', x: 1, z: 2 })); assert.deepEqual(g.ws.inbox.at(-1), { t: 's', x: 1, z: 2 });
  await g.ws.send(JSON.stringify({ t: 's', x: 3 })); assert.deepEqual(h.ws.inbox.at(-1), { t: 's', x: 3 });
  assert.equal(h.ws.inbox.filter((m) => m.t === 's').length, 1, 'a player never gets their own messages back');
});
test('joining a room with no host, or a full room, is refused with a reason', async () => {
  const S = await setup(); const lone = await connect(S, good({ mode: 'join', code: 'ABCD-EFGH' })); assert.equal(lone.ws.closed, 4004); assert.equal(lone.ws.why, 'no-room');
  const h = await connect(S, good()); await connect(S, good({ mode: 'join', code: h.auth.body.code }));
  const third = await connect(S, good({ mode: 'join', code: h.auth.body.code })); assert.equal(third.ws.closed, 4009); assert.equal(third.ws.why, 'room-full');
  await h.ws.send(JSON.stringify({ t: 's' })); assert.equal(third.ws.inbox.length, 0, 'the third never hears the game');
});
test('when the guest leaves the host is told; when the host leaves the room closes', async () => {
  const S = await setup(); const h = await connect(S, good()), g = await connect(S, good({ mode: 'join', code: h.auth.body.code }));
  await g.ws.close(); assert.deepEqual(h.ws.inbox.at(-1), { t: 'peer', on: false });
  const g2 = await connect(S, good({ mode: 'join', code: h.auth.body.code })); assert.equal(g2.res.status, 101); assert.equal(g2.ws.closed, null, 'the seat is free again');
  await h.ws.close(); await tick(); assert.equal(g2.ws.closed, 4010); assert.equal(g2.ws.why, 'host-left');
});
test('malformed, unknown or oversized messages are dropped, and enough of them close the connection', async () => {
  const S = await setup(); const h = await connect(S, good()), g = await connect(S, good({ mode: 'join', code: h.auth.body.code }));
  for (const m of ['not json', '[1,2]', JSON.stringify({ t: 'evil' }), JSON.stringify({ t: 's', pad: 'x'.repeat(LIMITS.MSG_BYTES) }), '{"t":5}']) await h.ws.send(m);
  assert.equal(g.ws.inbox.filter((m) => m.t !== 'peer').length, 0, 'none of them got through');
  for (let i = 0; i < LIMITS.BAD_MSGS; i++) { if (h.ws.closed) break; await h.ws.send('junk'); S.clock.t += 100; }
  assert.equal(h.ws.closed, 4022);
  assert.ok(checkMsg('{"t":"s","x":1}') && !checkMsg('{"t":"nope"}'));
});
test('sending faster than the limit closes the connection; the game\'s 10 a second is fine', async () => {
  const S = await setup(); const h = await connect(S, good()), g = await connect(S, good({ mode: 'join', code: h.auth.body.code }));
  for (let i = 0; i < 600; i++) { await h.ws.send('{"t":"s"}'); S.clock.t += 100; }   /* a minute at 10 a second */
  assert.equal(h.ws.closed, null); assert.equal(g.ws.inbox.filter((m) => m.t === 's').length, 600);
  for (let i = 0; i < 200 && !h.ws.closed; i++) await h.ws.send('{"t":"s"}');   /* a flood with no time passing */
  assert.equal(h.ws.closed, 4029);
});
test('an hour with no messages closes the room; activity keeps it open', async () => {
  const S = await setup(); const h = await connect(S, good()), g = await connect(S, good({ mode: 'join', code: h.auth.body.code }));
  const room = S.env.ROOMS.objs.values().next().value;
  S.clock.t += LIMITS.ROOM_IDLE_MS - 60_000; await h.ws.send('{"t":"ping"}'); S.clock.t += 120_000; await room.alarm();
  assert.equal(h.ws.closed, null, 'still in use'); assert.ok(room.ctx.alarmAt > S.clock.t, 'checks again later');
  S.clock.t += LIMITS.ROOM_IDLE_MS; await room.alarm(); assert.equal(h.ws.closed, 4040); assert.equal(g.ws.closed, 4040);
});

/* ---------- secrets stay secret ---------- */
test('the password and the Turnstile secret never appear in any answer, and comparisons are all-or-nothing', async () => {
  const S = await setup(); const out = [];
  out.push(JSON.stringify((await call(S.env, S.deps, authReq(good({ pw: 'nope' })))).body));
  const a = await call(S.env, S.deps, authReq(good({ ip: ip(9) }), { ip: ip(9) })); out.push(JSON.stringify(a.body));
  out.push(Buffer.from(a.body.ticket.split('.')[0], 'base64').toString());
  for (const s of out) { assert.ok(!s.includes('pelican'), s); assert.ok(!s.includes('ts-secret'), s); }
  assert.equal(await safeEqual('abc', 'abc'), true); assert.equal(await safeEqual('abc', 'abd'), false); assert.equal(await safeEqual('', ''), false);
});
test('the relay\'s source never logs anything', async () => {
  const fs = await import('node:fs'); for (const f of ['index.js', 'room.js', 'guard.js', 'core.js']) assert.ok(!/console\./.test(fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')), f);
});

test('the browser\'s permission check is answered even when the secrets are missing, so the game can show the real reason', async () => {
  const S = await setup({ ROOM_PASSWORD: '' });
  const r = await handle(new Request('https://relay.example/auth', { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST' } }), S.env, S.deps);
  assert.equal(r.status, 204); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  const a = await handle(authReq(good()), S.env, S.deps); assert.equal(a.status, 503); assert.equal(a.headers.get('access-control-allow-origin'), ORIGIN);
});
test('a crash inside the relay is answered as a server error the game can read', async () => {
  const S = await setup(); S.env.GUARD.get = () => { throw new Error('boom'); };
  const r = await handle(authReq(good()), S.env, S.deps); assert.equal(r.status, 500); assert.equal((await r.json()).err, 'server-error'); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  const f = await handle(authReq(good(), { origin: 'https://evil.example' }), S.env, S.deps); assert.equal(f.headers.get('access-control-allow-origin'), null, 'never for other sites');
});
