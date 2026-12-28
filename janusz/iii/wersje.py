from pathlib import Path
import sys, shutil, urllib.request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ledger import *

out = Path(sys.argv[1]).resolve()
out.mkdir()
a, b, c, now = [Path(f).resolve() for f in sys.argv[2:]]
url = "http://127.0.0.1:8191"
seed = (
    Path(os.environ["JANUSZ_SEED"])
    / "435b9ed0ec85294e34c8fb07e8a5224a76eb23fc/BiegaMy/Product-First-Director-III/studio"
)
with tempfile.TemporaryDirectory() as h, sync_playwright() as pw:
    secret = Path(h) / "draft"
    secret.write_bytes(os.urandom(32))
    secret.chmod(0o600)
    os.environ["BM_ALPHA_DRAFT_SECRET"] = str(secret)
    data = Path(h) / "db"
    shutil.copytree(seed, data)
    browser = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    clients = {}
    for i, r in enumerate([a, b, c, b, now, now]):
        sha = git(r, "rev-parse", "HEAD")
        verify(r, sha)
        t = time.monotonic()
        manifest = json.loads((r / "one/alpha/mobile/wydanie.json").read_text())
        d = dict(
            sha=sha,
            version=manifest["version"],
            sequence=manifest["sequence"],
            rollback=i in (3, 5),
            users={},
        )
        proc = sp.Popen(
            ["node", "one/alpha/mobile/start-git.mjs", sha, str(data)]
            + (["powrot"] if d["rollback"] else []),
            cwd=r,
            stdin=sp.PIPE,
            stdout=sp.PIPE,
            stderr=open(out / f"{i}.log", "w"),
            text=True,
        )
        try:
            if not any(x.startswith(url) for x in proc.stdout):
                raise RuntimeError("brak startu")
            live = json.load(urllib.request.urlopen(url + "/alpha/release", timeout=6))
            d["live"] = {
                k: live.get(k)
                for k in ["version", "sequence", "build", "sha", "rollback", "approved"]
            }
            for name, m in [("Kasia", 24131), ("Filip", 31217)]:
                u = d["users"][name] = {}
                try:
                    if i == 0:
                        p = browser.new_page(
                            viewport=dict(width=390, height=844),
                            is_mobile=True,
                            has_touch=True,
                            locale="pl-PL",
                        )
                        p.set_default_timeout(12000)
                        auth = {}
                        p.on("dialog", lambda msg: msg.accept())

                        def capture(req, x=auth):
                            if (
                                req.url.endswith("/v1")
                                and req.method == "POST"
                                and req.post_data_json.get("sesja")
                                and "rewizja" in req.post_data_json
                            ):
                                x.update(
                                    {
                                        k: req.post_data_json[k]
                                        for k in ["sesja", "rewizja"]
                                    }
                                )

                        p.on("request", capture)
                        clients[name] = (p, auth)
                        p.goto(url)
                    else:
                        p, auth = clients[name]
                        try:
                            if not p.locator("#one-mobile").evaluate("e=>e.open"):
                                p.locator("#one-mobile>summary").click()
                            p.locator("#one-mobile .a-actions button").nth(1).click()
                            with p.expect_navigation(timeout=25000):
                                p.locator("#one-mobile .glowny").click()
                            u["applied"] = True
                        except Exception as e:
                            u["fallback"] = str(e)[:150]
                            p.goto(url)
                    p.wait_for_selector(".osoby article,.pf-view")
                    if p.locator(".osoby article").count():
                        login(p, name, "Wejdź" if name == "Kasia" else "Zawodnik")
                    p.locator(".pf-view").first.wait_for()
                    p.wait_for_timeout(900)

                    def api(typ, q):
                        return p.evaluate(
                            """async b=>{let r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},body:JSON.stringify(b)});return [r.status,await r.json()]}""",
                            {**auth, "typ": typ, "q": q},
                        )

                    if i == 0:
                        p.locator("#ds-jasny").evaluate(
                            '(x,v)=>{x.checked=v;x.dispatchEvent(new Event("change"))}',
                            name == "Kasia",
                        )
                        u["save"] = api(
                            "zapiszAktywnosc",
                            dict(
                                id=str(m).zfill(32),
                                wersja=0,
                                rodzaj="Rower",
                                dzien=str(date.today() - timedelta(days=1)),
                                minuty=75,
                                metry=m,
                            ),
                        )[0]
                    u["meta"] = p.locator("meta[name=one-alpha]").evaluate(
                        "e=>({...e.dataset,version:e.content})"
                    )
                    u["light"] = p.locator("#ds-jasny").is_checked()
                    u["rows"] = [
                        x["metry"]
                        for x in history(api)
                        if x.get("metry") in (24131, 31217)
                    ]
                    u["status"] = (
                        "PASS"
                        if "fallback" not in u
                        and u["rows"] == [m]
                        and u["light"] == (name == "Kasia")
                        and u["meta"]["sha"] == live["sha"] == sha
                        and u["meta"]["version"]
                        == live["version"]
                        == manifest["version"]
                        and int(u["meta"]["sequence"])
                        == live["sequence"]
                        == (4 if i == 3 else manifest["sequence"])
                        and u["meta"]["build"] == live["build"]
                        else "INCOMPLETE"
                    )
                    u["copies"] = p.evaluate(
                        "Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-')).length"
                    )
                    if name == "Kasia" and i < 4:
                        try:
                            p.get_by_role(
                                "button", name=re.compile("^Dodaj( aktywność)?$")
                            ).filter(visible=True).first.click()
                            field = p.locator("[data-pole=dystans]:visible").first
                            if i == 0:
                                p.locator(".prywatny:visible").first.click()
                                p.locator(".wylacz:visible").first.wait_for()
                                field.fill("8.51")
                                p.get_by_label("Czas (minuty)", exact=True).filter(
                                    visible=True
                                ).first.fill("48")
                            else:
                                p.locator(".przywroc:visible").first.click()
                            p.wait_for_timeout(900)
                            u["draft"] = [
                                field.input_value(),
                                p.get_by_label("Czas (minuty)", exact=True)
                                .filter(visible=True)
                                .first.input_value(),
                            ]
                            p.reload()
                            p.wait_for_selector(".osoby article,.pf-view")
                            if p.locator(".osoby article").count():
                                login(p, name, "Wejdź")
                        except Exception as err:
                            u["draftError"] = str(err)[:160]
                except Exception as e:
                    u["error"] = str(e)[:220]
        except Exception as e:
            d["error"] = str(e)[:200]
        finally:
            proc.stdin.close()
            try:
                proc.wait(8)
            except sp.TimeoutExpired:
                proc.kill()
                proc.wait()
            d["seconds"] = round(time.monotonic() - t, 2)
            put(out / f"{i}.json", d)
            print(i, d, flush=True)
