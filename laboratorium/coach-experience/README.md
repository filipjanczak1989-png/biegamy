# BiegaMy Coach · Centrum dowodzenia trenera

ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE

RC XIV · autonomiczna makieta interaktywna. Checkpoint Studia 5aee6f92b5cf90affe54df9c13f7f965cf50e082 pozostał na swojej gałęzi. Nowy katalog to wyłącznie laboratorium/coach-experience/.

## Uruchomienie

Otwórz Coach.html w przeglądarce z włączonym JavaScript. Dokument zawiera style, logikę demonstratora, font Barlow z licencją i fotografię bieżni z One. Wersję jednoplikową można odtworzyć z katalogu demonstratora poleceniem `python pakuj.py /tmp/Coach.html`. Gdy podgląd załączników blokuje skrypty, pobierz plik i otwórz go w przeglądarce.

Zespół startowy liczy 15 osób. W prawym górnym rogu są też scenariusze dla 5, 50 i 100 osób. Każdy przechowuje własne fikcyjne partie i zestawy widoków. Aby odtworzyć pierwszy poranek, otwórz demonstrator w nowym prywatnym oknie. Nie wpisuj danych osobistych. Ten prototyp jest przeznaczony dla jednego operatora i jednej karty przeglądarki.

## Czy wystarczy jedna kawa?

Na wejściu widać liczby kontaktów, braków planu, zegarków do sprawdzenia oraz ograniczonych uprawnień. Kategorie mogą się przecinać. Liczniki dotyczą całego zespołu. Naciśnięcie licznika usuwa wyszukiwanie i zawęża widok do wskazanego priorytetu. Następnie można ograniczyć go do grupy.

| Zespół | Kontakt | Bez planu | Zegarek | Kliknięcia w przeglądzie | Wdrożono | Pominięto |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 2 | 2 | 2 | 6 | 1 | 4 |
| 15 | 5 | 6 | 5 | 6 | 4 | 11 |
| 50 | 16 | 16 | 13 | 6 | 11 | 39 |
| 100 | 32 | 30 | 26 | 6 | 20 | 80 |

W każdym scenariuszu automat otworzył listę kontaktów, kartę pierwszej osoby, oznaczył kontakt, wrócił i sprawdził osoby bez planu oraz zegarki. To sześć aktywacji. Pomiar Playwright 0,76–0,88 s zawiera krótkie techniczne oczekiwania. Nie mierzy czytania, wykonywania rozmów ani podejmowania decyzji. Kolumny wdrożenia pochodzą z oddzielnej próby zaznaczenia całego zespołu, razem z osobami mającymi już plan. Na nagraniu trener zaznacza wyłącznie sześć osób bez planu i wdraża plan czterem.

Wniosek z próby automatycznej jest ograniczony do nawigacji. Liczba działań potrzebnych do rozpoznania priorytetów pozostaje stała. Szczegółowa kontrola każdego parametru przed zatwierdzeniem rośnie wraz z listą. Przy 100 osobach dalszym usprawnieniem byłoby grupowanie identycznych parametrów z możliwością otwierania wyjątków.

### Zadanie dla trenera, bez instrukcji

Masz pięć minut do pierwszego treningu grupy. Kto czeka na odpowiedź? Z kim trzeba wyjaśnić problem z zegarkiem? Ustal, komu brakuje planu i ile osób może go bezpiecznie otrzymać. Zostaw jedną z tych osób do indywidualnej konsultacji. Sprawdź raport, bez zatwierdzania. Wróć do właściwego tygodnia i grupy.

Obserwator zapisuje czas, przypadkowe kliknięcia, prośby o pomoc i rozróżnienie braku zgody od braku planu. Warunki zaliczenia to wskazanie priorytetów w pięć minut, właściwe wykluczenie oraz brak niezamierzonego zatwierdzenia. Test z człowiekiem pozostaje do wykonania.

## Przejścia i zgody

- Pulpit → kontakt → oznaczenie wykonania → Wróć. Żadna wiadomość nie opuszcza demonstratora.
- Pulpit → tydzień → Bez planu → grupa → Kolumny → Zestawy. Zestaw zapisuje tydzień, grupę, priorytet i kolumny. Pomija treść wyszukiwania i zaznaczenia. Podczas powrotu historia karty odtwarza wyszukiwanie, filtr, zaznaczenia i przewijanie.
- Pulpit → zaznaczenie 2–4 osób → Porównaj. Brak prawa odczytu wyłącza porównanie. Nazwisko i przynależność do grupy są dostępne w każdym scenariuszu.
- Zaznaczenie → Wdróż plan → szablon i lista indywidualna → wykluczenia → raport → świadome zatwierdzenie → postęp → historia zmian. Przed zatwierdzeniem nie powstają wpisy planu. Wcześniejszy plan jest chroniony. Osoba z samym odczytem może być widoczna na liście bez planu, ale nie otrzyma go przez partię.
- Partie → raport pokazuje wykonane, oczekujące i pominięte pozycje z powodem. Symulacja przetwarza jedną osobę co 650 ms. Odświeżenie w tej samej przeglądarce odczytuje lokalny stan przy dostępnym localStorage. Brak trwałości przy wyłączonej pamięci. To nie jest kolejka serwerowa ani mechanizm autoryzacji.

## Zakres integracyjny

Źródłem inspiracji funkcjonalnej był publiczny opis planowania i synchronizacji [OpenAthlete](https://openathlete.org/). Układ, hierarchia i kontrolki są własne. Brak połączenia z OpenAthlete lub usługami zegarków. Status zegarka nie rozstrzyga o wykonaniu treningu. Wszystkie osoby, statusy, zmiany i parametry stanowią dane syntetyczne. Dwa szablony zawierają stałe przykładowe wartości dla grup. Brak obliczeń treningowych, usług Wiesława i ingerencji w One.

Przy integracji należy zastąpić dane syntetyczne odpowiedziami z uprawnionego źródła. Serwer powinien ponownie sprawdzać dostęp i wersję planu przy zatwierdzeniu oraz przy każdej pozycji. Zmiana zakresu zgody wymaga unieważnienia poprzedniego widoku i raportu. Zestawy powinny być przypisane do konkretnego konta i organizacji. Zapis lokalny demonstratora nie jest przeznaczony dla rzeczywistych danych.

## Próby

W katalogu źródłowym ustaw OUT na istniejący katalog plików wynikowych i AXE na lokalny axe.min.js. Opcjonalnie CHROMIUM wskazuje plik programu. Wymagane są Python, Playwright i Chromium. Utwórz Coach.html w OUT, uruchom proby.py, kontrola.py, galeria.py. Film generuje film.py z FFmpeg Playwright, a do wydania przekonwertowano WebM na MP4. Testy serwują zawartość gotowego pliku przez przechwycenie lokalnego żądania Playwright.

- 99 kontroli układu w 11 widokach i dziewięciu rozdzielczościach od 320×568 do 1920×1080, w tym 1366×584. Badane szerokość dokumentu, minimalny wymiar widocznych przycisków 44 px i widoczność pierwszego działania. Bez zgłoszonych problemów.
- 20 skanów axe-core w 390×844 oraz 1366×768 bez zgłoszonych naruszeń. Nie zastępuje to pełnego audytu dostępności.
- Dodatkowe próby obejmują porównanie 2, 3 i 4 osób, blokadę piątej, ograniczoną zgodę, zgłoszenie zamiast wysyłki, wykluczenie, cofnięcie raportu, odtwarzanie filtrów, przewijanie i brak duplikatów po wznowieniu partii. Wyniki w poranek.json i uklad.json.
