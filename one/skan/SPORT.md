# Sports Data Integrity | Wejście dla Klaudiusza

Wersja 1. Moduł sport.mjs jest czysty. Nie zapisuje dziennika, nie wyznacza klasy rekordu, nie nakłada tolerancji GPS i nie prognozuje wyników. Obejmuje biegi. Gospodarz najpierw sprawdza dyscyplinę, zakres konta i uprawnienia. Nie przekazuj tu np. szybszego przejazdu rowerowego.

## Rozdzielenie faktów

| Klucz | Znaczenie |
|---|---|
| zakres, idSesji, id | Nieprzenośny identyfikator organizacji i zawodnika, jeden identyfikator zdarzenia po świadomym powiązaniu, identyfikator dowodu wewnątrz źródła. Gospodarz nadaje je po autoryzacji. Nie wyprowadzaj z nazwy, daty ani samego dystansu. |
| zrodlo | reczny, ocr, zegarek, fit, gpx, tcx, world lub organizator. Dowód organizatora wymaga uprawnionego kanału. Zrzut strony wyników nadal jest OCR. |
| charakter | trening, zawody albo start-treningowy. Sam wpis ręczny, dystans zawodów i sport „bieg” niczego tu nie rozstrzygają. |
| miejsce, metoda | stadion, ulica, bieznia-mechaniczna, teren, world. Niezależnie gps, tasma, czujnik, deklaracja, organizator, symulacja. Brak GPS, słowo „bieżnia”, flaga indoor i ogólna flaga trenażera nie wystarczają do przypisania taśmy. |
| status | ukończony, DNF lub DNS. Przy DNF można zachować częściowe metry i czas bez wyniku ukończenia. DNS można przekazać jako status startu, bez wykonania. Plan, zapisanie na start i rezygnacja nie oznaczają DNS. |
| dzien, utc | Lokalna data wykonania RRRR-MM-DD oraz opcjonalne milisekundy UTC. Zachowaj źródłową strefę w podglądzie. Nie używaj daty importu. Czas przyjęcia należy do audytu gospodarza. |
| nominalneMm, zmierzoneMm | Dwie niezależne liczby całkowite w mm. 21 097 500 mm to 21 097,5 m. Zachowaj 21 097 000 mm z pomiaru, nawet jeśli organizator podał półmaraton. Nazwa wydarzenia nie potwierdza atestu. |
| calkowiteCs, ruchCs, oficjalneCs | Setne sekundy. Czas oficjalny tylko dla ukończonego startu. Nie wybieraj najmniejszego czasu. Nie rozstrzygaj brutto i netto, jeśli źródła się różnią. |
| precyzja | Opcjonalna rozdzielczość dla każdego pomiaru w jego jednostkach. 100 cs oznacza pełne sekundy. 1000 mm oznacza pełne metry. Brak informacji nie dowodzi dokładności urządzenia. |
| fragment, odcinki | calosc lub odcinek. Lista kolejnych części podaje rodzajOdcinka, ile, metryMm i czasCs na jedno wykonanie. Przerwa ma własny czas, może mieć 0 m. Grupa powtórzeń nie potwierdza kolejności przerw. Aby odtworzyć kolejność, wpisz oddzielne wiersze z ile=1. |
| potwierdzono | Decyzja o sprawdzeniu dowodu. Sama flaga w JSON nie daje uprawnień. |

## Wywołania

1. Parserom tekstowym przekaż dokładne liczby przez milimetry('21,0975','km') i setne('1:34:38,91'). Otrzymasz 21097500 i 567891. Nie przeliczaj przez minuty dziesiętne. Odrzuć nadmiarowe cyfry zamiast obcięcia. Do ograniczonego formularza nie przenoś wartości z niezerowym ułamkiem sekundy lub metra.
2. Użyj dowod dla pełnego rekordu, zOcr dla tekstów tej samej sesji, zPodgladu dla sprawdzonego podglądu v1 w pełnych jednostkach albo zDziennikaOne dla potwierdzonego wpisu z dziennika i szczegółów terenu. Zawsze zachowaj pierwotny dowód obok projekcji. Odczytanie ponownie zaokrąglonego zapisu nie odtwarza utraconego ułamka. zOcr wymusza brak potwierdzenia. Rozpoznane etykiety są sugestiami, wolno je skorygować po obejrzeniu źródła.
3. Najpierw porównaj możliwe duplikaty przez istniejący mechanizm One. Pakiet dotyczy jednej osoby i jednej **już powiązanej** sesji. Oddzielny bieg, wersja skorygowana lub inna osoba wymagają osobnego rozstrzygnięcia. Chronologia opiera się na dniu aktywności. Nie wysyłaj każdego dowodu jako osobnego kandydata.
4. pakietSportowy(lista, wybor) zwraca fakty, dowody, pochodzenie pól, konflikty i braki. Brakująca wartość nie jest zerem. Identyczny dowód powtórzony pod tym samym kluczem nie mnoży wyniku. Sprzeczne pomiary pozostają obok siebie. Po decyzji człowieka można przekazać np. {zmierzoneMm:'fit:3'}. Różne środowiska lub statusy wymagają wyjaśnienia przy źródle. Nie uśredniaj czasów i nie sumuj kopii.
5. doSilnika(lista,{zakres,idSesji,wybor,zweryfikuj}) ponawia kontrolę. zweryfikuj jest synchroniczną funkcją gospodarza, która porównuje każdy dowód z autoryzowanym oryginałem i decyzją użytkownika. Samo sprawdzenie flagi, jak w fiksturach, nie wystarcza w rzeczywistym systemie. Przy brakach, sprzecznościach lub odmowie funkcja zgłasza RangeError. Wynik zawiera jeden pakiet, wraz z informacją oficjalnyOdOrganizatora. Gotowość oznacza spójność faktów. DNF i DNS też są spójnymi faktami. Silnik rozstrzyga ich zastosowanie.
6. Wersja laboratoryjna pokazuje osobny podgląd OCR, jeśli zwykły zapis utraciłby klasyfikację lub precyzję. Kontrakt nie podłącza nowego systemu do punktacji. Obecne API zawodów i dziennika nie przenosi całego pakietu, a daty World mogą być nieznane. Nie wstawiaj fikcyjnego dnia. Integrator wybiera moment i sposób włączenia po decyzji o zasadach.

## Odtworzenie

- node --test one/skan/sport.test.mjs sprawdza 30 scenariuszy pliku referencja.json i testy przekrojowe. Opisywane przypadki są syntetyczne. Testowe potwierdzenie nie jest podpisem ani weryfikacją dostawcy.
- node one/skan/porownaj.mjs odczytuje bieżące zachowanie rekordy.mjs, forma.mjs i dopasowania dystansu z teczka.mjs. Ta ostatnia kontrola nie obejmuje pozostałych wymagań wpisu. Rozbieżności dokumentujemy bez zmiany progów.

ASTRA CLOUD III
