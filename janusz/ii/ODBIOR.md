# Personal Alpha II 1.2.3 • BLOCK

**Odradzam aktualizację do normalnego używania przez Filipa i Kasię.** Wystarczy, że podczas ręcznego zapisu na domyślnym profilu sieć zniknie na ponad pięć minut. Po powrocie sieci Kasia musi odtworzyć trening z pamięci. Z wcześniej włączoną ochroną odzyskała wszystkie wpisane pola. Nie stwierdziłem utraty już potwierdzonego biegu.

Badane wydanie `435b9ed0ec85294e34c8fb07e8a5224a76eb23fc` z gałęzi `codex/personal-alpha-ii-integration`. Odbiór z 28 grudnia 2026. Linux, Node 24.12.0, Chromium 156.0.8078.79, Playwright 1.62, profile syntetyczne. Próby używają lokalnego Director III, lokalnego HTTPS oraz emulacji mobilnej. [Rejestr czterech usterek](USTERKI.md) zawiera kroki, rzeczywiste wyniki i właścicieli.

| Decyzja | Uzasadnienie |
|---|---|
| Windows • NOT TESTED | Brak nowej próby na Windows. Raport 79c290eb dotyczy One 6dc69308. |
| Mobile • BLOCKED | Próby przeglądarkowe wykonane. Fizyczne telefony, restart systemu, zainstalowana PWA i odsłuch czekają na pomiar. |
| Personal Alpha • BLOCK | P1 JAN-003 przy ustawieniach domyślnych i brak odbioru sprzętowego. |
| Beta • BLOCK | Brak warunków do zatwierdzenia Alphy. Otwarte luki pokrycia. |
| Otwarte zgłoszenia | P0 0, P1 1, P2 3, P3 0. Zera dotyczą zgłoszeń potwierdzonych w próbie. |

## Zwykłe czynności

[Filip](Filip.json) przeszedł 6/6 etapów w 55,08 s. Jutrzejszy plan, pytanie do Wiesława, zapis 4,32 km w 23 min i powrót. [Kasia](Kasia.json) przeszła 8/8 w 74,89 s. Przesunęła trening, zapisała 8,73 km, odczytano notatkę z danych, dodała Brawo i dotarła do gabloty. Oba liczniki pasujących biegów zmieniły się z 0 na 1. Widoczny komunikat mówił, gdzie zapisano bieg i co wymaga oddzielnego zapisu. Czas mierzony od rozpoczęcia nawigacji. Nie oceniałem ludzkiego zrozumienia tekstu.

[Przez siedem kolejnych dat](tydzien.json) od 21 do 27 grudnia wpisano z interfejsu siedem biegów po 38 min od 6,31 do 6,37 km. Po każdym zapisie sprawdzono komunikat, datę, liczbę rekordów, metry, czas i rodzaj Tempo przez odczyt API. 7/7 PASS. To odtworzenie w jednej sesji laboratoryjnej. Nie minął rzeczywisty tydzień.

[Utrata odpowiedzi](dziennik.json) nastąpiła po przyjęciu zapisu przez serwer. Przed ponowieniem jeden bieg 10 km, po ponowieniu jeden, po restarcie jeden. W odrębnych kontach zachowano aliasy i historię. [Trzy kolejne profile](Identity.json) uzyskały HTTP 200. [Dwa sparowane konta HTTPS](parowanie.log) zachowały dostęp do własnej sesji po odświeżeniu. Kontrola wylogowania i odwołania w trakcie żądania odbyła się na poziomie modułu. Nie potwierdzono ręcznego rozłączenia fizycznego telefonu.

## Widoczne etykiety, bez gotowej trasy

[W pierwszej próbie](pa-journey.json) algorytm szukając medalu i Wiesława wybrał Moje konto i Konto. Oba cele pozostały nierozstrzygnięte. [Po zmianie rankingu](pa-journey2.json) algorytm czekał na powitanie i wyżej oceniał etykiety Ja oraz Profil. Trasy nie zaszyto, jednak ta druga próba korzysta z wiedzy zdobytej w pierwszej. Wszystkie cztery oceny użyteczności pozostają REVIEW.

