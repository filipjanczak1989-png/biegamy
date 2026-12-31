from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(offline=True)
    p.set_content((Path(__file__).resolve().parent/'index.html').read_text())
    for status,count in [('',596),('BLOCK',14),('PASS',108),('INCOMPLETE',2),('NOT TESTED',472)]:
        p.select_option('#s',status)
        print(status,p.inner_text('#n'))
        assert p.locator('tbody tr:visible').count()==count
    p.select_option('#s','BLOCK')
    p.fill('#q','XXVIII-02')
    assert p.locator('tbody tr:visible').count()==1
    print('XXVIII-02',p.inner_text('#n'),b.version)
    b.close()
