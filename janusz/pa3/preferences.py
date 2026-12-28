"""Cross-check a non-default form, including the opt-out, after closing the tab."""

from gate import *
from ledger import *

root, out = setup()
os.environ["BM_ONE_ALPHA"] = str(out / "manifest.json")
d = dict(sha=SHA, status="INCOMPLETE")
start = time.monotonic()
with tempfile.TemporaryDirectory() as h, studio(root, h) as u, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
    c = b.new_context(
        viewport=dict(width=390, height=844),
        is_mobile=True,
        has_touch=True,
        locale="pl-PL",
    )

    def enter():
        page = c.new_page()
        page.set_default_timeout(10000)
        page.goto(u)
        page.wait_for_selector(".osoby article,.pf-view")
        if page.locator(".osoby article").count():
            login(page, "Kasia", "Wejdź")
        return page

    def record(k):
        p.wait_for_timeout(700)
        d[k] = p.locator("[data-wpis=bieg]:visible").evaluate(
            """e=>Object.fromEntries([...e.querySelectorAll('input,select')].map(x=>[x.dataset.pole||x.type==='checkbox'&&'rewards'||x.closest('label').firstChild.textContent.trim(),x.type==='checkbox'?x.checked:x.value]))"""
        )
        p.screenshot(path=out / (k + ".png"))

    try:
        p = enter()
        p.get_by_role("button", name=re.compile("^Dodaj( aktywność)?$")).filter(
            visible=True
        ).click()
        p.locator("[data-pole=dystans]:visible").fill("7.31")
        p.get_by_label("Czas (minuty)", exact=True).filter(visible=True).fill("43")
        p.get_by_text("Sekundy i rodzaj biegu", exact=True).filter(visible=True).click()
        p.get_by_label("Dodatkowe sekundy", exact=True).filter(visible=True).fill("12")
        p.locator("[data-pole=rodzaj]:visible").select_option("Tempo")
        p.locator("[data-wpis=bieg]:visible input[type=checkbox]").uncheck()
        p.locator(".stan-kopii:visible").filter(has_text="Zachowane").wait_for()
        record("before")
        p.close()
        p = enter()
        p.get_by_role("button", name="Dokończ bieg").click()
        p.wait_for_function(
            "()=>[...document.querySelectorAll('[data-pole=dystans]')].some(x=>x.offsetWidth&&x.value==='7.31')",
            timeout=5500,
        )
        record("after")
        d["status"] = "PASS" if d["before"] == d["after"] else "BLOCK"
    except Exception as e:
        d["error"] = str(e)[:260]
    d["seconds"] = round(time.monotonic() - start, 2)
    put(out / "prefs.json", d)
    c.close()
