"""Contract for local, independent reviews. No publishing or branch writes."""

from watch import *

CORE = dict(
    zip(
        "ABCDEFGHIJKLMNOPQ",
        "Start|Logowanie|Dzisiaj|Plan|Dziennik|Zapis i odczyt|Analiza|Profil i Identity|Wiesław tekst|Społeczność|Trwałość|Izolacja|Aktualizacja|Zgodność wersji|Migracja i powrót|Odzyskanie sieci|Stabilność UI".split(
            "|"
        ),
    )
)
EXTRA = ["Głos", "World", "Mirror", "Bluetooth", "Studio OS"]


def valid(root, row, sha, now):
    if (
        row.get("sha") != sha
        or row.get("scope") not in CORE
        or not row.get("environment")
        or not row.get("procedure")
    ):
        return False
    if not (
        row.get("actions", 0) > 0 and 0 < row.get("start", 0) < row.get("end", 0) <= now
    ):
        return False
    if not row.get("files") or not isinstance(row["files"], dict):
        return False
    for name, value in row["files"].items():
        p = (root / name).resolve()
        if (
            not p.is_relative_to(root.resolve())
            or not p.is_file()
            or not p.stat().st_size
            or digest(p) != value
        ):
            return False
    return True


def gate(root, sha, now=None):
    now = now or time.time()
    report = read(root / "qualification.json")
    if not report:
        return "INCOMPLETE" if (root / "qualification.json").exists() else "NOT TESTED"
    try:
        if not re.fullmatch("[a-f0-9]{40}", sha) or report["sha"] != sha:
            return "INCOMPLETE"
        rows = report["rows"]
        if not rows:
            return "INCOMPLETE"
        if any(r.get("sha") != sha for r in rows):
            return "INCOMPLETE"
        if any(
            r.get("status") == "BLOCK" or set(r.get("open", [])) & {"P0", "P1"}
            for r in rows
        ):
            return "BLOCK"
        if any(not valid(root, r, sha, now) for r in rows):
            return "INCOMPLETE"
        if any(now - r["end"] > 86400 for r in rows):
            return "STALE"
        if {r["scope"] for r in rows} != set(CORE) or len(rows) != len(CORE):
            return "INCOMPLETE"
        if not all(
            r["status"] == "PASS"
            and isinstance(r["open"], list)
            and set(r["open"]) <= {"P2", "P3"}
            for r in rows
        ):
            return "INCOMPLETE"
        # Legacy aggregate has no executable proof per scope. Never auto-release.
        return "REVIEW"
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        return "INCOMPLETE"


import re

if __name__ == "__main__":
    verdict = gate(Path(sys.argv[1]), sys.argv[2])
    print(verdict)
    sys.exit(0 if verdict == "PASS" else 1)
