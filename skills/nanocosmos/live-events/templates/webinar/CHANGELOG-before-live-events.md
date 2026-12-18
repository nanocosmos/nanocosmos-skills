# Changelog: Live Webinar skill

## 1.0.1 (Dec 17, 2026)

- The shared part of the web address (`<page>.<this part>.workers.dev`) is made from the company name
  (email domain, or the nanocosmos organisation name for personal mail), never from the first event's
  name: it is shared by every page in the Cloudflare account (seen: "nanocosmos-kitchen" under a
  webinar). Changing it later only works in the dashboard and breaks all old links; how, in
  references/deploy-cloudflare.md.

## 1.0.0 (Dec 17, 2026)

First version, built from the Live Cooking Class skill 2.1.1 (same setup flow, hosting, player,
captions, recordings, chapters, next-event countdown, camera toggle).

New for webinars:
- **Q&A with upvotes and moderation.** Questions wait for the host's OK by default (switch in the
  studio); approved questions are visible to all, one vote per viewer, most voted first. The asker
  sees their own waiting question. Studio: "Approve", "Show on screen", "Answered", "Hide",
  "Download as a list" (CSV for Excel) and "Archive all questions" (two clicks) to start fresh.
  Questions can be sent before the webinar starts.
- **Screen share from the browser.** "Camera", "Screen + camera" (camera as a rounded window in the
  bottom right) or "Screen only", switchable while live. Computers send 1280x720 at up to 1.8 Mbit/s
  (slides stay sharp); phones keep 854x480. Drawing runs on a Web Worker clock and reads the screen
  with MediaStreamTrackProcessor where available, so it keeps going while the studio tab is in the
  background.
- **Agenda and speakers.** Edited in the studio, shown to viewers in their own tab. "Start" on a
  point shows it as "Now" and marks a chapter; cleared when the webinar ends.
- **Call-to-action button** under the video (text, link, optional line), shown and hidden by the
  host; clicks counted once per viewer. Links must start with https://.
- Polls, ratings and "key points" cards as before; quizzes are hidden until switched on in the studio.
- Viewer page: calm, professional look (Inter, light background, blue default), tabs Q&A / Poll /
  Agenda; a new poll switches to the Poll tab. Checks every 4 s while live (was 2 s) so bigger
  audiences fit the free Cloudflare plan.
- OBS files include a "Slides + camera" scene (whole screen, camera in the corner).
- Texts in English and German; other languages are translated during setup.
- Own storage keys (`wb-...`), so a cooking studio on the same device doesn't mix in.
