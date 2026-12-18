"""Preview content for the wedding (used by scripts/preview.py).
Pictures: guest-code.png (the first screen), viewer-desktop.png and viewer-phone.png (after the code, seen
from a guest in another time zone: countdown with both times, guestbook, hearts), viewer-program.png."""
import os


def code(P):
    return open(os.path.join(P.out, "guest-code.txt"), encoding="utf-8").read().strip()


def seed(P):
    sample, c = P.sample, code(P)
    nxt = (P.datetime.now() + P.timedelta(days=24)).replace(hour=14, minute=30, second=0, microsecond=0)
    P.post("/api/host/settings", {"nextClass": int(nxt.timestamp() * 1000), "nextNote": sample.get("nextNote", ""), "nextMinutes": 480, "tz": "Europe/Rome"}, host=True)
    P.post("/api/host/program", {"program": sample["program"]}, host=True)
    first = None
    for n, (name, text) in enumerate(sample["greetings"]):
        g = P.post("/api/greet", {"voter": "guest-%d" % n, "name": name, "text": text}, code=c)
        first = first or g["id"]
    P.post("/api/host/greeting", {"id": first, "action": "feature"}, host=True)
    P.post("/api/react", {"counts": {"heart": 24, "cheers": 9, "tears": 6, "clap": 4, "party": 3}}, code=c)


def viewer_shots(P, browser):
    ctx = browser.new_context(viewport={"width": 1366, "height": 860}, locale=P.locale)
    pg = ctx.new_page(); pg.goto(P.base + "/", wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
    P.badge(pg); P.shot(pg, "guest-code"); ctx.close()
    for name, vp, mob in (("viewer-desktop", (1366, 860), False), ("viewer-phone", (390, 844), True)):
        ctx = browser.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mob, has_touch=mob, locale=P.locale, timezone_id="America/Toronto")
        pg = ctx.new_page(); pg.goto(P.base + "/#code=" + code(P), wait_until="domcontentloaded"); pg.wait_for_timeout(6000)
        P.badge(pg); P.shot(pg, name)
        if not mob:
            pg.click("#tab-program"); pg.wait_for_timeout(300)
            P.shot(pg, "viewer-program")
        ctx.close()


def banner_text(P):
    return P.sample["greetings"][0][1]
