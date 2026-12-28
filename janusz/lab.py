from probe import *
import shutil

save = "wynik=uslugi.importy.reczny(p,sesja,q)"
send = "res.end(JSON.stringify(tozsamosc?.dolacz?.(p,sesja,typ,wynik)??wynik))"


def read_fault(code):
    return (send, "if(typ==='treningi'){" + code + "}\n" + send)


cases = {
    "clean": (save, save),
    "wrong_id": (save, save + ";wynik={...wynik,id:'inna-jednostka'}"),
    "double": (
        save,
        save + ";uslugi.importy.reczny(p,sesja,{...q,utc:q.utc-7200000,wersja:1})",
    ),
    "false_ack": (save, "wynik={id:'niezapisany',powtorzenie:false}"),
    "kind": (save, save.replace("sesja,q", "sesja,{...q,rodzaj:undefined}")),
    "note": (
        "wynik=uslugi.rozmowy[typ](p,sesja,q)",
        "wynik=typ==='ocenaTreningu'?{}:uslugi.rozmowy[typ](p,sesja,q)",
    ),
    "meters": read_fault("wynik.tydzien.grupy.bieg.metry*=2"),
    "accounts": read_fault(
        "if(wynik.wpisy.length)globalThis.proba=wynik;else if(globalThis.proba)wynik=globalThis.proba"
    ),
    "plan": (
        "wynik=uslugi.terminy.zapisz(p,sesja,q)",
        "wynik=uslugi.terminy.zapisz(p,sesja,{...q,data:'2026-12-25'})",
    ),
    "stale": read_fault("wynik=globalThis.pierwszy??=wynik"),
    "equivalent": (save, save.replace("sesja,q", "sesja,{...q}")),
}
if __name__ == "__main__":
    root = Path(sys.argv[1]).resolve()
    out = Path(sys.argv[2])
    out.mkdir()
    sha = git(root, "rev-parse", "HEAD")
    verify(root, sha)
    for name in sys.argv[3:] or cases:
        a, z = cases[name]
        with tempfile.TemporaryDirectory() as d:
            for sibling in root.iterdir():
                if sibling.name not in (".git", "one"):
                    (Path(d) / sibling.name).symlink_to(
                        sibling, target_is_directory=sibling.is_dir()
                    )
            shutil.copytree(root / "one", Path(d) / "one")
            f = Path(d) / "one/serwer.mjs"
            src = f.read_text(encoding="utf8")
            if src.count(a) != 1:
                raise ValueError(name)
            f.write_text(src.replace(a, z), encoding="utf8")
            r = sp.run(
                ["node", HERE / "integrity.mjs"],
                cwd=d,
                text=True,
                capture_output=True,
                timeout=120,
            )
            (out / (name + ".log")).write_text(r.stdout + r.stderr, encoding="utf8")
            data = next(
                (
                    json.loads(s)
                    for s in r.stdout.splitlines()
                    if s.startswith('{"checks":')
                ),
                {},
            )
            checks = data.get("checks", {})
            status = (
                "BLOCKED"
                if r.returncode
                or set(checks)
                != set("initial once kind meters note isolation plan id".split())
                else "PASS" if all(x is True for x in checks.values()) else "FAIL"
            )
            put(out / (name + ".json"), dict(sha=sha, status=status, checks=checks))
    verify(root, sha)
