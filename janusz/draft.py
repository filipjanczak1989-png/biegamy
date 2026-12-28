from ledger import *


def draft(root, out, sha, alpha=False):
    verify(root, sha)
    out.mkdir(parents=True)
    if alpha:
        manifest = json.loads(
            (root / "one/alpha/mobile/wydanie.json").read_text(encoding="utf8")
        )
        put(out / "release.json", dict(manifest, sha=sha))
        os.environ["BM_ONE_ALPHA"] = str((out / "release.json").resolve())
    d = dict(sha=sha, start=time.time())
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        p, _ = account(b, url, "Kasia")
        p.clock.install()

        def click(label):
            p.get_by_role("button", name=label, exact=True).filter(
                visible=True
            ).first.click()

        click(re.compile("^Dodaj( aktywność)?$"))
        for label, v in [("Dystans biegu (km)", "7.31"), ("Czas (minuty)", "43")]:
            p.get_by_label(label, exact=True).filter(visible=True).first.fill(v)
        click("Sprawdź bieg")
        p.context.set_offline(True)
        click("Zapisz bieg ręczny")
        for key, ms in [("offline", 0), ("before", 290000), ("after", 20000)]:
            if ms:
                p.clock.fast_forward(ms)
            p.wait_for_timeout(800)
            d[key] = p.locator("body").inner_text()[:1000]
            p.screenshot(path=out / (key + ".png"))
            put(out / "draft.json", d)
        p.context.set_offline(False)
        p.close()
        q, api = account(b, url, "Kasia")
        d["saved"] = sum(x.get("metry") == 7310 for x in history(api))
        d["reopened"] = q.locator("body").inner_text()[:900]
        d["end"] = time.time()
        put(out / "draft.json", d)
        b.close()


if __name__ == "__main__":
    draft(
        Path(sys.argv[1]),
        Path(sys.argv[2]),
        git(sys.argv[1], "rev-parse", "HEAD"),
        "--alpha" in sys.argv,
    )
