"""Reproduce the documented Centrum II option in a disposable synthetic home."""

from probe import *


def historical(root, out):
    sha = "a968181ff6e692263850999888f982d21c990091"
    setup = "4e0afe52ac6c269fd841751d6ec85b428f50b48c"
    verify(root, sha)
    with tempfile.TemporaryDirectory() as tmp:
        seed = Path(tmp) / sha
        seed.mkdir()
        sp.run(
            ["node", "one/product-first/director.mjs", "--przygotuj"],
            cwd=root,
            env={**os.environ, "BM_DIRECTOR_HOME": str(seed)},
            check=True,
        )
        setupScript = Path(tmp) / "ulica-pf.mjs"
        setupScript.write_bytes(
            sp.check_output(
                ["git", "show", setup + ":one/delivery/ulica-pf.mjs"], cwd=root
            )
        )
        sp.run(
            ["node", setupScript],
            env={**os.environ, "BM_ZYWE": str(next(seed.rglob("stan.json")).parent)},
            check=True,
        )
        os.environ["JANUSZ_SEED"] = tmp
        for user, role in [("Kasia", "Wejdź"), ("Filip", "Zawodnik")]:
            path = out / user
            path.mkdir(parents=True)
            run(root, path, sha, user, role)
            put(path / "setup.json", dict(centrum=setup, profile="soul + identity"))


if __name__ == "__main__":
    historical(Path(sys.argv[1]), Path(sys.argv[2]))
