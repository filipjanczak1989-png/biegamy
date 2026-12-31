from pathlib import Path
import json,csv
def rows(f):
 return [json.loads(l) for l in Path(f).read_text().splitlines()]
def obs(f):
 return [json.loads(l[4:]) for l in Path(f).read_text().splitlines() if l.startswith('OBS ')]
with open('matrix.csv','w') as stream:
 w=csv.writer(stream,lineterminator='\n')
 w.writerow('variant case tabs calls reserve_before reserve_peak balance history next tts mic peer_tts peer_mic outcome'.split())
 for label in ('original','joint','package','extended-core','extended-package','wake-core','wake-package'):
  items=rows('logs/'+label+'.jsonl')
  assert len({x['case'] for x in items})==len(items)==(8 if label.startswith('extended') else 3 if label.startswith('wake') else 18)
  if '-' not in label:
   old=rows('../viii/logs/'+{'original':'original','joint':'joint-vi','package':'stock-vi'}[label]+'.jsonl')
   assert [x['case'] for x in old]==[x['case'] for x in items]
   print(label,len(items),'before canceled calls',sum(x['calls'] for x in old[1:]),'after',sum(x['calls'] for x in items[1:]))
  for x in items:
   k=x['case'];t=x['x'] or {};pre=x.get('pre',{})
   peak=max([0,pre.get('reserved',0),*x['peak']])
   calls=x['calls']+int(k=='modelRestart')*pre.get('calls',0)
   good=k=='positive'
   ok=(calls==int(good or k.startswith('model')) and bool(peak)==bool(calls) and x['hist']==good and x['next'] is good and not x['memory'] and not x['peerTTS'] and not x['peerMic'] and not t.get('mic') and t.get('spoken',0)==int(good) and (good or not t.get('reply')) and (not x['booked'] or k=='modelRestart'))
   if k.startswith('model'):assert pre['calls']==1 and pre['reserved']>0
   status='CHECK' if not ok else 'RESERVE' if x['booked'] else 'PASS'
   if status!='PASS':print(label,k,status)
   w.writerow([label,k,x['n'],calls,pre.get('reserved'),peak,x['booked'],x['hist'],x['next'],t.get('spoken'),t.get('mic'),x['peerTTS'],x['peerMic'],status])
j=obs('logs/j17.log')
assert len(j)==4
for a in j:
 assert a['newSession'] and a['response']['pilne'] and a['first']==a['final']
 print('fault sent http flag external',*[a[k] for k in ('fault','sent','http','flag','final')])
fit=obs('logs/fit.log')
assert [x['id'] for x in fit]==['F16','F20']*2
for x,gps in zip(fit,[0,6]):
 assert f'po śladzie {gps} km, według licznika 3 km' in x['preview'] and x['saved']==[3000]
for x in fit[2:]:
 assert x['after']==x['fixed'] and x['after']['meters']==[3041] and x['after']['month']==3041 and x['after']['week']==[3041]
