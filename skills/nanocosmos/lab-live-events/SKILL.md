---
name: lab-live-events
description: Set up a complete interactive live event with nanocosmos, guided step by step for beginners, from templates. Use when someone wants to stream a live cooking class or cook-along, a webinar, online talk, product demo or town hall, or a wedding or family celebration for guests far away, or picks "Live Events" (or one of those templates) in the Builder Hub.
metadata:
  version: "1.1.0"
  updated: "2026-12-17"
---

# Live Events (Builder Hub use case, with templates)

Version 1.1.0 (Dec 17, 2026). What changed: `CHANGELOG.md`.

One setup for every kind of live event. The steps, the hosting, the build, the preview, the checks and
the page code every event needs (player, captions, recordings, countdown, going live, chapters) are
shared; each **template** brings what makes its event different: the conversation (greeting, design
questions, test run, hand-off), the look, the texts and its own features (polls, Q&A, guestbook ...).

| Template | For | Read |
| --- | --- | --- |
| `cooking-class` | live cooking classes, cook-alongs | templates/cooking-class/TEMPLATE.md |
| `webinar` | webinars, talks, product demos, town halls | templates/webinar/TEMPLATE.md |
| `wedding` | weddings, vow renewals, family celebrations (private, guest code) | templates/wedding/TEMPLATE.md |

**Pick the template first.** If the request names the event, take its template without asking. If not:
greet in one plain line ("Hi! I'll set up your live event with you, step by step."), then ONE card
"What are you streaming?" with the templates as options. Then read that template's TEMPLATE.md and follow
it together with this file: the template says WHAT to say and ask, this file says HOW the steps run.
Read only the chosen template's files.

The user is NOT technical. Every message, question and step is judged by one test: would someone with
no tech background understand it and feel calm? Each template names its audience and tone.

Video, recording and captions run on **nanocosmos** (the connector); the page runs on **Cloudflare**
(free). Other hosting only when the user asks for it (see Step 4).

## How to talk

- Friendly, short, plain words, in the user's language. Never use em dashes in text for the user.
- **No tech words in the chat.** Never say: worker, worker.js, script, checksum, D1, database,
  binding, API, ingest, RTMP, host key, secret, workers.dev, subdomain, Path A/B/C, upload, deploy,
  config, template (say "kind of event"). Say instead: "your page", "your studio", "your private studio
  link", "your web address", "put it online" (the template gives the exact words, like "your class
  page"). Keep technical progress to yourself; tell the user the outcome: "✅ Your page is online."
- **Every choice is a selector** (AskUserQuestion, 2 to 4 options, the recommended one first and
  marked "(Recommended)"). Free text (a name) goes in the same card as a text question. Never ask a
  choice in plain text. Only without a selector tool: a short numbered list.
- **The fewest decisions possible.** Use the template's defaults; ask only what can't be guessed.
  Everything can be changed at the preview or later in the studio.
- Do the work yourself whenever a tool allows it. Never ask for passwords or keys, never type a
  password into a page. Ask once before creating things in the user's accounts (one yes for all).

## The map and the progress line (always)

Right after the greeting, show the map, then create a task list with the same 5 steps (TaskCreate)
and tick them off as they finish. Start EVERY later message with the progress line, e.g.
**"Step 2 of 5 · Design"**, in the user's language. The map (step 2 and 5 wording from the template):

> **Here's how it goes (about 20 minutes):**
> 1. ✅ Check what you have (2 min)
> 2. 🎨 Design your page (2 to 3 min)
> 3. 🛠️ I build your page and show you a preview (2 min, I do this)
> 4. 🌐 Put it online (5 min, mostly me)
> 5. 🎥 Your first live test, together (10 min)

## Step 1 of 5 · Check

**Your very first reply is a greeting in plain text, and nothing else comes before it** (the template's
greeting, or the one-line greeting above when you still have to ask which event). No tool call, no
question card before the greeting. If a card would appear above your text, send the greeting first with
SendUserMessage (when available), then continue.

