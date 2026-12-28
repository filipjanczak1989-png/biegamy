"""Local supervisor. Only trusted, disposable One checkouts."""

from gate import CORE, gate
from probe import *
from watch import read, digest, inspect
from checks import violations
import argparse, uuid, signal, shutil

NEW = [
    "destination",
    "private",
    "alpha_draft",
    "journey",
    "week",
    "blind",
    "recovery",
    "lab",
    "channel",
    "ui_lab",
    "voice_lab",
]
EXPRESS = ["start"]
STANDARD = EXPRESS + ["Filip", "Kasia", "trainer", "ledger", "explore"]
FULL = (
    STANDARD
    + NEW
    + [
        "phones",
        "mobile",
        "draft",
        "identity",
        "beyond",
        "coach",
        "world",
        "mirror",
        "studio",
        "one",
        "self",
    ]
)
MODES = {
    "express": EXPRESS,
    "standard": STANDARD,
    "full": FULL,
    "night": FULL + STANDARD * 3,
    "release": FULL + ["pwa", "delivery"],
    "self": ["self"],
    "phones": ["phones", "mobile"],
    "delivery": ["delivery"],
    "coach": ["coach"],
    "world": ["world"],
    "mirror": ["mirror"],
    "chaos": ["ledger", "draft", "beyond"],
}
MODES["paired"] = ["paired"]
MODES["candidate"] = [
    "destination",
    "alpha_draft",
    "private",
    "recovery",
    "ledger",
    "identity",
    "Filip",
    "Kasia",
    "paired",
    "delivery",
    "blind",
    "voice_lab",
    "journey",
    "week",
    "channel",
    "lab",
    "ui_lab",
    "one",
    "world",
    "mirror",
    "studio",
]
MODES["release"] = MODES["release"] + ["paired"]
MODES.update({j: [j] for j in set(FULL + ["pwa"]) if j not in MODES})
MODES["janusz2"] = ["ledger", "draft"] + NEW
SCOPE = {
    "private": "KP",
    "alpha_draft": "KP",
    "week": "EFK",
    "journey": "CE",
    "blind": "I",
    "recovery": "KP",
    "start": "ABCQ",
    "Filip": "CDEFIK",
    "Kasia": "DEFJ",
    "trainer": "B",
    "identity": "H",
    "ledger": "EFHKP",
    "phones": "BLP",
    "pwa": "MNO",
    "delivery": "MNO",
    "draft": "KP",
    "beyond": "FKL",
    "one": "G",
    "coach": "I",
    "mobile": "Q",
    "explore": "C",
}


def complete_suite(path):
    log = path.read_text(encoding="utf8", errors="replace")
    stats = re.findall(r"^ℹ (tests|pass|fail|skipped|todo|cancelled) (\d+)$", log, re.M)
    d = dict(stats)
    return (
        len(stats) == len(d) == 6
        and int(d["pass"]) > 0
        and d["pass"] == d["tests"]
        and all(d[k] == "0" for k in ("fail", "skipped", "todo", "cancelled"))
    )


