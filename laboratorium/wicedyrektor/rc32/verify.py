import csv,json
from pathlib import Path
load=lambda f:json.loads(Path(f+'.json').read_text())
cup=load('cup')
checks=load('checks')
teams=load('teams')
with open('field.csv') as f:
 rows=list(csv.DictReader(f))
assert len(rows)==500
m=[10000]+[20000 if i in (1,50) else 5000+i%50 for i in range(1,500)]
assert [int(r['metres']) for r in rows]==m
assert len(cup)==8
for i,r in enumerate(cup):
 m[0]=[10000,20010,30000,30000,26010,20010,10000,10000][i]
 assert min(30000,sum(r['distances']))==r['credit']==m[0]
 assert r['club']==sum(m) and r['people']==500
 assert r['place']==1+sum(x>m[0] for x in m)
 assert r['rivals']==1+sum(x>20000 for x in m)
 assert r['teams']==[sum(m[j:j+50]) for j in range(0,500,50)]
assert len(checks)==25
for r in checks:
 separate=r['choice']=='osobny' and r['stage'] in ('decision','resyncRestart')
 assert r['credit']==(30000 if separate else 10000)
 assert len(r['distances'])==(3 if separate else 1)
 assert r['pending']==(2 if r['stage']=='import' else 0)
 assert dict(r['records'])['10 km']==1
 assert ('20km_tydzien' in r['badges'])==separate
snap=teams['snapshots']
assert len(snap)==12
for i,r in enumerate(snap):
 assert sum(r['totals'])==r['total']
 assert r['total']==(cup[i]['club'] if i<8 else cup[2 if i%2 else 0]['club'])
assert snap[-2]['totals'][:3]==[256224,266225,266225]
assert snap[-1]['totals'][:3]==[276224,266225,266225]
assert teams['last']['metry']==14000 and teams['closed']['stan']=='archiwum'
print('RC XXXII OK')
