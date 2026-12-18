# Changelog: Live Cooking Class skill

## 2.1.2 (Dec 17, 2026)

- The shared part of the web address (`<page>.<this part>.workers.dev`) is made from the company name
  (email domain, or the nanocosmos organisation name for personal mail), never from the first event's
  name: it is shared by every page in the Cloudflare account (seen: "nanocosmos-kitchen" under a
  webinar). Changing it later only works in the dashboard and breaks all old links; how, in
  references/deploy-cloudflare.md.

## 2.1.1 (Dec 17, 2026)

From the class "herbatka".

- Studio: the camera button is now a toggle. "Turn on camera" starts camera and microphone; the
  same button then says "Turn off camera" and stops both. While live it is locked and says
  "Camera on" (stop the class first). Text in en, de, pl, es (`studio.turnOffCamera`; translate it
  for other languages).

## 2.1.0 (Dec 17, 2026)

From testing the class "pierogissimo" on an iPhone.

- The class page player now has its own controls (play/pause, sound, volume, full screen). Full
  screen can be left again with the same button (or Esc).
- Captions and the viewer question come along into full screen (computers and Android; iPhones
  use their own video player there, without page overlays).
- Removed the bar under the video ("Live now", "Sound on", "Full screen"); it shows only while a
  recording plays (its name and "Back to live").
- The viewer question is a slim strip at the top of the video, at most two lines, smaller on phones;
  taps go through it to the player.
- Captions sit just above the player's control bar, a little smaller on phones.
- `check_overlays.py` checks what is drawn, so overlays that let taps through still pass.

## 2.0.0 (Dec 16, 2026)

Rebuilt for non-technical chefs and tested end to end with the class "pierogi mniami"
(Spanish, captions into 4 languages, browser and phone go-live, test stream).

### Guided setup
- 5 steps instead of 8, shown as a map at the start, with a progress line ("Step 2 of 5") and a task list.
- Plain words only: no technical terms in the chat. Every choice is a selector with a recommended
  option; defaults (orange, no logo, no captions) mean as few questions as possible.
- Preview pictures of the class page, studio and captions before anything goes online, marked
  "sample content".
- A class kit at the end: viewer link with QR code, private studio link, "before every class"
  checklist, costs, help.

### Hosting
- Cloudflare is the default; the class page goes online without questions about the web address
  (a workers.dev address is set from the class name if the account has none).
- New way to put the page online through the user's signed-in Chrome (Claude in Chrome), because
  the Cloudflare dashboard editor and the Claude app's browser failed in tests.
- Updates keep the studio password (`keep_bindings`); the user gets a private studio link instead
  of a password.
- Own computer (Node.js + Tailscale), Scaleway and other hosts stay available on request.

### Going live
- Go live from the browser (webcam, no install), marked "Easiest"; OBS stays as an option with
  ready-made profile and scene files, on computers only.
- Phone studio: tabs (Live, Questions, Polls, More), a big Stop button also in the top bar, a
  sideways layout with a tab rail.
- The picture follows the phone: upright sends a tall picture, sideways a widescreen one, always
  the right way up, also with rotation lock on (motion sensor). The class page reshapes its player
  to the picture, so there are no black bars.

### Class page and studio
- Captions, question banner and waiting screen fixed to show above the video; `check_overlays.py`
  tests it on every build.
- Next class with countdown, "Add to calendar" and "Share"; recordings with chapters.
- Class page and studio in the class language: English, German, Polish and Spanish included; any
  other language is translated during setup.
- Any logo format (PNG, JPG, WebP, AVIF, HEIC, SVG), made small automatically.

### nanocosmos
- Production environment; the OBS server is taken from the stream record (`ingest.rtmp.url`).
- Captions and translations verified end to end on production.

## 1.0 (before Dec 2026)
First version: guided 8-step setup on the nanocosmos staging environment, OBS only, English pages,
Cloudflare set up by hand in the dashboard.
