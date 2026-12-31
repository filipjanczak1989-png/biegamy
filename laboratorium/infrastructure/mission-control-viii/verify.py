"""Verify independent AFTER against the pinned RC37 files, without rewriting either input."""
from pathlib import Path
import csv, hashlib, sys
out,rc=map(Path,sys.argv[1:])
def check(ok):
    if not ok:
        raise ValueError("unexpected evidence")
for line in (rc/'SHA256SUMS').read_text().splitlines():
    digest,name=line.split()
    check(hashlib.sha256((rc/name).read_bytes()).hexdigest()==digest)
def rows(path):
    with path.open() as f:
        return list(csv.DictReader(f))
for name,source in [('shortened','source'),('grantFirst','reference'),('closeFirst','reference')]:
    restored=rows(out/(name+'.csv'))
    check(len(restored)==500 and restored==rows(rc/(source+'.csv')))
    print(name,len(restored),'identical')
def affected(path):
    return [int(r['km']) for r in rows(path) if r['group']=='kontrola']
check(affected(rc/'after.csv')==[6200]*100)
check(affected(out/'shortened.csv')==[2300]*100)
for log in ('watch','existing'):
    text=(out/(log+'.log')).read_text()
    check('pass 7' in text and 'fail 0' in text and text.count('RESULT ')==7)
batch=(out/'batch.log').read_text()
check(batch.count(' VERIFIED_OFFLINE')==3 and batch.count(' HOLD ')==9 and 'fail 0' in batch)
print('RC37 unchanged. 100/100 corrected. 14 watch tests. 9 HOLD controls.')
