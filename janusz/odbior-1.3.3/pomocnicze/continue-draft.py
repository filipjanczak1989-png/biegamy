from gate import *
from ledger import *
from zoneinfo import ZoneInfo
from datetime import datetime

root, out = setup()
os.environ["BM_ONE_ALPHA"] = str(out / "manifest.json")
start = time.monotonic()
log = {"sha": SHA, "status": "INCOMPLETE", "role": "Kasia", "stages": []}


def save():
    log["seconds"] = round(time.monotonic() - start, 2)
    put(out / "run.json", log)


def snap(p, key):
    p.wait_for_timeout(450)
    stage = dict(
        stage=key,
        seconds=round(time.monotonic() - start, 2),
        text=p.locator("body").inner_text(),
        copies=p.evaluate(
            "Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-')).length"
        ),
    )
    log["stages"].append(stage)
    save()
    p.screenshot(path=out / (key + ".png"))
    return stage


def btn(p, s):
    p.get_by_role("button", name=s, exact=True).filter(visible=True).click()


def fields(p):
    return p.locator("[data-wpis=bieg]:visible").evaluate(
        """e=>Object.fromEntries([...e.querySelectorAll('input,select')].map(x=>[x.dataset.pole||x.type==='checkbox'&&'rewards'||x.closest('label').firstChild.textContent.trim(),x.type==='checkbox'?x.checked:x.value]))"""
    )


def wait(p):
    p.wait_for_function(
        "()=>[...document.querySelectorAll('[data-pole=dystans]')].some(x=>x.offsetWidth&&x.value==='7.31')",
        timeout=5500,
    )


def getrows(b, u, name):
    p, api = account(b, u, name, True)
    try:
        return [x for x in history(api) if x.get("metry") == 7310]
    finally:
        p.context.close()


def exercise(pw, b, home, tmp):
    def openapp():
        return pw.chromium.launch_persistent_context(
            tmp + "/phone",
            executable_path=os.getenv("BM_CHROMIUM"),
            locale="pl-PL",
            timezone_id="Europe/Warsaw",
            viewport=dict(width=390, height=844),
            is_mobile=True,
            has_touch=True,
            record_video_dir=out / "film",
        )

    with studio(root, home) as u:

        def page(name):
            p = c.new_page()
            p.set_default_timeout(10000)
            p.goto(u)
            p.wait_for_selector(".osoby article,.pf-view")
            if p.locator(".osoby article").count():
                login(p, name, "Wejdź" if name == "Kasia" else "Zawodnik")
            p.locator(".pf-view").first.wait_for()
            p.wait_for_timeout(700)
            return p

        log["before"] = getrows(b, u, "Kasia")
        assert not log["before"]
        c = openapp()
        try:
            p = page("Kasia")
            log["meta"] = p.locator("meta[name=one-alpha]").evaluate(
                "e=>({...e.dataset,version:e.content})"
            )
            assert log["meta"]["sha"] == SHA and log["meta"]["sequence"] == "12"
            snap(p, "01-today")
            p.clock.install()
            add = re.compile("^Dodaj( aktywność)?$")
            btn(p, add)
            p.locator("[data-pole=dystans]:visible").fill("7.31")
            p.get_by_label("Czas (minuty)", exact=True).filter(visible=True).fill("43")
            p.locator(".stan-kopii:visible").filter(has_text="Zachowane").wait_for()
            log["original"] = fields(p)
            assert snap(p, "02-form")["copies"] == 1
            for sec in (310, 3600):
                btn(p, "Sprawdź bieg")
                c.set_offline(True)
                btn(p, "Zapisz bieg ręczny")
                p.get_by_role("button", name="Odzyskaj formularz").wait_for()
                p.clock.fast_forward(sec * 1000)
                snap(p, "offline" + str(sec))
                c.set_offline(False)
                btn(p, "Odzyskaj formularz")
                wait(p)
                log[str(sec)] = fields(p)
                snap(p, "after" + str(sec))
                assert log[str(sec)] == log["original"]
            c.close()
            c = openapp()
            f = page("Filip")
            st = snap(f, "03-filip")
            assert (
                "Niedokończony bieg" not in st["text"]
                and "7,31 km · 43 min" not in st["text"]
            )
            btn(f, add)
            snap(f, "04-filip-empty")
            assert (
                fields(f)["dystans"] != "7.31"
                and not f.locator(".alpha-odzysk:visible").count()
            )
            f.close()
            p = page("Kasia")
            st = snap(p, "05-resume")
            assert "7,31 km · 43 min" in st["text"]
            btn(p, "Dokończ bieg")
            wait(p)
            log["restored"] = fields(p)
            snap(p, "06-compare")
            p.wait_for_timeout(7000)
            log["late"] = fields(p)
            snap(p,"06-late")
            log["lostFields"]=[k for k in log["original"] if log["original"][k]!=log["restored"].get(k)]
            if log["lostFields"]:log["status"]="BLOCK"
            btn(p, "Sprawdź bieg")
            btn(p, "Zapisz bieg ręczny")
            p.get_by_text(re.compile("^Bieg zapisany")).first.wait_for()
            st = snap(p, "07-confirm")
            assert st["copies"] == 0
            log["saved"] = getrows(b, u, "Kasia")
            p.reload()
            p.wait_for_selector(".osoby article,.pf-view")
            if p.locator(".osoby article").count():
                login(p, "Kasia", "Wejdź")
            st = snap(p, "08-reload")
            assert not st["copies"] and "Niedokończony bieg" not in st["text"]
        finally:
            c.close()


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    home = tmp + "/studio"
    Path(home).mkdir()
    b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    try:
        exercise(pw, b, home, tmp)
    except Exception as e:
        log["error"] = repr(e)[:600]
    save()
    with studio(root, home) as u:
        for name in ["Kasia", "Filip"]:
            log[name] = getrows(b, u, name)
    if "error" not in log:
        d = log["original"]
        a = log["Kasia"]
        if a == log["saved"] and len(a) == 1 and not log["Filip"]:
            row = a[0]
            ts = datetime.fromtimestamp(row["utc"] / 1000, ZoneInfo("Europe/Warsaw"))
            if (
                row["dzien"] == ts.date().isoformat() == d["Data biegu"]
                and ts.strftime("%H:%M") == d["Start biegu"]
                and row["czas"] == 2580
                and (row["rodzaj"] or "") == d["rodzaj"]
                and row["dostawca"] == "reczny"
            ):
                log["status"] = "BLOCK" if log["lostFields"] else "PASS"
        elif log["saved"] and not a:
            log["status"] = "BLOCK"
    save()
    print(log["status"], log.get("error"))
