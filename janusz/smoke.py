"""Loopback panel and stale gate smoke, independent of actual app state."""

from runner import *
from playwright.sync_api import sync_playwright
from urllib.request import urlopen


def test(root, sha):
    server = sp.Popen(
        [sys.executable, HERE / "centrum.py", root, sha], stdout=sp.PIPE, text=True
    )
    try:
        url = server.stdout.readline().strip()
        if not re.fullmatch("http://127[.]0[.]0[.]1:[0-9]+", url):
            raise RuntimeError("Panel")
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
            page = b.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_selector("#sha:not(:empty)")
            for w, h in [(1400, 950), (360, 800)]:
                page.set_viewport_size(dict(width=w, height=h))
                page.screenshot(path=f"panel-{w}.png", full_page=True)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert page.locator("[data-mode]").count() == len(MODES)
            assert not errors, errors
            print(page.locator("main").inner_text()[:520])
            b.close()
    finally:
        server.terminate()
        server.wait()


if __name__ == "__main__":
    test(Path(sys.argv[1]).resolve(), sys.argv[2])
