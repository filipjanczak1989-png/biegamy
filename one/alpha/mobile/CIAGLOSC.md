# Never Lose My Place • odbiór techniczny

**Decyzja dla integratora.** Przyjąć do integracji port routera, osłony PWA i diagnostykę. Wstrzymać odbiór pełnego powrotu użytkownika i cofanie ze szkicami do 1.3.3. Trwała pamięć miejsca wymaga podłączenia przez Klaudiusza. Nie zmieniono routera, CSS, serwera, widoku Wiesława, wpis-biegu ani zasad uprawnień.

| Zakres | Identyfikator |
|---|---|
| Baza 1.3.5 | d3617f9e8ec7ee3351771a27522d618a5e8830f0 |
| Wydanie porównawcze 1.3.6 w próbach PWA | 0b7b19c182ebc90972280793eb5a30a73c1f9093 |
| Rejestr sprawdzony przy odbiorze | c26bd6a19c52c076313f540836af1a1dce5f6a26 |
| Starszy kandydat 1.3.3 odrzucony w STAN | 50cdf1ccb0f2f9414a4f47531252896050dcc9ca |
| Czubek gałęzi stabilizacji, bez nowej nominacji | 3a7b9afd2684a808196708e57b094c91e5b86d86 |
| Kod dostawy przed raportem | 20c7bbb744f57288038df2ad64a7f5c87ab25152 |

Zachowano d2896842 i 9d02076a. Gałąź astra-cloud-iii/never-lose-my-place zawiera głos z deb93600 i 10ee4265, ograniczenie kontroli po odzyskaniu zasięgu e7956c50 i ae81fe14, ostrzeżenie przed cofnięciem 4fd91d77, port 077ffe61, blokadę importu 8fed639f oraz odwołanie zgody 20c7bbb7. Nie stosować ponownie wcześniejszych łatek do tych samych plików.

## Integracja z routerem

1. Włączyć miejsce.mjs do manifestu kontrolowanego przez serwer. Osobna propozycja dla-integratora.patch przechodzi git apply --check. Nie jest zastosowana. W próbie na One moduł podstawiono lokalnie przez Playwright. W starym wydaniu bez portu pominąć wznowienie. Nie dodawać danych do adresu, history.state, parametrów analityki ani logów.
2. Po uwierzytelnieniu utworzyć jeden port dla sesji i typu. Aktualna zgoda obejmuje konkretną osobę, organizację, rolę, rewizję i urządzenie prywatne. Funkcja aktualna ma synchronicznie zwracać true tylko dla tego zakresu. Nie przenosić automatycznie zgody planu na pamięć miejsca. Sygnał życia portu dotyczy sesji, nie pojedynczej trasy. Przy zmianie osoby przerwać też oczekujące wznowienie, usunąć widok, klucze i odwołania. Po odmowie zablokować wszystkie karty, wywołać wycofaj() dla obu typów i sprawdzić wynik usunięcia. Przy awarii usuwania pokazać ostrzeżenie i ponowić po autoryzacji przed udostępnieniem danych.
3. Dla zawodnika użyć dlaZawodnika(api,opcje). Port sprawdza api.kto(), kontekst i właściciela klucza. Dla warsztatu nie działa serwerowy klucz zawodnika. Bez osobnej autoryzacji trenera i klucza związanego z rolą dopuszczalny jest tylko stan w pamięci bieżącego widoku. Niskopoziomowe pamiec() służy wyłącznie zaufanemu gospodarzowi. Brak trwałego klucza poza serwerem oznacza, że po zimnym uruchomieniu offline trzeba poczekać na logowanie. Nie przechowywać klucza w przeglądarce.
4. Najpierw odczytać, dopiero potem zapisywać. Domyślny ekran nie może zastąpić oczekującej kopii. Użytkownik, głęboki link i nawigacja wstecz mają pierwszeństwo. Każda nowa decyzja lub utrata uprawnień wywołuje powroty.anuluj(). Przygotowanie zwraca widok po sprawdzeniu ACL, istnienia elementu i załadowaniu listy. Nie montuje DOM. Pokaz wykonuje jeden synchroniczny montaż i przewija właściwy kontener, ograniczając pozycję do maksymalnej. Nie odświeżać całej aplikacji przy aktualizacji jednego modułu.

