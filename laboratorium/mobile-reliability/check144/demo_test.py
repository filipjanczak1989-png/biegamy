from playwright.sync_api import expect
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
    for width in [360,1280]:
        p=b.new_page(viewport=dict(width=width,height=820),offline=True)
        other=[]
        p.on('request',lambda r:other.append(r.url) if not r.url.startswith(('file:','data:')) else None)
        p.set_content(Path('Odsłuch-PL.html').read_text())
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for i in range(4):
            p.locator('.clip').nth(i).click()
            expect(p.locator("output")).to_contain_text("Odtworzono", timeout=6500)
        p.locator('.clip').first.click()
        p.locator('.clip').last.click()
        assert p.evaluate("Array.from(document.querySelectorAll('audio')).filter(a=>!a.paused).length===1")
        p.click('#stop')
        assert p.evaluate("Array.from(document.querySelectorAll('audio')).every(a=>a.paused)")
        assert not other
        print(width,'PASS 4/4 ended, exclusive playback, stop, 0 web requests')
        p.close()
    b.close()
