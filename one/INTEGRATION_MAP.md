# Mapa integracji BiegaMy One

## Uruchomienie lokalne

Najpierw wykonaj [instalację](INSTALACJA.md). W PowerShell w katalogu .one wykonaj `node one/start.mjs`, potem otwórz adres podany w terminalu. Domyślna alternatywa `node one/serwer.mjs` trzyma wszystkie próby w pamięci. Tryb trwały wymaga jednorazowego kodu z lokalnego terminala. Tryb pamięciowy pozostawia swobodny wybór kont. Bez połączenia z produkcją. Nigdy nie wystawiaj portu w sieci.

1. W tym samym terminalu wpisz demo i naciśnij Enter. Skopiuj wyświetlony jednorazowy kod do pola w przeglądarce. Wybierz Studio • trzy role (demo). W Planowaniu przygotuj i zatwierdź szkic. W polu Kontekst przełącz się na Zawodnika.
2. Otwórz Kalendarz. Porównaj zmianę i wróć do tygodnia. Wybierz Ćwicz przy mobilności. Po pięciu sekundach pokazuje się licznik. Każde powtórzenie potwierdź ręcznie. Pauza zatrzymuje prowadzenie. Zakończenie zachowuje ostatni potwierdzony krok.
3. Po restarcie przez to samo polecenie wybierz ponownie konto i rolę. Wznów ćwiczenie z planu. Wróć do Trenera i sprawdź liczbę potwierdzeń przy właściwym podopiecznym.
4. World ładuje się dopiero po wyborze. Wybierz symulator bieżni, rozpocznij i po kilku metrach naciśnij Stop. Sprawdź zapis wirtualny po powrocie. Nie wpływa na cel kilometrowy. Czesław Next otwiera dodatkowo samodzielny przegląd Alpha z własnymi danymi demonstracyjnymi.

## Punkty odniesienia

Sprawdzono nazwy i identyfikatory 390 lokalnych i 260 zdalnych gałęzi przez Git, z dokładnym przeglądem integracji poniższych czterech. Identyfikator nie stanowi kwalifikacji wydania. Nie scalano gałęzi.

Składnik | Przypięty stan | Kontrakt | Granica
---|---|---|---
BiegaMy.run | zdalny main 08ee2340, baza One | oryginalny render, style, kalendarz i dopasowanie logów z kalendarz.html | odczyt jednego tygodnia, bez usług, edycji i danych posiłków
Next | one/next-lokalny 1b1c0a40 | sesja Body, katalog i reguły Next, bez kamery | dwie serie mobilności w tygodniu próbnym, bez pomiaru techniki
World | one/world 14e4d0e3 | trasa, oryginalny Czesław, gra i Three.js z world/node_modules | ostatnie 30 wpisów w pamięci profilu, bez trwałych osiągnięć
One | baza 197741fb | jedno wejście, uprawnienia, plan, tydzień, ręczny postęp, raport, historia gry | lokalny wybór konta bez prawdziwej autoryzacji tożsamości

## Przygotowanie świeżej kopii PR 9

Wykonaj [instalację](INSTALACJA.md).

Sprawdzenie integracji wykonaj poleceniem `node --test --test-concurrency=2 "one/*.test.mjs" one/world/test.mjs`.

 Node 24.12.0, SQLite eksperymentalne. Źródła przypina wersje.json, tekst z normalizacją CRLF. Brak lub zmiana składnika blokuje tylko jego uruchomienie. Nie aktualizować sum bez kontroli API, fragmentów kalendarza i testów przeglądarki. Nie ładować oryginalnego sb.js. Pierwsze otwarcie komponentu zleca odczyt jego zasobów. Ramki działają z nieprzezroczystym pochodzeniem bez dostępu do sesji i kamer. Kanał gry dopuszcza tylko jej bieżące okno. Serwer odrzuca obce źródła wyniku i niespójne ponowienia.

## Stan danych i awarie

