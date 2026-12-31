"""Rebuild the frozen evidence index. Never converts inherited decisions to new runs."""
from after6 import statuses,iv
from navigation import navigation,E
from references import P,BASE,A,M
from collections import Counter
import csv,json,html
def read(p):return json.loads((E/p).read_text())
with (A.parent/'nr5/evidence/matrix.csv').open(encoding='utf-8-sig') as f:
    head,*old=csv.reader(f,delimiter=';')
assert len(old)==493
cols=head+['VI robocze','Odpowiedzialny (propozycja)','Priorytet','Produkt VI lub odniesienie','Reprodukcja','Dowód VI / archiwum','Warunek zamknięcia','BEFORE micro 145','Zakres']
rows=[]
def push(i,name,v,owner,rank,repro,path,close,sha=P,b='',kind='produkt'):
    base=i if isinstance(i,list) else [i,name]+['']*(len(head)-2)
    assert len(base)==len(head) and (E/path).exists(),(i,path)
    rows.append(base+[v,owner,rank,sha,repro,path,close,b,kind])
ui={k.replace('notice-run','alert'):v for k,v in statuses(E/'readyUI6',P).items()}
upgrade=(E/'migrationPlus.log').read_text()
assert iv.run.suite(11,upgrade,0)=='PASS' and upgrade.count('previousSession 401')==44 and upgrade.count('Archiwum NR5')==55
for r in old:
    k=r[0].removeprefix('V-')
    if r[0].startswith('UP-'):
        assert '✔ '+r[0]+' ' in upgrade
        push(r,None,'PASS','K1','','../nr5/transition.mjs · NR5_DETAILS=1','migrationPlus.log','Bieg, plan, ból i wiadomość po aktualizacji, restarcie, powrocie z kopii i aktualizacji. Stary token 401')
    elif r[0].startswith('V-') and k in ui:
        push(r,None,ui.pop(k),'Astra II + K1','P1','../nr5/ui.py · '+k,'readyUI6/'+k.replace('alert','run')+'.json',
             'Odmowa przed wysłaniem jednoznaczna' if k.startswith('alert') else 'Po ponowieniu dokładnie jeden wpis' if k.endswith('loss') else 'Obcy użytkownik bez dostępu' if k.endswith('switch') else 'Odmowa zapisu, po powrocie własny szkic bez automatycznej wysyłki')
    elif r[0].startswith(('METRY-','V-focus-')) and r[9]=='BLOCK':
        metric=r[0].startswith('METRY-')
        push(r,None,'NOT TESTED','K1 + Dyrektor' if metric else 'Astra II + K1','P0 migracja' if metric else 'P1','../trust8.mjs lub ../order4.mjs' if metric else '../nr5/typing_probe.py','../../nr5/evidence/'+r[10],'Identyczne metry, okresy, źródła i decyzje także po cofnięciu' if metric else 'Szkic po 401 tylko dla właściwej osoby',r[11],kind='dowód V')
    else:rows.append(r+['NOT TESTED','','','','','../../nr5/evidence/matrix.csv','','','archiwum'])
