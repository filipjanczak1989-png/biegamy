"""Jeden eksport OCI CLI/API, jedna seria. Nie ujawnia wymiarów i OCID."""
import argparse,json,math,sys
from datetime import datetime,timezone
def ts(s):
    d=datetime.fromisoformat(s)
    if d.tzinfo is None or d.microsecond:raise ValueError()
    return int(d.timestamp())
def stamp(n):return datetime.fromtimestamp(n,timezone.utc).isoformat()
def series(doc,start,end,step):
    if isinstance(doc,dict):doc=doc['data']
    if len(doc)!=1 or start>=end or (end-start)%step or (end-start)//step>100000:raise ValueError()
    s=doc[0]
    points=s.get('aggregated-datapoints',s.get('aggregatedDatapoints',[]))
    table={}
    for p in points:
        t=ts(p['timestamp'])
        if not start<=t<end:continue
        v=p['value']
        if t in table or (t-start)%step or type(v) not in (float,int) or not math.isfinite(v) or v<0:raise ValueError()
        table[t]=v
    gaps=[]
    for t in range(start,end,step):
        if t not in table:
            if not gaps or gaps[-1][1]!=t:gaps.append([t,t+step])
            else:gaps[-1][1]+=step
    a=sorted(table.values())
    result=dict(n=len(a),expected=(end-start)//step,step=step,gaps=[[stamp(t),stamp(u)] for t,u in gaps])
    if a:result.update(min=a[0],max=a[-1],p95=a[math.ceil(.95*len(a))-1],total=sum(a))
    return result
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('file')
    p.add_argument('start')
    p.add_argument('end')
    p.add_argument('step',type=int,choices=[60,300,3600])
    a=p.parse_args()
    try:
        with open(a.file) as f:r=series(json.load(f),ts(a.start),ts(a.end),a.step)
    except (ValueError,TypeError,IndexError,KeyError,AttributeError,OSError,OverflowError):
        sys.exit('BLOCK • sprawdź format, jedną serię, duplikaty, strefę i krok')
    print(json.dumps(r))
    sys.exit(2 if r['gaps'] else 0)
