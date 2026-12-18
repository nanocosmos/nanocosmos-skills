# The wedding kit (hand-off document)

Made at the end of Step 5, in the user's language, as a document the user keeps, prints or shares
(with a helper): the Docs artifact type when the session offers it; otherwise one self-contained
printable HTML page (published as an artifact when possible, else sent as a file). Warm, short, no
tech words (see SKILL.md, "How to talk"). Fill in the real values; leave nothing as a placeholder.

QR code: make a PNG of the invitation link (`<page>#code=<guest code>`; Python: `pip install
qrcode[pil]`, then `qrcode.make(url).save("qr.png")`) and put it in the document. If that isn't
possible, leave it out and say once that any QR code website can make one from the link.

## Content (in this order)

**Title:** "<Names>: your wedding stream kit"

**1. For your guests**
- The invitation link, large, plus the QR code ("Put it in your invitation, your message or on a card
  at the venue for guests who want to send hearts").
- The guest code, for guests who type the page address themselves.
- One line: "Any browser, nothing to install. Guests can write in the guestbook before the day."

**2. Your studio (private)**
- The private studio link: "Only for you and the person who films. It opens your studio already
  unlocked. Don't post it anywhere."

**3. A few days before**
1. Test at the venue: same phone, same place, same Wi-Fi (or mobile data). Ask for the Wi-Fi password.
2. In the studio: the date (The big day), the program, and maybe a new guest code.
3. Charge everything; pack a tripod, a power bank and a cable; a clip-on microphone if you have one.

**4. On the day**
1. 20 minutes before: phone on the tripod, sideways, plugged in, "Do not disturb" on.
2. Studio link › "Turn on camera" › check picture and sound › "Go live".
3. At each moment of the program: "Start" (guests see "Now"; the recording gets a chapter).
4. Now and then: Guestbook › "Show on screen" for a lovely greeting.
5. At the end: "■ Stop live".

**5. After the day**
- Recordings: switch the recording to visible and give it a name ("Our wedding day").
- Guestbook › "Keepsake book" › "Print or save as PDF".
- Hide any greeting that shouldn't be in the book first.

**6. What costs money**
- Video: nanocosmos charges for the video watched (see your nanocosmos plan).
- Captions/translations (only if switched on): charged per streamed hour.
- The wedding page on Cloudflare: free up to about 85 guest-hours a day (for example 40 guests for
  2 hours). For more: the Cloudflare Workers paid plan, about 5 USD a month, cancel afterwards.

**7. Help**
- Something doesn't work: ask Claude with this skill, or nanocosmos support:
  https://www.nanocosmos.net/support
