# Reality Check XL · Wspólny odbiór One 1.4.7

Każdy wynik w tym katalogu dotyczy **4a26efa24c374c6832dfd71c248f0777e93240ae**, sekwencja 24. [Przydział odbioru](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/ODBIOR-1.4.7.md). Linux, Node 24.12.0, syntetyczne konta, lokalny HTTP i lokalny symulator kalendarza.

**PASS laboratoryjny w sprawdzonym zakresie One. Odbiór użytkowy pozostaje otwarty.**

Najważniejsza próba to [pięć odtworzeń bez ponowień](wyniki/direct.log). W direct.mjs wyłączyłem Wiesława i usunąłem wysyłki po odtworzeniu z testera XXXIX. Przywracałem kolejno kopie z 3, 2, 1, 2 i 1 wpisem na osobę. W każdej rundzie One pokazało 1500/1500 treningów, 11 749 500 m oraz 4500 wpisów odznak. Weryfikacja obejmuje czas UTC i dystans każdej aktywności, dystanse sportowe oraz listę odznak względem stanu wyjściowego. W każdej rundzie uzyskano też 200/200 odmów po utracie uprawnień, 100/100 dostępów nowych trenerów i 300/300 zmienionych planów. Te same 500 kont przeszło wszystkie rundy.

## Co sprawdziłem

| Próba | Obserwacja | Dowód |
|---|---|---|
| XXXVI, przerwanie procesu i stara kopia | Po 500 zgodnych stanów w każdej próbie. Po 100 aktywnych alarmów, cofnięć zgody, zmian trenera, zamkniętych alarmów i kontroli. Każde konto sprawdzone w dwóch sesjach. | [restart](wyniki/restart.csv), [kopia](wyniki/kopia.csv) |
| Zajęta baza i alarm | Po restarcie alarm został, kalendarz symulatora pusty. W kontroli bez alarmu wyszedł trening 6200 m. | [zapis](wyniki/lock.log), [eksport](wyniki/watch.log) |
| XXXVII-01, dodatkowe sprawdzenie z wyłączonym pomocnikiem | Po przywróceniu oraz po kolejnym restarcie 500/500 planów zgodnych z odczytem po zmianie. 100/100 właściwych osób z ochroną, 400/400 bez blokady. Rozmowa niedostępna na wszystkich kontach. | [bez](wyniki/bez.log) |
| XXXVIII, 30 dni | 500 kont, 1500 treningów, 7 896 000 m. Sprawdzono 500 wiadomości u trenera. Proces przerwany po 15 dniach. | [oryginał](wyniki/month.log), [powtórka](wyniki/month147.log) |
| XXXIX, jesień | Po 500 porównań w ośmiu wariantach. Godzina przesunięcia plus 120 sekund daje pytanie, plus 121 oznacza osobny bieg. Przy 02:10 drugie zatwierdzenie FIT wymaga decyzji. Pięć ponowień tej decyzji zachowuje jeden lub dwa wpisy zgodnie z wyborem. | [zegar](wyniki/clock.log) |
| Ochrona, plany, pomiary | 31/31 w trzech plikach nominacji. | [One](wyniki/one.log) |

## Dwa historyczne błędy testera na nowej wersji

Pierwsze wyniki zostały zachowane. RC XXXVIII w month.mjs:73 oczekuje jednego wpisu po powrocie do kopii z dziesiątego dnia. Otrzymał 5000, 5010 i 5020 m dla pierwszego konta. W month147.mjs zmieniłem oczekiwaną liczbę na trzy oraz ścieżki importów. Porównanie sprawdza konkretne dystanse każdego konta.

RC XXXIX w loop.mjs:109 zgłasza 2000 niezgodności snapshot. Cztery rundy z wcześniejszymi kopiami po 500 osób miały już trzy wpisy zamiast jednego albo dwóch. Przed każdą serią ponowień było 1500 treningów. Skrypt następnie ponawia łącznie 3000 zapisów ręcznych i 2500 zatwierdzeń FIT. Suma się nie zmieniła. [Pierwszy przebieg](wyniki/loop.log).

## Zakres i ograniczenia

- Historyczne próby używają ustawień własnego środowiska One, także lokalnej logiki rozmowy i przełączania modułów. Wynik izolacji pochodzi z osobnej próby bez.mjs z wieslaw:false, direct.mjs, safety.mjs i testów One. Żadnej oceny żywej rozmowy lub skuteczności rozpoznawania objawów.
- Skrypt RC XXXVII repeat.sh jest przypięty do 1.4.6 i odmawia pracy na 1.4.7. Zachowałem ten warunek. Zastępcza próba bez.mjs bada skutek cofnięcia bazy w One. Nie powtarza całego prototypu SAFE RESTORE Astry V. Pięć grup po 100 osób obejmuje skrócenie, odwołanie, dzień wolny, zmianę rodzaju oraz zmianę z alarmem z formularza. Wzorzec to stan odczytany przed awarią. Dwa wcześniejsze rozruchy testera na pięciu kontach miały błędy w danych żądania (minuty null) i oczekiwanym kodzie wyłączenia (One zwraca 503). Pliki pilot i pilot2 zachowane wyłącznie jako ślad.
- Cofano katalog baz przy zachowanym zewnętrznym zapisie kontrolnym. Jednoczesne cofnięcie całej maszyny pozostaje poza próbą. Po 30 dobach domyślna blokada planu ustępuje, w osobnej próbie eksport pozostawał wstrzymany. [Granica czasu](wyniki/boundary.log) i [eksport](wyniki/expiry.log). Wymaga decyzji przed użytkowaniem.
- Bez sprzętu, produkcji, danych osobowych, modelu i płatnych wywołań. F16-PLAN pozostaje na liście integratora poza tym odbiorem. Brak oceny pełnej migracji, map i APK.
- Instalacja npm zgłosiła błąd rozpakowania Three.js. Użyłem lokalnego pakietu z identycznym package-lock.json z Off147. Przygotowanie One potwierdziło 42 składniki, 0 błędów. Skanera zdjęć nie badano.

## Powtórzenie

W katalogu rc40 uruchom `sha256sum -c SHA256SUMS` i `python3 sprawdz.py` dla zachowanych obserwacji. Pełny przebieg z klonu Git wymaga Node 24.12.0, Pythona 3 oraz Bash. `bash odtworz.sh` tworzy osobny worktree i pozostawia tam logi. Korzysta z przypiętych źródeł testerów. Sprawdza też historyczne kody niepowodzeń. Wycofanie materiałów polega na pominięciu katalogu rc40, bez migracji i zmian w One.
