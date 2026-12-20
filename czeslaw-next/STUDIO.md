# BiegaMy Studio | jeden komputer, kilka ekranów

## Pokaz bez instalacji

W katalogu projektu otwórz **czeslaw-next.html** i wybierz **Zobacz prezentację**. Do pokazu nie potrzeba internetu ani kamery. Pokaz sam przechodzi przez 17 rozdziałów w około dwie minuty. **Dalej** przyspiesza pokaz. **Stop** lub Escape przywraca recepcję. Wyniki to przykłady, bez połączenia z kontami i bez przyznawania nagród.

Do samodzielnego treningu wybierz **Smart Mirror**, ruch i **Uruchom bez kamery**. Po pięciu sekundach pokazu przejdź do ćwiczenia. Strzałka w prawo dodaje jedno powtórzenie, strzałka w lewo przełącza pauzę. Pilot wysyłający MediaPlayPause i MediaStop korzysta z tych samych funkcji. Działanie konkretnego pilota trzeba potwierdzić. Głos można wybrać w zakładce Głos, jeśli system ma lokalny polski syntezator. W przeciwnym razie pozostają napisy.

## Dwa monitory i panel sterowania

W paczce ZIP najpierw wybierz **Wyodrębnij wszystkie**. Na komputerze z Node 24 możesz dwukrotnie kliknąć **Studio.cmd**. To uruchamia serwer tylko na tym komputerze, bez kamery. Przejdź do punktu 3. Jeżeli wolisz użyć polecenia, zacznij od punktu 1.

1. Na komputerze z Windows i Node 24 otwórz folder projektu. W pasku adresu Eksploratora wpisz `powershell` i zatwierdź.
2. Wpisz jedno polecenie i pozostaw okno otwarte.

```powershell
node .\czeslaw-next\strefy\serwer.mjs
```

3. W Windows naciśnij Win+P i wybierz **Rozszerz**. W Ustawieniach ekranu wybierz numer monitora lustra, orientację pionową i obsługiwaną rozdzielczość. Do odbioru użyj 1080 × 1920 lub 2160 × 3840. Dopasuj skalę Windows i powiększenie przeglądarki do faktycznego obszaru strony. Przed zakupem potwierdź możliwość pionowego montażu wybranego modelu oraz dostępność dwóch niezależnych wyjść obrazu.
4. W dwóch osobnych oknach przeglądarki otwórz http://127.0.0.1:8177/ekrany. Na monitorze recepcji wybierz **Reception**, na pionowym **Mirror**. W każdym wpisz jego własny kod z terminala. Win+Shift+strzałka przenosi okno na sąsiedni monitor. F11 włącza pełny ekran.
5. Otwórz **Control** jako trzecie okno na komputerze lub na dopuszczonym urządzeniu w sieci lokalnej. Przy dwóch monitorach ułóż Control i Reception obok siebie. Nie minimalizuj okien aktywnej sesji. Z panelu wybierz ćwiczenie albo spokojny oddech. Liczenie jest ręczne. Powtórzenie, pauza i Stop synchronizują się w obu kierunkach. Mirror jest jedynym ekranem z opcją mowy. Po zakończeniu ponownie wybierz głos.
6. Opcjonalnie otwórz **Robot** w osobnym oknie. W **OBS** użyj źródła przeglądarkowego i funkcji interakcji do parowania. Nie transmituj ekranu parowania ani terminala. Przezroczysta nakładka nie otrzymuje wyników zawodnika. Bez zatwierdzonego wydarzenia pozostaje w trybie oczekiwania.
7. Do nowej sesji najpierw naciśnij **Stop**. Aby zmienić urządzenie, w terminalu wpisz nazwę jego roli z zachowaniem wielkości liter. Nowy kod unieważnia stary dostęp. Przed zamknięciem serwera zatrzymaj sesję, sprawdź, czy podgląd wygasł, zamknij okna i naciśnij Ctrl+C.

## Chromebook i Linux

Na Chromebooku otwórz plik czeslaw-next.html z lokalnego dysku. W menu Więcej wybierz Diagnostyka. Informacja o WebGPU dotyczy obecności interfejsu. WebGL zgłasza wynik utworzenia próbnego kontekstu. Żaden z tych sygnałów nie włącza liczenia. Bez serwera dostępny jest tryb ręczny i animacje. Otwórz trzy różne ćwiczenia, sprawdź pełny ekran, pauzę i Stop, a następnie powtórz z odłączoną siecią. Nie przyjmuj, że 8 GB RAM gwarantuje wydajność.

Serwer bez dodatkowych pakietów można uruchomić z Node 24 również pod Linuksem przez `node czeslaw-next/strefy/serwer.mjs`. Domyślnie działa wyłącznie na pętli zwrotnej. Licznik GPU z Windows nie działa w tym wariancie. Przy osobnym komputerze do Vision podłącz do niego kamerę USB i ekran lustra. Koordynator oraz Mirror działają wtedy na tej samej maszynie. Chromebook może służyć jako Control przez skonfigurowane HTTPS. Zdalny podgląd wideo i zdalne przesyłanie punktów pozostają wyłączone. Mechanizm sieciowy nie udostępnia innych ról przez LAN.

