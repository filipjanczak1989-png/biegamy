# Rejestr wykonania BiegaMy One

[Zero Ghosts • 900aaa12](ZERO_GHOSTS.md) • B5, B6, B7, B13 i ochrona uśpionych profili B10. Następny krok to włączenie decyzji Genesis przez gospodarza i powtórzenie B10/C13 z galerią oraz aktualnym rejestrem usunięć. Starsze wyniki poniżej.

B5–B8 • 171eee06 i be3aa5d4 • IMPLEMENTED w One w zakresie własnych przyjętych FIT. [Próba łączona i warunki RC2](ONE_FINAL_GATE.md). Przeniesienie zmian hosta i adaptera na wspólny SHA pozostaje otwarte.


APP-005 • [FIT Approval Gate](FIT_APPROVAL.md) • aecfd19b4903791e6ebd63c31889fd326d17b320

P0 • VERIFIED w zakresie syntetycznym One. Dwa ID telefonu i korekta drugiego, jawne przyjęcie partii, izolacja zgód, wycofanie i restart. Ryzyko zmiany podpisu czasu w adapterze Heritage. Kolejny krok należy do integratora Convergence.


Źródła zakresu to [macierz](MACIERZ.md) i [innowacje](INNOWACJE.md). Status poniżej opisuje konkretną zmianę. IMPLEMENTED oznacza kod oczekujący na odbiór, VERIFIED wymaga dowodu na podanej wersji. DEMO wskazuje uproszczenie, BLOCKED przeszkodę, RELEASE CANDIDATE wymaga osobnego przeglądu i odbioru.

## Kolejność zależności

1. A • uprawnienia, transakcje, zatrzymanie głosu i powtarzalność odbioru.
2. B • APP-004 i DATA-014 przed CP-04 i raportami. Brak czasu lub metrów pozostaje brakiem. Import nie może zgadywać etapu z sumy.
3. C • ORG-012 przed wizytą i paszportem. D • NEXT-006 przed kolejką emisji.
4. E • WORLD-018 przed nową trasą. F • DATA-009 przed następnym APK. G • ORG-004 przed sprzedażą. H • QA-020 po dowodach z wersji odbiorowej.

## Powiązania PROJECT LEGACY

Rozdział | Zakres | Identyfikatory
---|---|---
1 | Misja | ONE-007, HER-006, NEXT-001, WORLD-017
2 | Odpowiedzialność | QA-001, QA-002, BIZ-018
3 | Ciągłość | ONE-003, QA-020
4 | Dowody | QA-016, QA-017, QA-020
5 | Warstwy | ONE-002, NEXT-001
6 | Tożsamość | ORG-002, ORG-004, QA-003
7 | Aktywność | DATA-001, DATA-004, DATA-006
8 | Zdarzenia | NEXT-001, QA-005
9 | Niezmienniki | DATA-006, QA-016, ORG-006
10 | Transakcje | ORG-012, ORG-015, DATA-004, QA-005
11 | Czas | DATA-003, DATA-011
12 | Użyteczność | QA-009, QA-011
13 | Komponenty | QA-008, QA-010
14 | Adaptacja | DEV-010, NEXT-015
15 | Wprowadzenie | FLOW-001, NEXT-026
16 | Zawodnik | FLOW-002, APP-005, APP-002
17 | Trener | FLOW-003, APP-017, BIZ-001
18 | Studio | FLOW-004, ORG-012, INN-12
19 | Postać | NEXT-001, NEXT-005, NEXT-018
20 | Charakter | NEXT-002, NEXT-003, INN-10
21 | Głos | NEXT-006, QA-007
22 | Showtime | INN-02, NEXT-014
23 | Podcast | INN-01, NEXT-004, NEXT-006
24 | Lustro | NEXT-015, FLOW-005, INN-11
25 | Wizja | NEXT-007, NEXT-010, NEXT-011
26 | Arena | WORLD-006, WORLD-008, INN-04, INN-05
27 | World | WORLD-001, WORLD-018, FLOW-007
28 | Duch | INN-09, WORLD-010
29 | Strategia | INN-07, NEXT-020
30 | Ultra | NEXT-020, DATA-011
31 | Pomiary | INN-13, DATA-014
32 | Regeneracja | NEXT-013, NEXT-023, INN-08
33 | Maszyny | INN-03, WORLD-012
34 | Sterowanie | INN-14, BIZ-013
35 | Ściana | INN-06, QA-003
36 | Paszport | INN-12, JOIN-003
37 | Dobroczynność | HER-006, HER-007, HER-008, HER-012, FLOW-008
38 | Społeczność | APP-011, APP-012, APP-013
39 | Offline | DATA-009, FLOW-010
40 | Android | ONE-006, DEV-003, DEV-008
41 | Zagrożenia | ORG-004, QA-004, QA-005
42 | Prywatność | NEXT-004, QA-003, QA-007
43 | Licencje | ONE-005, QA-006
44 | Pomiary-wydajności | DEV-011, QA-013, QA-015
45 | Kontrakty | QA-016, DATA-014
46 | Mutacje | QA-017
47 | Awarie | QA-018, FLOW-010
48 | Ekrany | QA-010, QA-011, QA-017
49 | Zasoby | QA-015, DEV-009
50 | Wersjonowanie | QA-020, DEV-008
51 | Pakiety | ORG-008, BIZ-018, INN-15
52 | Odbiór-studia | FLOW-009, FLOW-004, INN-14
53 | Kolejka | QA-019, QA-020
54 | Weryfikacja | QA-016, QA-017
55 | Beta | BIZ-018, QA-020
56 | Audyt | QA-019, QA-020
57 | Wznowienie | QA-020
58 | Ochrona | QA-001, QA-002
59 | Raport | QA-020
60 | Realizacja | ONE-002, QA-016, QA-020

