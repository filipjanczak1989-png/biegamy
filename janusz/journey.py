"""Ranking based on exposed labels and screen position. No product routes."""

from ledger import *


def walk(p, goal, terms, evidence):
    start = time.monotonic()
    trail = []
    seen = set()
    screens = []
    found = False
    back = 0
    controls = p.locator("button,summary,a,[role=tab],[role=menuitem]")

    def options():
        return controls.evaluate_all(
            """xs=>xs.flatMap((x,i)=>{
        let r=x.getBoundingClientRect(),s=(x.getAttribute('aria-label')||x.innerText||'').trim();
        return s&&s.length<110&&r.width>0&&r.height>0&&!x.disabled&&!x.closest('[inert]')&&getComputedStyle(x).visibility==='visible'?[{i,s,above:r.y>=0&&r.y<innerHeight}]:[]})"""
        )

    def body():
        return p.locator("body").inner_text()

    for _ in range(9):
        before = body()
        screens.append(before)
        choices = []
        for x in options():
            s = x["s"].casefold()
            if s in seen or re.search(
                "usuń|wyślij|opłać|zapisz|anuluj|publik|wylog|mikrofon|zgod|uruchom|zaproś|kup|zatwierdź|rozłącz|zmień konto",
                s,
            ):
                continue
            score = (
                sum(5 for t in terms if t in s)
                + 4 * bool(re.fullmatch("ja|profil", s))
                + 2 * bool(re.search("menu|więcej|konto|narzędzia|ustawienia", s))
                + bool(re.search("wróć|wstecz|dzisiaj", s))
            )
            if score:
                choices.append((score + 0.25 * x["above"], x))
        if not choices:
            break
        x = max(choices, key=lambda a: a[0])[1]
        seen.add(x["s"].casefold())
        trail.append(x)
        controls.nth(x["i"]).click(timeout=6000)
        p.wait_for_timeout(1200)
        after = body()
        x.update(
            change=before != after,
            revisit=after in screens[:-1],
            technical=bool(re.search(r"\b(CTL|ATL|TSB|FIT|PWA|API|SHA)\b", x["s"])),
        )
        back += int(x["revisit"] or bool(re.search("wróć|wstecz", x["s"], re.I)))
        if x["change"] and evidence():
            found = True
            break
    end = body()
    home = next(
        (
            x
            for x in options()
            if x["s"].casefold()
            in ("dzisiaj", "mój dzień", "start", "wróć do początku")
        ),
        None,
    )
    modal = p.get_by_role("dialog").filter(visible=True)
    if modal.count():
        close = modal.get_by_role(
            "button", name=re.compile("zamknij|wróć", re.I)
        ).filter(visible=True)
        if close.count():
            close.first.click(timeout=2000)
            p.wait_for_timeout(500)
            back += 1
            home = next((x for x in options() if x["s"].casefold() == "dzisiaj"), None)
    if home:
        try:
            controls.nth(home["i"]).click(timeout=1800)
            p.wait_for_timeout(1000)
        except Exception:
            home["blocked"] = True
    return dict(
        goal=goal,
        trail=trail,
        actions=len(trail),
        back=back,
        dead=sum(not t["change"] for t in trail),
        repeat=sum(t["revisit"] for t in trail),
        end=end[:1800],
        homeTried=bool(home),
        homeBlocked=bool(home and home.get("blocked")),
        returned=bool(
            home
            and not home.get("blocked")
            and screens
            and "TWÓJ DZIEŃ" in body().splitlines()
            and "TWÓJ DZIEŃ" in screens[0].splitlines()
        ),
        detours=(
            sum(t["change"] for t in trail)
            if not found
            else sum(t["revisit"] for t in trail)
        ),
        elapsed=time.monotonic() - start,
        status="REVIEW",
        observed=found,
    )


def journeys(root, out, sha):
    verify(root, sha)
    out.mkdir()
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        p, api = account(b, url, "Filip")
        w = max(
            (a for a in history(api) if a.get("grupa") == "bieg" and a.get("metry")),
            key=lambda a: a["utc"],
        )
        t = round(w["czas"] * 1000 / w["metry"])
        pace = f"{t//60}:{t%60:02}/km"
        for i, (goal, terms, proof) in enumerate(
            [
                (
                    "Znajdź ostatni bieg i średnie tempo",
                    "histori dziennik ostatni bieg trening analiz tempo",
                    lambda: pace in p.locator("body").inner_text().splitlines()
                    and f"{w['czas']//60}:{w['czas']%60:02}"
                    in p.locator("body").inner_text().splitlines(),
                ),
                (
                    "Zapytaj Wiesława o formę",
                    "wiesław rozmow pytan",
                    lambda: p.get_by_role(
                        "textbox", name="Pytanie do Wiesława", exact=True
                    )
                    .filter(visible=True)
                    .count()
                    == 1,
                ),
                (
                    "Dodaj bieg",
                    "dodaj aktywność bieg",
                    lambda: all(
                        p.get_by_label(l, exact=True).filter(visible=True).count() == 1
                        for l in ["Dystans biegu (km)", "Czas (minuty)"]
                    ),
                ),
                (
                    "Znajdź medal",
                    "gablota medal odznak",
                    lambda: p.get_by_role(
                        "heading", name=re.compile("medal|gablota", re.I)
                    )
                    .filter(visible=True)
                    .count()
                    > 0,
                ),
            ]
        ):
            if i:
                p.goto(url)
                p.locator(".osoby article,.pf-view").first.wait_for()
                if p.locator(".osoby article").count():
                    login(p, "Filip", "Zawodnik")
            try:
                p.get_by_text("Dzień dobry", exact=True).filter(
                    visible=True
                ).first.wait_for(timeout=15000)
                p.wait_for_timeout(700)
                r = walk(p, goal, terms.split(), proof)
            except Exception as e:
                r = dict(goal=goal, status="BLOCKED", error=str(e)[:200])
            put(out / f"{i}.json", dict(r, sha=sha, pace=pace if i == 0 else None))
        b.close()


if __name__ == "__main__":
    journeys(
        Path(sys.argv[1]), Path(sys.argv[2]), git(sys.argv[1], "rev-parse", "HEAD")
    )
