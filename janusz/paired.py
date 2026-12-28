"""Run One's paired client test with disposable local TLS and a synthetic database."""

from probe import *
import shutil


def paired(root, out, sha):
    verify(root, sha)
    out.mkdir()
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        src = (
            Path(os.environ["JANUSZ_SEED"])
            / sha
            / "BiegaMy/Product-First-Director-III/studio"
        )
        shutil.copytree(src, base / "studio")
        manifest = json.loads(
            (root / "one/alpha/mobile/wydanie.json").read_text(encoding="utf8")
        )
        put(base / "release.json", dict(manifest, sha=sha))
        sp.run(
            [
                "openssl",
                "req",
                "-x509",
                "-newkey",
                "rsa:2048",
                "-nodes",
                "-days",
                "1",
                "-subj",
                "/CN=localhost",
                "-addext",
                "subjectAltName=DNS:localhost",
                "-keyout",
                "serwer.key",
                "-out",
                "serwer.pem",
            ],
            cwd=base,
            check=True,
            stderr=sp.DEVNULL,
        )
        shutil.copyfile(base / "serwer.pem", base / "dom.pem")
        env = dict(
            os.environ,
            BM_TLS_HOST="localhost",
            BM_TLS_DIR=tmp,
            BM_ZYWE=str(base / "studio"),
            BM_ONE_ALPHA=str(base / "release.json"),
            PYTHONDONTWRITEBYTECODE="1",
        )
        with (out / "paired.log").open("w", encoding="utf8") as f:
            sp.run(
                [sys.executable, "-u", "one/zywe/proba-parowania.py"],
                cwd=root,
                env=env,
                stdout=f,
                stderr=sp.STDOUT,
                check=True,
                timeout=240,
            )
        log = (out / "paired.log").read_text(encoding="utf8").splitlines()
        if not all(
            log.count(k) == 2
            for k in [
                "udzialUlica [200, True]",
                "czeslaw [200, True]",
                "odświeżenie i Wiesław [200, 200]",
            ]
        ):
            raise ValueError("Brak potwierdzenia po odświeżeniu")
        put(out / "paired.json", dict(sha=sha, status="PASS"))


if __name__ == "__main__":
    paired(Path(sys.argv[1]), Path(sys.argv[2]), git(sys.argv[1], "rev-parse", "HEAD"))
