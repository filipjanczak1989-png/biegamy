# synchro-1: podsumowanie biegu z telefonu do One

Stan: laboratorium. Kod telefonu: `native-run/android/wysylka`. Kod One: `one/convergence/bieg-z-telefonu.mjs`. Zgodność sprawdza `native-run/zgodnosc/synchro.mjs`.

Od 0.6-lab aplikacja wysyła podsumowanie sama, na prywatny serwer BiegaMy właściciela (zlecenie BIEGAMY LIVE, 2.01.2027). Warunki: telefon połączony kodem z konta tej osoby i jej „Wyślij” przy każdym biegu. Bez połączenia aplikacja nie rozmawia z siecią wcale. Plik zapisany przez człowieka działa dalej, także z trasą.

Ekran aplikacji (WebView) nadal nie ma dostępu do sieci. Wysyła wyłącznie kod natywny (`Wysylka.kt`), na jeden adres HTTPS zapisany przy połączeniu. Usunięcie biegu w telefonie nie kasuje go z dziennika, jeśli BiegaMy już go potwierdziło. Próba całości: `native-run/android/emulator/wysylka.mjs`.

## Zasady

1. Prawdą jest dziennik w telefonie. Wysyłka go nie zmienia i nie usuwa, także po potwierdzeniu.
2. Wychodzi samo podsumowanie. Trasy, planu i nazwy konta w nim nie ma, a nieznane pole odrzuca całość.
3. Każdy bieg wysyła człowiek. Zakończenie treningu niczego nie wysyła.
4. Kluczem biegu jest numer sesji nadany w telefonie. Powtórka tej samej treści daje ten sam wynik, a inna treść pod tym samym numerem niczego nie zmienia.
5. Podobny bieg z zegarka albo wpisany ręcznie to pytanie do osoby. Nic nie łączy się samo.
6. Bieg ma konto wpisane w chwili zgody. Po połączeniu telefonu z innym kontem nie trafi do nowej osoby.
7. Usunięty bieg zostawia sam numer. Spóźniona wysyłka i kopia zapasowa go nie przywrócą.

## Podsumowanie

| Pole | Znaczenie |
|---|---|
| `sesja` | numer sesji, UUID |
| `utc`, `strefa` | początek w ms UTC i strefa telefonu w chwili startu |
| `rodzaj` | nazwa treningu |
| `metry` | dystans razem z oszacowanym |
| `szacowaneM` | ile z tego oszacowane bez sygnału |
| `czas` | sekundy od startu do końca |
| `aktywny` | sekundy bez pauz i przerw procesu |
| `ruch` | sekundy ruchu albo `null`, gdy nie zmierzono. Zera nie ma |
| `przerw`, `przerwyS` | przerwy w działaniu pomiaru |
| `jakosc` | `pełna`, `ograniczona`, `słaba`, `brak` |
| `aplikacja` | wersja |

Plik: `{"v":1,"typ":"biegamy-podsumowanie","trening":{…}}`. Wczytuje się go w One, w zakładce Telefon. Plik i wysyłka mają ten sam numer i te same reguły, więc jedno i drugie razem to nadal jeden trening.

`odcisk` = SHA-256 z tablicy JSON wartości w kolejności z tabeli.

## Rozmowa

`POST /v1/bieg-z-telefonu`, JSON do 16 KB, bez ciasteczek i nagłówka Origin.

| Żądanie | Odpowiedź |
|---|---|
| `{v:1,typ:'polacz',kod,nazwa}` | `{v:1,klucz,konto,nazwa}`. Kod z One działa raz i 10 minut |
| `{v:1,typ:'wyslij',konto,trening}` | `{v:1,konto,sesja,odcisk,stan}` |
| `{v:1,typ:'wycofaj',konto,sesja}` | `{v:1,konto,sesja,stan}` |
| `{v:1,typ:'stan',konto,sesje}` | `{v:1,konto,sesje:[{sesja,stan}]}` |
| `{v:1,typ:'odlacz'}` | `{v:1,odlaczony:true}` |

Poza `polacz` każde żądanie ma nagłówek `Authorization: Bearer <klucz telefonu>`. One trzyma tylko skrót klucza, telefon trzyma go zaszyfrowanego.

Stany w One: `zapisany`, `czeka` (podobny bieg), `duplikat`, `wycofany`, `inna-tresc`, `zla-data`, `nieznany`.

| Kod | Telefon |
|---|---|
| 200 z tą sesją, tym kontem i tym odciskiem | potwierdza |
| 200 z czymkolwiek innym | ponawia: to nie jest potwierdzenie |
| brak odpowiedzi, 429, 5xx | ponawia po 1 minucie, potem coraz rzadziej, najwyżej co 6 godzin |
| 401 | prosi o ponowne połączenie, bieg czeka |
| 400, 409, 413 | czeka na decyzję człowieka |
| 403, 426 | próbuje raz na dobę |

## Awarie

- Utracona odpowiedź: telefon wysyła drugi raz, One oddaje ten sam stan z `powtorzenie:true`.
- Znak „mógł dojść” jest na dysku przed wysłaniem. Dzięki temu usunięcie biegu po utraconej odpowiedzi wie, że musi go wycofać także w One.
- Zabity proces i restart One: stan każdej sesji jest zapisany w całości albo wcale.
- Zmiana reguł liczenia w nowszej aplikacji: gdy liczby są inne niż w chwili zgody, telefon pyta jeszcze raz.
- Zegar telefonu przestawiony do przodu: One odmawia (`zla-data`), oryginał zostaje w telefonie.
