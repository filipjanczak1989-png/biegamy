# RC XXXI • Wielki bałagan rodzinny

One 1.4.6 w wersji roboczej 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. **W badanych ścieżkach dane pozostały przy właściwych osobach.** Syntetyczne konta, lokalna usługa HTTP, Chromium 156. Bez mikrofonu, zewnętrznego AI i prawdziwych danych. Rodzina oznacza tu parę osób korzystających z jednego profilu przeglądarki. Nie badano uprawnień opiekuna prawnego.

## Wspólny telefon w domu

[Wyniki 1000 logowań](families.csv) · [Przebieg](phones.log) · [Przygotowanie kont](seed.log)

250 niezależnych kontekstów Chromium, po pięć naraz, z emulacją dotyku i szerokością 360 px. Dwa konta w każdej parze dzieliły jedną kartę, pamięć lokalną i IndexedDB. Kolejność A → B → A → B. Konta danej pary miały tego samego trenera. Na każdym wejściu porównano właściwy identyfikator, dystans, czas i datę biegu, plan tygodnia, zgłoszenie bólu i znacznik prywatnej wiadomości do trenera. 1000/1000 zgodnych. Po każdym wylogowaniu odczyt kontekstu zakończonej sesji dał 401.

Po zalogowaniu odłączano sieć w przeglądarce. Przy pierwszym wejściu każdego użytkownika mechanizm szkiców nie miał dla niego kopii. Zapisano i odczytano szkic z własnym znacznikiem. Po odzyskaniu sieci tester wylogował osobę i przeładował kartę. Po powrocie właściciela odzyskano 500/500 szkiców. To scenariusz z domyślną ochroną szkiców. Wylogowanie odbywało się online.

Tester korzystał z własnej strony, API One, testowego dostawcy tożsamości i modułu szkiców produktu. Klucze do prób dostarczał tester. Nie jest to 1000 przejść po ekranach produktu. W pierwszej próbie trzeba było poprawić obsługę tras Playwright w testerze.

## Telefon oznaczony jako wspólny

[12 prób w dwóch kartach](shared.log). W pierwszej karcie potwierdzono działanie kopii planu i szkicu, następnie odcięto sieć. Druga karta włączyła tryb wspólny. Pierwsza nie mogła ponownie zapisać szkicu. Lista kopii była pusta, a ponowne otwarcie planu offline nie zwracało planu. Po przeładowaniu tryb pozostał włączony i nie było kopii w lokalnym magazynie. Użyto modułów One i syntetycznego źródła planu. Nie badano kasowania już wyświetlonej treści na ekranie w tej próbie.

**Wskazówka dla UX** — przed włączeniem trybu wspólnego warto jasno wymienić lokalne kopie, które przestaną być dostępne. Zwykła zmiana konta i włączenie trybu wspólnego dają różne wyniki.

## Trener i zawodnik na tym samym koncie

[Próba ról](roles.log). Piotr odczytał własne 7310 m, w roli trenera 5030 m Ani. W roli zawodnika odczyt jej treningu zwrócił 403. Po cofnięciu zgody stara sesja trenera dostała 401. Po restarcie i ponownym wejściu trener dostał 403. Oboje zachowali własne biegi.

[Pamięć lokalna](memory.log) — dodatkowo powtórzono 12 testów produktu, w tym rozdzielenie preferencji osób i organizacji. Nie badano Alive V, przerywania rozmów ani usuwania danych w trakcie tury modelu. Wynik nie zamyka ustaleń Astry III.

## Odtworzenie

W katalogu rc31 na gałęzi wicedyrektor/rc31. Node 24.22.3 dla testów API, Node 24.12.0 dla dodatkowej regresji pamięci, Python 3 z Playwright, chromium w PATH. Pełny przebieg nadpisuje dowody w kopii. Skrypt zbiorczy łączy etapy uruchamiane oddzielnie.

```sh
python verify.py
bash run.sh
```

## Dodatkowe przejście przez interfejs One

[Log próby mobilnej](ui.log). Uruchomiono istniejący scenariusz produktu w Chromium na Node 24.12.0 z przypiętymi składnikami Three i Next. Pierwsze uruchomienia wymagały dobrania wersji Node i uzupełnienia zależności. Inna osoba nie zobaczyła niedokończonego biegu ani informacji o nim. Dwa równoczesne formularze wróciły i zapisały się po jednym razie. Po pół godzinie offline wróciły 52 pola planu siłowego trenera, kolejność i możliwość zapisu. To oddzielny scenariusz interfejsu na mniejszej liczbie kont.

Z katalogu głównego przygotowanej kopii One z Node 24.12.0 i składnikami wydania

```sh
BM_CHROMIUM=$(command -v chromium) python -u one/alpha/mobile/proba-szkicu.py
```
