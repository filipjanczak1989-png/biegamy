"""Rejestr dowodów 1.4.4. Nie przenosi wyników z 1.4.2."""
from pathlib import Path
import csv,json,html,collections
P=Path(__file__).resolve().parent
def read(p):return (P/p).read_text(encoding='utf8')
def load(p):return json.loads(read(p))
def lines(p):return [json.loads(x) for x in read(p).splitlines() if x.startswith('{')]
S='e770292384c13fb8a69a72b2d4702ec649bf8480'
meta=load('ready/doctor.json')
trust=load('ready/trust/summary.json')
rc=load('rc14/results.json')
assert S==meta['product']==trust['sha']==rc['product']==load('scope.json')['sha']
assert not trust['toolDirty'] and trust['tool']==rc['doctor']==meta['tools']
assert rc['status']=='PASS' and len(meta['steps'])==13 and meta['status']=='BLOCK'
assert all(v['status'] in ['PASS','BLOCK'] for v in meta['steps'].values())
assert 'RC14-UI []' in read('rc14/live14.txt')
with (P.parent/'nlb142/funkcje.csv').open(encoding='utf-8-sig') as f:
    h,*old=csv.reader(f,delimiter=';')
keys={x[0]:x for x in old}
assert len(keys)==len(old)==285
results={}
def mark(ids,state,note,files):
    for k in ids.split():
        assert k in keys
        for p in files.split():assert (P/p).is_file()
        results[k]=(state,note,files)
def ok(ids,note,files):mark(ids,'PASS',note,files)
def bad(ids,note,files):mark(ids,'BLOCK',note,files)
def part(ids,note,files):mark(ids,'CZĘŚCIOWO',note,files)
for x in lines('ready/coverage6.txt'):
    assert x['match'] and x['reason']
    mark('H'+x['id'],'POZA IMPORTEM',x['field']+' — '+x['reason'],'ready/coverage6.txt')
rules={x['key']:x for x in load('scope.json')['all']}
for i in range(1,15):
    k=f'B{i:02}'
    t=keys[k][4].split(' • ')[0]
    assert rules[t]['policy'] in ['zostaje','technika']
    mark(k,'POZA IMPORTEM',t+' — '+rules[t]['reason'],'scope.json')
for k,i in dict(T06=2,T07=3,T08=1,T11=9,CN8=1,S02=26,S03=27,S14=16,S19=19,S20=20,S25=14,S26=29,N07=17,E25=21,R07=6,R09=15,R11=7,R12=5,R13=4,N08=11,N10=11,X=13).items():
    part('XIV-05' if k=='X' else k,'Historia poza transferem. '+results[f'H{i:02}'][1],'ready/coverage6.txt')
