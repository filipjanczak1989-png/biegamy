# Integracja • Klaudiusz I oraz Cloud II

> **Aktualizacja 30.12.2026.** Ten dokument opisuje stan z dostawy `fbed13c1`. Punkt 1 („zintegrować warstwę lab.mjs”) jest nieaktualny: jednym silnikiem rozmowy jest One, a z demonstratora przenosi się zachowania, nie warstwę. Obowiązuje `wieslaw-lab/pakiet-1.4.5/README.md`. `host.secondReader` może zwracać obietnicę; stan `unavailable` oznacza awarię odczytu (tura bez modelu, bez trwałej blokady). Gotowy most: `reader.mjs`.

Wzorzec widoku i zdarzeń b088689bf55a45ad4ff9edb17d30f6b198f6327d. Zintegrować warstwę lab.mjs za istniejącym uwierzytelnieniem. Nie przenosić do produktu serwera demonstracyjnego ani selektora profili. Kod One pozostaje bez zmian.

## Przebieg tury

1. Powiązać konto, sesję i rewizję ochrony z zaufanym backendem. Uruchomić lab({source,engine,host,ports,path}).open(konto) po zastąpieniu listy dwóch profili lab identyfikatorem sesji One. Utrzymać jednego właściciela kolejki. Chroniony magazyn One musi zastąpić testowy SQLite. Bez automatycznej migracji historii.
2. Host przekazuje synchroniczny stan safety(konto) → {state} i secondReader(konto,tekst) → {state}. Tylko clear dopuszcza odpowiedź. Brak, błąd lub oczekiwanie podłączonego czytelnika blokuje odpowiedź. W demonstratorze bez hosta pracuje lokalny strażnik z wcześniejszego rdzenia i ochrony One. Nie odnaleziono odrębnej implementacji THE SECOND READER w bazie. Przed integracją obowiązkowo podłączyć autorytatywną usługę i odrzucić start przy jej braku. Dla usługi asynchronicznej zweryfikować wynik i wersję przed run. Alarm hosta wywołuje room.alert() oraz natychmiast zatrzymuje urządzenie i odczyt. W laboratorium nie ma polecenia zdejmującego blokadę.
3. TRANSCRIPT wymaga finalnego tekstu. run({text,voice,review,consent,offline}) zwraca text, source, opcjonalne evidence, report, proposal albo stale. Niepewny zapis zostaje do poprawy. STOP osobnym kanałem do natywnego sterownika i room.stop(). Przerwanie przez cancel(), cofnięcie zgody przez revoke(). Przed pokazaniem ANSWER i ponownie przed odczytem porównać scope, sessionId, turnId i revision z hostem. Serwer lab ma licznik tur na konto, klient własny licznik okna. Brak rozgłaszania zmian między fizycznymi urządzeniami. Nie używać jako kompletnego routera zdarzeń.
4. Model jest wymienny przez engine.ask(body,signal) → {text,cost}, model i live. Lokalny adapter może zwrócić live=false i koszt zero, wymaga własnego oznaczenia w UI. Dla innego płatnego dostawcy dodać cennik i weryfikację. Prosty tryb tekstowy kontroluje odpowiedź w całości. Model nie ma dostępu do funkcji systemowych. Dla sportu liczby zwraca lokalny rdzeń, model może zadać pytanie uzupełniające. Wywołania wybiera orkiestrator, bez swobodnego tool_use.
5. Po osobnym potwierdzeniu room.confirm(id) sprawdza wersję i zużywa propozycję. host.accept(konto,data,id) musi deduplikować id, rozpoznać wersję zlecenia, sprawdzić plan trenera, uprawnienie i alarm w chwili zapisu. Tylko true oznacza przyjęcie. Nie oznacza uruchomienia treningu. host.stop(konto) zwraca true tylko przy potwierdzonym zatrzymaniu. Brak ACK wymaga sprawdzenia stanu. Przy braku hosta brak zapisu. Nie zmieniać planu. Zdarzenia zaufanego gospodarza trafiają do room.event({rodzaj:'start',t:...}) i Voice Pack. Po zakończeniu przekazać rodzaj koniec-aktywnosci oraz wynik z One w metrach i sekundach. Nigdy nie tworzyć wyniku z tekstu modelu.

## Narzędzia sportowe

Źródło zgodne z rdzen/dane.mjs. Czytnik wiąże konto raz. Wynik tools(source,account,ports)(name) zawiera name, source, revision, data albo unavailable. Nie wystawiać tego wywołania publicznie. Stan sportowy sprawdzać na nowo, nie ufać pamięci modelu.

| Nazwa | Pochodzenie i zakres |
|---|---|
|day, week, recent, records, races|Dziennik próbny, data ISO, metry, czas i ruch w sekundach, bez opisów.|
|pace|one/kontrakt-wieslawa.mjs v3. Okresy i tempo całkowite oraz w ruchu w s/km. Braki pozostają brakami.|
|distance|One metryZTekstu. Port opcjonalny distance({metry,version}) zwraca metry, source, zmieniaPlan=false. Bez portu wyłącznie cel-lab-v1 do oceny gospodarza.|
|splits, intervals, load, recovery, presentation|Cloud II przekazuje związane z kontem funkcje ({revision,today}) → {source,data}. W data podać jednostki, zakres, kompletność i wersję algorytmu. Nie przekazywać surowego tekstu ani GPS.|
|studio, mirror, world|Odczyt przyszłych możliwości takim samym portem. Bez sterowania urządzeniem.|
|Propozycje i ćwiczenia|Wiesław 0.2-lab, rozmowa/ide-biegac i studio/prowadzenie. Ćwiczenia w laboratorium wymagają przeglądu merytorycznego.|

Wersja demonstracyjna nie obsługuje wspólnego backendu urządzeń ani pełnego protokołu asynchronicznych potwierdzeń. Przed produkcją niezbędny jest odbiór opóźnionych odpowiedzi, równoległych kart, polityki eksportu danych i bezpieczeństwa przez właścicieli modułów.
