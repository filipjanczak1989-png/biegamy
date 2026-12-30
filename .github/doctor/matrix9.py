"""Rekonstrukcja wyłącznie migawki 1.4.2. Bez sieci."""
from pathlib import Path
import csv, json, html, collections
D=Path(__file__).resolve().parent
P=D/'nlb142'
E=P/'evidence'
sha='8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7'
def read(name):return (E/(name+'.txt')).read_text().splitlines()
def table(name):return [l.split(' | ') for l in (D/name).read_text().splitlines() if ' | ' in l][1:]
rows={}
for line in table('MACIERZ7.md'):
    id,task,old,*rest=line
    rows[id]=[task,old,'nieweryfikowalna','Poprzedni zakres bez pełnej kontrpróby na 1.4.2.','MACIERZ7.md',line[-1]]
assert len(rows)==196
def setrow(ids,log,detail,grade='działa częściowo'):
    for i in ids.split():
        rows[i][2:5]=[grade,detail,log]
lab='wyłącznie laboratoryjnie'
reg='regresja'
same='zachowana w całości'
for prefix,name,count in [('W','mobile133',20),('D','day133',9)]:
    lines=read(name)[1:]
    assert len(lines)==count
    for j,l in enumerate(lines,1):
        if ' ? ' not in l.split(' | ')[0] and 'Error' not in l:
            setrow(prefix+str(j).zfill(2),name,l+' • Tylko nawigacja. W = wejście, F5, próba offline.',lab)
