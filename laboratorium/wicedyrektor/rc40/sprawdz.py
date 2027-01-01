"""Kontrola kluczowych obserwacji, w tym dwóch nieaktualnych oczekiwań."""
import csv,json,sys
from pathlib import Path
if not __debug__: raise RuntimeError('Uruchom bez -O')
root=Path(sys.argv[1] if len(sys.argv)>1 else 'wyniki')
def log(n): return (root/(n+'.log')).read_text()
def rows(n): return [json.loads(x) for x in log(n).splitlines() if x.startswith('{')]
def check(ok,what):
    if not ok: raise ValueError(what)
    print('OK',what)
states={'alarm':'1101 200 403','cofniecie':'0000 403 403','zmiana':'0000 403 200','zamkniety':'0010 200 403','kontrola':'0010 200 403'}
for n in ('restart','kopia'):
    data=list(csv.reader((root/(n+'.csv')).open()))[1:]
    check(len(data)==500 and all(int(r[0])==i and r[1]==list(states)[i%5] and ''.join(r[2:6])+' '+' '.join(r[6:])==states[r[1]] for i,r in enumerate(data)),n+' • 500 kont po identyfikatorze')
check(rows('bez')==[dict(phase=p,plans=500,protected=100,clear=400,chatOff=500) for p in ('restore','restart')],'500 planów i właściwe osoby pod ochroną')
for n in ['loop','direct']:
    rounds=rows(n)
    check([r['round'] for r in rounds]==list(range(6)),n+' • komplet rund')
    for i,r in enumerate(rounds):
        assert (r['runs'],r['metres'],r['badges'])==(1500,11749500,4500)
        assert not any(v for k,v in r['issues'].items() if k!='snapshot')
        if not i: continue
        assert (r['before'],r['oldDenied'],r['newAllowed'],r['plans'])==(1500,200,100,300)
        assert r['issues']['snapshot']==([0,500,1000,1500,2000][i-1] if n=='loop' else 0)
        if n=='direct': assert r['refilled']==0
    check(True,n+' • 5 powrotów bez różnic w dystansie i liczbie wpisów')
check('stage":"restore","plans":500,"runs":1500,"metres":7896000' in log('month147'),'miesiąc po przywróceniu')
check('5010' in log('month') and '5020' in log('month') and 'month.mjs:73' in log('month'),'zachowane historyczne niepowodzenie')
for n in ['lock','watch']:
    obs=[r for r in rows(n) if 'events' in r]
    check(len(obs)==(1 if n=='lock' else 3) and all((r['alarm'],len(r['events']))==((False,1) if r['mode']=='kontrola' else (True,0)) for r in obs),n+' • eksport')
check([len(r['afterFiveRetries']) for r in rows('clock') if 'afterFiveRetries' in r]==[1,2],'rozstrzygnięcie 02:10')
check('pass 31' in log('one') and 'fail 0' in log('one'),'testy One')
check([r['active'] for r in rows('safety')]==[True]*4+[False] and all(not r['closed'] for r in rows('safety')),'granica 30 dni')
codes=dict(line.split() for line in (root/'results').read_text().splitlines())
for n in ('rc36/run','rc36/lock','rc36/watch','rc38/month','rc38/sent','rc38/guard','rc38/expiry','rc38/boundary','rc39/loop','rc39/safety','rc39/clock','rc40/bez','rc40/month147','rc40/direct'):
    assert codes[n]==('1' if n in ('rc38/month','rc39/loop') else '0'),n
assert '2000 !== 0' in log('loop') and 'loop.mjs:109' in log('loop')
assert 'SIGKILL OK' in log('month147') and 'SIGKILL OK' in log('run')
assert [r['index'] for r in rows('direct')[1:]]==[2,1,0,1,0]
assert [r['counts'] for r in rows('clock') if 'kind' in r]==[{k:500} for k in ['ten sam']+4*['moze']+3*['inny']]
assert rows('guard')[0]['calendar']==[] and rows('guard')[0]['alarmAfter']
check(True,'kody wyjścia, przerwania procesów, oczekiwanie snapshot, zegar i ochrona')
