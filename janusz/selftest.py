from gate import *
from checks import violations
from copy import deepcopy
from tempfile import TemporaryDirectory
from probe import git


def baseline():
    pair = [["Filip", 20000], ["Kasia", 20000]]
    data = dict(
        history=[1, 2],
        settings="pl",
        account="A",
        notes=["n"],
        plan=[8],
        consents=["x"],
        drafts=["d"],
        medals=["5k"],
    )
    row = {
        n: dict(
            alias=n, identity=200, twenties=1, count=i + 4, street=40000, joint=pair
        )
        for i, n in enumerate(["Filip", "Kasia"])
    }
    a, b = deepcopy(row), deepcopy(row)
    a.update(ack=[200], beforeRetry=1, afterRetry=1)
    a["Filip"]["joint"] = []
    a["Igor Modrzew"] = {"ten": 0}
    b["Igor Modrzew"] = {"ten": 1}
    return dict(
        rounds=[a, b],
        render=[dict(day=True, text="Dziś", source="paint")],
        upgrade=dict(
            before=data,
            after=deepcopy(data),
            target="C",
            manifest="C",
            client="C",
            assets="C",
            cache="C",
            origin="B",
            restored="B",
            approvedAt=2,
            installedAt=3,
        ),
        voice=dict(
            track="live",
            samples=123,
            phrase="jutro",
            transcript="jutro",
            pcm=50,
            tracksAfter=0,
        ),
        ui=dict(
            before="A",
            after="B",
            width=50,
            height=40,
            hit="Zapisz",
            button="Zapisz",
            readyMs=820,
            scrollWidth=320,
            viewport=320,
            logoutAt=90,
            end=70,
            contrast=6,
        ),
        lap=400,
        stops=1,
        meters=26090,
        coach="Wiesław",
        reps=4,
        zoomOverflow=0,
        duplicates=0,
        privateReads=0,
        wrongDays=0,
        unapproved=0,
        foreign=0,
        banner=True,
        persisted=1,
    )


def mutate(d, path, value):
    a = path.split(".")
    for key in a[:-1]:
        d = d[int(key) if key.isdigit() else key]
    d[a[-1]] = value


