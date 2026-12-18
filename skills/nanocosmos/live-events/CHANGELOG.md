# Changelog: Live Events skill

## 1.1.0 (Dec 17, 2026)

Stage 2: the page code every event needs is shared (`core/parts/`, put in by `build_site.py` at
`/*@part <name>*/` markers): `studio-golive`, `studio-records`, `viewer-player`, `viewer-captions`,
`viewer-recordings`, `viewer-next`. Templates steer them with `"page"` in `template.json` and a few
`HOOKS`. About 900 lines that were three copies are now one.

What changes for each template:
- Cooking class: the newer go-live code from the webinar. Drawing runs on a background clock, so the
  picture keeps going while the studio tab is hidden. It still sends 854x480 (`desktopHD: false`) and has
  no screen sharing. The countdown shows the host's time to viewers in another time zone (the studio and
  the server now save the time zone).
- Webinar: the same countdown line in the host's time zone; otherwise unchanged.
- Wedding: unchanged for guests and the couple.
- Everything stored on devices keeps its old names (studio password, chosen caption language ...), so
  open studios and guests stay signed in after an update.
- Checked: all three build, previews and overlay checks pass; in a browser the studios (camera toggle,
  sizes, screen share only in the webinar, background drawing, unlock, date with time zone) and the
  pages (countdown from another time zone, share, calendar, webinar Q&A, wedding guest code, guestbook,
  hearts, keepsake book) work without errors.
- The three sites online are unchanged until they are rebuilt and put online again.

## 1.0.0 (Dec 17, 2026)

One skill with templates, replacing three separate skills:

| Template | Was | Its history |
| --- | --- | --- |
| `cooking-class` | live-cooking-class 2.1.2 | templates/cooking-class/CHANGELOG-before-live-events.md |
| `webinar` | live-webinar 1.0.1 | templates/webinar/CHANGELOG-before-live-events.md |
| `wedding` | live-wedding 1.0.0 | templates/wedding/CHANGELOG-before-live-events.md |

- Shared: the 5-step flow and how to talk (SKILL.md), one build (`build_site.py`, the template's switches
  in `template.json`: default title and color, OBS slides scene, guest code), one preview (`preview.py`,
  each template's sample content in `preview_sample.py`), the overlay check, Node and Scaleway hosting
  (`core/`), and the reference notes (hosting, with each template's free-plan limits in one table;
  nanocosmos; shared troubleshooting).
- Per template: `TEMPLATE.md` (audience, greeting, design card, preview pictures, end of Step 4, test
  run), `kit.md`, `troubleshooting.md`, its pages, server part and texts.
- Checked: today's three sites (herbatka, christmas songs webinar, Josi & Leo Twin) rebuilt with this
  skill come out byte for byte identical to what is online; all three previews and overlay checks pass.
- Own-computer hosting: `core/local/Start live page.command`, data in `site.db`.
