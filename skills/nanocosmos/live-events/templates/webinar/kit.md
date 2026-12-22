# The webinar kit (hand-off document)

Made at the end of Step 5, in the user's language, as a document the user keeps, prints or shares:
the Docs artifact type when the session offers it; otherwise one self-contained printable HTML page
(published as an artifact when possible, else sent as a file). Short, friendly, no tech words
(see SKILL.md, "How to talk"). Fill in the real values; leave nothing as a placeholder.

QR code: make a PNG of the viewer link (Python: `pip install qrcode[pil]`, then
`qrcode.make(url).save("qr.png")`) and put it in the document. If that isn't possible, leave it out
and say once that any QR code website can make one from the link.

## Content (in this order)

**Title:** "<Webinar name>: your webinar kit"

**1. Share with your audience**
- The webinar link, large, plus the QR code ("Put it in your invitation email, on a slide or in
  your newsletter").
- One line: "They open it in any browser; nothing to install. They can send questions before it starts."

**2. Your studio (private)**
- The private studio link, with: "Only for you (and co-hosts you trust). It opens your studio already
  unlocked. Don't share it. If it ever gets out, ask me (or nanocosmos support) for a new one."

**3. Before every webinar**
1. In the studio: check the agenda and speakers, prepare a poll and your button ("Save for later").
2. About 15 minutes before: open the studio link, "Turn on camera", check picture and sound.
3. Open your slides in their own window; close notifications.

**4. During the webinar**
- "Go live". Share your slides: "Screen + camera" (you in the corner) or "Screen only"; "Camera"
  goes back to you.
- At each agenda point: "Start" (viewers see "Now"; the recording gets a chapter).
- Questions: approve them under "Waiting for your OK"; the most voted are on top. "Show on screen"
  puts one over the video; "Answered" when done.
- Polls: "Show to viewers now". Your button: "Show to viewers" at the right moment (for example
  near the end).

**5. After the webinar**
- "■ Stop live". Under Recordings, switch the recording to visible and give it a name.
- Questions: "Download as a list" (opens in Excel), then "Archive all questions" so the next webinar
  starts fresh.
- Set the date of the next webinar.

**6. What costs money**
- Video: nanocosmos charges for the video watched (see your nanocosmos plan).
- Captions/translations (only if switched on): charged per streamed hour.
- The webinar page on Cloudflare: free up to about 100 viewer-hours a day (for example 100 people for
  one hour). Bigger audiences: the Cloudflare Workers paid plan, about 5 USD a month.

**7. Help**
- Something doesn't work: ask Claude with this skill, or nanocosmos support:
  https://www.nanocosmos.net/support