To instrukcja prób. Dotąd sprawdzono Chromium pod Windows oraz kod z symulowanym środowiskiem ChromeOS. Nie sprawdzono rzeczywistego Chromebooka, Linuksa ani prywatnej sieci studia.

## Połączenia

```text
Windows, proces koordynatora na 127.0.0.1:8177
  |-- HDMI / DP 1 -> monitor recepcji, Reception
  |-- HDMI / DP 2 -> ekran pionowy, Mirror i jedyny kanał głosu
  |-- USB -> opcjonalna kamera wyłącznie w oknie Mirror
  |-- okna lokalne -> Control, symulator Robot, źródło OBS
  +-- opcjonalny prywatny adres HTTPS:8178 -> telefon Control
```

Komputer i monitor recepcyjny są już dostępne według założeń. Wariant makiety przewiduje główne ramię klasy RoArm-M2-S, mniejsze ramię gestów, kamerę USB, mikrofon i głośnik. To specyfikacja poglądowa. Mikrofon jest zablokowany. Adapter symulacji przyjmuje wyłącznie gesty i numery gniazd. Brak transmisji do serw i kontrolera. Niezależny fizyczny obwód zatrzymania awaryjnego wymaga osobnego projektu i odbioru. Przycisk ekranowy i sieć nie pełnią tej roli.

## Opcja telefonu dla administratora

Domyślnie serwer obsługuje wyłącznie ten komputer. Telefon wymaga przygotowanej prywatnej sieci studia, prywatnego adresu IPv4 komputera i ważnego, zaufanego przez telefon certyfikatu TLS z tym adresem IP. Po odrębnej decyzji o sieci ustaw w środowisku procesu BM_SIEC na konkretny lokalny adres, BM_CERT i BM_KLUCZ na ścieżki do istniejących plików PEM poza repozytorium. Nie wpisuj zawartości klucza. Uruchom tę samą komendę. Telefon otwiera wypisany adres HTTPS z portem 8178. Serwer przyjmie tam wyłącznie rolę Control. Nie wyłączaj weryfikacji certyfikatu. Nie przekierowuj portów, nie używaj tuneli publicznych. Bez odpowiedniej konfiguracji korzystaj z Control na komputerze. Nie zmieniano zapory, certyfikatów ani uprawnień.

## Dane i odporność

Koordynator przechowuje jedną anonimową sesję pokazową w pamięci. Silnik Body lub Breath odmierza czas na serwerze. Klient odpytuje serwer po odpowiedzi co 450 ms, bez równoległych operacji. Po błędzie usuwa widok i ponawia połączenie. Nie odtwarza niewysłanych powtórzeń. Po 4 sekundach nieobecności Mirror lub Control serwer kończy sesję i odrzuca spóźnione zdarzenia. To celowa utrata niedokończonej serii. Po restarcie serwera wymagane jest nowe parowanie. Kod jest jednorazowy, ma 5 minut ważności i 5 prób. Po 30 minutach bezczynności połączenia wymagany jest nowy kod. Uprawnienie dotyczy urządzenia, bez logowania osoby. Nie przekazuj panelu innej osobie bez unieważnienia poprzedniej roli.

Do serwera trafiają wyłącznie akcja, numer kolejny, wersja i numer sesji oraz dane uwierzytelniające urządzenie. Obraz i punkty pozostają w oknie Mirror. Przed pierwszym użyciem Vision na komputerze z internetem i curl wykonaj `node czeslaw-next/produkt/serwer.cjs --przygotuj`. Sprawdza i zapisuje lokalnie 13 plików, bez uruchamiania kamery. Po przygotowaniu można odłączyć internet. Dopiero po dopuszczeniu próby kamery dodaj do komendy serwera parametr `--vision`, użyj adresu z parametrem wag i wybierz podgląd na Mirror. Jeżeli plik jest niekompletny lub jego suma się nie zgadza, uruchom zwykły tryb bez kamery. Szkielet jest opcjonalny. Nie ma automatycznego naliczania. Do pojedynczego okna z podglądem użyj `node czeslaw-next/produkt/serwer.cjs --kamera`.

Control pokazuje obciążenie CPU i RAM komputera, pamięć procesu serwera oraz największy odczyt pojedynczego licznika silnika GPU z Windows. Pierwszy odczyt GPU może pojawić się po ponad 30 sekundach. Brak pomiaru nie oznacza zera. Nie jest to suma użycia GPU przez przeglądarkę.

## Galeria wersji pokazowej

