# NEVER LOSE A RUN VI · niezależny odbiór

**P0 nadal otwarty.** Alive IV skuteczniej wycisza rozmowę. Druga karta w tym samym profilu przeglądarki nadal może umożliwić przekazanie anulowanego pytania do adaptera. W badaniu użyto wyłącznie funkcji lokalnej. Nie doszło do zewnętrznego wywołania ani opłaty.

| Zakres | Werdykt | Co rozstrzyga |
|---|---|---|
| Głos lokalny Alive IV | GO do nadzorowanej próby bez modelu | Sterowanie wyciszeniem i odczyt pisany przeszły. Fizyczny mikrofon, głośnik i Bluetooth pozostają nieprzetestowane |
| Haiku | NO GO | P0 w wielu kartach oraz wznowienie tury po usunięciu pamięci |
| FIT | NO GO dla bezwarunkowego zaufania analizie | Skrajne próbki nie wywołały ostrzeżenia, a zapis nadal dostarczył wynik do listy rekordów |
| Synchronizacja | NO GO dla gwarancji zgodności planu | Błędny opis i usunięty zdalny wpis pozostają bez błędu. Cykl odzyskiwania aktywności przeszedł |

## Rewizje

- Zamrożony tester 72b24873f2f7586197be94e9df54e886839aca4e. [Sumy źródeł i dowodu](frozen.sha256).
- Cloud III 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. Wspólny rdzeń obu widoków.
- Astra II da67f07827964597f154587af862262fcce384cb. AFTER na pakiecie Alive IV zbudowanym skryptem właściciela z czystego checkoutu Cloud III.
- Klaudiusz I 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Rewizja robocza One, bez nominacji w tym raporcie.
- One 1.4.5 9ed3b0cbcf952614b4c6026b0c611b89d56666ab. Początek cyklu i rollback.
- Wicedyrektor RC XXVII cbe269a58183bbee7bd00356e479ce0f1d20a9a4. Powtórzono minimalny order.mjs, bez fali 500 zawodników.

Gałęzie Cloud III i Klaudiusza I w ostatnim sprawdzeniu nie zawierały nowszego SHA. Ich wyniki są bazą kolejnego odbioru. Testy nie zmieniają plików produktu.

## Cloud III · P0

[Zamrożona reprodukcja](logs/frozen.jsonl) dała 0/3 wywołań bez drugiej karty i 3/3 z drugą. W [rozszerzeniu III](logs/isolate-iii.jsonl) i [rozszerzeniu IV](logs/isolate-iv.jsonl) zatrzymano rzeczywisty serwer demonstratora na granicy drugiego czytnika. UI pochodzi z pakietów, druga opinia i odpowiedź są atrapami. Wymuszenie gałęzi rozliczeniowej w atrapie służy wyłącznie sprawdzeniu rezerwacji. Zewnętrzny fetch jest zablokowany.

1. Wprowadź przez syntetyczne zdarzenie ASR zdanie z wyróżnikiem Szafir. Poczekaj na sygnał wejścia do czytnika.
2. Odetnij nowe żądania turn inicjującej karty i wywołaj offline tylko w niej. Pozostaw stare żądanie i kanał obecności drugiej karty. Naciśnij STOP albo cofnij zgodę. Po 550 ms zwolnij czytnik.
3. Po przywróceniu transportu sprawdź stan karty, historię sesji przed sondą i nowe pytanie o jazz na tym samym koncie. Sprawdź rezerwację w chwili wejścia do adaptera oraz saldo po odpowiedzi o koszcie zero.

| Selektywne odcięcie przed sygnałem offline | Alive III | Alive IV |
|---|---:|---:|
| Próby z 2, 3 i 5 kartami, innym kontem w karcie obok, dwoma oknami oraz cofnięciem zgody | 6 | 6 |
| Aktywny mikrofon lub odczyt odpowiedzi po anulowaniu | 0 | 0 |
| Wywołanie atrapy i dodatnia rezerwacja | 6 | 6 |
| Wyróżnik w historii przed kolejną turą | 6 | 6 |
| Wyróżnik w kontekście kolejnego pytania | 6 | 0 |
| Końcowe saldo rezerwacji | 0 | 0 |