def worker(job, root, out, sha):
    from suites import suites_run, suites

    verify(root, sha)
    if job == "paired":
        from paired import paired

        paired(root, out, sha)
    elif job == "private":
        from recovery import recover

        recover(root, out, True)
    elif job == "alpha_draft":
        from draft import draft

        draft(root, out, sha, True)
    elif job in NEW:
        cmd = [sys.executable, HERE / (job + ".py"), root, out]
        if job in ["blind", "voice_lab"]:
            out.mkdir()
            cmd = (
                ["node", HERE / "blind.mjs", out / "blind.jsonl"]
                if job == "blind"
                else [*cmd[:-1], out / "voice.json"]
            )
        sp.run(cmd, cwd=root, check=True)
    elif job == "delivery":
        from mobile_release import delivery

        delivery(root, out, sha)
    elif job in suites:
        suites_run(root, out, sha, [job])
        r = read(out / (job + ".json"))
        if r["code"] or r["missing"] or not complete_suite(out / (job + ".log")):
            raise RuntimeError("Pakiet bez potwierdzenia")
    elif job in ("start", "trainer"):
        out.mkdir()
        run(
            root,
            out,
            sha,
            "Filip",
            "Trener" if job == "trainer" else "Zawodnik",
            task="entry" if job == "trainer" else "Ja",
        )
        if inspect(out, sha) not in ("Obserwacja wykonana", "Znalezisko"):
            raise ValueError(inspect(out, sha))
    elif job in ("Filip", "Kasia"):
        from exams import exam

        exam(root, out, sha, job)
    elif job == "self":
        from selftest import run as selftest

        selftest(out)
        if len(read(out / "mutations.json")) != 63 or not all(
            r["detected"] is True for r in read(out / "mutations.json")
        ):
            raise RuntimeError("Samokontrola")
    elif job in ("beyond", "coach", "pwa"):
        out.mkdir()
        cmd = ["node", HERE / (job + ".mjs")]
        if job == "coach":
            cmd.append(out / "answers.jsonl")
        if job == "pwa":
            if not shutil.which("caddy"):
                raise RuntimeError("Brak Caddy")
            cmd = [sys.executable, "one/hosting/proba-offline.py"]
        with (out / "output.log").open("w") as log:
            sp.run(
                cmd,
                cwd=root,
                check=True,
                stdout=log,
                stderr=sp.STDOUT,
                env={**os.environ, "BM_ZRZUTY": str(out)},
            )
        if job == "coach":
            with (out / "control.log").open("w") as log:
                sp.run(
                    ["node", HERE / "control.mjs"],
                    cwd=root,
                    stdout=log,
                    stderr=sp.STDOUT,
                    check=True,
                )
        if (
            job == "coach"
            and len((out / "answers.jsonl").read_text(encoding="utf8").splitlines())
            < 1010
        ):
            raise ValueError("Niepełny egzamin")
    else:
        from identity import check
        from ledger import audit
        from mobile import matrix
        from draft import draft
        from phones import pair
        from explore import explore

        {
            "identity": check,
            "ledger": audit,
            "mobile": matrix,
            "draft": draft,
            "phones": pair,
            "explore": explore,
        }[job](root, out, sha)
    verify(root, sha)


def findings(job, path, sha=None):
    from assurance import validate, draft_issue

    if job == "identity":
        d = read(path / "identity.json")
        if (
            d["sha"] != sha
            or not d.get("end")
            or [r["user"] for r in d["users"]]
            != ["Ania Jarzębina", "Marta Wierzba", "Igor Modrzew"]
        ):
            raise ValueError("Niepełny odczyt Identity")
        return [
            ["P1", "JAN-002 • " + r["user"]] for r in d["users"] if r["status"] != 200
        ]
    if job == "paired":
        d = read(path / "paired.json")
        if d["sha"] != sha or d["status"] != "PASS":
            raise ValueError("Brak wyników HTTPS")
        return []
    if job == "destination":
        for name, expected in [("clean", "PASS"), ("wrong", "FAIL")]:
            r = read(path / (name + ".json"))
            if not (
                r["sha"] == sha
                and r["hits"] > 0
                and r["duration"] in r["card"]
                and r["status"] == expected
                and all(
                    (v in r["screen"].splitlines()) == (name == "clean")
                    for v in [r["pace"], r["duration"]]
                )
            ):
                raise ValueError("Brak rozróżnienia kart")
        return []
    if job == "private":
        job = "recovery"
    if job == "alpha_draft":
        job = "draft"
    if job in NEW:
        return validate(job, path, sha)
    if job == "delivery":
        return [["P1", f] for f in read(path / "delivery.json")["issues"]]
    if job in ("start", "trainer"):
        return read(path / "trace.json")["issues"]
    if job in ("Filip", "Kasia"):
        d = read(path / "exam.json")
        if (
            d["sha"] != sha
            or not d.get("end")
            or len(d["steps"]) != (6 if job == "Filip" else 8)
        ):
            raise ValueError("Niepełny egzamin")
        issues = [["review", x["title"]] for x in d["steps"] if not x.get("completed")]
        if d.get("duration", 999) > 120 and job == "Filip":
            issues.append(["review", "120 s"])
        if "render" in d and "flash" in violations(d):
            issues.append(["P2", "Mój tydzień → Dzisiaj"])
        return issues
    if job == "ledger":
        data = read(path / "ledger.json")
        if data.get("sha") != sha or not data.get("rounds") or not data.get("end"):
            raise ValueError("Brak obserwacji dziennika")
        flags = violations(data)
        return [
            [
                {
                    "identity": "P1",
                    "save": "P1",
                    "retry": "P1",
                    "restart": "P1",
                    "history": "P1",
                }.get(k, "review"),
                k,
            ]
            for k in sorted(flags)
        ]
    if job == "draft":
        data = read(path / "draft.json")
        if data["sha"] != sha:
            raise ValueError("SHA")
        return draft_issue(data)
    if job == "coach":
        from review import control_findings

        return control_findings(path / "control.log")
    if job == "phones":
        d = read(path / "phones.json")
        if (
            not d["same"]
            or not d["offline"]
            or d["reconnected"] != d["sessions"][0]["Filip"]["count"]
        ):
            return [["review", "Sesje telefonów"]]
    if job == "mobile":
        ds = [read(p) for p in path.glob("*.json")]
        if len(ds) != 16 or any("end" not in d for d in ds):
            raise ValueError("Niepełna macierz")
        return [["P2", d["size"]] for d in ds if d["100"]["overflow"] > 1]
    return []


