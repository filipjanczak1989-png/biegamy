from pathlib import Path
import os
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
    t=b.new_page(offline=True)
    t.set_content((p/'index.html').read_text(encoding='utf8'))
    links=t.locator('a').evaluate_all("aa=>aa.map(a=>a.getAttribute('href'))")
    assert all((p/a).is_file() for a in links)
    for status,q,n in [('','',290),('BLOCK','',19),('BLOCK','XVII-',5),('BLOCK','XVII-02',1)]:
        t.select_option('#s',status)
        t.fill('#q',q)
        assert t.locator('tbody tr:visible').count()==n
        print(b.version,status,q,n,len(links),'links OK')
    b.close()