- [Recepcja](produkt/widoki/start.jpg), [prezentacja Studio](produkt/widoki/studio.jpg), [ustawienia](produkt/widoki/panel.jpg), [diagnostyka](produkt/widoki/diagnostyka.jpg).
- [Vision](produkt/widoki/vision.jpg), [Body](produkt/widoki/body.jpg), [Oddech](produkt/widoki/oddech.jpg), [Lustro](produkt/widoki/lustro.jpg), [1080 × 1920](produkt/widoki/mirror-1080.jpg), [2160 × 3840](produkt/widoki/mirror-2160.jpg), [syntetyczny szkielet](produkt/widoki/mirror-symulacja.jpg).
- [Run](produkt/widoki/run.jpg), [Replay](produkt/widoki/replay.jpg), [Race](produkt/widoki/race.jpg), [Ultra](produkt/widoki/ultra.jpg), [Coach](produkt/widoki/coach.jpg).
- [Poranek](produkt/widoki/morning.jpg), [rozmowa](produkt/widoki/brain.jpg), [głos](produkt/widoki/glos.jpg), [robot](produkt/widoki/robot.jpg), [wyzwanie klubowe](produkt/widoki/klub.jpg), [Live](produkt/widoki/live.jpg).
- Widoki serwera pokazują [Reception](produkt/widoki/studio-Reception.jpg), [Mirror](produkt/widoki/studio-Mirror.jpg), [Control](produkt/widoki/studio-Control.jpg), [Robot](produkt/widoki/studio-Robot.jpg) oraz [OBS](produkt/widoki/studio-OBS.jpg).

## Bieg próbny

Wybierz Run i jeden z 11 planów. Sprawdź odcinki, a następnie wybierz Rozpocznij. Jedna sekunda symulacji przypada na jeden krok zegara, zwykle co 100 ms. Spowolnienie przeglądarki spowolni pokaz. Pozycja, tętno i nachylenie są przykładowe. Telefon i pulsometr pozostają odłączone.

Odznacz GPS lub Pulsometr, aby sprawdzić przerwę w odczycie. Odcinek dystansowy czeka na sygnał, czasowy biegnie dalej. Pauza zatrzymuje zegar obu rodzajów odcinków. Po zakończeniu biegu wybierz Odtwórz ostatnie próbki. W pamięci pozostaje do 300 ostatnich sekund do czasu opuszczenia podsumowania i powtórki. Odchylenie porównuje wygładzone tempo ze środkiem przedziału w danym kroku. Przez pierwsze sekundy po zmianie odcinka wynik obejmuje też poprzedni odcinek.

## Race i Ultra

Wybierz format, tempo w sekundach na kilometr i długość pętli. W sekcji **Strategia i przypomnienia** możesz ustawić szybszą drugą połowę. Wtedy pierwsza połowa jest o 5 s/km wolniejsza od podanego tempa, a druga o 5 s/km szybsza. Każde przypomnienie ma osobną minutę od startu. Zero je wyłącza. Sprawdź zasady zawodów i zaznacz zgodę na symulację po ostatniej zmianie parametrów.

**Rozegraj zawody** przyspiesza całą próbę. Rozwiń Międzyczasy i przesuń suwak do numeru okrążenia. Symulator interpoluje czas przekroczenia linii między próbkami. Po przerwie pomiaru może pokazać brak międzyczasu. Harmonogram nie stanowi porady żywieniowej. Przypomnienia pozostają niepotwierdzone. Informacja o przerwie nie włącza automatycznie pauzy.

## Robot

Wybierz przedmiot, rozłącz symulację, obejrzyj zatrzymaną pozycję i wybierz **Nowa próba**. Następnie poczekaj na podanie przedmiotu i wybierz **Odbierz**. Położenie ruchomych części i strefy mają jednostki ilustracyjne. Symulator pomija geometrię całych przegubów i otoczenie człowieka.

[Raport symulacji 48 h z rozwiniętymi międzyczasami](produkt/widoki/ultra-analiza.jpg)

## Próba uczestnika

Wybierz Studio, Przykład A, przysiad i Ćwicz bez kamery. Po odliczaniu potwierdź pięć ruchów. W podsumowaniu wybierz Zapisz wynik testowy. Wynik pozostaje w pamięci tylko do opuszczenia podsumowania. Przykład B zaczyna bez dostępu do poprzedniego wyniku. Nie podawaj danych prawdziwych osób.

Porównanie ekranów znajdziesz w [raporcie](WIDOKI.md).

## Zestawy na czas

W Studio rozwiń Program lub ruch. Zestawy minutowe mają gotowy przebieg. Wybierz Przejrzyj ruchy, aby zobaczyć [podgląd biblioteki](produkt/widoki/biblioteka.jpg), wersję łatwiejszą oraz ograniczenia. Zegar obejmuje pięć sekund pokazu na ruch, czterdzieści sekund ćwiczenia i rozdzielone pomiędzy ruchami przerwy. Pauza wydłuża czas pobytu na stanowisku. To przykłady do oceny przez trenera. Przy bólu przerwij ćwiczenie i powiadom trenera.
