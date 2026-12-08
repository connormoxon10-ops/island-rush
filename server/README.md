# Island Rush online relay

The relay is a small Cloudflare Worker that passes messages between two players' games. It does not run the game and it stores nothing: no saves, accounts, names, passwords or addresses. The game itself stays on GitHub Pages as before.

**Status:** the relay exists, but the game does not use it yet. The Host / Join buttons come in the next pull request.

## How a connection is let in

Each step happens once per connection, not on every message:

1. **Attempt limit.** After 10 failed logins from one internet address within 10 minutes, that address is refused for 15 minutes.
2. **Turnstile.** The relay asks Cloudflare whether the browser's Turnstile token is real, unused and was issued for the game's website.
3. **Group password.** It is compared without giving away timing clues.
4. **Ticket.** If all three pass, the relay hands back a ticket that is good for one minute, plus a room code: a new one for **Host**, or the one typed in for **Join**.
5. **Room.** The game opens a WebSocket with the ticket. The room seats one host and one guest, and passes each player's messages to the other.

Unauthenticated traffic never reaches a room. Only pages from the game's site (`ALLOWED_ORIGINS` in `wrangler.toml`) are accepted. If either secret is missing, the relay refuses everyone.

## Limits on the room

- Messages must be small JSON objects of a known kind, up to 1 KB each. Anything else is dropped, and 20 bad messages close the connection.
- Each player may send up to 25 messages a second. The game sends 10. Going faster closes the connection.
- A room closes when the host leaves, or after an hour with no messages.
- The game is told why it was refused or disconnected through a WebSocket close code: room-taken, no-room, room-full, host-left, too-fast, bad-messages or idle.

## First-time setup

You need a Cloudflare account on the **Free** plan with **no payment method**. On the free plan, hitting a limit stops online play until 00:00 UTC (4 pm Pacific) instead of costing money.

1. **Turn on two-factor login** in your Cloudflare profile.
2. **Create a Turnstile widget** (already done):
   - Use the dashboard's **Turnstile** page and **Add widget**.
   - Hostname: `connormoxon10-ops.github.io`
   - Mode: Managed
   - The site key goes in the game. Keep the secret key private.
3. **Install Node.js** (the LTS version from nodejs.org) on a computer that has a terminal.
4. **Deploy.** Get the latest code (`git clone` or `git pull`), then in a terminal:
   ```
   cd island-rush/server
   npx wrangler login
   npx wrangler deploy
   npx wrangler logout
   ```
   - `login` opens your browser to approve access.
   - `deploy` uploads the relay and prints its address: `https://island-rush-relay.<your-subdomain>.workers.dev`
   - `logout` cancels the access again, so nothing is left signed in on that computer.
5. **Add the two secrets.** In the dashboard, go to **Workers & Pages**, open **island-rush-relay**, then **Settings → Variables and Secrets → Add**:
   - Type **Secret**, name `ROOM_PASSWORD`. The value is your group password: long, random, and used nowhere else (for example four random words joined by dashes).
   - Type **Secret**, name `TURNSTILE_SECRET`. The value is the Turnstile widget's secret key.
   - Then **Deploy** or **Save**. This needs no terminal.
6. **Add a rate-limiting rule** (optional but recommended): **Security → WAF → Rate limiting rules → Create rule**.
   - Match requests to the relay's hostname.
   - Allow about 20 requests per 10 seconds from one IP.
   - Action: Block.
7. **Send the relay's address to Claude**, so the game can be pointed at it. The address is not a secret.

## Later

- **Changing the password:** edit `ROOM_PASSWORD` in the dashboard. It takes effect within a minute, with no deploy. Everyone with the old password is locked out. Text friends the new one.
- **When the relay's code changes** (rare): pull the latest code and run the same three commands: `login`, `deploy`, `logout`.
- **Seeing use:** the relay's dashboard page shows requests per day. The free plan allows 100,000 Durable Object requests a day, and 20 game messages count as one request. That is roughly 28 hours of two-player games a day in total.
- **Turning it off:** delete or disable the Worker in the dashboard. Online play stops; single-player is unaffected.

## Tests

```
cd server && node --test test/*.test.js
```

These run in plain Node against a stand-in for Cloudflare's runtime and Turnstile, so no account is needed. They cover:

- the password and Turnstile checks, and the order they run in;
- missing secrets;
- the origin check and version check;
- the attempt limit and the block;
- ticket expiry, forgery and password changes;
- seating, passing messages along, and leaving;
- bad messages, the speed limit and idle rooms;
- that no secret appears in any reply.

These tests do not use Cloudflare's own runtime, so the first deploy is the first run on real Cloudflare.
