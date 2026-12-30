from evidence import *
from playwright.sync_api import sync_playwright
assert all((p/a).is_file() for r in data for a in r[4].split())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    tab=browser.new_page(offline=True)
    tab.set_content(page)
    links=tab.locator('a').evaluate_all("aa=>aa.map(a=>a.getAttribute('href'))")
    assert all((p/a).is_file() for a in links)
    for status,count in [('',290),('run',28),('PASS',17),('BLOCK',11),('NOT TESTED',262)]:
        tab.select_option('#s',status)
        assert tab.locator('tbody tr:visible').count()==count
    print(browser.version,'offline filters OK',len(links),'HTML links OK')
    browser.close()
