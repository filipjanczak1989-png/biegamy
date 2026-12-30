# Alive IV • raport dla Dyrekcji i Astry Lokalnej

Wiesław rozwija Pocket II 75aa8276. Integracja z GIVE HIM A VOICE 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. 108 plików w core porównano bajt po bajcie z czystą dostawą Cloud III. Dane są syntetyczne. Testy automatyczne wykonano na Linuxie w Chromium. Nie przeprowadzono fizycznego odbioru Windows ani telefonu.

## Dlaczego Wiesław mógł nie ruszać ust

W Pocket II persona.mjs włączał Lite przy navigator.deviceMemory do 4, oszczędzaniu danych lub #lite. expression.mjs wtedy przerywał animację przed jej utworzeniem. Nie było też samodzielnego mrugania. Przy braku granic słów w trybie pełnym pozostawał krótki akcent na starcie zdania. Wartość pamięci przeglądarki jest zaokrąglona i może być niedostępna. Nie mamy odczytu komputera Filipa.

| Pamięć zgłoszona w próbie | Ograniczony ruch | Aktywne animacje ust przy starcie w Pocket II | Alive IV |
|---|---|---:|---|
| 4 GB | nie | 0 | 1 · Lite |
| 8 GB | nie | 1 | 1 · pełna |
| 4 lub 8 GB | tak | 0 | 0 · statyczna |

Zdarzenia Web Speech były tu symulowane. Logi before i contact_test zapisują ustawienie, liczbę animacji i potwierdzony start w widoku. W Alive IV otwórz „Głos i tempo”, aby odczytać przyczynę trybu. Lite ma rzadsze mrugnięcia i uproszczone ruchy ust. W pełnym trybie dochodzi krótkie przenoszenie spojrzenia, skupienie oraz reakcja na sygnał żartu. Ograniczenie ruchu w systemie wymusza tryb statyczny również po zmianie ustawienia w trakcie sesji. STOP przerywa aktywne animacje, odwołuje oczekiwanie na następne mrugnięcie i ignoruje spóźnione zdarzenia.

## Lektor i kontakt

Sterownik Cloud III przejął także odczyt pisanych odpowiedzi i test lektora. Na ekranie dostępne są trzy sposoby rozmowy, komunikaty o braku lokalnego głosu, wstrzymaniu, zajętym mikrofonie i aktywnym wyciszeniu. Test pokazuje czas do startu oraz czas całego odczytu. Przełączanie portretu nie zmienia głosu, ustawień ani historii.

Przy lokalnym polskim eSpeak NG na Linuxie zarejestrowano po cztery zdarzenia start i end dla próby oraz odpowiedzi pisanej łącznie. Przy start usta miały aktywną animację, po end żadnej. Wyjście ALSA null nie odtwarzało dźwięku fizycznie. Polish+Adam w eSpeak NG jest innym głosem niż Microsoft Adam. Granice słów, pauzy, wznowienie i spóźnione zdarzenia sprawdzono w symulacji. Bez granic słów sekwencja wewnątrz zdania jest szacowana. Dokładna synchronizacja fonemów wymaga danych przyszłego lektora. Port frame sprawdzono dla amplitudy, kształtu ust, obcego zdania, pauzy i końca. Dokumentacja w README.

Tempo domyślne wynosi 0,95×, wysokość 1×. Parametry można zmieniać bez wymiany lektora. Nie ma jeszcze odsłuchu porównawczego Microsoft Adam na komputerze Filipa. Naturalność głosu pozostaje do oceny.

## Wydajność

Jedna seria na wariant przy 360 × 800, DPR 2, zgłoszone 4 GB i limicie starej generacji V8 96 MiB. To nie jest limit całego telefonu. Każda seria obejmuje 8 sekund oczekiwania, cztery uruchomienia rzeczywistej syntezy z przerwami w oknie około 23 sekund i 12 przeładowań. CPU to suma czasu procesów Chromium podzielona przez czas rzeczywisty, 100% odpowiada jednemu rdzeniowi. Pomiary całego drzewa zawierają też koszty przeglądarki i automatyzacji. RSS sumuje również współdzielone strony. Nie interpretować jako prywatnej pamięci aplikacji.

| Wariant | CPU oczekiwanie | CPU próby głosu | RSS po próbie | Sterta JS po 12 otwarciach |
|---|---:|---:|---:|---:|
| Pełny | 3,12% | 12,75% | 643,6 MiB | 2,40 MiB |
| Lite | 1,75% | 9,28% | 639,9 MiB | 2,40 MiB |
| Statyczny | 0,50% | 10,52% | 640,5 MiB | 2,35 MiB |

W osobnym przebiegu z czterokrotnym spowolnieniem CPU w DevTools obciążenie już w spoczynku wyniosło 78–80% jednego rdzenia, podczas prób 85–89%. To pomiar razem z narzutem emulacji. W czasie czterech prób zadania wątku strony zajęły 2,79 s w pełnym, 1,65 s w Lite i 1,67 s w statycznym. Wszystkie odczyty zgłosiły start. Liczba dokumentów po przeładowaniach wyniosła 1, liczba obsługiwanych zdarzeń według JSEventListeners wyniosła 71. Pojedyncze serie nie dowodzą przewagi Lite nad statycznym. Skrypty perf_iv.py, normal.log (SLOW=1), performance.log (SLOW=4).

