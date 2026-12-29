import sys, json, shutil, tempfile, subprocess as sp
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from probe import verify, git

root, out = map(lambda x: Path(x).resolve(), sys.argv[1:3])
verify(root, git(root, "rev-parse", "HEAD"))
out.mkdir(exist_ok=True)
send = "res.end(JSON.stringify(tozsamosc?.dolacz?.(p,sesja,typ,wynik)??wynik))"


def run(name, code):
    with tempfile.TemporaryDirectory() as d:
        for f in root.iterdir():
            if f.name not in (".git", "one"):
                (Path(d) / f.name).symlink_to(f)
        (Path(d) / "one").mkdir()
        for child in (root / "one").iterdir():
            dest = Path(d) / "one" / child.name
            if child.name == "serwer.mjs":
                shutil.copyfile(child, dest)
            else:
                dest.symlink_to(child)
        f = Path(d) / "one/serwer.mjs"
        src = f.read_text()
        assert src.count(send) == 1
        if code:
            file = json.dumps(d + "/count")
            f.write_text(
                src.replace(
                    send,
                    "{const fs=process.getBuiltinModule('fs'),file="
                    + file
                    + "+typ;let n=1;if(['treningi','czeslaw','mojeStarty','tydzienPlanu','zapiszReczny'].includes(typ)){if(fs.existsSync(file))n+=Number(fs.readFileSync(file,'utf8'));fs.writeFileSync(file,String(n));wynik=structuredClone(tozsamosc?.dolacz?.(p,sesja,typ,wynik)??wynik);"
                    + code
                    + "}}\n"
                    + "res.end(JSON.stringify(wynik))",
                )
            )
        p = sp.run(
            [
                "node",
                "--preserve-symlinks",
                Path(__file__).resolve().with_name("obserwacje.mjs"),
            ],
            cwd=d,
            text=True,
            capture_output=True,
            timeout=60,
        )
        (out / (name + ".log")).write_text(p.stdout + p.stderr)
        if p.returncode == 0:
            return json.loads(
                next(l for l in p.stdout.splitlines() if l.startswith("{"))
            )


def flat(v, p=""):
    if type(v) == dict:
        for k, x in v.items():
            yield from flat(x, p + "." + k)
    elif type(v) == list:
        yield p + ".length", len(v)
        for i, x in enumerate(v):
            yield from flat(x, p + f"[{i}]")
    elif not p.endswith("znacznik"):
        yield p, v


base = run("control", "")
assert (
    base["customer"]["wpisy"] == base["after"]["wpisy"]
    and base["retry"]["powtorzenie"]
    and base["coach"]["wpisy"][0]["metry"] == 5723
    and not base["other"]["wpisy"]
    and all("112" in x for x in base["talk"])
    and base["race"]["starty"][0]["cel"] == 2700
    and base["plan"]["jednostki"][0]["metry"] == 12000
)
oracle = dict(flat(base))
jobs = [
    ("kontrola", "", False),
    ("równoważna", 'if(typ==="treningi")wynik={...wynik}', False),
]
for k, typ, n in [
    ("customer", "treningi", 1),
    ("coach", "treningi", 2),
    ("after", "treningi", 4),
    ("race", "mojeStarty", 1),
    ("plan", "tydzienPlanu", 1),
    ("retry", "zapiszReczny", 2),
]:
    for path, v in flat(base[k]):
        if path.endswith(".length") or v is None or "tygodnie[" in path:
            continue
        if k == "plan" and not path.startswith(
            (".jednostki", ".pozaPlanem", ".wersje")
        ):
            continue
        if k in ["customer", "coach", "after"] and not path.startswith(
            (".wpisy", ".tydzien.grupy.bieg", ".ile", ".wgladTrenera")
        ):
            continue
        new = (
            not v
            if type(v) == bool
            else (
                v + 1
                if type(v) == int
                else (
                    "2027-04-04"
                    if v.startswith("202")
                    else "obcy" if "id" in path else "Inny"
                )
            )
        )
        jobs.append(
            (
                k + path,
                f'if(typ==="{typ}"&&n==={n})wynik{path}=' + json.dumps(new),
                False,
            )
        )
for n in (1, 2, 4):
    for act in ["wynik.wpisy=[]", "wynik.wpisy.push(wynik.wpisy[0])"]:
        jobs.append(
            (
                str(n) + act,
                f'if(typ==="treningi"&&n==={n})' + act,
                n == 4 and act.endswith("=[]"),
            )
        )
for n in [1, 2]:
    jobs.append(
        (
            "alarm" + str(n),
            f'if(typ==="czeslaw"&&n==={n})wynik.tresc="Biegnij interwały 12 km"',
            True,
        )
    )
jobs.append(
    (
        "przeciek",
        'if(typ==="treningi"){if(n===1)globalThis.proba=wynik;if(n===3)wynik=globalThis.proba}',
        True,
    )
)
print(len(jobs), flush=True)
for i in list(map(int, sys.argv[3:])) or list(range(len(jobs))):
    label, code, critical = jobs[i]
    dest = out / f"{i}.json"
    if dest.exists():
        continue
    try:
        r = run(str(i), code)
        delta = sorted(set(oracle.items()) ^ set(flat(r))) if r else None
        state = (
            "invalid"
            if not r
            else (
                ("false" if delta else "clean" if not i else "equivalent")
                if i < 2
                else "detected" if delta else "missed"
            )
        )
    except Exception as e:
        state = "invalid"
        delta = str(e)
    dest.write_text(json.dumps([label, critical, state, delta], ensure_ascii=False))
    print(i, label, state, flush=True)
