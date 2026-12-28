from ledger import *
from playwright.sync_api import expect


def recover(root, out, private=False):
    if not private:
        return execute(root, out, False)
    with tempfile.TemporaryDirectory() as temp:
        secret = Path(temp) / "synthetic"
        secret.write_bytes(os.urandom(32))
        previous = os.environ.get("BM_ALPHA_DRAFT_SECRET")
        os.environ["BM_ALPHA_DRAFT_SECRET"] = str(secret)
        try:
            return execute(root, out, True)
        finally:
            if previous is None:
                os.environ.pop("BM_ALPHA_DRAFT_SECRET", None)
            else:
                os.environ["BM_ALPHA_DRAFT_SECRET"] = previous


def execute(root, out, private):
    sha = git(root, "rev-parse", "HEAD")
    verify(root, sha)
    manifest = json.loads(
        (root / "one/alpha/mobile/wydanie.json").read_text(encoding="utf8")
    )
    os.environ["BM_ONE_ALPHA"] = str((out / "release.json").resolve())
    out.mkdir()
    put(out / "release.json", dict(manifest, sha=sha))
    d = dict(sha=sha, status="BLOCKED", private=private)
    try:
        with tempfile.TemporaryDirectory() as home, studio(
            root, home
        ) as url, sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
            p, _ = account(b, url, "Kasia", True)
            p.set_default_timeout(20000)
            d["version"] = p.locator("meta[name=one-alpha]").get_attribute("content")
            p.clock.install()
            key = []

            def dialog(x):
                if x.type == "prompt":
                    x.accept(key[0])
                else:
                    if "Zapisano klucz?" in x.message:
                        key.append(x.message.split("\n\n")[1])
                    x.accept()

            p.on("dialog", dialog)

            def click(label):
                p.get_by_role("button", name=label, exact=True).filter(
                    visible=True
                ).first.click()

            def form():
                click(re.compile("^Dodaj( aktywność)?$"))
                if not private:
                    p.locator(".alpha-szkic summary").click()
                p.get_by_text("Sekundy i rodzaj biegu", exact=True).filter(
                    visible=True
                ).first.click()

            form()
            click("To moje prywatne urządzenie" if private else "Włącz ochronę")
            status = p.locator(".alpha-szkic [role=status]")
            expect(status).to_contain_text(
                "Ochrona prywatna włączona" if private else "zaszyfrowany",
                timeout=15000,
            )
            fields = [
                p.locator("[data-pole=dystans]:visible").first,
                p.get_by_label("Czas (minuty)", exact=True).filter(visible=True).first,
                p.locator("[data-pole=rodzaj]:visible").first,
                p.locator(".alpha-szkic textarea"),
            ]
            for f, v in zip(fields, ["7.31", "43", "Tempo", "Zielony most"]):
                if v == "Tempo":
                    f.select_option(v)
                else:
                    f.fill(v)
            expect(status).to_contain_text("zaszyfrowany", timeout=12000)
            p.wait_for_timeout(1200)
            d["before"] = [f.input_value() for f in fields]
            click("Sprawdź bieg")
            p.context.set_offline(True)
            click("Zapisz bieg ręczny")
            p.wait_for_timeout(1500)
            d["offline"] = p.locator("body").inner_text()[:350]
            p.clock.fast_forward(310000)
            p.wait_for_timeout(900)
            d["after"] = p.locator("body").inner_text()[:350]
            p.screenshot(path=out / "310.png")
            p.context.set_offline(False)
            p.reload()
            p.locator(".osoby article,.pf-view").first.wait_for()
            if p.locator(".osoby article").count():
                login(p, "Kasia", "Wejdź")
            form()
            click("Przywróć mój bieg" if private else "Odzyskaj szkic")
            p.wait_for_timeout(2200)
            d["message"] = status.inner_text()
            d["restored"] = [f.input_value() for f in fields]
            p.screenshot(path=out / "recovered.png")
            d["status"] = (
                "PASS"
                if "Zapis niepotwierdzony" in d["offline"]
                and d["before"]
                == d["restored"]
                == ["7.31", "43", "Tempo", "Zielony most"]
                and d["message"].startswith(
                    "Zapisano lokalny szkic. Odzyskano pola."
                    if private
                    else "Odzyskano szkic."
                )
                else "FAIL"
            )
            b.close()
    finally:
        put(out / "result.json", d)


if __name__ == "__main__":
    recover(Path(sys.argv[1]), Path(sys.argv[2]), "--private" in sys.argv)
