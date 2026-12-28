"""Last workout. Mutate the history response only after the actual card was drawn."""

from ledger import *


def visit(root, out):
    sha = git(root, "rev-parse", "HEAD")
    verify(root, sha)
    out.mkdir()
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        for name in ["clean", "wrong"]:
            p, api = account(b, url, "Filip")
            rows = history(api)
            w = max(rows, key=lambda a: a.get("utc") or 0)

            def fmt(t):
                return str(t // 60) + ":" + str(t % 60).zfill(2)

            pace = fmt(round(w["czas"] * 1000 / w["metry"])) + "/km"
            duration = fmt(w["czas"])
            card = p.get_by_role(
                "button", name=re.compile("Ostatni trening", re.I)
            ).first
            d = dict(
                sha=sha,
                card=card.inner_text(),
                day=w["dzien"],
                pace=pace,
                duration=duration,
                hits=0,
            )

            def swap(r):
                if r.request.post_data_json.get("typ") != "treningi":
                    return r.continue_()
                res = r.fetch()
                data = res.json()
                items = data["wpisy"]
                if len(items) > 1 and items[0]["id"] == w["id"]:
                    d["hits"] += 1
                    if name == "wrong":
                        items.pop(0)
                r.fulfill(response=res, json=data)

            p.route("**/v1", swap)
            card.click()
            p.get_by_text("Dziennik treningów", exact=True).filter(
                visible=True
            ).first.wait_for(timeout=15000)
            p.wait_for_timeout(1200)
            d["screen"] = p.locator("body").inner_text()[:520]
            d["status"] = (
                "BLOCKED"
                if not d["hits"] or duration not in d["card"]
                else (
                    "PASS"
                    if all(t in d["screen"].splitlines() for t in (duration, pace))
                    else "FAIL"
                )
            )
            put(out / (name + ".json"), d)
            p.context.close()
        b.close()


if __name__ == "__main__":
    visit(Path(sys.argv[1]), Path(sys.argv[2]))
