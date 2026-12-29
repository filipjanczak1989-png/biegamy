from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ledger import *

profiles = [
    ("początkujący", "dodaj aktywność|bieg|dziennik", 390, 2300),
    ("Filip", "tempo|rekord|wyniki", 428, 700),
    ("Kasia", "plan|trening", 390, 950),
    ("powrót", "forma|regeneracja", 375, 1500),
    ("senior", "wiadomości|rozmowy", 360, 2500),
    ("niecierpliwy", "starty|zawody", 385, 280),
    ("jedna ręka", "trening|kalendarz", 360, 900),
    ("stary telefon", "profil|konto", 320, 1600),
    ("słaba sieć", "społeczność|znajomi", 375, 1200),
    ("trener 5", "zespół|kalendarz", 412, 900),
    ("trener 100", "szukaj|zespół", 1024, 500),
    ("puste konto", "pierwszy|dodaj", 360, 1800),
    ("wieloletnia historia", "historia|archiwum", 412, 700),
    ("bez głosu", "wiesław|wpisz", 384, 980),
    ("w podróży", "offline|pobierz", 320, 650),
    ("rodzic", "prywatność|zgod", 390, 1250),
    ("społecznik", "miasto|medal", 412, 740),
    ("poziomo", "analiza|forma", 800, 800),
    ("krótki ekran", "dodaj|czas", 355, 870),
    ("szuka pomocy", "pomoc|kontakt", 380, 1500),
]
root, out = map(lambda x: Path(x).resolve(), sys.argv[1:3])
sha = git(root, "rev-parse", "HEAD")
verify(root, sha)
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as h, studio(root, h) as u, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    for i, (name, goal, w, delay) in enumerate(profiles):
        file = out / f"{i}.json"
        if file.exists():
            continue
        d = dict(
            name=name,
            goal=goal,
            width=w,
            delay=delay,
            sha=sha,
            events=[],
            status="INCOMPLETE",
        )
        if 9 <= i <= 12:
            d.update(
                status="NOT TESTED",
                reason="Brak odpowiadającej historii lub liczebności zespołu",
            )
            put(file, d)
            continue
        try:
            p, api = account(b, u, "Filip" if i == 1 else "Kasia", True)
            p.set_viewport_size(
                dict(width=w, height=390 if i == 17 else 530 if i == 18 else 800)
            )
            c = p.context.new_cdp_session(p)
            if i == 7:
                c.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            if i == 8:
                c.send("Network.enable")
                c.send(
                    "Network.emulateNetworkConditions",
                    dict(
                        offline=False,
                        latency=450,
                        downloadThroughput=90000,
                        uploadThroughput=36000,
                    ),
                )
            seen = set()
            screens = []
            start = time.monotonic()
            while time.monotonic() - start < (120 if i == 0 else 10):
                buttons = p.locator("button,summary,a,[role=tab]")
                options = buttons.evaluate_all(
                    """xs=>xs.flatMap((x,i)=>{let r=x.getBoundingClientRect(),s=(x.innerText||x.getAttribute('aria-label')||'').trim();return r.width&&r.height&&r.y>=0&&r.y<innerHeight&&!x.disabled&&s&&s.length<90&&x.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))?[[i,s,r.y,r.height]]:[]})"""
                )
                choices = [
                    x
                    for x in options
                    if x[1] not in seen
                    and not re.search(
                        "usuń|wyślij|opłać|kup|zapisz|publikuj|potwierdź|wyloguj|zgadzam|udostępnij|zmień konto",
                        x[1],
                        re.I,
                    )
                ]
                if not choices:
                    if i:
                        break
                    seen.clear()
                    p.wait_for_timeout(1200)
                    continue
                index, s, y, height = max(
                    choices,
                    key=lambda a: 10 * bool(re.search(goal, a[1], re.I))
                    + 2
                    * bool(
                        re.search("więcej|menu|profil|trening|dzisiaj|wróć", a[1], re.I)
                    )
                    + (a[2] / 800 if i == 6 else 0),
                )
                seen.add(s)
                before = p.locator("body").inner_text()
                screens.append(before)
                event = dict(
                    label=s,
                    second=round(time.monotonic() - start, 1),
                    height=height,
                    goalLabel=bool(re.search(goal, s, re.I)),
                )
                d["events"].append(event)
                try:
                    buttons.nth(index).tap(timeout=2400)
                except Exception as e:
                    event["failed"] = str(e)[:80]
                    continue
                p.wait_for_timeout(delay)
                after = p.locator("body").inner_text()
                event.update(
                    change=before != after,
                    loop=after in screens[:-1],
                    back=bool(re.search("wróć|wstecz", s, re.I)),
                    overflow=p.evaluate(
                        "document.documentElement.scrollWidth>innerWidth"
                    ),
                )
                put(file.with_suffix(".partial"), d)
                if i and len(d["events"]) >= 4:
                    break
            d.update(
                seconds=round(time.monotonic() - start, 1),
                taps=sum("failed" not in e for e in d["events"]),
            )
            p.context.close()
        except Exception as e:
            d["error"] = str(e)[:150]
        put(file, d)
        print(i, d.get("taps"), d.get("error"), flush=True)
