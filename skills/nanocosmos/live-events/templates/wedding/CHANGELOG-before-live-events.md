# Changelog: Live Wedding skill

## 1.0.0 (Dec 17, 2026)

First version, built from the Live Webinar skill 1.0.1 (same setup flow, hosting, player, captions,
recordings, chapters, countdown, camera toggle, background drawing clock, address name rule).

New for weddings:
- **Guest code.** Guests type a short code once (case, spaces and dashes don't matter), or use the
  invitation link with `#code=...` (it leaves the address bar right away). Every guest call needs the
  code. The stream name is never in the pages: guests get it from `/api/join`, the studio after unlocking;
  the build stops if it leaks into a page. Made up at build time (like ROSE-4821), changeable in the
  studio. At most 30 wrong tries a minute per network (a venue shares one Wi-Fi). Pages are `noindex`.
- **Guestbook** (text, with name): visible to all guests right away; the couple can hide and show again.
  Reloaded every 15 s, served from a 4 s edge cache.
- **Greetings over the video:** "Show on screen" in the studio, a soft card at the top of the picture.
- **Hearts and reactions** (❤️ 🥂 😭 👏 🎉): taps float up at once, are sent in batches every 2.5 s
  (at most 30 per kind), and everyone else's appear as floats from the growing totals.
- **Program** of the day (time, moment, where or who); "Start" shows "Now" and marks a chapter. A
  suggestion from the presets until the couple saves their own.
- **The big day countdown** in each guest's time zone, plus "15:30 in Rome" when the couple's differs
  (the studio saves its time zone with the date).
- **Keepsake book:** a printable page with all visible greetings, the program and the hearts.
- Studio for a phone: tabs Live, Guestbook, Program, More; hearts total in the header. No polls,
  quizzes, Q&A, call-to-action or screen sharing.
- Warm, elegant look (Cormorant Garamond and Inter, ivory, rose by default).
- Texts in English and German (informal "ihr" for guests; some shared studio texts are still formal).
