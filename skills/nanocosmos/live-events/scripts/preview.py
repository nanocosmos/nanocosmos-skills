#!/usr/bin/env python3
"""Preview a built site before it goes online (SKILL.md, Step 3). Works for every template.

Usage: python3 preview.py config.json OUTPUT_DIR

Runs the site locally (core/local server, a throw-away SQLite file), fills it with sample content in the
page language (templates/<template>/preview_sample.py: seed() and viewer_shots()), and saves pictures to
OUTPUT_DIR/preview/: the template's viewer pictures (see its TEMPLATE.md) and studio-live.png (the studio
during the event, the stream shown as live). Every picture carries a "sample content" label.
It also runs check_overlays.py and fails if captions, banner or waiting screen are hidden by the player.
Needs Node 22.13+ and Playwright with a Chromium or Chrome browser. Nothing is sent anywhere.
"""
import importlib.util, json, os, shutil, socket, subprocess, sys, tempfile, time, urllib.request
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.join(HERE, "..")


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


class Preview:
    """What a template's preview_sample.py gets: the running site, its texts and small helpers."""
    def __init__(self, base, key, cfg, t, out):
        self.base, self.key, self.cfg, self.t, self.out = base, key, cfg, t, out
        self.stream = cfg["streamName"]
        self.room = cfg["streamName"]          # cooking class and webinar: room = stream (the wedding ignores it)
        self.pre = t.get("presets", {})
        self.sample = t.get("preview", {})
        self.locale = t.get("locale", "en-GB")
        self.datetime, self.timedelta = datetime, timedelta

    def post(self, path, body, host=False, code=None):
        h = {"content-type": "application/json"}
        if host: h["x-host-key"] = self.key
        if code: h["x-guest-code"] = code
        body = dict(body, room=self.room)
        req = urllib.request.Request(self.base + path + "?room=" + self.room, data=json.dumps(body).encode(), headers=h, method="POST")
        return json.loads(urllib.request.urlopen(req, timeout=10).read())

    def shot(self, page, name, full=False):
        page.screenshot(path=os.path.join(self.out, "preview", name + ".png"), full_page=full)

    def badge(self, page):
        """A small label in the page language, so nobody takes the sample date, poll or greetings for real."""
        page.evaluate("""(t) => { const d = document.createElement('div'); d.textContent = t;
          d.style.cssText = 'position:fixed;z-index:99;right:14px;bottom:14px;padding:7px 14px;border-radius:99px;background:#fff3c4;color:#5a4300;border:1px solid #e6c95a;font:600 13px Inter,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.15)';
          document.body.appendChild(d); }""", self.t.get("previewSample", "Sample content"))


def load_texts(tdir, lang):
    t = json.load(open(os.path.join(tdir, "assets", "i18n", "en.json"), encoding="utf-8"))
    p = os.path.join(tdir, "assets", "i18n", lang + ".json")
    if os.path.isfile(p):
        t.update(json.load(open(p, encoding="utf-8")))
    return t


def main():
    if len(sys.argv) != 3:
        sys.exit("usage: preview.py config.json OUTPUT_DIR")
    cfg = json.load(open(sys.argv[1], encoding="utf-8"))
    out = os.path.abspath(sys.argv[2])
    tdir = os.path.join(SKILL, "templates", cfg.get("template") or "")
    if not os.path.isfile(os.path.join(tdir, "template.json")):
        sys.exit("preview: unknown template %r" % cfg.get("template"))
    spec = importlib.util.spec_from_file_location("preview_sample", os.path.join(tdir, "preview_sample.py"))
    sample = importlib.util.module_from_spec(spec); spec.loader.exec_module(sample)
    t = load_texts(tdir, cfg.get("lang") or "en")

    work = tempfile.mkdtemp(prefix="live-preview-")
    for f in ("server.mjs", "d1-sqlite.mjs"):
        shutil.copy(os.path.join(SKILL, "core", "local", f), work)
    subprocess.run([sys.executable, os.path.join(HERE, "make_node_site.py"), os.path.join(out, "worker.js"), os.path.join(work, "site.mjs")], check=True, capture_output=True)
    port, key = free_port(), "preview-key"
    json.dump({"port": port, "hostKey": key}, open(os.path.join(work, "config.json"), "w"))
    srv = subprocess.Popen(["node", "--no-warnings", "server.mjs"], cwd=work, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    base = "http://127.0.0.1:%d" % port
    try:
        for _ in range(50):
            try: urllib.request.urlopen(base + "/", timeout=1); break
            except Exception: time.sleep(0.2)
        P = Preview(base, key, cfg, t, out)
        sample.seed(P)

        from playwright.sync_api import sync_playwright
        os.makedirs(os.path.join(out, "preview"), exist_ok=True)
        started = (datetime.now(timezone.utc) - timedelta(minutes=12)).strftime("%Y-%m-%dT%H:%M:%S.000Z")

        def as_live(route):
            r = route.fetch()
            try:
                j = r.json(); j["state"] = "live"; j["ingested_at"] = started
                route.fulfill(status=200, headers=r.headers, body=json.dumps(j))
            except Exception:
                route.fulfill(response=r)

        with sync_playwright() as pw:
            exe = next((x for x in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser") if os.path.exists(x)), None)
            b = pw.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else pw.chromium.launch()
            sample.viewer_shots(P, b)
            ctx = b.new_context(viewport={"width": 1366, "height": 900}, locale=P.locale)
            pg = ctx.new_page(); pg.route("**/stream/" + P.stream + "?profile=player*", as_live)
            pg.goto(base + "/studio#key=" + key, wait_until="domcontentloaded"); pg.wait_for_timeout(7000)
            # the sample "live" stream isn't sent from this browser: hide the "live from another device" note
            pg.add_style_tag(content="#elsewhere{display:none!important}")
            P.badge(pg); P.shot(pg, "studio-live", full=True); ctx.close()
            b.close()
        # Everything drawn over the video (captions, banner, waiting screen) must stay visible.
        has_cc = bool((cfg.get("captions") or {}).get("languages"))
        cmd = [sys.executable, os.path.join(HERE, "check_overlays.py"), out]
        if has_cc:
            sj = os.path.join(work, "sample.json")
            json.dump({"caption": t.get("previewCaption", ""), "question": sample.banner_text(P), "label": t.get("previewSample", "")}, open(sj, "w", encoding="utf-8"), ensure_ascii=False)
            cmd += [os.path.join(out, "preview", "captions.png"), sj]
        chk = subprocess.run(cmd, capture_output=True, text=True)
        print(chk.stdout.strip())
        if chk.returncode != 0:
            sys.exit("preview: something is drawn BEHIND the video (see FAIL above). Fix the layers in class.html before going online.")
        print("Preview pictures in " + os.path.join(out, "preview"))
    finally:
        srv.terminate()
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
