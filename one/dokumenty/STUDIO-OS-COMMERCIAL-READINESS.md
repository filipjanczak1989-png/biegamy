# Studio OS: gotowość handlowa

Stan na 25 grudnia 2026. Dokument odpowiada na pytanie „ile to kosztuje i kiedy możecie u mnie zainstalować?” i mówi, czego brakuje, żeby odpowiedź była ofertą. **Nie jest ofertą ani cennikiem.** Ceny i termin sprzedaży ustala Dyrektor.

Każda liczba ma jedno z trzech oznaczeń:

- **[rynek]** z podanego źródła zewnętrznego, przeze mnie nie potwierdzona u dostawcy,
- **[pomiar]** zmierzone na tym kodzie,
- **[założenie]** moje, do poprawienia przez Dyrektora.

## Odpowiedź na dziś

Można pokazać działającą siłownię: `node one/zywe/start.mjs --flagship`. Nie można jej jeszcze sprzedać. Pierwszy pilotaż z prawdziwymi klientami wymaga najpierw pięciu rzeczy:

1. polityki prywatności i umowy powierzenia obejmujących rozrachunki, zapytania i identyfikatory,
2. niezależnego odbioru bezpieczeństwa,
3. przyłączenia choć jednej prawdziwej maszyny, czytnika i lustra,
4. próby na docelowym serwerze,
5. osoby, która odbierze telefon, gdy recepcja stanie.

Do tego czasu nowa część działa wyłącznie w laboratorium, a serwer pilnuje tego sam.

## Dla kogo

| Grupa | Dlaczego kupi | Dlaczego może nie kupić |
|---|---|---|
| Studio treningowe, 50–300 klientów | plan trenera na maszynie i jeden kalendarz osoby; mało sprzętu do podłączenia | brak płatności online |
| Trener z własną salą | karnety, rozrachunki i zespół w tym samym miejscu co plany | tańsze narzędzia wystarczą |
| Klub biegowy z salą | teren i bieżnia w jednym dzienniku, Arena | składki, nie karnety |
| Siłownia, 500–2000 klientów | mapa sali, serwis, wejścia, raporty | potrzebuje bramek, kasy fiskalnej i płatności cyklicznych |
| Hotel i centrum sportowe | wejście gościa, prosta oferta | integracja z systemem hotelowym nie istnieje |
| Sieć i franczyza | porównanie lokalizacji, pakiety, marka | wymaga SLA i historii wdrożeń, których nie mamy |

**Rekomendacja:** zacząć od studiów treningowych i trenerów z salą. Tam przewaga jest największa, a braki bolą najmniej.

## Konkurencja i ceny

