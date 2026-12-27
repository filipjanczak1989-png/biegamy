"""Re-run One's synthetic delivery lab and cross-check both client histories."""

from probe import Path, put, verify, sp, os, sys, time, re


def inspect_lab(folder, sha):
    text = (folder / "delivery.log").read_text(encoding="utf8")
    results = {}
    failures = []
    for who, meters, light in [("Filip", 31217, "False"), ("Kasia", 24131, "True")]:
        data = re.findall(
            r"^OK " + who + r" (\S+) ([a-f0-9]{64}) (\d+) (\d+) (True|False)",
            text,
            re.M,
        )
        if len(data) != 4:
            raise ValueError("Brak czterech stanów " + who)
        results[who] = data
        if [x[0] for x in data] != ["1.0.0", "1.0.1", "1.0.2", "1.0.1"]:
            failures.append("Kolejność " + who)
        if any(int(x[3]) != meters or x[4] != light or int(x[2]) < 1 for x in data):
            failures.append("Dane " + who)
        if not all((folder / f"{who}-{i}.png").is_file() for i in range(4)):
            raise ValueError("Brak zrzutów " + who)
    if [v[1:3] for v in results["Filip"]] != [v[1:3] for v in results["Kasia"]]:
        failures.append("Rozbieżność klientów")
    if len(set(v[1] for v in results["Filip"][:3])) != 3:
        failures.append("Powtórzony build")
    if not (folder / "aktualizacje.webm").is_file():
        raise ValueError("Brak nagrania")
    report = dict(
        sha=sha,
        environment="Chromium, dwa konteksty, warianty jednego SHA",
        clients=results,
        issues=failures,
        physical="NOT TESTED",
        installability=[x for x in text.splitlines() if x.startswith("PWA ")],
        offline="PRÓBA strona zapasowa, powrót sieci" in text,
    )
    put(folder / "delivery.json", report)
    return report


def delivery(root, out, sha):
    verify(root, sha)
    script = root / "one/alpha/mobile/egzamin.py"
    if not script.is_file():
        raise RuntimeError("Brak adaptera Alpha Mobile w tym SHA")
    out.mkdir(parents=True)
    env = {
        **os.environ,
        "BM_AWARIE": "1",
        "PYTHONDONTWRITEBYTECODE": "1",
        "PYTHONUTF8": "1",
        "PYTHONOPTIMIZE": "0",
    }
    env.pop("BM_ALPHA_SEED", None)
    with (out / "delivery.log").open("wb") as log:
        sp.run(
            [sys.executable, "-u", script, out],
            cwd=root,
            stdout=log,
            stderr=sp.STDOUT,
            env=env,
            check=True,
        )
    verify(root, sha)
    inspect_lab(out, sha)


if __name__ == "__main__":
    delivery(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), sys.argv[3])