ok('XIV-08 XIV-09','Jedno zgłoszenie bez F5 w oknie 65 s, jeden odczyt. Po F5 nadal jedno.','rc14/live14.txt more/suite.txt')
ok('XIV-16','Baza II. Po edycji nazwy i restarcie także eksport zachował 30001, 0, 41002, 34997 m.','rc14/goals14.txt rc14/live14.txt')
ok('XIV-12 XIV-13 XIV-14 XIV-15 XIV-17','Cele własne i sezon, aktualizacja baz 1.4.0, eksport sekcji, odtworzenie i dogrywki. Bez instalatora.','rc14/goals14.txt')
ok('XIV-02','W historii jednostki zmiana 24 → 25 XII.','rc14/goals14.txt')
part('XIV-01','Historia jednostki jest, w odpowiedzi zespołu brak odrębnego licznika 48 h.','rc14/goals14.txt')
part('XIV-10 XIV-11','Prywatna notatka źródłowa pominięta, notatka One raz. Cofnięcie zachowane, brak pełnej chronologii.','rc14/goals14.txt ready/coverage6.txt')
part('XIV-03 XIV-04','Widok karty i generatora. Nie potwierdzono przypiętej ankiety ani trwałych wytycznych.','more/coach14.txt ready/coverage6.txt')
part('XIV-06 XIV-07 CM1','W badanym wątku zdjęcia, zero elementów audio. RC2-07 potwierdza opis dawnego nagrania.','more/coach14.txt more/access.txt')
ok('Z15','1800 × 2, bez brakujących ID, 622 biegi, 806 pozostałych, 372 w historii.','ready/years6.txt')
ok('Z16 A17 A18 A20','4 osoby i 4 lata, weryfikacja okresów, zgód, korekty i dwóch kopii. Wykryto podmianę okresów mimo zgodnej sumy.','ready/history9.txt ready/people7.txt')
ok('Z35','10 km, 2710 → 2650 → DNF → 2700 s, trzy podsumowania.','ready/race7.txt')
ok('Z24','Ulica Fabianka 8/8. Anonimowo 4257 albo 0 m.','ready/trust/deletion4.log')
ok('E12 Z22 Z23','Limit z uwzględnieniem spaceru, Mikołajki 219330 m bez zmiany po powtórzeniu.','ready/trust/counters6.log more/extra.txt')
ok('A13','Warszawa, dzień i tydzień, ręczne 5 km w 1450 s.','ready/trust/compare8.log')
bad('Z19 Z20 S23 VI-01 VI-02','Dla Fabianka. Jeden bieg +8514 m do wyłączenia, po zmianie na trzy −8514 m.','ready/trust/undo.log')
part('VI-03','Operator widzi 8514 m, wydruk SQL zaokrągla do 8,51 km.','ready/trust/undo.log')
bad('W5 M5 Z21','Po wyrównaniu 5020 zamiast 5021 m. Po wycofaniu 5020 zamiast 0.','ready/trust/edit.log')
bad('D5','W 8 z 11 stanów różne okresy, w każdym suma 4257 m.','ready/trust/date.log')
bad('VI-04','Po usunięciu źródła i dwóch importach One 4257, akcja 0. Wymaga rozstrzygnięcia.','ready/trust/remove.log')
bad('O9','12/12 po 4257 m, 4/6 dogrywek z innym źródłem reprezentującym bieg.','ready/order4.txt')
bad('Z04 Z05','Stadion dopisuje bieżni 4257 m, ulica trenażerowi 40000 m. Wybór jawny daje 0.','ready/equipment7.txt')
ok('Z01 Z02 Z03','Zapis, archiwizacja i przywrócenie sprzętu po zmianie ekranu i F5.','ready/journey7.txt')
ok('R01 Z12 Z13','Lokalny OCR, anulowanie, ponowienie, jeden wpis 7315 m i Heritage po TCX.','ready/scan6.txt')
ok('R03 R04','5 km w 24:59 daje 5:00, tempo 4:30 daje 22:30.','ready/calc133.txt')
part('R05 R16','Odcinki i suma w izolowanym dawnym formularzu, w One po OCR.','ready/legacy9.txt ready/scan6.txt')
part('Z14 E28','Statyczna próba X03 nie rozpoznaje adaptera. Próba adaptera w Chromium udana.','more/gaps.txt more/draft.txt')
part('N02 N03','EAN z odpowiedzią syntetyczną w starej aplikacji. W One wyszukiwanie produktu po nazwie.','more/food9.txt')
part('U09','Powrót danych sprawdzony. Caddy w grupie FAIL, 1/1 oddzielnie z nowym HOME i XDG.','more/access.txt more/caddy.txt more/suite.txt')
for prefix,num,file,skip in [('W',20,'mobile133',1),('D',8,'day133',1)]:
    path='more/'+file+'.txt'
    seq=read(path).splitlines()[skip:skip+num]
    assert len(seq)==num and all(' ? ' not in x for x in seq)
    for i,x in enumerate(seq,1):
        mark(f'{prefix}{i:02}','OBSERWACJA',x,path)