assert not ui
m=read('replay6/decision.json')
b=read('before6/decision.json')
assert m['product']==P and b['product']==BASE and m['cases'].keys()==b['cases'].keys() and len(m['cases'])==17
criteria={
'order':'Zachować obie obserwacje i ich kolejność',
'marathon-balance':'Zgodność analizy z wybranymi metrami, trenerem i progiem 42195',
'marathon-choice':'XXVII-01 · poinformować o wpływie 3 m, zapisać świadomy wybór niezależnie od kolejności',
'poczta':'Brak prywatnej wiadomości poprzednika u następcy',
'sesja':'Cofnięcie zgody unieważnia sesję, ponowna autoryzacja respektuje zakres',
'phantom':'Nie potwierdzać niewidocznego wpisu, po powtórzeniu komplet',
'partial':'Brak sukcesu przy częściowym zapisie, po ponowieniu bez kopii',
'lost':'Po utracie odpowiedzi ponowić bez duplikatu',
'outbound/edit':'Przed nadpisaniem zdalnych 19 km wersją 6 km rozstrzygnąć konflikt',
'conflict':'Nie potwierdzać 5 km, gdy odczyt zwraca 19 km',
'changed':'Korekta startu +120 s i ruchu zgodna albo jawny konflikt',
'zoneShift':'Zmiana Europe/Warsaw na America/New_York uwzględniona lub jawnie zgłoszona',
'year':'Zachować ręczną korektę i ostrzec przy konflikcie na granicy roku',
'inbound/edit':'Aktualizacja istniejącego zapisu zamiast kopii',
'dualCorrect':'Uwzględnić korektę bez podwójnego naliczenia',
'separate':'Nie łączyć odrębnych biegów',
'midnight':'Zachować jeden bieg na granicy daty'}
for i,(k,v) in enumerate(m['cases'].items(),1):
    g=k.split('/')[0]
    rule=criteria.get(k) or criteria.get(g) or criteria[k.split('/')[-1]]
    push('VI-M%02d'%i,k,v,'K1 + Dyrektor' if 'marathon' in k else 'K1','P1' if v!='PASS' else '','micro.py · '+k,'replay6/'+('marathon.json' if g.startswith('marathon') else g+'.log'),rule,b=b['cases'][k])
for log,n,checks in [('edges6.log',3,[('TZ','Dzień w Warszawie poprawny dla offsetu, zmiany roku i DST'),('STALE','Po restarcie starsza edycja 409, pozostaje 4258 m'),('DEPART','Poprzednie sesje 401, następca bez dawnego bólu, właściciel widzi wpis, po restarcie odmowa')]),('devices.log',2,[('RACE','XXIX · jeden sukces i jeden konflikt, powtórka po restarcie'),('ACK','XXIX · ponowienie po utracie potwierdzenia bez kopii')])]:
    assert iv.run.suite(n,(E/log).read_text(),0)=='PASS'
    for k,t in checks:push('VI-'+k,t,'PASS','K1','','edges.mjs' if n==3 else 'references.py',log,t)
for x in map(json.loads,(E/'active6b.log').read_text().splitlines()):
    k=x['case']
    assert x['sha']==P and not x['overlay']
    title,criterion={'revoke':('XXVIII-02 · cofnięcie Ani podczas zapisu Eli','401, po zalogowaniu tylko Ela odzyskuje swój plan'), 'retro':('XXIV-01 / XXVIII-01 · trening sprzed zgody','Uzgodnić zakres, pokazać odbiorcę przed zapisem i sprawdzić dostęp'), 'depart':('XXVIII · odejście trenera','Po zmianie dostęp ograniczony również na ekranie')}[k]
    push('VI-'+k,title,x['status'],'K1 + '+('Dyrektor' if k=='retro' else 'Astra II'),'P1','active.py · '+k,'active6b.log',criterion)
for i,(title,status) in enumerate(navigation(P,E/'nav146',E/'back146.log',True).items(),1):
    user=title.split(' · ')[0]
    push('VI-UI%02d'%i,title,status,'Astra II','','menu.py + returns.py · '+title,('new146' if user=='piotr' else 'nav146')+'/'+user+'.json','Zgodne wejście względem 145 lub obserwacja w back145.log i back146.log',kind='nawigacja')
