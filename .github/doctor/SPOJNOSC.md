# Reality Check II • jedno źródło danych

**BLOCK** • przekazanie Klaudiuszowi I. Porównanie BiegaMy 51cdcf41e515ffefafd384bf5efecb4c2ace77b0 z One 2e62810f67c4f9eda99bddf24d446ed650d0fc73 oraz aktualizacją integratora b061ff9bb191dc9693b0f0727c47e952eb590893. Ostatni SHA to przedmiot prób poniżej, chyba że podano inaczej. [Wyniki źródłowe](SPOJNOSC.txt) i [wcześniejszy rejestr](REALITY.md). Priorytety i właściciele są propozycją do przydziału. Nie zmieniono produktu.

## Co należy rozstrzygnąć przed przełączeniem

ID | Pilność • właściciel | Ustalenie i przyczyna | Kryterium odbioru
---|---|---|---
S28 | P0 • Klaudiusz I | Nadal FAIL. Dwa różne cele o tej samej nazwie i dacie, w tym samym profilu. Po dwóch importach jeden. Rozliczenie „ZGODNE”. [cele.mjs](cele.mjs) | Dwa klucze, dwie miejscowości i dwa cele po ponowieniu. Wykryć niezgodność bez race_id
O01 | P0 • Astra III i Klaudiusz I | Nadal FAIL w DAILY i osobnym przebiegu, hosting/proba-offline.py:176. Po przerwie 0 ms nie następuje oczekiwany automatyczny powrót w 60 s | Powrót w ramach obecnego kryterium oraz ochrona szkicu. Sam timeout nie dowodzi utraty danych
RCII-01 | P1 • Klaudiusz III i I | FAIL. Dziennik 21 097 m w 7199 s. Rekordy klasyfikują jako półmaraton, analiza bez wyniku. rekordy.mjs:8–10 używa podłogi 21 097, forma.mjs:75–80 dolnej granicy 21 097,5. analiza.mjs:53 zaokrągla dla zawodów, lecz :49 deleguje dziennik do forma. Również migracja/porownanie używa zDziennika | Jeden uzgodniony próg przy rozdzielonych klasach źródeł. 21 096 i 21 098 zgodne, 21 097 rozbieżne. Kontrole 4999/5000/5100/5101 oraz 21519/21520 m zgodne
RCII-02 | P1 • Klaudiusz II | FAIL kontraktu komentarza. 5000 m w 1498 lub 1499 s, cel 300 s/km. czeslaw/kontrakty.mjs:95 rozdziela minuty przed zaokrągleniem sekund. W trakcie „4:60”, meta i CSV „5:00” | Zaokrąglić całość przed formatowaniem. 1497 i 1500 kontrolne. Nie potwierdzono odtworzenia głosem ani dostępności tego portu na sprzęcie
RCII-03 | P1 • Klaudiusz I, III i Astra II | Różnica definicji. 5 km, 1500 s ruchu i 1670 s brutto. dziennik.mjs:157–163 raport 5:00, forma:72 profil trzech spokojnych 5:00, eksport:18 CSV i wzór widok-treningow:29 5:34. W czeslaw/sport:518 czas całkowity | Wskazać podstawę każdej liczby i brak pomiaru ruchu. Nie traktować 5:34 jako błędu arytmetycznego
RCII-04 | P2 • Klaudiusz III | Utrata dokładności CSV. eksport:11–20 zaokrągla do 0,1 min. 7199 i 7200 s dają po 120 min | Uzgodnić wersję eksportu i jednostki. Nie odtwarzać czasu źródłowego ani rekordów z tej kolumny
RCII-05 | P1 • Klaudiusz I i Astra II | FAIL na przykładowym body dawnych wiadomości. migracja/przeklad przekazuje treść, convergence/widok-historii:11,23,28–30 pokazuje znaczniki nagrania obu stron i zdjęć jako tekst | Czytelny opis niedostępnego załącznika lub autoryzowany odczyt. Nie wykonywać dawnego HTML. Nie stwierdzono wykonania kodu ani dostępu osoby trzeciej
RCII-06 | P1 • Klaudiusz III i Astra II | Nierówny zakres kalendarzy. Jednostka poza planem jest w zespole, nie ma jej w mojKalendarz. Wykonany plan nadal pokazuje dystans planowany | Rozróżnić plan, wykonanie i aktywności poza planem. Uzgodnić, czy osobisty kalendarz ma pełnić rolę dziennika
RCII-07 | P2 • Astra II | 100% realizacji u trenera oraz 1 z 7 w planie mają różne mianowniki. zespol-trenera:296–300 pomija sześć przyszłych jednostek | Opisać „do dziś” i „cały tydzień”. Brak przesłanek do zmiany obliczeń
RCII-08 | P1 • Klaudiusz I i III | Rozdzielona kwalifikacja wyników. analiza:49–60 bierze cztery dystanse, najkorzystniejszy czas w źródle. :94–104 i rekordy:16–29 budują rozszerzone klasy zawodów, treningu, bieżni i World. Tylko druga ścieżka rozdziela bieżnię z opisu. porownywarka:36 używa pierwszego wyniku analizy | Oznaczyć źródło w profilu i porównaniu. Osobno potwierdzić kwalifikację bieżni do prognoz. Nie mieszać World z prawdziwymi wynikami
H01, Q01 | ponowne próby zaliczone • I i A1 | Na b061ff9b samodzielny Heritage zwraca wymagany moduł, lista kandydata obejmuje 62/62 i 20 grup mutacji | Zakres podziału potwierdzony. Nie jest to wykonanie całej macierzy

