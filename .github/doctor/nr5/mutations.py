"""Porównanie zapisu z niezależnym kontraktem po restarcie."""
import json,sys,copy,itertools
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
def alarms(d):
    result=[]
    if sorted(d['team'])!=['ania','ela']:result.append('skład')
    if len(d['rows'])>1:result.append('duplikat')
    if d['receipt']!=200 or not d['rows']:result.append('potwierdzenie')
    for r in d['rows']:
        local=datetime.fromtimestamp(r['utc']/1000,ZoneInfo('Europe/Warsaw'))
        if local.isoformat()!='2026-12-23T00:15:00+01:00':result.append('data')
        if (r['metry'],r['czas'])!=(4257,1299):result.append('dystans/czas')
    if (d['denied'],d['allowed'])!=(403,200):result.append('zgoda')
    return result
def check(source):
    base,=[json.loads(line) for line in Path(source).read_text().splitlines() if line.startswith('{')]
    assert not alarms(base)
    attacks={'skład':lambda d:d['team'].pop(),'duplikat':lambda d:d['rows'].append(d['rows'][0].copy()),
             'data':lambda d:d['rows'][0].update(utc=d['rows'][0]['utc']-3600000),
             'potwierdzenie':lambda d:d.update(rows=[]),'dystans/czas':lambda d:d['rows'][0].update(metry=4258),
             'zgoda':lambda d:d.update(denied=200)}
    tp=fp=0
    for name,attack in attacks.items():
        d=copy.deepcopy(base)
        attack(d)
        print(name,d,alarms(d))
        tp+=alarms(d)==[name]
    for order,keys in itertools.product([1,-1],[True,False]):
        d=json.loads(json.dumps(base,sort_keys=keys))
        d['team']=d['team'][::order]
        print('kontrola',d,alarms(d))
        fp+=bool(alarms(d))
    print('TP',tp,'/6 FP',fp,'/4')
    assert tp==6 and fp==0
if __name__=='__main__':check(sys.argv[1])