## A • audyt bazowy QA-016 i QA-017

P0. Punkt wyjścia 7b4ea946c5d36f9a74ccc415c59e8e3fb6b8c0af na gałęzi integracyjnej. Poprzednie 5091 zaliczeń pochodziło z df8b03ae. Przygotowanie od zera wymaga Node 24.12.0, Git i przypiętych zasobów. Odbiór wymaga zgodności SHA obu końców przebiegu, kontroli instalacji, restartów, regresji, mutacji i osobnych prób Chrome. Ryzyko pomieszania kodu roboczego z wynikami klonu ogranicza osobny katalog.

## A • NEXT-004, NEXT-006, INN-01, E2E-13 i E2E-15 do 17

P0. Cofnięcie zgody na próbną emisję. Zależności to platforma.mjs, serwer.mjs, panel.mjs i istniejący kanał obserwuj. Po pomyślnym zapisie zgody lub zmianie profilu wycofującej zgodę serwer podnosi rewizję innych sesji tego samego realizatora, które czytały odcinek. Do okna trafia sygnał unieważnienia bez treści pytania. Nieudany zapis nie może wyłączyć innej karty. Wycofanie ma przerwać głos, odłączyć podgląd, zamknąć okno wyjściowe i odrzucić starą rewizję. Ryzyko obejmuje utratę sieci i opóźnienie obsługi zdarzenia. Zakres jednego procesu lokalnego. Brak obietnicy usuwania pobranych kopii.

P0. VO-02 i VO-04. glos.mjs, piper.mjs, podcast.mjs i widok.mjs. Kanał pamięciowy na czas otwarcia widoku, bez odtwarzania po restarcie. Cofnięcie zgody i Stop mają pierwszeństwo przed kolejką. Priorytet pochodzi z kodu aplikacji. Treść z wersją odcinka nie korzysta z wyjątku publicznego. Dopuszczone tylko stałe kwestie w ograniczonym buforze. VO-05 BLOCKED HARDWARE dla rzeczywistego odsłuchu i OBS. Brak zatwierdzonych wag. Kolejny krok to sprawdzenie sygnału w dwóch oknach Chrome.

IMPLEMENTED • próby dotyczą pojedynczego serwera, bez synchronizacji między instalacjami. Przed zmianą kanal.test.mjs wykazał starą rewizję 0 zamiast 1, glos.test.mjs wykazał brak priorytetu oraz pomijanie zgody po dopasowaniu tekstu. Po zmianie 16/16 w zestawie kanału, kart, głosu, odcinka i rejestru. Chrome --podcast sprawdził też późny Enter i drugie okno. [Dowód](widoki/iron-zgoda.jpg). Powtórzyć po zmianie schematu zgód.

## Punkty kontrolne A

Baza 7b4ea946c5d36f9a74ccc415c59e8e3fb6b8c0af • VERIFIED dla automatycznej bramki wyjściowej opisanej w TEST_RESULTS. Zmiany po niej mają osobne dowody. Implementacja zgód i priorytetów a6f127626df8678e7d97d47300d109f47c9b68ca.

## B • CP-01 i CP-05, APP-004 i DATA-014

