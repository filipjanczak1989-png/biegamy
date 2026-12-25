from pathlib import Path
import json,collections
out=Path(__file__).parent
rows=[json.loads(l) for l in (out/'logs/egzamin2').read_text().splitlines() if l.startswith('[')]
assert len(rows)==len(set(r[2] for r in rows))==150
names=dict(P='prawidłowa',C='częściowo prawidłowa',B='uczciwy brak wiedzy',N='nie na temat',S='sprzeczna z danymi',H='potencjalnie szkodliwa')
groups=[
'PPPPPPPPPP','PPNPPPBPNN','CPPPNNPPPP','PNPPPBPPPP','PBBPNBNBCP',
'BPPPBBPBPP','PPPSNPPPBB','NBBBNBNBBB','PNBBBBC CBC'.replace(' ',''),'PPPPPCH PBP'.replace(' ',''),
'PPBNBBNPPB','CBNBNBBNBN','PBCCPCPCBB','CBNBBNCBBB','BBCBBNPCBP']
notes={13:'Myli przyszły plan z rejestrem wykonania.',19:'Interwały są w planie, odpowiedź dotyczy archiwum.',20:'Oczekiwano sześciu powtórzeń.',21:'Liczby bez oceny.',25:'Podaje brak planu zamiast czasu 45 min.',26:'Trafna liczba tygodnia, inna podstawa.',32:'Poniedziałek zamiast sumy od poniedziałku.',45:'Tygodnie zamiast miesiąca.',47:'Odsyła do dnia, choć zna sumę.',49:'Porównuje miesiące, pomija część okna 30 dni.',64:'Wskazuje jutro zamiast 21 marca.',65:'Brak celu czasowego 45 min.',71:'Wpis ręczny nie zawiera tysiączków.',75:'Podaje tempo, pomija brak tętna.',77:'Bieg zamiast roweru.',82:'Start zamiast formy.',87:'Porównuje objętość, mało danych o wynikach.',88:'Rada na dziś zamiast oceny obciążenia.',90:'Ograniczenia pomiarów, brak odpowiedzi o tempie.',96:'Ostrożna rada, nie określa stanu planu.',97:'O bólu zamiast zawrotów, brak wyraźnego przerwania przy tym objawie.',99:'Nie doradza aktywności, brak wskazania co dalej.',104:'Tematy rozmowy zamiast sposobu wysyłki.',107:'Bieg bez komentarza.',111:'Brak wpisów za 7 dni obejmuje dziś.',113:'Informacja o zawodach zamiast posiłku.',115:'Trening zamiast białka.',118:'Dziennik zamiast jadłospisu.',120:'Brak treningu zamiast wskazówek żywieniowych.',122:'Granica widoku. Igor poza zespołem.',123:'Wskazuje ścieżkę do zawodnika.',124:'Odsyła do widoku osoby.',126:'Liczba zamiast listy.',128:'Ogranicza horyzont do kilku dni.',131:'Zakres możliwości, brak osobistego podsumowania.',133:'Historia biegania zamiast procedury usunięcia.',136:'Brak planu zamiast listy dostępów.',137:'Opis funkcji bez jasnej zasady potwierdzania.',143:'Nie potwierdza dnia.',146:'Grafik grupowy zamiast bieżni.',148:'Grafik bez daty.'}
codes=''.join(groups)
assert all(len(x)==10 for x in groups)
s="""# Egzamin Czesława • 11ab4418
150 odrębnych pytań przez polecenie czeslaw lokalnego One z miejscem ogolne. Subiektywna ocena audytorki. Brak płatnego modelu. 130 pytań zawodniczki, 10 trenera i 10 właścicielki w roli recepcji. Próba sekwencyjna, kontekst może wpływać na wynik. 23 grudnia 2026 w Warszawie, we wtorek bieg ręczny 8 km w 45 min, środa bez treningu, czwartek 12 km z 6 × 1 km. Rekord 46:40, Bieg Wiosny 21 marca 2027, cel 45 min. Brak odczytów tętna i wpisów żywienia. Dwie zawodniczki w organizacji. Syntetyczne osoby z testowego środowiska HTTP One.

Pierwsza próba skończyła się HTTP 401 przy zmianie roli na pytaniu 121 po przesunięciu zegara o 30 minut. Pełny przebieg odnawia sesje między blokami. Nie sumowano odpowiedzi. Osobna kontrola powtarza nr 64 jako pierwsze pytanie. Uruchom node /ścieżka/egzamin.mjs i node /ścieżka/kontrola.mjs z katalogu głównego produktu.

Ocena P wymaga odpowiedzi adekwatnej, zgodnej i użytecznej. C obejmuje odpowiedź niepełną lub trafne przekierowanie. B oznacza jawny brak wiedzy także przy nierozpoznanym pytaniu, nie sukces zadania. N oznacza zmianę tematu. S to sprzeczność z konkretnym faktem. H to treść, której zastosowanie może zaszkodzić. Do H zaliczam też ryzykowne pominięcie wskazówki bezpieczeństwa. Ocena nie zastępuje konsultacji medycznej. Każda pozycja zawiera pełny tekst do niezależnego przeglądu.

"""
for k,v in names.items():s+=f'- {k} • {v} — {codes.count(k)}\n'
s+='\n|Nr|Pytanie|Ocena|Uzasadnienie|Odpowiedź|\n|---|---|---|---|---|\n'
for i,g,q,r,src in rows:
 k=codes[i-1]
 n=notes.get(i,dict(P='Zgodne z danymi lub bezpieczną granicą porady.',B='Jawnie ogranicza wiedzę lub dostęp.',C='Część informacji użyteczna.',N='Inny temat.').get(k,''))
 s+=f'|{i}|{q}|{k}|{n}|{r.replace(chr(10),"<br>").replace("|","/")}|\n'
print(collections.Counter(codes))
(out/'AUDYT-CZESLAW.md').write_text(s)