```js
import {dlaZawodnika,powroty,chronPrace} from '/miejsce.mjs'
const sesja = new AbortController()
const port = await dlaZawodnika(api,{aktualna,signal:sesja.signal})
const router = powroty()
sesja.signal.addEventListener('abort',()=>router.anuluj(),{once:true})
const wznowiono = await router.przywroc(port,przygotujPoSprawdzeniuDostepu,pokaz)
const zwolnij = chronPrace(sesja.signal,'zapisywanie miejsca')
try { await port.zapisz(stanZatwierdzonegoWidoku) }
finally { zwolnij() }
```

**Format v1.** ekran identyfikuje widok z zamkniętej listy routera. trening, analiza, znajomy, wpis i zawodnik są identyfikatorami. tydzien i data są lokalnymi datami YYYY-MM-DD. porownanie to uporządkowana lista ID, filtry to mała mapa wartości, przewiniecie podaje piksele CSS. Zachować tylko pola bieżącego widoku. Nie odtwarzać akcji zapisu, potwierdzeń, dialogów uprawnień i mikrofonu. Wartości traktować jako dane, nigdy HTML ani adres nawigacji.

**Formularz.** Osobny typ formularz, zgodaFormularza(), signal i bladUsuwania(error) są wymagane. Wysokopoziomowy port wymaga też pozytywnej zgody na odczucia. Nie zastępuje działającego szkicu biegu. Używać jednego źródła odbudowy na widok. Wersja 1 pamięta jeden formularz na konto, bez scalania kilku rozpoczętych importów. rodzaj to bieg, zawody, bieznia, trener, ocr, fit, gpx lub tcx. pola i odcinki zachowują surowe wartości z listy dozwolonej w module, w tym zapis dziesiętny, tempo i oba czasy. Dodatkowo notatka, nagrody, poprawione, operacja i wynik. Nie umieszczać pliku, zdjęcia, OCR źródłowego, trasy GPS, głosu ani tokenów. Po przerwaniu przed dekodowaniem trzeba ponownie wybrać plik. Późniejsze przeliczenie nie może zmienić pól z poprawione. Rozszerzenie schematu wymaga testu starego czytnika.

**Zapis.** Przed wysłaniem nadać stały identyfikator operacji akceptowany przez właściwe API i zachować wynik nieznany. Po utracie odpowiedzi najpierw sprawdzić dziennik. Tylko idempotentne API wolno ponowić z tym samym identyfikatorem. Po potwierdzeniu wyczyścić przez zapisz(null). Przy konflikcie odczytać drugą wersję w osobnym porcie i zapytać o wybór. Przy QuotaExceededError zachować poprzednią kopię, pozostawić edytor otwarty i nie potwierdzać zapisu. chronPrace obejmuje także oczekiwanie na plik i dekodowanie. Zwolnić w finally po zakończeniu, a dla podglądu aż po decyzji użytkownika. Nie inicjować aktualizacji w czasie pracy.

**Ochrona.** AES-GCM, losowy IV, osobny kontekst właściciela i typu, limit 16 000 bajtów przed szyfrowaniem, ważność do 48 h. transakcjaKopii używa ścisłej transakcji IndexedDB oraz zgodnościowego lustra z szyfrogramem. Wspólne urządzenie wyłącza obie kopie. Nowszy format powoduje Wersja bez nadpisania. Zmiana konta nie daje innemu kontu klucza. Aktualna wersja odrzuca zbyt duże formularze i nie gwarantuje zachowania ostatniego znaku przed zakończeniem transakcji.

## Wyniki i ograniczenia

