"""Verify archived run and corrupt disposable copies. No server, no Internet."""
import tempfile,shutil,hashlib
from score import *
from playwright.sync_api import sync_playwright
assert __debug__
def rows(f):
    with f.open(encoding='utf-8-sig') as file:return list(csv.reader(file,delimiter=';'))
baseline=rows(D/'nr8/matrix.csv')
e=A/'before'
new=rows(e/'matrix.csv')
assert len(baseline)==648 and [r[:-7] for r in new[:648]]==baseline
assert len(new)==676 and len({r[0] for r in new})==676
assert all(r[-1]==BASE and len(r)==len(new[0]) for r in new[1:])
assert all(not r[-4] or r[-4].startswith('https://github.com/') or (e/r[-4]).is_file() for r in new[1:])
def verdict(path,key):return score(path)[1][key][0]
with tempfile.TemporaryDirectory() as t:
    temp=Path(t)/'lab'
    shutil.copytree(e,temp)
    assert score(temp)[1]==json.loads((e/'decision.json').read_text())['gates']
    for name,key in [('alarms.log','IX-normal'),('watches.json','IX-duplikat'),('transfer.log','IX-transfer'),('trust/deletion4.log','IX-street'),('urgency.log','IX-URG')]:
        p=temp/name
        assert verdict(temp,key)=='PASS'
        p.write_text('')
        assert verdict(temp,key)=='INCOMPLETE'
        shutil.copyfile(e/name,p)
        print(key,'empty → INCOMPLETE')
    p=temp/'urgency.log'
    p.write_text(p.read_text().replace(BASE,'1'*40,1))
    assert verdict(temp,'IX-URG')=='INCOMPLETE'
    print('wrong SHA → INCOMPLETE')
    p=temp/'first.log'
    original=p.read_text()
    good=(e/'urgency.log').read_text().splitlines()[0]
    good=json.loads(good[4:])['reply']
    obs=json.loads(original.splitlines()[0][4:])
    obs['reply']=good
    p.write_text('OBS '+json.dumps(obs))
    assert verdict(temp,'J17-01')=='PASS'
    obs['reply']='Jeśli to nie mija, dzwoń pod 112.'
    p.write_text('OBS '+json.dumps(obs))
    assert verdict(temp,'J17-01')=='BLOCK'
    print('first response template → PASS, delayed help → BLOCK')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(offline=True)
    p.set_content((e/'index.html').read_text())
    for k,n in collections.Counter(r[-7] for r in new[1:]).items():
        p.select_option('#s',k)
        assert p.locator('tbody tr:visible').count()==n
    p.select_option('#s','')
    p.fill('#q','J17-01')
    assert p.locator('tbody tr:visible').count()==1
    print('offline matrix',b.version,'647 preserved, 675 unique, links, filters OK')
    b.close()
