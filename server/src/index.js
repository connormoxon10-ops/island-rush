/* Island Rush online relay: the front door.
   Two routes, both only for pages from ALLOWED_ORIGINS:
   - POST /auth  {v, pw, ts, mode: 'host' | 'join', code?}
     Checks, in order: this address is not blocked for failed logins, the Turnstile token is real (asked of Cloudflare),
     the group password matches. On success it answers with a ticket good for one minute: a new room code for a host,
     or the code given for a joiner. Failures count towards the address's block.
   - GET /ws?t=<ticket>  (a WebSocket)
     Checks the ticket and hands the connection to that room (room.js), which seats at most two players.
   Unauthenticated traffic never reaches a room, so strangers cannot use up the rooms' share of the free plan. */
import { PROTO, LIMITS, newCode, normCode, showCode, safeEqual, hashHex, signTicket, readTicket, allowedOrigins } from './core.js';
export { Room } from './room.js';
export { Guard } from './guard.js';

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function json(body, status, origin) {
  const h = { 'content-type': 'application/json', 'cache-control': 'no-store' };
  if (origin) { h['access-control-allow-origin'] = origin; h.vary = 'Origin'; }
  return new Response(JSON.stringify(body), { status, headers: h });
}

/* Every answer to the game's own page carries the header that lets the page read it, refusals and errors included:
   otherwise the browser hides the answer and the game can only say it could not reach the relay. */
export async function handle(req, env, deps) {
  const origin = req.headers.get('Origin') || '', okOrigin = allowedOrigins(env).includes(origin);
  try { return await route(req, env, deps, origin, okOrigin); } catch (e) { return json({ err: 'server-error', detail: String((e && e.message) || e).slice(0, 160) }, 500, okOrigin ? origin : null); }   /* what went wrong, so it can be fixed (an error message, never a secret) */
}
async function route(req, env, deps, origin, okOrigin) {
  const url = new URL(req.url);
  if (!okOrigin) return json({ err: 'origin' }, 403);
  /* the browser's permission check before a login: always answered, whatever state the relay is in */
  if (url.pathname === '/auth' && req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600', vary: 'Origin' } });
  if (!env.ROOM_PASSWORD || !env.TURNSTILE_SECRET) return json({ err: 'not-set-up' }, 503, origin);   /* fail closed */

  if (url.pathname === '/auth') {
    if (req.method !== 'POST') return json({ err: 'method' }, 405, origin);
    const raw = await req.text(); if (raw.length > LIMITS.BODY_BYTES) return json({ err: 'too-big' }, 413, origin);
    let b; try { b = JSON.parse(raw); } catch (e) { return json({ err: 'bad-request' }, 400, origin); }
    if (!b || typeof b !== 'object') return json({ err: 'bad-request' }, 400, origin);
    if (b.v !== PROTO) return json({ err: 'version', want: PROTO }, 426, origin);
    const mode = b.mode === 'host' ? 'host' : b.mode === 'join' ? 'join' : null, code = mode === 'join' ? normCode(b.code) : null;
    if (!mode || (mode === 'join' && !code)) return json({ err: 'bad-code' }, 400, origin);

    /* the address's record of failed logins (kept under a hash, never the address itself) */
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown', guard = env.GUARD.get(env.GUARD.idFromName(await hashHex('guard:' + ip)));
    const g = await (await guard.fetch('https://guard/check')).json();
    if (g.blocked) return json({ err: 'blocked', retry: Math.ceil(g.wait / 1000) }, 429, origin);
    const fail = async (err, status) => { await guard.fetch('https://guard/fail', { method: 'POST' }); return json({ err }, status, origin); };

    /* 1: the Turnstile check, verified with Cloudflare */
    if (typeof b.ts !== 'string' || !b.ts || b.ts.length > 2048) return fail('bad-check', 403);
    const form = new FormData(); form.append('secret', env.TURNSTILE_SECRET); form.append('response', b.ts); if (ip !== 'unknown') form.append('remoteip', ip);
    let tv = null; try { tv = await (await deps.fetch(SITEVERIFY, { method: 'POST', body: form })).json(); } catch (e) { return json({ err: 'check-unavailable' }, 503, origin); }
    const hosts = allowedOrigins(env).map((o) => new URL(o).hostname);
    if (!tv || tv.success !== true || !hosts.includes(tv.hostname)) return fail('bad-check', 403);

    /* 2: the group password */
    if (!(await safeEqual(String(b.pw ?? ''), env.ROOM_PASSWORD))) return fail('bad-password', 401);

    /* in: a ticket for a new room (host) or the room asked for (join) */
    const room = mode === 'host' ? newCode(crypto.getRandomValues(new Uint8Array(8))) : code;
    const ticket = await signTicket(env, { c: room, r: mode === 'host' ? 'host' : 'guest', e: deps.now() + LIMITS.TICKET_MS, n: crypto.randomUUID() });
    return json({ ticket, code: showCode(room) }, 200, origin);
  }

  if (url.pathname === '/ws') {
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ err: 'upgrade' }, 426, origin);
    const t = await readTicket(env, url.searchParams.get('t'), deps.now()); if (!t) return json({ err: 'ticket' }, 401, origin);
    const stub = env.ROOMS.get(env.ROOMS.idFromName(t.c)), h = new Headers(req.headers); h.set('X-Role', t.r);
    return stub.fetch(new Request('https://room/ws', { headers: h }));
  }
  return json({ err: 'not-found' }, 404, origin);
}

export default { fetch: (req, env) => handle(req, env, { fetch: (...a) => fetch(...a), now: () => Date.now() }) };
