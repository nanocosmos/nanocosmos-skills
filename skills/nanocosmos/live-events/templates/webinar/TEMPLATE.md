# Template: webinar

For webinars, online talks, product demos, live presentations and town halls. The user is a marketing
manager or a speaker: friendly, calm, professional. Words in the chat: "your webinar page", "your webinar".
Extra words not to use: canvas, CSV (say "a list you can open in Excel").

## Greeting (Step 1)

> Hi! Great, you want to run your own webinar. I'll set everything up with you, step by step.
> Your webinar gets live video with screen sharing, Q&A where viewers vote for the best questions,
> polls, your agenda and speakers, a button for your offer, recordings with chapters, and more.

What they get:
- a **webinar page**: live video (talk or slides), **Q&A with upvotes** (approved first, most voted on
  top), polls, ratings, key points, the **agenda and speakers**, a **call-to-action button**, captions
  and translations (optional), "Next webinar" countdown, recordings with chapters,
- a private **studio**: go live from the browser and **share the screen** (slides with the speaker in
  the corner, switchable while live), or OBS; Q&A moderation, agenda "Start" (marks chapters), polls,
  the button, next webinar, recordings,
- a **webinar kit**: links, QR code, a "before every webinar" checklist.

Map, step 2 line: "🎨 Design your webinar: name, language, look, agenda (3 min)".
What's needed, item 4: **A computer with a webcam and a microphone.** The laptop ones are fine; a headset
sounds better. (Screen sharing needs a computer; a phone can go live with its camera only.)

## Design (Step 2)

ONE card with four questions:
1. **Webinar name** (text). Example: "Product Update Live".
2. **Language you'll speak** (selector).
3. **"Use our defaults, or customize?"**: "Use defaults (Recommended): blue, no logo, no captions." /
   "Customize: color, logo, captions".
4. **Agenda and speakers** (selector): "I'll add them later in my studio (Recommended)" / "I'll type them
   now" (then one text question: "Write your agenda and speakers, any way you like"; turn the answer
   into the agenda and speakers yourself).

Defaults: Ocean blue `#2a7de8`, no logo, the default tagline, no captions, questions approved before
everyone sees them, quizzes off, the first webinar date set later in the studio.

Customize card: **Color**: Ocean blue (Recommended), Teal `#138a7e`, Indigo `#4f46e5`, Coral `#e8572a`.
**Logo**, **Captions**, **Tagline** as in SKILL.md.

Languages shipped: `en`, `de`. Others: translate `en.json`, presets and `preview` samples included.

## Build and preview (Step 3)

`"template": "webinar"`. The OBS files include a "Slides + camera" scene. Pictures: `viewer-desktop.png`
(Q&A), `viewer-agenda.png`, `viewer-phone.png`, `studio-live.png`. Send the viewer pictures (and the
studio picture if they want to see it).

## Online (Step 4)

If the user typed an agenda in Step 2, save it once the page is online: `POST /api/host/program`
(`{"room": STREAM, "agenda": [{"time","title","speaker"}], "speakers": [{"name","role"}]}`, header
`x-host-key`), from the Cloudflare tab. End with "✅ Your webinar page is online: <viewer link>" and the
🔒 private studio link. Before a big webinar (more than about 80 people), mention the paid Cloudflare plan
once (deploy-cloudflare.md, limits).

## First live test, together (Step 5)

1. Open the **private studio link** in Chrome on the computer you'll present from.
2. **Go live** from the browser: "Turn on camera" (then "Turn off camera"; locked while live), "Go live".
   **Share your screen:** "Screen + camera" (slides with you in the corner) or "Screen only"; "Camera"
   goes back; works before and during the webinar. Tip: share one window (the slides), not the whole
   screen. On a Mac the first time: System Settings › Privacy & Security › Screen Recording › Chrome,
   then reload. With OBS: as in the cooking class, plus the "Slides + camera" scene.
3. After a few seconds the header shows "Live" and the timer.
4. Open the webinar page on a phone. Send a question from the phone: it waits in the studio under
   "Waiting for your OK"; "Approve": it appears on the phone, vote for it there (▲). "Show on screen".
   Show a poll. Agenda: "Start" on a point: the phone shows "Now". Show the button and tap it on the
   phone: the studio counts the click.
5. **Captions check (if captions are on), never skip.**
6. Stop. Recordings: switch the recording to visible. Set the next webinar. After a real webinar:
   "Download as a list" keeps the questions; "Archive all questions" starts the next one fresh.

## Hand-off

The webinar kit: templates/webinar/kit.md. Known problems: templates/webinar/troubleshooting.md.
