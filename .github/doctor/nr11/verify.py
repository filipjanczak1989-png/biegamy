from pathlib import Path
import json,csv,sys
from playwright.sync_api import sync_playwright
from verdict import semantic
A=Path(__file__).resolve().parent
def check(p):
    d=json.loads((p/'pakiet.json').read_text())
    t=d['data']
    assert __debug__ and t['historia']==list(csv.reader((A.parent/'nr10/evidence/matrix.csv').open(encoding='utf-8-sig'),delimiter=';'))
    assert len(t['spec'])==207 and len(t['migracja'])==31
    for key,rows in t.items():
        assert rows==list(csv.reader((p/(key+'.csv')).open(encoding='utf-8-sig'),delimiter=';'))
    for g in t['bramki'][1:]:
        assert g[-1]==d['product'] and (p/g[-2]).is_file()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for w in (390,1366):
            page=b.new_page(viewport=dict(width=w,height=810))
            page.route('**/*',lambda r:r.abort())
            page.set_content((p/'index.html').read_text())
            for key,rows in t.items():
                page.evaluate('k=>show(k)',key)
                assert page.locator('tbody tr').count()==len(rows)-1
            page.get_by_text('Bramki XI',exact=True).click()
            page.fill('#q','XXXIX-01')
            assert page.locator('tbody tr').count()==1
            print('Offline OK',b.version,w)
        b.close()
    for k,a,c in [('loop','115020','115021'),('loop','"oldDenied":2','"oldDenied":1'),('loop','"refilled":10','"refilled":0'),('safety','"closed":false','"closed":true'),('ui','drugi telefon może je świadomie wyjaśnić','brak')]:
        s=(A/'evidence/first'/(k+'.log')).read_text()
        assert semantic(k,s) and not semantic(k,s.replace(a,c,1))
    print('5/5 kontrolowanych uszkodzeń, 0/5 fałszywych alarmów w parach, 3 różne kontrole')
if __name__=='__main__':check(Path(sys.argv[1]).resolve())
