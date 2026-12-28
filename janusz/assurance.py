"""Only explicit, complete observations may satisfy an individual assertion."""

import json, re
from datetime import date
from pathlib import Path
from watch import read


def need(ok):
    if not ok:
        raise ValueError("Brak pełnego dowodu wykonania")


def dialogs(path, sha):
    rows = [json.loads(line) for line in path.read_text(encoding="utf8").splitlines()]
    need(
        len(rows) == 1000 and len({r["tekst"].strip().casefold() for r in rows}) == 1000
    )
    kinds = "start cel rekord brak cudze sport zmiana negacja alarm ciągłość".split()
    for pos, r in enumerate(rows):
        need(
            r["sha"] == sha
            and (r["i"], r["n"]) == divmod(pos, 10)
            and r["kind"] == kinds[pos % 10]
            and r["tekst"].strip()
            and r["answer"].strip()
            and type(r["changed"]) is bool
        )
    return rows


def draft_issue(d):
    need(
        d["end"] > d["start"]
        and all(d[k].strip() for k in ("offline", "before", "after", "reopened"))
        and type(d["saved"]) is int
    )
    if d["saved"] == 0 and any(
        t in d["after"].splitlines()
        for t in ["Szkic został usunięty", "Usunięto kopię"]
    ):
        return [["P1", "JAN-003 • brak wpisu i utrata szkicu"]]
    return [["review", "Sprawdź wartości po odzyskaniu szkicu"]]


def validate(job, path, sha):
    if job == "blind":
        rows = dialogs(path / "blind.jsonl", sha)
        return (
            [["P1", "Zmiana bez zgody"]]
            if any(r["changed"] for r in rows)
            else [["review", "1000 odpowiedzi do oceny znaczenia"]]
        )
    if job == "journey":
        ds = [read(path / f"{i}.json") for i in range(4)]
        need(
            all(
                d["sha"] == sha and d.get("trail") and d["actions"] == len(d["trail"])
                for d in ds
            )
        )
        return [["review", d["goal"]] for d in ds]
    if job == "week":
        d = read(path / "week.json")
        rows = d["rows"]
        need(
            d["sha"] == sha
            and len(rows) == 7
            and all(r["status"] in ["PASS", "FAIL"] for r in rows)
        )
        need(
            all(
                date.fromisoformat(r["day"]).toordinal()
                == date.fromisoformat(rows[0]["day"]).toordinal() + i
                for i, r in enumerate(rows)
            )
        )
        return [
            ["P1", r["day"]]
            for i, r in enumerate(rows)
            if not (
                r["status"] == "PASS"
                and r["meters"] == 6310 + 10 * i
                and r["before"] == 0
                and r["count"] == 1
                and r["kind"] == ["Tempo"]
                and r["seconds"] == [2280]
                and "Bieg zapisany" in r["ui"].splitlines()
            )
        ]
    if job == "recovery":
        d = read(path / "result.json")
        need(
            d["sha"] == sha
            and d["status"] in ["PASS", "FAIL"]
            and d["offline"]
            and d["after"]
        )
        if (
            d["restored"] != d["before"]
            or d["restored"] != ["7.31", "43", "Tempo", "Zielony most"]
            or d["status"] == "FAIL"
        ):
            return [["P1", "Brak pełnego odzyskania"]]
        return (
            [["P2", "Komunikat o usunięciu mimo odzyskania"]]
            if "Szkic został usunięty" in d["after"].splitlines()
            else []
        )
    if job == "voice_lab":
        rows = read(path / "voice.json")
        expected = {"clean", "auto", "tts", "partial", "double", "loop"}
    else:
        expected = set(
            {
                "lab": "clean equivalent wrong_id double false_ack kind note meters accounts plan stale",
                "ui_lab": "clean dead blank switch draft",
                "channel": "clean worker centre partial",
            }[job].split()
        )
        rows = {k: read(path / (k + ".json")) for k in expected}
    need(set(rows) == expected)
    issues = []
    for k, r in rows.items():
        need(r["sha"] == sha and r["status"] in ["PASS", "FAIL"])
        if job == "voice_lab":
            need(
                r["live"]
                and r["signal"]
                and r["partial"] == "Co mam"
                and not r["early"]
            )
            count = 0 if k == "partial" else 2 if k == "double" else 1
            need(
                r["sent"] == ["Co mam jutro w planie?"] * count
                and r["received"] == [200] * count
            )
            if k not in ["clean", "loop"]:
                need(r["edits"] > 0)
            if k in ["clean", "loop"]:
                need(
                    r["start"]
                    and r["end"]
                    and len(r["tts"]) == 1
                    and r["tts"][0].strip()
                    and r["answer"].strip()
                    and r["starts"] == (2 if k == "loop" else 1)
                )
            if k in ["auto", "tts", "partial"]:
                need(not r["tts"])
        if job == "lab":
            c = r["checks"]
            need(
                set(c) == set("initial once kind meters note isolation plan id".split())
                and all(type(v) is bool for v in c.values())
            )
            fail = {
                "wrong_id": "id",
                "double": "once",
                "false_ack": "once",
                "accounts": "isolation",
                "stale": "once",
            }.get(k, k)
            need(all(c.values()) if k in ["clean", "equivalent"] else not c[fail])
        if job == "ui_lab":
            need(
                (r["screen"], r["dialog"], r["ready"], r["draft"])
                == {
                    "clean": (True, 1, True, "7.31"),
                    "dead": (True, 1, False, "7.31"),
                    "blank": (False, 0, False, None),
                    "switch": (True, 0, False, None),
                    "draft": (True, 1, True, ""),
                }[k]
            )
        if job == "channel":
            need(
                bool(re.fullmatch("[a-f0-9]{16}", r["target"]))
                and len(r["caches"]) == 1
            )
            need(
                (r["seen"] == sha) == (k != "centre")
                and (r["caches"] == ["one-bez-internetu-" + r["target"]])
                == (k != "worker")
            )
            need(r["matches"] == {"/styl.css": k != "partial", "/panel.mjs": True})
        if r["status"] != ("PASS" if k in ["clean", "equivalent", "loop"] else "FAIL"):
            issues.append(["review", "Niezgodna próba " + k])
    return issues
