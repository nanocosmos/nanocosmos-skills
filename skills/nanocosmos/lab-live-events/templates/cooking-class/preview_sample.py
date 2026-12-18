"""Preview content for the cooking class (used by scripts/preview.py).
Pictures: viewer-desktop.png, viewer-phone.png (between classes: next class, calendar, share)."""


def seed(P):
    pre, t = P.pre, P.t
    nxt = (P.datetime.now() + P.timedelta(days=6)).replace(hour=18, minute=0, second=0, microsecond=0)
    P.post("/api/host/settings", {"nextClass": int(nxt.timestamp() * 1000), "nextNote": pre["placeholders"].get("nextNote", ""), "nextMinutes": 90}, host=True)
    q, opts = pre["poll"][0]
    poll = P.post("/api/host/item", {"type": "poll", "title": q, "options": opts}, host=True)
    c = pre["card"][0]
    P.post("/api/host/item", {"type": "card", "title": c[0], "body": c[2]}, host=True)
    P.post("/api/host/live", {"item": poll["id"]}, host=True)
    for i, v in enumerate("abcde"):
        P.post("/api/vote", {"item": poll["id"], "voter": "sample-" + v, "option": [0, 0, 1, 0, 2][i] % len(opts)})
    for v, text in (("q1", t["askPlaceholder"]), ("q2", pre["quiz"][0][0])):
        P.post("/api/ask", {"voter": v, "name": "", "text": text})


def viewer_shots(P, browser):
    for name, vp, mob in (("viewer-desktop", (1366, 860), False), ("viewer-phone", (390, 844), True)):
        ctx = browser.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mob, has_touch=mob, locale=P.locale)
        pg = ctx.new_page(); pg.goto(P.base + "/", wait_until="domcontentloaded"); pg.wait_for_timeout(6000)
        P.badge(pg); P.shot(pg, name); ctx.close()


def banner_text(P):
    return P.t["askPlaceholder"]