bad('D09','Trzy próby F5 zamknęły pusty formularz. Nie badano utraty wpisanej treści.','ready/return7.txt more/day133.txt')
# Wiąż wyłącznie wykonane, zielone próby po nazwie. Nigdy nie dziedzicz wyniku całej grupy.
for line in """PASS|suite|Z07|rower i siła z planu trenera
PASS|suite|Z09|czas letni i zimowy
PASS|suite|Z17|całe przejście: poniedziałkowy
PASS|suite|Z29|starty: przyszły zapis
PASS|suite|Z33|koniec współpracy, rozłączenie
PASS|suite|Z25|korekta wpływa na raport
PASS|suite|Z26|144 identyfikatory
PASS|suite|A15|Pauza ukrywa
PASS|suite|R17|reguły wykonania
PASS|suite|S04|zapis na zawody tworzy
PASS|sport|T10|odczucia i odpowiedź trenera
PASS|sport|Z06|RC2-04:
PASS|sport|Z18|RC2-06:
PASS|sport|U02 U07 E22|import: cała historia
PASS|extra|A02|bieg zapisuje się raz
PASS|extra|A03|NR02-02: trening
PASS|extra|A04|NR02-01:
PASS|extra|A05|zamknięta lista pól
PASS|extra|A14|Miasto · źródła
PASS|extra|A16|wspólny limit, odrębne
PASS|extra|Z30|nikt poza rozmową
PASS|access|A07|odtworzona kopia: serwer
PASS|access|A08|przerwanie w dowolnym miejscu:
PASS|access|A09|RC2-07:
PASS|access|A19|cofnięcie zgody na dane o zdrowiu:
PASS|access|S28|S28 i rozliczenie
PASS|access|T15 E10|usunięte w One
PASS|access|T20 E11|role z dostępem
CZĘŚCIOWO|access|E07 E08|plan bez internetu
CZĘŚCIOWO|access|E09|eksport tożsamości
CZĘŚCIOWO|access|T18|paczka zdjęć: tylko
CZĘŚCIOWO|access|U06|wariant prywatny: Strava
CZĘŚCIOWO|access|S31|porównanie z koleżanką
CZĘŚCIOWO|extra|S08 S11|zerwana znajomość
CZĘŚCIOWO|extra|S12 CM2 Z34|zdjęcie w rozmowie trener
CZĘŚCIOWO|extra|T12 T13|moderator nie odtwarza
CZĘŚCIOWO|extra|S07 E01 E02|profil, rekordy i prognozy
CZĘŚCIOWO|extra|S24 S29|wydarzenie HTTP
CZĘŚCIOWO|extra|Z27|pełny cykl korekt
CZĘŚCIOWO|extra|A01|łączenie: kod
CZĘŚCIOWO|sport|Z10 U03|odbiór według INTERVALS_RC2
CZĘŚCIOWO|sport|Z11|RC3-07: plik GPX
CZĘŚCIOWO|sport|Z31 E05|równoczesna edycja:
CZĘŚCIOWO|sport|U05|rozłączenie i usunięcie konta
CZĘŚCIOWO|suite|U04|włączenie: osobna zgoda
CZĘŚCIOWO|suite|E24 S27|144 identyfikatory
CZĘŚCIOWO|suite|T01|kopia tygodnia
CZĘŚCIOWO|suite|N09|składniki: brak
CZĘŚCIOWO|suite|N05|biblioteka: każdy
CZĘŚCIOWO|suite|R15|godzinę cofa
CZĘŚCIOWO|suite|E03|Raport nie przypisuje
""".strip().splitlines():
    state,idsrc,ids,start=line.split('|')
    if not start:continue
    path='more/'+idsrc+'.txt'
    row=next(x for x in read(path).splitlines() if x.startswith('✔ '+start))
    mark(ids,state,row[2:].rsplit(' (',1)[0],path)
