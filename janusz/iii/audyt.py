"""Generate a review queue. A syntactic match is not proof of a defect."""

from pathlib import Path
import re, csv, sys, subprocess

root = Path(__file__).resolve().parents[1]
ref = "6e6759b7d231684a4b95b02df66bdc52fb1c7ca4"


def load(*args):
    return subprocess.check_output(["git", *args], cwd=root, text=True)


rules = {
    "stałe etykiety": "get_by_text|get_by_role|inner_text|prywatne urządzenie",
    "kliknięcia": r"\.click\(|\.tap\(",
    "atrapy": "mock|fake|dummy|stub|synth|fixture|PCM",
    "ponowienia": "retry|attempt|pon[oó]w|range\\(",
    "decyzja": "PASS|REVIEW|BLOCKED",
    "dane": "history\\(|treningi|wpisy|restart|metry",
    "asercje": "assert|expect\\(",
}
w = csv.writer(sys.stdout)
w.writerow(["Janusz II"] + list(rules) + ["obszar do kontroli"])
for f in load("ls-tree", "-r", "--name-only", ref, "--", ".").splitlines():
    if not f.endswith((".py", ".js", ".mjs")):
        continue
    src = load("show", ref + ":janusz/" + f).splitlines()
    matches = [
        [i for i, l in enumerate(src, 1) if re.search(p, l, re.I)]
        for p in rules.values()
    ]
    w.writerow(
        [f]
        + [" ".join(map(str, m)) for m in matches]
        + [
            (
                "skutek poza UI"
                if matches[1] and not matches[5]
                else "kryterium oceny" if matches[4] else "zakres obserwacji"
            )
        ]
    )