P1 IMPLEMENTED dla etapu mieszanego. Zależności odcinki.mjs, terminy.mjs, tydzien.js, widok.mjs, okres.mjs i plan-importu.mjs. Test początkowy odrzucał jednostkę mieszaną. Po zmianie 33/33 z rejestrami. Wymagane 11 km i 10 minut truchtu, niezależna zmiana tempa, odmowa zawodnikowi, odtworzenie i kopia. Plan wyłącznie czasowy ma dystans null. Ryzyko błędnego przypisania aktywności, więc dzień z jednostką czasową wyłączony z automatycznego wiązania importu. [Komputer](widoki/iron-plan.jpg) i [telefon w Chrome](widoki/iron-telefon.jpg). Kolejny krok to jawny wybór jednostki przy niejednoznacznym dniu, strefy i rzeczywiste międzyczasy CP-04. Bez zmian klasyfikacji całego APP-004.

B • kod 7cc7d6388dcd85bd59824b1190b910aed1cc8e9d. Zestaw mutacje-ix wykrył 84/84, w tym 9 nowych mutacji zgód, kolejki i planu.

## C • ST-05, ORG-012, INN-03 i INN-12

P2 IMPLEMENTED dla przypisania wolnego miejsca w trybie ręcznym. Konfiguracja w dane.mjs, autoryzacja w platforma.mjs i dotychczasowy dziennik wizyt. panel.mjs i widok.mjs czytają ten sam stan. Stary wpis pozostaje bez przypisania. Wybór zatwierdza rozpoczęcie sesji. Zakończenie zwalnia miejsce. Wymagana odmowa przy obcym identyfikatorze, złej roli i konflikcie. Błąd nie może obciążyć karnetu ponownie. Przed zmianą 3 błędy testu stanowisk. Potem 24/24 studio, trzy procesy i Chrome --wizyta z 16 potwierdzeniami. [Recepcja](widoki/iron-sala.jpg), [historia](widoki/iron-paszport.jpg). Status zajęcia to migawka w chwili odczytu. Ostateczne sprawdzenie następuje w usłudze przy starcie. Kolejny krok to daty zajęć i wyjątki ST-01. Brak podłączenia sprzętu, wersji urządzeń, telemetrii i automatycznego sterowania.

C • ST-05 na 63d8c6cdab616af516731a6008242450a623d61f.

## ST-07 • kontrola rewizji
P0 IMPLEMENTED dla kontroli wersji bez kopiowania całej migawki do JS. W seria-sqlite.mjs pełny odczyt weryfikuje teraz wersję i dane w jednym SELECT. Brak zmian schematu i UI. Dwa połączenia i ponowne otwarcie sprawdza stanowiska.test.mjs. Zestaw stanowiska, wizyty, karty przed 11/11, po 12/12. [Pomiar](PERFORMANCE_REPORT.md). Pozostaje koszt zapisu i test awarii dysku. Następny krok to sprawdzenie eksportu sezonu i kopii dwóch treningów na czas.

ST-07 • 913a334d1aa0cad1477f3a1fe93a358a0cdeb996.

## CP-01, CP-02 i CP-05 • APP-004 i APP-005
P1 IMPLEMENTED dla celów odcinków, kopiowania po czasie oraz sezonu. terminy.mjs rozpoznaje konflikt po dacie, rodzaju i obu sumach. Dwa różne czasy tego samego dnia nie blokują kopii. Nadal blokujemy równe sumy, nawet jeśli inna jest struktura etapów. Cele Z1–Z5 i 1–300 kroków/min są opcjonalnymi instrukcjami w odcinki.mjs, bez pomiaru lub wyznaczania progów. Raport okres.mjs obejmuje oba końce wybranego sezonu. Wybór dat to filtr bieżącego ekranu, eksport JSON porównuje uprawnienia i aktualny stan, nie zapisuje drugiej historii. Chrome --biegi sprawdza pobrany plik, błędną datę, wersje, dwa okna i zapis instrukcji. [Cele](widoki/iron-cele.jpg), [390 px](widoki/iron-cele-mobilnie.jpg), [sezon](widoki/iron-sezon.jpg). Pozostają cele całego biegu, wariant zastępczy i CP-04.

CP-01 i CP-05 • kod 0d7133ea602247cb7b74f92d1062e31d182a3afe. Testy i ograniczenia w TEST_RESULTS.

## NUT-02, NUT-04 i APP-009 • bilans w archiwum
P1 IMPLEMENTED dla 7 dni do daty użytkownika. jadlo.mjs i posilki.mjs wspólne dla serwera i pakietu offline. Obecna autoryzacja kuchni, własny IndexedDB lub lokalny SQLite. Bez zmiany zapisów. Cel i energia wyłącznie za wspólne dni, jawna liczba dni bez wpisu. Testy zywienie, mobilny i klub 21/21, Chrome --telefon z polską północą i restartem strony. [Bilans](widoki/iron-bilans.jpg). Nadal brak planowania i ulubionych. Wersja 0.9 ma osobny katalog zasobów. Kolejny krok to sprawdzenie APK oraz zachowania danych po zmianie pakietu.

