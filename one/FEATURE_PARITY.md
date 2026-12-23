# Macierz ścieżek

Wynik „część” odnosi się do wskazanego wycinka lokalnego. Brak równoważności całego przepływu. Każda ścieżka wymaga porównania dotychczasowych i nowych danych po sukcesie, odmowie i zdarzeniu granicznym.

| ID | Próba pozytywna | Odmowa lub awaria | Granica | Dowód |
|---|---|---|---|---|
| A | konto, profil, cel, plan, trening, odznaka i publikacja | brak zgody publicznej | ponowienie zapisu | pozostaje |
| B | zaproszenie, akceptacja, plan, raport i korekta | cofnięcie zgody | dwie wersje planu | część, platforma i serwer |
| C | trener, lista, analiza, plan, komunikat i raport | obcy podopieczny | brak tętna | część, proba.mjs |
| D | rezerwacja, wejście, powitanie, trening i wyjście | brak miejsc | powtórzenie wejścia | część, wizyty.test.mjs, odbior-restart.mjs, proba.mjs i [raport](widoki/ix-wizyta.jpg). Brak wyboru stanowiska i powitania |
| E | wybór, pokaz, kalibracja, seria, przerwa, podsumowanie | odmowa kamery | dwie osoby | osobna Alpha Next |
| F | bieg, pomiar, utrata, odzyskanie i synchronizacja | brak zgody | restart usługi | odbiór urządzenia |
| G | postać, trasa, źródło, gra, wynik, historia | fałszywe źródło | utrata ruchu | część, granica punktów i testy World |
| H | regulamin, dołączenie, kwalifikacja, wynik, odznaka i zamknięcie | symulacja | zamknięcie w chwili zapisu | część, testy starej akcji i migawki |
| I | studio, pracownicy, stanowiska, klient i raport | obca lokalizacja | zmiana pakietu | część, trzy gotowe organizacje |
| J | przerwanie, odzyskanie i zakończenie | uszkodzenie zapisu | powtórzony komunikat | część, próba migracji i konflikt zapisu |

Dodatkowe kontrole One obejmują rejestrację, dzień, plan, posiłek, zapis, synchronizację, odznakę, cel, wyzwanie, akcję, publikację, kontakt z trenerem, Czesława, lustro, GPS, arenę, oba tryby wirtualne, odzyskiwanie, aktualizację i wycofanie. Fizyczne testy, instalacja aktualizacji, integracje i pełne ścieżki są otwarte. Inwentaryzacja utrzymuje odwołania do dawnych testów w INDEKS.md.

Druga iteracja. Ścieżka B ma próbę cofnięcia zgody z aktywnym widokiem. Ścieżki F i G mają dodatkowe testy samego dziennika. Brak pełnego E2E i trwałości po restarcie.

Uzupełnienie J. Restart i odwołanie decyzji w próbnym imporcie przeszły przez lokalne HTTP i SQLite. Korekty dystansu są osobno w pamięci. Przerwanie sesji treningowej i pełna synchronizacja wciąż wymagają próby.

Weekend • porównanie 479ce502 z e14b0f48. APP-001, APP-008 i BIZ-002 przeszły z demonstratora do pracy w toku. Zestawienie [przed i po](WEEKEND_REPORT.md) zachowuje otwarte pozostałe funkcje, w tym pełną zgodność reguł odznak i wydarzeń. Sam odczyt katalogu nie oznacza poprawnego wykonania każdego warunku.

Alpha X • B i C częściowo. Zawodnik po serii może ocenić trening i opcjonalnie pokazać notatkę trenerowi tej serii. Cofnięcie udostępnienia unieważnia widok trenera. Oceny dotyczą serii mobilności. Inne rodzaje treningów nadal wymagają przeniesienia.

D • samoobsługa w Moich wizytach. Klient zajmuje lub zwalnia miejsce do momentu meldunku. Recepcja potwierdza wejście, rozpoczyna i kończy sesję. Grafik obejmuje dwa terminy testowe. Pozostają wybór urządzenia, powitanie i cykliczność.

B i C • bilans serii mobilności w widoku Historia i Analiza serii. Zawodnik przegląda kolejne strony po 30 wpisów. Trener widzi szczegóły bieżących zleceń oraz osobny raport sezonowy. Odróżniamy liczbę kroków od zapisu i nie zaliczamy mobilności jako kilometrów. Brak pełnego dziennika biegów i obciążeń.

Podgląd biegów • użycie oryginalnej reguły domknij-plan bez aktualizacji statusu i bez zapisu powiązania. Serwer przyjmuje zaufany odczyt kalendarza, a Chrome w próbie otrzymuje syntetyczny kalendarz tylko w osobnej instancji z kodem. Obsługa niepełna.