W ciągu 30 minut wirtualnego oczekiwania zarejestrowano 335 mrugnięć w pełnym, 156 w Lite i zero w statycznym. Liczba węzłów i nasłuchów w każdym wariancie pozostała stała. Test ujawnił zaległe animacje po szybkim przesunięciu zegara. Po zmianie STOP anuluje wszystkie animacje portretu. Dodatkowe 120 s po STOP bez nowych ruchów w trzech wariantach. W osobnej próbie 100 pytań na prawdziwym pokoju z symulowanym odczytem historia zatrzymała się na 30 parach. Po 30. i 100. turze sterta zajmowała 3,43 i 3,48 MiB. Brak dowodu na zmęczenie wzroku lub jego brak. Potrzebny odbiór z człowiekiem.

## Regresja

- 109/109 testów dostawy Cloud III w modułach tryby, sterownik, lacze, lab, dusza i most Sports Brain. W4-01 sprawdzono także widocznym przyciskiem cofnięcia zgody w gotowej paczce. Odpowiedź nie została pokazana, następna tura działała bez odświeżenia.
- Po utracie pierwszego STOP powtórzenie poprzedziło następne żądanie stanu. Potwierdzenia urządzenia nie zasymulowano.
- 24 kontrole rozmowy, ustawień, pamięci i STOP w 320 × 568, 360 × 800 i 1366 × 584 przy 100% oraz 200% tekstu bazowego. Brak przepełnienia w poziomie, STOP w całości. Brak wykrytych naruszeń w czterech skanach axe zwykłych i trzech w ustawieniach głosu. Profil M12 przybliża rozdzielczość i dotyk. Testy nie zastępują fizycznego TalkBack i NVDA.
- Galeria zawiera 11 zrzutów. Zdarzenia urządzeń w niej są symulowane. Testy w paczce wymagają Python Playwright, Chromium, zmiennej LAB z adresem instancji, AXE_JS ze ścieżką do axe-core oraz dla pomiarów psutil. Dla próby natywnej potrzebny jest lokalny Speech Dispatcher.
- Archiwum Node.js 24.12.0 Windows x64 z nodejs.org zweryfikowano według SHASUMS256.txt. SHA-256 node.exe wynosi 2ffe3acc0458fdde999f50d11809bbe7c9b7ef204dcf17094e325d26ace101d8. Serwer pakietu uruchomiono w Node.js 24.12.0 na Linuxie.

## One 1.4.6 • oddzielny odbiór

Sprawdzono gałąź codex/claudius-stabilizacja-133, SHA 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Dane Director. Node.js 24.12.0. Pliki produktu pozostały bez zmian. 46/46 testów kalendarza, planu offline, szkiców, sesji, sieci i trenera. Testy przeglądarkowe wykazały dodatkowe problemy.

1. **Błąd daty po północy u obu ról.** Testowy zegar procesu i przeglądarki przesunięto z 31 grudnia 2026, 23.59.15 na 1 stycznia 2027, 00.00.15 w Warszawie. Po ośmiu sekundach i zdarzeniu focus oba widoki wciąż oznaczały 31 grudnia jako dziś. Następny i poprzedni tydzień odświeżyły oznaczenie na 1 stycznia bez F5. Dowód w one/year.log i parach zrzutów. Propozycja dla integratora — po zmianie dnia w Europe/Warsaw i po powrocie do karty pobierać datę wraz z bieżącym zakresem tylko dla aktywnej sesji. Zachować wybrany dzień, pozycję i formularz. Nie przeładowywać całej strony.
2. **Kalendarz zawodniczki wymaga ponownego „Więcej”.** Trening → Więcej → Kalendarz wraca do skrótu. Element ds-miesiac istnieje z display:none. pierwsze.mjs w uproscPlan nadaje mu data-plan=pelny, a design3/pierwsze.css ukrywa go w pf-skrot. Po drugim „Więcej” można wybrać miesiąc. Dla trenera i zawodniczki oba miesiące grudzień i styczeń wyświetliły po 31 dni bez F5. Zalecenie — zachować rozwinięcie i przenieść fokus do wybranego kalendarza.
3. **Sesja.** Testy serwerowe potwierdzają wygaśnięcie wraz z sesją nadrzędną i zamknięcie otwartych stron po wylogowaniu. Po dodatkowym skoku zegara laboratorium o ponad dziewięć dni poprzednie kalendarze zniknęły. Trener zobaczył wprowadzenie, a zawodniczka ekran pierwszego wejścia. To nie potwierdza pełnego wylogowania. Do wyjaśnienia, dlaczego powracająca osoba trafia do zakładania profilu.
4. **Szkic i synchronizacja.** Po przeładowaniu odzyskano 7,31 km i 43 min. Po odłączeniu sieci równocześnie były widoczne komunikaty „Zapis poczeka” i „Brak automatycznej wysyłki”. Zniknęły po ponownym połączeniu. Szkic pozostał. Proponowany wspólny tekst dla ręcznego zapisu brzmi „Brak sieci. Szkic jest na urządzeniu. Po odzyskaniu połączenia sprawdź dziennik i wybierz Zapisz”. Nie testowano tu faktycznego zapisu offline na serwer.

W katalogu one znajdują się skrypty prób przeznaczone wyłącznie do izolowanego laboratorium. year.py zakłada osobną instancję uruchomioną z importem clock.mjs, lokalny plik sterujący zegarem w /tmp i log startowy studioivclock.log. Nie używać z produkcją.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