for k,t,owner,rank,proof,c in [
('XXIX-01','Wpływ równoległych raportów na ból','K1','P1','rc29/requests.csv','Ustalić budżet p95 i zweryfikować priorytet alarmu'),
('XXIX-COLD','Kopia sprzed wycofania zgody','K1','P0 odtworzenie','rc29/README.md','Przed otwarciem uzgodnić cofnięcia z niezależnym stanem'),
('F15','FIT · kadencja 248 na nogę','Cloud III + K1','P1','logs/analysis.jsonl','Ostrzec przed użyciem 496 w analizie'),
('F16','FIT · nieruchomy GPS przy 3000 m','Cloud III + K1','P1','logs/fit-final.log','Jawny konflikt przed zatwierdzeniem'),
('F20','FIT · podwojone odchylenia GPS','Cloud III + K1','P1','logs/fit-final.log','Jawny konflikt przed zatwierdzeniem'),
('W4-02','Alive · STOP offline z drugą kartą','Cloud III + Astra II','P0 demo','logs/peer.jsonl','Zero wywołań po STOP również z drugą kartą'),
('W4-REVOKE','Alive · cofnięcie podczas słuchania lub odczytu','Cloud III + Astra II','P1 demo','logs/combos.jsonl','Zatrzymanie wejścia i odczytu po cofnięciu'),
('W4-STOP','Alive · powtarzanie STOP','Cloud III + Astra II','P2 demo','logs/extra.jsonl','Jedno przerwanie na turę')]:
    demo=k.startswith('W4')
    push(k,t,'NOT TESTED',owner,rank,('rc29' if k.startswith('XXIX') else 'Astra-III')+' · '+proof,'sources.json',c,'1106241dba1abaae9c9e369143dc29b7fe3f0d0b' if demo else P,kind='demo zewnętrzne' if demo else 'dowód zewnętrzny')
assert len(set(x[0] for x in rows))==len(rows)
with (E/'matrix.csv').open('w',encoding='utf-8-sig') as f:
    csv.writer(f,delimiter=';').writerows([cols,*rows])
counts=Counter(r[-9] for r in rows)
print(len(rows),counts)
h=html.escape
page="""<!doctype html><html lang="pl"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>One · NR VI</title>
<style>body{font:16px system-ui;margin:3vw;background:#101722;color:#f5f7fb}input,select{font:inherit;padding:.6em;max-width:90%;margin:.3em}td,th{padding:.75em;text-align:left;border-bottom:1px solid #495568;vertical-align:top}table{border-collapse:collapse;font-size:.88rem}a,.PASS{color:#65dfc2}.BLOCK{color:#ff9883}.INCOMPLETE{color:#ffd089}div{overflow:auto;max-height:68vh}th{position:sticky;top:0;background:#213048}small{overflow-wrap:anywhere}</style>
<h1>One 1.4.6 · <span class=BLOCK>BLOCK</span></h1>
<p>Robocze <small>"""+P+"""</small> · AFTER nie uruchomiono</p>
<p>"""+' · '.join(f'{v} {k}' for k,v in counts.items())+""" · 70 wejść UI wśród PASS. Archiwum ma osobne kolumny w <a href="evidence/matrix.csv">CSV</a>. <a href="README.md">Raport</a></p>
<label>Filtr <input id=q type=search></label><label>Wynik VI <select id=s><option value="">Wszystkie</option><option>BLOCK</option><option>PASS</option><option>INCOMPLETE</option><option>NOT TESTED</option></select></label><output id=n></output>
<div><table><thead><tr><th>ID / zakres<th>Kontrola<th>VI<th>V lub BEFORE micro<th>Właściciel<th>Odtworzenie<th>Warunek zamknięcia<th>Dowód</tr></thead><tbody>"""
for x in sorted(rows,key=lambda x:['BLOCK','INCOMPLETE','PASS','NOT TESTED'].index(x[-9])):
    v,owner,rank,sha,repro,path,c,b,kind=map(h,x[-9:])
    page+=f'<tr data-v="{v}"><td>{h(x[0])}<br>{kind}<td>{h(x[1])}<td class="{v}">{v}<br>{rank}<td>{b or h(x[9])}<td>{owner}<td>{repro}<td>{c}<td><a href="evidence/{path}">{path.split("/")[-1]}</a></tr>'
(A/'index.html').write_text(page+"""</tbody></table></div><script>
const q=document.querySelector('#q'),s=document.querySelector('#s'),n=document.querySelector('#n')
function show(){let count=0;for(const row of document.querySelectorAll('tbody tr')){row.hidden=!!((s.value&&s.value!==row.dataset.v)||!row.textContent.toLowerCase().includes(q.value.toLowerCase()));if(!row.hidden)count++}n.textContent=count+' kontroli'}
q.oninput=s.onchange=show;show()</script></html>""")
