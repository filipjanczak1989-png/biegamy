# Osobny rejestr innowacji studia

Wersja 1. Zakres dodatkowy poza 179 wymaganiami. Żadna z poniższych funkcji nie ma jeszcze potwierdzenia pełnej integracji. Numery w kolumnie zależności wskazują istniejące mechanizmy, nie dowód ukończenia. Próby na syntetycznych profilach. Sprzęt i publikacja wymagają oddzielnego odbioru.

ID | Zakres | Zależności | Kryterium pierwszej pełnej próby | Ograniczenia
---|---|---|---|---
INN-01 | Czesław Live Podcast | NEXT-005, NEXT-006, NEXT-017, QA-003 | Profil próbny, scenariusz, akceptacja każdego pytania, kolejka, gesty, napisy, wyciszenie, widok OBS i eksport zaznaczenia | [Plansza](widoki/xii-obs.jpg), kolejka i próbna zgoda z cofnięciem w odcinek.test.mjs. Bez nagrywania i prawdziwych danych.
INN-02 | Showtime | NEXT-014, NEXT-018 | Dwa scenariusze oprowadzania z żartem, przedstawieniem dostępnych urządzeń, zaproszeniem i przerwaniem | [Trasa](widoki/noc-studio.jpg), [pełny ekran](widoki/noc-pelny.jpg), [telefon](widoki/noc-zaproszenie.jpg), proba.mjs --pokaz. Bez gestów fizycznych i odbioru nagłośnienia
INN-03 | Smart Kit | DEV-007, ORG-011 | Profil tabletu, uchwytu i czujnika dla bieżni, roweru i orbitreka. Ręczne sterowanie interfejsem, symulacja, utrata BLE i FTMS | Bez poleceń zmiany obciążenia
INN-04 | Reaction Lab | WORLD-006, DATA-006 | Cele dotykowe, kolory, krok, pamięć i koordynacja, osobny ranking indywidualny i grupowy | Pomiar opóźnień i kwalifikacja świateł
INN-05 | Party | WORLD-016, DATA-006 | Rodziny, drużyny, sztafeta, turniej studia i powrót po przerwie | Punkty gry poza sportem i akcjami
INN-06 | Champions Wall | HER-001, HER-006, QA-003 | Pełny ekran rekordów, wydarzeń, odznak, historii, Miasta i rankingów z odwołaniem publikacji | Brak publicznego źródła i zgód
INN-07 | Race Lab | NEXT-020, DATA-011 | Zatwierdzona strategia, negative split, profil trasy, wyposażenie, odżywianie i postoje. Porównanie symulacji do 48 h | Wersjonowane założenia i niepewność
INN-08 | Recovery | APP-002, NEXT-012, NEXT-013 | Zapis odczuć, spokojny oddech, relaksacja i mobilność na czas z przerwaniem | Bez diagnoz, urządzenia wyłącznie ręcznie
INN-09 | Ghost Run | WORLD-010, JOIN-003 | Odtworzenie własnych punktów czasu i dystansu na tej samej wersji trasy | Same sumy końcowe nie wystarczą
INN-10 | Commentator | NEXT-001, NEXT-006, DATA-006 | Komentarze do postępu, rekordu, pozycji i finiszu z danych zdarzeń. Powtórzenie nie generuje drugiego komunikatu | Cisza przy braku danych
INN-11 | Group Training | NEXT-014, NEXT-017, ORG-012 | Panel trenera, ekran zajęć, zegar, serie, przerwy, jeden głos, urządzenia uczestników i natychmiastowy Stop | Bez przypisywania nierozróżnionych sylwetek
INN-12 | Studio Passport | ONE-007, ORG-012, DATA-006 | Historia odwiedzin, wyzwania, odznaki, cele, podróże i rekordy w istniejącym profilu | W toku. Działają [własne wizyty](widoki/ix-wizyta.jpg) i saldo z tego samego karnetu co w recepcji. Stanowisko przy wizycie i cykl z datą w grafiku testowym. Brak sprzętowego parowania, podróży i kolekcji. Izolacja w wizyty.test.mjs, odbior-studia.mjs oraz cykl.test.mjs
INN-13 | Performance Lab | QA-003, QA-007, NEXT-011 | Zgoda, dwie próbki, zwolnienie, oznaczenia, raport i przypisanie ćwiczeń | Nagrania zablokowane. Bez automatycznej oceny i niekwalifikowanej kadencji
INN-14 | Studio Control Center | ORG-011, NEXT-017, BIZ-013 | Stan sesji, łączność, przypisanie ekranów, wersje, aktualizacja, uruchomienie interfejsu i bezpieczny koniec | Bez zdalnego uruchamiania mechanizmów
INN-15 | Hardware Wizard | ORG-011, DEV-011 | Inwentaryzacja, warianty Essential, Pro, Signature, instrukcje montażu, parowania i prób | Sam wybór urządzenia nie potwierdza zgodności

INN 08 • Alpha X wykorzystuje wspólny zapis odczuć po mobilności. Nie zaliczono całego stanowiska Recovery.

