---
triggers:
  - Cloudflare
  - Cloudflare Worker
  - Cloudflare Workers
  - workers.dev
  - Cloudflare D1
  - put the event page online
---

# Putting the site online with Cloudflare (free)

The whole site is ONE file, `worker.js`, built by `scripts/build_site.py`. It needs:
- a Cloudflare Worker (runs the site),
- a D1 database bound as `DB` (whatever the template keeps: polls, questions, guestbook, chapters, recording choices; tables are
  created automatically on first use),
- a secret `HOST_KEY` (the password for the host controls on the studio page).

Address afterwards: `https://WORKER-NAME.ACCOUNT-SUBDOMAIN.workers.dev` (viewers) and `/studio` (host).

## Path A: automatic (Cloudflare MCP connected)

If the session has Cloudflare's official MCP (https://mcp.cloudflare.com/mcp, full Cloudflare API),
ask the user once, in plain words: "May I create the website and its database in your Cloudflare account?"
Then:
1. Get the account id (list accounts).
2. Create a D1 database named like the Worker (e.g. `nonnas-kitchen`); keep its id.
3. Upload the Worker as a module: `PUT /accounts/{account_id}/workers/scripts/{name}`, multipart,
   part `worker.js` (type `application/javascript+module`) plus `metadata`:
   ```json
   {"main_module":"worker.js","compatibility_date":"2026-01-01",
    "bindings":[{"type":"d1","name":"DB","id":"<D1 id>"},
                {"type":"secret_text","name":"HOST_KEY","text":"<host key>"}]}
   ```
   Host key (the studio password): generate a random one (`studio-` + 12 letters/digits). Don't
   show it in the chat; the user gets the private studio link `/studio#key=<key>` (and the hand-off kit).
4. Turn on the workers.dev address: `POST /accounts/{account_id}/workers/scripts/{name}/subdomain`
   with `{"enabled":true}`; read the account subdomain with `GET /accounts/{account_id}/workers/subdomain`.
   **No workers.dev address yet** (a new account; `GET .../workers/subdomain` fails with code 10007):
   set one yourself with `PUT /accounts/{account_id}/workers/subdomain` and `{"subdomain":"<name>"}`.
   Don't ask the user. This name is shared by EVERY page in the account (every class, webinar, wedding and
   later events), so it is never made from an event name. Use the company name: the part of the
   Cloudflare account's email domain before the dot (`anna@example-bakery.com` gives `example-bakery`), or,
   for a personal mail address (gmail, outlook, icloud, gmx, web.de and the like), the nanocosmos
   organisation name. Make it address-safe like `build_site.slug`. If it's taken,
   add `-live`, then a number. Tell the user only their page address.
   **Changing it later** is account-wide and breaks every old page link (the old address stops at
   once; the new one can take a few minutes). The API refuses a change (409, code 10036 "Account
   already has an associated subdomain"); only the dashboard can do it: `/{account_id}/workers/subdomain`
   ("Change account subdomain": type the name, it shows "Not available" or a check mark, Continue,
   Update). Ask first (selector), naming the pages whose links change; check the name is free before
   asking for the final yes.

The old "Workers Bindings" Cloudflare MCP (deprecated) can create D1 databases but cannot upload
Workers: use Path B for the upload then.

## Path B: guided, in the Cloudflare dashboard (about 10 minutes)

Send `worker.js` to the user first (SendUserFile). Then give ONE step at a time and wait for "done".
If the built-in browser or Claude in Chrome is available and the user is signed in, offer to do the
clicks for them; the user still types the host key themselves (never type secrets into a form).

1. **Account**: sign up or log in at https://dash.cloudflare.com (free plan is enough).
2. **Create the Worker**: Workers & Pages > Create > Start with "Hello World" > name it
   (e.g. `nonnas-kitchen`) > Deploy.
3. **Put the site in**: on the new Worker click "Edit code". Select everything in the editor and
   delete it. Open `worker.js`, copy all of it, paste it into the editor. Click Deploy.
4. **Create the database**: Storage & Databases > D1 > Create database > name `nonnas-kitchen` > Create.
5. **Connect the database**: back on the Worker > Settings > Bindings > Add > D1 database.
   Variable name: `DB` (exactly, capital letters). Database: `nonnas-kitchen`. Deploy.
6. **Set the host key**: Worker > Settings > Variables and Secrets > Add > type "Secret".
   Name: `HOST_KEY`. Value: a password the user makes up (not one they use elsewhere). Deploy.
7. **Open it**: the Worker's page shows the address `https://nonnas-kitchen.<name>.workers.dev`.
   Viewer page: that address. Host page: add `/studio`.

Check: `/studio` loads, entering the host key shows the controls, a wrong key says "Wrong host key".

When Claude does these clicks in the user's browser, Claude may also generate the host key (as in
Path A: `studio-` + 12 random letters/digits) and set it as the secret. Don't show the key itself:
give the user the private studio link `/studio#key=<key>` (and put it in the hand-off kit).

