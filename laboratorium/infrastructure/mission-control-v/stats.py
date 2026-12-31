"""Linux x86_64, 100 ticks per second. Nearest rank. Five rotated waves."""
import csv,sys,json,math
from pathlib import Path
w=csv.writer(sys.stdout)
w.writerow('history requested metric n p50 p95 p99 max'.split())
for h in sys.argv[1:]:
    rows=json.load(open(h))
    assert len(rows)==25
    for requests in (0,1,2,5,10):
        chosen=[r for r in rows if r['n']==requests]
        assert len(chosen)==5
        for r in chosen:
            assert len(r['pain'])==30 and len(r['reports'])==requests
            r['cpu_ms']=r['cpuTicks']*10
        for metric in ('pain','reports','elapsed','cpu_ms','peak','bytes'):
            vals=sorted(x for r in chosen for x in (r[metric] if isinstance(r[metric],list) else [r[metric]]))
            if vals:w.writerow([Path(h).stem,requests,metric,len(vals)]+[round(vals[math.ceil(q*len(vals))-1],2) for q in (.5,.95,.99,1)])
