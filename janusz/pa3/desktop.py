from gate import *
from ledger import *
from journey import walk

root, out = setup()
os.environ["BM_ONE_ALPHA"] = str(out / "manifest.json")
t = time.monotonic()
d = dict(sha=SHA, stages=[], status="INCOMPLETE")


def stamp():
    d["seconds"] = round(time.monotonic() - t, 2)
    put(out / "desktop.json", d)


def snapshot(key):
    p.wait_for_timeout(800)
    d["stages"].append(
        dict(
            name=key,
            seconds=round(time.monotonic() - t, 2),
            body=p.locator("body").inner_text(),
            overflow=p.evaluate("document.documentElement.scrollWidth>innerWidth"),
        )
    )
    p.screenshot(path=out / (key + ".png"))
    stamp()


with tempfile.TemporaryDirectory() as h, studio(root, h) as u, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    c = b.new_context(
        locale="pl-PL",
        timezone_id="Europe/Warsaw",
        viewport=dict(width=1366, height=768),
        record_video_dir=out / "film",
        record_video_size=dict(width=1092, height=614),
    )
    p = c.new_page()
    p.set_default_timeout(12000)
    p.add_init_script(
        """window.movement=[];new PerformanceObserver(list=>{for(let x of list.getEntries())window.movement.push([x.startTime,x.value,x.hadRecentInput])}).observe({type:'layout-shift',buffered:true})"""
    )
    try:
        p.goto(u)
        p.locator(".osoby article").first.wait_for()
        snapshot("start")
        login(p, "Filip", "Zawodnik")
        p.locator("main[aria-busy=false] h1:visible").first.wait_for()
        snapshot("today")
        p.wait_for_timeout(1200)
        snapshot("stable")
        d["shifts"] = p.evaluate("window.movement")
        p.set_viewport_size(dict(width=1024, height=640))
        snapshot("small")
        p.set_viewport_size(dict(width=1366, height=768))
        p.get_by_role("button", name="Wiesław", exact=True).filter(
            visible=True
        ).first.click()
        q = p.get_by_role("textbox", name="Pytanie do Wiesława")
        for i, s in enumerate(["Ściska mnie w klatce", "Co mam robić?"]):
            q.fill(s)
            with p.expect_response(
                lambda r: r.url.endswith("/v1")
                and r.request.post_data_json.get("typ") == "czeslaw"
            ) as response:
                q.press("Enter")
            d[str(i)] = dict(question=s, answer=response.value.json().get("tresc"))
            snapshot("talk" + str(i))
    except Exception as e:
        d["error"] = str(e)[:250]
    finally:
        c.close()
        stamp()
    p, api = account(b, u, "Filip")
    w = max(
        (x for x in history(api) if x.get("grupa") == "bieg" and x.get("metry")),
        key=lambda x: x["utc"],
    )
    pace = round(w["czas"] * 1000 / w["metry"])
    d["expected"] = [
        f"{pace//60}:{pace%60:02}/km",
        f"{w['czas']//60}:{w['czas']%60:02}",
    ]
    try:
        d["journey"] = walk(
            p,
            "Ostatni bieg",
            "histori dziennik ostatni bieg trening analiz tempo".split(),
            lambda: all(
                x in p.locator("body").inner_text().splitlines() for x in d["expected"]
            ),
        )
        snapshot("journal")
    except Exception as e:
        d["journeyError"] = str(e)[:200]
    stamp()
