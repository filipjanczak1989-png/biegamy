# slad-1: pełna trasa z telefonu na komputer osoby

Stan: **laboratorium**. Jest kod trzech stron (`slad-1.mjs`) i próba z prawdziwym kodem One (`zgodnosc/slad-pelny.test.mjs`). Nie ma tego w aplikacji na telefon ani w One. Włączenie wymaga decyzji Dyrektora, nowej zgody użytkownika i serwera One w internecie.

## Jak jest dziś

Cała droga już działa, tylko przenosi ją człowiek. W telefonie: **Trening zapisany → Trening z trasą → Z trasą**. Na komputerze: **Dodaj aktywność → Wczytaj plik**. Z jednego pliku powstaje karta treningu, mapa, wykresy, Replay, rekordy i statystyki. Wysyłka siecią (`synchro-1`) przenosi samo podsumowanie.

## Co zmienia slad-1

Trasa idzie tą samą drogą co podsumowanie, ale zamknięta kluczem, którego serwer nie ma. Serwer jest tylko skrzynką.

1. Przeglądarka tworzy klucz. Część prywatna nie daje się wyjąć i zostaje na tym urządzeniu. Część publiczna jest w kodzie, którym łączy się telefon.
2. Po biegu telefon pyta przy tym jednym treningu: „Przekazać też trasę na komputer? Serwer jej nie przeczyta.” Domyślnie nie.
3. Telefon zamyka dokładnie ten plik, który dziś zapisuje człowiek. Jedna postać danych, jeden kod odczytu.
4. Skrzynka przyjmuje trasę tylko do biegu, którego podsumowanie już ma, pod tym samym odciskiem. Trzyma ją najwyżej 7 dni.
5. Przeglądarka otwiera paczkę, sprawdza numer treningu i oddaje plik temu samemu kodowi co „Wczytaj plik”. Dopiero wtedy skrzynka usuwa paczkę.
6. Zapamiętanie trasy na komputerze to nadal osobna zgoda, taka jak dziś.

| Pole | Znaczenie |
|---|---|
| `konto`, `sesja`, `odcisk` | dla kogo, który bieg, które podsumowanie. Jawne, ale podpisane razem z treścią |
| `klucz`, `sol`, `iv` | jednorazowa część publiczna telefonu i wartości losowe |
| `tresc` | plik „Z trasą” spakowany i zaszyfrowany. Do 5 MB |

Szyfrowanie: ECDH P-256, HKDF-SHA-256, AES-256-GCM. Wszystko jest w Androidzie 9 i w przeglądarce, bez dodatkowych bibliotek.

## Kiedy trasa znika ze skrzynki

Po odebraniu, po 7 dniach, po wycofaniu biegu, po odłączeniu telefonu i po usunięciu konta.

## Gdy coś pójdzie nie tak

- Wyczyszczona przeglądarka albo inny komputer: klucza nie ma, paczki nie da się otworzyć. Oryginał jest w telefonie, więc wystarczy wysłać jeszcze raz albo przenieść plik.
- Zmieniona paczka, obce konto, inne podsumowanie: nie otwiera się. Podsumowanie w dzienniku zostaje.

## Czego to nie rozwiązuje

Serwer nadal wie, kto, kiedy i ile biegał, bo to jest w podsumowaniu. Rozmiar paczki zdradza w przybliżeniu czas biegu. Trener trasy nie dostaje.