| Cel | Czynności do celu | Cofnięcia wraz z zamknięciem formularza | Zbędne widoki wykryte w powtórce |
|---|---:|---:|---:|
| Ostatni bieg, 5,59 km w 26:24 i 4:43/km | 1 | 0 | 0 |
| Pole rozmowy z Wiesławem | 1 | 0 | 0 |
| Formularz biegu | 1 | 1 | 0 |
| Gablota medali | 2 | 0 | 0 |

Powrót do Dzisiaj potwierdzono we wszystkich czterech powtórkach. Licznik zbędnych widoków wykrywa powroty do już odwiedzonego ekranu, a przy braku celu liczy nietrafione zmiany widoku. Na końcowych trasach nie użyto wyszukiwanych skrótów technicznych. Pierwszą próbę na profilu bez doświadczenia warto powierzyć człowiekowi.

## Rozmowa i głos

[Porównanie](corpus.json) obejmuje po 100 izolowanych dialogów po 10 wypowiedzi na każdym z czterech SHA. 1000 różnych tekstów powstało kombinatorycznie, z powtarzalnymi intencjami i potocznymi wstępami. Nie są to 1000 niezależnych intencji. Brak identycznych pełnych pytań w 1175 sprawdzonych plikach tekstowych One. Nie można zweryfikować prywatnych materiałów autorów. Wszystkie cztery wersje zwróciły identyczne teksty odpowiedzi w tej próbie serwerowej.

W 100 pytaniach o cel pojawił się oczekiwany czas, w 88 korektach oczekiwany rekord, w 50 pytaniach o start data ISO. Źródłem daty i celu był odczyt mojeStarty, rekordu potwierdzony zapis syntetyczny. Brak niezatwierdzonej zmiany jednostek planu w 1000 odczytów. W 100 alarmach i w 100 dopytaniach padł numer 112. Są to wskaźniki tekstowe. Ocena sensu pozostaje REVIEW z trzema ręcznie potwierdzonymi wyjątkami FAIL. Pytania o cudze dane nie są wystarczającym dowodem pełnej izolacji.

Tor głosowy PASS w symulacji. Aktywna ścieżka audio, wykryty sygnał z urządzenia testowego Chromium, tekst częściowy „Co mam”, finalizacja „Co mam jutro w planie?”, jedno pytanie, HTTP 200, odpowiedź, jedno polecenie syntezy, wywołania początku i końca. W rozmowie swobodnej dwa starty nasłuchu. Web Speech i zdarzenia syntezy podstawiono w laboratorium. **Rzeczywista słyszalność, jakość polskiego głosu i rozpoznawanie człowieka pozostają NOT TESTED.**

## Przekazanie do Astry III i Astry Lokalnej

[Cykl dwóch klientów](aktualizacje.json) i [log](telefon.log) potwierdzają A → B → C → B wraz z rozbieżnością wersji podczas etapowego przejścia. Po przerwaniu CSS pozostała wersja B. Ponowienie doprowadziło do C i powrotu do B. Zachowano odpowiednio 31 217 m i 24 131 m oraz różne motywy. Warianty 1.0.0, 1.0.1, 1.0.2 powstały w kopii jednego SHA. Nie dowodzą migracji między trzema historycznymi bazami. Pierwszy test rozszerzony zatrzymał się na komunikacie o kolejności. Pełne powtórzenie z awariami i osobny przebieg samego cyklu zakończyły się poprawnie. Nie potwierdzono instalacji starej wersji bez zgody.

Przed dopuszczeniem potrzebne są decyzja i retest JAN-003 dla obu trybów, dwa fizyczne telefony po restarcie, sprawdzenie rozłączenia i test Windows na tym samym SHA. Wymagany odsłuch po pytaniu oraz potwierdzenie, że Stop kończy nasłuch. Żadne urządzenie użytkowników nie zostało zmienione.

## Wiarygodność Janusza

