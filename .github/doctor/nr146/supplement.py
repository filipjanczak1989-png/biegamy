"""Rebuild supplement from archived first replay, never replace frozen BEFORE."""
from pathlib import Path
import json
import rc19,matrix
A=Path(__file__).resolve().parent
X=A/'xix'
first=X/'first'
files=rc19.package()
for p in first.glob('*.json'):
    if p.name!='report.json':rc19.need(p.read_bytes()==files[p.name],p.name)
rc19.need(len([f for f in files if f.endswith('.json')])==24,'JSON')
codes={k:int(k!='warsztat') for k in rc19.NAMES}
r=rc19.assess(first,codes,rc19.BASE)
for k in codes:
    rc19.need(rc19.parse(k,files[k+'.log'].decode(),codes[k])==r['failed'][k],k)
(first/'report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
base=json.loads((A/'before/results.json').read_text())
base['checks'].update(r['checks'])
matrix.build(X,base)
