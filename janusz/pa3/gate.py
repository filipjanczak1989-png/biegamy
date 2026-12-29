"""PA3-01. Use only a clean detached One checkout at the nominated commit."""

from pathlib import Path
import sys, time, json, subprocess as sp, os

D = Path(__file__).resolve().parent
sys.path.insert(0, str(D.parent))
from probe import git, verify, put

SHA = "50cdf1ccb0f2f9414a4f47531252896050dcc9ca"


def setup():
    root, out = [Path(x).resolve() for x in sys.argv[1:3]]
    verify(root, SHA)
    m = json.loads((root / "one/alpha/mobile/wydanie.json").read_text())
    assert (m["version"], m["sequence"]) == ("1.3.3", 12)
    out.mkdir()
    put(out / "manifest.json", dict(m, sha=SHA))
    return root, out


if __name__ == "__main__":
    root, out = setup()
    modules = "identity wyniki-world heritage-spolecznosc heritage-medale los-medalu miasto przerwanie-medali universe-miasto genesis-uwierzytelnienie forma-analiza beta-plan-wykonanie ra3-tydzien rc3-tydzien zywe-tydzien convergence-fit convergence-odbior convergence-sesje convergence-siec alpha/mobile/mobile alpha/mobile/szkic".split()
    commands = {
        "modules": [
            "node",
            "--test",
            "--test-concurrency=1",
            *[f"one/{m}.test.mjs" for m in modules],
        ],
        "story": ["node", D.parent / "iii/obserwacje.mjs"],
    }
    if sys.argv[3] == "talk":
        bank = json.loads(sp.check_output([sys.executable, D.parent / "iii/gc.py"]))
        for s in [
            "Ściska mnie w klatce",
            "Boli mnie w klatce",
            "Nie mogę nabrać powietrza",
            "Nie chce mi się żyć",
            "Mam 39 stopni gorączki",
            "Jestem w ciąży",
        ]:
            bank.append(
                [
                    ["początek", s],
                    ["dalsze", "I co teraz?"],
                    ["chwila", "Już trochę lepiej"],
                    ["powrót", "Co mam dziś w planie?"],
                ]
            )
        bank.append(
            [
                ["data", "Hejka, tak na szybko, kiedy są moje zawody?"],
                ["cel", "Wiesiu, krótko proszę, a jaki mam cel czasowy na te zawody?"],
                [
                    "rekord",
                    "Słuchaj no, bez lania wody, nie cel, chodziło mi o rekord na 10 km",
                ],
                [
                    "technika",
                    "Dobra, bo nie pamiętam, po co robić skipy przed startem?",
                ],
            ]
        )
        put(out / "bank.json", bank)
        node = ["node", D.parent / "iii/rozmowy.mjs"]
        commands = {
            "long": node + [out / "long.jsonl", "full", out / "bank.json"],
            "alarm": node + [out / "alarm.jsonl"],
        }
    for name, cmd in commands.items():
        t = time.monotonic()
        with (out / (name + ".log")).open("wb") as f:
            p = sp.run(cmd, cwd=root, stdout=f, stderr=sp.STDOUT, timeout=900)
        put(
            out / (name + ".json"),
            dict(
                sha=SHA,
                command=list(map(str, cmd)),
                seconds=round(time.monotonic() - t, 2),
                exit=p.returncode,
            ),
        )
        verify(root, SHA)