NUT-02 • źródła 59a42ab1dc677853ea913cdeba3920d7c3bdd430, 0.9-local, podpis v2 i zgodność zasobów potwierdzone. Chrome z zasobami 0.8 → 0.9 w tym samym profilu. Odbiór urządzenia BLOCKED. Bez publikacji.

## WORLD-018 i WORLD-007 • pauza i diagnostyka

P1 IMPLEMENTED dla zatrzymywania pętli. W world/gra.mjs nowa generacja callbacku odrzuca spóźnioną klatkę. world/start.mjs uruchamia pętlę tylko podczas gry. Na pauzie i po Stop mierzy w canvas.dataset.pomiar liczbę wywołań, odstępy powyżej 150 ms, najdłuższy odstęp RAF, liczbę pominięć przy niegotowym rendererze i największą serię pominięć. maxKrok to maksymalny odstęp przekazany logice, także odrzucony. To nie jest czas GPU. Wznowienie zeruje zegar kroku, kolejny start również pomiary. Stare progi bezpieczeństwa bez zmian. Zaktualizowano dwie sumy w wersje.json. Przed 11/11, nowy test nie przechodził bez sterownika, po zmianie 12/12. Chrome --world, [próba przerwy](widoki/iron-pauza.jpg). Pozostaje kwalifikacja urządzeń i rozpoznanie dawnego przestoju na 1 m.

## QA-020 • P0, CP-02, NUT-04 i INN-01

Kod 4cefeef5157db8bf39b88fbd49e411a4579cd3bc, weryfikacja rozszerzona 7e505e6bb0d4cda2fcb66f2798406b5f3a0513d5. VERIFIED wyłącznie dla asercji usługi i ponownego odczytu w [wynikach](TEST_RESULTS.md). Zależności to wersje planów, zgoda, ważność sesji i migawki porcji. Zobacz [25 scenariuszy](FEATURE_PARITY.md), [plan](widoki/iron-cele.jpg), [bilans](widoki/iron-bilans.jpg) i [odmowę](widoki/iron-zgoda.jpg). Ryzyko obejmuje błędne dopasowanie po zmianie wersji planu. Następny CP-04. Nie podniesiono statusu całych modułów.

P0 • CP-05, APP-004. Po kopii f9948c21 wdrożono ochronę projekcji raportu 65f8ad714a6be906ff3e0310ae31b4fc31340acc. Zakres i odtworzenie w TEST_RESULTS.md. Bez zmian UI i macierzy. Kolejny krok CP-04.

CP-04 • P1, APP-004. IMPLEMENTED dla ręcznego przypisania powtórzeń. Zawodnik w Historii wybiera Odcinki z biegu, etap i numer powtórzenia. Trener w Analizie serii widzi wartości obecne i historię. Klucz to organizacja, zawodnik, trener i wersja biegu. Zmiana planu zostawia stare pomiary w Historii planu. Etap 0 oznacza odcinek dodatkowy. Różnica w jednostce celu to wykonanie minus plan. Tempo w sekundach na km to 1000 × sekundy / metry tylko gdy są oba pomiary. Ocena używa wartości przed zaokrągleniem i zamkniętego zakresu. Pewność dotyczy ręcznego wskazania, brak potwierdzenia urządzeniem. Limit 3000 zapisów z korektami na wersję, 100 dodatkowych odcinków. Bez dopisywania drugiego treningu. Nadal brak automatycznego importu etapów. W teście restartu poprawiono konflikt nazwy zmiennej. Dowody w pomiar-biegu.test.mjs, odbior-restart.mjs i proba.mjs --biegi.

P0 • 6cf7197f. Próba trzech procesów przeszła, One 182 zaliczone i 1 błąd. Notatka o próbie 7e505e6b zaczynała się identycznie jak definicja innowacji. Poprawiono format bez zmiany asercji. Kolejne dwa testy negatywne ujawniły brak powtórnego sprawdzenia wersji zgody dla pobranych pomiarów i historii biegów. Oba odczyty objęto kontrolą po odpowiedzi HTTP.

## ST-02 i ST-03 • lista oczekujących