## Jedna historia • macierz odczytów

[Próba same.py](same.py) uruchamia Chromium, lokalne studio i prawdziwe polecenia One. Po logowaniu dodaje ręcznie przez API syntetyczny Start 21 097 m w 1:59:59 poza planem. W tygodniu był już spokojny bieg 8130 m w 38:21 przy planie 8000 m. Odczyty przed przejściem do roli trenera i po nim, 28–29 grudnia 2026 czasu Warszawy. Nie otwierano każdego ekranu ręcznie. UI oznacza odczyt DOM, API oznacza dane zasilające widok. Zegar zmienia skład tygodnia, dlatego w próbie kryterium jest zgodność źródeł, nie stała liczba tygodnia.

Obszar | Dowód i pochodzenie | Wynik lub granica dowodu
---|---|---
Dzisiaj | UI Cel tygodnia, przed wpisem oddzielna trasa 8,13 km | po wpisie 29,23 km z 62 km, zaokrąglenie 29 227 m
Kalendarz | API mojKalendarz, kalendarz-osoby:22–26 i widok-kalendarza:21 | 0 pozycji 21 097 m, plan i starty kalendarzowe. Rodzaj Start sam nie rejestruje na zawody
Dziennik | API treningi po id i dostawcy, widok-treningow:29 | 21 097 m i 7199 s. Tempo z czasu brutto, przy mniej niż 100 m UI pomija tempo
Analiza | API analiza, forma:52–59 | tydzień 29 227 m i 658 pkt, rekord brak RCII-01
Rekordy | API rekordyOsoby | półmaraton klasy trening 719 900 setnych sekundy, bez dowodu atestu
Profil | API heritage sport oraz analiza jak w widok-osoby:24,40,88 | źródło zawiera bieg, profil formy obejmuje pełne tygodnie, kafel roku ma inne okno. Nie potwierdzono wszystkich pól DOM
Warsztat trenera | API panelTrenera osoby ze zgodami, zespol-trenera | tydzień 29 227 m i 9500 s, 100% dotychczasowych. Widok bez zgody zbadany w osobnych testach
Kalendarz zespołu | API kalendarzZespolu, zespol-trenera:227–234 | plan 8000 m wykonany, dodatkowy Start 21 097 m i 7199 s poza planem
Wiesław | UI pytanie o bieżący tydzień, czeslaw/sport | 2 biegi, 29,2 km i cel 62 km. Różnica precyzji zgodna z 29 227 m
Osiągnięcia | API heritage sport, heritage/most:168–194 | jedna odnaleziona aktywność 21 097 m i 7199 s. Nie dowodzi przyznania konkretnej odznaki
Miasto Dobra | API heritage akcje, po id z Heritage, heritage/akcje:131–150 | jedna pozycja brutto 21 097 m, kwalifikacja 21 097 m. Limit w zywe/obsada to 30 000 m na dzień. Nie utożsamiać sumy dziennika z licznikiem po limicie
Społeczność | API heritage strona, lista treningi, heritage/most:102 | identyczny rekord do wyboru. Nie publikowano go innym. Izolacja i publikacja badane oddzielnie
Podsumowania | API raportTreningow i zestawienieZespolu | 29 227 m, 9500 s w raporcie i panelu, zespół 658 pkt. Plan 1/7, sześć przed nami
Eksport | [rules.mjs](rules.mjs) na właściwych funkcjach eksportu | CSV zachowuje metry jako km, traci precyzję sekund. Bez testu pobierania w systemie Windows

