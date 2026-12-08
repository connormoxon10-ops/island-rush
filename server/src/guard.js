/* One Guard per address (named by a hash of it): counts failed logins and blocks the address for a while after too many.
   It is only reached from /auth, so a game in progress never touches it. */
import { noteFail, isBlocked } from './core.js';

export class Guard {
  constructor(ctx, env, deps) { this.ctx = ctx; this.now = (deps && deps.now) || (() => Date.now()); }
  async fetch(req) {
    const url = new URL(req.url), now = this.now(), st = (await this.ctx.storage.get('s')) || null;
    if (url.pathname === '/check') return Response.json({ blocked: isBlocked(st, now), wait: st && st.until ? Math.max(0, st.until - now) : 0 });
    if (url.pathname === '/fail') {
      const s = noteFail(st, now); await this.ctx.storage.put('s', s);
      await this.ctx.storage.setAlarm(now + 30 * 60_000);   /* tidy the record away half an hour after the last failure */
      return Response.json({ blocked: isBlocked(s, now) });
    }
    return new Response('not found', { status: 404 });
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