Kalendarz i prowadzenie korzystają z jednego zatwierdzonego planu. Strefa tygodnia to Europe/Warsaw. Plik serie-lokalne.sqlite w wersji 2 zachowuje dla czterech próbek zatwierdzony układ tygodnia, wersję, numery przydziałów, stan zgody testowej i kroki. Zmiana rodzaju treningu nadaje zmienionym dniom oddzielne numery przydziałów. W trybie trwałym wznow.mjs szkice i historia decyzji wracają z migawki, a wyniki gry z osobnej tabeli klubu. Limit 30 dotyczy tylko odczytu. Do powrotu potrzebny jest ten sam katalog próby i nowy kod wejścia. Odwołane członkostwa syntetyczne są zapamiętywane od formatu migawki 2. Dawne wersje nie zawierały tych decyzji, więc nie da się ich odtworzyć wstecz. Właściciel może przywrócić wyłącznie zestaw ról z pierwotnej konfiguracji swojego studia. Dostęp trenera do wyniku nadal wymaga oddzielnej zgody testowej. Plan jest powtarzalnym tygodniem. Przy otwarciu poprzedniego formatu v1 wewnątrz próbnej bazy SQLite powstaje dodatkowa tabela bez zmian starych kroków. W v1 nie ma informacji o zgodach, dlatego trener traci dostęp do chwili jawnego przywrócenia testowej zgody. Utrata połączenia wymaga ponownego sprawdzenia zapisu. Brak buforowania dodatkowych powtórzeń offline. Nie ma automatycznego startu. Postęp jest ręczny i nie dopisuje kilometrów, rekordów, odznak ani cegiełek.

Pełna aplikacja z uwierzytelnieniem pozostaje do uruchomienia na odizolowanych usługach. Pozostałe moduły z FEATURE_INVENTORY.md pozostają w źródłach w niezmienionej postaci. Dzień, jedzenie, generator, historia, wiadomości, profil, społeczność, powiadomienia i trener potrzebują zgodnego adaptera danych i reguł dostępu. Odznaki, wyzwania, Miasto Dobra, Dla Fabianka, wydarzenia i waluty wymagają odtworzenia rzeczywistych reguł na zatwierdzonych próbkach. Nie zastępować ich wynikiem z gry. Nie podłączono rozliczeń, Androida, urządzeń i kont. Szczegóły dalszej pracy w NEXT_TASKS.md.

## Oryginalna aplikacja w teście

Uruchom w PowerShell z .one po sprawdzeniu wolnej pamięci i wyłączeniu łańcucha publikacji.

```powershell
$env:BM_CHROMIUM = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node one/proba.mjs
```

Ostatnia karta ładuje oryginalne index.html, lokalne skrypty i SDK przez przechwytywanie żądań w Chromium. Tylko zamknięta lista zasobów. Wszystkie pozostałe żądania tej karty są zatrzymywane. Połączenia usług i wysyłka formularzy są zablokowane. To sprawdzian wejścia do dotychczasowej aplikacji. Serwer One nie udostępnia sb.js. W panelu One nadal wybieramy wyłącznie konto syntetyczne. Pełne połączenie z aplikacją po zalogowaniu wymaga oddzielnej, sprawdzonej konfiguracji testowej.

Maraton II. Wpisz w terminalu demo lub b2, wklej bieżący kod i wybierz konto. W roli zawodnika dostępny jest dzień, energia posiłków, katalog odznak i zasady akcji. Wiadomości wymagają zgody trenerskiej. Społeczność pokazuje wyłącznie świadomie udostępnione pełne serie bieżącego tygodnia. Plik klub-lokalny.sqlite zachowuje syntetyczne zdarzenia. Wybierz Odśwież widok dla danych drugiego okna.

Próba odznak wymaga strefy Europe/Warsaw dla lokalnego tygodnia oryginalnych reguł. W roli zawodnika wczytaj dwie próbki, wybierz „To ten sam trening”, następnie „Sprawdź odznaki próbne”. W katalogu wybierz „Zdobyte w próbie”. Obie próbki to testowe biegi spokojne z 1 stycznia 2026. Data rozliczenia jest stała. Reguły zależne od konta, danych społecznych, tempa, odczuć i zewnętrznych usług nie mają w próbie pełnych danych. Nie importujemy historii rzeczywistych przyznań.
