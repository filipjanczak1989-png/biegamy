import csv,json,sys
from pathlib import Path
out={}
for r in csv.DictReader(open(sys.argv[1])):
    if r['reader']=='0':continue
    k=','.join(r[f] for f in ('users','minutes','variant','month'))
    if r['cache']=='0':
        out[k]=[float(r[f]) for f in ('infraUSD','computeUSD','diskUSD','backupUSD','transferUSD','calls','chatUSD')]
    else:
        out[k].extend(float(r[f]) for f in ('chatUSD','readerUSD','readerHighUSD'))
assert len(out)==180 and all(len(v)==10 for v in out.values())
print(Path(__file__).with_name('calc.html').read_text().replace('DATASET',json.dumps(out)))
