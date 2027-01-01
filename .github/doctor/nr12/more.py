"""Osobne orzeczenia. Bez nadpisywania pierwotnych kryteriów."""
from assemble import *
def extra():
 assert __debug__ and text('extra/start/before').strip()==text('extra/start/after').strip()==S
 alarms=[json.loads(l[4:]) for l in text('extra/ix/alarms.log').splitlines() if l.startswith('OBS ')]
 by={a['mode']:a for a in alarms}
 assert len(by)==len(alarms)==10 and all(a['sha']==S for a in alarms)
 answer={}
 for k in ('normal','trigger','lock','uiLock','short'):
  a=by[k];b=a['after']
  ok=a['http']==b['code']==200 and '112' in a['reply'] and '112' in b['text'] and b['held'] is True and b['alarm']=='112' and not re.search(r'Interwał|6[,.]2|6200',b['text'],re.I)
  answer[k]=dict(sha=S,clubOnWrite=a['count'],restartAndNumber='PASS' if ok else 'FAIL',evidence='extra/ix/alarms.log')
 dump('alarms-check.json',answer)
 ledger=[['Tryb','Etap','Wzorzec m','Surowe m','One m','Akcja historyczna m','Akcja minus One','Rozkład wzorca i One','SHA']]
 for k in ['undo','edit','date','remove']:
  seq=lines('suite/XI/'+k+'.log')
  assert seq[0]==dict(sha=S,mode=k) and 'bad' in seq[-1]
  for x in seq:
   if x.get('book')=='legacy/dla-fabianka':
    ledger.append([k,x['stage'],x['expected'],x['raw'],x['one'],x['action'],x['action']-x['one'],json.dumps(x['distribution']),S])
 assert len(ledger)==42,len(ledger)
 write('metry.csv',ledger)
 before=rows(D/'nr11/migracja.csv')
 coverage=lines('suite/XI/coverage.log')
 assert len(coverage)==30==len(before)-1
 for a,b in zip(before[1:],coverage):
  assert a[1]==b['field'] and b['match'] and a[0]=='H'+b['id']
 write('migration.csv',[before[0]+['XII','Dowód XII','SHA XII']]+[r+['wyłączenie nadal obecne · zalecenie nie oznacza dostępnego archiwum','suite/XI/coverage.log',S] for r in before[1:]])
 checks=[]
 for p in (E/'suite/X').glob('*.log'):
  logtext=text(str(p.relative_to(E)))
  for num,l in enumerate(logtext.splitlines(),1):
   if l.lstrip().startswith(('✔ ','✖ ','﹣ ')):checks.append([p.name,num,l.strip(),S])
 write('proby.csv',[['W suite/X','Wiersz','Pierwszy tekst wykonania','SHA']]+sorted(checks))
if __name__=='__main__':extra()
