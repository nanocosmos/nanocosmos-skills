#!/usr/bin/env python3
"""Build a live event site (cooking class, webinar, wedding ...) from the interview answers.

Usage:
    python3 build_site.py config.json OUTPUT_DIR

config.json ("template" and "streamName" are required):
{
  "template": "wedding",               # a folder in templates/: cooking-class, webinar, wedding
  "title": "Anna & Tom",               # class name, webinar name, the couple's names ...
  "tagline": "",                       # "" = the template's default line in the page language
  "accent": "#b4577a",                 # main color, hex ("" = the template's default)
  "logo": "https://.../logo.png",      # or a local image file path, or "" for none
  "env": "production",                 # "staging" or "production"
  "streamName": "XXXXX-YYYYY",         # from the nanocosmos stream
  "ingestUrl": "rtmp://.../rec",       # ingest.rtmp.url of the stream, exactly as returned (OBS server)
  "bintuApi": "https://bintu.nanostream.cloud",  # API base of the connector's environment
  "lang": "en",                        # page language: templates/<template>/assets/i18n/<lang>.json
  "captions": {                        # optional; {} or omitted = no captions
    "source": "en",
    "languages": {"de": "Deutsch"}
  },
  "api": "",                           # where the viewer page reaches the interaction API ("" = same site)
  "viewerUrl": "",                     # full viewer page address when it is hosted elsewhere ("" = next to the studio)
  "obsOs": "mac",                      # "mac", "windows" or "linux": camera and mic sources in the OBS scenes
  "workerName": "",                    # web address name ("" = made from the title)
  "guestCode": ""                      # templates with a guest code: "" = made up here (like ROSE-4821)
}

Writes to OUTPUT_DIR:
  worker.js      the whole site in ONE file (pages built in; for guest-code templates also the stream name
                 and the first guest code, which never go into the pages)
  class.html     viewer page        studio.html  host page (both for preview; the server serves them)
  wrangler.toml  for people who deploy with the wrangler command line
  guest-code.txt (guest-code templates) the first guest code
  obs/           "<title> OBS profile/" (Profile > Import) and "<title> OBS scenes.json" (Scene Collection >
                 Import): "Starting soon" and camera, plus slides (screen + camera in the corner) where the
                 template wants it
"""
import base64, html, json, mimetypes, os, re, sys, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATES = os.path.join(HERE, "..", "templates")
ASSETS = ""   # set in main(): templates/<template>/assets


def fail(msg):
    sys.exit("build_site: " + msg)


def js(value):
    """JSON for inside a <script> block: never lets a "</script>" end it early."""
    return json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")


def logo_html(logo, title):
    if not logo:
        return ""
    alt = html.escape(title, quote=True) + " logo"
    if re.match(r"^https://", logo):
        return '<img class="logo" src="%s" alt="%s">' % (html.escape(logo, quote=True), alt)
    if not os.path.isfile(logo):
        fail("logo file not found: " + logo)
    mime = mimetypes.guess_type(logo)[0] or ""
    if logo.lower().endswith(".svg"):
        mime = "image/svg+xml"
        if os.path.getsize(logo) > 300_000:
            fail("SVG logo is larger than 300 KB; use a smaller one or a https:// link")
        data = base64.b64encode(open(logo, "rb").read()).decode()
    else:
        # Any image format (PNG, JPG, WebP, GIF, AVIF, HEIC ...) becomes a small WebP: light and shown everywhere.
        try:
            from PIL import Image
            try:
                import pillow_avif  # noqa: F401  (AVIF on older Pillow)
            except Exception:
                pass
            import io
            im = Image.open(logo)
            im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") else im.convert("RGB")
            im.thumbnail((480, 480))
            buf = io.BytesIO()
            im.save(buf, "WEBP", quality=85)
            data, mime = base64.b64encode(buf.getvalue()).decode(), "image/webp"
        except Exception as e:
            if mime in ("image/png", "image/jpeg", "image/webp", "image/gif") and os.path.getsize(logo) <= 300_000:
                data = base64.b64encode(open(logo, "rb").read()).decode()
            else:
                fail("couldn't read the logo image (%s). Install Pillow (pip install pillow) or send a PNG/JPG under 300 KB." % e)
    return '<img class="logo" src="data:%s;base64,%s" alt="%s">' % (mime, data, alt)


