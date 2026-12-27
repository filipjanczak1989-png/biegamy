from probe import *

sizes = [
    "320x568",
    "360x800",
    "390x844",
    "412x915",
    "768x1024",
    "1366x768",
    "1440x900",
    "1920x1080",
]


def matrix(root, out, sha, engine="chromium"):
    verify(root, sha)
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = getattr(pw, engine).launch(
            executable_path=os.getenv("BM_CHROMIUM") if engine == "chromium" else None
        )
        for size in sizes:
            w, h = map(int, size.split("x"))
            for theme in ["jasny", "ciemny"]:
                if os.getenv("ONLY_LIGHT") and theme != "jasny":
                    continue
                key = size + theme
                ctx = b.new_context(
                    viewport=dict(width=w, height=h),
                    has_touch=w < 800,
                    locale="pl-PL",
                    service_workers="block",
                    timezone_id="Europe/Warsaw",
                )
                ctx.route(
                    "**/*",
                    lambda r: (
                        r.continue_()
                        if re.match(r"http://127[.]0[.]0[.]1:[0-9]+/", r.request.url)
                        else r.abort()
                    ),
                )
                p = ctx.new_page()
                p.set_default_timeout(20000)
                p.add_init_script(path=HERE / "observe.js")
                d = dict(
                    sha=sha, engine=engine, start=time.time(), size=size, theme=theme
                )
                try:
                    p.goto(url)
                    login(p, "Filip", "Zawodnik")
                    p.locator(".pf-view").first.wait_for()
                    d["initial"] = p.evaluate("framesQA")
                    if theme == "jasny":
                        toggle = p.locator("header button").filter(visible=True)
                        d["controls"] = toggle.evaluate_all(
                            "a=>a.map(e=>[e.title,e.getAttribute('aria-label'),e.innerText])"
                        )
                        p.locator(".ds-motyw").click(timeout=3000)
                        d["checked"] = p.locator("#ds-jasny").is_checked()
                    for zoom in [100, 150]:
                        if zoom != 100:
                            p.evaluate("document.documentElement.style.zoom='1.5'")
                        p.wait_for_timeout(400)
                        p.screenshot(path=out / f"{key}-{zoom}.png")
                        d[str(zoom)] = p.evaluate(
                            """()=>({bg:getComputedStyle(document.body).backgroundColor,attrs:document.documentElement.className,overflow:document.documentElement.scrollWidth-innerWidth,scroll:document.documentElement.scrollHeight-innerHeight,buttons:[...document.querySelectorAll('button')].filter(e=>e.offsetWidth).map(e=>{let r=e.getBoundingClientRect();return [e.innerText.slice(0,40),r.width,r.height,r.bottom,e.scrollWidth-e.clientWidth]})})"""
                        )
                    if w < 500:
                        p.set_viewport_size(dict(width=h, height=w))
                        p.wait_for_timeout(300)
                        d["landscape"] = p.evaluate(
                            "document.documentElement.scrollWidth-innerWidth"
                        )
                    d["end"] = time.time()
                except Exception as e:
                    d["error"] = str(e)[:280]
                finally:
                    put(out / (key + ".json"), d)
                    ctx.close()
        b.close()
    verify(root, sha)


if __name__ == "__main__":
    matrix(
        Path(sys.argv[1]),
        Path(sys.argv[2]),
        git(sys.argv[1], "rev-parse", "HEAD"),
        *sys.argv[3:],
    )
