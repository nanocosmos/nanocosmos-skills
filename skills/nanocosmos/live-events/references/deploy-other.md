# Other hosting (Vercel, Netlify, Render, a server): for developers only

Not for the typical audience of this skill: there is no guided path, and the user must know their
host. Recommend Cloudflare to everyone else. Not tested end to end on these hosts; the code parts
below are the same ones that are tested for the own computer and for Scaleway.

The site needs two things: something that runs it (Node.js), and somewhere that keeps its data between
requests (a database).

## A host that runs a Node program all the time (Render, Railway, Fly.io, a VPS)

Use the own-computer server unchanged (references/deploy-local.md, step 1 for the folder). It keeps
its data in `site.db` (SQLite), so the host needs a **persistent disk** for that file, and
only ONE running copy (SQLite on one disk). Start command: `node server.mjs` (Node 22.13+).
Settings: `PORT` from the host's environment is used automatically; set the host key in
`config.json` (`{"hostKey": "..."}`) before the first start, or read the generated one from the log.
The server listens on 127.0.0.1: for a host that needs 0.0.0.0, change the `listen(port, "127.0.0.1"`
line in `server.mjs`.

## Serverless hosts (Vercel, Netlify Functions)

No disk that lasts, so SQLite won't work. Use the PostgreSQL adapter from the Scaleway option
(`core/scaleway/d1-pg.js`, `handler.js`) with any hosted Postgres (Neon, Supabase, Vercel Postgres)
via `DATABASE_URL`, plus `HOST_KEY`. `handler.js` expects a Scaleway-style event
(`httpMethod`, `path`, `queryStringParameters`, `headers`, `body`); on these hosts write a 10-line
wrapper that passes the platform's web `Request` straight to `site.fetch(request, env, ctx)` instead,
since both already speak web `Request`/`Response`. The viewer page checks every 4 s while live:
check the host's free-plan request limits.

## Static part only

The viewer page alone (`site/class.html` as `index.html`, built with `api` pointing at wherever the
API runs) can go on any static host: GitHub Pages, GitLab Pages, Netlify, Vercel, Cloudflare Pages.