| Produkt | Cena | Oznaczenie |
|---|---|---|
| WodGuru | 5 zł za członka powyżej dziesięciu, najwyżej 499 zł netto miesięcznie; kontrola dostępu dodatkowo płatna | [rynek] [cennik](https://wod.guru/pl/cennik/) |
| PerfectGym | 129, 299 i 399 € za klub miesięcznie | [rynek] [Capterra](https://www.capterra.co.uk/reviews/143255/perfect-gym) |
| PerfectGym, drugie źródło | od 195 do 625 USD | [rynek], niepotwierdzone, [Costbench](https://costbench.com/software/gym-management/perfectgym/) |
| Mindbody | od 129 do 699 USD | [rynek], podaje konkurent, [Exercise.com](https://www.exercise.com/learn/mindbody-software-cost) |
| GYMMANAGER | 89 miesięcznie, waluta niepodana | [rynek] [GetApp](https://www.getapp.com/all-software/a/gymmanager/) |

Wniosek: polskie małe studio zna sufit około 500 zł netto, a europejski klub płaci równowartość kilkuset do około 1700 zł [założenie: 4,3 zł za euro].

Rynek: przychody branży fitness w Polsce według PKD 93.13.Z to około 1,5 mld zł i 767 organizacji w 2024 roku ([BizRaport](https://www.bizraport.pl/pkd/93.13.Z/dzialalnosc-obiektow-sluzacych-poprawie-kondycji-fizycznej)); prasa pisze o około 3,5 tysiąca klubów, bez jasnej daty i metody ([Eurobuild](https://eurobuildcee.com/news/44741-polski-fitness-na-skraju-zapasci)). Te liczby się różnią, bo pierwsza nie obejmuje wszystkich jednoosobowych firm. Nie wolno z nich wyliczać udziału w rynku.

### Przewagi

1. Jedna historia sportowca w terenie i na maszynie, własność osoby.
2. Plan od prawdziwego trenera na stanowisku, bez wymiany maszyn.
3. Klient widzi wszystko, co klub o nim zapisał. Właściciel nie widzi tętna ani planu.
4. Arena, w której wygrywa udział we własnym celu.
5. Wiesław odpowiada z danych klubu, bez kosztu modelu językowego. Prowadzi serię przed lustrem, a po dwunastu godzinach idzie do domu.

### Słabości

Brak płatności i faktur, brak aplikacji w sklepach, brak podłączonego sprzętu, brak wdrożeń, brak zespołu wsparcia. Każdy z wymienionych konkurentów ma to dziś.

## Cztery warianty

Propozycja do oceny Dyrektora. Warianty są danymi, które operator zmienia w „Business Cloud”, a klub widzi je w „Warianty” bez cen i bez przycisku zakupu.

| | Studio Start | Studio Pro | Studio Smart | Studio Enterprise |
|---|---|---|---|---|
| Dla kogo | małe studio z zeszytem albo arkuszem | klub z recepcją, trenerami i siłownią | siłownia, która chce wyróżnić się maszynami | sieć, franczyza, własna domena |
| Zakres | centrum właściciela, relacje, opieka i podpowiedzi | + rozrachunki, recepcja, serwis, zajęcia na żywo, marka, trening siłowy i lustro, wiele lokalizacji | + urządzenia, czujniki, Arena, Wiesław w klubie | te same funkcje, bez granic |
| Granice | 300 klientów, 15 stanowisk, 1 lokalizacja, 5 urządzeń | 1500, 60, 3, 30 | 3000, 150, 5, 250 | bez granic w pakiecie |
| Wymagania techniczne | komputer lub tablet i internet | + czytnik kodów, ekran na ścianie | + tablety, Smart Mirror, adaptery maszyn | jak Smart w każdym klubie, osobno umowa o serwer |
| Nakład wdrożenia [założenie] | 1 dzień | 3 dni i tydzień opieki | 2–4 tygodnie | projekt etapami |
| Główne ryzyko | wsparcie zjada niską opłatę | brak płatności online i kasy fiskalnej | sterowniki maszyn i kamera lustra czekają na odbiór | oczekuje SLA i historii wdrożeń, których nie mamy |

Lustro jest w Pro, bo do samego prowadzenia serii wystarcza ekran i przeglądarka. Kamera i liczenie powtórzeń to już Smart.

## Model licencji i abonamentu

- Licencja na korzystanie, bez przekazania kodu. Dane klubu należą do klubu, historia treningów do osoby.
- Opłata **za lokalizację**, nie za członka. Klub nie jest karany za rozwój, a koszt serwera i tak prawie nie zależy od liczby klientów.
- Trzy możliwe układy do decyzji: miesięczny bez zobowiązania, roczny z dwoma miesiącami w cenie, wdrożenie jednorazowe i niższy abonament.
- Okres próbny na danych zmyślonych, nie na prawdziwych. Tego pilnuje import: przyjmuje wyłącznie adresy `@example.test`.

## Koszt po naszej stronie

| Pozycja | Kwota | Oznaczenie |
|---|---|---|
| Serwer, 2 rdzenie i 4 GB | od około 20 zł brutto miesięcznie | [rynek], `hosting/HOSTING.md` |
| Druga lokalizacja kopii | kilka do dwudziestu złotych miesięcznie | [założenie] |
| Ile klubów mieści jeden serwer | 20 klubów po 1000 klientów płynnie, 0,7 GB pamięci ([Skala](STUDIO-OS.md)) | [pomiar] na 4 rdzeniach, nie na najtańszym serwerze |
| Wiesław w studiu | 0 zł: reguły na serwerze, żadne pytanie nie idzie do modelu | [pomiar] |
| Wiesław z modelem językowym | nie liczę, dopóki nie ma dostawcy, zgody i pomiaru długości rozmów | — |
| Wsparcie jednego klubu | 1,5 godziny miesięcznie po rozruchu, 3 godziny w pilotażu | [założenie] |
| Godzina pracy | 120 zł | [założenie] |
| Stałe: utrzymanie, prawnik, księgowość, ubezpieczenie | 6 450 zł miesięcznie (40 godzin pracy, 1 500 zł usług i 150 zł serwerów z próbnym) | [założenie] |

**Koszt jednego klubu to prawie w całości człowiek, nie serwer:** 1,5 × 120 zł i około 10 zł infrastruktury, razem 190 zł.

### Propozycja abonamentów, bez zobowiązań

Ceny netto za lokalizację są **przykładem do rachunku, nie ofertą**. Nikt ich nie zatwierdził i system ich nie zna.

| Wariant | Wsparcie miesięcznie [założenie] | Nasz koszt klubu | Przykładowy abonament [założenie] | Zostaje | Ile takich klubów pokrywa 6 450 zł stałych | Nasza praca przy wdrożeniu |
|---|---|---|---|---|---|---|
| Start | 0,5 godziny | 70 zł | 199 zł | 129 zł | 50 | 8 godzin, 960 zł |
| Pro | 1,5 godziny | 190 zł | 449 zł | 259 zł | 25 | 32 godziny, 3 840 zł |
| Smart | 3 godziny | 370 zł | 999 zł | 629 zł | 11 | 80–160 godzin, 9 600–19 200 zł |
| Enterprise | 6 godzin | 730 zł | 1 990 zł | 1 260 zł | 6 | wycena osobna |

Rachunek: godziny × 120 zł i 10 zł infrastruktury; potem 6 450 zł podzielone przez resztę, w górę. **Start sam się nie utrzyma**, jest drzwiami do Pro. Wdrożenie Smart musi być płatne osobno, bo zwraca się z abonamentu dopiero po 15–31 miesiącach.

## Sprzęt po stronie klubu

| Element | Cena | Uwaga |
|---|---|---|
| Tablet 11 cali przy maszynie | około 750–1100 zł | [rynek] [Tabletowo](https://www.tabletowo.pl/jaki-tani-tablet-ranking-polecane-modele), [Euro](https://www.euro.com.pl/tablety,_Samsung,system-operacyjny_1!android.bhtml) |
| Czytnik kart 13,56 MHz, który pisze jak klawiatura | około 70–130 zł | [rynek] [Gotronik](https://www.gotronik.pl/czytnik-kart-rfid1356mhz-usb-s60-s70-kartapdf-14390.html), [ACR1552U](https://www.kaufland.pl/product/511907206/) |
| Komputer lub tablet w recepcji, ekran na sali | klub zwykle ma | wystarcza przeglądarka |
| Uchwyt, zasilanie i montaż | 200–400 zł na stanowisko | [założenie] |
| Smart Mirror z kamerą | nie podaję | czeka na wycenę lokalnej Astry |
| Bieżnie i rowery | klub ma własne | odczyt wymaga Bluetooth FTMS albo adaptera; w sklepach rzadko podają to w opisie, więc trzeba pytać producenta |

Przykład dla klubu z 12 bieżniami i 10 rowerami [założenie na cenach z tabeli]: 22 stanowiska po 950–1500 zł i dwa czytniki, razem około 21–33 tysiące zł. **To większy wydatek niż abonament.** Dlatego zaczynać trzeba od ekranu na sali i telefonu klienta, a tablety dokładać po kilka.

Koszt integracji jednego nowego modelu maszyny: 1–3 dni pracy adaptera i jeden dzień próby przy maszynie [założenie, nikt tego jeszcze nie zrobił].

## Wdrożenie, wsparcie, aktualizacje

- **Wdrożenie:** kreator w Studio OS stawia salę, stanowiska, ofertę i dokumenty w jednym kroku, a potem prowadzi przez piętnaście punktów i sam sprawdza wejście, rezerwację i stanowisko. Założenie: jeden dzień z klubem i dwa krótkie telefony w pierwszym tygodniu.
- **Aktualizacje:** jedna wersja dla wszystkich. Powrót do poprzedniej opisuje `hosting/POWROT.md`.
- **Wsparcie:** zgłoszenia w Studio OS. Dostęp do ustawień klubu tylko po zgodzie właściciela, na czas, ze śladem. Danych klientów wsparcie nie widzi.

### Propozycja SLA do negocjacji

| | Pilotaż | Po odbiorze |
|---|---|---|
| Dostępność miesięczna | bez zobowiązania | 99,5% (do 3,6 godziny przerwy) |
| Odpowiedź, gdy recepcja stoi | tego samego dnia | 2 godziny w godzinach pracy klubu |
| Utrata danych po awarii serwera | do 1 godziny | do 1 godziny |

Jeden serwer i jedna osoba nie udźwigną obietnicy 99,9%. Klub ma na czas przerwy listę awaryjną, a wejścia dopisuje się później.

## Ryzyka

| Ryzyko | Skutek | Co z tym zrobić |
|---|---|---|
| Jedna osoba zna system | choroba zatrzymuje kluby | druga osoba przed drugim klubem |
| Brak płatności cyklicznych | klub nie zrezygnuje z obecnego systemu | operator płatności przed grupą „Siłownia” |
| Dane osobowe w większej skali | kara i utrata zaufania | prawnik i audyt przed pierwszym klubem |
| Maszyny bez otwartego Bluetooth | pusta mapa sali | sprawdzić modele klubu przed umową |
| Nowy sposób zapisu dziennika wizyt | błąd dotknąłby wszystkich klubów, a starsze wydanie nie otworzy bazy | niezależny odbiór, kopia przed aktualizacją |
| Kamera przy lustrze | dane o ruchu ciała, sprzeciw klientów | lustro działa bez kamery; kamera dopiero po ocenie skutków dla ochrony danych |
| Uraz przy maszynie | roszczenie | system niczego nie steruje; opinia specjalisty i ubezpieczenie |

## Pilotaż w pięciu klubach

Bez opłat, umowa pilotażowa, wyjście w każdej chwili z eksportem danych.

| Klub | Rodzaj | Czego się uczymy | Warunek przejścia dalej |
|---|---|---|---|
| 1 | własne studio BiegaMy | cały dzień recepcji bez kartki | 30 dni bez utraconego wejścia |
| 2 | trener z salą | rozrachunki i zapytania | trener nie wraca do arkusza |
| 3 | studio z zajęciami | kolejki, zastępstwa, Arena | obecności zgodne z listą prowadzącego |
| 4 | mała siłownia | maszyny, serwis, czytniki | pomiar maszyn zgodny z konsolą w granicy 2% |
| 5 | dwie lokalizacje | role, porównanie, wsparcie | poniżej 2 godzin wsparcia miesięcznie |

Kolejno, nie naraz. Założenie: miesiąc na klub, więc około pół roku od spełnienia warunków z początku dokumentu. Po każdym klubie decyzja: dalej, poprawka albo koniec.

## Płatności, faktury i KSeF

Rozrachunki w Studio OS są symulacją i nie są księgą rachunkową. Granice są gotowe na prawdziwe moduły: każda operacja ma klucz przeciw powtórzeniu, należność jest osobno od wpłaty, a `projektDokumentu` składa dane faktury bez jej wystawiania.

Co mówią źródła urzędowe:

- Odbieranie w KSeF i wystawianie przez największe firmy od 1 lutego 2026, pozostali od 1 kwietnia 2026, najmniejsi od 1 stycznia 2027 ([etapy](https://ksef.podatki.gov.pl/etapy-wdrozenia-ksef), [zmiany od 2027](https://www.podatki.gov.pl/aktualnosci/ostatni-etap-wdrozenia-ksef-zmiany-od-1-stycznia-2027-r)).
- Struktura FA(3) ([broszura](https://ksef.podatki.gov.pl/media/0ivha0ua/broszura-informacyjna-dotyczaca-struktury-logicznej-fa-3.pdf)), tryb offline24 z dosłaniem w następnym dniu roboczym i dwoma kodami QR ([podręcznik, część III](https://ksef.podatki.gov.pl/media/pr2dfos2/podrecznik-ksef-20-cz-iii-dodatkowe-funkcjonalnosci-ksef-06112026.pdf)).
- Faktury dla konsumentów w KSeF są dobrowolne.

Dla księgowej zostają: karnety i kasa fiskalna, stawki VAT poszczególnych usług, bony, zaliczki, numer KSeF w przelewach.

## Gotowość do pilotażu

| Obszar | Stan | Co potwierdza |
|---|---|---|
| Funkcje klubu, siła, lustro bez kamery, Wiesław | działa w laboratorium | testy, próby Chromium, klub Flagship |
| 20 klubów na serwerze | zmierzone na komputerze pomiarowym | `hosting/POMIAR-STUDIA.json` |
| Docelowy serwer | nie sprawdzony | — |
| Prawdziwe maszyny, czytnik, lustro | nie podłączone | lokalna Astra |
| Liczenie powtórzeń kamerą | nie istnieje; laboratorium używa symulatora | — |
| Niezależny odbiór bezpieczeństwa | nie zrobiony | — |
| Dokumenty prawne | nie zrobione | lista niżej |
| Wsparcie | jedna osoba | — |

**Wynik: gotowe do pokazu, niegotowe do pilotażu z prawdziwymi klientami.**

### Co blokuje pierwszą sprzedaż

| Nr | Zadanie | Kto | Skończone, gdy |
|---|---|---|---|
| 1 | Polityka prywatności i umowa powierzenia obejmują siłownię, plany siłowe i lustro | Dyrektor i prawnik | podpisany tekst; wtedy można zdjąć blokadę „tylko laboratorium” |
| 2 | Niezależny odbiór bezpieczeństwa i nowego dziennika wizyt | odbiorca spoza zespołu | raport bez otwartych uwag krytycznych |
| 3 | Jedna maszyna, jeden czytnik i jedno lustro przez kontrakt urządzeń | lokalna Astra | wynik zgodny z konsolą maszyny w granicy 2% przez 7 dni |
| 4 | Próba na docelowym serwerze, z powrotem z kopii | Klaudiusz I | `pomiar-studia.mjs 5x1000` na tym serwerze i odtworzona kopia |
| 5 | Sprzedaż i kasa: operator płatności albo decyzja, że klub zostaje przy swojej kasie | Dyrektor i księgowa | decyzja na piśmie |
| 6 | Druga osoba do serwera i wsparcia | Dyrektor | dyżur obsadzony na godziny pracy klubu |
| 7 | Złożenie gałęzi w jedno wydanie | Klaudiusz I | pełny odbiór na wspólnym drzewie |

### Do sprawdzenia przez prawnika i specjalistów

To lista pytań, nie ocena zgodności.

1. RODO: role klubu i BiegaMy, umowa powierzenia, podstawy i czas przechowywania wejść, planów siłowych i zapytań.
2. Czy historia ciężarów i odczucie wysiłku (RPE, RIR) może w danym użyciu być daną o zdrowiu.
3. Ocena skutków dla ochrony danych: lustro z kamerą, mapa sali na żywo, identyfikatory.
4. Oznaczenie Wiesława jako programu i obowiązki z AI Act, także dla przyszłego głosu i modelu językowego.
5. Trening siłowy: granica między poradą sportową a medyczną, odpowiedzialność za uraz, ubezpieczenie, instrukcja przy stanowisku.
6. Regulaminy klubów, odnowienia i wypowiedzenie umów z konsumentem. Wzory w kreatorze to przykłady.
7. Kasa fiskalna, stawki VAT, bony, KSeF.
8. Osoby niepełnoletnie w siłowni i zgoda opiekuna.
9. Prawa do wizerunku Wiesława, głosu, nazwy i czcionek.
10. Dostępność cyfrowa ekranów wspólnych i aplikacji.

## Decyzje Dyrektora

1. Czy pierwszym klientem jest studio treningowe, czy siłownia.
2. Kto jest drugą osobą od serwera i wsparcia.
3. Kiedy prawnik i niezależny odbiór.
4. Czy płatności robimy sami przez operatora, czy klub zostaje przy obecnym systemie sprzedaży.
5. Półka cenowa, dopiero po pierwszych dwóch klubach.