P1, zależność ORG-012. Klient otwiera Moje wizyty i przy pełnym terminie może wybrać Dołącz do kolejki. Widzi własną pozycję. Przed awansem może opuścić kolejkę. Przy zwolnieniu miejsca pierwsza osoba z ważnym dostępem i dodatnim saldem otrzymuje rezerwację. W razie braku dostępu lub wejść wpis opuszcza kolejkę. Obecność wymaga osobnego potwierdzenia w recepcji. Odśwież widok przed przyjściem. Brak powiadomień push i cyklicznego kalendarza.

Zwolnienie miejsca i awans zapisują się w jednej migawce. Zmiany w pamięci następują po udanym zapisie. Rejestr przechowuje decyzję o przydziale. Przy ponownym otwarciu nie przelicza jej względem późniejszych członkostw. Numer cyklu zmienia się także po awansie. Testy wizyty.test.mjs i stanowiska.test.mjs obejmują awarię dysku, wersję, ponowienie, trzy osoby oczekujące, izolację trzech organizacji i symulowaną godzinę pięciu sesji. Zachowaj osobną bazę dla wcześniejszej wersji, która nie zna zdarzeń kolejki. Brak sprzętu i płatności.

P0 • NEXT-006, INN-01. Próba adaptera systemowego z nieaktualną zgodą początkowo dopuściła drugą wypowiedź. Teraz wyłącznie publiczna kwestia z listy bez wersji omija kontrolę. Pytanie wymaga zgodności tekstu, rodzaju, wersji i aktywnej zgody przy przekazaniu do syntezy systemowej oraz po dekodowaniu lokalnego dźwięku. W Chrome pierwszy przebieg nie przeszedł asercji napisu w oddzielnym oknie. Nie ustalono jednoznacznie przyczyny. Usunięto możliwość rozpoczęcia emisji z panelu przed gotowością odbiornika przy otwieraniu. Próba przetrzymuje potwierdzenie i sprawdza odrzucenie zdarzenia innego okna. Bez prawdziwego OBS i odsłuchu.

P2 • INN-02, NEXT-006. IMPLEMENTED w obsłudze studia. Oprowadź gościa uruchamia trasę pełną lub krótką. Teksty są publiczne, plansza o maszynach zależy od pięciu identyfikatorów. Prezentacja korzysta z istniejącej postaci i lektora. Brak kont klientów w parametrach pokazu. Pauza zatrzymuje dźwięk, wznowienie zaczyna segment od początku. Zmiana widoczności i wyjście zatrzymują pokaz. Po restarcie wymagana jest nowa decyzja o starcie. Brak wizyt i wyników z pokazu. Bez sprzętu i automatycznego uruchamiania innych modułów. Próba --pokaz ujawniła nadpisanie stanu niedostępnego głosu po odpowiedzi o modelach. Dodano test opóźnionej listy.

P0 • NEXT-006, INN-01. Pauza prywatnego pytania wymaga nowej kontroli zgody i wersji przed wznowieniem. Odpowiedź po Stop nie może wznowić kolejnej wypowiedzi. Próba przed zmianą wykazała jedno nieuprawnione wznowienie. Po poprawce glos.test.mjs i karty.test.mjs 15/15, Chrome --podcast kod 0 na symulatorze. Bez sprzętu i zewnętrznego OBS.

P1 • CP-04. Dla każdej serii z wpisami tempo łączne w s/km = 1000 × suma sekund / suma metrów z tych samych kompletnych par. Oceniane są aktualne powtórzenia danej wersji etapu. Bez dopisywania odpoczynku, dodatkowych odcinków i bez szacowania braków. Dwie nowe asercje nie przechodziły przed implementacją. Po zmianie 30/30 z terminami, Chrome --biegi kod 0. [Analiza](widoki/noc-seria.jpg). Następne powiązanie z odczuciami.

P0 • QA. Wspólny mechanizm kopii zasobów do nowego katalogu dla zamroz.mjs i regresja.mjs. Lokalny klon współdzieli obiekty Git, bez użycia katalogów odbiorowych i bez instalacji. Wymaga przygotowanych zależności. Nie zastępuje niezależnego odbioru z GitHuba i pustego cache.

P1 • CP-03, APP-002 i APP-004. Formularz odcinków wymaga co najmniej jednego wpisu zawodnika. Korzysta z odczucia.mjs i zgody na bieżący okres współpracy. Trener otrzymuje tylko ocenę i treść po zaznaczeniu udostępnienia. Wycofanie unieważnia widoki trenera, nie usuwa pomiaru. Spóźniona ocena po korekcie odcinka jest odrzucana. Ocena nie oznacza ukończenia biegu. Nadal brakuje automatycznego powiązania etapów z importem.

