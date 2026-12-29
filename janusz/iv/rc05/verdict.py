"""Porównanie po zamknięciu baz. Przerwanie nie jest zielonym wynikiem."""
import sys,json,csv,re
from pathlib import Path
from collections import Counter
out=Path(sys.argv[1])
rows=[]
def read(f):return json.loads((out/(f+'.json')).read_text())
def record(key,test,detail,path,origin='WD'):
 rows.append([key,origin,('PASS' if test else 'FAIL') if isinstance(test,bool) else test,detail,path])
def suite(fn):
 try:fn()
 except (KeyError,ValueError,TypeError,IndexError,OSError,StopIteration) as e:
  record(fn.__name__,'INCOMPLETE',str(e),'*.log')
@suite
def state():
 start=read('state3/selected')['dom']
 if not start['selected'] or start['filter']!='Tempo' or start['scroll']<100:raise ValueError('brak stanu wyjściowego')
 for event in ('wake','reload'):
  now=read('state3/'+event)['dom']
  for field in ('screen','scroll','filter','selected'):
   a,b=start[field],now[field]
   record(event+'-'+field,abs(a-b)<10 if field=='scroll' else a==b,str(a)+' → '+str(b),'state3/'+event+'.json')
@suite
def standalone():
 a,b,c=[read('app2/'+n) for n in ('before','after','account')]
 if not (a['app'] and b['app'] and c['app'] and a['selected']==1 and a['filter']==['Tempo']):raise ValueError('brak dowodu PWA')
 for field in ['scroll','filter','selected']:
  record('PWA-'+field,a[field]==c[field],str(a[field])+' → '+str(c[field]),'app2/account.json')
 record('PWA-screen','Dziennik treningów' in c['text'],'Po ponownym wejściu na konto','app2/account.png')
@suite
def post():
 text,top,end,hit=read('state3/social')['post']
 record('social',bool(text and top>=0 and end<=800 and hit),f'{text} y={top}…{end}','state3/social.png')
@suite
def form():
 for stage,names in [('open',['Dodaj aktywność','Zamknij','Sprawdź bieg']),('preview',['Zamknij','Zapisz bieg ręczny'])]:
  for n in names:
   el=next(e for e in read('form3/'+stage)['dom']['controls'] if e['name']==n)
   record(stage+'-'+n,el['y']>=0 and el['bottom']<=584 and el['center'] and el['end'],f"y={el['y']:.2f}…{el['bottom']:.2f}",'form3/'+stage+'.png')
 a,b=read('form3/after'),read('form3/reload')
 record('meters',a==b and len(a)==1 and (a[0]['metry'],a[0]['czas'],a[0]['rodzaj'])==(7313,2597,'Start'),str(a),'form3/reload.json')
 for k in ('preview','return','history'):
  s=read('form3/'+k)['text']
  record('round-'+k,('7,31 km' in s or '7,313 km' in s) and '43:17' in s,'7313 m, prezentacja do 0,01 km','form3/'+k+'.png')
@suite
def parity():
 old=read('legacy2/legacy');new=read('pace/intervals')
 txt=new['text'].lower()
 for label,pat in [('tempo wejściowe',r'placeholder="5:|data-pole="tempo'),('odcinki',r'odcinek|odcinki|międzyczas|okrążenie'),('kalorie',r'kalorie|kcal'),('komentarz',r'komentarz'),('załącznik',r'załącznik|dodaj zdjęcie'),('samopoczucie',r'samopoczucie'),('tętno','tętno'),('przewyższenie','przewyższenie')]:
  match=re.search(pat,txt+' '+str(new['inputs']))
  record('parity-'+label,'INCOMPLETE' if match else 'FAIL','Dostęp do pola w formularzu przed zapisem','pace/intervals.json')
 record('casual','INCOMPLETE' if re.search('treningowo|na maksa|luźny start',read('form3/fields')['text'].lower()) else 'FAIL','Start jako lekki wysiłek','form3/fields.json')
 record('legacy-rollover',old['checks'][0][1][2]=='5:00',str(old['checks'][0]),'legacy2/legacy.json','J4')
 record('old-reverse',old['checks'][2][1][1]=='0:25:00',str(old['checks'][2]),'legacy2/legacy.json')
 record('old-distance','INCOMPLETE' if not old['checks'][3][1][0] else 'PASS','Brak pełnego wywołania przez UI','legacy2/legacy.json')
 for i in range(3):
  d=read('pace/case'+str(i));s=round(d['sec']/float(d['km']))
  expected=f'{s//60}:{s%60:02d} min/km'
  record('pace'+str(i),expected in d['text'],expected,'pace/case'+str(i)+'.png','J4' if i!=1 else 'WD')
