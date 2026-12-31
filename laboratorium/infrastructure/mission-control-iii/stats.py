import json, csv, sys, math
data=json.load(open(sys.argv[1]))
out=csv.writer(sys.stdout)
out.writerow(['limit','metric','n','p50','p95','p99','max'])
for cap in (0,1,2,3,5,10):
    rows=[r for r in data if r['limit']==cap]
    for key in ('messages','pain','training','calendar','wait','service','total','cpu','rss'):
        values=sorted(x for r in rows for x in (r[key] if isinstance(r[key],list) else [r[key]]))
        if values:
            out.writerow([cap,key,len(values)]+[round(values[math.ceil(q*len(values))-1],1) for q in (.5,.95,.99,1)])