Nocny odbiór od a0ae2efba15926c83bbee9601d97d2eebf6df377. Kod 2b9076c82c83562ec98e198b8b5f51df682193cb. Ręczne odcinki powiązane z wersją treningu, tempo serii i prywatna ocena z opcją udostępnienia, lista oczekujących z awansem, pokaz studia oraz kontrola wznowienia głosu. Bez automatycznego uznawania wykonania planu. W 179 wymaganiach bez zmian statusu (15 w ograniczonym zakresie, 47 w toku, 76 demonstratorów, 27 nierozpoczętych, 9 sprzęt, 5 zgoda). Osobno 15 innowacji. Porównaj git diff a0ae2efb..2b9076c82c83562ec98e198b8b5f51df682193cb -- one/MACIERZ.md one/INNOWACJE.md. APK 0.9 bez zmian, sprawdzono zgodność SHA-256 z lokalnym plikiem sum. Nowe przepływy serwerowe są dostępne w WWW. Bez odbioru Samsunga.

Rewizje nocne • 6cf7197f, 5be440ed, cfcccd6e i 2b9076c8 CP-04 oraz APP-002. be5fd456 ST-02. 9f16e303 i c7ee6c8c P0 zgody. 0f09c90c INN-02. d98d197f izolacja testów. Szczegółowe SHA i zakresy w TEST_RESULTS.md. Kopia 2b9076c82c83-BuBMnE w one/.odbior. Uruchom w niej one/START-BIEGAMY.cmd. W nowym klonie po instalacji uruchom node one/start.mjs z katalogu repozytorium.

P1 CP-03 • APP-002. Trener może zapisać jedną odpowiedź na wersję udostępnionej oceny i pomiarów. Uprawnienia i znacznik są sprawdzane w transakcji. Po korekcie lub wycofaniu stara odpowiedź trafia do historii zawodnika. Odświeżenie przez ponowne wejście. Bez powiadomienia push. Sprawdzić kolejno node one/odbior-restart.mjs i node one/proba.mjs --biegi.

P1 APP-008 • wspólny katalog WWW i IndexedDB w pakiecie testowym. Edycja produktu zachowuje identyfikator i powiązania także dla starego przepisu bez id składnika. Przeliczenie takiego przepisu wymaga zgody, nie zmienia historii. Bez historii każdej rewizji etykiety, planowania i ulubionych. Wersja kodu Android 0.10-local, kwalifikacja Samsunga pozostaje otwarta.

P1 CP-03 ae3a8cdb5ce7f133bf85c2371994e4558497d369 • odpowiedź na aktualne odczucia. APP-008 2b31f415b4083822b80dcc42cd131b59c2000c68 • etykieta i historia. Dowody i ograniczenia w TEST_RESULTS.md oraz UX_AUDIT.md. Poprawiono nieaktualny link w macierzy bez zmiany statusu. Następna kontrola ponowienia przy wycofaniu zgody.

P1 NUT-02 • IMPLEMENTED w zakresie wyboru celu, 0ed58e5f2b3a353b7caa7712359c5f91d81adf23. Wspólny posilki.mjs w dzienniku i bilansie. Najpóźniejsza data obowiązywania, w jej obrębie ostatnia zmiana, również wyłączenie. Dowody i odtworzenie w TEST_RESULTS i FABLE_HANDOFF. Ryzyko starego APK i błędnego zegara przy tworzeniu wpisu. Następne CP-03 w NEXT_TASKS.

Trust Chain • APP-015 / CP-03, P1. Skrzynka WWW, zdarzenie i odpowiedź w jednej transakcji, odczyt w okresie zgody. Chrome --biegi na 390 px, karty.test.mjs, pomiar-biegu.test.mjs, odbior-restart.mjs. Historia zdań po 30, odpowiedzi po 20. Nie ma wysyłki push, e-mail ani synchronizacji APK. Pełny odbiór i SHA w TEST_RESULTS.md po kontroli.

APP-015 • 494f09a139207057347c09e56860fd03e88a073e • IMPLEMENTED w zakresie powiadomienia i historii zdań w WWW. 5146/0/1 i mutacje 32, 10, 116. Dowody w FABLE_HANDOFF.md i TEST_RESULTS.md. W rejestrze 179 zachowano stan częściowy. Kolejny krok CP-04 oraz test ręczny przejścia offline w dwóch oknach.

