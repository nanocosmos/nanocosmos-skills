# The class kit (hand-off document)

Made at the end of Step 5, in the user's language, as a document the user keeps, prints or shares:
the Docs artifact type when the session offers it; otherwise one self-contained printable HTML page
(published as an artifact when possible, else sent as a file). Short, friendly, no tech words
(see SKILL.md, "How to talk"). Fill in the real values; leave nothing as a placeholder.

QR code: make a PNG of the viewer link (Python: `pip install qrcode[pil]`, then
`qrcode.make(url).save("qr.png")`) and put it in the document. If that isn't possible, leave it out
and say once that any QR code website can make one from the link.

## Content (in this order)

**Title:** "<Class name>: your class kit"

**1. Share with your viewers**
- The viewer link, large, plus the QR code ("Print it, put it on the fridge, or send it in WhatsApp").
- One line: "They open it in any browser; nothing to install."

**2. Your studio (private)**
- The private studio link, with: "Only for you. It opens your studio already unlocked. Don't share
  it. If it ever gets out, ask me (or nanocosmos support) for a new one."

**3. Every class, in three steps**
1. Open your studio link, about 10 minutes before the class.
2. Click "Turn on camera", check picture and sound, click "Go live" (or start OBS, if you use it).
3. When you're done: "Stop", then under Recordings switch the recording to visible and set the
   next class.

**4. During the class**
- Show a poll or recipe card: "Prepare polls and recipe cards", then "Show to viewers now".
- Questions from viewers appear next to the video; "Show on screen" puts one over the video.
- "Mark this moment" adds a chapter, so viewers can jump there in the recording.

**5. What costs money**
- Video: nanocosmos charges for the video watched (see your nanocosmos plan).
- Captions/translations (only if switched on): charged per streamed hour.
- The class page on Cloudflare: free for small classes (about 25 viewers for a 2-hour class a day).

**6. Help**
- Something doesn't work: ask Claude with this skill, or nanocosmos support:
  https://www.nanocosmos.net/support
