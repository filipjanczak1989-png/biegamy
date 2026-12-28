from probe import *
from datetime import date, timedelta


def account(b, url, name, mobile=False):
    ctx = b.new_context(
        **(
            dict(
                viewport=dict(width=390 if name == "Filip" else 360, height=800),
                has_touch=True,
                is_mobile=True,
            )
            if mobile
            else {}
        ),
        locale="pl-PL",
        timezone_id="Europe/Warsaw",
        service_workers="block"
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
    p.set_default_timeout(40000)
    auth = {}

    def capture(r):
        if (
            r.url.endswith("/v1")
            and r.method == "POST"
            and r.post_data_json.get("sesja")
        ):
            auth.update(
                {k: v for k, v in r.post_data_json.items() if k not in ("typ", "q")}
            )

    p.on("request", capture)
    p.goto(url)
    login(p, name, "Zawodnik" if name == "Filip" else "Wejdź")
    p.locator(".pf-view").first.wait_for()

    def call(typ, q=None):
        return p.evaluate(
            """async body=>{const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},body:JSON.stringify(body)});return [r.status,await r.json()]}""",
            {**auth, "typ": typ, "q": q or {}},
        )

    return p, call


def history(api):
    entries = []
    q = {}
    for _ in range(100):
        status, res = api("treningi", q)
        if status != 200:
            raise ValueError(status)
        entries += res["wpisy"]
        if not res.get("dalej"):
            return entries
        q = {"od": res["dalej"]}
    raise RuntimeError("Pętla paginacji")


def audit(root, out, sha):
    verify(root, sha)
    out.mkdir(parents=True)
    data = dict(sha=sha, start=time.time(), rounds=[])
    with tempfile.TemporaryDirectory() as home, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        for restart in range(2):
            with studio(root, home) as url:
                state = json.loads(
                    next(Path(home).rglob("stan.json")).read_text(encoding="utf8")
                )
                day = str(
                    date.fromisoformat(state["ulica"]["okno"]["start"])
                    + timedelta(days=19)
                )
                row = {"day": day}
                data["rounds"].append(row)
                for name in ["Filip", "Kasia", "Igor Modrzew"]:
                    p, api = account(b, url, name)
                    entries = history(api)
                    print(name, len(entries), flush=True)
                    code, profile = api("udzialUlica", {"op": "id-czytaj"})
                    row[name] = dict(
                        count=len(entries),
                        twenties=sum(
                            w.get("metry") == 20000 and w.get("dzien") == day
                            for w in entries
                        ),
                        identity=code,
                        alias=profile.get("profil", {}).get("alias"),
                        ten=sum(w.get("metry") == 10000 for w in entries),
                    )
                    if name != "Igor Modrzew":
                        row[name]["street"] = api("heritage", {"typ": "akcje"})[1][
                            "ulica"
                        ]["metry"]
                        if code == 200 and not restart:
                            row[name]["consent"] = api(
                                "udzialUlica",
                                {
                                    "op": "id-razem",
                                    "wersja": profile["wersja"],
                                    "tak": True,
                                },
                            )[0]
                        if code == 200:
                            together = api("udzialUlica", {"op": "id-czytaj"})[1].get(
                                "razem"
                            )
                            row[name]["joint"] = [
                                (w["nazwa"], w["metry"]) for w in together or []
                            ]
                    elif not restart:
                        p.get_by_role(
                            "button",
                            name=re.compile("^Dodaj( aktywność)?$"),
                            exact=True,
                        ).filter(visible=True).first.click()
                        for label, v in [
                            ("Dystans biegu (km)", "10"),
                            ("Czas (minuty)", "55"),
                        ]:
                            p.get_by_label(label, exact=True).filter(
                                visible=True
                            ).first.fill(v)
                        p.get_by_role("button", name="Sprawdź bieg", exact=True).filter(
                            visible=True
                        ).first.click()
                        intercepted = []

                        def drop(route):
                            body = route.request.post_data_json
                            if body.get("typ") == "zapiszReczny":
                                intercepted.append((body["q"], route.fetch().status))
                                route.abort()
                            else:
                                route.continue_()

                        p.route("**/v1", drop)
                        p.get_by_role(
                            "button", name="Zapisz bieg ręczny", exact=True
                        ).filter(visible=True).first.click()
                        p.wait_for_timeout(2500)
                        p.screenshot(path=out / "lost.png")
                        p.unroute("**/v1", drop)
                        row["ack"] = [s for q, s in intercepted]
                        if intercepted:
                            row["beforeRetry"] = sum(
                                w.get("metry") == 10000 for w in history(api)
                            )
                            row["retry"] = api("zapiszReczny", intercepted[0][0])[0]
                            row["afterRetry"] = sum(
                                w.get("metry") == 10000 for w in history(api)
                            )
                    put(out / "ledger.json", data)
                    p.context.close()
        b.close()
    verify(root, sha)
    data["end"] = time.time()
    put(out / "ledger.json", data)


if __name__ == "__main__":
    audit(Path(sys.argv[1]), Path(sys.argv[2]), git(sys.argv[1], "rev-parse", "HEAD"))