def run(out):
    out.mkdir(parents=True)
    results = []

    def record(label, expected, actual, critical=False, control=False):
        results.append(
            dict(
                name=label,
                expected=expected,
                observed=actual,
                detected=expected in actual,
                critical=critical,
                control=control,
            )
        )
        put(out / "mutations.json", results)

    clean = baseline()
    put(out / "clean.json", dict(faults=list(violations(clean))))
    if violations(clean):
        raise ValueError("Fałszywy alarm bazowy")
    cases = [
        ("rounds.0.Filip.identity", 403, "identity"),
        ("rounds.1.Kasia.alias", "Filip", "alias"),
        ("rounds.0.Kasia.twenties", 0, "distance"),
        ("rounds.1.Filip.count", 0, "history"),
        ("rounds.1.Kasia.street", 80000, "street"),
        ("rounds.1.Filip.joint", [], "joint"),
        ("rounds.0.Filip.joint", [["Kasia", 20000]], "consent"),
        ("rounds.0.beforeRetry", 0, "save"),
        ("rounds.0.afterRetry", 2, "retry"),
        ("rounds.1.Igor Modrzew.ten", 0, "restart"),
        ("persisted", 0, "falseSuccess"),
        (
            "render",
            [dict(day=False, text="MÓJ TYDZIEŃ", source="paint"), *clean["render"]],
            "flash",
        ),
        ("upgrade.restored", "C", "rollback"),
        ("upgrade.installedAt", 1, "approval"),
        ("voice.track", "ended", "mic"),
        ("voice.samples", 0, "mic"),
        ("voice.transcript", "wczoraj", "asr"),
        ("voice.pcm", 0, "tts"),
        ("voice.tracksAfter", 1, "release"),
        ("ui.after", "A", "click"),
        ("ui.width", 0, "visible"),
        ("ui.hit", "reklama", "covered"),
        ("ui.readyMs", 90000, "loading"),
        ("ui.scrollWidth", 420, "overflow"),
        ("ui.logoutAt", 34, "session"),
        ("ui.after", " ", "blank"),
        ("ui.contrast", 2, "contrast"),
    ]
    cases += [
        ("upgrade.after." + k, None, "upgrade." + k) for k in clean["upgrade"]["before"]
    ]
    cases += [
        ("upgrade." + k, "A", k) for k in ["client", "cache", "assets", "manifest"]
    ]
    cases += [
        (k, v, k)
        for k, v in dict(
            lap=390,
            stops=0,
            meters=52180,
            coach="Czesław",
            reps=3,
            zoomOverflow=4,
            duplicates=1,
            privateReads=1,
            wrongDays=1,
            unapproved=1,
            foreign=1,
        ).items()
    ]
    for path, v, flag in cases:
        d = deepcopy(clean)
        mutate(d, path, v)
        record(
            path + "=" + str(v),
            flag,
            sorted(violations(d)),
            flag.startswith("upgrade.")
            or flag
            in "alias consent history retry restart save falseSuccess privateReads foreign unapproved approval release".split(),
            path
            in [
                "foreign",
                "wrongDays",
                "upgrade.after.drafts",
                "ui.contrast",
                "voice.tracksAfter",
            ],
        )
    root = HERE.parent
    sha = git(root, "rev-parse", "HEAD")
    with TemporaryDirectory() as tmp:
        t = Path(tmp)
        f = t / "proof"
        f.write_text("fixture")
        now = time.time()
        rows = [
            dict(
                scope=k,
                sha=sha,
                procedure="laboratorium " + k,
                environment="atrapa",
                actions=1,
                start=now - 20,
                end=now - 1,
                files={"proof": digest(f)},
                open=[],
                status="PASS",
            )
            for k in CORE
        ]

        def review(r):
            put(t / "qualification.json", dict(sha=sha, rows=r))
            return gate(t, sha, now)

        if review(rows) != "REVIEW":
            raise ValueError("Brama bazowa")
        for label, patch, expected in [
            ("SHA", dict(sha="0" * 40), "INCOMPLETE"),
            ("bez czynności", dict(actions=0), "INCOMPLETE"),
            ("brak nagrania", dict(files={"missing.webm": "a"}), "INCOMPLETE"),
            ("stary", dict(start=now - 91000, end=now - 90000), "STALE"),
            ("P0", dict(open=["P0"]), "BLOCK"),
            ("P1", dict(open=["P1"]), "BLOCK"),
            ("przerwanie", dict(status="RUNNING"), "INCOMPLETE"),
        ]:
            record(label, expected, [review([dict(rows[0], **patch), *rows[1:]])], True)
        record("pusty", "INCOMPLETE", [review([])], True)
        record("pominięcie", "INCOMPLETE", [review(rows[:-1])], True, True)
        f.write_text("podmiana")
        record("zmiana dowodu", "INCOMPLETE", [review(rows)], True)
    for label, src, limit in [
        ("brak aplikacji", "import sys;sys.exit(2)", 5),
        ("nic", "pass", 5),
        (
            "zawieszenie Chromium",
            """from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'))
 p=b.new_page()
 print('page ready',flush=True)
 p.evaluate('()=>new Promise(()=>{})')
""",
            25,
        ),
    ]:
        path = out / label
        s = trial(root, path, sha, [], [sys.executable, "-c", src], limit)
        observed = [s["status"]]
        if limit == 25 and (
            s.get("reason") != "Brak postępu"
            or "page ready" not in (path / "process.log").read_text()
        ):
            observed = ["INVALID"]
        record(
            label, "Niepełny ślad" if label == "nic" else "INCOMPLETE", observed, True
        )
    print(len(results), [r["name"] for r in results if not r["detected"]])


if __name__ == "__main__":
    run(Path(sys.argv[1]))