## Alpha XI • B i C

Trener z aktywnym przypisaniem zatwierdza bieg w Analizie serii. Zawodnik widzi go w Historii i w bieżącym tygodniu Mojego dnia. Dystans planu jest w metrach, interfejs pokazuje kilometry. Datowane biegi zastępują ogólną propozycję biegu w tym widoku, mobilność pozostaje. Wskazówka korzysta z istniejącego BM_JEDZENIE_PALIWO. Import pozostaje podglądem przez domknij-plan. Nie zamyka planu ani nie nalicza wyniku. Nie podłączono jeszcze generatora, pełnego kalendarza i samodzielnego APK.

B • w Moim dniu liczba nieprzeczytanych zmian prowadzi do Historii. Potwierdzenie konkretnej wersji nie usuwa nowszego powiadomienia. Testy obejmują zmianę trenera i restart. Brak wiadomości push i zapisu w zewnętrznych usługach.

B • po 2637a940 oryginalny kalendarz przyjmuje datowane dystanse. Sprawdzono stronę 34 wersji w Chrome oraz odczyt 61 rewizji w teście. Nowa korekta unieważnia stary kursor. Przy wielu jednostkach mobilność pozostaje w planie i zachowuje stan ukończenia.

Jedzenie • ten sam bilans posiłków w lokalnym klubie i samodzielnym APK 0.6. Siedem polskich dat kończy się datą otwartego dziennika. Energia obejmuje tylko zapisane wpisy, makro wyłącznie etykiety, bez szacowania braków. Wynik obliczany z dziennika przy każdym wywołaniu. Brak bazy przepisów i celów żywieniowych.

G • [Meta World](widoki/xi-meta.jpg). Chrome przez przyciski i suwak przeszedł całą pętlę w czasie rzeczywistym, ominął przeszkody, zebrał 16 obręczy i 4 bramki. Zapis 660 pkt, ponowna gra do 26 m, zapis 10 pkt i dwa wpisy wirtualne w historii. Bez testu fizycznej bieżni i bez restartu w trakcie tej trasy.

B i C • po a2d298f8. Trener anuluje otwarte potwierdzenie, następnie odwołuje konkretny bieg. Zawodnik widzi pozycję osobno bez przycisku przywrócenia. Trener przywraca bieg i widzi obie decyzje w historii. Dostęp przez Analizę serii. Próba Chrome --biegi oraz testy HTTP i restartu. Nadal brak pełnego obiegu z generatora.

B, C • Alpha XII. W Analizie serii wybierz Kopiuj kilka biegów. Zaznacz do 31 aktywnych jednostek i do 12 przypisanych osób, ustaw przesunięcie do 366 dni w obie strony. Sprawdź daty przed zatwierdzeniem. Identyczny termin, typ i dystans u odbiorcy powodują odmowę całej operacji. Ostatnią kopię ze źródła można cofnąć do pierwszej kolejnej zmiany u odbiorcy. To dopisuje odwołania. Rewizje zachowują daty i metry. Kopia nie przenosi historii innych osób. Edycja pojedynczego biegu działa przez Zmień bieg. Brak pełnego generatora i przywracania dowolnego historycznego bloku.

Żywienie • APP-008 i APP-009 w toku. Własne produkty z etykiet, przepis ze składników ważonych przed przygotowaniem, wyszukiwanie przez oryginalny js/przepisy-szukaj.mjs i przeniesienie do formularza porcji. Zapis porcji przechowuje skład, bez nazwy produktu. Brak edycji pozycji katalogu i biblioteki sieciowej. Cel kcal obowiązuje od dnia ustawienia do zmiany albo wyłączenia. Dni bez wpisu pozostają nieznane.

APP-005 • historia i analiza korzystają z jednego raportu planu biegów. Klucz bieg-id pochodzi z bieżącej relacji trenera. Powiązanie wyliczane po każdym odczycie z trwałych wersji planu i importu przez oryginalną regułę domknij-plan. Procent to stosunek metrów wykonanych do zaplanowanych, jedno miejsce po przecinku. Bez nadpisywania logów i bez utrwalania statusu done. Nie dotyczy gry.

D • wizyta poranna. Klient rezerwuje, recepcja potwierdza wejście i start. Zawodnik w Moich wizytach wybiera Ćwicz z Czesławem. Wskazówki z biblioteki Next, po 8 potwierdzeń na ćwiczenie. Przerwa i powrót nie pobierają wejścia. Po zamknięciu recepcja widzi czas, zawodnik również swoje potwierdzenia. Dziennik ruchów oddzielony od odznak i realizacji planu. Brak automatycznej detekcji. Po zamknięciu przez recepcję stary ekran wykrywa zmianę przy kolejnej operacji.

