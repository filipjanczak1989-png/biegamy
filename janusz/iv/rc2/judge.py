"""Porównanie po ponownym odczycie. Brak dowodu nigdy nie daje PASS."""
import json,sys,csv
from pathlib import Path
from datetime import datetime,timezone
out=Path(sys.argv[1])
def check(n,a):
 if 'error' in a:raise ValueError(a['error'])
 if n==1:
  vals=[]
  for key in ['week','coach']:
   j=a[key]['jednostki'][0];w=j['wykonanie']
   vals.append([j['metry'],w['metry'],w['procent']['metry'],j['stan']])
  g=a['report']['okres']['grupy']['bieg']
  ok=all(v[:3]==[8000,5000,62.5] and v[3]!='wykonany' for v in vals)
  return ok and g['metry']==5000 and g['plan']['metry']==8000,vals
 if n==2:
  pred=lambda k:next(p for p in a[k]['prognozy'] if p['dystans']=='5 km')
  b,c=pred('before'),pred('after')
  if not b['od']:raise ValueError('brak podstawy')
  return b==c,[b,c]
 if n==3:
  t=a['after']['all'][0]['klasy']['zawody']['zyciowy']['setne']
  old=a['before']['rekordy'][1]['wyniki']
  s=a['after']['prognozy'][0]['zrodlo']['czas']
  return bool(old) and abs(t-s*100)<=50,[t,old,s]
 if n==4:
  b,c=[a[k]['prognozy'][1] for k in ('before','after')]
  if 'bieżnia' not in a['after']['all'][0]['klasy'] or not b['od']:raise ValueError('brak kontrastu')
  return not c['od'] or 'bieżni' in str(c).lower(),[b,c]
 if n==5:
  v=[[j['m'],any(r['nazwa']=='półmaraton' for r in j['all']),bool(j['rekordy'][2]['wyniki'])] for j in a['probes']]
  return v==[[21096,False,False],[21097,False,False],[21098,True,True]],v
 if n==6:
  r=a['entries'];w=a['week']
  v=sorted([x['utc'],x['metry'],x['czas']] for x in r)
  return v==[[1797829980000,6200,1950],[1797876780000,6200,1950]] and len({x['id'] for x in r})==2 and [w['treningi'],w['metry'],w['dni']]==[2,12400,1],[v,w]
 if n==7:
  t=a['text']
  return 'voice-msg' not in t and '<div' not in t and (a['audio']>0 or 'głosow' in t.lower()),[t,a['audio']]
 if n==8:
  b,c=[[x['metry'] for x in a[k]['jednostki']] for k in ['src','dest']]
  return sum(b)==13800 and sum(c)==15180 and len(c)==2,[b,c,sum(c)]
 if n==9:
  v=[a[k]['notatki'] for k in ('before','after','updated')]
  return v[0]==v[1] and all(len(x)==1 for x in v) and v[0][0]['id']==v[2][0]['id'] and v[1][0]['tekst']==a['calls'][0]['q']['tekst'] and v[2][0]['tekst']=='Próba 2. Zostały 3 odcinki.' and a['other']==403,[v,a['other']]
 if n==10:
  vals=[];ok=len(a['rows'])==8
  for k,dates in [('week',['12-21','12-14']),('month',['12-01','11-01']),('coach',['12-21','12-14'])]:
   for i,key in enumerate(('okres','poprzedni')):
    p=a[k][key];g=p['grupy']['bieg']
    lo='2026-'+dates[i];hi=lo[:8]+('16' if dates[i]=='12-14' else '23')
    rows=[r for r in a['rows'] if lo<=datetime.fromtimestamp(r['utc']/1000,timezone.utc).date().isoformat()<=hi]
    expected=[lo,hi,len(rows),sum(r['metry'] for r in rows),sum(r['czas'] for r in rows)]
    got=[p['od'],p['do'],g['ile'],g['metry'],g['czas']]
    vals.append([k,expected,got]);ok &= expected==got
  s=a['summary'][-1]
  return ok and [s['od'],s['metry'],s['treningi']]==['2026-12-21',15000,2],vals
rows=[]
for n in range(1,11):
 key=f'{n:02}'
 try:
  ok,v=check(n,json.loads((out/(key+'.json')).read_text()))
  status='PASS' if ok else 'BLOCK'
 except Exception as e:status,v='INCOMPLETE',str(e)
 rows.append(['RC2-'+key,status,v])
(out/'assessment.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
with (out/'verdict.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['case','status','proof'])
 for k,s,v in rows:print(k,s);w.writerow([k,s,json.dumps(v,ensure_ascii=False)])
sys.exit(2 if any(r[1]=='INCOMPLETE' for r in rows) else int(any(r[1]=='BLOCK' for r in rows)))