part('R10 E26','Odrzucony link z parametrami na liście pominiętych. Link prosty zaakceptowany.','more/gaps.txt')
part('E27','Czas ruchu w podziale. Nie potwierdzono pełnego importu dawnych szczegółów.','more/gaps.txt ready/coverage6.txt')
for key,fields in {'S22':['konkursy','konkurs_zgloszenia'],'E15':['gra_konto','gra_rundy','gra_wyniki'],'S16':['athletes'],'T21':['czeslaw_rozmowy']}.items():
    if all(t in rules and rules[t]['policy']=='zostaje' for t in fields):part(key,'Pozostają w starym systemie: '+', '.join(fields),'scope.json')
part('S16 S17','Preferencje raportów e-mail poza migracją. Nie sprawdzono wysyłki.','ready/coverage6.txt')
part('Z32','Otworzono porównywarkę i wrócono do ekranu dnia. Brak dowodu powrotu do wybranego tygodnia.','ready/journey7.txt')
part('S10','Edycja, reakcja, cofnięcie i stary kursor publikacji. Bez porównania wszystkich komentarzy treningowych.','more/extra.txt')
part('S18 S30','Dwie zgody, odmowa, korekta i remis. Bez pełnej ścieżki zaproszenia w UI.','more/suite.txt more/extra.txt')
part('Z28','Raport obu ról wymaga dopasowania i uwzględnia korektę. Bez pełnego porównania widoków.','more/suite.txt')
data=[]
for id,task,source,grade,detail,proof,owner,rank,priority,condition in old:
    state,note,files=results.get(id,('NOT TESTED','Brak bezpośredniej próby na tym SHA.',''))
    data.append([id,task,state,note,files,owner,priority,condition,grade,S])
header=['ID','Czynność','1.4.4','Zakres dowodu 1.4.4','Log','Właściciel','Priorytet historyczny','Warunek historyczny','Ocena 1.4.2','SHA 1.4.4']
with (P/'macierz.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f,delimiter=';',lineterminator='\n')
    w.writerow(header)
    w.writerows(data)
e=html.escape
stats=collections.Counter(r[2] for r in data)
page="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One 1.4.4 · 285 kontroli</title>
<style>body{font:16px/1.45 system-ui;margin:3vw;background:#121518;color:#eee}a,h1{color:#ffa455}td,th{padding:.7em;text-align:left;border-bottom:1px solid #49535c;vertical-align:top}table{border-collapse:collapse;min-width:920px}input,select{padding:.65em;font:inherit;max-width:90vw}section{overflow:auto}code{overflow-wrap:anywhere}tr[data-s=BLOCK]{background:#491d15}tr[data-s=PASS] td:nth-child(3){color:#81db9a}</style>
<h1>One 1.4.4 · 285 kontroli</h1><code>"""+S+"""</code><p>BLOCK dla odłączenia archiwum. PASS dotyczy tylko podanego zakresu. Obserwacja pokazuje nawigację. Wyłączenie z importu może chronić prywatność. Oceny historyczne są w <a href="macierz.csv">CSV</a>.</p><label>Filtr <input id="q" type="search"></label> <select aria-label="Stan" id="s"><option value="">Wszystkie</option>"""
page+=''.join(f'<option value="{k}">{k} ({v})</option>' for k,v in stats.items())+'</select> <output>285</output><section><table><thead><tr>'+''.join('<th>'+v+'</th>' for v in header[:6])+'</tr></thead><tbody>'
for r in data:
    page+='<tr data-s="'+r[2]+'">'+''.join('<td>'+(' '.join('<a href="'+e(a)+'">'+e(a.split('/')[-1])+'</a>' for a in v.split()) if i==4 else e(v))+'</td>' for i,v in enumerate(r[:6]))+'</tr>'
page+='''</tbody></table></section><script>const rows=[...document.querySelectorAll('tbody tr')],q=document.querySelector('#q'),s=document.querySelector('#s');document.oninput=()=>{let n=0;for(let r of rows){r.hidden=!!((s.value&&r.dataset.s!==s.value)||!r.textContent.toLowerCase().includes(q.value.toLowerCase()));if(!r.hidden)n++}document.querySelector('output').value=n}</script></html>'''
(P/'index.html').write_text(page)
print(stats)
