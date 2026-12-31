# One 1.4.6 • niezależny odbiór Wicedyrektora

**Sekwencja 23** · `db5785954e252a2d7feb81374f271eba37c54613` · `wydanie/one-1.4.6`

Numer potwierdzony na GitHubie i w polu kandydat na gałęzi koordynacyjnej `0e238c274fb0aeb5de69ba3fc8b09de04668524f`. Kopia STAN.md wewnątrz samego zamrożonego wydania nadal mówi o 1.4.5. Źródłem nominacji jest centralny REJESTR-WYDAN.json.

**Werdykt zakresowy — warunkowy.** Naprawy RC XXXIV i XXXV potwierdzone. Przed szerszym dostępem trenera do historii potrzebna jest decyzja o treningach sprzed zgody. Rekomenduję dalszy odbiór syntetyczny. Raport nie dopuszcza produkcji, nagród ani AI na żywo.

## Co się zmieniło

- **XXXIV.** 500 kont, 200 z alarmem 112. W 200 przypadkach rozmowa i odprawa nie podały interwałów. Wszystkie 200 wpisów pozostało w kalendarzu. Pole wstrzymania właściciela sprawdzono w dodatkowych próbach, a nie osobno u wszystkich 200 osób. Zero nowych eksportów w dwóch próbach alarmu wobec dwóch w RC XXXIV. Kontrola i dolegliwość kolana po jednej wysyłce. Wcześniejszy eksport pozostał u symulowanego pośrednika. 17/17 prób wstrzymania, w tym pięć blokad i świadome wznowienie. W próbkach dla trzech poziomów bólu ostrzeżenie poprzedza plan.
- **XXXV.** Wszystkie 500 nieaktualnych formularzy odrzucono kodem 409. Żaden plan sprzed zastępstwa nie wrócił sam. 450 planów zastępcy pozostało w historii. W 50 przypadkach cofnięcia zgody wszystkie trzy późniejsze fale odczytów i zapisów dostały 403. Zachowano 50 alarmów.
- **Dodatkowa próba łączona.** Alarm przed zmianą trenera, podczas zastępstwa lub po powrocie. Zastępca wpisuje wolne, szef świadomie przywraca interwały po powrocie. Po drugim restarcie kalendarz zawodnika pokazuje wstrzymanie, odpowiedź tygodniowa trenera nie zawiera znacznika ani 112, a Wiesław nie podaje interwałów. Próba bez alarmu potwierdza normalne działanie. 4/4. Skrypt laczone.mjs.
- **Otwarte ryzyko prywatności.** W RC XXIV w trzech wariantach zawodnik po udzieleniu zgody dopisuje bieg 4444 m sprzed zgody. Pierwszy trener, ten sam trener po ponownej zgodzie oraz nowy trener po transferze widzą bieg. Ustawiono flagę wcześniejszej daty. Zalecenie przed importem zegarków — domyślnie udostępniać od rozpoczęcia zgody. Starsza historia wymaga osobnego świadomego wyboru zawodnika. To propozycja polityki, bez oceny prawnej.

## Pozostałe próby

- XIX — 30/30 w sześciu plikach i 6/6 testów przeglądu, w tym restart, wyszukiwanie i zmiana składu. Dla 5603 m z 8000 m brak fałszywego sygnału.
- XXIV — 500 osób, 53 575 zaplanowanych jednostek, 50 163 treningi, 400 250 981 m, 3884 ponowienia. Kontrola integralności przeszła. W 10 grupach po ponownym otwarciu uzyskano komplet 50 unikalnych osób. Osobno potwierdzono ryzyko widoczności wcześniejszych aktywności.
- XXV — 3040 żądań. Fala 18.00 dała 510/510 odpowiedzi HTTP 200. Weryfikacja po przerwaniu i ponowieniu przeszła.
- XXVI — 3640 żądań, 500 porównań statystyk i 500 zestawów rekordów. Zgodność okresów i podsumowań w badanym zakresie. Nie badano wizualnej zmiany etykiety dzisiaj na telefonie.
- XXVII — 2860 żądań, 500 uczestników. Potwierdzone operacje przetrwały awarię. Znana różnica pozostała w danych. Przy pierwszym pomiarze 42 195 m powstał rekord maratonu, przy pierwszym pomiarze 42 192 m go zabrakło. Weryfikator potwierdza reprodukcję tej rozbieżności.
- XXVIII — pierwsze uruchomienie 2/3. Nie skopiowałem pliku wzorzec.json do katalogu testera, co przerwało porównanie wyniku kadry. Po dołączeniu oryginalnego pliku powtórzyłem jedynie klub.mjs, 1/1. Oznaczenie biegu sprzed zgody pozostaje istotne.
- XXIX — weryfikacja 600 operacji po awarii przeszła. Czas p95 zapisu bólu w trzech falach po 30 zgłoszeń wyniósł 113 ms bez raportów, 432 ms przy dziesięciu równoczesnych żądaniach raportów oraz 77 ms przy ich wysyłaniu po kolei. Inne próby działały równolegle. To pomiar lokalny, bez gwarancji dla docelowego serwera.
- XXX — 500 profili Chromium i 50 ponownych wejść, przywrócenie wersji 1.4.5 i powrót do 1.4.6. Sprawdzenie zapisów i przeniesienia zakończone. Szkic offline 7,31 km pozostał na poprzednim urządzeniu.
- XXXI — 250 par kont w wirtualnych profilach, 1000 kroków przełączania i 12 prób wspólnego urządzenia. Kontrola danych i wylogowania przeszła.
- XXXII — weryfikator wyników pucharu przeszedł. Przy ręcznym oznaczeniu pomiarów jako osobne można uzyskać 30 km zamiast 10 km. Warunkiem uruchomienia nagród pozostaje decyzja o zasadach uznawania takich wpisów.
- XXXIII — próby war, cases i edge zakończone. Historyczny verify.py zatrzymał się na linii 18, ponieważ oczekiwał braku ostrzeżenia o dniu wolnym. Wynik w obu kolejnościach zawiera konflikt wolne. Druga oczekiwana zmiana to brak reaktywacji 8 km po powrocie trenera. Osobny after.py ocenia te dwa wymagania wydania na tych samych dowodach. Przeszedł bez powtarzania operacji.