setrow('D09','return7','F5 zamyka pusty formularz w 3/3 ścieżkach. Brak dowodu utraty wpisanych danych.',reg)
setrow('R01 Z13','scan6','PNG, anulowanie, ponowny OCR i jeden zapis 7315 m.',lab)
setrow('R03','calc133','5 km w 24:59. Stare 4:60, One 5:00. Izolowane formularze.','działa lepiej w One')
setrow('R04','calc133','5 km po 4:30 daje 22:30 w obu kontrolkach.',same)
setrow('R05 R16','legacy9 scan6','Pierwsze sumuje odcinki, ale pole dystansu zostaje na 0,40 po dodaniu 1 km. One zachowuje odcinki OCR. Brak porównania pełnej ręcznej edycji.')
setrow('R17 Z07 Z08','suite','Rozliczanie planu, rower i siła, postój na granicy roku. Kontrola logiki.',lab)
setrow('R12 R13','suite coverage6','Zgody na odczucia i odpowiedzi. Dawne wartości poza migracją.')
setrow('T01 T04 E05','access suite','Transfer tygodnia i ochrona wersji. Brak pełnego odbioru warsztatu.')
setrow('T12 T13','extra','Zgłoszenie i moderacja, cofnięcie przydziału, kontrola wersji.',lab)
setrow('T15 E10','access','Usunięcie konta i ponowny import bez wskrzeszenia.',lab)
setrow('T18','suite access','Paczka zdjęć i awatary z potwierdzeniem. Bez odbioru okładki.')
setrow('T20 E11','access','Drugi składnik dla ról z cudzymi danymi. Bez zewnętrznego dostawcy.',lab)
setrow('S04 S28','access suite','Przyszłe starty, osobne cele w dwóch miastach, wycofanie.')
setrow('S07 E01 E02','extra old','Rekordy, prognoza lub brak podstaw i CTL/ATL/TSB w One. Stare próby predykcji. Bez pełnego porównania modeli.')
setrow('S08 S09 S10','suite extra','Blokada i publikacja z wersją, reakcja, cofnięcie i stary kursor. Bez pełnego odbioru komentarzy.')
setrow('S11 S12 CM1 CM2','access extra','Tekst, zdjęcia i blokada rozmowy. Opis dawnej głosówki nie potwierdza odtworzenia.')
setrow('S13','extra','Odbiorca zastępczy działa, w konfiguracji Beta wysyłka wyłączona.',lab)
setrow('S18 S30','extra suite','Zgody i limity pojedynku, decyzja i remis. Nie potwierdzono każdego wyzwania grupowego.')
setrow('S23','trust.json','Znane nadwyżki i niedobory historycznej akcji. Szczegóły VI-01–04.',reg)
setrow('S24 S29','extra','Archiwum i kontrola regulaminu. Nie przenosi to automatycznie zgody rankingowej.')
setrow('S27 E24 Z26','suite extra old','144 identyfikatory i reguły, archiwum. Bez oględzin wszystkich grafik w przeglądarce.')
setrow('S31','suite','Zgoda wzajemna, znajomi i wspólne kategorie.',lab)
setrow('N08 N10','suite journey7','Zapis i korekta posiłku, daty i restart. Dawne posiłki nie są przenoszone.')
setrow('N09','suite','Brak pomiaru różny od zera. Nie sprawdzono wszystkich mikroelementów.')
setrow('U04 U05 Z33','suite','Wysłanie, awaria, rozłączenie i zdjęcie planu z zegarka na porcie testowym.',lab)
setrow('U06','access','Wariant prywatnej migracji Strava. Bez autoryzacji żywego konta.')
setrow('U09','suite access recheck','Powrót danych oraz kontrpróba lokalnego przełączenia po błędzie Caddy.')
setrow('E07 E08','access','Zamiast dawnego ekranu Dziś strona awaryjna i opcjonalny lokalny plan. Bez testu instalacji na urządzeniu.')
setrow('E09','access extra','Eksport własnej tożsamości i wiadomości, izolacja od cudzych pól.')
setrow('E12 Z22 Z23','extra counters6','Limit, wykluczenie World i zamknięta akcja Mikołajki. 219330 m po powtórzeniu.',lab)
setrow('Z01 Z02 Z03','journey7','Zapis sprzętu, archiwum, kalendarz, przywrócenie i F5.',lab)
setrow('Z04','equipment7','Stadion dopisuje 4257 m domyślnej bieżni. Jawny wybór butów daje zero.',reg)
setrow('Z05','equipment7','Ulica dopisuje 40000 m trenażerowi. Jawny wybór roweru daje zero.',reg)
setrow('Z09 Z17','suite','Dwa wysiłki przy zmianie czasu i poniedziałek po północy, jawna zmiana dnia.',lab)
setrow('Z12','scan6','Próba Heritage po TCX, OCR i odcinkach.',lab)
setrow('Z15','years6','1800 identyfikatorów dwukrotnie. 372 pozycje wyłącznie w historii.',lab)
setrow('Z16','history9 people7','Cztery osoby, cztery lata, korekta, rozkłady okresów, kontrola zamiany właścicieli.',lab)
setrow('Z19 Z20 Z21','trust.json','Historyczna akcja. Po zmianie decyzji, wycofaniu i korekcie saldo wymaga uzgodnienia.',reg)
setrow('Z24','deletion4','Ulica Fabianka. Osiem wariantów usunięcia, w tym po utracie roli.',lab)
setrow('Z25 Z27','suite extra','Gablota po restarcie i zmianie konta, ocena po korekcie.',lab)
setrow('Z29','suite','Wycofany przyszły start znika przy dogrywce.',lab)
setrow('Z30 Z34','extra','Osoba trzecia nie otrzymuje zdjęcia, kontrola okresu zgody.',lab)
setrow('Z35','race7','2710 → 2650 → DNF → 2700 s, trzy podsumowania.',lab)
def add(id,task,proof,detail,grade=lab,owner='K1',old='kontrola One'):
    assert id not in rows
    rows[id]=[task,old,grade,detail,proof,owner]