### Powielone obliczenia i dalsze ryzyka

- **Dystans i tempo.** Wzory przeliczania czasu na tempo występują osobno w wpis-biegu:63, widok-treningow:29, eksport:18, czeslaw/sport:27,84,518, czeslaw/kontrakty:95 i heritage/postep:44–45. Pojedynek pace_5k bierze tempo całego biegu od 5000 m bez górnej granicy, rekord 5 km kończy się przy 5100 m. To dwie reguły biznesowe. K3 ma potwierdzić etykiety, bez automatycznego ujednolicania.
- **Plan.** plan-zawodnika:61–69 opiera przypisanie na wykonanie.mjs. Zespół klasyfikuje po stanie planu i pozaPlanem. Nauka i warsztat niezależnie zliczają jednostki w okresie. Nie wolno dodawać metrażu planu do wykonanego. Trasa 18 kroków potwierdziła 6,2 km po zagubionej odpowiedzi, jedną zmianę 16 000 → 9500 m i zgodność ośmiu zestawień po restarcie.
- **Obciążenie.** forma:24–28 i nauka-okresow:32–35 używają czasu ruchu z zastępstwem czasem całkowitym. Dla RCII-03 wyszło 38 i 42 pkt. Zmiana zakresu źródła wpływa na obciążenie. Czas równy zero wymaga odrębnej interpretacji od braku. Profil i nauka osobno liczą tempo ważone dystansem. Sprawdzić mieszane źródła po korekcie.
- **Prognozy.** forma:84–90 wybiera najbliższy dystans w relacji do 2,2 i wynik nie starszy niż 183 dni. Przy pojedynczym wyniku 21 097 m brak prognoz, przy 21 098 m są 10 km i maraton. Definicje dystansów także w czeslaw/rachunek:11 i czeslaw/sport:24. preferencje:147 używają 21 097 jako kodu preferencji. Nie udowodniono, że ten kod steruje rekordem.
- **Kilometry.** Oddzielne tygodnie w forma, raportach, porownywarka, Heritage i pytaniach Wiesława. Do sumy podstawiać wyłącznie zaakceptowane rewizje, właściwy tydzień, rodzaj i strefę. World 800 m i 320 punktów w Chromium pozostały w historii gry bez wzrostu dziennika. Limit i archiwum akcji sprawdzono w testach Heritage.

## Rozszerzenie parytetu trenera

