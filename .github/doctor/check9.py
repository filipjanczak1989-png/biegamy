"""Kontrola dostawy bez dostępu do GitHuba i usług aplikacji."""
from pathlib import Path
import csv,json,os
from playwright.sync_api import sync_playwright
d=Path(__file__).resolve().parent/'nlb142'
with open(d/'funkcje.csv',encoding='utf-8-sig') as f:
    rows=list(csv.reader(f,delimiter=';'))[1:]
assert len(rows)==len(set(x[0] for x in rows))==285
assert sorted(int(x[7]) for x in rows if x[7])==list(range(1,31))
assert all(len(x)==10 for x in rows)
assert all(not x[0].startswith(('=','+','-','@')) for x in rows)
run=json.loads((d/'run/doctor.json').read_text())
assert len(run['steps'])==13 and run['status']=='BLOCK'
assert all(x['status'] in ['PASS','BLOCK'] for x in run['steps'].values())
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    p=b.new_page(viewport=dict(width=390,height=844),offline=True)
    p.set_content((d/'index.html').read_text())
    assert p.locator('tbody tr:visible').count()==285
    p.fill('#q','XIV-')
    assert p.locator('tbody tr:visible').count()==17
    assert p.locator('a[href="RC14.md"]').count()==1
    p.click('#reset')
    p.check('#top')
    assert p.locator('tbody tr:visible').count()==30
    p.fill('#q','VI-02')
    assert p.locator('tbody tr:visible').count()==1
    p.click('#reset')
    p.select_option('#s','brak')
    assert p.locator('tbody tr:visible').count()==45
    assert all((d/h).is_file() for h in p.locator('a').evaluate_all("aa=>aa.map(x=>x.getAttribute('href'))"))
    print(b.version,'285 ID, 17 RC XIV, TOP 30, VI-02, reset, 45 wierszy brak, odnośniki OK')
    b.close()