## Metoda i granice

Linux, Node 24.12.0, zegar wirtualny tam, gdzie przewiduje go tester, lokalny HTTP, syntetyczne profile i symulator Intervals. Bez modyfikacji śledzonego kodu One. Pierwsze uruchomienie instalatora zakończyło się błędem ENOENT dla pamięci npm. Po weryfikacji zgodności package-lock wykorzystałem lokalne zależności world z RC31 i oddzielny katalog npm. Instalator sprawdził 42 składniki, 0 błędów. Część prób API wystartowała przed zakończeniem tej kontroli. W RC XIX, XXIV i XXX dostosowano identyfikatory źródeł w skryptach do nominacji. RC XXVI korzysta z kopii tej samej syntetycznej bazy RC XXIV, oba generatory są identyczne. Dane GPS do RC XXVII pochodzą z archiwalnych syntetycznych próbek. Stare liczniki samej obecności planu RC XXXIV zastąpiono osobnym sprawdzeniem wstrzymania.

Brak prób rzeczywistych telefonów, zegarka, Windows, mikrofonu, Haiku i serwera produkcyjnego. Nie powtarzano egzaminu rozpoznawania objawów. Wynik 41 pominięć na 156 pochodzi z rejestru integratora. Werdykt całości należy do Janusza, następnie decyzja do Filipa i Kasi.

## Dowody

W archiwum katalog laboratorium/wicedyrektor zawiera skrypty i wyniki. W osobnej kopii wydania uruchom w tym katalogu python3 ocen146.py oraz node --no-warnings laczone.mjs. Pierwsze polecenie sprawdza dowody RC XXXIV–XXXV, drugie uruchamia cztery scenariusze od nowa. W rc33 porównaj verify.py z after.py. W rc26 dołączono pierwotny generator do odtworzenia bazy. W rc19 powtorz.sh wymaga osobnego czystego drzewa RC19-src obok katalogu RC19. Pliki ODBIOR-1.4.6.md i SPIS-1.4.6.md są kopiami dokumentów integratora.

## Materiały dla zespołu

- [Oficjalny podział odbioru](https://github.com/filipjanczak1989-png/biegamy/blob/0e238c274fb0aeb5de69ba3fc8b09de04668524f/one/koordynacja/ODBIOR-1.4.6.md) i [centralny rejestr ustaleń](https://github.com/filipjanczak1989-png/biegamy/blob/0e238c274fb0aeb5de69ba3fc8b09de04668524f/one/koordynacja/SPIS-1.4.6.md).
- [Dostęp do aktywności sprzed zgody](rc24/transfer.json), [przekazanie grupy](rc28/retry.log) oraz [pomiar pod obciążeniem](rc29/summary.json).
- [Puchar klubu](rc32/checks.json), [kolejność źródeł maratonu](rc27/order.json) oraz [konflikty planów](rc33/cases.json).
- [Alarmy](rc34/wyniki.csv), [eksport](rc35/zegarek.log), [powrót trenera](rc35/pelne.csv) i [próba łączona](laczone.log).

Wersja GitHub obejmuje dowody z nominacji. Dla RC XIX zachowano wyniki bieżącego uruchomienia w podkatalogu powtorka.4kX2fI. Pominięto archiwalne wyniki z wcześniejszego produktu. W dzienniku pierwszej próby XXVIII ścieżkę stanowiska zastąpiono względną. Do sprawdzenia integralności uruchom w tym katalogu `sha256sum -c SHA256SUMS`. Do ponownego badania na dokładnym numerze wydania skopiuj ten katalog do laboratorium/wicedyrektor w odłączonej kopii nominacji. Commit z dowodami ma własny numer.
