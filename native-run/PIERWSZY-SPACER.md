# Pierwsza próba terenowa, wersja 0.2-lab

Jedna kartka: najpierw 15 minut na bieżni, potem decyzja, czy robimy pełne 30 minut z `ODBIOR-URZADZENIA.md`. Prowadzi Astra Lokalna, idzie właściciel telefonu.

**Nic nie zaczynamy bez trzech osobnych zgód:** instalacja tej konkretnej paczki, zapis trasy w telefonie, ewentualne wydobycie zapisu do badania. Pierwsza i druga wystarczą do spaceru. Trzecia jest potrzebna dopiero wtedy, gdy wynik się nie zgadza.

## Zanim wyjdziecie (10 minut, w domu)

1. Sprawdź paczkę: numer Git, suma i kontrola statyczna z `INSTALACJA.md`. Jeśli cokolwiek się nie zgadza, próby nie ma.
2. Zainstaluj, otwórz „BiegaMy Bieg • Próba”.
3. Włącz „Wiesław prowadzi głosem”. Powinno paść zdanie „Tu Wiesław”. Pod przełącznikiem stoi stan głosu. „Brak polskiego głosu” oznacza, że w ustawieniach Androida trzeba pobrać polski głos lektora. Spacer można zrobić też bez głosu.
4. Bateria powyżej 50 %. Zapisz model telefonu i wersję Androida.
5. Nie zmieniaj ustawień oszczędzania baterii. Chcemy wiedzieć, jak telefon zachowuje się normalnie.

## Na bieżni

Pierwszy tor, jedno okrążenie to 400 m. Stoper w drugim urządzeniu.

| Krok | Co robisz | Co ma się stać |
|---|---|---|
| 1 | Stań na linii mety pod gołym niebem. Tryb samolotowy, potem włącz samą lokalizację | |
| 2 | „Spacer” → „Zacznij trening”. Przy pierwszym razie zezwól na **dokładną** lokalizację i powiadomienia | pojawia się pytanie „Rozpocząć pomiar?” |
| 3 | Poczekaj, aż w pytaniu zobaczysz „GPS gotowy” | przycisk zmienia nazwę z „Zacznij bez GPS” na „Rozpocznij” |
| 4 | „Rozpocznij” i stoper w tej samej chwili, ruszaj | zegar i metry rosną, jest powiadomienie „Trwa pomiar biegu” |
| 5 | Po 50 metrach zgaś ekran, telefon do kieszeni. Trzy pełne okrążenia marszem | po kilometrze słyszysz „Kilometr 1” z czasem, około 200 m przed końcem trzeciego okrążenia |
| 6 | Na linii mety po trzecim okrążeniu stań. Dwie minuty nie ruszaj się z miejsca, telefon dalej w kieszeni | |
| 7 | Odblokuj telefon, „Zakończ trening” → „Tak, zakończ trening” i stoper | widać wynik |

Prawda, z którą porównujesz: **1200 m**. Kryterium 3 % to 1164–1236 m. Dwie minuty stania sprawdzają, czy telefon nie dopisuje metrów, kiedy nikt nie idzie.

## Co przepisać

Na ekranie wyniku rozwiń „Karta próby terenowej”. Są tam same liczniki, bez trasy i daty, więc zdjęcie tej karty wolno wysłać.

| Pole | Skąd | Dobrze, gdy |
|---|---|---|
| Czas od startu | karta | różni się od stopera do 2 s |
| Dystans | wynik | 1164–1236 m |
| Pierwszy odczyt GPS po starcie | karta | do 3 s |
| Najdłuższa luka GPS | karta | do 15 s |
| Najdłuższa cisza dziennika | karta | do 5 s. Więcej oznacza, że telefon uśpił aplikację |
| Przerwy procesu | karta | 0 |
| Postoje | wynik | około 2 minut |
| Bateria | karta | samo zapisanie |
| Zdania zlecone i wypowiedziane | karta | równe. Osobno zapisz, ile naprawdę było słychać |

Do narzędzia NR-06: `lukaMs` to najdłuższa luka GPS, `pomiarMs` to czas od startu, `pomiarM` to metry zmierzone i oszacowane razem.

## Kiedy przerwać

Zakończ próbę i nie powtarzaj jej na siłę, gdy: aplikacja się zamyka, telefon mocno się grzeje, dystans rośnie w czasie stania, powiadomienie znika w trakcie albo cokolwiek przeszkadza w bezpiecznym chodzeniu. Zapisz, co się stało. To też jest wynik.

## Co dalej

- **Wszystko się zgadza:** tego samego albo następnego dnia pełna próba 1 z `ODBIOR-URZADZENIA.md`, 30 minut.
- **Nie zgadza się dystans:** potrzebny jest zapis trasy, a na jego wydobycie osobna zgoda. Pliku nie wysyłamy do repozytorium ani na czat.
- **Cisza dziennika albo przerwa procesu:** zapisz model, nakładkę producenta i ustawienie baterii dla tej aplikacji. To najcenniejsza informacja z całej próby.

Po próbie: wyłącz tryb samolotowy, debugowanie USB i opcje programisty, jeśli wcześniej były wyłączone. Odinstalowanie usuwa aplikację razem z zapisanymi trasami.
