from ledger import *

# Each fault is injected only into this disposable document.
cases = {
    "clean": "void 0",
    "dead": "b.addEventListener('click',e=>e.stopImmediatePropagation(),true)",
    "blank": "b.addEventListener('click',()=>setTimeout(()=>document.body.replaceChildren(),300),true)",
    "switch": "b.addEventListener('click',()=>setTimeout(()=>b.closest('dialog').close(),350),true)",
    "draft": "b.addEventListener('click',()=>setTimeout(()=>b.closest('dialog').querySelector('[data-pole=dystans]').value='',300),true)",
}


def ui(root, out):
    sha = git(root, "rev-parse", "HEAD")
    verify(root, sha)
    out.mkdir()
    with tempfile.TemporaryDirectory() as home, studio(
        root, home
    ) as url, sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        p, _ = account(b, url, "Kasia")
        for name, src in cases.items():
            d = dict(sha=sha, status="BLOCKED")
            try:
                if name != "clean":
                    p.goto(url)
                    p.locator(".osoby article,.pf-view").first.wait_for()
                    if p.locator(".osoby article").count():
                        login(p, "Kasia", "Wejdź")

                def button(label):
                    return (
                        p.get_by_role("button", name=label, exact=True)
                        .filter(visible=True)
                        .first
                    )

                button(re.compile("^Dodaj( aktywność)?$")).click()
                field = (
                    p.get_by_label("Dystans biegu (km)", exact=True)
                    .filter(visible=True)
                    .first
                )
                field.fill("7.31")
                p.get_by_label("Czas (minuty)", exact=True).filter(
                    visible=True
                ).first.fill("43")
                check = button("Sprawdź bieg")
                check.evaluate("b=>{" + src + "}")
                check.click()
                p.wait_for_timeout(1450)
                d.update(
                    screen=bool(p.locator("body").inner_text().strip()),
                    dialog=p.locator("dialog:visible").count(),
                    ready=button("Zapisz bieg ręczny").is_visible(),
                    draft=field.input_value() if field.is_visible() else None,
                )
                d["status"] = (
                    "PASS"
                    if d["screen"]
                    and d["dialog"] == 1
                    and d["ready"]
                    and d["draft"] == "7.31"
                    else "FAIL"
                )
                p.screenshot(path=out / (name + ".png"))
            except Exception as e:
                d.update(status="BLOCKED", error=str(e)[:160])
            put(out / (name + ".json"), d)
        b.close()


if __name__ == "__main__":
    ui(Path(sys.argv[1]), Path(sys.argv[2]))