## Path C: through the signed-in dashboard in Chrome (the usual way without a connector)

The dashboard's code editor may not load its files; Path B step 3 is then impossible, and this path
doesn't need it.Path C needs Claude in Chrome. **Not the browser inside the Claude app**: Cloudflare's anti-bot check
refuses its sign-in. Open https://dash.cloudflare.com in a new Chrome tab; the
account id is the first part of the address after sign-in. In the user's signed-in Cloudflare tab:

1. **Get the file into the page.** Add a hidden `<input type=file>` to the page with `javascript_tool`
   and put `worker.js` into it with `file_upload` (the file must sit in the session's start folder,
   e.g. `/home/claude`). Read it with `files[0].text()` and compare its SHA-256 with the local file
   (`sha256sum worker.js`) before going on. Compare INSIDE the page (pass the expected hash in and
   return "match"/"differs"): the browser tool hides long hex strings and ids in its output.
   Keep the file text, account id, database id and key in page variables (`window.__x`), not in
   tool output; delete them and the file input when done.
2. **Call the same API as Path A** from the page, with the user's session:
   `fetch('/api/v4/accounts/{account_id}/...', {credentials:'include'})`.
   - create the D1 database (`POST .../d1/database {"name":"nonnas-kitchen"}`), keep its id,
   - `PUT .../workers/scripts/{name}` as multipart: the `worker.js` part
     (`application/javascript+module`) and the `metadata` part with the D1 binding `DB` and the
     `HOST_KEY` secret (exactly as in Path A, step 3),
   - `POST .../workers/scripts/{name}/subdomain` with `{"enabled":true}`.
3. **Check**: `/api/host/overview?room=STREAM` with the right key (header `x-host-key`) returns
   anything but 401; a wrong key returns 401 (these API calls work from the dashboard tab).
   The pages themselves can't be read from the dashboard tab (no cross-site access for HTML):
   open the viewer address in a new tab and read it there (title, `lang`, `/studio` 200).
   The cloud workspace usually can't reach workers.dev at all: check from Chrome.

The studio password is generated by Claude here (in the page, `crypto.getRandomValues`). Don't show
it in the chat: give the user the private studio link `/studio#key=<key>` instead, and put both in
the hand-off kit.

## Changing the site later

Rebuild with `build_site.py` and repeat step 3 (paste the new `worker.js`, Deploy). The database and
host key stay; new tables (such as `reactions` for the hearts) are created by themselves.
With Path A or C, upload again with the same name.

**Warning for updates through the API (Path A and C):** an upload replaces ALL bindings. Without the
following, an update wipes the host key and the studio says "Wrong host key" for every key:
send `"keep_bindings":["secret_text"]` in the metadata and list the D1 binding again:
```json
{"main_module":"worker.js","compatibility_date":"2026-01-01",
 "bindings":[{"type":"d1","name":"DB","id":"<D1 id>"}],
 "keep_bindings":["secret_text"]}
```
Then tell the user to reload the page once (or add `?fresh=1`): browsers keep the old page.

## After deploying

Give the user the private studio link: `https://<worker address>/studio#key=<host key>`. It opens the
studio already unlocked on any device and remembers it; the key leaves the address bar right away.
They can also copy it later from the studio (Setup > "Your private studio link").

## Limits on the free plan

100,000 requests a day. How much that carries depends on the template (how often its pages check in):

| Template | Checks while live | Requests per viewer-hour | Free plan, about | For example |
| --- | --- | --- | --- | --- |
| cooking-class | polls every 2 s | 1,800 | 50 viewer-hours a day | 25 people for 2 hours |
| webinar | Q&A and polls every 4 s | 900 | 100 viewer-hours a day | 100 people for 1 hour |
| wedding | every 4 s, guestbook every 15 s | 1,150 | 85 guest-hours a day | 40 guests for 2 hours |

While waiting, every page checks once a minute (wedding: every 30 s) and stops after 15 minutes, so
open tabs between events cost almost nothing. Above the limit Cloudflare answers with error 1027 until
the next day. Bigger audiences: the Workers paid plan, about 5 USD a month (for a one-off event,
cancel afterwards). Say so before an event that will go past the free plan.

The studio's "watching" count is kept in memory. Cloudflare runs several copies of the site, so on
Cloudflare it is an estimate (each copy counts its own viewers); on one server it is exact.

## Templates with a guest code (wedding)

- The build writes the first guest code to `site/guest-code.txt` (also printed). It is built into
  `worker.js`, never into the pages; it can be changed in the studio (Links › Guest code).
- The stream name is only in `worker.js`: guests get it from `/api/join` with the right code, the studio
  from `/api/host/overview` with the studio password. `build_site.py` stops if it ever leaks into a page.
- Checks after putting it online (from the dashboard tab, like the other checks): `POST /api/join`
  with header `x-guest-code: <code>` answers 200 with the stream; with a wrong code 403.