ID • priorytet • właściciel | BiegaMy 51cdcf41 | One b061ff9b i kryterium
---|---|---
N1 • P1 K3 | trener.html:7464 Start | zespol-trenera:86–100 tekst i dzień, bez tagu. Start w kalendarzu nie zastępuje prywatnej uwagi o nim
N2 • P1 K3 | Cel | brak osobnego tagu. Cel zawodnika to inny zakres widoczności
N3 • P0 K1 | Kontuzja | brak bezpiecznego odpowiednika w zwykłej notatce. widok-trenera:437 wprost zabrania danych zdrowotnych. Nie kopiować bez rozstrzygnięcia uprawnień
N4 • P0 K1 | Samopoczucie | brak tagu. Odczucia udostępniane przez zawodnika nie są prywatną obserwacją trenera
N5 • P1 K1 | Życie | brak tagu, zakaz danych innych osób, konieczna polityka historycznego dostępu
N6 • P1 K3 | Strategia | tekst, brak tagu. Bloki sezonu nie zachowują automatycznie prywatnej strategii
N7 • P1 K1 i K3 | trener.html:7676–7681,7970–7998 lista 20, najpierw aktywne, termin zdarzenia, zamknięcie i ponowne otwarcie | One do 500 notatek w danej relacji, edycja wersjonowana i usuwanie, bez pól is_resolved/resolved_at. Wersja chroni zapis, nie jest historią zmian treści. Pełnego audytu edycji w starym systemie także nie potwierdzono
N8 • P0 K1 | prywatne coach_athlete_notes poza migracją | na ekranie One dostęp autora. convergence/mapa-danych:56–59 daje kopię zawodnikowi i trenerowi, również nazwy grup. UI informuje o notatkach. Nie stwierdzam nieautoryzowanego wycieku. Wymagana świadoma decyzja przed przeniesieniem
M1 • P1 A2 i K1 | trener.html:5407–5451 i zawodnik.html:4408–4418,13211–13276 nagranie obu stron, format zależy od urządzenia, odczyt z prywatnego magazynu | widok-rozmow:5–70 tekst i zdjęcie, bez potwierdzonego odpowiednika głosówki. Synteza Wiesława nie jest wiadomością
M2 • P1 A2 i K1 | trener.html:5454–5476,6592 wiele zdjęć, osobne ścieżki, GIF :5374 | JPEG w nowej rozmowie, brak parytetu wielopliku. Korekta S12 poprzedniego audytu: stare media siedzą także w body jako znaczniki. Samo pominięcie kolumny attachments nie oczyszcza treści. Patrz RCII-05
P1 • P1 K3 | trener.html:2578–2604 ruchome okna 7/30/90 od chwili odczytu | porownywarka:16 tydzień, cztery pełne tygodnie i rok. zestawienieZespolu dopuszcza do 93 dat włącznie, UI zespołu 7/14/28. Ruchome 30 dni to inny zbiór niż miesiąc i 28 dni
P2 • P1 K3 | najlepsze tempo = minimum z 30 dni, średnie arytmetyczne po wpisach mających tempo. Filtr biegania jest przy km, nie przy tej liście | forma:62–72 minimum trzy spokojne biegi, pełne tygodnie, suma czasu ruchu podzielona przez sumę dystansu. Brak dowodu równoważnego minimum 30 dni. Nie mieszać z rekordem dystansu
P3 • P2 D i K3 | trener.html:1171–1207 raporty 1/7/30 z datą końca. zawodnik.html:5251 oraz compare.html dotyczą znajomych. Dwóch niezależnych dowolnych okien A/B nie potwierdzono | analiza:69–82 tydzień/miesiąc wobec poprzedniego, widok-kalendarza-zespolu:65–72 poprzedni równy zakres. Nie klasyfikuję dowolnego A/B jako dowiedzionej regresji
G1 • P1 K3 | trener.html:3863,4238–4306 zaznacz wszystkich, rozesłanie tygodnia i powiadomienia | coach-pro.test 5/5, szkic dla wielu, kolizje, ponowienie i cofnięcie. Powiadomienia rzeczywistych urządzeń niesprawdzone
G2 • P2 K3 | trener.html:3212,5144 przegląd aktywności i zbliżających się startów | zespol-trenera:18 strony 12 i 25 osób, starty 14 dni, panel ma grupy, filtry i wyszukiwanie. Porownywarka do sześciu osób. widok-rozmow wysyłka do wielu w oddzielnych rozmowach. Brak zgody nie jest zerem

## Wydajność panelu

Pojedyncze pomiary serwera HTTP i SQLite, nie czasy renderowania. 300 biegów i 10 tygodni planu na osobę. W tle działała diagnostyka Chromium, brak podstaw do ogłaszania limitu sprzętu. Przy 500 osobach największym zaobserwowanym kosztem było pierwsze pobranie. K1/K3 powtórzyć na spokojnej maszynie i przy zmianach zgody przed decyzją o optymalizacji.

Osoby | Pierwsze ms | Drugie ms | Po zapisie ms | Najdłuższy postój podczas pierwszego ms
---|---:|---:|---:|---:
1 | 35 | 5 | 10 | 31
10 | 130 | 6 | 11 | 63
50 | 460 | 16 | 20 | 110
100 | 632 | 25 | 29 | 56
500 | 4122 | 128 | 139 | 190

## Release Doctor i dowody

**RC2-12** od DAILY (także FULL, NIGHT i RELEASE) dodaje jedną osobną grupę po Chromium. Kontroluje w świeżym laboratorium ciągłość głównego dokumentu, ścieżkę, rolę, otwarcie formularza, pola i przycisk zatwierdzenia po przejściu na drugą kartę, powrocie, zmianie szerokości i krótkiej obserwacji. Nie zapisuje biegu. Nowy dokument wykrywa także pod tym samym URL. Nie traktuje nawigacji przed rozpoczęciem edycji jako błędu. Brak dowodu lub przerwany proces nie daje PASS. Test dotyczy Chromium na Linuksie ze zablokowanymi service workers. Nie dowodzi stabilności długiej sesji, PWA, instalatora ani Windows. Przekazanie do Astry Lokalnej obejmuje powtórzenie scenariusza na właściwej instalacji. Nie przejmuję diagnozy Windows.