PARTS = os.path.join(HERE, "..", "core", "parts")


def with_parts(text, page):
    """Put the shared parts (core/parts/<name>.js or .css) in place of their markers: /*@part <name>*/."""
    def one(m):
        name = m.group(1)
        for ext in (".js", ".css"):
            path = os.path.join(PARTS, name + ext)
            if os.path.isfile(path):
                return open(path, encoding="utf-8").read().rstrip("\n")
        fail("%s asks for a shared part that doesn't exist: %s" % (page, name))
    return re.sub(r"/\*@part ([\w-]+)\*/", one, text)


def load_template(name):
    path = os.path.join(TEMPLATES, name or "", "template.json")
    if not name or not os.path.isfile(path):
        have = sorted(d for d in os.listdir(TEMPLATES) if os.path.isfile(os.path.join(TEMPLATES, d, "template.json")))
        fail("unknown template %r (have: %s)" % (name, ", ".join(have)))
    return json.load(open(path, encoding="utf-8"))


def load_lang(lang):
    """English is the base; the class language overrides what it has."""
    base = json.load(open(os.path.join(ASSETS, "i18n", "en.json"), encoding="utf-8"))
    path = os.path.join(ASSETS, "i18n", lang + ".json")
    if lang != "en":
        if not os.path.isfile(path):
            have = sorted(f[:-5] for f in os.listdir(os.path.join(ASSETS, "i18n")) if f.endswith(".json"))
            fail("no page text for language %r yet (have: %s). Add %s/i18n/%s.json" % (lang, ", ".join(have), os.path.relpath(ASSETS, os.path.join(HERE, "..")), lang))
        over = json.load(open(path, encoding="utf-8"))
        for k, v in over.items():
            if isinstance(v, dict) and isinstance(base.get(k), dict) and k not in ("presets", "preview"):
                base[k] = {**base[k], **v} if k not in ("chapters", "votes", "stars") else v
            else:
                base[k] = v
    return base


def slug(s):
    """Web address part from a title: "Anna & Tom" -> "anna-and-tom", "Nonna's Kitchen" -> "nonnas-kitchen"."""
    import unicodedata
    s = unicodedata.normalize("NFKD", s.replace("&", " and ")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s.replace("'", "")).strip("-")
    return s[:50].strip("-") or FALLBACK["slug"]


def safe_name(s):
    return re.sub(r"[^\w .-]", "", s.replace("&", "and"), flags=re.UNICODE).strip() or FALLBACK["name"]


FALLBACK = {"slug": "live-event", "name": "Live event"}


