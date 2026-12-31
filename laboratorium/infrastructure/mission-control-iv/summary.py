import csv,json,math,sys
data=json.load(open(sys.argv[1]))
assert len(data)==16
w=csv.writer(sys.stdout)
w.writerow('mode metric n p50 p95 p99 max'.split())
for mode in ('control','open','fifo','gap'):
    rows=[r for r in data if r['mode']==mode]
    assert len(rows)==4
    for r in rows:
        c=r['copy']
        for k in ('cpu','rss','bytes','copy_ms'):
            r['backup_'+k]=c[k]
        for k,v in c['io'].items():
            r['backup_'+k]=v
        for key in ('alarm','pain','calendar','message','plan','sync','report'):
            assert len(r.get(key,[]))==dict(sync=4,report=0 if mode=='control' else 10).get(key,12)
    for k in rows[0]:
        if k in ('mode','round','copy'):continue
        v=sorted(n for r in rows for n in (r[k] if isinstance(r[k],list) else [r[k]]))
        w.writerow([mode,k,len(v)]+[round(v[math.ceil(q*len(v))-1],2) for q in (.5,.95,.99,1)])
