"""Preview content for the webinar (used by scripts/preview.py).
Pictures: viewer-desktop.png (Q&A), viewer-agenda.png (Agenda tab), viewer-phone.png."""


def seed(P):
    pre, t, sample = P.pre, P.t, P.sample
    nxt = (P.datetime.now() + P.timedelta(days=6)).replace(hour=18, minute=0, second=0, microsecond=0)
    P.post("/api/host/settings", {"nextClass": int(nxt.timestamp() * 1000), "nextNote": pre["placeholders"].get("nextNote", ""), "nextMinutes": 60}, host=True)
    P.post("/api/host/program", {"agenda": sample["agenda"], "speakers": sample["speakers"]}, host=True)
    cta = sample["cta"]
    b = P.post("/api/host/item", {"type": "cta", "title": cta["label"], "url": cta["url"], "body": cta["note"]}, host=True)
    P.post("/api/host/cta", {"item": b["id"]}, host=True)
    for n, text in enumerate(sample["questions"]):
        qid = P.post("/api/ask", {"voter": "asker-%d" % n, "name": "", "text": text})["id"]
        P.post("/api/host/question", {"id": qid, "action": "approve"}, host=True)
        for v in range(len(sample["questions"]) * 3 - n * 4):
            P.post("/api/upvote", {"id": qid, "voter": "fan-%d-%d" % (n, v)})
    P.post("/api/ask", {"voter": "late", "name": "", "text": t["askPlaceholder"]})
    q, opts = pre["poll"][0]
    poll = P.post("/api/host/item", {"type": "poll", "title": q, "options": opts}, host=True)
    c = pre["card"][0]
    P.post("/api/host/item", {"type": "card", "title": c[0], "body": c[2]}, host=True)
    P.post("/api/host/live", {"item": poll["id"]}, host=True)
    for i, v in enumerate("abcde"):
        P.post("/api/vote", {"item": poll["id"], "voter": "sample-" + v, "option": [0, 0, 1, 0, 2][i] % len(opts)})


def viewer_shots(P, browser):
    for name, vp, mob in (("viewer-desktop", (1366, 860), False), ("viewer-phone", (390, 844), True)):
        ctx = browser.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mob, has_touch=mob, locale=P.locale)
        pg = ctx.new_page(); pg.goto(P.base + "/", wait_until="domcontentloaded"); pg.wait_for_timeout(6000)
        P.badge(pg); P.shot(pg, name)
        if not mob:
            pg.click("#tab-agenda"); pg.wait_for_timeout(300)
            P.shot(pg, "viewer-agenda")
        ctx.close()


def banner_text(P):
    return P.t["askPlaceholder"]
