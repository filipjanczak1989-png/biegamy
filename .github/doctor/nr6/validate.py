"""Consistency checks on copies of successful observations. No requests."""
import json,sys,copy
from pathlib import Path
from references import P,M,R27,BASE
def evidence(path):return [json.loads(l[4:]) for l in path.read_text().splitlines() if l.startswith('OBS ')]
def alerts(d,sha):
    flags=set()
    if d['product']!=sha:flags.add('SHA')
    if d['inputs']!=[M,R27]:flags.add('pochodzenie')
    if d['overlay']:flags.add('nakładka')
    if not d['exit'] or d['skip']:flags.add('niepełne')
    for case,z in d['out'].items():
        b,a=z['before'],z['after']
        if b['count']!=0 or not b['error']:flags.add('potwierdzenie')
        if a['error'] or a['count']!=2 or len(a['rows'])!=2:flags.add('liczba')
        if len(set(r[0] for r in a['rows']))!=2:flags.add('duplikat')
        if not b['other'] or not a['other']:flags.add('obcy')
        if sorted([r[1:] for r in a['rows']])!=[['2026-01-06T00:00:00','- Bieg 5km'],['2026-01-07T00:00:00','- Bieg 7km']]:flags.add('treść')
    if sorted(d['out'])!=['lost','partial','phantom']:flags.add('brak próby')
    if sorted(r['first'] for r in d['race'])!=['phone','watch']:flags.add('kolejność')
    for r in d['race']:
        m=42195 if r['first']=='watch' else 42192
        if r['metry']!=m or r['coach']!=m:flags.add('metry')
        if bool(r['http'])!=(m==42195) or r['marathon']!=(m==42195):flags.add('próg')
        if r['http'] and r['http']!=[dict(skad='dziennik',czas=11242,dzien='2026-09-27',metry=42195)]:flags.add('źródło')
    y=d['year']
    if y['after']['rows'][0][:6]!=['i1001',7411,2640,2580,1767221700000,'Europe/Warsaw']:flags.add('korekta')
    if 'poprawka człowieka' not in y['after']['warn']:flags.add('ostrzeżenie')
    return flags
def baseline(folder,sha):
    r=json.loads((folder/'decision.json').read_text())
    assert r['product']==sha and len(r['cases'])==17
    pins=json.loads((Path(__file__).parent/'evidence/replay6/decision.json').read_text())['inputs']
    assert pins==r['inputs'] and all(any(k.startswith(rev+'/') for k in pins) for rev in (M,R27))
    for f,n in [('outbound',5),('inbound',7)]:
        raw=(folder/(f+'.log')).read_text()
        assert len(evidence(folder/(f+'.log')))==n and len({x['id'] for x in evidence(folder/(f+'.log'))})==n
        assert all(raw.count('ℹ '+key+' '+str(total)+'\n')==1 for key,total in [('tests',n),('skipped',0),('cancelled',0),('todo',0)])
    assert r['cases']['inbound/year']=='PASS'
    assert all(r['cases']['outbound/'+k]=='PASS' for k in ('phantom','partial','lost'))
    out={x['id']:x for x in evidence(folder/'outbound.log') if x['id'] in ['phantom','partial','lost']}
    year,=[x for x in evidence(folder/'inbound.log') if x['id']=='year']
    return dict(product=sha,inputs=[M,R27],exit=True,skip=False,overlay=False,out=out,race=json.loads((folder/'marathon.json').read_text()),year=year)
def main(folder,sha):
    base=baseline(folder,sha)
    assert not alerts(base,sha)
    mutations=[
    ('SHA',lambda x:x.update(product=BASE)),('pochodzenie',lambda x:x['inputs'].pop()),
    ('nakładka',lambda x:x.update(overlay=True)),('niepełne',lambda x:x.update(skip=True)),
    ('niepełne',lambda x:x.update(exit=False)),('brak próby',lambda x:x['out'].pop('lost')),
    ('potwierdzenie',lambda x:x['out']['phantom']['before'].update(count=2,error=False)),
    ('liczba',lambda x:x['out']['lost']['after'].update(count=1)),
    ('duplikat',lambda x:x['out']['lost']['after']['rows'][1].__setitem__(0,x['out']['lost']['after']['rows'][0][0])),
    ('obcy',lambda x:x['out']['partial']['after'].update(other=False)),
    ('treść',lambda x:x['out']['phantom']['after']['rows'][0].__setitem__(2,'- Bieg 19km')),
    ('treść',lambda x:x['out']['partial']['after']['rows'][1].__setitem__(1,'2026-01-08T00:00:00')),
    ('kolejność',lambda x:x['race'].pop()),('metry',lambda x:x['race'][0].update(coach=42194)),
    ('próg',lambda x:x['race'][1].update(marathon=True)),
    ('źródło',lambda x:x['race'][0]['http'][0].update(skad='zawody')),
    ('korekta',lambda x:x['year']['after']['rows'][0].__setitem__(1,8100)),
    ('korekta',lambda x:x['year']['after']['rows'][0].__setitem__(4,1767222000000)),
    ('ostrzeżenie',lambda x:x['year']['after'].update(warn=[]))]
    tp=fp=0
    for name,fn in mutations:
        x=copy.deepcopy(base)
        fn(x)
        assert base!=x
        seen=alerts(x,sha)
        print(name,sorted(seen))
        tp+=seen=={name}
    for i in range(16):
        x=copy.deepcopy(base)
        for j,k in enumerate(['lost','partial','phantom']):
            if i&(1<<j):x['out'][k]['after']['rows'].reverse()
        if i&8:x['race'].reverse()
        fp+=bool(alerts(x,sha))
    print('TP',tp,'/',len(mutations),'FP',fp,'/16')
    assert tp==len(mutations) and not fp
if __name__=='__main__':main(Path(sys.argv[1]),sys.argv[2])