Narzędzie ee08ce624b8d7fe06d2796922553ae7eda524a81, Node 24.12.0. Lokalne DAILY na b061ff9b trwało 302,009 s, 10 z 11 grup PASS, Chromium FAIL offline. Samo RC2-12 trwało 21,483 s, STABLE. W dwóch osobnych kontrpróbach stan został celowo zaburzony tylko w przeglądarce. Odświeżenie wykryto jako RELOAD, wyczyszczenie dystansu jako STATE_LOSS. Początkowa wersja selektora dopasowywała dwa elementy summary i zakończyła się błędem automatyzacji. Zawężono go do bezpośredniego nagłówka. Wczesny skrypt inspekcyjny szukał menu po opuszczeniu pulpitu i przerwał odczyt. Właściwa próba porównuje odpowiedzi autoryzowanych poleceń, przechodzi do pulpitu ponownie przed odczytem UI. Nie zmieniano limitów ani testów produktu.

**Rozłączne przebiegi.** Reguły 13/19 na każdym z 2e62810f i b061ff9b. Sześć czerwonych asercji obejmuje trzy przyczyny. 82/83 w migracji, Heritage HTTP, identity i kontraktach bramki. Błąd walidacji Caddy, odrębna kontrpróba 9/9 z izolowanymi HOME i XDG. Zestaw między modułami 116/116, Coach Pro 5/5, kopia i usuwanie 11/11. Trasa tygodnia i 18 kroków przeszły, offline nie. RC2-12 w DAILY i dziewięć nowych prób walidatora w 103/103 samokontrolach. Nie uruchamiano pełnej kwalifikacji ani zdalnej macierzy. S28, rules.mjs i same.py są świadomie osobnymi próbami audytowymi, ich porażki nie zmieniają arytmetyki DAILY.

### Powtórzenie

Wymagania wg [instrukcji głównej](README.md). Ustaw DOCTOR na bezwzględną ścieżkę do .github/doctor tej dostawy. W kopii produktu b061ff9b po instalacji, z Node 24.12.0, PostgreSQL 17, Playwright, Caddy i Chromium w BM_CHROMIUM uruchamiać polecenia oddzielnie. Próby usterek mają zakończyć się czerwono. W rules.mjs i same.py można podać inny pełny SHA jako argument. Do automatyzacji CI pozostawić zwykły tryb state.py. Celowe usterki uruchamiać oddzielnie.

```bash
export BM_FILM=0 PYTHONDONTWRITEBYTECODE=1 TZ=Europe/Warsaw
SHA=b061ff9bb191dc9693b0f0727c47e952eb590893
node "$DOCTOR/doctor.mjs" DAILY "$SHA" "$PWD" ../nowy-raport-rc02
node "$DOCTOR/rules.mjs" "$SHA"
node "$DOCTOR/cele.mjs" "$SHA"
node one/convergence/siec.mjs -- python3 -u "$DOCTOR/same.py" "$SHA"
node one/convergence/siec.mjs -- python3 "$DOCTOR/state.py"
node one/convergence/siec.mjs -- python3 "$DOCTOR/state.py" reload
node one/convergence/siec.mjs -- python3 "$DOCTOR/state.py" loss
node one/convergence/proby.mjs trasa-tydzien jedna-historia offline
node --test --test-timeout=180000 --test-concurrency=2 one/{wspolne-one,wspolne-granice,forma-analiza,kalendarz-osoby,nauka-okresow,okres,panel-zespolu,tydzien,zywe-tydzien,komunikacja,dziennik,rc3-plan-tygodnia,profil-porownanie,heritage-most,heritage-akcje,heritage-spolecznosc,convergence-fit}.test.mjs
node --test --test-timeout=180000 one/coach-pro.test.mjs
node --test --test-timeout=180000 one/convergence-usuwanie.test.mjs
node --test --test-concurrency=2 one/{heritage-http,convergence-kandydat,migracja*,identity}.test.mjs
node --no-warnings one/convergence/pomiar-panelu.mjs 1 10 50 100 500
node --test "$DOCTOR/self.test.mjs"
```

🔵 ASTRA CLOUD I — RELEASE ENGINEERING & AUTOMATED QUALITY
