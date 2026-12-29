import sys, random
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ledger import *

root, out = map(lambda x: Path(x).resolve(), sys.argv[1:3])
sha = git(root, "rev-parse", "HEAD")
verify(root, sha)
out.mkdir(exist_ok=True)
put(
    out / "version.json",
    dict(json.loads((root / "one/alpha/mobile/wydanie.json").read_text()), sha=sha),
)
os.environ["BM_ONE_ALPHA"] = str(out / "version.json")


def click(p, name):
    p.get_by_role("button", name=name, exact=True).filter(visible=True).first.click()


def km(p):
    return p.locator("[data-pole=dystans]:visible").first


def minutes(p):
    return p.get_by_label("Czas (minuty)", exact=True).filter(visible=True).first


def copies(p):
    return p.evaluate(
        "()=>[localStorage.getItem('one-wspolne-urzadzenie'),Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-')).length]"
    )


def run(i, b, pw, home, d):
    def launch():
        return pw.chromium.launch_persistent_context(
            home + "-profile",
            executable_path=os.getenv("BM_CHROMIUM"),
            locale="pl-PL",
            timezone_id="Europe/Warsaw",
            viewport=dict(width=390, height=844),
            has_touch=True,
            is_mobile=True,
            record_video_dir=out / str(i) if i in (21, 22, 27) else None,
        )

    c = launch()
    try:
        with studio(root, home) as url:

            def tab(name="Kasia", role="Wejdź"):
                p = c.new_page()
                p.set_default_timeout(5500)
                p.on("dialog", lambda a: a.accept())
                p.goto(url)
                p.wait_for_selector(
                    ".osoby article, main[data-ekran],main[data-rola]", timeout=18000
                )
                if p.locator(".osoby article").count():
                    login(p, name, role)
                p.wait_for_timeout(800)
                return p

            def snap(p, key):
                p.wait_for_timeout(520)
                d[key] = [copies(p), p.locator("body").inner_text()[-1700:]]

            p = tab()
            if i == 23:
                t = tab("Filip", "Trener")
                snap(t, "coach")
                d["controls"] = t.locator("button:visible").all_inner_texts()
                (
                    click(t, "Pomiń")
                    if t.get_by_role("button", name="Pomiń", exact=True).is_visible()
                    else None
                )
                t.locator("button:visible").filter(
                    has_text="Notatki i bloki"
                ).last.click()
                t.get_by_text("Nowa notatka", exact=True).first.click()
                snap(t, "person")
                assert "Ania Jarzębina" in d["person"][1]
                field = t.get_by_label("Treść notatki").first
                field.fill("Zielony most 310")
                t.clock.install()
                c.set_offline(True)
                click(t, "Dodaj notatkę")
                snap(t, "offline")
                t.clock.fast_forward(1800000)
                snap(t, "later")
                c.set_offline(False)
                if t.get_by_role("button", name="Odzyskaj formularz").count():
                    click(t, "Odzyskaj formularz")
                assert field.input_value() == "Zielony most 310"
                click(t, "Dodaj notatkę")
                t.locator("[data-notatka]").filter(
                    has_text="Zielony most 310"
                ).first.wait_for()
                snap(t, "saved")
                t.reload()
                t.wait_for_selector(".osoby article,main[data-rola]")
                if t.locator(".osoby article").count():
                    login(t, "Filip", "Trener")
                t.locator("button:visible").filter(
                    has_text="Notatki i bloki"
                ).last.click()
                t.locator("[data-notatka]").filter(
                    has_text="Zielony most 310"
                ).first.wait_for()
                snap(t, "read")
                assert "Ania Jarzębina" in d["read"][1]
                d["status"] = "PASS"
                return
            if i == 28:
                click(p, re.compile("^Dodaj( aktywność)?$"))
                km(p).fill("7.31")
                minutes(p).fill("43")
                snap(p, "typed")
                click(p, "Zamknij")
                p.locator(".pf-account summary").first.click()
                click(p, "Zmień konto")
                snap(p, "logout")
                login(p, "Filip", "Trener")
                snap(p, "trainer")
                assert (
                    not p.locator(".pf-niedokonczony").count()
                    and "7,31 km · 43 min" not in d["trainer"][1]
                )
                click(p, "Zmień konto")
                login(p, "Kasia", "Wejdź")
                snap(p, "return")
                d["status"] = (
                    "PASS" if "7,31 km · 43 min" in d["return"][1] else "INCOMPLETE"
                )
                return
            if i == 1:
                c.set_offline(True)
            if i in [10, 11, 12, 22]:
                p.clock.install()
            add = re.compile("^Dodaj( aktywność)?$")
            click(p, add)
            km(p).wait_for()
            if i != 27:
                km(p).fill("7.31")
            if i == 2:
                c.set_offline(True)
            if i != 27:
                minutes(p).fill("43")
            snap(p, "typed")
            if i in (13, 14, 21, 22, 27):
                q = tab()
                click(q, add)
                km(q).wait_for()
                q.wait_for_timeout(700)
                if i in [21, 22, 27]:
                    q.locator(".alpha-szkic summary:visible").first.click()
                    click(q, "To wspólne urządzenie, nie zostawiaj kopii")
                    snap(q, "revoked")
                    a = p if i in (21, 27) else q
                    a.bring_to_front()
                    km(a).fill("7.32")
                    minutes(a).fill("44")
                    snap(a, "again")
                    a.screenshot(path=out / f"{i}.png")
                    if i in (21, 27):
                        d["status"] = (
                            "BLOCK"
                            if d["again"][0] == ["1", 1]
                            else "PASS" if d["again"][0] == ["1", 0] else "INCOMPLETE"
                        )
                        p.close()
                        q.close()
                        snap(tab(), "reopen")
                        return
                    q.clock.install()
                    click(q, "Sprawdź bieg")
                    c.set_offline(True)
                    click(q, "Zapisz bieg ręczny")
                    q.wait_for_timeout(600)
                    q.clock.fast_forward(310000)
                    snap(q, "limit")
                    d["status"] = (
                        "PASS"
                        if "Szkic został usunięty" in d["limit"][1]
                        and copies(q) == ["1", 0]
                        else "INCOMPLETE"
                    )
                    return
                if i == 14:
                    km(q).fill("6.42")
                    minutes(q).fill("32")
                    snap(q, "second")
                p.bring_to_front()
            if i in (5, 6, 7, 18):
                if i == 18:
                    p.go_back()
                    p.wait_for_timeout(500)
                if i == 6:
                    p.reload()
                    p.wait_for_timeout(600)
                if i == 7:
                    c.close()
                    c = launch()
                else:
                    p.close()
                f = tab("Filip", "Zawodnik")
                snap(f, "filip")
                assert not f.locator(".pf-niedokonczony").count()
                click(f, add)
                km(f).wait_for()
                f.wait_for_timeout(700)
                assert (
                    km(f).input_value() != "7.31"
                    and not f.locator(".alpha-odzysk:visible").count()
                )
                f.close()
                p = tab()
                snap(p, "return")
                click(p, "Dokończ bieg")
                p.wait_for_function(
                    "()=>[...document.querySelectorAll('[data-pole=dystans]')].some(x=>x.offsetWidth&&x.value==='7.31')",
                    timeout=5500,
                )
            if i in (19, 20, 24, 25, 26):
                seq = ["rotate", "background", "edit"]
                random.Random(310 + i).shuffle(seq)
                d["order"] = seq if i >= 24 else [["rotate"], ["background"]][i - 19]
                for step in d["order"]:
                    if step == "rotate":
                        p.set_viewport_size(dict(width=844, height=390))
                    if step == "background":
                        z = c.new_page()
                        z.bring_to_front()
                        p.wait_for_timeout(800)
                        p.bring_to_front()
                        z.close()
                    if step == "edit":
                        minutes(p).fill("42")
                        minutes(p).fill("43")
            if i in (1, 2):
                c.set_offline(False)
            assert km(p).input_value() == "7.31" and minutes(p).input_value() == "43"
            click(p, "Sprawdź bieg")
            if i in [3, 10, 11, 12]:
                c.set_offline(True)
            if i == 9:

                def expired(r):
                    if (
                        r.request.post_data_json.get("typ") == "zapiszReczny"
                        and "expired" not in d
                    ):
                        d["expired"] = "symulacja HTTP 401"
                        r.fulfill(status=401, json={})
                    else:
                        r.continue_()

                p.route("**/v1", expired)
            if i == 4:

                def lose(r):
                    if (
                        r.request.post_data_json.get("typ") == "zapiszReczny"
                        and "lost" not in d
                    ):
                        d["lost"] = r.fetch().status
                        r.abort()
                    else:
                        r.continue_()

                p.route("**/v1", lose)
            save = "Zapisz bieg ręczny"
            if i == 17:
                p.get_by_role("button", name=save, exact=True).dblclick(timeout=3000)
            else:
                click(p, save)
            snap(p, "attempt")
            if i in [3, 10, 11, 12]:
                if i != 3:
                    p.clock.fast_forward({10: 310, 11: 3600, 12: 86400}[i] * 1000)
                snap(p, "waiting")
                c.set_offline(False)
                if i == 12 and "Dokończ bieg" in d["waiting"][1]:
                    p.close()
                    p = tab()
                    click(p, "Dokończ bieg")
                else:
                    click(p, "Odzyskaj formularz")
                p.wait_for_function(
                    "()=>[...document.querySelectorAll('[data-pole=dystans]')].some(x=>x.offsetWidth&&x.value==='7.31')",
                    timeout=5500,
                )
                assert (
                    km(p).input_value() == "7.31" and minutes(p).input_value() == "43"
                )
                click(p, "Sprawdź bieg")
                click(p, save)
            if i == 9:
                for _ in range(25):
                    if "expired" in d:
                        break
                    p.wait_for_timeout(100)
                assert "expired" in d
                snap(p, "unauthorized")
                p.close()
                p = tab()
                snap(p, "relogin")
                click(p, "Dokończ bieg")
                p.wait_for_function(
                    "()=>[...document.querySelectorAll('[data-pole=dystans]')].some(x=>x.offsetWidth&&x.value==='7.31')",
                    timeout=5500,
                )
                assert minutes(p).input_value() == "43"
                click(p, "Sprawdź bieg")
                click(p, save)
            if i != 4:
                try:
                    p.get_by_text(re.compile("^Bieg zapisany")).first.wait_for(
                        timeout=5500
                    )
                except Exception:
                    d["delayed"] = True
            snap(p, "result")
            d["ack"] = "Bieg zapisany" in d["result"][1]
            if i == 4:
                assert d.get("lost") == 200
            d["ready"] = True
    finally:
        c.close()


