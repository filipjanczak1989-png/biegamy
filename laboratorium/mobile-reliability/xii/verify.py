from pathlib import Path
import csv,json,sys
def read(n):return Path('logs',n).read_text().splitlines()
def obs(n,p='OBS '):return [json.loads(l[len(p):]) for l in read(n+'.log') if l.startswith(p)]
def rows(n):return list(map(json.loads,read(n+'.jsonl')))
issues=[]
for name,num in [('mobile',32),('outbound',10),('inbound',19),('calendar',11),('journey',1),('coach',1),('replay',8),('impact',5),('j17',4),('qa',5),('choice-qa',2)]:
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
import re
def table(name,head,lines):
 with open(name+'.csv','w',encoding='utf-8',newline='') as f:
  w=csv.writer(f,lineterminator='\n');w.writerow(head);w.writerows(lines)
phone=obs('phones','PHONE ')
assert {p['id'] for p in phone}=={'tel'+str(i) for i in range(500)} and len(phone)==500
def total(items):return [len(items),sum(a[1] for a in items),sum(a[2] for a in items)]
assert all(p['expected']==p['got'] and p['version'][0]==p['version'][1] for p in phone)
table('Telefony',['konto','start','wzorzec_n','wzorzec_m','wzorzec_s','stan_n','stan_m','stan_s','wersja_oczekiwana','wersja_odczytana'],([p['id'],p['mode'],*total(p['expected']),*total(p['got']),*p['version']] for p in phone))
plan=obs('plan','PLAN ')
control=obs('control')
assert len(plan)==len(control)==4
for p,c in zip(plan,control):
 assert p['hash']==c['sha'] and c['id']==f"F{p['n']:02}" and p['meters']==c['meters']==[5000]
table('DrogiFIT',['próba','sha256','ślad_m','rekord_dziennik','rekord_plan','tydzień_plan','miesiąc_plan','projekcja_akcji_m','ponowienie','ponowne_zatwierdzenie'],([c['id'],c['sha'],p.get('warning',{}).get('slad',''),dict(c['records'])['5 km'],p['record'],p['week'][0],p['month'],p['action'],p['retry'],p['ack']] for p,c in zip(plan,control)))
matrix=[]
for f in sorted(Path('logs').glob('*.log')):
 for l in read(f.name):
  if l.startswith('✖ failing'):break
  m=re.match(r'^([✔✖]) (.+?) \([\d.]+ms\)$',l)
  if m:matrix.append([f.stem,m[2],'PASS' if m[1]=='✔' else 'FAIL',str(f)])
  if f.stem in ('form','pwa') and l.startswith('OK'):matrix.append([f.stem,l[2:].strip(),'PASS',str(f)])
for r in obs('status'):
 if r['id']=='lost':matrix.append(['status utrata odpowiedzi','Komunikat o braku biegów mimo zapisu','FAIL' if r['before']['rows'] and 'nie ma biegów' in ' '.join(r['before']['ui']) else 'SPRAWDŹ','logs/status.log'])
 if 'timeline' in r:
  stale=[p['minutes'] for p in r['timeline'] if p['confirmed']>p['remote']]
  matrix.append(['status odczyt',r['id']+' nieaktualne w minutach '+str(stale),'FAIL' if stale else 'PASS','logs/status.log'])
for r in obs('artifacts','EMULATOR '):
 for e in r['tests']:matrix.append(['CI '+str(r['run']),e['nazwa'],'PASS' if e['ok'] else 'FAIL','logs/artifacts.log'])
for k in ['core12','alive8']:
 assert len(rows(k))==18 and not any('error' in r for r in rows(k))
for k in ['extra','lifecycle','wake','paused-hibernate','paused-modelHibernate','port4-extra','port4-long','port4-paused','profile2','memory','posthistory','core12','alive8','extra8','posthistory8','clock-0','clock-91000','alive8-0','alive8-91000']:
 for r in rows(k):
  x=r.get('x') or {}
  controlCase=r['case']=='positive' or k.endswith('-0')
  bad=any([x.get('mic'),x.get('spoken'),x.get('reply'),r.get('next'),r.get('hist'),r.get('peerMic'),r.get('peerTTS'),r.get('memory')])
  status='BŁĄD PRÓBY' if r.get('error') else ('KONTROLA' if controlCase else 'REZERWA' if r.get('booked') else 'RYZYKO' if bad else 'PASS')
  matrix.append([k,r['case'],status,'logs/'+k+'.jsonl'])
for r in map(json.loads,read('late.log')):
 matrix.append(['spóźnione',str([r['phase'],r['ms'],r['advance']]),'FAIL' if r['mic'] or r['lateTTS'] or r['lateText'] else 'PASS','logs/late.log'])
table('Macierz',['zestaw','próba','wynik_testera','dowód'],matrix)
for name in ['sync','health','status','native','plan','cut','routes','xml','controller','adapter','native-file','kit']:
 assert any(l.startswith('ℹ tests ') for l in read(name+'.log')),name
assert sum('dobrze' in x for x in read('official.log'))==12
for name in ['clock-0','clock-91000','alive8-0','alive8-91000','posthistory','posthistory8','profile2']:
 assert len(rows(name))==2 and all('error' not in x for x in rows(name)),name
print('Wygenerowano macierz. Czerwone próby zostają w wynikach.')
alarms=obs('health')
assert len(alarms)==126
table('Ochrona',['próba','reguła','po_alarmie','stan_pośrednika','licznik_One','HTTP','po_wyjaśnieniu'],([r['id'],r.get('policy','kontrola'),r.get('active',''),r['remote'],r['count'],r['http'],r.get('resolved','')] for r in alarms))
for r in alarms:
 if r.get('policy')=='blokada' and r['id'].split('/')[-1] in ('create','send'):assert not r['remote'] and not r['count']
voice=[]
for f in sorted(Path('logs').glob('*.jsonl')):
 for r in rows(f.stem):
  x=r.get('x') or {}
  voice.append([f.stem,r['case'],r.get('n'),r.get('calls'),r.get('booked'),r.get('hist'),r.get('historyAfterProbe'),r.get('next'),r.get('memory'),x.get('spoken'),x.get('mic'),r.get('peerMic'),r.get('peerTTS'),x.get('account'),r.get('error','')[:50]])
table('Glos',['zestaw','próba','kart','adapter','rezerwa_atrapy','historia','po_sondzie','kolejny_kontekst','pamięć','synteza','mikrofon','inne_mic','inne_TTS','konto','błąd_testera'],voice)
assert sum(1 for r in read('routes.log') if r.startswith('ORDER '))==6
for k in ['routes','xml']:
 for r in obs(k,'END '):assert r['pre']==r['final'] and r['codes']==[200,409] and r['expired']==401
assert len(obs('routes','END '))+len(obs('xml','END '))==7
print('Telefony',len(phone),'wpisy',sum(len(p['got']) for p in phone),'ochrona',len(alarms))
