"""Reject incomplete runs and print the paired outcome of each race."""
from pathlib import Path
import json,sys
logs=Path(__file__).resolve().parent/'logs'
def load(key,suite):
    rows=[json.loads(line) for line in (logs/f'{key}-{suite}.log').read_text().splitlines() if line.startswith('{')]
    m={(r['phase'],r['action']):r['ok'] for r in rows}
    if len(m)!=len(rows) or len(m)!={'http':11,'ui':27}[suite]:raise ValueError((key,suite,len(m)))
    return m
before,after=sys.argv[1:]
print('suite,phase,action,before,after')
failed=False
for suite in ['http','ui']:
    a,b=load(before,suite),load(after,suite)
    assert a.keys()==b.keys()
    for k in a:
        print(suite,*k,*['PASS' if v else 'FAIL' for v in (a[k],b[k])],sep=',')
        failed|=not b[k]
sys.exit(int(failed))
