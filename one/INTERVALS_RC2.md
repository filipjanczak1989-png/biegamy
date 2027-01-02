# Odbiór Intervals.icu • warunek przejścia do wspólnego RC2

Stare wejście zostaje. Na `be3aa5d4` względem `8e84fd28` nie było zmian w sb.js, zawodnik.html, profil.html, intervals-callback.html, js/zrodlo-zegarka.mjs, supabase/functions ani supabase/migrations. Nie jest to dowód wdrożenia ani ciągłości u dostawcy. One nie posiada jeszcze pełnego portu synchronizacji Intervals do swojego dziennika. Nie wyłączać starej synchronizacji. Nie przekazywać plików FIT jako zastępstwa za połączenie z dostawcą.

## Powtarzalna kontrola bez sieci

Windows PowerShell, Node 24.12.0, korzeń czystego kodu One. Kontrola różnic ma wymuszać ponowny przegląd przy zmianie dowolnego z tych plików.

```powershell
git diff --exit-code 8e84fd28e119d6c8f9566411a6a4a5f3f33dbaa5 HEAD -- sb.js zawodnik.html profil.html intervals-callback.html js/zrodlo-zegarka.mjs supabase/functions supabase/migrations
if($LASTEXITCODE){throw 'Zmiana kontraktu starej aplikacji wymaga przeglądu'}
node --test --test-concurrency=1 'tests/blizna-627*.test.js' 'tests/blizna-18-*.test.js' 'tests/blizna-36-*.test.js' 'tests/blizna-37-*.test.js' 'tests/blizna-38-*.test.js' 'tests/blizna-95-*.test.js' 'tests/blizna-232-*.test.js' 'tests/blizna-444-*.test.js' 'tests/blizna-541-*.test.js' tests/kolizja-importu.test.js
if($LASTEXITCODE){throw 'Przerwij odbiór Intervals'}
```

## Ścieżka do sprawdzenia na izolowanym środowisku

* Profil i odświeżanie korzystają ze wspólnego WATCH.sync w sb.js. Wywołanie intervals-sync wymaga aktualnej sesji i identyfikatora zawodnika. Sprawdź własność konta po stronie usługi. Bez sesji oczekuj 401, dla obcego zawodnika 403 i braku zapisów.
* Kod repozytorium _shared/intervals-zapytanie.mjs kończy obsługę wcześniej zapisanych kluczy API o północy czasu polskiego 31.12.2026. Przygotować użytkowników do OAuth. Sprawdzić połączenie, cofnięcie, ponowienie i ponowną autoryzację. Nie wprowadzać nowych kluczy API, nie kopiować poświadczeń do One ani do logów.
* Odtworzyć na syntetycznym koncie A dwie aktywności dostawcy o tych samych kilometrach i różnych ID. Zanotować dwa identyfikatory training_logs. Wymusić webhook przed ręczną synchronizacją, po niej i w trakcie. Po ponowieniu i restarcie mają pozostać dwa wpisy. Sprawdzić kolizję telefonu, FIT i Intervals. Nie scalać na podstawie dystansu. Konto B z własnym ID i oddzielna organizacja nie otrzymują wpisów A.
* Zweryfikować datę startu w Warszawie na granicy doby, pominięte dane tętna, prawidłowy typ i przypięcie planu. Sprawdzić bieg w dwóch wersjach. Obecny sync odfiltrowuje znane external_id, webhook traktuje konflikt unikalności jako powtórzenie. To nie potwierdza przeniesienia korekty ani usunięcia. Porównać historię, oceny i zgodę przed oraz po. Rozbieżność blokuje przełączenie źródła.
* Dla częściowego importu sprawdzić wstawione identyfikatory i czytelne przyczyny pominięcia. Dla całkowitej awarii brak komunikatu sukcesu. Dla 429 respektować Retry-After, dla wygasłego tokena sprawdzić brak dalszego importu webhookiem. Po odłączeniu nie usuwać danych bez świadomej decyzji.
* Odbiór łączności z prawdziwym kontem i test synchronizacji w obu aplikacjach wymagają osobnego zatwierdzonego środowiska oraz zgody. Zachować tylko czasy, kody, liczniki, zanonimizowane identyfikatory i SHA. Bez dostępu do produkcji.

Kryterium przełączenia to zgodność zbioru aktywności, uprawnień, godzin, korekt i podsumowań po powtórzeniu. Przy braku dowodu nowa wersja nie zastępuje starej. Powrót oznacza pozostawienie starej ścieżki bez równoległego podwójnego zapisu.
