from gate import *
from ledger import *
import shutil, urllib.request

root, out = setup()
old = Path(sys.argv[3]).resolve()
verify(old, "dacf4d5c570be938074902d90e1e5195750438e3")
url = "http://127.0.0.1:8191/"
t = time.monotonic()
d = {"target": SHA, "status": "INCOMPLETE"}


def stamp():
    d["seconds"] = round(time.monotonic() - t, 2)
    put(out / "update.json", d)


def meta(p):
    return p.locator("meta[name=one-alpha]").evaluate(
        "e=>({...e.dataset,version:e.content})"
    )


def auth(p):
    p.wait_for_selector(".osoby article,.pf-view")
    if p.locator(".osoby article").count():
        login(p, "Kasia", "Wejdź")
    p.locator(".pf-view").first.wait_for()


def click(s):
    p.get_by_role("button", name=s, exact=True).filter(visible=True).click()


with tempfile.TemporaryDirectory() as h, sync_playwright() as pw:
    data = Path(h) / "db"
    shutil.copytree(
        Path(os.environ["JANUSZ_SEED"])
        / SHA
        / "BiegaMy/Product-First-Director-III/studio",
        data,
    )
    key = Path(h) / "secret"
    key.write_bytes(os.urandom(32))
    key.chmod(0o600)
    b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    c = b.new_context(
        viewport=dict(width=390, height=844),
        is_mobile=True,
        has_touch=True,
        locale="pl-PL",
        record_video_dir=out / "film",
    )
    p = c.new_page()
    p.set_default_timeout(12000)
    for i, r in enumerate([old, root, root]):
        proc = sp.Popen(
            [
                "node",
                "one/alpha/mobile/start-git.mjs",
                git(r, "rev-parse", "HEAD"),
                str(data),
            ],
            cwd=r,
            stdin=sp.PIPE,
            stdout=sp.PIPE,
            text=True,
            env=dict(os.environ, BM_ALPHA_DRAFT_SECRET=str(key)),
        )
        try:
            if not any(x.startswith(url[:-1]) for x in proc.stdout):
                raise RuntimeError("brak startu")
            if not i:
                p.goto(url)
                auth(p)
                d["before"] = meta(p)
                click(re.compile("^Dodaj( aktywność)?$"))
                p.locator("[data-pole=dystans]:visible").fill("8.51")
                p.get_by_label("Czas (minuty)", exact=True).filter(visible=True).fill(
                    "48"
                )
                click("Sprawdź bieg")
                click("Zapisz bieg ręczny")
                p.get_by_text(re.compile("^Bieg zapisany")).first.wait_for()
                q, api = account(b, url, "Kasia", True)
                own = [
                    x
                    for x in history(api)
                    if x.get("metry") == 8510 and x.get("czas") == 2880
                ]
                assert len(own) == 1
                d["row"] = own[0]
                q.context.close()
                p.reload()
                auth(p)
                p.wait_for_timeout(600)
                stamp()
            if i == 1:
                d["offered"] = json.load(
                    urllib.request.urlopen(url + "alpha/release", timeout=6)
                )["sha"]
                assert d["offered"] == SHA
                if not p.locator("#one-mobile").evaluate("e=>e.open"):
                    p.locator("#one-mobile>summary").click()
                c.set_offline(True)
                p.wait_for_timeout(1200)
                c.set_offline(False)
                report = time.monotonic()
                p.get_by_role("button", name="Aktualizuj", exact=True).wait_for(
                    timeout=25000
                )
                d["autoSeconds"] = round(time.monotonic() - report, 2)
                d["offerText"] = p.locator("#a-wersje").inner_text()
                stamp()

                def drop(route):
                    d["intercepted"] = route.request.url
                    route.abort()

                p.route("**/alpha/v/*/styl.css", drop, times=1)
                click("Aktualizuj")
                p.locator("#one-mobile strong").filter(has_text="połączyć").wait_for(
                    timeout=16000
                )
                p.wait_for_timeout(1300)
                d["message"] = p.locator("#one-mobile strong").inner_text()
                d["during"] = meta(p)
                p.screenshot(path=out / "failure.png")
                stamp()
                with p.expect_navigation(timeout=25000):
                    click("Aktualizuj")
                auth(p)
                d["after"] = meta(p)
                p.wait_for_timeout(1200)
                d["manifest"] = json.loads(
                    c.new_cdp_session(p).send("Page.getAppManifest")["data"]
                )
                d["workers"] = p.evaluate(
                    "navigator.serviceWorker.getRegistrations().then(l=>l.length)"
                )
                p.screenshot(path=out / "installed.png")
                stamp()
                c.set_offline(True)
                try:
                    p.reload(timeout=12000)
                    p.wait_for_timeout(800)
                    d["offline"] = p.locator("body").inner_text()[:1000]
                    p.screenshot(path=out / "offline.png")
                except Exception as e:
                    d["offlineError"] = str(e)[:160]
                finally:
                    c.set_offline(False)
            if i == 2:
                for name in ["Kasia", "Filip"]:
                    q, api = account(b, url, name, True)
                    d[name] = [x for x in history(api) if x.get("metry") == 8510]
                    q.context.close()
                if (
                    d.get("intercepted")
                    and "połączyć" in d.get("message", "")
                    and d["before"] == d["during"]
                    and d.get("after", {}).get("sha") == SHA
                    and d["Kasia"] == [d["row"]]
                    and not any(x["id"] == d["row"]["id"] for x in d["Filip"])
                    and d["after"]["sequence"] == "12"
                    and d["after"]["version"] == "1.3.3"
                    and d["workers"] == 1
                    and "autoSeconds" in d
                ):
                    d["status"] = "PASS"
        except Exception as e:
            d["error" + str(i)] = str(e)[:320]
        finally:
            proc.stdin.close()
            try:
                proc.wait(8)
            except sp.TimeoutExpired:
                proc.kill()
                proc.wait()
            stamp()
    c.close()
