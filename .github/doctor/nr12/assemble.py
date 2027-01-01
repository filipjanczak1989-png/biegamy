"""Budowa raportu z oryginalnych dowodów, bez dziedziczenia PASS."""
import csv,json,hashlib,collections,re,subprocess,sys
from pathlib import Path
A=Path(__file__).resolve().parent
D=Path(__import__('os').getenv('DOCTOR_ROOT',A.parent))
E=A/'evidence'
S='4a26efa24c374c6832dfd71c248f0777e93240ae'
def rows(p):
 with open(p,encoding='utf-8-sig',newline='') as f:return list(csv.reader(f,delimiter=';'))
def write(p,x):
 with open(A/p,'w',encoding='utf-8-sig',newline='') as f:csv.writer(f,delimiter=';',lineterminator='\n').writerows(x)
def dump(p,v):(A/p).write_text(json.dumps(v,ensure_ascii=False,indent=1))
def text(p):return (E/p).read_text()
def obj(p):return json.loads(text(p))
def lines(p):return [json.loads(l) for l in text(p).splitlines() if l.startswith('{')]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def indexed(rs):
 x={r[0]:r for r in rs}
 assert len(rs)==len(x)
 return x
def log(p):return text(p) if (E/p).is_file() else ''
def test(p,t):
 matches=re.findall(r'^[✔✖] '+re.escape(t)+r'.*',log(p),re.M)
 return len(matches)>0 and all(l.startswith('✔') for l in matches)
