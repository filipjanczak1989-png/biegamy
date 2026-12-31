"""Offline publication gate. No production service."""
import json,sys,hashlib
from pathlib import Path
from report import A,D,csvin,read,summary,status
def check(out):
    doc=read(out/'decision.json')
    run=read(out/'run.json')
    assert __debug__ and run['finished'] and doc['product']==run['product']==run['pin']['nomination']['sha']
    old=csvin(D/'nr9/before/matrix.csv')
    new=csvin(out/'matrix.csv')
    assert len(new)==len(old)==676 and all(n[:43]==o for o,n in zip(old,new,strict=True))
    for r in new[1:]:
        assert len(r)==52 and r[44]==doc['product']
        if r[43]!='NOT TESTED':assert r[45] and (out/r[45]).is_file() and (out/r[45]).resolve().is_relative_to(out)
        if r[43]=='PASS':assert (out/r[45]).stat().st_size>0 and 'nr8/' not in r[45]
    for k in ('node','sub'):
        assert summary((out/(k+'.log')).read_text())==doc['node'][k] and doc['node'][k]
    for folder in ('nr8','nr9'):
        for line in (D/folder/'SHA256SUMS').read_text().splitlines():
            digest,name=line.split('  ',1)
            assert hashlib.sha256((D/folder/name).read_bytes()).hexdigest()==digest
    assert len(csvin(out/'modules.csv'))==doc['modules']+1
    assert len(csvin(out/'routes.csv'))==44
    assert status('✔ a (2ms)\n','a')=='PASS'
    assert status('✔ a (2ms)\n✖ a (3ms)\n','a')=='INCOMPLETE'
    assert status('✔ ab (2ms)\n','a')=='INCOMPLETE'
    assert not summary('✔ a (2ms)\nℹ tests 1\n')
    print('675/675 · oryginalne kolumny zgodne · archiwa VIII i IX oraz dowody X sprawdzone')
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for w in (390,1366):
            p=b.new_page(viewport=dict(width=w,height=820))
            p.route('**/*',lambda r:r.abort())
            p.set_content((out/'index.html').read_text())
            def count(n):assert p.locator('tbody tr').count()==n
            count(675)
            p.check('#lag');count(633)
            p.uncheck('#lag')
            key=next(iter(doc['total']));p.select_option('#s',key);count(doc['total'][key])
            p.select_option('#s','')
            p.fill('#q','J17-01');count(1)
            for i,k in [(1,'modules'),(2,'spec')]:
                p.locator('nav button').nth(i).click();count(doc[k])
            print('Chromium',b.version,w,'filtry panelu OK')
        b.close()
if __name__=='__main__':check(Path(sys.argv[1]).resolve())