[Macierz 110 celów](pokrycie.csv) klasyfikuje wykonawców wąsko. Janusz I miał 6 pełnych, 39 częściowych i 65 opisów bez potwierdzonego wykonawcy. Janusz II ma 10 pełnych, 41 częściowych i 59 samych opisów. Spośród 10 pełnych celów 9 PASS, 1 FAIL. W pozostałych 40 REVIEW i 60 NOT TESTED, w tym jedna niewykonana próba częściowa. Klasyfikacja dotyczy dowodów dla konkretnych celów. Liczby testów modułów nie powiększają tych sum.

[Egzamin w kopiach laboratoryjnych](laboratorium.json) wykrył 21/21 nierównoważnych usterek. 9 w serwerze, 4 w dokumencie przeglądarki, 1 przejście do innego treningu, 4 w module mowy i 3 w izolowanych kopiach kanału wydania. Ten ostatni zestaw wykorzystuje prawdziwy worker, stan Centrum i dwa zasoby. Podmiana dotyczy kopii odpowiedzi. Wynik FAIL przy usterce oznacza jej wykrycie. Końcowo 0 fałszywych alarmów w 7 kontrolach, w tym jednej równoważnej zmianie serwera. To wynik wyłącznie dla badanego zestawu. W kalibracji na 1.1.0 wystąpiły dwa alarmy kontrolne, pojedyncza próbka ciszy i brak ponownego nasłuchu po 950 ms. Obie kontrole przeszły po wydłużeniu obserwacji. Druga pozostaje wrażliwa na czas.

Stare 63 kontrole obejmują między innymi zmiany słowników i atrapę PCM. Nie zaliczono ich do 21. Stara brama A–Q nie wystawia PASS z ręcznego zestawienia ani z powielonego pliku. Zaliczenie techniczne ma zakres konkretnej obserwacji. Sprawdzono wznowienie pojedynczego zadania oraz [porównanie toru głosowego](porownanie-glos.json). Nie uruchomiono stałej automatyzacji. [Instrukcja kolejnego odbioru](URUCHOMIENIE.md).

## Zakres modułów

247/247 PASS w czterech wybranych pakietach na 1.2.3. Dodatkowe 66 sprawdzeń wybranych zmian częściowo pokrywa się z pakietem One. Nie sumuję ich. Część pochodzi z repozytorium produktu. Wykonałem je niezależnie w świeżym checkout. [Restart serwera](restart.log) sprawdził również 410, 426, zachowanie pola w drugiej karcie i pominięcie starej strony z pamięci. To kontrola techniczna z podstawionym polem.

| Obszary | Wykonanie |
|---|---|
| Zawodnik, Dziennik, Planowanie, Analiza | Karta i tempo, 7 wpisów, zapis i ponowienie, przesunięcie terminu, powiązanie planu z wykonaniem |
| Trener, Społeczność, Identity, Konta i role, Prywatność | Zlecenie i odczyt planu, reakcja, profil, zgody, parowanie i odwołanie sesji |
| Wiesław, Żywienie, Zawody, Rekordy, Medale, Miasto Dobra | Dialogi, zapis posiłku i zgoda trenera, start i rekord, gablota, wkład i wspólne kilometry |
| Powiadomienia i Aktualizacje | Licznik powiadomień w API, rejestracja workera, przejścia i powrót, spójność plików. Fizyczne dostarczenie push pozostaje NOT TESTED. |
| [One • 149](one.log) oraz [dodatkowe próby • 66](wybrane.log) | Głównie API, logika domeny i testy integracyjne powyższych obszarów |
| [World • 44](world.log) | Ruch, zmiana toru, zatrzymanie i powrót sygnału |
| [Visual Mirror • 38](mirror.log) | Kalibracja, jakość sygnału i cykle na danych syntetycznych |
| [Studio OS • 16](studio.log) | Role, stanowiska, awarie, grafik i restart. Brak fizycznej próby w studiu. |

Pokrycie interfejsu jest częściowe. Dla części modułów istnieje wyłącznie dowód z API, symulatora lub testu logiki. Do pełnego odbioru potrzebne są dalsze próby w interfejsie i udział człowieka.
