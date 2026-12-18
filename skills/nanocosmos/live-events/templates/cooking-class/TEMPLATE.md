# Template: cooking class

For chefs, cooking schools and home cooks who teach live. The user is a chef with no tech background:
friendly, calm, a little playful. Words in the chat: "your class page", "your class".

## Greeting (Step 1)

> Hi! Nice, you want to stream your own cooking class. I'll set everything up with you, step by step.
> Your class gets live video with captions and translations, polls and quizzes, recipe cards,
> questions from viewers, recordings with chapters, and more.

What they get:
- a **class page** for viewers in the class language: live video, live captions and translations
  (optional), polls, quizzes, recipe cards, questions, "Next class" countdown with "Add to calendar",
  and recordings with chapters,
- a private **studio**: go live from the browser with the webcam (easiest) or with OBS, live timer,
  viewer count, polls, questions, chapters, next class, recordings,
- a **class kit** at the end: links, QR code, a short "before every class" checklist.

Map, step 2 line: "🎨 Design your class: name, language, look (2 min)". Step 5: "Your first live test, together".
What's needed, item 4: **A webcam and a microphone.** The one in your laptop is fine. (OBS is optional, for later.)

## Design (Step 2)

ONE card with three questions:
1. **Class name** (text). Example: "Nonna's Kitchen Live".
2. **Language you'll speak** (selector: the user's own language first and "(Recommended)", then 2 or 3
   others).
3. **"Use our defaults, or customize?"**: "Use defaults (Recommended): orange, no logo, no captions. You
   can change it at the preview." / "Customize: color, logo, captions".

Defaults: Paprika orange `#e8572a`, no logo, the default tagline, no captions, the first class date set
later in the studio.

Customize card: **Color**: Paprika orange (Recommended), Basil green `#3c7a4a`, Ocean blue `#2a7de8`,
Berry `#b8336a`. **Logo**, **Captions**, **Tagline** as in SKILL.md.

Languages shipped: `en`, `de`, `pl`, `es`. Others: translate `en.json` (SKILL.md, "Page text"), with
presets made of dishes from that cuisine.

## Build and preview (Step 3)

`"template": "cooking-class"`. Pictures: `viewer-desktop.png`, `viewer-phone.png` (between classes: next
class, calendar, share) and `studio-live.png`. Send the viewer pictures.

## Online (Step 4)

End with "✅ Your class page is online: <viewer link>" and the 🔒 private studio link.

## First live test, together (Step 5)

1. Open the **private studio link** (in Chrome or any browser on the computer you cook with).
2. **Go live:** "Turn on camera", allow camera and microphone, pick them if there are several, then "Go
   live". The same button says "Turn off camera" while the camera is on (locked while live). On a phone,
   the picture follows how it is held (upright or sideways), also with rotation lock on. With OBS
   (computers only): send the `site/obs/` files as one zip; Profile › Import, Scene Collection › Import,
   select both, Start Streaming. Black camera: double-click Camera, pick the device.
3. After a few seconds the header shows "Live" and the timer.
4. Open the class page on a phone. Show a poll, ask a question from the phone, mark a moment.
5. **Captions check (if captions are on), never skip:** pick a caption language on the phone and speak
   for 20 seconds. Ask (selector): "Do you see captions over the video?"
6. Stop. Under Recordings, switch the recording to visible. Set the next class.

## Hand-off

The class kit: templates/cooking-class/kit.md. Known problems: templates/cooking-class/troubleshooting.md.