Alpha XII • INN-01. Właściciel → Podcast Studio → Otwórz okno OBS → zatwierdź kwestię i zgodę próbną → emisja → cofnięcie. Osobne okno wyświetla wybraną planszę bez formularza realizatora. Tylko fikcyjny scenariusz.

Coach • Wycofanie ostatniej kopii pokazuje wszystkie zmieniane plany, daty i zakres. Identyfikacja odbiorców wymaga aktualnej roli i relacji. Próba --biegi i terminy.test.mjs.

APP-009 • cele białka, tłuszczu i węglowodanów od polskiej daty zapisu. Suma w gramach obejmuje wyłącznie dni z celem i etykietą dla każdego wpisu. Każda porcja zaokrąglana do 0,1 g. Wpisy bez składu zachowują energię. Korekta przepisu zmienia katalog przy zachowaniu identyfikatora oraz danych spożytej porcji. Testy SQLite i IndexedDB w Chrome.

APP-005 • Analiza serii pokazuje [raport okresowy](widoki/xiv-rok.jpg) dla bieżącego planu obu ról. Polski dzień, tydzień od poniedziałku, miesiąc lub rok. Plan jest sumą wszystkich zaplanowanych metrów. Procent to 100 razy suma dopasowanych metrów wykonanych przez sumę odpowiadających im metrów planu, zaokrąglony do 0,1 punktu procentowego. Brak przypisania wyłącza parę z ilorazu. Ten wskaźnik nie mierzy frekwencji. Eksport próbny JSON ponownie pobiera uprawniony widok i sprawdza jego zgodność. Nie zawiera danych identyfikacyjnych.

## APP-004 • plan dystansowy

Trener wpisuje do 12 etapów biegu, w każdym od 1 do 100 powtórzeń. Suma w metrach to długość razy liczba powtórzeń plus długość truchtu razy liczba przerw. Przerw jest o jedną mniej niż powtórzeń. Tempo docelowe w sekundach na kilometr jest opcjonalne. Podgląd pokazuje minuty i sekundy na kilometr. Zmiana samego tempa tworzy nową wersję. Stare plany nie dostają domyślnych odcinków. Etapy czasowe, automatyczny pomiar wykonania każdej części i wdrożenie poza lokalną bazą pozostają otwarte.

Podcast Studio • realizator może przerwać emisję podczas oczekiwania na odpowiedź. Akcja zostaje w dzienniku scenariusza. Dziennik nie jest potwierdzeniem odtworzenia.

## Plan mieszany

Etap określa metry albo sekundy. Opcjonalne przerwy to trucht w metrach, trucht na czas lub postój na czas. Liczba przerw jest o jeden mniejsza od liczby powtórzeń. Tempo w sekundach na km określa cel, nie służy wyliczaniu brakującej odległości. Przykład 3000 m + 6 × 1000 m z pięcioma przerwami po 120 s + 2000 m daje 11 km i dodatkowe 600 s. Raport dodaje obie wielkości oddzielnie. W starszej kolumnie NOT NULL zapisuje się sumę części metrycznych, przy ich braku 0. Kontrakt odczytu zwraca wtedy null na podstawie zapisanych etapów. Stary klient nie rozumie nowych etapów. Do cofnięcia użyć poprzedniej kopii testowej z osobną bazą, nie podłączać starego kodu do nowej bazy.

Iron Engine • B i C obejmują wersje mieszanych etapów, cele Z1–Z5 i kadencję oraz pobranie raportu za wybrany sezon. Brak przypisania wykonanych odcinków po samym dystansie. D obejmuje wybór jednego z pięciu stanowisk ręcznych w ramach wizyty. J obejmuje zmianę zasobów aplikacji przy zachowaniu IndexedDB i konflikt dwóch połączeń SQLite. Zmiana tygodnia w Jedzeniu odróżnia sumę wpisów od porównania tylko dni z celem. Żaden z tych wycinków nie zamyka ścieżki A–J w całości.

## Iron Engine • dowody dla scenariuszy odbiorowych

Kod 4cefeef5, dodatkowe asercje 7e505e6b. Nazwy plików dotyczą katalogu one. Opcje Chrome podaje się do node one/proba.mjs. Test usługi nie zastępuje testu przeglądarki. Poniżej zakres dowodów i pozostałe luki.

