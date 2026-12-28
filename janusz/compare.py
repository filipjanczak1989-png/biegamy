"""Offline cross-release comparison. Never infer that a defect has been fixed."""

from collections import defaultdict
from watch import read, digest
from pathlib import Path
import sys, json, re


def report(root):
    d = read(root / "run.json")
    if not re.fullmatch("[a-f0-9]{40}", d["sha"]) or not d["planned"]:
        raise ValueError("Niepełny przebieg")
    jobs = {}
    for i, job in enumerate(d["planned"]):
        key = f"{i:02}-{job}"
        jobs[key] = dict(result="NOT TESTED")
        if i >= len(d["jobs"]):
            continue
        row = d["jobs"][i]
        files = row.get("files", {})
        good = (
            row["job"] == job
            and row["sha"] == d["sha"]
            and row.get("path") == key
            and row["status"] == "DONE"
            and files
            and all(
                (root / f).resolve().is_relative_to(root.resolve() / key)
                and (root / f).is_file()
                and (root / f).stat().st_size
                and digest(root / f) == h
                for f, h in files.items()
            )
        )
        jobs[key] = dict(
            result=row.get("result", "REVIEW") if good else "BLOCKED",
            issues=row.get("issues", []),
        )
    return dict(sha=d["sha"], jobs=jobs)


if __name__ == "__main__":
    a, b = map(report, map(Path, sys.argv[1:]))
    if a["sha"] == b["sha"]:
        raise ValueError("Ten sam SHA")
    print(
        json.dumps(
            dict(
                before=a,
                after=b,
                different=[
                    k
                    for k in sorted(a["jobs"].keys() | b["jobs"].keys())
                    if a["jobs"].get(k) != b["jobs"].get(k)
                ],
            ),
            ensure_ascii=False,
            indent=2,
        )
    )
