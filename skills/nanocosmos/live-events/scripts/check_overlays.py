#!/usr/bin/env python3
"""Check that everything drawn over the video stays visible (captions, question banner, waiting screen).

Usage: python3 check_overlays.py OUTPUT_DIR [screenshot.png] [sample.json]
(sample.json: {"caption": ..., "question": ..., "label": ...} in the class language, for the picture)

The nanoPlayer puts its video at z-index:1. This loads OUTPUT_DIR/class.html, adds a stand-in element
for that video inside #playerDiv (z-index:1, like the real player), shows a caption, the question banner
and the waiting screen in turn, and asks the browser which element is really on top at each one's
centre. Exit code 0 = all visible, 1 = something is hidden behind the video.
With a screenshot path it also saves the video box with a sample caption, for the preview.
Needs Playwright with Chromium or Chrome.
"""
import os, sys

PROBE = """
async (sample) => {
  const $ = (id) => document.getElementById(id);
  if ($('gate')) $('gate').hidden = true;   // the guest-code screen comes before the video
  const fake = document.createElement('div');
  fake.id = 'fakePlayerVideo';
  fake.style.cssText = 'position:absolute;inset:0;z-index:1;background:linear-gradient(135deg,#6b4a32,#2b1d15)';
  $('playerDiv').appendChild(fake);
  const onTop = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return 'not shown';
    // overlays let taps through to the player's controls (pointer-events:none): test what is drawn, not what is tapped
    const pe = el.style.pointerEvents; el.style.pointerEvents = 'auto';
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    el.style.pointerEvents = pe;
    return hit && (hit === el || el.contains(hit)) ? 'ok' : 'hidden behind ' + (hit ? (hit.id || hit.tagName) : 'nothing');
  };
  const out = {};
  // waiting screen over the player
  $('wait').style.display = ''; $('wait').hidden = false;
  out.waitingScreen = onTop($('wait'));
  // live: waiting screen gone, caption and banner over the video
  $('wait').style.display = 'none';
  const cc = $('cc'); cc.style.pointerEvents = 'auto'; cc.textContent = sample.caption;
  out.captions = onTop(cc);
  $('stage').classList.add('ccon');
  $('bannerText').textContent = sample.question; $('banner').hidden = false;
  out.banner = onTop($('banner'));
  out.captionsWithBanner = onTop(cc);
  cc.style.pointerEvents = '';
  if (sample.label) {   // marks the picture as sample content
    const tag = document.createElement('div');
    tag.textContent = sample.label;
    tag.style.cssText = 'position:absolute;z-index:9;top:50%;left:50%;transform:translate(-50%,-50%);padding:6px 12px;border-radius:99px;background:rgba(255,255,255,.9);color:#222;font:600 13px Inter,sans-serif';
    document.querySelector('.video').appendChild(tag);
  }
  return out;
}
"""


def main():
    if len(sys.argv) not in (2, 3, 4):
        sys.exit("usage: check_overlays.py OUTPUT_DIR [screenshot.png] [sample.json]")
    page = os.path.abspath(os.path.join(sys.argv[1], "class.html"))
    shot = sys.argv[2] if len(sys.argv) >= 3 else None
    sample = {"caption": "Today we fold the dough: a little water on the edge, then press firmly.",
              "question": "Can I use butter instead of oil?", "label": ""}
    if len(sys.argv) == 4:
        import json
        sample.update(json.load(open(sys.argv[3], encoding="utf-8")))
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        exe = next((x for x in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser") if os.path.exists(x)), None)
        b = pw.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else pw.chromium.launch()
        pg = b.new_page(viewport={"width": 1366, "height": 860})
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("file:") else r.abort())  # page only, offline
        pg.goto("file://" + page, wait_until="domcontentloaded")
        pg.wait_for_timeout(500)
        res = pg.evaluate(PROBE, sample)
        if shot:
            pg.locator(".video").screenshot(path=shot)
        b.close()
    bad = {k: v for k, v in res.items() if v != "ok"}
    for k, v in res.items():
        print(("ok    " if v == "ok" else "FAIL  ") + k + ("" if v == "ok" else ": " + v))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