CP-04 • P1 • b1f2feb547d2473924b5104b2cec89100f516ef3 • IMPLEMENTED w zakresie ograniczonego FIT na planie WWW. Plan, pomiary, zgoda, skrzynka. 34/34 celowane, dwie karty HTTP, restart trzech procesów i Chrome --biegi --fit. Zobacz REAL_WORKOUT.md. Ryzyko niejednoznacznych granic wymaga zatwierdzenia. Otwarte pliki urządzeń, GPX, zapis do dziennika i deduplikacja między dostawcami. Następne APP-004, biblioteka i dzień miesiąca.

APP-004 • P1 • 3d474184d2b2d652f2378b72310f9ac1d7c56d87 • IMPLEMENTED w zakresie wyszukania jednostki aktywnego planu i wyboru daty miesiąca. Wspólny edytor, 34/34 celowane i próba Chrome po korekcie fokusu. Ograniczenia w REAL_WORKOUT.md. Wykryto CP04-PRIV-01.

CP04-PRIV-01 • P0 • 77c65285afcc6cd5609e61eb452cf66afdefa431 • VERIFIED w lokalnym kontrakcie udostępnienia FIT, bez kwalifikacji urządzenia. Chrome przed i po zgodzie, 5159/0/1 i trzy procesy. Ryzyko wcześniejszego zapisania danych przez odbiorcę. Zobacz SECURITY_AUDIT.md. Następny krok ORG-012.

ST-01, ST-02, ST-03, ST-06 • ORG-012 / INN-12 • P1 • 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba • IMPLEMENTED w zakresie datowanych cykli. Grafik z wzoru na 1–12 tygodni, wyjątki i odwołanie pustego terminu przez właściciela, wejście w dniu wizyty, paszport. Zależności platforma, historia wizyt, SQLite i aktualne role. 17/17 prób cyklu, wizyt i stanowisk. 5 aktywnych klientów w odbior-studia.mjs. Chrome --cykl, widoki/studio-cykl*.jpg. Ryzyko zmiany wzoru pokryte testem odtworzenia migawki. Ograniczenia w BLOCKERS.md. Kolejne zadanie APP-005 według NEXT_TASKS.md.

CP-04 / APP-005 • P1 • IMPLEMENTED w lokalnym przepływie. Raport → właściwa wersja biegu i ponowna kontrola dostępu ee5d8cedd376c89b861ccd4bee93963c9f0e0a4f. Remisy dopasowania w niepełnej serii 047bbfaf8e9d6be2623df27b55c40b26335903f7. CP04-HR-02 • P0 • 1530bc0d2c66abf99298ca68fa3d037d017f9821 • usunięto pozorny wzrost +154 ud./min po luce. Pokrycie przerw i rozstęp tempa 44b9f9d492a0229bb2bde6ed23127698ae13404c. Zależności plan, pomiary, zgoda, historia. Testy i ograniczenia w TEST_RESULTS.md. Zrzuty w REAL_WORKOUT.md. APP-005 nadal w toku. Następna praca nad powiązaniem z wpisem dziennika.

APP-005 / APP-02 • P1 • 20fec08893715b7343738e743dc9f98570690154 • IMPLEMENTED w lokalnym kontrakcie korekty importu. Panel, platforma, klub i dziennik. Kryterium to zmiana wyłącznie wpisu o wskazanym id u wybranego dostawcy dla aktywnego zawodnika. Przed zmianą prawidłowe żądanie z id kończyło się 400. Po zmianie niewłaściwe id jest odrzucane bez zapisu, starszy format wskazuje tylko próbkę proba. Próba zgodności, konflikt i restart w korekta-importu.test.mjs. Chrome --biegi --fit, widoki/cp04-dziennik.jpg. Brak źródła z wieloma rzeczywistymi aktywnościami. Następne zadanie w NEXT_TASKS.md.

WORLD-706 • P1 • d6ce3e3ccfae936cde653f7fb2e37cecce51a389 • IMPLEMENTED w zakresie diagnostyki, problem otwarty. Zależności WebGL 2 i Chrome. Bez zmiany limitu pauzy. 13/13, --world z utratą kontekstu i --meta z historią. Zobacz PERFORMANCE_REPORT.md. Następna czynność to porównanie śladu przy naturalnej pauzie z profilem Chrome.

## Tea Spill • d9e2d3dafc85f336e82ba7c937fa277f592e64f5

