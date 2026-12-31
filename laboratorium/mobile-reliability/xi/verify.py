from pathlib import Path
import csv,json,sys
def read(n):return Path('logs',n).read_text().splitlines()
def obs(n,p='OBS '):return [json.loads(l[len(p):]) for l in read(n+'.log') if l.startswith(p)]
def rows(n):return list(map(json.loads,read(n+'.jsonl')))
issues=[]
for name,num in [('mobile',31),('outbound',10),('inbound',19),('calendar',11),('journey',1),('coach',1),('replay',8),('impact',5),('j17',4),('qa',5),('choice-qa',2)]:
 assert 'ℹ pass '+str(num) in read(name+'.log'),name
for r in obs('calendar'):
 x=r['end']
 if r['id'] in ['distance','hour','zone','move','both','remove','bothDelete']:
  assert x['error'] and x['count']==0,r['id']
 if r['id'] in ['fakeCancel','cancel','lostCancel']:assert not x['remote'] and not x['count']
assert len(obs('qa','PAIR '))==55
if not obs('choice-qa','CHOICE '):issues.append('03: brak pytania po 62 min')
for r in obs('choice-qa','CHOICE '):
 if 'równo' in r['hint']:issues.append('03: zaokrąglony czas opisany jako dokładny')
 if 409 in r['calls']:issues.append('03: ponowienie wymaga odczytu stanu zamiast sukcesu')
fit=obs('fit')
assert [r['id'] for r in fit]==[f'F{i:02}' for i in range(21)]
fix={a['id']:a for a in obs('replay')}
with open('FIT.csv','w') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['id','case','offered','http','meters','after_correction_retry','preview'])
 for i,r in enumerate(fit):
  ok=i in (0,7,12,15,16,17,18,20)
  assert r['saved']==([3000] if ok else []) and r['offered']==ok
  if ok:
   assert fix[r['id']]['after']['meters']==[3041] and r['http']==200
  w.writerow([r['id'],r['label'],ok,r.get('http'),r['saved'],3041 if ok else '',r['preview'].replace('\n',' ')])
for r in obs('impact'):
 if r['id'] in ['F16','F20'] and dict(r['records']).get('5 km'):issues.append(r['id']+' w rekordach')
print('J17, odzyskanie, kontrola danych i asercje techniczne zakończone')
if '--voice' in sys.argv:
 for f,num in [('extra',5),('wake',3),('lifecycle',6),('posthistory',2),('memory',2),('paused-hibernate',1),('paused-modelHibernate',1)]:
  a=rows(f);assert len(a)==num
  for x in a:
   if x['case']=='positive':
    assert x['calls']==1 and x['next'] and x['hist'] and x['x']['spoken']==1
    continue
   if f=='memory':assert not (x['post']['peerAPI'] or x['post']['peerDOM'])
   assert not any([x['x']['spoken'],x['x']['mic'],x['peerMic'],x['peerTTS'],x['next'],x.get('historyAfterProbe')]),x['case']
   if x['booked']:issues.append('nierozliczona rezerwa')
   if x['hist']:issues.append('przejściowa historia po luce zegara')
 assert len(rows('late'))==40 and all(not (x['mic'] or x['lateTTS'] or x['lateText']) for x in rows('late'))
print('Wymaga decyzji:',sorted(set(issues)))
sys.exit(bool(issues))