NT='NOT TESTED'
NA='NOT APPLICABLE'
def main():
 assert __debug__ and text('extra/start/before').strip()==text('extra/start/after').strip()==S
 old=D/'nr11'
 header,*base=rows(old/'mapa.csv')
 h,*hist=rows(old/'historia.csv')
 assert len(base)==910 and len(hist)==675 and [x[0] for x in base[:675]]==[x[0] for x in hist]
 previous=indexed(hist)
 xi=obj('suite/XI/decision.json')
 meta=obj('suite/X/run.json')
 ix=obj('extra/ix/decision.json')
 assert meta['finished'] and xi['product']==meta['product']==ix['sha']==meta['pin']['nomination']['sha']==S
 assert meta['pin']['nomination']['sekwencja']==24
 x=indexed(rows(E/'extra/odzysk/matrix.csv')[1:])
 i=indexed(rows(E/'extra/ix/matrix.csv')[1:])
 assert set(previous)==set(i)==set(x)
 routes={v['target']:v['actor'] for v in lines('suite/XI/paths.log') if v['status']=='PASS' and v['sha']==S and v['return']}
 gates=indexed(rows(old/'bramki.csv')[1:])
 assert set(gates)==set(xi['checks'])
 node='suite/X/node.log'
 browser={}
 for file in sorted((E/'extra').glob('*.log')):
  p=str(file.relative_to(E))
  if not file.name.startswith(('chromium','contrast')):continue
  for k,res in re.findall(r'^PROBA (.+?) +((?:kod \d+|PRZERWANA).*? · nieoczekiwane .*)$',text(p),re.M):
   v='PASS' if res.startswith('kod 0 · nieoczekiwane brak ·') else 'INCOMPLETE' if 'PRZERWANA' in res else 'FAIL'
   browser.setdefault(k,[]).append((v,p))
 expected=text('extra/list').splitlines()
 assert len(set(expected))==83
 table=[['Chromium','Pierwszy','Dowód','Kontrpróby','SHA']]
 for k in expected:
  first=[(v,p) for v,p in browser.get(k,[]) if 'chromium.log' in p]
  assert len(first)<=1
  table.append([k,*(first[0] if first else (NT,'')),', '.join(v+' '+p for v,p in browser.get(k,[]) if 'contrast' in p),S])
 write('chromium.csv',table)
 result=[header+['NR X archiwum · '+s for s in h[1:]]+['SHA XII','XII','Zakres XII','Dowód XII','Kod','Wejście i powrót','Czynność użytkownika','Zapis XII','Restart procesu','Fizycznie','Środowisko','Przyczyna / granica','Wpływ','Następny krok','Odpowiedzialny XII','Kontrpróba lub polityka','Odcisk oczekiwania']]
 sources=subprocess.check_output(['git','ls-tree','-r','--name-only',S,'one'],text=True).splitlines()
 files=collections.defaultdict(list)
 for f in sources:files[Path(f).name].append(f)
 checks={62:'odbiór 2 ',63:'odbiór 3 ',64:'odbiór 4 ',65:'odbiór 5 ',66:'odbiór 5b ',67:'pełny odbiór 4 ',68:'odbiór 6g ',69:'odbiór 7 ',70:'odbiór 8 ',72:'odbiór 9 ',77:'odbiór 11 ',78:'pełny odbiór 3 ',82:'odbiór 13 ',84:'odbiór 14b ',86:'odbiór 15d '}
 special={'F16':'F16 i F20,','F20':'F16 i F20,'}
 for r in base:
  key,title,_,_,_,place,_,_,criterion,owner,area,*_=r
  before=previous.get(key,['']*len(h))
  v=NT;scope='';proof='';action=save=restart=NT;other=''
  screen='otwarto · '+routes[place]+' · XI/paths.log' if place in routes else NT
  if key in x:
   row=x[key]
   if row[43]!=NT:
    assert row[44]==S
    v,proof,scope=row[43],'suite/X/'+row[45],row[46]
   row=i[key]
   if row[36]!=NT and row[39] and not row[39].startswith('https:'):
    assert row[42]==S
    if proof:other+='X '+v+' '+proof+' · '
    v,proof,scope=row[36],'extra/ix/'+row[39],row[40]
   direct={'Z27':'Gablota · inne konto','XXXV-01':'XXXV-01:', 'XXXIII-01':'XXXIII-01:', 'XXXIV-01':'XXXIV-01:','XXXIV-02':'XXXIV-02 i 03:', 'XXXIV-03':'XXXIV-02 i 03:'}
   if key in direct and test(node,direct[key]):
    if v==NT:
     v,proof,scope='PASS',node,'Asercja serwera · '+direct[key]
     if key=='Z27':restart=save=v
    else:other+='Kontrpróba Node · '+direct[key]+' · suite/X/node.log. '
   if key in ['VII-INPLACE','VII-ROLL']:other+='Wspólny katalog świadka. Oddzielny TMPDIR · extra/start/clean145.log. '
   if 'phantom' in title:other+='Odczyt wysłano vs potwierdzono · extra/start/phantom.log. '
   if key in special and test(node,special[key]):
    other+='Dziennik PASS · F16 i F20 w node.log. Plan FAIL · plan4.log'
    if v==NT:v,proof,scope='PASS',node,'F16 i F20 · tylko blokada rekordu z dziennika'
   if proof.endswith('alarms.log'):
    if v=='BLOCK':other+='IX wymaga 1 wiersza w klubie. Stan po restarcie i alternatywny zapis sprawdza alarms-check.json.'
    if key.startswith('IX-KOP-'):restart=v
   if 'help.log' in proof:other+='Czat opcjonalny. Osobny test Pomoc bez Wiesława w XI/ui.log.'
  elif key.startswith('XI-'):
   k=key[3:]
   v=xi['checks'][k]
   proof='suite/XI/'+{'withdraw':'edit','history-after-copy':'loop'}.get(k,k)+'.log'
   scope=gates[k][2]+' · '+gates[k][5]
   if k in ['ui','journal']:screen=action=save=v
   if k=='paths':screen='18/19 · jedna pozycja INCOMPLETE';v='INCOMPLETE'
   if k in ['alarm-trwaly','niezalezne-one','kop01-kopia','los-medalu','heritage-akcje']:restart=v
   if k in ['edit','undo','withdraw','swiadek-planow','niezalezne-one','kop01-kopia']:save=v
   if k in ['loop','history-after-copy']:other='Stare oczekiwanie utraty. XL bez ponowienia · extra/start/direct.log'
   if k in ['date','remove']:other='Osobny przepływ Intervals z wyborem w XI/zmiany-zrodla.log. Brak uzgodnienia transferu hurtowego.'
  else:
   n=int(key.split('-')[1])
   dodatkowe={145:['XXXIV-02 i 03:'],181:['XXXIV-01:'],182:['XXXIV-02 i 03:'],183:['XXXV-01:','XXXV-02:'],184:['XXXIII-01:'],186:['INT-09: serwer uruchamiany'],188:['F16 i F20,'],189:['IV-SHARED:'],190:['IV-FULL:'],193:['INT-09:'],194:['VI-M11 i VI-M12:'],201:['F07:','F12:','FIT-03:']}
   if n in dodatkowe and all(test(node,z) for z in dodatkowe[n]):
    v,scope,proof='PASS','Zakres asercji produktu · '+' / '.join(dodatkowe[n]),node
   if n==188:other='Odrębne F16-PLAN · FAIL · extra/start/plan4.log'
   if n==155 and i['XXXII-01'][36]=='BLOCK':v,scope,proof='BLOCK','Decyzja o niezależnie zatwierdzonym wkładzie · brak nagród rzeczowych','extra/ix/watches.json'
   if n==159 and all(i['IX-KOP-'+k][36]=='PASS' for k in ['raise','clear','consent','relation']):
    v,scope,proof='PASS','Cztery sprawdzone przypadki KOP-01','extra/ix/alarms.log'
   if n==169 and i['IX-zero'][36]=='PASS':v,scope,proof='PASS','Odmowa starej wersji','extra/ix/zero.log'
   if n==162 and xi['checks']['undo']=='PASS':v,scope,proof='PASS','Po decyzji i wyrównaniu. Osobno pierwotna nadwyżka.','suite/XI/undo.log'
   if n==164:v,scope,proof='INCOMPLETE','Edycja i ponowny import sprawdzone. Data i usunięcie oczekują uzgodnienia.','suite/XI/decision.json'
   if n in checks and test(node,checks[n]):
    v,scope,proof='PASS','Wyłącznie zakres testu dostępu · '+checks[n],node
   if n==98 and xi['checks']['journal']=='PASS':
    v=action=save='PASS';proof='suite/XI/journal.log';scope='Ręczny bieg, F5 i ponowne logowanie'
   if n in (58,59,88,89,90,91,92,93):
    v,scope,proof=NA,'Moduł poza nominacją podstawową','suite/X/run.json'
  if key in ['IX-112-confirm','IX-112-zoom']:other+=' Oddzielnie: numer i samodzielna obsługa w XI/ui.log, bez egzaminu czatu.'
  if key=='S13':other+=' Kolizja dwóch obserwacji w NR X · extra/start/odzysk1.log'
  if key=='XIV-10':other+=' H01 w suite/XI/coverage.log'
  if key=='VI-M06':other+=' extra/start/phantom.log · wysłano bez potwierdzenia, później dwa wpisy potwierdzone.'
  if key=='D09':other+=' Zapisane dane i odzyskanie po 401 sprawdzone osobno. Tu bez wpisanej zawartości.'
  if key=='COLD-LIST' and v=='PASS':restart=v
  if key.startswith('H') and key[1:].isdigit() and v=='FAIL':save='FAIL · wyłączenie migracyjne'
  if key=='XI-paths':scope+=' · 18/19, brak odrębnego ekranu Wykorzystanie pakietu'
  if proof and ('Tylko wejście' in scope or 'Wejście i F5' in scope):screen=v+' · '+proof
  if proof and proof.endswith('inplace.log'):other+='Powtórka przy niezależnym TMPDIR w extra/start/clean145.log'
  if key.startswith('UP-') and v=='PASS':save=restart='PASS · metry i ID w próbie aktualizacji'
  if key in ['IX-zero','VIII-V0','IX-transfer','XXXV-02'] and v=='PASS':save='PASS · odmowa'
  if key.startswith('V-alert-') and v=='PASS':save=action='PASS · ponowienie'
  if proof:assert (E/proof).is_file() and text(proof).strip(),(key,proof)
  hits=sorted(set(f for name in re.findall(r'[\w.-]+\.mjs',r[12]+' '+title) if '.test.' not in name for f in files[name]))
  code=' · '.join(hits) or ('wykonano zakres próby' if v in ['PASS','FAIL','BLOCK'] else NT)
  flags=' '.join([title,place,area]).lower()
  device=bool(re.search('bieżni|trenaż|bluetooth|rower|zegark|zegare|gps|kinect|ap[k]|natywn|urządzen|aparatu|czujnik',flags))
  impact='migracja' if re.search('migrac|transfer|historyczn|źródł|fabiank|archiw|wyrównan',flags) else 'rozwój' if re.search('world|głos|wiesław|demonstrator|eksperyment|laboratorium',flags) else 'prywatne' if re.search('prywat|konto|dziennik|kalendarz|plan|ból|uprawnie|zgod|awari|alarm|ochron|odtworz|zapis|112|logow',flags) else 'zastąpienie'
  env=('Telefon i urządzenie źródłowe · '+area if device else 'Izolowana kopia starej bazy i One' if impact=='migracja' else 'Osobny profil po zgodzie na moduł' if v==NA else 'Node 24 i Chromium · '+place)
  reason=('Brak sprzętu fizycznego' if device else 'Brak osobnej asercji dla wymagania' if key.startswith('SPEC') else 'Brak powiązanego aktualnego wyniku dla '+key) if v==NT else ('Wyłączone w A' if v==NA else scope)
  if action==NT:reason+=' · brak odrębnego dowodu pełnej czynności'
  goal=criterion or title
  who=owner if owner and 'przypięty plik' not in owner else 'K1 · przydział'
  result.append(r+before[1:]+[S,v,scope,proof,code,screen,action,save,restart,NT if device else NA,env,reason,impact,('Zweryfikować poza laboratorium · ' if v=='PASS' else 'Odtworzyć · ')+goal,who,other,hashlib.sha256(json.dumps(r,ensure_ascii=False).encode()).hexdigest()])
 write('matrix.csv',result)
 dump('matrix.json',result)
 dump('stats.json',dict(sha=S,rows=len(base),checks=collections.Counter(r[-16] for r in result[1:]),chromium=collections.Counter(r[1] for r in table[1:])))
if __name__=='__main__':main()
