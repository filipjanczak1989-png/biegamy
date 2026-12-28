"""One-shot acceptance for a prepared local checkout. No install or automatic update."""

from runner import *

if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("root", type=Path)
    a.add_argument("sha")
    a.add_argument("--mode", choices=MODES, default="candidate")
    a.add_argument("--out", type=Path, default=HERE / "runs")
    a.add_argument("--resume", type=Path)
    x = a.parse_args()
    root = x.root.resolve()
    verify(root, x.sha)
    with tempfile.TemporaryDirectory() as base:
        os.environ["JANUSZ_SEED"] = base
        sp.run(
            ["node", "one/product-first/director.mjs", "--przygotuj"],
            cwd=root,
            check=True,
            timeout=900,
            env=dict(os.environ, BM_DIRECTOR_HOME=str(Path(base) / x.sha)),
        )
        verify(root, x.sha)
        d = batch(root, x.out.resolve(), x.sha, x.mode, x.resume)
        for j in d["jobs"]:
            print(j["job"], j["result"], j["issues"])
        sys.exit(
            1
            if any(j["result"] == "FAIL" for j in d["jobs"])
            else 2 if d["status"] != "PASS" else 0
        )