for id,name,detail in [
 ('VI-01','Rozliczyć jeden bieg z trzech źródeł','Po wyborze 4257 m w One i 12771 m w akcji. Zostaw nie uzgadnia sum.'),
 ('VI-02','Odwrócić decyzję po wyłączeniu kopii','Trzy odrębne wpisy po decyzji, akcja ma o 8514 m mniej.'),
 ('VI-03','Rozliczyć metr w raporcie operatora','Raport 8514 m poprawiony. SQL nadal wyświetla 8,51 km.'),
 ('VI-04','Usunąć wpis u źródła','Akcja 0 m, One 4257 m po ponowieniu. Potrzebny konflikt.'),
 ('M5','Skorygować dystans o pojedyncze metry','5021 m wraca jako 5020 m.'),
 ('W5','Wycofać i przywrócić skorygowany wpis','Podczas wycofania 0 wobec 5020 m. Po przywróceniu nadal brak metra.'),
 ('D5','Skorygować datę w źródle','4257 m po obu stronach, różne okresy w 8/11 obserwacji.')]:
    add(id,name,'trust.json',detail,reg if id!='VI-03' else 'działa częściowo',old='Dla Fabianka')
add('O9','Zachować źródło przy zmianie kolejności','order4','W 4/6 dogrywek inne źródło niż w paczce, 4257 m w 12/12.', 'działa częściowo')
for i,(name,log,detail) in enumerate([
 ('Odświeżyć sparowanie telefonu','extra','Kod jednorazowy i utrata roli. Bez telefonu fizycznego.'),
 ('Ponowić bieg z telefonu','extra','Drugi telefon i plik, jedno wykonanie.'),
 ('Odrzucić przyszły bieg','extra','NR02-02 na dwóch poziomach.'),
 ('Dopasować plan do telefonu','extra','NR02-01 automatycznie lub jawny wybór.'),
 ('Zachować prywatność trasy','extra','Dodatkowe punkty odrzucane.'),
 ('Wygasić uprawnienia operatora','access','Zmiana roli unieważnia sesję.'),
 ('Odmówić odtworzenia cofniętej zgody','access','Starsza kopia powtarza cofnięcie.'),
 ('Odzyskać przerwany import','access','Ponowienie na tych samych kontach.'),
 ('Przenieść wiadomość po cofnięciu','access','Opis zastępuje treść cofniętej wiadomości.'),
 ('Odczytać licznik po 30 nowszych wiadomościach','extra','Odświeżenie i restart.'),
 ('Zarządzać zdjęciem po odwołaniu moderatora','extra','Odmowa starej decyzji.'),
 ('Przejrzeć kronikę','access extra','Strony historii i archiwum z zachowaniem kolejności.'),
 ('Zestawić dzień, tydzień i rekord','compare8','Wzorzec i dziennik, m.in. 4257 i 10000 m.'),
 ('Odróżnić drużynę i wpłatę','extra','Miasto, źródła i brak automatycznego potwierdzenia wpłaty.'),
 ('Wstrzymać udział w Ulicy','suite','Wznowienie nie mnoży kilometrów.'),
 ('Oddzielić zapis wirtualny','extra','Kilometry World poza zbiórką.'),
 ('Rozdzielić historię zależnie od zgody','history9','49 oczekujących bez publikacji w dzienniku.'),
 ('Przywrócić kopię po zmianie dystansu','history9','Kopia po korekcie i niezależna przed korektą.'),
 ('Odwołać dostęp do zdrowia','suite','Oddzielne zakresy tętna, ocen i żywienia.'),
 ('Wykryć podmianę osoby w raporcie','people7','Podmienione okresy wykryte mimo poprawnych sum.')],1):
    add(f'A{i:02}',name,log,detail)
gaps=[json.loads(l) for l in read('coverage6')]
assert len(gaps)==30 and all(g['match'] and g['reason'] for g in gaps)
fix={}
for g,(id,name,loc,field,priority,owner,criterion) in zip(gaps,table('PRZEWAGI6.md'),strict=True):
    assert (id,loc,field)==(g['id'],g['loc'],g['field'])
    add('H'+id,'Migracja · '+name,'coverage6',field+' — '+g['reason'],'brak','K1 + '+owner,loc)
    fix['H'+id]=(priority,criterion)