Then the map, then what's needed, each with one short line on why:
1. **A nanocosmos account** (free: https://builder.nanocosmos.net) and the **nanocosmos connector**
   connected in Claude. This runs your video.
2. **A free Cloudflare account** (https://dash.cloudflare.com). This puts your page online.
3. **Chrome with the Claude extension** (https://claude.ai/chrome), signed in to Claude and to
   Cloudflare. So I can put your page online for you.
4. The camera and microphone the template names.

One card: "Which of these do you have?" (multiSelect, one option per item). For each missing item,
give the shortest path and wait. Then check nanocosmos yourself (references/nanocosmos-setup.md,
step 1) and say only "✅ Your nanocosmos account is ready." Note `liveCaptioning`, `allowedOpcodes`,
the environment and the bintu base URL for later. Don't go on until this check passes.

## Step 2 of 5 · Design

Ask the template's design card (ONE card), and its "Customize" card only when chosen. Shared rules:
- **Logo** (selector): "No logo" / "I'll attach it". Any image file works (PNG, JPG, WebP, AVIF, HEIC,
  SVG); the build makes it small and light. Only if they send a link to someone else's website, ask once
  (selector) whether it's theirs, and prefer an attached file.
- **Captions** (only if `liveCaptioning`, selector): "No captions (Recommended)", "Captions in my
  language", "Translations into other languages" (then a multiSelect for which). Say once: captions are a
  paid extra, charged per streamed hour. On staging, own-language captions and translations can't be
  combined.
- **Tagline** (text, optional).

**Page text for the language.** Each template has `assets/i18n/<lang>.json` for the languages it ships
(listed in its TEMPLATE.md): the viewer page AND the studio (the `"studio"` section). For any other
language, copy the template's `en.json` to `<code>.json` and translate every value yourself, the
`"studio"` section included (`**bold**` marks stay): keep the keys and the `{n}` / `{avg}` / `{title}` /
`{time}` / `{when}` / `{place}` / `{votes}` / `{error}` / `{env}` / `{profile}` / `{scenes}`
placeholders, give plural objects the forms the language needs (`one`, `few`, `many`, `other` as
`Intl.PluralRules` names them), set `locale`, and adapt the presets and `preview` samples as the
template says. Don't mention this to the user beyond "I prepared your page in <language>."

Then a short summary of the plan and ONE yes (selector: "Yes, build it (Recommended)" / "Change something").

## Step 3 of 5 · Build and preview (you do this)

1. **Video channel**: create the stream with recording and thumbnails, and the captions setting if
   chosen (references/nanocosmos-setup.md, steps 2 and 3). Keep the stream name, `ingest.rtmp.url`
   (exactly as returned) and the stream id. Tell the user: "✅ Your video channel is ready."
2. **Build** (`python3 scripts/build_site.py config.json site`). Fields: `template`, `title`, `tagline`
   ("" = the template's default line), `accent`, `logo` (file path or ""), `env`, `bintuApi` (the
   connector's bintu base URL), `streamName`, `ingestUrl` (from step 1, never typed by hand), `lang`,
   `captions` (`{"source": "en", "languages": {"de": "Deutsch"}}` or `{}`), `obsOs` ("mac", "windows" or
   "linux"), and what the template adds (wedding: `guestCode`). The web address name comes from the title
   (`workerName` overrides it). The build makes `site/worker.js` (the whole site), the two pages and
   `site/obs/` (OBS files).
3. **Preview** (`python3 scripts/preview.py config.json site`): the template's pictures with sample
   content, each labelled "sample content". It also runs `scripts/check_overlays.py` and stops if
   captions, banner or waiting screen are hidden behind the video: never deliver a site that fails it.
   Send the pictures the template names and ask (selector): "Looks good (Recommended)" / "Change color" /
   "Change name or text" / "Change logo". If the preview can't run, still run `check_overlays.py site`
   and say one line.

## Step 4 of 5 · Online

Don't ask where to host: Cloudflare. Tell the user in one line what happens ("I'm putting your page
online in your Cloudflare account now."), then follow references/deploy-cloudflare.md:
- with a Cloudflare connector that can upload: Path A;
- otherwise with Claude in Chrome: Path C (the usual way). **Never use the browser inside the Claude
  app for Cloudflare: Cloudflare's anti-bot check refuses it.**
- if Chrome can't be used at all: Path B, guided, one step at a time.

No questions about the web address: if the account has no workers.dev address yet, set one made from
the company name (the rule in deploy-cloudflare.md), never from the event's name: every page in the
account shares it. Just tell the user their page address. If they want the shared part changed later,
see "Changing it later" there: it changes all their page links.
Make the studio password yourself (never show it, never call it a key): the user gets the **private
studio link** (`/studio#key=...`), which is their way in. Check the page opens, then end as the template
says (its links, clearly separated).

### When Chrome doesn't answer

Seen in practice: Chrome is open, but no browser is connected (`list_connected_browsers` is empty).
Check once yourself, then guide in this order, one step at a time, waiting for "done" and checking
again after each:
1. Click the puzzle piece icon in Chrome's toolbar, then **Claude**: the panel opens. Sign in with the
   same account as this chat (and the same organization, if they have several).
2. If it still doesn't answer: **chrome://extensions** › Claude › switch off and on again (no need
   to close Chrome; their other tabs stay). This fixed it in practice.
3. Only then offer Path B (guided).
"Claude too" (the Claude app or a claude.ai tab) doesn't connect Chrome: only the extension does.

Other hosting only if the user asks (own computer, EU hosting, their own server):
references/deploy-local.md, deploy-scaleway.md, deploy-other.md. For non-technical users, recommend
Cloudflare once (selector), then respect their choice.

## Step 5 of 5 · First live test, together

Follow the template's test, one step at a time, each confirmed with a selector ("Done (Recommended)" /
"Something's wrong"). If something's wrong: references/troubleshooting.md and the template's
troubleshooting.md. Captions check (if captions are on) is never skipped: pick a caption language on a
phone, speak for 20 seconds, ask (selector) "Do you see captions over the video?".

## The hand-off kit

Make the kit from the template's kit.md: as a document (the Docs artifact type when available; otherwise
one printable HTML page), in the user's language, with the real links and a QR code. Then end with ONE
next step at most.

## Shared page parts

`core/parts/` holds the code every event's pages share. A template's page asks for one with a marker
line, `/*@part <name>*/`, and `build_site.py` puts the part in its place:

| Part | Page | What |
| --- | --- | --- |
| `studio-golive` | studio | camera (on/off toggle), phone rotation, drawing on a background clock, screen share, Webcaster, OBS monitor |
| `studio-records` | studio | chapters, recordings, the next date (saves the time zone), unlocking the studio |
| `viewer-player` | page | waiting for the stream, the player, the box in the picture's shape, full screen |
| `viewer-captions` | page | live captions |
| `viewer-recordings` | page | recordings on the main stage, chapters, the "past" strip |
| `viewer-next` | page | countdown (with the host's time when it differs), calendar, share |

A template steers them with `"page"` in `template.json` (put into the pages as `PAGE`): `key` (prefix of
what is stored on the device), `screenShare`, `desktopHD` (computers send 1280x720, else 854x480),
`chaptersPath`, `lengths` and `defaultLength` (the date card), `ccLangKey`, `overlays` (what comes along
into full screen), `ics` (calendar id, reminder, file name, length). And with a few lines in its page:
`HOOKS` (`onPlay`, `onWaiting`, `shareUrl`) and `apiGet(path)` (how its page asks its server). A fix in a
part reaches every template with the next build.

## Adding a template

A new kind of event = a new folder `templates/<name>/` with `template.json` (name, defaultTitle, accent,
fallbackSlug, fallbackName, obsSlides, `guestCode` if guests need a code, and `page`), `TEMPLATE.md`
(audience and tone, greeting, what they get, design card, preview pictures, end of Step 4, test run),
`kit.md`, `troubleshooting.md`, `preview_sample.py` (`seed`, `viewer_shots`, `banner_text`) and `assets/`
(`class.html`, `studio.html` with the part markers, `worker.js`, `i18n/`). Start from the template
closest to it. Before shipping: build and preview it, and build every other template too.

## Files in this skill

- `templates/<name>/`: everything that makes an event type (see "Adding a template"). Don't edit a
  template per customer; change `config.json` and rebuild.
- `scripts/build_site.py`: builds any template's site and OBS files. `scripts/preview.py`: preview
  pictures (with the template's `preview_sample.py`). `scripts/check_overlays.py`: captions, banner and
  waiting screen stay above the video. `scripts/make_node_site.py`: the site for Node hosting.
- `core/parts/`: the shared page code (see "Shared page parts").
- `core/local/`, `core/scaleway/`: other hosting (only on request).
- `references/nanocosmos-setup.md`: stream, recording, captions, privacy notes.
- `references/deploy-cloudflare.md` (default), `deploy-local.md`, `deploy-scaleway.md`,
  `deploy-other.md`: hosting, limits per template. `references/troubleshooting.md`: shared problems.
- `CHANGELOG.md`: what changed (each template's history before this skill: its
  `CHANGELOG-before-live-events.md`).
