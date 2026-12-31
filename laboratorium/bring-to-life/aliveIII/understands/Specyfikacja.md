# One That Understands You · Alive VI

**Odbiór laboratoryjny.** Projekt rozdziela trzy scenariusze. Zawodnik widzi istniejący plan i aktywny alarm 112 z RC XXXIV. Piotr obsługuje fikcyjną kolejkę spraw. Alive VI to osobny profil symulatora Cloud III. Przejście między nimi nie stanowi logowania. Nie wymieniają danych o osobach. Zgłoszenie prośby w makiecie nie wysyła jej do żadnego trenera. Osobny scenariusz rozmowy uruchamia się przez Start.cmd → Alive VI → Otwórz symulator. Nie utożsamiać go z rozmową osoby z pierwszego scenariusza.

Baza wizualna Alive V 0036afe84bc10af3d76e7ddb16ad4678be3ac100. Moduły Cloud III 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. Sprawdzono 108 plików core i zgodność geometrii portretu O z V. Nie zmieniano wspólnego One. Działa tylko symulator, bez dźwięku, mikrofonu, usług zewnętrznych i Haiku. Używać jednej karty. Nie weryfikowano naprawy ryzyk wielokartowych przy wywołaniu modelu z poprzedniego odbioru.

## Decyzje dla Klaudiusza I

**Krytyczne, RC XXXIV.** Wicedyrektor wykazał, że przy aktywnym alarmie 112 w 150/150 prób można było zapisać nowy plan. W 50/50 pozostał wcześniejszy. W dwóch scenariuszach nowy wpis dotarł do próbnego pośrednika. To wyniki badania produktu przez Wicedyrektora, nie pomiar naszego interfejsu. Odbiór eksportu pozostaje otwarty. Samo ukrycie przycisku nie wystarczy.

Proponowany kontrakt prezentacji wymaga decyzji właścicieli produktu. Nie klasyfikować objawów w widoku. Oddzielić zapis planu, możliwość wykonania, zgodę na publikację, wysyłkę do pośrednika i potwierdzenie urządzenia. Każdy odczyt wiązać z właścicielem, klubem, rolą, wersją planu i aktualną sesją.

| Sygnał z uprawnionego źródła | Widok właściciela | Ograniczenia |
|---|---|---|
| Aktywna blokada 112 | Komunikat ochronny przed planem. Wpisy w tygodniu widoczne jako wstrzymane. Odprawa i rozmowa bez wskazówek treningowych | Brak startu, publikacji i automatycznego eksportu w projekcie. Serwer musi ponownie sprawdzić warunek tuż przed wykonaniem, także przy ponowieniu |
| Brak świeżego stanu lub utrata sieci | Brak potwierdzenia. Zachować ostatni komunikat ochronny tylko w nadal uprawnionym kontekście | Nie zakładać ustania blokady. Nie ponawiać wysyłki automatycznie po zmianie wersji lub relacji |
| Wysłano wcześniej | Pokaż czas, plan i ostatni potwierdzony etap. Ostrzeż, że wpis może nadal być na urządzeniu | Odpowiedź pośrednika nie potwierdza stanu zegarka. Nie kasować cudzych wpisów |
| Pomyłka | Wybór powodu, osobne potwierdzenie, oczekiwanie na odpowiedź. Przerwanie pozostawia ochronę | Tylko sterownik kończy alarm. Usunięcie rozmowy, F5, upływ czasu i zmiana trenera nie świadczą o gotowości |
| Wyjaśnienie potwierdzone lub zapis wygasł | Ponowne sprawdzenie planu. Poprzedni trening nie startuje automatycznie | Ewentualna publikacja wymaga aktualnego uprawnienia, wersji i osobnej decyzji. Widok nie wystawia zgody medycznej |
| Sygnał z formularza lub poziom dolegliwości | Pokazać komunikat właściwy dla danego źródła i odbiorcy | Nie zamieniać samodzielnie sygnału w alarm 112 ani ujawniać prywatnej rozmowy |

**Granica prywatności.** Nie wysyłać do klienta trenera tekstu czatu, alarmu, powodu blokady, identyfikatora wyjaśnienia ani sygnału, z którego można wprost odczytać prywatne zdarzenie. Sprawdzać podstawę i aktualny zakres przy każdym odczycie. Informację o niemożności publikacji zwracać neutralnie. Oddzielna prośba o ocenę pokazuje osobę, klub i pełny tekst przed decyzją. Formularz udostępniony świadomie jest osobnym źródłem. Bez aktualnej zgody nie przekazywać treści do kolejki, powiadomień, raportu ani eksportu. Nowy trener nie dziedziczy wiadomości poprzednika.

## Kolejka i warsztat

Sortowanie demonstracyjne według rodzaju sprawy, dalej według identyfikatora. Najpierw świadomie udostępniony kontakt, następnie konflikty dnia i wersji oraz prośby o ocenę, dalej wpisy historyczne, relacje, klasyfikacja i niepotwierdzone zapisy. To porządek pracy, bez diagnozowania. Na ekranie otwierana jest pierwsza sprawa wybranego zbioru. Licznik pilnych obejmuje całą uprawnioną grupę. Przejrzenie sprawy usuwa ją z bieżącej kolejki. Nie jest wysłaniem wiadomości ani publikacją.

