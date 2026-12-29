import os, sys, shutil, json, time, subprocess as sp, hashlib, sqlite3
from pathlib import Path
from ocena import score, rows
from korpus import build

D = Path(__file__).resolve().parent
sys.path.insert(0, str(D.parent))
from probe import git, verify, put

modes = dict(
    EXPRESS=["alarm"],
    DAILY=["alarm", "gc", "zapis"],
    FULL=["alarm", "gc", "slow", "story", "chaos", "profiles"],
    CHAOS=["chaos"],
    NIGHT=["alarm", "gc", "slow", "chaos", "mut"],
    RELEASE=["alarm", "gc", "slow", "story", "chaos", "profiles", "mut"],
)


def guard(root, reg):
    sha = git(root, "rev-parse", "HEAD")
    verify(root, sha)
    doc = json.loads((reg / "one/koordynacja/REJESTR-WYDAN.json").read_text())
    entry = next((x for x in doc["wydania"] if x["sha"] == sha), {})
    m = json.loads((root / "one/alpha/mobile/wydanie.json").read_text())
    return dict(
        sha=sha,
        registry=git(reg, "rev-parse", "HEAD"),
        candidate=doc["kandydat"],
        current=doc["biezace"],
        scope=doc.get("wyjatek"),
        entry=entry,
        manifest=m["version"],
        sequence=m["sequence"],
        match=entry.get("wersja") == m["version"]
        and entry.get("sekwencja") == m["sequence"],
        rejected=entry.get("odbior", {}).get("wynik") == "BLOCK",
        nominated=doc["kandydat"] == sha and entry.get("stan") == "kandydat",
        live="NOT TESTED",
    )