INN 12 • paszport i rezerwacje korzystają z jednego dziennika. Rezerwacja nie jest ukończoną wizytą. Brak automatycznej kwalifikacji odznak.

INN 08 i 12 • strony archiwum dotyczą tylko historii mobilności. Nie przypisujemy serii do wizyty w studiu na podstawie samej daty.

Zasada wspólna dla INN 07 i 09 • ani prognoza, ani zapis gry nie są wejściem podglądu wykonania planu po imporcie. Nadal bez awansu statusu.

Alpha XI • żaden z 15 statusów nie zmienił się. Plan klubowy i odczyt wersji pozostają poza wynikami Race Lab, grą i paszportem.

Alpha XI po przejściu trasy • INN 09 pozostaje osobne. Zapis dwóch wyników w grze nie zapewnia jeszcze odtwarzania trajektorii. INN 10 ma na mecie reakcję na ukończenie. To nadal za mało na odbiór komentatora. Statusy 15 pozycji bez zmian.

Alpha XII • kopie dotyczą datowanych planów. INN-11 nadal wymaga prowadzenia grupy w czasie rzeczywistym. Bez zmian statusu 15 innowacji.

Alpha XII • prywatny katalog i cel energetyczny nie są udostępniane na ścianie mistrzów ani innym stanowiskom. Wszystkie 15 innowacji pozostaje osobno.

Alpha XII • INN-07 i 09 bez zmiany. Wyniki wirtualne nie stanowią wykonania w raporcie APP-005.

Postęp INN-12 • Moje wizyty pokazują ręcznie potwierdzone ruchy w ramach wizyty. Brak przypisywania punktów i rekordów. Zostają cele i kolekcje.

Postęp INN-01 • Alpha XII, w toku. Właściciel studia otwiera Podcast Studio, wybiera fikcyjny profil, edytuje i zatwierdza pytania, zmienia kolejność i gest, po zgodzie próbnej pokazuje napis. Zapis scenariusza i historii w SQLite. Eksport tekstu i VTT na podstawie kolejności plansz po 6 s, bez rzeczywistych czasów nagrania. Brak wejścia audio, zgód rzeczywistych i testu przechwycenia w OBS.

Alpha XII • INN-12, ręcznie potwierdzane serie podczas aktywnej wizyty mają też układ pionowy. Widok indywidualny, brak przypisywania ruchów grupie. Bez zmiany klasyfikacji INN-11.

Alpha XIII • INN-01. [Próba głosu i napisów](VOICE_LAB.md), [panel](widoki/xiii-glos.jpg), [trening](widoki/xiii-pion.jpg). Zgoda na odsłuch w obrębie otwartego panelu. Nie ma nagrywania ani publikacji.

Postęp INN-14 w toku. Tryb lokalny wybiera wolny port. Potwierdzono izolację dwóch serwerów w port.test.mjs. Brak zarządzania rzeczywistymi stanowiskami.

Plan dystansowy APP-004 należy do podstawowej macierzy. Nie podnosi statusu Race Lab. Brak nowej kwalifikacji sprzętu.

Postęp INN-01 • [Stop przy oczekiwaniu](widoki/xix-stop.jpg). Kontrola w Chrome z opóźnieniem odpowiedzi oraz atrapą głosu. Bez zmiany klasyfikacji.

Postęp INN-01 • wycofanie w drugim oknie działa podczas próbnej mowy. [Widok po zatrzymaniu](widoki/iron-zgoda.jpg). Sprawdzono zamknięcie okna wyjściowego, brak eksportu i anulowanie symulatora syntezy. Bez potwierdzenia przechwytywania w OBS.

Postęp INN-03 i INN-12 • wybór miejsca na czas wizyty z pięciu profili w sali głównej. Zapis tylko po rozpoczęciu. Uprawniony pracownik widzi zajętość, klient tylko własne przypisanie w paszporcie. Bez odczytu BLE i bez komend sprzętowych. Patrz stanowiska.test.mjs oraz odbior-restart.mjs.

Postęp INN-01 • 7e505e6b. W odcinek.test.mjs zmiana kolejności, zapis dwóch pozycji w dzienniku i cofnięcie zgody przed ponownym otwarciem. Następna emisja zwraca 403 i nie zmienia kolejki. Nie weryfikuje audio, gościa ani OBS. Statusy 15 pozycji bez zmian.

Aktualizacja nocna • INN-01 po pauzie sprawdza aktualny stan odcinka. INN-02 weryfikowano z pełnym ekranem, trybem tekstowym, pauzą, zmianą segmentu oraz Stop. INN-12 rozróżnia rezerwację, potwierdzoną obecność i czas sesji. Pozycja oczekującego nie jest wizytą. Dowody i ograniczenia w TEST_RESULTS.md.

Odbiór bc345e36a7e899db2a300070af8c9ba99eaf8120 • bez zmiany statusów 15 innowacji. Próby Showtime i podcastu opisano w TEST_RESULTS. Głos i OBS wymagają osobnego odbioru.

Tea Spill • 15 pozycji bez zmiany statusów. Test zegara World nie dowodzi odtwarzania trajektorii Ghost Run.
