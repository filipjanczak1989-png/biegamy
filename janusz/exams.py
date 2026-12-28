from ledger import *
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import expect


def exam(root, out, sha, name):
    verify(root, sha)
    out.mkdir(parents=True)
    log = dict(sha=sha, user=name, steps=[], start=time.time(), errors=[])
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        ctx = b.new_context(
            viewport=dict(width=1280, height=820),
            record_video_dir=str(out),
            record_video_size=dict(width=896, height=574),
            locale="pl-PL",
            timezone_id="Europe/Warsaw",
            service_workers="block",
        )
        ctx.route(
            "**/*",
            lambda r: (
                r.continue_()
                if re.match(r"http://127[.]0[.]0[.]1:[0-9]+/", r.request.url)
                else r.abort()
            ),
        )
        ctx.route_web_socket("**/*", lambda ws: ws.close())
        p = ctx.new_page()
        p.set_default_timeout(12000)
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
        p.on(
            "response",
            lambda r: (
                log["errors"].append([r.status, r.url.split("?")[0]])
                if r.status >= 400
                else None
            ),
        )
        p.add_init_script(path=HERE / "observe.js")
        start = time.monotonic()
        elapsed = lambda: round(time.monotonic() - start, 2)

        def record(title, fn):
            step = dict(title=title, begin=elapsed())
            log["steps"].append(step)
            try:
                fn()
                step["completed"] = True
            except Exception as e:
                step["error"] = str(e)[:480] or type(e).__name__
            step["at"] = elapsed()
            step["screen"] = p.locator("body").inner_text()[:2500]
            p.screenshot(path=out / f'{len(log["steps"])}.png')
            put(out / "exam.json", log)

        def settle():
            p.wait_for_timeout(200)
            p.locator("[aria-busy=true],[inert]").first.wait_for(
                state="detached", timeout=30000
            )

        def click(label, base=p):
            base.get_by_role("button", name=label, exact=True).filter(
                visible=True
            ).first.click()
            settle()

        def field(label, v):
            p.get_by_label(label, exact=True).filter(visible=True).first.fill(v)

        def has(text):
            expect(p.locator("body")).to_contain_text(text, timeout=5000)

        def home_screen():
            if not p.locator(".pf-next:visible").count():
                click("Dzisiaj", p.locator(".pf-nav"))
            expect(p.locator(".pf-next")).to_be_visible(timeout=12000)

        def today():
            p.goto(url)
            login(p, name, "Zawodnik" if name == "Filip" else "Wejdź")
            p.locator(".pf-next").wait_for(timeout=40000)
            log["render"] = p.evaluate("framesQA")
            log["plan"] = p.locator(".pf-view").inner_text()[:450]
            log["legacy"] = (
                p.locator("details")
                .filter(has_text="Wszystkie narzędzia")
                .count()
            )

        now = datetime.now(ZoneInfo("Europe/Warsaw")).date()

        def tomorrow():
            p.locator(".pf-next").click()
            settle()
            day = now + timedelta(days=1)
            p.locator(f'[data-dzien="{day}"]').filter(visible=True).first.wait_for()

        def ask():
            click("Wiesław", p.locator(".pf-nav"))
            field("Pytanie do Wiesława", "Co mam jutro?")
            click(re.compile("^(Zapytaj|Wyślij pytanie)$"))
            answer = p.locator(".cz-dymek[data-kto=czeslaw]").last
            log["answer"] = answer.inner_text()
            expect(answer).to_contain_text(
                re.compile("jutro|" + str(now + timedelta(days=1)), re.I)
            )

        def move():
            click("Trening", p.locator(".pf-nav"))
            click("Następny tydzień")
            p.locator(".sig-dni button").nth(1).click()
            settle()
            p.locator("summary:visible", has_text="Przesuń na inny dzień").first.click()
            field("Nowy dzień", str(now + timedelta(days=10 - now.weekday())))
            click("Przesuń trening")
            has("Przesunięto")

        km = "4.32" if name == "Filip" else "8.73"

        def api(typ, q):
            return p.evaluate(
                """async body=>{const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return [r.status,await r.json()]}""",
                {**auth, "typ": typ, "q": q},
            )

        def count():
            return sum(w.get("metry") == round(float(km) * 1000) for w in history(api))

        def save():
            home_screen()
            log["before"] = count()
            click(re.compile("^Dodaj( aktywność)?$"))
            field("Dystans biegu (km)", km)
            field("Czas (minuty)", "23" if name == "Filip" else "48")
            click("Sprawdź bieg")
            click("Zapisz bieg ręczny")
            log["after"] = count()
            if log["after"] != log["before"] + 1:
                raise ValueError("Nie potwierdzono pojedynczego zapisu")

        def summary():
            has("Bieg zapisany")
            has(km.replace(".", ",") + " km")

        def note():
            if not p.locator(".odczucia textarea:visible").count():
                p.locator("summary:visible", has_text="Jak poszło").first.click()
            p.locator(".odczucia select:visible").first.select_option(index=1)
            field("Notatka po treningu (opcjonalna)", "Janusz QA 873")
            click("Zapisz ocenę")
            has("Samopoczucie zapisane")
            click("Dzisiaj", p.locator(".pf-nav"))
            log["noteRead"] = any(
                w.get("metry") == 8730
                and (w.get("ocena") or {}).get("comment") == "Janusz QA 873"
                for w in history(api)
            )
            if not log["noteRead"]:
                raise ValueError("Brak notatki w dzienniku")

        def social():
            fp, fa = account(b, url, "Filip")
            status, sport = fa(
                "heritage", {"typ": "strona", "lista": "treningi", "po": None}
            )
            event = sport["biegi"][0]
            log["shared"] = event["metry"]
            log["shareStatus"] = fa(
                "heritage",
                {
                    "typ": "udostepnij",
                    "id": event["id"],
                    "pola": "dystans",
                    "zgoda": True,
                    "widok": "znajomi",
                    "wersja": sport["wersja"],
                    "klucz": "janusz-test-1234",
                },
            )[0]
            fp.context.close()
            click("Społeczność", p.locator(".pf-nav"))
            post = (
                p.locator(".pf-post")
                .filter(has_text="Filip")
                .filter(has_text="Trening ·")
                .first
            )
            click("Brawo", post)
            expect(post.get_by_role("button", name="Cofnij brawo")).to_have_attribute(
                "aria-pressed", "true"
            )

        def medal():
            click("Ja", p.locator(".pf-nav"))
            click("Medale i odznaki")
            has(re.compile("zdoby|przyzn|gablota", re.I))

        record("Logowanie i plan", today)
        if name == "Filip":
            record("Jutro", tomorrow)
            record("Wiesław", ask)
        else:
            record("Przesunięcie", move)
        record("Zapis i odczyt", save)
        record("Podsumowanie", summary)
        if name == "Kasia":
            record("Notatka", note)
            record("Reakcja na trening Filipa", social)
            record("Medal", medal)
        record("Powrót do dnia", home_screen)
        log["duration"] = elapsed()
        if name == "Filip":
            log["within120"] = elapsed() <= 120 and all(
                x.get("completed") for x in log["steps"]
            )
            p.wait_for_timeout(max(0, (121 - elapsed()) * 1000))
        log["observed"] = elapsed()
        ctx.close()
        b.close()
    verify(root, sha)
    log["end"] = time.time()
    put(out / "exam.json", log)


if __name__ == "__main__":
    exam(
        Path(sys.argv[1]),
        Path(sys.argv[2]),
        git(sys.argv[1], "rev-parse", "HEAD"),
        sys.argv[3],
    )