for key,num in {'T06':2,'T07':3,'T08':1,'CN8':1,'S02':26,'S03':27,'S14':16,'S19':19,'S20':20,'S25':14,'S26':29,'N07':17,'E25':21}.items():
    setrow(key,'coverage6','Ograniczenie ciągłości. '+rows[f'H{num:02}'][3]+'. Bieżąca obsługa poza oceną.')
setrow('W18','mobile133 sport','Wejście do powiadomień. Licznik i pierwsza strona dla 10, 100, 1000 odpowiedzi.',lab)
setrow('R06 R10 E26','sport gaps','Start treningowy i link w kontrakcie. Odrzucony URL z parametrami wskazany jako niezapisany.',lab)
setrow('R07 R09 R11','gaps coverage6','Podział starszego wpisu sygnalizuje pominięcie pola. Nie potwierdzono ponownego pozyskania danych.')
setrow('R15','sport suite','Start znany tylko z dnia, konflikt z ręcznym wpisem, wcześniejsze błędne przesunięcie godziny.',lab)
setrow('T10','sport','Ocena i odpowiedź przy GPX i FIT, wycofanie zgody i przywrócenie.',lab)
setrow('T11','coverage6','Wyłączenie urazów i ankiety z migracji do czasu zgody.')
setrow('T16 S16 S17','scope.json','Dane kontaktowe lub preferencje raportów poza paczką. Nie wysyłano korespondencji.')
setrow('T21','scope.json','okienko_pamiec i okienko_v2_rozmowa zostają w pierwszym systemie.')
setrow('S22','scope.json','Konkurs i zgłoszenia do zamknięcia w starym systemie.')
setrow('N02','food','Stary lookupBarcode z odpowiedzią syntetyczną. Wyszukanie EAN w lokalnym zbiorze One nie zwraca pozycji. Bez sprzętu i zewnętrznej usługi.')
setrow('N03','food suite','Po nazwie Agrest 44 kcal/100 g z lokalnej biblioteki USDA. Brak dowodu równoległego OFF.')
setrow('N05','coverage6 suite','One udostępnia przepisy biblioteki, nie potwierdzono generowania według składników.', 'nieweryfikowalna')
setrow('U01 U02 U03 U07 E22','sport','Intervals w laboratorium. Powiązanie, źródło, powiadomienia i ponowne pobranie.',lab)
setrow('E03','sport suite','Kalendarz odróżnia wykonanie i pozaplanowy bieg. Bez potwierdzenia tożsamości starej miary.')
setrow('E15','scope.json','gra_konto, gra_rundy i gra_wyniki poza migracją.')
setrow('E23 Z28','sport','Wynik zawodów w podsumowaniach obu ról. Brak pełnego odbioru zapisu na imprezę.')
setrow('E27','sport gaps coverage6','Czas ruchu w podziale i rachunku. Dawne szczegóły z zegarka nie mają pełnego pokrycia.')
setrow('E28 Z14','draft gaps','Adapter przywraca trzy odcinki i tempo po zamknięciu karty. Dawny test statyczny X03 nie rozpoznaje adaptera. Bez E2E całego formularza.')
setrow('Z06','sport','Bieżnia wyłączona z rekordu i prognozy.',lab)
setrow('Z10','sport','Powiadomienia Intervals i import FIT z dwóch urządzeń. Bez łącznej próby kolizji.')
setrow('Z11','sport','Import GPX po restarcie nie dubluje treningu. Bez próby w tygodniu przejścia.')
setrow('Z18','sport','RC2-06. Poranne i wieczorne 5 km wchodzą osobno. Powtórzenie odrzucone.',lab)
setrow('Z31','sport','Konflikt wersji obu kart i ochrona zmienionych jednostek. Bez pełnego cofnięcia.')
setrow('Z32','journey7','Powrót do tygodnia z porównywarki i wejście w dziennik.',lab)
for n,(field,task) in enumerate([
 ('zgody','Przenieść zgodę bez ponownego pytania'),('profile_posts','Otworzyć dawną galerię profilu'),('moderatorzy','Przenieść uprawnienie moderatora'),('moderacja_dziennik','Odczytać starą decyzję moderacji'),('komentarze_zgloszenia','Odtworzyć wątek zgłoszenia'),('akcja_bieg_zgody','Wykazać zgodę na dawny bieg'),('akcja_ulica','Obejrzeć dawny stan ulicy'),('akcja_firmy_zgloszenia','Dokończyć zgłoszenie firmy'),('akcja_wyprawa_slad','Pobrać ślad dawnej wyprawy'),('akcja_bieg_wyniki_org','Odnaleźć wynik bez konta'),('radio_comments','Otworzyć dawną dyskusję w radiu'),('przepisy_reczne','Odzyskać przepis własny'),('notifications','Przejrzeć powiadomienia sprzed migracji'),('push_subscriptions','Zachować subskrypcję telefonu')],1):
    r=next(x for x in json.loads((E/'scope.json').read_text())['all'] if x['key']==field)
    assert r['policy'] in ['zostaje','technika']
    add(f'B{n:02}',task,'scope.json',field+' • '+r['reason'],'zastąpiona świadomie' if n<=3 else 'brak',old='mapa źródła')

