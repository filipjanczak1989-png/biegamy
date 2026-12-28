from ledger import *


def week(root, out, sha):
    verify(root, sha)
    out.mkdir()
    rows = []
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        p, api = account(b, url, "Igor Modrzew")

        def click(label):
            p.get_by_role("button", name=label, exact=True).filter(
                visible=True
            ).first.click(timeout=12000)

        def field(label):
            return p.get_by_label(label, exact=True).filter(visible=True).first

        for i in range(7):
            row = dict(status="BLOCKED", meters=6310 + i * 10)
            rows.append(row)
            try:
                if i:
                    p.goto(url)
                    p.locator(".osoby article,.pf-view").first.wait_for()
                    if p.locator(".osoby article").count():
                        login(p, "Igor Modrzew", "Wejdź")
                click(re.compile("^Dodaj( aktywność)?$"))
                day = str(
                    date.fromisoformat(field("Data biegu").get_attribute("max"))
                    - timedelta(days=7 - i)
                )
                row.update(day=day)
                row["before"] = sum(
                    w.get("dzien") == day and w.get("metry") == row["meters"]
                    for w in history(api)
                )
                field("Data biegu").fill(day)
                field("Czas (minuty)").fill("38")
                p.locator("dialog input[type=time]").first.fill("07:17")
                field("Dystans biegu (km)").fill(str(row["meters"] / 1000))
                p.get_by_text("Sekundy i rodzaj biegu", exact=True).filter(
                    visible=True
                ).first.click()
                p.locator("[data-pole=rodzaj]:visible").first.select_option("Tempo")
                click("Sprawdź bieg")
                click("Zapisz bieg ręczny")
                try:
                    p.get_by_role(
                        "heading", name="Bieg zapisany", exact=True
                    ).first.wait_for(timeout=10000)
                except Exception:
                    pass
                text = p.locator("body").inner_text()
                row["ui"] = text[:450]
                p.screenshot(path=out / f"{i}.png")
                matches = [
                    w
                    for w in history(api)
                    if w.get("dzien") == day and w.get("metry") == row["meters"]
                ]
                row.update(
                    count=len(matches),
                    kind=[w.get("rodzaj") for w in matches],
                    seconds=[w.get("czas") for w in matches],
                )
                row["status"] = (
                    "PASS"
                    if row["before"] == 0
                    and row["count"] == 1
                    and row["kind"] == ["Tempo"]
                    and row["seconds"] == [2280]
                    and "Bieg zapisany" in text.splitlines()
                    else "FAIL"
                )
            except Exception as e:
                row["error"] = str(e)[:170]
            put(out / "week.json", dict(sha=sha, rows=rows))
        b.close()


if __name__ == "__main__":
    week(Path(sys.argv[1]), Path(sys.argv[2]), git(sys.argv[1], "rev-parse", "HEAD"))