def check(b, home, d):
    with studio(root, home) as u:
        for name in ["Kasia", "Filip"]:
            p, api = account(b, u, name, True)
            rows = history(api)
            d[name] = [x for x in rows if x.get("metry") == 7310]
            p.context.close()
        if (
            d.get("ready")
            and d["ack"]
            and len(d["Kasia"]) == 1
            and d["Kasia"][0]["czas"] == 2580
            and not d["Filip"]
            and d["result"][0][1] == 0
            and d["case"] != 14
        ):
            d["status"] = "PASS"
        if d.get("ack") and not d["Kasia"]:
            d["status"] = "BLOCK"
        if len(d["Kasia"]) > 1 or d["Filip"]:
            d["status"] = "BLOCK"


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    for i in list(map(int, sys.argv[3:])) or [
        27,
        21,
        28,
        9,
        10,
        7,
        22,
        23,
        11,
        4,
        12,
        5,
        6,
        13,
        14,
        1,
        2,
        3,
        17,
        18,
        19,
        20,
        24,
        25,
        26,
    ]:
        if i not in (
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            9,
            10,
            11,
            12,
            13,
            14,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            28,
        ):
            raise ValueError("Osobny skrypt dla restartu i zmian wydania")
        path = out / f"{i}.json"
        if path.exists():
            continue
        start = time.monotonic()
        d = dict(sha=sha, case=i, status="INCOMPLETE")
        with tempfile.TemporaryDirectory() as tmp:
            home = tmp + "/studio"
            Path(home).mkdir()
            try:
                run(i, b, pw, home, d)
            except Exception as e:
                d["error"] = str(e)[:350]
            if i not in (21, 22, 27, 23, 28):
                try:
                    check(b, home, d)
                except Exception as e:
                    d["readError"] = str(e)[:350]
            d["seconds"] = round(time.monotonic() - start, 2)
            put(path, d)
            print(i, d["status"], d.get("error", "")[:100], flush=True)
