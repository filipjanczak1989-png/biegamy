import csv,json
from collections import Counter
from pathlib import Path
with open('war.csv') as f: rows=list(csv.DictReader(f))
assert [int(r['id']) for r in rows]==list(range(500))
assert list(Counter(r['coach'] for r in rows).values())==[50]*10
expect={'threeSessions':([200,409,409],1),'threePlusOwn':([200]*4,4),'restAndOwn':([200]*2,2),'painAndPlan':([200]*2,1),'editAndRetry':([200,200,409],1)}
assert Counter(r['group'] for r in rows)=={k:100 for k in expect}
for r in rows:
 status,n=expect[r['group']]
 assert sorted(map(int,r['status'].split('|')))==status
 assert len(r['athlete'].split('|'))==n
 if r['group']=='restAndOwn':assert r['states']=='odpoczynek|zaplanowany'
 if r['group']=='editAndRetry':assert r['lastRepeat']=='true'
 if r['group']=='threePlusOwn':assert sum(int(j.split('/')[-1]) for j in r['athlete'].split('|'))==32000
c=json.loads(Path('cases.json').read_text())
for k in ['restFirst','runFirst']:
 assert c[k]['status']==[200,200] and c[k]['conflicts']==[dict(dzien='2026-07-06',rodzaj='wolne',wpisy=[0,1])] and len(c[k]['week'])==2
for k in ['coachOnly','athleteOnly']:assert c[k]['status']==[200,409]
assert c['transfer']==dict(other=403,first=200,stale=401,noConsent=403,sub=200,staleSub=401,returnNoConsent=403,back=dict(active=[],past=[9000]),revoked=401,relogin=403,end=dict(active=[],past=[9000]))
for file in ['war','cases','edge']:assert 'fail 0' in Path(file+'.log').read_text()
print('RC XXXIII OK')