Każdy z sześciu różnych wariantów wykonano raz na widok. Rezerwacja wynosiła 0,007291 jednostki testowego cennika. Brak wyróżnika w kolejnej turze IV nie cofa wcześniejszego przekazania. Wspólny identyfikator obecności obejmuje okna i karty jednego profilu, także po wybraniu innego konta w sąsiedniej karcie. Oddzielny kontekst przeglądarki nie potwierdził obecności. Nie zaobserwowano odczytu treści przez drugie konto.

[Pełna seria III](logs/multi-iii.jsonl) i [IV](logs/multi-iv.jsonl) badały też odwrotną kolejność awarii. Najpierw wysłano zdarzenie offline, następnie zablokowano nowe żądania. Czasem interrupt zdążył dojść. Ponowienie po odzyskaniu sieci przed zwolnieniem czytnika powstrzymało przekazanie w IV, w III nie. Zamknięcie, odświeżenie, STOP online, cofnięcie zgody online, zmiana konta i forget zablokowały wywołanie w obu wersjach. Błąd wyboru okna w pierwszym przebiegu zastąpiły oddzielne próby [III](logs/window-iii.jsonl) i [IV](logs/window-iv.jsonl) z kontrolą dwóch różnych identyfikatorów okien Chromium. W zamkniętej karcie nie mierzono uchwytu po jej zniszczeniu.

**Osobna luka pamięci.** Podczas oczekiwania na czytnik wywołaj lokalne /memory z action deleteAll, confirm true dla konta prowadzącego turę. Po przyjęciu operacji zwolnij czytnik. [III](logs/delete-iii.jsonl) i [IV](logs/delete-iv.jsonl) wykonały wywołanie, odczyt i ponowne przekazanie znacznika w sondzie. To próba kontraktu API. Nie wykazano dostępności przycisku w trakcie tury ani odzyskania wcześniej skasowanych wpisów. Zablokować kontynuację tur rozpoczętych przed usunięciem pamięci. Kryterium odbioru obejmuje też powiązanie obecności z konkretną kartą i turą, zero wywołań, rezerwacji, publikacji, historii i kontekstu po anulowaniu.

## Astra II · oryginalne pakiety w Chromium

| Próba | Alive III | Alive IV |
|---|---:|---:|
| [Próby bazowe III](logs/iii-alive.jsonl) i [IV](logs/iv-alive.jsonl) | 13/17 | 15/17 |
| [Kombinacje III](logs/iii-combos.jsonl) i [IV](logs/iv-combos.jsonl) | 12/14 | 13/14 |
| [Tryby pisane III](logs/iii-typed.jsonl) i [IV](logs/iv-typed.jsonl) | 7/9 | 9/9 |
| [Koniec syntezy III](logs/iii-extra.jsonl) i [IV](logs/iv-extra.jsonl) | 3/4 | 4/4 |

W IV starszy test szukał zgody w ukrytych ustawieniach i wymagał dosłownego „brak potwierdzenia”. [Próba widocznego przycisku i nowego komunikatu](logs/direct.jsonl) 3/3. Mikrofon i odczyt zatrzymane, po restarcie użytkownik widzi brak potwierdzenia. Przełącznik profilu podczas nasłuchu pozostaje ukryty. Próba wymuszonej zmiany nie zastępuje dostępu do interfejsu. Nie sumować powtarzanych pomiarów. Test lokalny na sprzęcie dopiero według [protokołu](../v/LOKALNA.md), bez usługi modelowej.

## Klaudiusz I · porównanie kalendarzy

[11 przebiegów](logs/sync.log). Każdy obejmuje mojKalendarz, zdalny kalendarz symulatora, licznik, komunikat błędu oraz żądania przed i po restarcie, po 61 minutach i po kolejnej dobie. Zielony znak Node oznacza wykonanie próby. [Ocena treści](logs/verdict.txt) wskazuje sześć przypadków do decyzji.

