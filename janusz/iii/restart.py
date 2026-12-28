"""Restart with an open, unsaved form. Port 8191, synthetic One only."""

import sys, shutil
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ledger import *

root, out = map(lambda x: Path(x).resolve(), sys.argv[1:3])
sha = git(root, "rev-parse", "HEAD")
verify(root, sha)
out.mkdir()
t = time.monotonic()
d = dict(status="INCOMPLETE", sha=sha)
with tempfile.TemporaryDirectory() as h, sync_playwright() as pw:
    data = Path(h) / "db"
    shutil.copytree(
        Path(os.environ["JANUSZ_SEED"])
        / sha
        / "BiegaMy/Product-First-Director-III/studio",
        data,
    )
    secret = Path(h) / "key"
    secret.write_bytes(os.urandom(32))
    secret.chmod(0o600)
    b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    u = "http://127.0.0.1:8191/"
    for i in range(3):
        proc = sp.Popen(
            ["node", "one/alpha/mobile/start-git.mjs", sha, str(data)],
            cwd=root,
            stdin=sp.PIPE,
            stdout=sp.PIPE,
            text=True,
            env=dict(os.environ, BM_ALPHA_DRAFT_SECRET=str(secret)),
        )
        try:
            if not any(x.startswith(u[:-1]) for x in proc.stdout):
                raise RuntimeError("port lub start")
            if i == 0:
                p, call = account(b, u, "Kasia", True)
                p.get_by_role("button", name=re.compile("^Dodaj( aktywność)?$")).filter(
                    visible=True
                ).first.click()
                field = p.locator("[data-pole=dystans]:visible").first
                mins = (
                    p.get_by_label("Czas (minuty)", exact=True)
                    .filter(visible=True)
                    .first
                )
                field.fill("7.31")
                mins.fill("43")
                p.wait_for_timeout(800)
                d["before"] = sum(x.get("metry") == 7310 for x in history(call))
            elif i == 1:
                d["afterRestart"] = p.locator("body").inner_text()[:400]
                p.reload()
                p.wait_for_selector(".osoby article,.pf-view")
                if p.locator(".osoby article").count():
                    login(p, "Kasia", "Wejdź")
                p.get_by_role("button", name="Dokończ bieg", exact=True).first.click(
                    timeout=5500
                )
                p.wait_for_function(
                    "()=>[...document.querySelectorAll('[data-pole=dystans]')].some(x=>x.offsetWidth&&x.value==='7.31')",
                    timeout=5500,
                )
                d["open"] = [field.input_value(), mins.input_value()]
                for s in ["Sprawdź bieg", "Zapisz bieg ręczny"]:
                    p.get_by_role("button", name=s, exact=True).filter(
                        visible=True
                    ).first.click()
                p.wait_for_timeout(1800)
                d["screen"] = p.locator("body").inner_text()[:350]
            else:
                for name in ["Kasia", "Filip"]:
                    q, api = account(b, u, name, True)
                    d[name] = [x for x in history(api) if x.get("metry") == 7310]
                if (
                    d.get("before") == 0
                    and d.get("open") == ["7.31", "43"]
                    and len(d["Kasia"]) == 1
                    and not d["Filip"]
                    and d["Kasia"][0]["czas"] == 2580
                    and "Bieg zapisany" in d.get("screen", "")
                ):
                    d["status"] = "PASS"
        except Exception as e:
            d[str(i)] = str(e)[:180]
        finally:
            proc.stdin.close()
            try:
                proc.wait(8)
            except sp.TimeoutExpired:
                proc.kill()
                proc.wait()
            d["seconds"] = round(time.monotonic() - t, 2)
            put(out / "8.json", d)