def used(base):
    total = 0
    for f in base.rglob("*"):
        try:
            if f.is_file():
                total += f.stat().st_size
        except FileNotFoundError:
            pass
    return total


def stop(proc):
    if os.name == "nt":
        sp.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)])
    else:
        os.killpg(proc.pid, signal.SIGKILL)
    proc.wait()


def outcome(row):
    job = row["job"]
    return (
        "BLOCKED"
        if row["status"] != "DONE"
        else (
            "FAIL"
            if any(p.startswith("P") for p, _ in row["issues"])
            else (
                "REVIEW"
                if row["issues"] or job not in NEW + ["ledger", "identity", "paired"]
                else "PASS"
            )
        )
    )


def batch(root, base, sha, mode, resume=None):
    verify(root, sha)
    work = base / (time.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6])
    work.mkdir(parents=True)
    env = " / ".join(
        [
            sys.platform,
            sp.check_output(["node", "-v"], text=True).strip(),
            "Director LAB",
        ]
    )
    d = dict(
        sha=sha,
        environment=env,
        mode=mode,
        start=time.time(),
        planned=MODES[mode],
        jobs=[],
        status="RUNNING",
    )
    if resume:
        old = read(resume / "run.json")
        if old.get("sha") != sha or old.get("mode") != mode:
            raise ValueError("Niezgodne wznowienie")
        d["previous"] = resume.name

    def pulse():
        d["pulse"] = time.time()
        put(work / "run.json", d)

    pulse()
    for i, job in enumerate(d["planned"]):
        if time.time() - d["start"] > (28800 if mode == "night" else 14400):
            break
        path = work / f"{i:02}-{job}"
        row = dict(
            job=job,
            scope=SCOPE.get(job, job),
            sha=sha,
            environment=env,
            start=time.time(),
            status="RUNNING",
            path=path.name,
            issues=[],
        )
        d["jobs"].append(row)
        pulse()
        try:
            verify(root, sha)
            if resume and i < len(old.get("jobs", [])):
                prior = old["jobs"][i]
                if (
                    prior.get("status") == "DONE"
                    and prior.get("job") == job
                    and prior.get("sha") == sha
                    and prior.get("result") in {"PASS", "FAIL", "REVIEW"}
                    and prior.get("path") == path.name
                    and old.get("planned") == d["planned"]
                    and prior.get("files")
                    and {
                        str(f.relative_to(resume))
                        for f in (resume / path.name).rglob("*")
                        if f.is_file() and f.stat().st_size
                    }
                    == set(prior["files"])
                    and 0 <= time.time() - prior["end"] < 86400
                    and all(
                        (resume / f).resolve().is_relative_to(resume.resolve())
                        and (resume / f).is_file()
                        and digest(resume / f) == h
                        for f, h in prior["files"].items()
                    )
                ):
                    shutil.copytree(resume / path.name, path)
                    row.update(prior, reused=True)
                    row["issues"] = findings(job, path, sha)
                    row["result"] = outcome(row)
                    pulse()
                    continue
            limit = {
                "blind": 1800,
                "delivery": 1100,
                "lab": 1100,
                "voice_lab": 900,
                "mobile": 900,
                "one": 750,
                "studio": 750,
                "pwa": 550,
                "Filip": 350,
                "self": 120,
            }.get(job, 480)
            with (work / (path.name + ".log")).open("wb") as log:
                proc = sp.Popen(
                    [
                        sys.executable,
                        HERE / "runner.py",
                        "--worker",
                        job,
                        root,
                        path,
                        sha,
                    ],
                    stdout=log,
                    stderr=sp.STDOUT,
                    start_new_session=os.name != "nt",
                )
                try:
                    while proc.poll() is None:
                        pulse()
                        if time.time() - row["start"] > limit:
                            raise TimeoutError(job)
                        if used(base) > 4 * 1024**3:
                            raise OSError("Limit 4 GiB")
                        time.sleep(2)
                finally:
                    if proc.poll() is None:
                        stop(proc)
            if proc.returncode:
                raise RuntimeError("Kod " + str(proc.returncode))
            files = {
                str(f.relative_to(work)): digest(f)
                for f in path.rglob("*")
                if f.is_file() and f.stat().st_size
            }
            if not files:
                raise ValueError("Pusty wynik")
            row.update(files=files, issues=findings(job, path, sha), status="DONE")
        except Exception as e:
            row.update(status="INCOMPLETE", error=str(e))
        row["result"] = outcome(row)
        row["end"] = time.time()
        pulse()
    rows = []
    for scope in CORE:
        relevant = [j for j in d["jobs"] if scope in SCOPE.get(j["job"], "")]
        finished = [j for j in relevant if j["status"] == "DONE"]
        observed = bool(finished)
        rows.append(
            dict(
                scope=scope,
                sha=sha,
                environment=env,
                status="REVIEW" if observed else "INCOMPLETE",
                procedure=CORE[scope],
                start=min([d["start"]] + [j["start"] for j in finished]),
                end=time.time(),
                actions=len(finished),
                files={k: v for r in relevant for k, v in r.get("files", {}).items()},
                open=[p for r in relevant for p, _ in r["issues"] if p.startswith("P")],
            )
        )
    put(work / "qualification.json", dict(sha=sha, rows=rows))
    d.update(end=time.time(), status=gate(work, sha))
    pulse()
    print(work, d["status"], flush=True)
    return d


if __name__ == "__main__":
    if sys.argv[1:2] == ["--worker"]:
        worker(sys.argv[2], Path(sys.argv[3]), Path(sys.argv[4]), sys.argv[5])
    else:
        a = argparse.ArgumentParser()
        a.add_argument("mode", choices=MODES)
        a.add_argument("root", type=Path)
        a.add_argument("sha")
        a.add_argument("--out", type=Path, default=HERE / "runs")
        a.add_argument("--resume", type=Path)
        x = a.parse_args()
        result = batch(x.root.resolve(), x.out.resolve(), x.sha, x.mode, x.resume)
        if x.mode == "release" and result["status"] != "PASS":
            sys.exit(1)
        if any(j["status"] != "DONE" for j in result["jobs"]):
            sys.exit(2)
        if any(j.get("result") == "FAIL" for j in result["jobs"]):
            sys.exit(1)
