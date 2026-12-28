import os, sys, json, time, subprocess as sp, tempfile, re
from pathlib import Path
from contextlib import contextmanager
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent


def put(path, value):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding="utf8")
    for attempt in range(8):
        try:
            tmp.replace(path)
            break
        except PermissionError:
            if attempt == 7:
                raise
            time.sleep(.025 * 2**attempt)


def git(root, *args):
    return sp.check_output(["git", *args], cwd=root, text=True).strip()


def verify(root, sha):
    if git(root, "rev-parse", "HEAD") != sha or git(
        root, "status", "--porcelain", "--", "one"
    ):
        raise ValueError("Niezgodny SHA lub zmienione One")


@contextmanager
def studio(root, home):
    seed = os.getenv("JANUSZ_SEED")
    if seed and not list(Path(home).iterdir()):
        import shutil

        src = Path(seed) / git(root, "rev-parse", "HEAD")
        shutil.copytree(src, home, dirs_exist_ok=True)
    proc = sp.Popen(
        ["node", "one/product-first/director.mjs"],
        cwd=root,
        stdin=sp.PIPE,
        stdout=sp.PIPE,
        text=True,
        encoding="utf8",
        env={**os.environ, "BM_DIRECTOR_HOME": home},
    )
    try:
        for line in proc.stdout:
            m = re.match("http://127[.]0[.]0[.]1:[0-9]+", line)
            if m:
                yield m[0] + "/"
                return
        raise RuntimeError("Brak studia")
    finally:
        proc.stdin.close()
        try:
            proc.wait(6)
        except sp.TimeoutExpired:
            proc.kill()
            proc.wait()


def login(p, user, role):
    p.locator(
        ".osoby article", has=p.get_by_role("heading", name=user, exact=True)
    ).get_by_role("button", name=role, exact=True).click()
    p.wait_for_selector("header select", state="attached", timeout=30000)
    p.wait_for_timeout(900)


def run(
    root,
    out,
    sha,
    user="Filip",
    role="Zawodnik",
    seconds="0",
    size="1366x768",
    theme="light",
    task="Ja",
):
    verify(root, sha)
    w, h = map(int, size.split("x"))
    log = dict(
        sha=sha,
        user=user,
        role=role,
        size=size,
        theme=theme,
        start=time.time(),
        task=task,
        actions=[],
        errors=[],
        http=[],
        issues=[],
    )

    def beat(action):
        put(out / "pulse.json", dict(at=time.time(), action=action))

    beat("Start One")
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(
            executable_path=os.getenv("BM_CHROMIUM"),
            args=["--disable-background-networking", "--enable-unsafe-swiftshader"],
        )
        ctx = b.new_context(
            viewport=dict(width=w, height=h),
            has_touch=w < 800,
            locale="pl-PL",
            color_scheme=theme,
            timezone_id="Europe/Warsaw",
            record_video_dir=str(out),
            record_video_size=dict(
                width=int(w * min(1, 896 / w)), height=int(h * min(1, 896 / w))
            ),
            service_workers="block",
        )
        ctx.route(
            "**/*",
            lambda r: (
                r.continue_()
                if re.match(r"http://127[.]0[.]0[.]1:[0-9]+/", r.request.url)
                or r.request.url.startswith(("data:", "blob:"))
                else r.abort()
            ),
        )
        ctx.route_web_socket("**/*", lambda ws: ws.close())
        p = ctx.new_page()
        p.set_default_timeout(18000)
        p.add_init_script(path=HERE / "observe.js")
        p.on("pageerror", lambda e: log["errors"].append(str(e)[:200]))
        p.on(
            "console",
            lambda e: log["errors"].append(e.text[:180]) if e.type == "error" else None,
        )

        def response(r):
            if r.status >= 400:
                q = (
                    r.request.post_data_json
                    if r.url.endswith("/v1") and r.request.post_data
                    else {}
                )
                log["http"].append(
                    [
                        r.status,
                        r.url.split("?")[0],
                        q.get("typ"),
                        (q.get("q") or {}).get("op"),
                    ]
                )

        p.on("response", response)

        def snap(key):
            log[key] = p.locator("body").inner_text()[:3200]
            p.screenshot(path=out / (key + ".png"))
            log[key + "Map"] = p.locator(
                "button,a,input,select,summary,[role],dialog,form,canvas,textarea"
            ).evaluate_all(
                """els=>els.map(e=>{
            let r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
            return [e.getAttribute('role')||e.tagName,e.getAttribute('aria-label')||e.innerText.slice(0,65),e.disabled||false,r.width,r.height,x,y,x>0&&x<innerWidth&&y>0&&y<innerHeight&&!e.contains(document.elementFromPoint(x,y)),e.scrollWidth-e.clientWidth]})"""
            )

        try:
            p.goto(url)
            beat(user)
            login(p, user, role)
            start = time.monotonic()
            log["actions"].append(user + " → " + role)
            snap("entry")
            beat("Stabilizacja")
            p.locator("[aria-busy=true],[inert]").first.wait_for(
                state="detached", timeout=40000
            )
            p.wait_for_timeout(800)
            snap("stable")
            beat("Zadanie " + task)
            log["render"] = p.evaluate("framesQA")
            if task != "entry":
                btn = (
                    p.get_by_role("button", name=task, exact=True)
                    .filter(visible=True)
                    .first
                )
                if btn.count():
                    btn.click()
                    log["actions"].append(task)
                    p.locator("[aria-busy=true],[inert]").first.wait_for(
                        state="detached", timeout=40000
                    )
                    p.wait_for_timeout(900)
                else:
                    log["missing"] = task
            snap("after")
            while time.monotonic() - start < float(seconds):
                p.wait_for_timeout(1000)
                if not p.locator("header select").count():
                    raise RuntimeError("Utrata sesji")
                beat("Obserwacja " + user)
            log["frames"] = p.evaluate("framesQA")
            snap("end")
            beat("Domykanie filmu")
            log["elapsed"] = time.monotonic() - start
        finally:
            ctx.close()
            b.close()
            put(out / "trace.json", log)
    verify(root, sha)
    for code, path, typ, op in log["http"]:
        if code == 403 and op == "id-czytaj" and user in ["Filip", "Kasia"]:
            log["issues"].append(["P1", "Identity 403"])
        elif code >= 500:
            log["issues"].append(["P1", str(code) + " " + str(typ)])
    if (
        any(
            "MÓJ TYDZIEŃ" in f["text"] and not f["day"] and f["source"] == "paint"
            for f in log["render"]
        )
        and log["render"][-1]["day"]
    ):
        log["issues"].append(["P2", "Mój tydzień → Dzisiaj"])
    if not log["after"].strip():
        log["issues"].append(["P1", "Pusty ekran"])
    if log["render"][-1]["width"] > w + 1:
        log["issues"].append(["P2", "Poziome przepełnienie"])
    log["finish"] = time.time()
    put(out / "trace.json", log)


if __name__ == "__main__":
    run(Path(sys.argv[1]), Path(sys.argv[2]), *sys.argv[3:])