- distance. Zmień description z 5 na 19 km przed kontrolnym GET. Wynik końcowy 5000 m w One i napis 19 km zdalnie, licznik 1 bez błędu. Nie stwierdzono zmiany struktury odcinków.
- remove. Po potwierdzeniu usuń zdalny plan. One nadal pokazuje jeden wysłany trening, zdalnie zero, brak ostrzeżenia. Sprawdzić również po dobie. Kryterium wymaga wykrycia rozbieżności lub jednoznacznego oznaczenia historycznego ACK.
- both oraz bothDelete. Trener zmienia 5 na 6 km, pośrednik zmienia opis na 19 km lub usuwa pozycję. One nadpisuje opis albo odtwarza usunięty wpis, bez ostrzeżenia. Uzgodnić pierwszeństwo edycji.
- hour i zone. Podstaw 19:00 zamiast 00:00 lub America/New_York w symulatorze. Zmiana pozostaje, licznik 1 bez błędu. Lokalna godzina była pusta. Eksport używa daty z północą. To brak potwierdzenia zgodności czasu, a nie dowód utraty konkretnej godziny użytkownika.
- Zmiana dnia została rozpoznana i naprawiona. Anulowanie, utrata odpowiedzi po usunięciu oraz HTTP 200 z eventsDeleted równym 0 zakończyły się pustymi kalendarzami po weryfikacji. Nie badano potwierdzenia producenta ani urządzenia.

## FIT i próg maratonu

[20 prób wpływu](logs/fit.log) na oddzielnych dziennikach. Bieg 5 km z przerwami, kontrola 174, kadencje 0, 2, 248, 250, 252, 494, 496, 498, 506, 508 oraz mnożniki odchyleń GPS 0, 0,001, 0,5, 0,99, 1,01, 1,5, 1,99, 2 i 2,01. Zakres QA nie ustanawia norm sportowych.

Wszystkie dały 5000 m w dzienniku, tygodniu i miesiącu oraz po jednym wyniku 5 km w analizie. Odczyt nie ostrzegł o skrajnościach. Kadencja 498 dała średnią około 496,71. Uszkodzone próbki wpłynęły na statystykę kadencji. Nie wykazano zawyżenia sum kilometrów ani zmiany wyniku względem kontroli. Każdy tydzień zgłaszał jeden trening bez punktów z powodu braku rodzaju. W dodatkowej próbie funkcji punkty na kopiach tych samych wpisów po przypisaniu rodzaju Spokojny bieg wynik wyniósł 38 dla każdego wariantu. Nie zapisano tego rodzaju w dzienniku. Nie interpretować zera jako braku wpływu.

[RC XXVII-01](logs/rc27.json) potwierdzony. Po oznaczeniu drugiego pomiaru jako duplikatu zegarek pierwszy daje 42195 m i maraton w analizie, telefon pierwszy 42192 m i brak maratonu. Trener i zawodnik widzą tę samą odległość. To zależność od wyboru źródła, bez dowodu utraty oficjalnego wyniku. Pokazać oba pomiary przed decyzją. Reguła kwalifikacji pozostaje u właściciela silnika.

## Cykl jednej osoby

[365 dni, 54 kontrole](logs/year.log). Każdego dnia po dwa pomiary, 35 s różnicy startów. Zmiana zegarka podstawowego w dniu 183, drugi zegarek bez zmian. Dziewięć ręcznych korekt po 70 m, trzy przerwane synchronizacje. Ten sam katalog baz przechodzi 1.4.5 → robocza 1.4.6 → 1.4.5 → robocza 1.4.6 w dniach 91, 182, 273 i restart w dniu 365. Końcowo 365/365 logicznych biegów, 1 892 355 m, zero braków, duplikatów UTC i niezgodności odległości lub czasu ruchu. To przyspieszony cykl serwera, bez aktualizacji fizycznego telefonu czy PWA.

## Powtórzenie i odbiór następnego SHA

[Minimalna procedura i kryteria zamknięcia](REPRO.md)

Linux, Node 24.12.0, Python i Node z Playwright, Chromium pod /usr/bin/chromium. W kompletnym klonie z obiektami Git z pliku refs uruchomić bash replay.sh z katalogu vi. Skrypt tworzy tymczasową kopię, weryfikuje sumy i zapisuje osobne logi. VOICE_SHA, ONE_SHA oraz ALIVE_SHA przyjmują pełne rewizje. Widok Astry II wymaga zgodnego przypięcia rdzenia w versions.mjs. Nie obchodzić tej kontroli. verdict.py kończy się kodem 1 przy REVIEW. Wynik dotyczy także starszego widoku i powtarzanych prób. Sprawdzić poszczególne wiersze. Zestaw uruchomiono etapami. Zbiorczy skrypt przygotowano do kolejnego przebiegu.

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