@suite
def migration():
 src=read('full/source');export=read('full/export')
 if len(src['before'])!=20 or len(export)!=20:raise ValueError('niepełna paczka')
 restricted={'comment','coach_comment','feel','attachment_url','calories','heart_rate','casual_effort'}
 record('privacy',all(not restricted.intersection(x) for x in export),'Pola zdrowotne w eksporcie','full/export.json')
 for phase in ('first','decision','repeat'):
  record('audit-'+phase,read('full/'+phase+'-audit')['ok'],'Rozliczenie produktu','full/'+phase+'-audit.json')
 diff=[]
 for who in ('ala','bartek'):
  base=read('control/decision-'+who);first,a,r=[read('full/'+x+'-'+who) for x in ('first','decision','repeat')]
  evidence='full/decision-'+who+'.json'
  cases=[x for x in src['cases'] if x['who']==who]
  for x in cases:
   item=next(z for z in a['old'] if z['id']==x['id'])
   data=item['dane']
   targets=[z for z in a['journal'] if z['id'] in [x['id'],x['ext']]]
   valid=(data['metry'],data['czas'],item['dzien'])==(x['meters'],x['sec'],x['day'])
   valid &= (not targets and item['stan']=='historia' and data.get('powod')=='ze-stravy') if x['src']=='strava' else (len(targets)==1 and (targets[0]['metry'],targets[0]['czas'])==(x['meters'],x['sec']))
   record(who+'-'+str(x['i']),bool(valid),str((x['meters'],x['sec'],item['stan'])),evidence)
  def canon(d):return Counter((x['id'],x['metry'],x['czas'],x['dzien']) for x in d['journal'])
  record(who+'-repeat',canon(r)==canon(a) and r['old']==a['old'] and r['city']==a['city'] and r['analiza']['tygodnie']==a['analiza']['tygodnie'] and r['rekordyOsoby']==a['rekordyOsoby'],'Ponowny import',evidence,'J4')
  def week(d):return next(z for z in d['analiza']['tygodnie'] if z['od']=='2026-12-14')
  def city(d):return next(z for z in d['city']['historiaAkcji'] if z['skrot']=='dla-fabianka')
  def count(m):return sum(x['metry']==m for x in a['journal'])
  record(who+'-duplicate',count(4257)==1 and week(a)['metry']==week(base)['metry'],str([week(base)['metry'],week(a)['metry']]),evidence)
  record(who+'-double-session',count(5001)==2,'Dwa osobne biegi po 5001 m',evidence,'J4')
  record(who+'-strava-watch',count(6420)==1,'Strava z zegarkiem',evidence)
  old=read('full/oldCounters')
  user=next(x['athlete_id'] for x in src['before'] if x['id']==cases[0]['id'])
  oldkm=next(x['km'] for x in old['akcje'] if x['akcja'].endswith('900002'))
  oldown=next(x['km'] for x in old['wklady'] if x['akcja'].endswith('900002') and x['zawodnik']==user)
  record(who+'-city',round(oldkm*1000)==city(a)['metry'] and round(oldown*1000)==city(a)['udzial']['metry'],str([oldkm,oldown]),evidence)
  sample=next(x for x in a['treningi']['wpisy'] if x['id']==cases[7]['id'])
  record(who+'-type',sample['rodzaj']=='Start','Historia Start → rodzaj '+str(sample['rodzaj']),evidence,'J4')
  diff.append(dict(who=who,before=next(x for x in old['biegi'] if x['zawodnik']==user),initial=Counter(x['stan'] for x in first['old']),final=Counter(x['stan'] for x in a['old']),journalMeters=sum(x['metry'] for x in a['journal']),control=week(base),week=week(a),cityControl=city(base),city=city(a),records=a['analiza']['rekordy'],load=a['analiza']['forma']['stan']))
 (out/'comparison.json').write_text(json.dumps(diff,ensure_ascii=False,indent=2))
@suite
def balance():
 result=[]
 for who in ('ala','bartek'):
  a=read('balance/decision-'+who)
  rows=a['ledger']
  uid=next(x['athlete_id'] for x in read('balance/source')['before'] if x['id']==a['old'][0]['id'])
  old=round(1000*next(x['km'] for x in read('balance/oldCounters')['biegi'] if x['zawodnik']==uid))
  parts=Counter()
  for x in rows:
   if x['status']!='aktywnosc':parts[x.get('reason') or x['status']]+=x['meters']
  result.append([who,old,dict(parts),old-sum(parts.values())])
  record(who+'-balance',sum(parts.values())==old and parts['dziennik']==sum(w['metry'] for w in a['journal']),str(result[-1]),'balance/decision-'+who+'.json','J4')
  oldstart=next(x for x in a['old'] if x['dane']['metry']==1005)
  record(who+'-training-record',any(d['metry']==1000 and d['klasy'].get('trening',{}).get('zyciowy',{}).get('setne')==29900 for d in a['rekordyOsoby']['dystanse']),'1005 m, 299 s, '+oldstart['dane']['typ'],'balance/decision-'+who+'.json','J4')
  wk=next(z for z in a['analiza']['tygodnie'] if z['od']=='2026-12-14')
  record(who+'-load','INCOMPLETE' if wk['bezPunktow'] else 'PASS',str(wk),'balance/decision-'+who+'.json')
 (out/'meters.json').write_text(json.dumps(result,indent=2))
@suite
def inverse():
 d=read('pace/intervals')
 for name in ['tempo → czas','tempo → dystans']:
  record(name,'INCOMPLETE' if any('pace' in str(x) or 'tempo' in str(x).lower().split('<option')[0] for x in d['inputs']) else 'FAIL','Wymaga edytowalnego tempa','pace/intervals.json')
 record('link-Strava','INCOMPLETE' if 'strava' in d['text'].lower() else 'FAIL','Link do aktywności przed zapisem','pace/intervals.json')
with (out/'tests.csv').open('x') as f:
 w=csv.writer(f);w.writerow(['reguła','pochodzenie','wynik','obserwacja lub kryterium','dowód']);w.writerows(rows)
print(Counter(x[2] for x in rows))