top=[
('VI-01','P0','Po decyzji operatora suma 4257 lub jawny wyjątek w księdze.'),
('VI-02','P0','Odwrócenie wymusza ponowne rozliczenie albo blokuje zamknięcie.'),
('W5','P0','Wycofany wkład wyjaśniony i rozliczony po wznowieniu.'),
('D5','P1','Prawidłowy dzień we wszystkich okresach lub oznaczony konflikt.'),
('VI-04','P1','Brak w źródle ma jawny stan i decyzję osoby.'),
('M5','P1','5021 m wraca jako 5021 m.'),
('O9','P1','Stały identyfikator albo widoczne uzasadnienie wyboru źródła.'),
('VI-03','P1','SQL zwraca też 8514 m przed formatowaniem.'),
('Z04','P1','Bez wyboru urządzenia stadion daje bieżni 0 m.'),
('Z05','P1','Bez wyboru urządzenia ulica daje trenażerowi 0 m.'),
('D09','P2','Po F5 formularz zostaje otwarty albo aplikacja wyjaśnia powrót.')]
for n in [5,6,8,10,11,12,4,7,21,22,3,2,9,13,15,17,18,26,29]:
    id=f'H{n:02}'
    top.append((id,*fix[id]))
assert len(set(i for i,_,_ in top))==30
rank={id:(j,p,c) for j,(id,p,c) in enumerate(top,1)}
# RC XIV. Pierwotne dowody pozostają na 3f5d9efa.
for n,(task,old,status,proof,detail) in enumerate([
 ('Licznik na karcie za 48 godzin','trener.html:3241,3303','brak','old14 goals14','Po przesunięciu przez zawodniczkę wpis jest w historii, w panelu brak licznika.'),
 ('Odszukać zmianę konkretnej jednostki','trener.html:3303','obecna','goals14','Plan i wykonanie → jednostka → Historia zmian. Przesunięcie 24 na 25 XII.'),
 ('Otworzyć ankietę startową z karty','trener.html:3433','brak','coach14 coverage6','Strona ankiety pozostaje w pierwszej aplikacji. Brak przypięcia w karcie One.'),
 ('Ponownie użyć wytycznych generatora','trener.html:1389,1641','działa częściowo','coach14 scope.json','Warsztat planów → Ułóż szkic generatorem. Są parametry, brak trwałego briefu osoby.'),
 ('Redagować i udostępnić raport AI','trener.html:6031,6082,6117','brak','coach14 coverage6','Raport sezonu nie ma ścieżki redakcji, wysyłki i cofnięcia dawnego raportu AI.'),
 ('Nagrać głosówkę w rozmowie','trener.html:5411','brak','coach14','Rozmowy → osoba. Tekst i zdjęcie, bez nagrywania wiadomości.'),
 ('Odtworzyć dawną głosówkę','trener.html:5441','działa częściowo','access coach14','Zachowana informacja i czas, brak odtwarzania dźwięku w One.'),
 ('Dotrzeć do udostępnionego zgłoszenia bólu','trener.html:3227','ukryta warunkowo','live14 suite14','Przycisk pojawia się po udostępnieniu i przeładowaniu. Wymaga zakresu i danych.'),
 ('Zobaczyć nowe zgłoszenie bez F5','trener.html:4400,4482','regresja','live14 old14','Po 65 s brak odczytu noweBole. Serwer i odświeżony pulpit pokazują 1.'),
 ('Zachować prywatne notatki w migracji','trener.html:7644','działa częściowo','goals14 coverage6','Dawna notatka pominięta. Nowa notatka One przetrwała dwie dogrywki bez duplikacji.'),
 ('Zachować relację i cofnięcie zgody','prosby_trenera','wyłącznie laboratoryjnie','goals14','Przyjęta relacja działa. Bez potwierdzenia stan czeka. Dogrywka nie przywraca dostępu.'),
 ('Dograć historię przy istniejących celach','kontrola One','wyłącznie laboratoryjnie','goals14','Osobny cel zawodniczki i tablica czterech tygodni zachowane.'),
 ('Eksportować cele oraz kolejność','kontrola One','wyłącznie laboratoryjnie','goals14','Dwie osoby z tą samą średnią i różną kolejnością. Eksport sekcji danych zachowuje wartości przed edycją.'),
 ('Odtworzyć cele z kopii serwera','kontrola One','wyłącznie laboratoryjnie','goals14','Odtworzenie pięciu baz z potwierdzeniem rejestru. Kontrola identyfikatorów i zerowego tygodnia.'),
 ('Aktualizować bazy z 1.4.0','kontrola One','wyłącznie laboratoryjnie','goals14','Uruchomienie 1.4.2 na syntetycznych bazach 1.4.0 i restart, cele zachowane.'),
 ('Zmienić tylko nazwę bloku sezonu','kontrola One','regresja','live14 goals14','Znikają cele poszczególnych tygodni, pozostaje średnia 26500 m. Po restarcie i w eksporcie nadal brak listy.'),
 ('Jawnie zastąpić cały blok','kontrola One','wyłącznie laboratoryjnie','goals14','Nowa lista trwała po restarcie. Zakaz dla zawodnika i konflikt starej wersji.')],1):
    add(f'XIV-{n:02}',task,proof,detail,status,'K1',old)