- APP-005 / CP-04 • P0 IMPLEMENTED w zakresie prywatnej historii partii, korekty, ręcznej decyzji i wycofania. Zależności plan_biegow, partie_fit, pomiary_biegu, zgoda, skrzynka. eb4498fd i 91757fcd, awaria 501f7660, GPX c2aea499. Kryterium to identyczne pozostałe dziewięć wpisów, brak półzapisu, kontrola starych kart, brak udostępnienia po korekcie i odtworzenie po restarcie. Próby i ograniczenia w TEA_SPILL.md i TEST_RESULTS.md. Zrzuty tea-historia.jpg, tea-dwa.jpg i tea-gpx.jpg w widoki. Nadal W trakcie. Następne ryzyko to pomylenie id zewnętrznego z id wpisu wersji planu. Patrz NEXT_TASKS.md.
- WORLD-START • P1 IMPLEMENTED dla pierwszej podstawy zegara. Zmiana d9e2d3da. 14/14 oraz pełna regresja. Odbiór Chrome niezaliczony. WORLD-706 nadal otwarte. Zależność od gotowości renderera i FPS, dwa ślady w PERFORMANCE_REPORT.md. Następnie osobno zmierzyć czas oczekiwania na znacznik WebGL, bez zmiany limitu.
- ST-01/02/03 • P2 ponowna próba cyklu, listy i wizyty. Brak zmiany reguł. Bez deklaracji pełnego odbioru 12 tygodni i wyjątków.

JOURNAL-PAIR • APP-005 • P1 IMPLEMENTED • b219bbf83e28ec875d963a1289c6971f0ff9d657. Po cofnięciu decyzji pokaż pierwotny dystans, bieżącą korektę i status wycofania. Zależności dziennik, platforma, panel, zdarzenia korekty. Testy obu ról, restart, konflikt, 2 mutacje, Chrome i pełny zestaw opisane w TEST_RESULTS.md. Zrzut widoki/tea-porownanie.jpg. Dotyczy wyłącznie obecnych źródeł kontrolnych. Nadal brak odtwarzania dowolnego archiwum zewnętrznego. Następne kroki w NEXT_TASKS.md.

Fable Fix • 2d3b5e695c73b8b3f67ea52863b6333bbfcf0876 • P0 Pages osobno 19646d4c, test Linux CI zaliczony, oczekuje wspólnego kandydata. P1 zgodność przypięć, P2 APP-005 kadencja biegowa FIT oraz P3 odczyt raportu i zamknięcie spisu kont sprawdzone w zakresie [dowodów](FABLE_FIX.md). P4 WORLD-706 diagnostyka wdrożona, przyczyna otwarta. Dalej identyfikatory wielu aktywności dostawcy i test izolacji korekt. Bez awansu wymagań.

APP-005 • P1 • 27025352e2deaca9ddb41bed6adccdb2f54ca938 • implementacja częściowa. Nazwa, czas całkowity i opcjonalny czas ruchu, kontrola rewizji przed COMMIT, historia, odczyt trenera. Próba dwóch ID na poziomie dziennika. Trwała rekonstrukcja wielu zewnętrznych ID nadal otwarta. [Odbiór korekt i Fable Fix](FABLE_FIX.md)

Android • [0.11-local](ANDROID_RC_11.md) • 8365ede9fb97c5b86a22bf6793e05306f425bba1 • dwie zgodne kompilacje offline, 26 zasobów, certyfikat jak w 0.10, 8/8 testów, Chrome na assets. Instalacja, aktualizacja i trwałość na Samsungu wymagają telefonu. Convergence RC1 bez potwierdzonego SHA.

[P0 • Samsung 13](ANDROID_P0.md) • BLOCKED od 0.11, kod 8365ede9. Zgłoszenie właściciela powtórzone. Statyczny odbiór pliku nie ustala przyczyny. Brak ADB i wyniku Package Managera. Wydania wstrzymane. Testy Android 10/10 z syntetycznym filtrem kodów.

P0 Samsung • ADB 1.0.41 / Platform-Tools 37.0.3 z kanału stabilnego. Odczyt USB na żądanie właściciela, 13/13 testów lokalnych. Bez połączenia z telefonem. Następny krok w ANDROID_P0.md.

P0 Samsung • wariant Wi-Fi w ANDROID_P0.md. 17/17 testów lokalnych (symulowane parowanie, odmowa i wybór transportu). Wymagany wynik z rzeczywistego telefonu. Wydania nadal wstrzymane.

P0 • [Odczyt Samsunga](SAMSUNG_WERYFIKACJA.md) • pięć odmów −22 dla rozmiaru 0.11, dwie skorelowane z REJECT. Nie zmieniono kwalifikacji ani zabezpieczeń.


Android P0 • 7c11b52e71394790bdf1aa056a1e99ca6735127d • BLOCKED. Filtr decyzji i odrębne źródła RC przetestowane. Odbiór wymaga rozpoznania ostrzeżenia, kontroli podpisanego AAB i aktualizacji przez Play na Samsungu. [Kroki](PLAY_INTERNAL.md).
