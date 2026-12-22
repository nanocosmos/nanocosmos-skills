---
triggers:
  - own computer
  - host locally
  - self-host
  - run on my computer
  - no cloud account
---

# Hosting on the user's own computer (free, no cloud account)

The site, studio and API run as one small Node program on the user's computer, with the data in one
SQLite file. Viewers never connect to it for the video (nanocosmos delivers that), only for the page,
polls, questions, guestbook and so on: light traffic that a home connection handles easily.

Trade-offs to say plainly before choosing this:
- The site works only while the computer is on and the program runs. Cooking class and webinar: put
  the viewer page on a free static host (section 4), so live video and recordings always work; then only
  the interactive parts pause when the computer is off. Wedding (guest code): guests get the video only
  through the code, which this computer checks, so it must run the whole day.
- Backups are the user's job: copy `site.db` now and then.
- The program listens only on the computer itself (127.0.0.1); a tunnel is the one door in.
- For non-technical users, recommend Cloudflare instead. The tunnel setup is where people get stuck.
- Going live from the browser needs a secure page: `http://localhost:PORT/studio` works on this
  computer; on any other device use the https tunnel address.

Used on macOS (Apple silicon). Needs Node 22.13 or newer (built-in `node:sqlite`).
No `npm install`.

## 1. Build the folder

```bash
python3 scripts/build_site.py config.json site
mkdir -p live-page
cp core/local/server.mjs core/local/d1-sqlite.mjs "core/local/Start live page.command" live-page/
python3 scripts/make_node_site.py site/worker.js live-page/site.mjs
cp -r site/obs live-page/OBS
```

Put the folder on the user's computer. If the session can reach it (device bridge), ask for access to
one folder (for example Documents) and write `live-page/` there; otherwise send it as a zip.
The device shell usually runs in a sandbox, so the USER starts the program, not Claude.

## 2. Start it (the user, in Terminal)

```
cd ~/Documents/live-page && bash "Start live page.command"
```

- First start prints a new host key (also saved in `config.json`, file mode 600) and the studio link
  `http://localhost:8787/studio#key=...`, which opens the studio unlocked.
- "Node.js is not installed / too old": install the LTS from https://nodejs.org and run it again.
- Keep the Terminal window open during the event. Stop with Ctrl+C.
- Port: the program uses, in this order, the `PORT` environment variable, `"port"` in `config.json`,
  or 8787. If that port is busy it says so and stops. The start message always shows the real one:
  "Viewer page: http://localhost:PORT/". Ask the user for that line before setting up the tunnel.

## 3. A public address (Tailscale Funnel, free, fixed address)

1. Install Tailscale (https://tailscale.com/download) and sign in.
2. In a second Terminal window: `tailscale funnel --bg PORT`, with the port from the start message
   ("Viewer page: http://localhost:PORT/"), not a fixed 8787. The start message prints this command
   with the right port. The first time it shows a link to allow Funnel for the tailnet; open it,
   allow, run the command again.
   If it was set up with the wrong port: `tailscale funnel reset`, then the command with the right port.
   Check with `tailscale funnel status`: it must show `proxy http://127.0.0.1:PORT`.
3. The address is `https://<computer>.<tailnet>.ts.net`. Viewer page: that address; studio: `/studio`.
   It stays the same every week.

Other tunnels work the same way (ngrok's free static domain: `ngrok http --url=<domain> PORT`).

## 4. Optional: keep the viewer page up when the computer is off

Rebuild with the tunnel address as the API and the static address as the viewer URL:

```json
"api": "https://<computer>.<tailnet>.ts.net",
"viewerUrl": "https://<static host>/"
```

Then upload `site/class.html` (renamed to `index.html`) to any static host: GitLab Pages, GitHub Pages,
Netlify, Cloudflare Pages. Copy the new `site.mjs` into the folder as well (step 1) so the studio
shows the right viewer link. Claude artifacts do NOT work for this page: their security rules block the
nanocosmos player and calls to the tunnel.

Not for the wedding: its page needs this computer for the guest code, and the stream name is never in
the page.

## Updating later

Rebuild, run `make_node_site.py` again into the folder, restart the program. The database, host key
and OBS settings stay.