- **XXVIII** · 7 lipca wykonanie, 10 lipca zgoda, 11 lipca wpis. Przed zapisem pokazać daty, aktualnego odbiorcę, faktyczny zakres pól i rezygnację. Domyślna prywatność wymaga egzekwowania na serwerze. Przy braku kontraktu nie obiecywać prywatnego zapisu. Po 401 ukryć dane i wymagać ponownego logowania. Po 403 usunąć niedostępne sprawy, także z historii nawigacji.
- **XXIX** · raport grupowy nie powinien blokować zgłoszenia. Przy braku potwierdzenia najpierw sprawdzić wynik operacji i wersję. Ponowić wyłącznie w ramach tego samego identyfikatora. Po odtworzeniu kopii ponownie uzgodnić cofnięcia zgód.
- **XXX–XXXI** · szkic dostępny tylko w pamięci bieżącego widoku. Symulowane potwierdzenie tożsamości przywraca go do przeglądu, bez publikacji. Inna osoba, zmiana kontekstu lub F5 usuwa treść. W produkcie klucz odzyskania musi objąć konto, rolę, klub, zawodnika i wersję. Przed zmianą telefonu lub trybem wspólnym wymienić niezapisane szkice i kopie offline. Nie zapisywać danych wrażliwych w przeglądarce bez zatwierdzonego kontraktu. W makiecie sessionStorage służy wyłącznie fikcyjnym filtrom i stanom.
- **XXXII** · trzy pomiary wymagają wyjaśnienia w klasyfikacji. Nie usuwać oryginałów z dziennika, nie przeliczać odznak ani wkładu sponsora w UX.
- **XXXIII** · wolne od trenera i własne 5 km pokazać razem. Zachować obu autorów. Dwie zgodne jednostki tego samego dnia nie są automatycznie konfliktem. 409 wymaga porównania wersji i odrębnej decyzji. Nie przypisywać jednego wyniku dwukrotnie.
- **XXXIV** · obowiązuje d69a467a99d8efbf7ca5117725813ccddc0b5fd7. Zespołowi integracji pozostaje test wyścigu alarmu i eksportu, alarmu po eksporcie, wygaśnięcia, obu kanałów bólu i zmiany trenera w prawdziwym One.

## Cloud III · Alive VI

Sterownik rozmowaGlosowa, obiegi zgód i pamięci pozostały w core. visual.mjs obserwuje wyłącznie cykl istniejącej atrapy Cloud III. Początek ruchu po naStart, wygaszenie po zakończeniu, błędzie, STOP, przerwaniu i ukryciu. Rytm szacowany według czasu atrapy i interpunkcji. Mniej zmian spojrzenia przy długiej odpowiedzi i ciszy. Po przerwaniu jedno krótkie skinienie tylko w pełnym trybie. Lite ogranicza klatki. Tryb statyczny i preferencja systemowa mają pierwszeństwo. Zachowano O i porównanie A.

W próbie resolve po dwóch potwierdzeniach sterownik zwrócił „Dobrze, wracamy do planu.”. Warstwa prezentacji zastępuje ten wstęp neutralnym statusem i zostawia dalsze ostrzeżenie. To rozwiązanie przejściowe dla tego brzmienia. Cloud III powinien dostarczyć oddzielnie status wyjaśnienia i komunikat ochronny, bez sugestii wznowienia. Zachować niezależny STOP i brak samoczynnego uruchomienia po powrocie. Przeniesienie ruchu na realnego lektora wymaga osobnego odbioru zdarzeń i urządzeń.

## Wyniki

| Obszar | Rezultat |
|---|---|
| Chromium 1366 × 584 oraz 360 × 800, tekst 100 i 200% | Cztery przejścia zakończone. Brak poziomego przewijania w sprawdzonych widokach. Przy 100% osiem pełnych spraw na komputerze i cztery na telefonie. Przy 200% trzeba przewinąć do listy, pierwsza sprawa dostępna skrótem przed filtrami |
| 50 / 100 / 500 | 7 / 13 / 63 pilnych w zestawach syntetycznych. Filtr, druga strona i pozycja 480 px wróciły po powrocie i F5 w czterech wariantach. To rozmiar danych interfejsu, nie 500 równoległych sesji ani przyznanie dostępu do całego klubu |
| Bezpieczeństwo | Ochrona po F5, dwa kroki wyjaśnienia, STOP, odcięcie sieci, brak przywrócenia szkicu offline i po zmianie konta, niedostępność po zmianie trenera. Zdarzenia freeze/resume wysłano programowo, ponieważ próba CDP nie wywołała ich w tym środowisku |
| Dłuższy odczyt | 32, 34 i 34 różne wysokości ust w trzech kolejnych oknach po 38 próbek. Pomiar geometrii, nie zgodności z dźwiękiem |
| 100 tur pisanych bez odczytu | Telefon Lite, spowolnienie CPU ×4, limit starej generacji V8 96 MiB. Sterta JS 2,16 → 2,28 MiB, 71 nasłuchiwaczy, maksymalnie 30 par historii. Odczyt po pisaniu sprawdzono osobno |
| Czuwanie | 30 wirtualnych minut na tryb, następnie 2 minuty po STOP. Liczba węzłów i nasłuchiwaczy stabilna. Tryb statyczny bez animacji |
| Dostępność | Axe nie wykryło naruszeń na Dzisiaj, kolejce, konflikcie i ekranie początkowym rozmowy w 1366 × 584 przy 100%. Brak testu fizycznego czytnika i oceny zmęczenia przez człowieka |

Próby uruchamiać na osobnych bazach LOCALAPPDATA, osobno dla każdego CASE z wartości 1366-1, 1366-2, 360-1 i 360-2. LAB to adres serwera bez końcowego ukośnika, AXE_JS to ścieżka do axe.min.js. Python Playwright, Chromium, accept.py, safety.py i long.py. Dla session_iv.py ustaw LAB na adres z /rozmowa.html. Zrzuty z accept.py i safety.py składa gallery.py. Logi w dowody. Brak fizycznego Windows, Samsunga, mikrofonu, odsłuchu i rzeczywistego uśpienia. Wcześniejsza obserwacja Filipa dotyczy poprzedniego demonstratora.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
