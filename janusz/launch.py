"""Create a detached, reproducible lab from a locally available, trusted Git SHA."""

from probe import *
from runner import MODES, batch


def launch(repo, sha, mode, base):
    if (
        not re.fullmatch("[a-f0-9]{40}", sha)
        or git(repo, "rev-parse", sha + "^{commit}") != sha
    ):
        raise ValueError("Podaj pełny SHA")
    if mode not in MODES:
        raise ValueError(mode)
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(tmp) / "one-lab"
        sp.run(
            ["git", "worktree", "add", "--detach", target, sha], cwd=repo, check=True
        )
        try:
            sp.run(["node", "one/instaluj.mjs"], cwd=target, check=True, timeout=600)
            result = batch(target, base, sha, mode)
            return result["status"]
        finally:
            sp.run(
                ["git", "worktree", "remove", "--force", target], cwd=repo, check=True
            )


if __name__ == "__main__":
    verdict = launch(
        Path(sys.argv[1]).resolve(), sys.argv[2], sys.argv[3], HERE / "runs"
    )
    sys.exit(0 if verdict == "PASS" else 1)