setrow('T09','coach14 scope.json','Parametry szkicu w warsztacie, brak przeniesienia klaudiusz_brief. Nie sprawdzono całego dawnego ekranu.')
setrow('CM1','coach14 access','Metadane nagrania, brak nowej głosówki i odtwarzania historycznego pliku.')

cols=['ID','Czynność / ślad źródłowy','Pierwsze','Ocena','Zakres dowodu One 1.4.2','Dowód','Proponowany właściciel','TOP','Priorytet','Warunek']
data=[]
for id,(task,old,grade,detail,proof,owner) in rows.items():
    if owner[:1].isdigit():owner=owner[1:].strip()
    if id in ('Z04','Z05'):owner='K1 / sprzęt'
    if id=='D09':owner='A2'
    data.append([id,task,old,grade,detail,proof,owner,*rank.get(id,('','',''))])
with (P/'funkcje.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f,delimiter=';')
    w.writerow(cols)
    w.writerows(data)
esc=html.escape
def proofLink(v):
    fn=v if '.' in v else v+'.txt'
    if fn=='MACIERZ7.md':return 'archiwum MACIERZ7'
    assert (E/fn).is_file()
    return f'<a href="evidence/{fn}">{v}</a>'
def row(x):
    return '<tr>'+''.join('<td>'+(' '.join(map(proofLink,v.split())) if i==5 else esc(str(v)))+'</td>' for i,v in enumerate(x))+'</tr>'
counts=collections.Counter(x[3] for x in data)
print(counts,len(data))
page="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Przejście na One · 1.4.2</title>
<style>body{margin:2%;color:#152734;background:#f6f7fa;font:16px/1.45 system-ui}header{background:#142333;color:white;padding:22px;border-left:7px solid #ff7b32}h1{margin:0;font-size:26px}code{overflow-wrap:anywhere}input,select,button{padding:10px;font:inherit;max-width:100%}nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:15px 0}main{overflow:auto;max-height:68vh}table{border-collapse:collapse;min-width:1210px;font-size:14px}td,th{padding:10px;vertical-align:top;text-align:left}th{position:sticky;top:0;background:#20384b;color:white}td:nth-child(4){font-weight:bold;color:#8a340c}td:nth-child(2){min-width:190px}td:nth-child(5){min-width:260px}tr:nth-child(odd){background:white}a{color:#075695}tr:hover{background:#fff2dc}</style>
<header>RELEASE DOCTOR · KANDYDAT DO PRÓB · BLOCK<h1>Co zostaje w pierwszym BiegaMy?</h1><code>"""+sha+"""</code></header>
<p>„Brak” przy H lub B oznacza wyłączenie z migracji. Laboratorium obejmuje tylko opisaną próbę. W kolumnie Pierwsze „kod” oznacza ślad źródłowy, ? brak potwierdzenia. Wiersze W i D sprawdzają nawigację. Liczba kontroli nie jest liczbą niezależnych funkcji. <a href="RC14.md">RC XIV · rejestr</a> · <a href="funkcje.csv">CSV</a> · <a href="MIGRACJA.md">Rozliczenie</a></p>
<nav><input id="q" aria-label="Szukaj" placeholder="np. sprzęt, zgoda, D5"><select aria-label="Ocena" id="s"><option value="">Każda ocena</option>"""+''.join(f'<option value="{k}">{k} ({v})</option>' for k,v in counts.items())+"""</select><label><input id="top" type="checkbox"> TOP 30 sprzed RC XIV</label><button id="reset">Wyczyść</button><output aria-live="polite"></output></nav>
<main><table><thead><tr>"""+''.join('<th>'+v+'</th>' for v in cols)+"""</tr></thead><tbody>"""+''.join(row(x) for x in sorted(data,key=lambda x:x[7] or 999))+"""</tbody></table></main>
<script>
const find=s=>document.querySelector(s),q=find('#q'),s=find('#s'),t=find('#top'),r=[...document.querySelectorAll('tbody tr')];
function update(){let n=0;for(let x of r){x.hidden=(t.checked&&!x.cells[7].textContent)||(s.value&&x.cells[3].textContent!==s.value)||!x.textContent.toLowerCase().includes(q.value.toLowerCase());if(!x.hidden)n++}find('output').value=n+' / '+r.length;find('main').scrollTop=0}
find('nav').oninput=update;find('#reset').onclick=()=>{q.value=s.value='';t.checked=false;update()};update()
</script></html>"""
(P/'index.html').write_text(page)
with (P/'TOP30.md').open('w') as f:
    print('# 30 barier przejścia\n\nPierwsze miejsca dotyczą rozliczeń. H to luki w transferze, także celowe ograniczenia prywatności. Nie wolno ich obchodzić.\n\nNr | ID | Skutek | Priorytet | Właściciel | Odbiór | Dowód\n---|---|---|---|---|---|---',file=f)
    for x in sorted((x for x in data if x[7]),key=lambda x:x[7]):
        print(' | '.join(str(x[i]) for i in [7,0,1,8,6,9,5]),file=f)
