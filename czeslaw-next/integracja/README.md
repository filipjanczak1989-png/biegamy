# BiegaMy.run • kontrakt próbny v1

Moduł działa wyłącznie w procesie testowym. Wykorzystuje Run i regułę odznak. Nie loguje do serwisu i nie ma endpointu. Nie wolno podłączać fabryki testowej do widoków studia. Uruchom z katalogu repozytorium poleceniem `node --test tests/czeslaw-next-integracja.test.js`.

## Granice odczytu

Fabryka tworzy dwa uchwyty do jednej syntetycznej sesji. Zestaw próbnych zgód pochodzi z testu. Klient wysyła wyłącznie tekst JSON o długości do 160 znaków, np. `{"wersja":1,"zakres":"plan"}`. Dodatkowe pola są odrzucane. Odpowiedź zawiera wersję, zakres i znacznik demo.

| Zakres | Widok | Warunek | Wynik |
| --- | --- | --- | --- |
| plan | zawodnik | plan | identyfikator przykładu i opis |
| historia | zawodnik | historia | kopia czasu w sekundach i pełnych metrów |
| odznaki | zawodnik | historia i odznaki | progi testowe osiągnięte w tej sesji |
| trener | trener | historia i trener | łączne metry i liczba prób bez prawa edycji |
| spolecznosc | zawodnik | spolecznosc | publikacja zawsze wyłączona |

Symulacja wymaga zgody na plan i historię oraz potwierdzenia przykładu. Limit dziesięciu prób w sesji. Żaden klient nie może przesłać własnego wyniku. Cofnięcie historii usuwa ją z sesji i zamyka odczyty zależne. Zamknięcie lub zastąpienie sesji unieważnia oba uchwyty. Odczytanej wcześniej kopii nie da się odebrać, więc docelowy interfejs musi również opróżnić widok i pamięć podręczną.

## Przed realnym połączeniem

1. Właściciel zatwierdza cele, zakres minimalnych pól, widoczność, retencję i wycofanie zgód. Brak decyzji blokuje dostęp.
2. Serwer wyznacza konto z sesji, sprawdza aktualne relacje trenerskie i zgodę dla każdego żądania. Identyfikator urządzenia ani deklaracja klienta nie dają dostępu.
3. Dla zatwierdzonego planu serwer dostarcza wersję i etapy. Konflikt wersji lub brak łączności zatrzymuje synchronizację. Zmiany wymagają nowego zatwierdzenia przez uprawnionego trenera.
4. Odznaki produkcyjne oblicza zatwierdzone źródło. Publikacja społecznościowa wymaga odrębnej decyzji dla konkretnego wyniku. Nigdy nie publikować symulacji.
5. Oddzielny audyt obejmie cofnięcie dostępu na innych ekranach, wygaśnięcie sesji w trakcie transmisji, izolację kont i testy odmowy na serwerze. Brak integracji z modelem i brak przesyłania śladu, głosu lub obrazu.
