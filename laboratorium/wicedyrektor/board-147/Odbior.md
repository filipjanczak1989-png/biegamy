# BiegaMy One 1.4.7 · Wspólny odbiór
Stan 2027-01-01 · sekwencja 24 · [instrukcja](README.md) · [panel do pobrania](Panel.html)

One `4a26efa24c374c6832dfd71c248f0777e93240ae` · Dane syntetyczne. Użytkowanie prywatne pozostaje wstrzymane.

## Gotowość

|Temat|Stan|Zakres lub właściciel|Opis|Źródło|
|---|---|---|---|---|
|Laboratorium One|PASS|Wicedyrektor · Własne konta syntetyczne|Tylko odłączone laboratorium na niezależnym sprzęcie z kontami syntetycznymi. RC XL potwierdza odporność w swoim zakresie.|[Raport RC XL](https://github.com/filipjanczak1989-png/biegamy/blob/2a66da10b6e5713725bbe17701c03ba49bf15a05/laboratorium/wicedyrektor/rc40/README.md)|
|Filip i Kasia|HOLD|Astra Lokalna · Próba osobista|Odbiór osobisty na fikcyjnych danych czeka na Janusza i stanowisko Windows. Użycie prywatnych danych jest zablokowane przez wynik infrastruktury.|[Astra V · Mission Control IX](https://github.com/filipjanczak1989-png/biegamy/blob/58c6d92921a7f8a79ba9ef36a036031e7a3ffeee/laboratorium/infrastructure/home-ix/DECYZJA.md)|
|Bieg z telefonem|HOLD|Główny Architekt + Astra III · Native Run • Android|Emulator przeszedł 29/29 prób autora. Potrzebne podpisanie lokalne i odbiór startu licznika, GPS w kieszeni, pauzy oraz importu pliku. APK działa bez internetu.|[Zgodność Native Run](https://github.com/filipjanczak1989-png/biegamy/blob/9ff22dfc83342cc5f27809fb4989ec464fb867cd/native-run/zgodnosc/one.json)|
|Dane i kopie|BLOCK|Astra V · Serwer prywatny|Cofnięcie całego stanu przywróciło uprawnienia. Potrzebny niezależny dowód aktualności, ciągłość historii i prywatne logowanie. RC XL badał cofnięcie samych baz.|[Astra V · Mission Control IX](https://github.com/filipjanczak1989-png/biegamy/blob/58c6d92921a7f8a79ba9ef36a036031e7a3ffeee/laboratorium/infrastructure/home-ix/DECYZJA.md)|
|Migracja historii|BLOCK|Astra I + Architekt · Pierwsze BiegaMy|Pozostają rozbieżności dawnych akcji, archiwum i decyzje o danych wrażliwych. Zachować starą aplikację. Bez automatycznego przeliczania zamkniętych akcji.|[Rejestr integracji](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/FINAL-ASSEMBLY.md)|
|Wiesław|BLOCK|Cloud III + Janusz · Osobny odbiór B|J17-01 pozostaje otwarte. Pomocnik jest domyślnie wyłączony. Jeśli jego brak zatrzyma funkcję One lub ochronę, zgłosić P0 również w A. Powrót do 1.4.6 może go ponownie włączyć.|[Karta B · Wiesław](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/WERDYKT-WIESLAW-1.4.7.md)|
|Szersze testy|BLOCK|Dyrekcja · Kolejni zawodnicy|Najpierw wspólny werdykt A, odbiór osobisty, sprawdzenie urządzeń, prywatnego dostępu i odzyskiwania. Bez wdrożenia na Maszynie3.|[Astra V · Mission Control IX](https://github.com/filipjanczak1989-png/biegamy/blob/58c6d92921a7f8a79ba9ef36a036031e7a3ffeee/laboratorium/infrastructure/home-ix/DECYZJA.md)|
|Mapy i Replay|PÓŹNIEJ|Astra I + Architekt · Następne wydanie|Astra I połączyła w kopii One analizę, wykresy i Replay plików FIT, GPX i TCX. Raport B podaje 27/27. Otwarte są podłączenie APK i pomiar na M12. Poza nominacją 1.4.7.|[Mapy II · poza nominacją](https://github.com/filipjanczak1989-png/biegamy/blob/4f58b290a26442de7219cd6bd6bd94e1bbd46e5a/one/mapy/README.md)|

## Zespół

|Temat|Stan|Zakres lub właściciel|Opis|Źródło|
|---|---|---|---|---|
|Klaudiusz • Główny Architekt|NOMINACJA|One, Centrum i Native Run|Zebrać wyniki na sekwencji 24. Dopisać je do rejestru odbioru. Osobno potwierdzić podstawę APK i podpis.|[Raport Architekta](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/ODBIOR.md)|
|Wicedyrektor|PASS|Reality Check XL|500 kont, pięć powrotów bez ponowień, zgodne plany i ochrona. Zakres ograniczony do laboratorium.|[Raport RC XL](https://github.com/filipjanczak1989-png/biegamy/blob/2a66da10b6e5713725bbe17701c03ba49bf15a05/laboratorium/wicedyrektor/rc40/README.md)|
|Klaudiusz Cloud II|CZEKAMY|Sport i odznaki|Porównać F16, F20 i F16-PLAN. Osobno rekordy, klasyfikacja, odznaki i sumy. Wyjaśnić brakującą szóstą odznakę.|[Otwarte sprawy](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/SPIS-1.4.7.md)|
|Klaudiusz Cloud III|CZEKAMY|Opcjonalny pomocnik|Cloud III przygotował osobny proces Wiesława i próbę z niezmienionym One 1.4.7. W kodzie przypięto pełny SHA. Czekamy na raport o izolacji i J17-01.|[Kod próby · bez werdyktu](https://github.com/filipjanczak1989-png/biegamy/blob/b540266503f90d1401e829004c503b137630f3b5/wieslaw-lab/obok/probne-one.mjs)|
|Astra Cloud I|CZEKAMY|Release Doctor i mapy|Oddać AFTER dla 20 spraw NR XI. Wskazać, które blokują migrację, a które podstawowe One. Mapy prowadzić osobno.|[Rejestr integracji](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/FINAL-ASSEMBLY.md)|
|Astra Cloud II|CZEKAMY|Interfejs i dostępność|Potwierdzić Dzisiaj, Pomoc i bezpieczeństwo oraz Telefon przy 360 px i tekście 200%. Dołączyć ścieżkę od logowania do importu.|[Podział odbioru](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/ODBIOR-1.4.7.md)|
|Astra Cloud III|CZEKAMY|Mobilność i integralność|Sprawdzić ponowny import tego samego pliku po korekcie, FIT z planu, utratę odpowiedzi i wielokrotne źródła.|[Podział odbioru](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/ODBIOR-1.4.7.md)|
|Astra Cloud IV • Janusz|CZEKAMY|Niezależna ocena|Oddać ocenę A i osobną informację o B. Publikować tylko bezpieczne agregaty. Bank egzaminacyjny pozostaje prywatny.|[Karta A · One](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/WERDYKT-ONE-1.4.7.md)|
|Astra Cloud V|BLOCK|Infrastruktura|GO dla odłączonego laboratorium na niezależnym sprzęcie. STOP dla prywatnych danych i klubu. Mechanizmy One 57/57, kolejka 3/3.|[Astra V · Mission Control IX](https://github.com/filipjanczak1989-png/biegamy/blob/58c6d92921a7f8a79ba9ef36a036031e7a3ffeee/laboratorium/infrastructure/home-ix/DECYZJA.md)|
|Astra Lokalna|CZEKAMY|Windows i telefony|Potwierdzić zgodność Centrum, uruchomienie na Windows, zasoby oraz osobno dwa urządzenia. Instalacja APK za zgodą właściciela.|[Instrukcja uruchomienia](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/WYDANIE-1.4.7.md)|

## Decyzje do podjęcia

|Temat|Stan|Zakres lub właściciel|Opis|Źródło|
|---|---|---|---|---|
|30 dni po alarmie|Otwarte|Filip, lekarz i prawnik|Dziś plan wraca sam. W próbie eksport pozostawał wstrzymany. Rozważyć wymóg potwierdzenia i uzgodnić zasady retencji.|[Granica 30 dni](https://github.com/filipjanczak1989-png/biegamy/blob/2a66da10b6e5713725bbe17701c03ba49bf15a05/laboratorium/wicedyrektor/rc40/wyniki/boundary.log)|
|Silny ból z formularza|Otwarte|Filip i lekarz|Czy sam wpis ma wstrzymywać plan? W próbie wpis bólu i zgłoszenie alarmu miały różne skutki dla kalendarza.|[Ochrona i eksport](https://github.com/filipjanczak1989-png/biegamy/blob/2a66da10b6e5713725bbe17701c03ba49bf15a05/laboratorium/wicedyrektor/rc40/wyniki/guard.log)|
|Odznaka za niepewny pomiar|Otwarte|Filip i Cloud II|Rozważyć oczekiwanie na wyjaśnienie przed przyznaniem. Już zdobyta odznaka zostaje. FIT z planu nadal może ustanowić niepewny rekord.|[Otwarte sprawy](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/SPIS-1.4.7.md)|
|Dodatkowa kopia na 90 dni|Otwarte|Filip i prawnik|Ustalić zakres przechowywania treningów i wiadomości oraz zasady usuwania. Nie zakładać zgody na całość.|[Rejestr integracji](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/FINAL-ASSEMBLY.md)|
|Miejsce codziennej pracy|Otwarte|Filip i Astra V|Wybrać sprzęt domowy lub prywatny serwer po ocenie pamięci, dostępu i kopii. Brak decyzji zakupowej.|[Rejestr integracji](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/FINAL-ASSEMBLY.md)|
|Podpis aplikacji Android|Otwarte|Właściciel klucza|Ustalić termin lokalnego podpisania oraz osobną zgodę instalacyjną. Klucz pozostaje u właściciela. Po podpisaniu zapisać nową sumę APK.|[Podział odbioru](https://github.com/filipjanczak1989-png/biegamy/blob/4c26fbf6400c8951b1f0af9cd1920b92803732d4/one/koordynacja/ODBIOR-1.4.7.md)|
