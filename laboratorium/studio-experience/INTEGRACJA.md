# Do Klaudiusza I i Cloud III

ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE

## Klaudiusz I

Laboratorium działa w oddzielnym dokumencie. Nie ładować globalnego CSS ani obsługi history z demonstratora do panelu. Źródła to index.html z koncepcyjnym SVG, studio.css i studio.js. Pakowanie i próby są lokalnymi narzędziami. W produkcie użyć istniejącego routera, dotychczasowej autoryzacji i paczki postaci po zatwierdzeniu. Wariant sceny pozostaje niezależny od wyglądu postaci.

Wstecz powinien zamknąć najwyższy dialog i przywrócić fokus. Kolejny krok wraca do widoku źródłowego ze stanem listy. Gdy nie ma historii aplikacji, pozostawić systemowe wyjście. W hoście Androida sprawdzić sprzętowe Wstecz i gest krawędziowy w dialogu, po obrocie i po powrocie z tła. Nie konsumować tego samego gestu dwa razy. Przy zmianie konta lub utracie uprawnienia usunąć kontekst przed wyświetleniem danych. W razie usunięcia wpisu wrócić do uprawnionej listy z krótkim komunikatem. W laboratorium są tylko lokalne identyfikatory fikcyjnych wpisów.

Widoki codzienne są eksperymentami na syntetycznym planie. Przy integracji zachować pełny kalendarz, formularze i istniejące działania. Przenieść sprawdzone priorytety po odbiorze. Brak zmian map, kart, analiz i Replay. Wycofanie przez revert commitu laboratorium. Bez migracji.

## Cloud III

Punkty odniesienia to one/koordynacja/KONTRAKT-GLOSU.md, one/mowa.mjs, one/czeslaw/INTEGRACJA-ALIVE.md i one/czeslaw/WIESLAW-GALERIA.md. Przejrzano też wieslaw-lab/dokumenty/INTEGRACJA.md na 5707a30d. Demonstrator odtwarza lokalne fazy i wybrane zdania z fikcyjnego scenariusza. Nie emituje zdarzeń do One, nie wywołuje modelu ani urządzeń.

W docelowym komponencie zastąpić zegary funkcji speak i respond zdarzeniami one-glos v1 z istniejącego adaptera. Zachować wersja, faza, kod, pakiet, silnik, mikrofon, syntezaPL i tryb. Techniczne pola pozostają poza tekstem dla użytkownika.

| Faza w interfejsie | Obraz i działanie |
|---|---|
| spoczynek | Delikatny ruch i mruganie. Porozmawiaj rozpoczyna sesję wyłącznie po świadomym wyborze. |
| nasluch | Przechylenie głowy, napis Słucham i transkrypcja. Wyłącznie po potwierdzeniu nasłuchu. |
| oczekiwanie | Trzy punkty i status. Mikrofon wyłączony. |
| synteza | Ruch ust tylko między faktycznym startem i zatrzymaniem odtwarzania. Wyciszenie zachowuje napisy. |
| blad | Przyczyna w zwykłym języku, naprawa i tekst. Osobno brak zgody, urządzenia, pakietu i błąd odczytu. |
| przerwanie | Anulować rozpoznanie, oczekiwanie i odczyt. Ignorować spóźnione zdarzenia poprzedniej wypowiedzi. |

W laboratorium ruch ust wskazuje symulowany stan. Nie jest synchronizacją fonemów. Sterowanie tempem dotyczy czasu prezentacji. Historia docelowa wyłącznie z autoryzowanego źródła Cloud III. Dane odpowiedzi wstawiać jako tekst. Głos nie zatwierdza zmian planu. Lustro to jedynie opis miejsca w wyborze sesji. Bez kamery i wnioskowania o zdrowiu.

Do decyzji przed integracją pozostają zatwierdzona paczka graficzna, sposób sygnalizowania zakończenia i anulowania odpowiedzi w strumieniu, ograniczenia pracy w tle oraz obsługa dostępnych głosów na urządzeniu.
