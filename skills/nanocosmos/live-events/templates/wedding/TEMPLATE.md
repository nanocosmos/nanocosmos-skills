# Template: wedding

For weddings and similar family celebrations (vow renewal, engagement party), streamed privately to guests
who can't be there. It's an emotional, once-in-a-lifetime day, and often a friend or relative sets it up:
warm, short, reassuring. Test: would a nervous best man understand it and feel calm? Words in the chat:
"your wedding page", "the guest code", "the invitation link". Extra words not to use: stream name, token.

## Greeting (Step 1)

> Hi, and congratulations! I'll set up a private live stream of the wedding with you, step by step.
> Guests who can't be there get a private page with a guest code: they watch live, send hearts, write
> in the guestbook and see the program of the day. Afterwards you get the recording and a keepsake book
> with all the greetings.

What they get:
- a private **wedding page**: a **guest code** first (the invitation link lets guests straight in), the
  live video, **hearts** floating over the video for everyone, a **guestbook**, the **program** ("Now"
  while live), a countdown in each guest's own time (plus the couple's time when it differs),
  captions and translations for speeches (optional), recordings with chapters,
- a private **studio** made for a phone: go live from the browser (or OBS), guest count, hearts total,
  guestbook with "Show on screen" and "Hide", program "Start" (marks chapters), the guest code (change it,
  copy the invitation link), the date, recordings, the **keepsake book** (printable, save as PDF),
- a **wedding kit**: the invitation link with QR code, the guest code, the private studio link and an
  "on the day" checklist.

Map, step 2 line: "💐 Design your wedding page: names, date, language, look (3 min)". Step 5: "A test
run, together".
What's needed, item 4: **A phone or laptop with a camera for the day**, ideally on a small tripod, with
power and a good connection (venue Wi-Fi tested, or mobile data). A clip-on microphone near the couple
makes the vows clear.

## Design (Step 2)

ONE card with four questions:
1. **The couple's names** (text). Example: "Anna & Tom". This is the page title.
2. **The date, time and place** (text, optional). Example: "12 June 2027, 14:30, Lake Como". Used for the
   countdown (saved in Step 4) and the tagline ("Saturday 12 June 2027 · Lake Como"). Without a time, the
   tagline gets the date only and the couple sets the time in the studio (The big day).
3. **Language of the page** (selector).
4. **"Use our defaults, or customize?"**: "Use defaults (Recommended): rose, no logo, no captions." /
   "Customize: color, logo, captions, guest code".

Defaults: Rose `#b4577a`, no logo, a made-up guest code (like ROSE-4821), the program suggestion from the
presets (the couple edits it in the studio), no captions.

Customize card: **Color**: Rose (Recommended), Sage `#6b8f71`, Navy `#24365c`, Gold `#a8823f`. **Logo or
monogram**. **Captions** ("Translations for guests from abroad" is the useful one here). **Guest code**
(text, optional): "Leave empty and I'll make one up".

Languages shipped: `en`, `de`. Others: translate `en.json` with the warm, informal form the language uses
among family and friends (German "ihr", Polish "wy"), and wedding moments of that culture in the presets.

## Build and preview (Step 3)

`"template": "wedding"`, `"guestCode": ""` (or the couple's code). The build writes `site/guest-code.txt`;
the pages never contain the stream name (the build stops if they do). Pictures: `guest-code.png`,
`viewer-desktop.png` and `viewer-phone.png` (as a guest abroad sees it: both times, guestbook, hearts),
`viewer-program.png`, `studio-live.png`. Send the guest pictures.

## Online (Step 4)

Check the guest code works (deploy-cloudflare.md, "Templates with a guest code"). If the user gave a date
and time, save it: `POST /api/host/settings` (`nextClass` in ms, `nextNote` = the place, `nextMinutes`,
`tz` = the couple's IANA time zone), from the Cloudflare tab. Then "✅ Your wedding page is online." with
three things, clearly separated:
- 💌 **Invitation link** (put this in the invitation or message): `<page>#code=<guest code>`
- 🔑 **Guest code** (for guests who type it)
- 🔒 **Private studio link** (only for you and the person who films)

If more than about 30 guests will watch for hours, mention the paid Cloudflare plan once.

## A test run, together (Step 5)

Do it now and once more at the venue a few days before (same place, device, connection).
1. Open the **private studio link** on the phone or laptop that will film.
2. **Go live:** "Turn on camera", allow camera and microphone, phone sideways (on a tripod), "Go live".
3. On a second phone, open the **invitation link**: straight in. Tap hearts (they float up on both
   phones; the studio shows the total). Write a greeting.
4. Studio, Guestbook: "Show on screen" on that greeting. Program: change the suggestion to the real day,
   "Save program", then "Start" on the first point: the guest phone shows "Now".
5. **Captions check (if captions are on), never skip.**
6. Stop. The test recording can stay hidden. Hide the test greeting so it's not in the keepsake book.

If the user asks what "Recordings" are: every live stream is recorded; a few minutes after "Stop live"
it appears there, hidden from guests until switched to visible, with a name and an optional end date.

## Hand-off

The wedding kit: templates/wedding/kit.md. Known problems: templates/wedding/troubleshooting.md.
