/* Island Rush relay: the pieces that need no Cloudflare runtime (and so are tested directly in Node).
   Nothing here stores or logs a password, a token or an address. */

export const PROTO = 1;   /* the message format version; the game sends it and a mismatch is refused */

export const LIMITS = {
  BODY_BYTES: 4096,        /* largest /auth request */
  MSG_BYTES: 1024,         /* largest single game message */
  MSG_RATE: 25,            /* messages a second each player may send (the game sends 10) ... */
  MSG_BURST: 50,           /* ... with this much slack for a burst */
  BAD_MSGS: 20,            /* malformed messages before the connection is closed */
  TICKET_MS: 60_000,       /* a login is good for opening a connection within this long */
  ROOM_IDLE_MS: 3_600_000, /* a room nobody has sent anything to for an hour is closed */
  FAILS: 10,               /* failed logins from one address ... */
  FAIL_WINDOW_MS: 600_000, /* ... within ten minutes ... */
  BLOCK_MS: 900_000,       /* ... blocks it for fifteen */
};

/* room codes: eight characters with no look-alikes (no 0/O, 1/I/L), shown as XXXX-XXXX: about 850 billion of them */
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function newCode(bytes) {
  let s = ''; for (let i = 0; i < 8; i++) s += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  return s;
}
export function normCode(raw) {
  if (typeof raw !== 'string' || raw.length > 20) return null;
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length !== 8) return null;
  for (const ch of s) if (!CODE_CHARS.includes(ch)) return null;
  return s;
}
export const showCode = (c) => c.slice(0, 4) + '-' + c.slice(4);

/* ---------- comparing secrets without leaking timing clues ----------
   Both sides are hashed first, so the comparison always runs over 32 bytes whatever the lengths, then every byte is
   compared without stopping early. */
const enc = new TextEncoder();
async function sha256(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
export async function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0 && a.length > 0;
}
export async function hashHex(s) { return [...await sha256(s)].map((b) => b.toString(16).padStart(2, '0')).join(''); }

/* ---------- tickets: proof that a login passed, carried to the connection a moment later ----------
   A ticket is {room code, role, expiry, nonce} signed with a key made from both secrets, so changing the password
   also cancels every ticket. It expires in a minute and only says which room and which seat. */
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function hmacKey(env) {
  return crypto.subtle.importKey('raw', enc.encode('ticket:' + env.ROOM_PASSWORD + ':' + env.TURNSTILE_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function signTicket(env, body) {
  const p = enc.encode(JSON.stringify(body)), sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(env), p));
  return b64u(p) + '.' + b64u(sig);
}
export async function readTicket(env, tok, now) {
  if (typeof tok !== 'string' || tok.length > 600) return null;
  const parts = tok.split('.'); if (parts.length !== 2) return null;
  let p, sig; try { p = unb64u(parts[0]); sig = unb64u(parts[1]); } catch (e) { return null; }
  if (!(await crypto.subtle.verify('HMAC', await hmacKey(env), sig, p))) return null;
  let b; try { b = JSON.parse(new TextDecoder().decode(p)); } catch (e) { return null; }
  if (!b || typeof b.e !== 'number' || b.e < now || !normCode(b.c) || (b.r !== 'host' && b.r !== 'guest')) return null;
  return b;
}

/* ---------- game messages ----------
   The relay passes messages on untouched, but only small JSON objects of a known kind. Each game also checks
   everything it receives: a message is never trusted just because it came through here. */
export const MSG_KINDS = new Set(['hello', 's', 'ev', 'race', 'bye', 'ping']);
export function checkMsg(m) {
  if (typeof m !== 'string' || m.length === 0 || m.length > LIMITS.MSG_BYTES) return false;
  let o; try { o = JSON.parse(m); } catch (e) { return false; }
  return !!o && typeof o === 'object' && !Array.isArray(o) && MSG_KINDS.has(o.t);
}

/* a token bucket: MSG_RATE a second with MSG_BURST slack; state is a plain object so it can be saved with the socket */
export function takeToken(st, now) {
  st.tok = Math.min(LIMITS.MSG_BURST, (st.tok ?? LIMITS.MSG_BURST) + ((now - (st.at ?? now)) / 1000) * LIMITS.MSG_RATE); st.at = now;
  if (st.tok < 1) return false; st.tok -= 1; return true;
}

/* failed logins from one address: returns the new state and whether it is now blocked */
export function noteFail(st, now) {
  const s = { f: (st && st.f || []).filter((t) => now - t < LIMITS.FAIL_WINDOW_MS), until: st && st.until || 0 };
  s.f.push(now); if (s.f.length >= LIMITS.FAILS) { s.until = now + LIMITS.BLOCK_MS; s.f = []; }
  return s;
}
export const isBlocked = (st, now) => !!st && (st.until || 0) > now;

export function allowedOrigins(env) { return String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean); }