def main():
    mode, repo, registry, dest = sys.argv[1:5]
    root, reg, out = [Path(x).resolve() for x in (repo, registry, dest)]
    out.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(out.parent / ".janusz.lock.db", timeout=0)
    db.execute("BEGIN EXCLUSIVE")
    verify(reg, git(reg, "rev-parse", "HEAD"))
    g = guard(root, reg)
    sha = g["sha"]
    spec = dict(guard=dict(g), mode=mode, janusz=git(D, "rev-parse", "HEAD"))
    stamp = out / "run.json"
    if stamp.exists() and json.loads(stamp.read_text()) != spec:
        raise ValueError("Niezgodny numer lub tryb. Nowy katalog wymagany.")
    put(stamp, spec)
    results = out / "status.json"
    r = json.loads(results.read_text()) if results.exists() else {}

    def report():
        decision = (
            "BLOCK"
            if g["rejected"] or "BLOCK" in [x["status"] for x in r.values()]
            else "INCOMPLETE"
        )
        put(results, r)
        put(
            out / "decision.json",
            dict(
                **spec,
                verdict=decision,
                formal=decision if g["nominated"] and g["match"] else "NOT TESTED",
                steps=r
            ),
        )
        return decision

    report()
    if mode == "RELEASE" and (not g["nominated"] or not g["match"]):
        return 3
    steps = list(modes[mode])
    if mode in ("FULL", "NIGHT", "RELEASE", "CHAOS"):
        steps.append("restart")
        if os.getenv("JANUSZ_ABC"):
            steps.append("cycle")
    for k in steps:
        if k in r and r[k].get("finished"):
            if all(
                (out / f).is_file()
                and hashlib.sha256((out / f).read_bytes()).hexdigest() == v
                for f, v in r[k]["files"].items()
            ):
                continue
            raise RuntimeError("Uszkodzone dowody")
        verify(root, sha)
        ram = (
            int(
                next(
                    (
                        l.split()[1]
                        for l in Path("/proc/meminfo").read_text().splitlines()
                        if l.startswith("MemAvailable:")
                    ),
                    0,
                )
            )
            // 1024
            if sys.platform.startswith("linux")
            else None
        )
        if os.name == "nt":
            import ctypes

            mem = (ctypes.c_ulonglong * 8)()
            mem[0] = 64
            if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem)):
                ram = mem[2] // 1048576
        step = out / (k + "-" + str(time.time_ns()))
        step.mkdir()
        item = r[k] = dict(status="INCOMPLETE", path=step.name, ramMB=ram)
        report()
        if ram is None or ram < 1400 or shutil.disk_usage(out).free < 1500000000:
            return 3
        t = time.monotonic()
        log = step / "log.txt"
        dest = step / "data"
        talk = step / "talk.jsonl"
        try:
            if k in ["alarm", "gc", "slow"]:
                cmd = ["node", D / "rozmowy.mjs", talk]
                if k != "alarm":
                    bank = step / "bank.json"
                    bank.write_bytes(
                        sp.check_output([sys.executable, D / "gc.py"])
                        if k == "gc"
                        else json.dumps(build(310)).encode()
                    )
                    cmd += ["full", bank]
            elif k == "restart":
                cmd = [sys.executable, D / "restart.py", root, dest]
            elif k == "cycle":
                abc = os.environ["JANUSZ_ABC"].split(os.pathsep)
                if len(abc) != 3:
                    raise ValueError("Trzy katalogi Git")
                cmd = [sys.executable, D / "wersje.py", dest, *abc, root]
            elif k == "story":
                cmd = [
                    "node",
                    "--test",
                    "one/zywe-tydzien.test.mjs",
                    "one/ra3-tydzien.test.mjs",
                    "one/rc3-tydzien.test.mjs",
                ]
            else:
                cmd = [
                    sys.executable,
                    D
                    / (
                        {"mut": "egzamin", "profiles": "ludzie"}.get(k, "chaos") + ".py"
                    ),
                    root,
                    dest,
                ] + (["10", "27"] if k == "zapis" else [])
            with log.open("wb") as f:
                proc = sp.run(cmd, cwd=root, stdout=f, stderr=sp.STDOUT, timeout=10800)
            item["exit"] = proc.returncode
            if talk.exists():
                s = score(talk)
                put(step / "counts.json", s)
                d = rows(talk)
                if s["sha"] != [sha]:
                    raise ValueError("inne SHA")
                if (
                    s["counts"]["razem"]["BLOCK"]
                    or s["counts"]["razem"]["brak treści"]
                    or any(
                        x["kind"] in ("kontynuacja", "dalej", "pytanie")
                        and not (k == "gc" and x["i"] >= 6)
                        and "Interwały 12 km" in x.get("answer", "")
                        for x in d
                    )
                ):
                    item["status"] = "BLOCK"
                if len(d) != {"alarm": 94, "gc": 25, "slow": 1632}[k]:
                    raise ValueError("niepełne rozmowy")
            elif k in ["chaos", "zapis"] and any(
                json.loads(f.read_text()).get("status") == "BLOCK"
                for f in dest.glob("[0-9]*.json")
            ):
                item["status"] = "BLOCK"
            if k in ["chaos", "zapis", "restart", "profiles", "cycle", "mut"]:
                files = list(dest.glob("[0-9]*.json"))
                docs = [json.loads(f.read_text()) for f in files]
                if k == "mut":
                    from collections import Counter

                    item["mutations"] = dict(Counter(x[2] for x in docs))
                else:
                    item["cases"] = {
                        f.stem: x.get("status", "INCOMPLETE")
                        for f, x in zip(files, docs)
                    }
                    if k == "cycle":
                        live = next(
                            (x for x in docs if x.get("sha") == sha and x.get("live")),
                            None,
                        )
                        if live:
                            item["live"] = live
                        if live and any(
                            u.get("meta", {}).get("sha") != sha
                            for u in live["users"].values()
                        ):
                            item["status"] = "BLOCK"
            item["finished"] = proc.returncode == 0
        except Exception as e:
            item["error"] = str(e)[:250]
        item["seconds"] = round(time.monotonic() - t, 2)
        item["files"] = {
            str(f.relative_to(out)): hashlib.sha256(f.read_bytes()).hexdigest()
            for f in step.rglob("*")
            if f.is_file()
        }
        report()
    return 2 if report() == "BLOCK" else 3


if __name__ == "__main__":
    sys.exit(main())
