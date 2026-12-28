"""Check exact novelty in tracked One text. This cannot establish prior private use."""

from assurance import dialogs
from collections import Counter
import json, sys, subprocess
from pathlib import Path

if __name__ == "__main__":
    root = Path(sys.argv[1])

    def git(*args):
        return subprocess.check_output(["git", *args], cwd=root).decode("utf8").strip()

    sha = git("rev-parse", "HEAD")
    rows = dialogs(Path(sys.argv[2]), sha)
    targets = {r["tekst"].casefold() for r in rows}
    corpus = []
    for f in git("ls-files", "one").splitlines():
        p = root / f
        if (
            p.suffix
            in {".mjs", ".md", ".html", ".js", ".json", ".txt", ".ts", ".py", ".jsonl"}
            and p.is_file()
        ):
            corpus.append(p.read_text(encoding="utf8", errors="replace").casefold())
    text = "\n".join(corpus)
    # Prefilter on the opening words to avoid rescanning the entire tree for each turn.
    snippets = "\n".join(
        x
        for x in text.splitlines()
        if any(
            t in x
            for t in (
                "tak na szybko,",
                "krótko proszę,",
                "bez lania wody,",
                "bo się gubię,",
                "zanim wyjdę,",
                "bo nie pamiętam,",
                "zerknij dla mnie,",
                "jak dla laika,",
                "powiedz wprost,",
                "po ludzku,",
            )
        )
    )
    report = dict(
        sha=sha,
        files=len(corpus),
        exactOverlap=sorted(t for t in targets if t in snippets),
        unique=len(targets),
        dialogs=len({r["i"] for r in rows}),
        changed=sum(r["changed"] for r in rows),
        hits=Counter(r["kind"] for r in rows if r["hit"]),
        different={},
    )
    for other in sys.argv[3:]:
        data = [
            json.loads(line)
            for line in Path(other).read_text(encoding="utf8").splitlines()
        ]
        ref = dialogs(Path(other), data[0]["sha"])
        if [r["tekst"] for r in rows] != [r["tekst"] for r in ref]:
            raise ValueError("Inne pytania")
        report["different"][ref[0]["sha"]] = sum(
            x["answer"] != y["answer"] for x, y in zip(rows, ref)
        )
    print(json.dumps(report, indent=2, ensure_ascii=False))
