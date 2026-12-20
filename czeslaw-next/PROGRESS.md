# Postęp

- Do d09f9d18 dostępne są wcześniejsze moduły Next, Studio z przysiadami i raport lokalny Coach. Patrz WERYFIKACJA.md oraz katalogi modułów.
- Runda 6. Zmierzono prawdziwe MultiPose i SinglePose na generowanych klatkach. Profil oszczędny i pomiar inferencji są dostępne przez lokalny serwer profil/serwer.cjs. Limitów Studio nie zmieniono. Następny etap to logika zawodów i pozostałe moduły produktu.

Race. Własne odcinki i formaty, regulamin, ręczne okrążenia, zdarzenia i zapis w pamięci. Przed podłączeniem rzeczywistych danych potrzebna weryfikacja przebiegu przekroczenia linii mety.

Body i Breath. Logika zestawów, prowadzenie serii, rozdzielone źródła wyników. Oryginały 641, 639 i animacje z wcześniejszych gałęzi zachowane jako nowe lokalne zasoby offline. Integracja UI w kolejnym etapie.

Brain. Sesyjny adapter Core z lokalną wiedzą, symulacją i wycofaniem zgody. Nie ma połączenia z dostawcą ani rzeczywistą historią.

Coach. Widoki danych na ośmiu tygodniach syntetycznych. Adapter zgód 634 z pamięci. Osobna projekcja publicznego wyniku wydarzenia.

Robot. Symulacja XYZ z rzutowaniem na canvas. Trajektoria powrotu unosi chwytak nad tacką, bo pierwotna powodowała symulowaną kolizję.

Produkt. Wejście czeslaw-next.html zbudowane lokalnie i sprawdzone w Chromium. Moduły pod produkt. Zrzuty głównych trybów w produkt/widoki. Tryb z kamerą wymaga serwera z wagami. Bezpośrednie otwarcie z pliku nie używa kamery. Następny etap Android, potem audyt.

Android. Projekt aplikacji w android, bez APK. Wygenerowano i sprawdzono sam skrypt silnika w Node. Brak kompilacji i testów telefonu.

Produkt i ekosystem. Dodano powtórkę ostatnich 300 próbek, podgląd odznak katalogu akcji, ekran oczekiwania OBS i test Chromium do powtórzenia. Stop nie gratuluje przerwanej serii i nie utrzymuje osobnego timera powrotu. Stan rozpoznania pochodzi z pomiaru, nie z treści wskazówki.

Audyt wykrył konflikt bundlera ze skanerem oraz dwa problemy międzyczasów. Poprawiono build i Race w izolacji. Przygotowano instrukcję przed RC1.

Audyt lokalny zakończony bez kwalifikacji produkcyjnej. Pełny przebieg 5103 zaliczone i jedno pominięcie, osobny przebieg Next 226/226. Test Chromium offline rozszerzony o pustą sesję po Escape i blokadę sieci. Dalsze prace według macierzy RC1.

Na czystym 943f8e97 potwierdzono ponownie 5103 zaliczone, 0 porażek i 1 pominięcie. Ustalono licencje dwóch wariantów wag i koszt części do makiety w [robotyka/MAKIETA.md](robotyka/MAKIETA.md). Stan przed RC1, brak zgody na wydanie.

Dodano automatyczną prezentację 17 rozdziałów, Smart Mirror 1080 × 1920 i 2160 × 3840, ręczną obsługę i opcjonalną nakładkę Vision. Wspólne wejście zachowuje działanie offline. Studio wieloekranowe ma pięć ról, jeden kanał mowy, lokalny serwer i testy utraty połączenia. Obejrzano 27 zrzutów. Gotowa instrukcja instalacji na dwóch monitorach i pakowanie wersji przenośnej.

Po 29326638 porównano trzy rzeczywiste modele w sześciu konfiguracjach. Dołączono manifest 23 plików. Produkt korzysta tylko z 13, sprawdzanych przed startem i udostępnianych lokalnie. Worker produktu nie ma dostępu do CDN. Próbę Motion na rysunku opisuje [laboratorium](lab/README.md).

0.2 Alpha. Dodano lokalne sprawdzenie interfejsów, porządek w nawigacji, aktywny przycisk przerwania głosu, nieregularne mruganie i reakcję na granice słów. Smart Mirror pokazuje stabilność kadru i utratę punktów bez zmiany licznika. Kolejne prace w NEXT_TASKS.md.

