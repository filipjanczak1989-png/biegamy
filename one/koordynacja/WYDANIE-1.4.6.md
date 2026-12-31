# One 1.4.6: co nowego, co umie, jak uruchomić

Sekwencja 23. Numer i stan: `REJESTR-WYDAN.json`. Odbiór i jego podział: `ODBIOR-1.4.6.md`. Otwarte usterki: `SPIS-1.4.6.md`. Wydanie do prób na danych zmyślonych, bez zgody na produkcję.

## Co nowego

**Zdrowie**
- Przy trwającym alarmie odświeżona strona pokazuje słowa ochrony i „Zadzwoń · 112”. Nie ma obok nich zachęt do treningu.
- Gdy trening jest wstrzymany, plan zostaje, ale ma napis „Wstrzymany, na razie go nie zaczynaj”. Nic nowego nie idzie na zegarek. Trener o tym nie wie. Po wyjaśnieniu wysyłkę wznawia osoba.
- Zgłoszony ból, który trwa, stoi przed planem. Trener ze zgodą widzi go tuż przed zatwierdzeniem treningu.
- Wiesław rozpoznaje więcej potocznych opisów objawów, objaw rozłożony na kilka wiadomości i ciążę w różnym szyku zdania. Nadal nie rozpozna wszystkiego.

**Trener**
- Przegląd zespołu nie gubi nikogo: po przerwie, po wyszukiwaniach w drugiej karcie i po restarcie serwera.
- Trening zrobiony częściowo liczy się częściowo. Osobno widać, że się odbył, i osobno, ile z planu zrobiono.
- Trening wpisany po czasie i inny niż plan ma własny sygnał, z dniem treningu i dniem zapisu.
- Gdy trener wraca po zastępstwie, jego dawne treningi czekają na decyzję, zamiast wrócić same. Formularz otwarty przed przerwą nie zapisze.
- Dzień wolny od trenera i własny trening tego samego dnia to widoczny konflikt. Żaden wpis nie znika.
- Raporty zespołu liczą się po jednym, więc nie wstrzymują zapisów i rozmowy.
- Kalendarz grupy ostrzega o planie w dniu niedostępności.
- Po odświeżeniu pulpit wraca do tej samej osoby.

**Dane**
- Plan na zegarek ma trzy stany: wysłano, potwierdzono i wymaga sprawdzenia. Potwierdza dopiero odczyt kalendarza Intervals.icu z tą samą treścią. Zmiany zrobionej w kalendarzu nie nadpisujemy bez pytania.
- Gdy sesja wygaśnie albo ktoś cofnie zgodę w trakcie pisania, wpisane pola zostają. Wracają tylko temu samemu kontu, u tej samej osoby i po naciśnięciu „Odzyskaj szkic”.
- Gdy zegarek poda później inną godzinę albo strefę treningu, dziennik zachowuje pierwszą i mówi o tym.
- Dawne treningi z BiegaMy.run usuwamy z tego kalendarza tylko wtedy, gdy na pewno są nasze.
- Plik FIT z luką, cofniętym licznikiem, niemożliwą kadencją albo śladem niezgodnym z dystansem dostaje ostrzeżenie przed zapisem.
- Przy biegu sprzed zgody zawodnik widzi, że trener go dostał, bo zapisał się po niej. Także po zmianie trenera.
- Nie da się przypisać osobie drugiego trenera. Wcześniej taka pomyłka blokowała wejścia i start serwera.

**Liczby**
- Sekundy nie giną z pytań o tempo. Progi 70% i 130% liczą się co do metra, a próg monotonii tygodnia bez zaokrąglania. Podział na powtórzenia nie wciąga rozgrzewki.

**Bez zmian:** tabele bazy, zakres zgód, reguły medyczne, zamykanie alarmu wyłącznie przyciskiem.

## Co umie

Stan każdej funkcji wobec pierwszej aplikacji: `PODSTAWY.md`. Moduły i ich dopuszczenie: `node one/moduly.mjs`.

| Obszar | W 1.4.6 | Bez internetu |
|---|---|---|
| Dzisiaj i plan | pełne | plan z ostatniego odczytu, za osobną zgodą i z hasłem, do 14 dni |
| Szkic po utracie sesji | każdy formularz zawodnika i trenera, do 12 godzin w tej samej karcie, na urządzeniu wspólnym do 5 minut | zostaje w karcie |
| Dziennik i wpis biegu | pełne | zaczęty wpis nie ginie. Zapis czeka na połączenie |
| Import FIT, TCX, GPX | pełne | nie |
| Trener: pulpit, zespół, kalendarz, przegląd | pełne | nie |
| Zgody, eksport, usunięcie konta | pełne | nie |
| Zegarek przez Intervals.icu | sprawdzone tylko na symulatorze | nie |
| Okno Wiesława | reguły na serwerze, tylko w laboratorium, bez modelu językowego | nie. Telefon 112 i czytanie na głos nie zależą od modelu |
| Dyktowanie | dodatek. Wszystko da się wpisać | zależy od pakietu języka w przeglądarce |
| World, Studio | laboratorium, bez zmian w 1.4.6 | nie |
| One Button, głos ciągły, Haiku, swobodna pamięć | **nie ma** | |

Model językowy: w `modele/` leży z 1.4.1 opis dostawców bez adresu, klucza i wysyłki. Serwer go nie wczytuje, a przyjąłby wyłącznie atrapę. Podstawowe One działa bez modelu i bez mikrofonu.

## Jak uruchomić

Potrzebne: Git i Node 24. Dane są zmyślone. Nie wystawiaj tego adresu poza komputer.

```bash
git clone --single-branch --branch wydanie/one-1.4.6 https://github.com/filipjanczak1989-png/biegamy.git one-146
cd one-146
git rev-parse HEAD        # ten sam numer co „kandydat” w rejestrze
node one/instaluj.mjs     # raz, potrzebuje internetu
node one/przygotuj.mjs    # „Błędy 0”
node one/start.mjs        # adres i kod wejścia pokaże się w oknie
```

Pełne laboratorium z Dzisiaj, Wiesławem i wyborem osoby otwiera Centrum albo polecenie z `alpha/mobile/README.md`. Środowisko do testów: `../SRODOWISKO-ODBIORU.md`.

**Aktualizacja:** „Dostępna jest nowa wersja BiegaMy.”, potem „Aktualizuj teraz”. **Powrót:** „Przywróć wersję”. Dane zostają w obu kierunkach, bo baza jest taka sama jak w 1.4.5.

## Znane ograniczenia

Najważniejsze trzy: reguły nie rozumieją każdego opisu objawu, telefon działa tylko przy włączonym domowym komputerze, a prawdziwego zegarka, telefonów i dźwięku nikt na tym wydaniu nie sprawdził. Reszta: `ODBIOR-1.4.6.md` i `SPIS-1.4.6.md`.