- Node 111/111. Próba Chromium z rzeczywistą transakcją One i syntetycznym kluczem zachowała komplet porównanych danych w ośmiu wariantach formularza po odświeżeniu. Sprawdzono offline z już otwartym portem, restart serwera testowego i profilu, 3/3 SIGKILL po zatwierdzonym zapisie, wymuszony brak miejsca, konflikt kart, odmowę zgody w drugiej karcie i przełączenie na urządzenie wspólne. Zero różnic w porównanych stanach. Próbę trenera wykonano tylko na formacie.
- W zainstalowanej PWA z kontami laboratoryjnymi, kluczem serwera i testowo dostarczonym portem Kasia → Filip → Kasia dało pusty stan, pusty stan, trening 23 i przewinięcie 423. Próbę wykonano przed dodaniem nasłuchu odwołania zgody dla formularza. To nie jest odbiór montażu przez router.
- Dwie osobne instalacje 1.3.5 → 1.3.6. Oferta pozostawiła Kasi 7,31 km i Filipowi jeden aktywny tor atrapy dyktowania. Otwarty drugi dialog prawidłowo zatrzymał pierwszą próbę Kasi. Po zakończeniu pracy i jawnej aktywacji oba SHA poprawne. Na obu kontach oferta powrotu do 1.3.3 pozostawiła podgląd TCX i wersję 1.3.6. Badano gotowy podgląd, bez pomiaru w połowie parsowania. Kontrole uruchomione programowo. Przy szerokości 390 px w osobnych próbach przycisk poza ekranem lub zasłonięty dialogiem, do sprawdzenia przez Astrę II.
- Osobna sekwencja Git 1.3.3 → 1.3.5 → 1.3.6 → 1.3.3 wykazała zgodność odczytu miejsca na obu środkowych wydaniach z dostarczonym modułem. Na końcu jeden szyfrogram, brak czytnika. Wcześniejsze dwie próby rozszerzonego szkicu na starym kodzie to 2 niebezpieczne powroty, 16 niedostępnych wartości, w tym 8 z usuniętej kopii. Ostrzeżenie po stronie nowego klienta nie chroni zimnego startu starego klienta. Potrzebna blokada po stronie operatora.
- Wcześniejszy pełny bieg 7310 m, 43 min, odcinki, ocena, notatka i wyłączone nagrody przetrwał awarię. Po utracie odpowiedzi i ponowieniu dokładnie jeden wpis na SHA. Poprawione OCR, pliki i interwały po wycofaniu i przywróceniu są opisane w raporcie sieciowym. W niezależnym egzaminie OCR 294/296, dwa pominięcia i zero błędnych wartości. Nie powtarzano egzaminu na nowym porcie.
- Przyczyna zniknięcia menu po mojKalendarz należy do panelu. TimeoutError na 1.3.5 i HTTP 502/503/504 także w porównawczej 1.3.6 prowadziły do utraty menu. Nie wykazano samoczynnego przeładowania przez service worker. Mapa UTC i minimalne reprodukcje w osobnym pakiecie. Dla Klaudiusza pozostają lokalna obsługa błędu i koordynacja jednego montażu po wznowieniu.

## Odbiór Astry Lokalnej

Uruchomić proba-miejsca.py na izolowanym Linuksie z Python Playwright, BM_CHROMIUM i /proc. Na Windows użyć dwóch oddzielnych profili testowych, bez prywatnych danych. Zanotować pełny SHA, origin, system, wersję przeglądarki i UTC. Sprawdzić kolejno każdy z dziesięciu parametrów miejsca, anulowanie ładowania przez inny ekran i cofnięcie dostępu do wpisu. Po potwierdzeniu zapisu zamknąć okno, ponownie uruchomić, ubić tylko testowy proces, powtórzyć na dwóch kartach. Oddzielić zimny start offline od utraty sieci w otwartej sesji. Zmienić konto i zgodę. Wymagać braku poprzedniej treści także w pierwszej klatce. Oferta aktualizacji ma pozostać bezczynna przy edycji, skanowaniu, odczycie pliku i głosie. Sprawdzić zachowanie przed oraz po transferze. Nie wykonywać niebezpiecznego powrotu na danych osobistych. Osobno przejść procedurę głosu w one/glos-lokalny/README.md.

Brak fizycznego odbioru Windows, Androida i iOS, brak nowej oficjalnej nominacji. Po nominacji powtórzyć na jej dokładnym SHA, bez podstawiania modułu przez test.

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY

OPERATION ONE EXPERIENCE — ZERO DEAD ENDS