Run i Replay. Dostępnych 11 planów próbnych, start po wyborze przykładu, pauza, okrążenia, utrata obu sygnałów, zakończenie i powtórka ostatnich 300 kroków. W drugim przebiegu poprawiono skalę wykresu po obejrzeniu zrzutu.

Próbny kontrakt BiegaMy.run v1 w integracja/kontrakt.mjs. Dwie odrębne perspektywy sesji. Historia, plan, agregat trenera i progi odznak pochodzą z lokalnego symulatora. Publikacja wyłączona.

Poprawiono format pamięci podręcznej laboratorium. Wagi bin, task i onnx zapisywane lokalnie jako gzip. SHA-256 sprawdzane na oryginalnej treści po rozpakowaniu. Starszy format nadal czytelny.

Robot. Kontrola odcinków toru przed podaniem, zamrożenie obu ramion po awarii, zachowanie pierwszej przyczyny zatrzymania, widoczny ładunek. Odebranie przedmiotu w czasie powrotu nie odtwarza go na tacy.

Race i Ultra. Szybsza druga połowa, odczyt wybranego okrążenia, minuty przypomnień i unieważnianie akceptacji po zmianie. Naprawiono zagubioną minutę przed symulowanym postojem.

Android. Walidator odtworzenia odrzuca niespójny stan, ślad GPS w agregatach i zmienione międzyczasy. Po błędzie otwarcia silnik odłącza poprzedni kanał. Próba w Node potwierdziła wznowienie w pauzie. Brak APK i kwalifikacji terenowej.

Punkt przekazania 0.2 Alpha. Regresja 5142 zaliczone, 0 błędów i 1 pominięty. Dla tej wersji nadal nie ma decyzji wydawniczej, kwalifikacji Vision ani odbioru Androida. Wznowienie według NEXT_TASKS.md.

## 0.3 Alpha

Baza 70aaca41. [Galeria i uwagi](WIDOKI.md), [ścieżka ChromeOS](CHROMEOS.md), [próby obciążenia](lab/PROBY.md). Sprawdzono zamknięty przebieg pojedynczej sesji i jednorazowe potwierdzenie wyniku syntetycznego. Brak trwałego zapisu. Trzy warianty lustra, poprawiony panel robota, diagnostyka kadru i ograniczenie częstotliwości. Profil Vision nadal bez automatycznych powtórzeń.

Biblioteka. 40 ruchów w Studio i Body, w tym 18 wcześniejszych ilustracji i 22 nowe demonstracje rysowane. Podsumowanie, licznik i czas korzystają ze wspólnej sesji. Zestawy minutowe mają ustalone czasy pracy i nie uruchamiają kamery.

## Alive i głos po bibliotece

150 tekstów w 15 sytuacjach, nieregularne spojrzenia i osobny odsłuch w laboratorium. Pierwszy test ujawnił 8 zamiast 10 różnych powitań. Po rozdzieleniu kolejki odsłuchu i recepcji pełny przebieg Chromium zakończył się poprawnie. Pomiar lokalnej syntezy opisuje GLOS.md.

## Odporność sesji i Ultra

Po 39be1446. Zwykła ścieżka w Race obsługuje własny limit lub dystans. W strategii można zmienić symulowany przebieg od połowy dystansu. Wybrany procent zwiększa czas na kilometr w próbie, pozostawia strategię bez zmian. Utrata GPS wyłącza prognozę. Odtwarzanie zapisu sprawdza kształt każdego wpisu. Po luce GPS odrzucone jest drugie okrążenie w tej samej sekundzie co pomiar. Symulacja nie korzysta z telefonu ani rzeczywistych danych.

Po 48cc5abd. Pierwszy test po przerwie stracił proces Chromium i pozostawił działający proces pomiarowy bez odpowiedzi. Zakończono tylko ten test. Łącze odrzuca zaległe żądania przy zerwaniu. Zapisano dwa nowe przebiegi w lab/PROBY.md. Paczki Studio-ChromeOS-Linux-48cc5abd.zip i Studio-Windows-48cc5abd.zip z tym samym HTML przeszły próby rozpakowania i lokalnego serwera na Windows. Aktualizacja laboratorium nie zmienia aplikacji.
