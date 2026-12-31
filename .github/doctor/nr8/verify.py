import csv,hashlib,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
a=Path(__file__).resolve().parent
def table(path):return list(csv.reader(path.open(encoding='utf-8-sig'),delimiter=';'))
prev=table(a.parent/'nr7/evidence/matrix.csv')
h,*rows=table(a/'matrix.csv')
assert __debug__ and len(rows)==len(set(r[0] for r in rows))==647
assert prev==[r[:-7] for r in [h,*rows][:len(prev)]]
for r in rows:
    assert len(r)==len(h) and r[-6]=='db5785954e252a2d7feb81374f271eba37c54613' and (a/r[-4]).is_file() and all(r[-7:-1])
assert table(a/'gaps.csv')==[h]+[r for r in rows if r[-7]!='PASS']
for l in (a/'SHA256SUMS').read_text().splitlines():
    digest,p=l.split('  ',1)
    assert hashlib.sha256((a/p).read_bytes()).hexdigest()==digest,p
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[1])
    p=b.new_page(offline=True)
    p.set_content((a/'index.html').read_text())
    for status in sorted(set(r[-7] for r in rows)):
        p.select_option('#s',status)
        n=p.locator('tbody tr:visible').count()
        assert n==sum(r[-7]==status for r in rows)
        print(status,n)
    p.select_option('#s','')
    p.fill('#q','XXIX-COLD')
    assert p.locator('tbody tr:visible').count()==1
    print('OK',b.version,'616 history rows unchanged, all evidence paths, checksums, filters and search')
    b.close()