def obs_files(out, title, accent, server, key, os_name, t, slides_scene):
    """An OBS profile (stream settings, 720p30, 2500 kbit/s, keyframe every 2 s) and a scene collection
    with a "Starting soon" scene, the camera scene and, when slides_scene, a slides scene (the whole screen,
    camera in the bottom right corner). The microphone is the system default."""
    base = safe_name(title)
    prof_dir = base + " OBS profile"
    scenes_file = base + " OBS scenes.json"
    d = os.path.join(out, "obs", prof_dir)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "basic.ini"), "w", encoding="utf-8").write(
        "[General]\nName=%s\n\n[Output]\nMode=Simple\n\n[SimpleOutput]\nStreamEncoder=x264\nVBitrate=2500\nABitrate=160\n"
        "Preset=veryfast\nUseAdvanced=false\n\n[Video]\nBaseCX=1280\nBaseCY=720\nOutputCX=1280\nOutputCY=720\n"
        "FPSType=0\nFPSCommon=30\nScaleType=bicubic\n\n[Audio]\nSampleRate=48000\nChannelSetup=Stereo\n" % base)
    json.dump({"type": "rtmp_custom", "settings": {"server": server, "key": key, "use_auth": False, "bwtest": False}},
              open(os.path.join(d, "service.json"), "w", encoding="utf-8"), indent=2)

    cam_id = {"mac": "av_capture_input_v2", "windows": "dshow_input", "linux": "v4l2_input"}.get(os_name, "av_capture_input_v2")
    mic_id = {"mac": "coreaudio_input_capture", "windows": "wasapi_input_capture", "linux": "pulse_input_capture"}.get(os_name, "coreaudio_input_capture")
    text_id = "text_gdiplus_v3" if os_name == "windows" else "text_ft2_source_v2"
    screen_id = {"mac": "screen_capture", "windows": "monitor_capture", "linux": "xshm_input"}.get(os_name, "screen_capture")
    U = lambda: str(uuid.uuid4())
    ids = {k: U() for k in ("cam", "mic", "bg", "txt", "live", "soon", "screen", "slides")}
    argb = 0xFF000000 | int(accent[5:7] + accent[3:5] + accent[1:3], 16)   # OBS colors are ABGR

    def src(id_, name, uid, settings, **extra):
        return {"id": id_, "versioned_id": id_, "name": name, "uuid": uid, "settings": settings, "enabled": True,
                "mixers": 255, "volume": 1.0, "muted": False, "sync": 0, "flags": 0, "hotkeys": {},
                "private_settings": {}, **extra}

    def item(n, name, uid, **kw):
        it = {"name": name, "source_uuid": uid, "visible": True, "locked": False, "rot": 0.0,
              "pos": {"x": 0.0, "y": 0.0}, "scale": {"x": 1.0, "y": 1.0}, "align": 5,
              "bounds_type": 2, "bounds_align": 0, "bounds": {"x": 1280.0, "y": 720.0},
              "crop_left": 0, "crop_top": 0, "crop_right": 0, "crop_bottom": 0, "id": n,
              "group_item_backup": False, "scale_filter": "disable", "blend_method": "default", "blend_type": "normal"}
        it.update(kw)
        return it

    live, soon = t["obs"]["liveScene"], t["obs"]["startingScene"]
    slides = t["obs"].get("slidesScene") if slides_scene else None
    text_settings = {"text": title + "\n" + t["obs"]["startingText"], "font": {"face": "Helvetica", "size": 72, "style": "Bold", "flags": 1},
                     "color1": 0xFFFFFFFF, "color2": 0xFFFFFFFF, "outline": False, "drop_shadow": False}
    coll = {
        "name": base,
        "current_scene": soon, "current_program_scene": soon,
        "scene_order": [{"name": soon}, {"name": live}] + ([{"name": slides}] if slides else []),
        "AuxAudioDevice1": src(mic_id, "Mic", ids["mic"], {"device_id": "default"}),
        "sources": [
            src("scene", live, ids["live"], {"id_counter": 1, "custom_size": False, "items": [item(1, "Camera", ids["cam"])]}),
            src("scene", soon, ids["soon"], {"id_counter": 2, "custom_size": False, "items": [
                item(1, "Background", ids["bg"]),
                item(2, "Title", ids["txt"], pos={"x": 640.0, "y": 360.0}, align=0, bounds_type=0, bounds={"x": 0.0, "y": 0.0})]}),
        ] + ([
            src("scene", slides, ids["slides"], {"id_counter": 2, "custom_size": False, "items": [
                item(1, "Screen", ids["screen"]),
                item(2, "Camera", ids["cam"], pos={"x": 936.0, "y": 516.0}, bounds={"x": 320.0, "y": 180.0})]}),
            src(screen_id, "Screen", ids["screen"], {"type": 0} if os_name == "mac" else {}),
        ] if slides else []) + [
            src(cam_id, "Camera", ids["cam"], {"use_preset": True, "preset": "AVCaptureSessionPreset1280x720"} if os_name == "mac" else {}),
            src("color_source_v3", "Background", ids["bg"], {"color": argb, "width": 1280, "height": 720}),
            src(text_id, "Title", ids["txt"], text_settings),
        ],
        "groups": [], "quick_transitions": [], "transitions": [], "saved_projectors": [],
        "current_transition": "Fade", "transition_duration": 300, "preview_locked": False,
        "scaling_enabled": False, "scaling_level": 0, "scaling_off_x": 0.0, "scaling_off_y": 0.0, "modules": {},
    }
    json.dump(coll, open(os.path.join(out, "obs", scenes_file), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    return prof_dir, scenes_file


def main():
    if len(sys.argv) != 3:
        fail("usage: build_site.py config.json OUTPUT_DIR")
    cfg = json.load(open(sys.argv[1], encoding="utf-8"))
    out = sys.argv[2]
    global ASSETS
    tpl = load_template((cfg.get("template") or "").strip())
    ASSETS = os.path.join(TEMPLATES, tpl["name"], "assets")
    FALLBACK.update({"slug": tpl["fallbackSlug"], "name": tpl["fallbackName"]})
    os.makedirs(out, exist_ok=True)

    title = (cfg.get("title") or tpl["defaultTitle"]).strip()[:80]

    accent = (cfg.get("accent") or tpl["accent"]).strip()
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", accent):
        fail("accent must be a hex color like " + tpl["accent"])
    env = cfg.get("env") or "production"
    if env not in ("staging", "production"):
        fail('env must be "staging" or "production"')
    stream = (cfg.get("streamName") or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9]{5}-[A-Za-z0-9]{5}", stream):
        fail("streamName must look like XXXXX-YYYYY (take it from the nanocosmos stream)")
    ingest = (cfg.get("ingestUrl") or "").strip()
    if ingest and not re.fullmatch(r"rtmps?://[^\s\"'<>]+", ingest):
        fail("ingestUrl must be the stream's ingest.rtmp.url, like rtmp://host:1935/rec")
    bintu = (cfg.get("bintuApi") or "").strip().rstrip("/")
    if bintu and not re.fullmatch(r"https://[A-Za-z0-9.-]+(:\d+)?", bintu):
        fail("bintuApi must be a https:// address without a path")
    api = (cfg.get("api") or "").strip().rstrip("/")
    if api and not re.fullmatch(r"https://[^\s\"'<>]+", api):
        fail("api must be a https:// address")
    viewer_url = (cfg.get("viewerUrl") or "").strip()
    if viewer_url and not re.fullmatch(r"https://[^\s\"'<>]+", viewer_url):
        fail("viewerUrl must be a https:// address")
    lang = (cfg.get("lang") or "en").strip()
    t = load_lang(lang)
    tagline = (cfg.get("tagline") or t.get("defaultTagline") or "").strip()[:160]
    tagline = tagline[:1].upper() + tagline[1:]

    cap = cfg.get("captions") or {}
    langs = cap.get("languages") or {}
    captions = {"source": cap.get("source") or "en", "languages": {str(k): str(v) for k, v in langs.items()}}
    for k in captions["languages"]:
        if not re.fullmatch(r"[a-z]{2,3}(-[A-Za-z0-9]{2,4})?", k):
            fail("caption language codes look like de, pt or pt-BR: " + k)

    prof_dir, scenes_file = obs_files(out, title, accent, ingest or "", stream, cfg.get("obsOs") or "mac", t, tpl.get("obsSlides", False))
    page_text = {k: v for k, v in t.items() if k not in ("presets", "obs", "preview", "defaultTagline", "previewSample", "previewCaption", "studio")}
    st_text = t.get("studio") or {}
    def obs_import_html():
        h = html.escape(str(st_text.get("obsImport", "")), quote=False)
        h = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", h)
        return h.replace("{profile}", html.escape(prof_dir)).replace("{scenes}", html.escape(scenes_file))
    presets = t["presets"]

    room = slug(cfg.get("workerName") or title)
    guest = tpl.get("guestCode")            # templates with a guest code: {"words": [...]}
    code = ""
    if guest:
        code = (cfg.get("guestCode") or "").strip().upper()
        if not code:
            import secrets
            code = secrets.choice(guest["words"]) + "-" + str(secrets.randbelow(9000) + 1000)
        if len(re.sub(r"[^A-Z0-9]", "", code)) < 4:
            fail("guestCode needs at least 4 letters or digits")
    values = {
        "{{ROOM}}": room,
        "{{PAGE_JSON}}": js(tpl.get("page", {})),
        "{{TITLE}}": html.escape(title),
        "{{TITLE_JS}}": js(title),
        "{{TAGLINE}}": html.escape(tagline),
        "{{ACCENT}}": accent.lower(),
        "{{LOGO_HTML}}": logo_html((cfg.get("logo") or "").strip(), title),
        "{{ENV}}": env,
        "{{STREAM_NAME}}": stream,
        "{{CAPTIONS_JSON}}": js(captions),
        "{{METRICS_VIEWER}}": "",
        "{{METRICS_HOST}}": "",
        "{{LANG}}": html.escape(lang),
        "{{L_JSON}}": js(page_text),
        "{{NOW_PLAYING_CSS}}": json.dumps(t["nowPlaying"], ensure_ascii=False),
        "{{API_BASE}}": api,
        "{{BINTU_API}}": bintu,
        "{{INGEST_URL}}": ingest,
        "{{VIEWER_URL}}": viewer_url,
        "{{PRESETS_JSON}}": js(presets),
        "{{PH_CHAPTER}}": html.escape(presets["placeholders"].get("chapter", ""), quote=True),
        "{{PH_NEXTNOTE}}": html.escape(presets["placeholders"].get("nextNote", ""), quote=True),
        "{{PH_CTA_LABEL}}": html.escape(presets["placeholders"].get("ctaLabel", ""), quote=True),
        "{{PH_CTA_NOTE}}": html.escape(presets["placeholders"].get("ctaNote", ""), quote=True),
        "{{OBS_PROFILE_DIR}}": html.escape(prof_dir),
        "{{OBS_SCENES_FILE}}": html.escape(scenes_file),
        "{{S_JSON}}": js(st_text),
        "{{LOCALE_JS}}": js(t.get("locale") or "en"),
        "{{OBS_IMPORT_HTML}}": obs_import_html(),
    }

    pages = {}
    for name in ("class.html", "studio.html"):
        text = with_parts(open(os.path.join(ASSETS, name), encoding="utf-8").read(), name)
        text = re.sub(r"\{\{s\.(\w+)\}\}", lambda m: html.escape(str(st_text[m.group(1)]), quote=True) if m.group(1) in st_text else fail("missing studio text: " + m.group(1)), text)
        text = re.sub(r"\{\{t\.(\w+)\}\}", lambda m: html.escape(str(t[m.group(1)]), quote=True) if m.group(1) in t else fail("missing page text: " + m.group(1)), text)
        for k, v in values.items():
            text = text.replace(k, v)
        left = re.findall(r"\{\{[A-Za-z_.]+\}\}", text)
        if left:
            fail("unfilled placeholders in %s: %s" % (name, sorted(set(left))))
        pages[name] = text
        open(os.path.join(out, name), "w", encoding="utf-8").write(text)

    worker = open(os.path.join(ASSETS, "worker.js"), encoding="utf-8").read()
    marker = "/*__PAGES__*/{}"
    if worker.count(marker) != 1:
        fail("worker template is missing the PAGES marker")
    worker = worker.replace(marker, json.dumps(pages, ensure_ascii=False))
    if guest:
        site_marker = '/*__SITE__*/{ room: "", stream: "", guestCode: "" }'
        if worker.count(site_marker) != 1:
            fail("worker template is missing the SITE marker")
        worker = worker.replace(site_marker, json.dumps({"room": room, "stream": stream, "guestCode": code}))
        for name_, text_ in pages.items():
            if stream in text_:
                fail("the stream name leaked into " + name_ + " (it must only be in the server part)")
        open(os.path.join(out, "guest-code.txt"), "w", encoding="utf-8").write(code + "\n")
    open(os.path.join(out, "worker.js"), "w", encoding="utf-8").write(worker)

    name = room
    open(os.path.join(out, "wrangler.toml"), "w", encoding="utf-8").write(
        'name = "%s"\nmain = "worker.js"\ncompatibility_date = "2026-01-01"\n\n'
        '[[d1_databases]]\nbinding = "DB"\ndatabase_name = "%s"\ndatabase_id = "PUT-THE-D1-DATABASE-ID-HERE"\n' % (name, name))

    kb = os.path.getsize(os.path.join(out, "worker.js")) // 1024
    print("Built %s (%s): worker.js (%d KB), class.html, studio.html, wrangler.toml, obs/ (%s, %s)%s"
          % (out, tpl["name"], kb, prof_dir, scenes_file, "; guest code " + code if guest else ""))
    if not ingest:
        print("Note: no ingestUrl in config.json; the studio shows the environment's default OBS server.")


if __name__ == "__main__":
    main()
