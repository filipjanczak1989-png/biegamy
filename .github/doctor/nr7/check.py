from playwright.sync_api import sync_playwright
from pathlib import Path
import csv,collections
e=Path(__file__).resolve().parent/'evidence'
with (e/'matrix.csv').open(encoding='utf-8-sig') as f:header,*rows=csv.reader(f,delimiter=';')
with (e.parents[1]/'nr6/evidence/matrix.csv').open(encoding='utf-8-sig') as f:old,*before=csv.reader(f,delimiter=';')
assert [r[:len(old)] for r in rows[:len(before)]]==before
print('BEFORE',len(before))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(offline=True)
    p.set_content((e/'index.html').read_text())
    for status,count in collections.Counter(r[-7] for r in rows).items():
        p.select_option('#s',status)
        print(status,p.inner_text('#n'))
        assert p.locator('tbody tr:visible').count()==count
    p.select_option('#s','BLOCK')
    p.fill('#q','XXXIV-01')
    assert p.locator('tbody tr:visible').count()==1
    print('XXXIV-01',p.inner_text('#n'),b.version)
    b.close()
