/* One Room per room code: seats a host and one guest and passes each one's messages to the other.
   - A host opens the room; a guest can only join a room whose host is there, and only while the second seat is free.
   - Problems after the connection opens are told to the game as a close code it can explain:
       4001 room-taken, 4004 no-room, 4009 room-full, 4010 host-left, 4029 too-fast, 4022 bad-messages, 4040 idle
   - Each player may send MSG_RATE messages a second (the game sends 10); faster, and the connection is closed.
   - Malformed or oversized messages are dropped; enough of them and the connection is closed.
   - An hour with no messages closes the room. Nothing is ever written down except the hour's alarm.
   Uses Cloudflare's hibernating WebSockets, so a quiet room costs nothing while it waits. */
import { LIMITS, checkMsg, takeToken } from './core.js';

export class Room {
  constructor(ctx, env, deps) { this.ctx = ctx; this.deps = deps || { now: () => Date.now(), pair: () => new WebSocketPair(), upgrade: (ws) => new Response(null, { status: 101, webSocket: ws }) }; }
  seat(tag) { return this.ctx.getWebSockets(tag); }
  async fetch(req) {
    const role = req.headers.get('X-Role'), now = this.deps.now();
    const pair = this.deps.pair(), client = pair[0], server = pair[1];
    this.ctx.acceptWebSocket(server, [role]);
    const refuse = (code, why) => { server.close(code, why); return this.deps.upgrade(client); };
    if (role === 'host') { if (this.seat('host').length > 1) return refuse(4001, 'room-taken'); }
    else if (role === 'guest') {
      if (this.seat('host').length === 0) return refuse(4004, 'no-room');
      if (this.seat('guest').length > 1) return refuse(4009, 'room-full');
    } else return refuse(1008, 'role');
    server.serializeAttachment({ role, tok: LIMITS.MSG_BURST, at: now, last: now, bad: 0 });
    for (const ws of this.ctx.getWebSockets()) if (ws !== server) ws.send(JSON.stringify({ t: 'peer', on: true }));
    if (role === 'guest') server.send(JSON.stringify({ t: 'peer', on: true }));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + LIMITS.ROOM_IDLE_MS);
    return this.deps.upgrade(client);
  }
  async webSocketMessage(ws, msg) {
    const a = ws.deserializeAttachment(); if (!a) return; const now = this.deps.now();
    if (!takeToken(a, now)) { ws.close(4029, 'too-fast'); return; }
    if (!checkMsg(msg)) { a.bad++; ws.serializeAttachment(a); if (a.bad >= LIMITS.BAD_MSGS) ws.close(4022, 'bad-messages'); return; }
    a.last = now; ws.serializeAttachment(a);
    for (const o of this.ctx.getWebSockets()) if (o !== ws) { try { o.send(msg); } catch (e) { /* that side is going */ } }
  }
  async webSocketClose(ws) { this.left(ws); }
  async webSocketError(ws) { this.left(ws); }
  left(ws) {
    const a = ws.deserializeAttachment(); if (!a) return;
    for (const o of this.ctx.getWebSockets()) if (o !== ws) {
      try { if (a.role === 'host') o.close(4010, 'host-left'); else o.send(JSON.stringify({ t: 'peer', on: false })); } catch (e) { /* already gone */ }
    }
  }
  async alarm() {
    const now = this.deps.now(), all = this.ctx.getWebSockets(); if (!all.length) return;
    const last = Math.max(...all.map((w) => (w.deserializeAttachment() || {}).last || 0));
    if (now - last >= LIMITS.ROOM_IDLE_MS) { for (const w of all) { try { w.close(4040, 'idle'); } catch (e) { /* gone */ } } return; }
    await this.ctx.storage.setAlarm(last + LIMITS.ROOM_IDLE_MS);
  }
}
