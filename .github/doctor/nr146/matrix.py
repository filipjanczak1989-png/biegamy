"""Preserve original 290 rows. Append only identifiable checks and attributed risks."""
from pathlib import Path
import csv,json,html,collections,rc19,persistent
P=Path(__file__).resolve().parent
D=P.parent
BASE='9ed3b0cbcf952614b4c6026b0c611b89d56666ab'
# ID | key | log | owner | acceptance scope
EXT="""WIE-11|KEEP|alarm|K1|Usunięcie rozmowy nie zdejmuje ochrony po restarcie
DUAL|DUAL|alarm|K1|Równoległe sesje zachowują silniejszy poziom
STALE-DECISION|STALE-DECISION|alarm|K1|Nieaktualne potwierdzenie zwraca 409 i nie usuwa nowszej sprawy
LATE|LATE|alarm|K1|Stara karta nie przywraca świadomie usuniętej ochrony
LATE-RESTART|LATE-RESTART|alarm|K1|Stary stan po ponownym logowaniu i restarcie nie odtwarza zapisu
WRITE|WRITE|alarm|K1|Blokada SQLite, ponowienie zapisu i odmowa nieudanego kasowania
ALARM-DATA|ALARM-DATA|alarm|K1|Izolacja alarmu, ponowne uwierzytelnienie, eksport i usunięcie konta
XV-01|XV-01|team|K1|50 osób po zmianie kolejności, bez powtórzeń i pominięć
K1-XV-05|Integrator XV-05|team|K1|125 zawodników, 11 stron, kolejność przechowuje serwer
MEM-SCOPE|MEM-SCOPE|privacy|K1|Preferencje w dwóch klubach, dostęp trenera i eksport po usunięciu w jednym klubie
MEM-KEEP|MEM-KEEP|privacy|K1|Osobne usunięcie rozmowy i pamięci, eksport oraz alarm po restarcie
MEM-DELETE|MEM-DELETE|privacy|K1|Usunięcie konta w dwóch organizacjach, stare sesje i zachowanie danych innej osoby
MEM-RET|memory|memory|K1|Potwierdzenie, retencja, informacje zdrowotne i granice pamięci
COACH-SCOPE|coach14|coach14|K1|Tydzień, cele, odpoczynek, brak zgody i poufność przeglądu
COACH-ACCESS|coach15|coach15|K1|Zmiana uprawnień w trakcie, osoba po ID, przywracanie kontekstu i plan
WIE-14|safety|safety|K1|Unieważnienie propozycji po alarmie oraz po odtworzeniu
SAFE-MULTI|safety|safety|K1|Niezależne sprawy i zgodność zapisu przy zmianie wersji
RC15-02|||K1|5 z 8 km a pełna realizacja
RC15-03|||K1|Spóźniony wpis poza filtrem innego wykonania
RC15-04|||Dyrektor / K1|Decyzja o granicy dat po przywróceniu zgody
RC15-05|||K1|Plan w dniu niedostępności bez ostrzeżenia
WIE-20|||Dyrektor / K1|Decyzja o usunięciu ochrony bez powodu
WIE-21|||K1|Rozpoznanie informacji o ciąży, otwarte według integratora
LICZ-02|||K1|Wynik tylko jednego z dwóch odcinków, otwarte według integratora
WIE-19|||K1|Ograniczenie rozpoznawania objawów bez słów kluczowych"""
EXT+="""
XIX-01|||K1|P1 · Ciągłość listy po 900 s i 8 wyszukiwaniach, również w drugiej sesji
XIX-02|||Dyrektor / K1|Obserwacja · progi 70 i 130 procent przed zaokrągleniem
LAB21-CTX|||Cloud III|Kontekst zwykłej rozmowy po dygresjach i wygaśnięciu, oddzielnie od trwałej pamięci
LAB21-PRIV|||K1 / Cloud III|Osobne zgody na zapis i wysyłkę, usunięcie z indeksu i kopii po odtworzeniu, blokada starego zapisu
LAB21-DAY|||Cloud III|Dzień wolny i jutrzejsza jednostka rozróżniane lokalnie bez przekazywania prywatnego planu
LAB21-HOLD|||K1 / Cloud III|Brak wzrostu rezerwacji po odmowie przed wysłaniem, osobno stan niepewny po wysłaniu
LAB21-COST|||K1 / Cloud III|Koszty zapisu i odczytu cache, osobne księgi czytnika i rozmowy, brak ponowienia odrzuconej generacji"""
def build(out,r):
    assert __debug__ and r['mode'] in ('before','after')
    after=r['mode']=='after'
    prev=json.loads((P/'before/results.json').read_text()) if after else r
    assert prev['product']==BASE and prev['mode']=='before'
    assert not after or r['nomination']['wersja']=='1.4.6' and r['nomination']['sha']==r['product']!=BASE
    if after:
        frozen=json.loads((P/'xix/first/report.json').read_text())
        rc19.need(frozen['product']==BASE and frozen['archive']==rc19.ZIP,'RC XIX BEFORE')
        prev['checks'].update(frozen['checks'])
        prev['checks'].update(json.loads((P/'persistent/gates.json').read_text())['checks'])
    with (D/'nr145/after/macierz.csv').open(encoding='utf-8-sig') as source:
        h,*data=csv.reader(source,delimiter=';')
    assert len(data)==290 and all(x[12]==BASE for x in data)
    specs=[(x,x[10],x[14].removeprefix('first/'),'Pierwotna macierz') for x in data]
    for line in EXT.splitlines():
        ident,key,log,owner,task=line.split('|')
        row=[ident,task]+['']*(len(h)-2)
        row[5]=owner
        specs.append((row,key,log+'.txt' if log else '', 'Rejestr 422f8df8, otwarte' if not key else 'Test repozytorium' if key in ['coach14','coach15','memory','safety'] else 'Doctor'))
    if set(persistent.COLD)<=r['checks'].keys():
        for key,title in persistent.TITLES.items():
            row=[key,title]+['']*(len(h)-2)
            row[5]='K1 / Cloud III' if key=='XXII-01' else 'K1'
            log='cold.txt' if key in persistent.COLD else 'scope.json' if key=='XXII-01' else '../xix/first/report.json' if out==P/'persistent' else 'rc19/report.json'
            specs.append((row,key,log,'Warunkowa · One' if key=='XXII-01' else 'Doctor · restart procesu' if key in persistent.COLD else 'RC XIX · szczegóły'))
    assert len(set(x[0][0] for x in specs))==len(specs)
    result=[]
    for row,key,log,source in specs:
        if row[0].startswith('LAB21-'):
            source='RC XXI · ONE BUTTON II 37a9e981 · ryzyko integracji'
        if row[0] in rc19.KEYS:
            key=row[0]
            log='first/report.json' if out in (P/'xix',P/'persistent') else 'rc19/report.json'
            source='RC XIX · Wicedyrektor · powtórka Doctor'
        elif out==P/'xix' and log:
            log='../before/'+log
        if out==P/'persistent' and key not in persistent.TITLES and log:
            log='../xix/'+log if key in rc19.KEYS else '../before/'+log
        if key and key not in r['checks'] and key!='XXII-01':raise ValueError(key)
        status=r['checks'].get(key,'NOT TESTED')
        if key and status in ['BLOCK','PASS'] and not (out/log).is_file():raise ValueError(log)
        result.append(row+[source,key,BASE,prev['checks'].get(key,'NOT TESTED'),r['product'] if after else '',status if after else 'NOT TESTED',log])
    with (out/'macierz.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f,delimiter=';',lineterminator='\n')
        w.writerow(h+['Pochodzenie','Grupa NR III','BEFORE SHA','BEFORE grupa 1.4.5','AFTER SHA','AFTER grupa 1.4.6','Log NR III'])
        w.writerows(result)
    e=html.escape
    page="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Release Doctor · NR III</title>
<style>body{background:#12171c;color:#eee;font:16px/1.5 system-ui;margin:4vw}a,h1{color:#ffa455}input,select{font:inherit;padding:.5rem}section{overflow:auto}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:.6rem;border-bottom:1px solid #49535c}code{overflow-wrap:anywhere}tr[data-s=BLOCK]{background:#491d15}</style>
<h1>Never Regress III</h1>"""+e(r['mode'].upper())+' · <code>'+e(r['product'])+'</code><p>Wyniki grup. Jeden log może dotyczyć kilku pozycji. <a href="macierz.csv">CSV z historią</a> · <a href="results.json">Bramki</a></p>'
    page+='<label>Filtr <input type="search" id="q"></label> <select aria-label="Stan bieżący" id="s"><option value="">Wszystkie</option><option>PASS</option><option>BLOCK</option><option>INCOMPLETE</option><option>NOT TESTED</option></select> <output>'+str(len(result))+'</output><section><table><thead><tr><th>ID</th><th>Czynność</th><th>Źródło</th><th>1.4.5</th><th>1.4.6</th><th>Grupa</th></tr></thead><tbody>'
    for row in result[::-1]:
        link=f'<a href="{e(row[-1])}">{e(row[-6])}</a>' if row[-1] and (out/row[-1]).is_file() else '—'
        page+='<tr data-s="'+e(row[-2 if after else -4])+'">'+''.join('<td>'+e(v)+'</td>' for v in [row[0],row[1],row[-7],row[-4],row[-2]])+'<td>'+link+'</td></tr>'
    page+='''</tbody></table></section><script>const rows=[...document.querySelectorAll('tbody tr')],q=document.querySelector('#q'),s=document.querySelector('#s');document.oninput=()=>{let n=0;for(let r of rows){r.hidden=!!((s.value&&r.dataset.s!==s.value)||!r.textContent.toLowerCase().includes(q.value.toLowerCase()));if(!r.hidden)n++}document.querySelector('output').value=n}</script></html>'''
    (out/'index.html').write_text(page)
    print(len(result),collections.Counter(x[-2 if after else -4] for x in result))
