# Centralny raport odbioru One 1.4.7

Klaudiusz I, 1 stycznia 2027. Nominacja bez zmian: One `4a26efa24c374c6832dfd71c248f0777e93240ae`, Native Run `9ff22dfc83342cc5f27809fb4989ec464fb867cd`. `main` i produkcja bez zmian.

## Wynik w jednym akapicie

1.4.7 dobrze liczy i dobrze wraca po awarii, ale nie polecam go przyjmować. Janusz nie dał zgody na odbiór osobisty. Zespół potwierdził dwie usterki, które widzi zwykły użytkownik: rekord z niepewnego pliku i numer 112 uciekający z ekranu. Obie są poprawione w następcy 1.4.8, który czeka na powtórkę zespołu. Wiesław, przeniesienie historii i prywatny serwer pozostają zatrzymane.

## Gdzie co jest

| Dostawa | Plik |
|---|---|
| Rejestr wszystkich stanowisk, 23 wpisy | `REJESTR-ODBIORU-1.4.7.md` |
| Instrukcja dla Filipa | `INSTRUKCJA-FILIPA.md` |
| Instrukcja dla Astry Lokalnej | `POLECENIE-ASTRA-LOKALNA-1.4.8.md` |
| Zgodność One i Native Run | `ZGODNOSC-ONE-NATIVE-RUN.md` |
| Skład produktu, ekrany a dokumenty, One bez Wiesława | `SKLAD-PRODUKTU.md` |
| Rekomendacje A–G i trzy poziomy | `REKOMENDACJE-1.4.7.md` |
| Poprawki, odłożone, decyzje, kolejność | `PO-1.4.7.md` |

## Droga Filipa od ikony do trenera

Liczę dotknięcia w aplikacji. Wskazanie pliku w oknie systemu nie jest wliczone. Kroki 1–3 zmierzone w symulacji na Linuksie, z podmienioną przeglądarką. Windows nie jest sprawdzony.

| Krok | Dziś | Po zmianie |
|---|---|---|
| 1. Otwórz Centrum | 1 | 1 |
| 2. Zobacz właściwe wydanie | na górze odrzucone 1.0.2, 1.4.7 po „Sprawdź aktualizacje” i ponownym otwarciu Centrum | na górze nominowane |
| 3. Uruchom One | przycisk „Kandydat do oceny · 1.4.7” | 1 |
| 4. Zaloguj się na konto próbne | 0, samo | 0, samo |
| 5. „Dzisiaj” | 0 | 0 |
| 6. Otwórz plan | 1 | 1 |
| 7. Rozpocznij trening | One nie mierzy. Przycisk „Zmierz bieg telefonem” obiecywał więcej | „Pomiar biegu na Androidzie” prowadzi do opisu |
| 8. Zapisz trening z pliku | 5, trasa wymaga drugiego wyboru pliku | 3: „Dodaj aktywność”, „Wczytaj plik”, „Zapisz trening” |
| 9. Analiza | 5 i drugi wybór pliku | 0, jest pod zapisem |
| 10. Trener | 2 | 2 |

### Gdzie dziś trzeba wiedzieć coś, czego użytkownik wiedzieć nie powinien

| Miejsce | Co trzeba znać | Stan |
|---|---|---|
| duży przycisk Centrum | że 1.0.2 to nie to wydanie | poprawione na gałęzi Centrum |
| pierwsze założenie skrótu | terminal | zostaje. Robi to raz Astra Lokalna |
| przerwane przygotowanie wydania | ścieżka katalogu | poprawione: ten sam przycisk zaczyna od nowa |
| kopia i powrót | ścieżka danych | poprawione: dwa przyciski |
| zaawansowane w Centrum | nazwy M4, GC III, Flagship | zostają, pod „Zaawansowane” |
| telefon → One | adres komputera | bez zmian: telefon nie ma połączenia z laboratorium, przenosi się plik |

## Następca 1.4.8

Numer `986074e320be967f803512fb0b6ddd200b6694f2`. Nienominowany. Lista zmian i testów: `WYDANIE-1.4.8.md` na jego gałęzi.

| Próba autora na tym numerze | Wynik |
|---|---|
| Pełna regresja | 2644 zaliczone, zero błędów, 3 pominięte |
| Linux, 36 zadań, siedem pór i 84 próby w Chrome | 34 z 36, Actions 53142291605 |
| Windows, 10 zadań | 9 z 10, jedna powtórka 10 z 10, Actions 53142294725 i 53152045636 |
| Przejście 1.4.6, 1.4.7, 1.4.8 i powrót do 1.4.7 | wpisy zostały, dwa profile |
| Nowe celowe usterki | 22 z 22 wykryte |

Dwa czerwone zadania na Linuksie: w jednej z siedmiu pór próba języka dwa razy naraz odpowiadała na to samo pytanie (wada próby), a zestaw 19 nie wykrył jednej usterki w oknie Wiesława, tej samej co w 1.4.7. Na Windows miesiąc klubu przekroczył 15 minut, jak w pierwszym przebiegu 1.4.7.

Wcześniejszy numer następcy, `8c8978984a40e55a4aae38f7a8a94b11bc6a0abb`, miał cztery czerwone próby. Czekały na angielskie okno przeglądarki albo stare pole pliku. Poprawiłem próby, kod aplikacji jest ten sam.

## Native Run

Zatrzymany pierwszy pomiar odtworzony na kodzie nominacji i usunięty w 0.4-lab, numer `d75030df1a11b1eead0da2c422651236a174d4a6`. Dwie przyczyny: Android zamykał aplikację razem z Usługami Google Play, a ekran i pomiar były jednym procesem. Druga: aplikacja pytała układ kluczy jeszcze raz zaraz po starcie i odmowa kończyła pomiar. Teraz ekran i pomiar żyją osobno, a zawieszony pomiar mówi o tym wprost. Szczegóły i otwarta obserwacja: `ZGODNOSC-ONE-NATIVE-RUN.md`.

Pakiet do podpisu, sumy i instrukcja aktualizacji: `native-run/podpis/PODPIS.md` i `native-run/INSTALACJA.md` na `codex/native-run-next`. Klucza nie utworzyłem.

## Czego nie sprawdzono

Windows, prawdziwy telefon, GPS w kieszeni, zegarek, głos, czytnik ekranu, prawdziwe dane. Brak raportu nie jest zaliczeniem.
