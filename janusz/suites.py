from probe import *

suites = {
    "world": ["world/test.mjs", "wyniki-world.test.mjs", "universe-arena.test.mjs"],
    "mirror": ["mirror/ruch.test.mjs", "mirror/lab.test.mjs", "mirror/m8.test.mjs"],
    "studio": [
        "studio-os-obiekt.test.mjs",
        "studio-os-dostep.test.mjs",
        "studio-os-zywe.test.mjs",
        "stanowiska.test.mjs",
    ],
    "one": [
        "product-first.test.mjs",
        "zywe/parowanie.test.mjs",
        "convergence-logowanie.test.mjs",
        "convergence-sesje.test.mjs",
        "alpha/mobile/mobile.test.mjs",
        "alpha/mobile/szkic.test.mjs",
        "zywe-tydzien.test.mjs",
        "zywienie.test.mjs",
        "dziennik-jedzenia.test.mjs",
        "zawody.test.mjs",
        "heritage-medale.test.mjs",
        "heritage-spolecznosc.test.mjs",
        "jedno-konto.test.mjs",
        "identity.test.mjs",
        "fabianka.test.mjs",
        "odznaki.test.mjs",
        "pwa.test.mjs",
        "beta-dziennik.test.mjs",
        "beta-plan-wykonanie.test.mjs",
        "coach.test.mjs",
        "niezawodnosc.test.mjs",
        "sport-rachunek.test.mjs",
    ],
}


def suites_run(root, out, sha, names):
    verify(root, sha)
    out.mkdir(parents=True, exist_ok=True)
    for name in names:
        files = [root / "one" / x for x in suites[name]]
        if name in ["world", "mirror"]:
            files.append(HERE / "sport.mjs")
        missing = [x.name for x in files if not x.exists()]
        with (out / (name + ".log")).open("w") as f:
            code = sp.run(
                [
                    "node",
                    "--test",
                    "--test-concurrency=1",
                    *[x.resolve() for x in files if x.exists()],
                ],
                cwd=root,
                stdout=f,
                stderr=sp.STDOUT,
                timeout=600,
            ).returncode
        put(
            out / (name + ".json"),
            dict(sha=sha, code=code, missing=missing, end=time.time()),
        )
    verify(root, sha)


if __name__ == "__main__":
    root = Path(sys.argv[1])
    suites_run(root, Path(sys.argv[2]), git(root, "rev-parse", "HEAD"), suites)