| E2E | Obserwacja lub brak dowodu |
|---|---|
|01|odbior-restart.mjs sprawdza istniejące konta i wersje planu. Brakuje ścieżki nowej rejestracji.|
|02|--biegi sprawdza ręczny wybór etapu, korektę i odczyt przez trenera. Odczucia dotyczą dokładnie tej wersji zlecenia. Brak automatycznego importu etapów.|
|03|--biegi sprawdza konflikt wersji. Do odbioru aktualizacja otwartej karty zawodnika.|
|04|korekta-importu.test.mjs i restart obejmują powtórzenie importu syntetycznego.|
|05|plan-importu.test.mjs sprawdza dopasowanie po korekcie. Nie potwierdza dopasowania poszczególnych odcinków.|
|06|zywienie.test.mjs odczytuje siedem dni przez usługę. Do przejścia pełny tydzień ręcznie.|
|07|odbior-restart.mjs porównuje pierwotną porcję po zmianie przepisu i ponownym otwarciu bazy.|
|08–09|wizyty.test.mjs obejmuje ostatnie miejsce i kolejność oczekujących. Chrome --wizyta --kolejka sprawdza rezygnację i awans bez obciążenia karnetu. Osobno stanowiska.test.mjs sprawdza zajęcie maszyny.|
|10–12|--wizyta i odbior-restart.mjs sprawdzają wejście, saldo i przypisanie po restarcie. To odrębne próby.|
|13|karty.test.mjs i kanal.test.mjs sprawdzają unieważnienie. --podcast dotyczy drugiego okna realizatora.|
|14|platforma.test.mjs i restart sprawdzają granice organizacji syntetycznych.|
|15–16|glos.test.mjs i --podcast obejmują Stop i opóźnienie. Brak oceny słuchowej.|
|17|odcinek.test.mjs sprawdza zmianę kolejności, zapis emisji, odmowę po restarcie. Nie potwierdza nagrania.|
|18|--wizyta obejmuje ręczny trening. Pełny odbiór Mirror na ekranie pozostaje otwarty.|
|19|--meta sprawdza 800 m i historię po następnym starcie. Jedna z prób zatrzymała się na 565 m.|
|20|Odróżniać pauzę, ręczny Stop i awarię procesu. Brak pełnego odbioru odtworzenia gry.|
|21|platforma.test.mjs rozdziela punkty i osiągnięcia. Brak pełnej próby z oryginalnym rozliczeniem wydarzenia.|
|22|--telefon sprawdza zmiany tygodnia w Chrome, zywienie.test.mjs przełom roku w SQLite.|
|23|platforma.test.mjs sprawdza odrzucenie publikacji na granicy ważności i stan obu ról po odmowie.|
|24|platforma.test.mjs sprawdza zmianę roli i odmowę dla starej sesji.|
|25|odbior-restart.mjs wymaga nowej autoryzacji i sprawdza zapis. Brak kwalifikacji procesu Android.|

Nie sumować tabeli jako 25 ukończonych ścieżek.

E2E-02 i E2E-07 • --biegi sprawdza ręczny odcinek, poprawkę, decyzję o udostępnieniu, odpowiedź trenera i powrót do widoku zawodnika. --telefon sprawdza również świadome przeliczenie przepisu po zmianie etykiety, ponowne otwarcie i niezmienność porcji. Brak automatycznej identyfikacji wykonania z GPS i odbioru WebView na telefonie.

E2E-06/22 • 0ed58e5f2b3a353b7caa7712359c5f91d81adf23 sprawdza także cel w poprzednim tygodniu po powrocie zegara. Próba Chrome ze źródeł nie oznacza odbioru fizycznego.

APP-015 • 494f09a139207057347c09e56860fd03e88a073e • WWW, odczyt konkretnej odpowiedzi i stronicowanie historii działają w lokalnych usługach. Licznik odczytów trenera obejmuje wszystkie aktywne odpowiedzi. Starszy licznik rozmowy pozostaje ograniczony do ostatnich 30 zdań. Brakuje pełnej zgodności komunikatora, radia i powiadomień systemowych.

Christmas Legacy • B i C • 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba. Jednostkę można odszukać i ponownie zaplanować. Odczucia i odpowiedź dotyczą oryginalnej wersji z pomiarami. Cykl D obejmuje wybór dat i wyjątki na serwerze lokalnym. Zobacz REAL_WORKOUT.md, cykl.test.mjs i odbior-studia.mjs. Brak odbioru na urządzeniu, automatycznego rozliczenia FIT w dzienniku i synchronizacji produkcyjnej. APK 0.10 nie zawiera tych zmian.
