# Real Athlete • odbiór Windows

Skrót **BiegaMy Centrum** → **Uruchom Real Athlete** otwiera poprawki Astry. **Uruchom RC2** zachowuje nominację. Są to osobne katalogi, bazy i profile Chrome. Nie przenoszą między sobą wpisów. Nie wpisuj informacji osobistych. Wybierz rolę na liście Kontekst. Po wylogowaniu zamknij okno aplikacji i ponów uruchomienie.

- Oryginał a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da. Testy z zewnątrz uruchomiły kod tego drzewa z tymczasowymi bazami i syntetycznymi kontami. Logowanie w próbie wieloetapowej odbywa się przez testową sesję usługi. Kod z Centrum używa formularza.
- Poprawki 3b90f72d9741fa2834be507c5e201a9394cc826c na codex/astra-one-rc2. Oprócz poprawek z poprzedniego odbioru zawierają obsługę równoległych kart i bufor formaterów dat.
- Środowisko Windows, Node 24.12.0, Chrome headless. [Kontrolki 24 widoków](ekrany.json) zebrane w Chrome na nominacji. Spis dotyczy zastanego stanu, nie wszystkich możliwych formularzy warunkowych. Zrzuty przedstawiają nominację i syntetyczne dane.

## Macierz odbioru

„Działa od początku do końca” dotyczy wyłącznie opisanej operacji. Po restarcie zamknięto i ponownie otwarto usługę i SQLite w procesie testu. Odświeżenie następuje w nowej sesji. Nie testowano przerwania zasilania.

| Rola i funkcja | Stan | Zakres i brakujące dowody |
|---|---|---|
| Konto i profil | Działa częściowo | Zmiana nazwy zachowana po restarcie. Zakładania konta i odzyskiwania hasła nie przeprowadzono w Chrome. |
| Plan trenera → zawodnik | Działa od początku do końca | Próba zamiany identycznych dni zwraca komunikat. Szkic mobilności, zatwierdzenie, zamiana dni, ponowne zatwierdzenie i odczyt przez zawodnika także po restarcie. |
| Edycja kalendarza przez zawodnika | Niedostępne | Osadzony Kalendarz ma tylko odczyt. Trener może zmienić plan w Planowaniu. |
| Czesław i [mobilność](mobilnosc.png) | Działa od początku do końca | Ręczne pauza i wznowienie, dwie serie, 16 potwierdzeń, wynik po restarcie. Bez rozpoznawania ciała. |
| [FIT](fit.png) | Działa od początku do końca | Plan zadany przez API trenera, syntetyczny plik, 13 okrążeń, 8/8 etapów. Anulowanie pozostawia pusty dziennik. Po potwierdzeniu i restarcie jeden wpis 12 km. |
| [GPX](gpx.png) | Działa częściowo | Ręczny wybór etapu, 1/8, po restarcie segment oznaczony jako szacunek. Nie powstał samodzielny bieg w dzienniku. |
| Odczucia, odpowiedź, analiza, rekordy | Działa częściowo | Otwierają się Historia i Analiza serii. Oddzielne testy usług. Brak ręcznego odbioru nowych rekordów i całej rozmowy przy korekcie biegu. |
| Cel tygodniowy | Działa od początku do końca | 42,2 km zapisane i odczytane jako 42200 m po restarcie. |
| [Jedzenie](tydzien.png) | Działa od początku do końca | Posiłek 350 kcal, otwarcie tygodnia i odczyt posiłku po restarcie. Poza zakresem edycja przepisów. |
| [Mój dzień](Mój%20dzień.png), odznaki, wyzwania, starty i Miasto Dobra | Działa częściowo | Otwarcie modułów. Brak pełnego odbioru naliczeń w UI. |
| Wiadomości | Działa częściowo | Wysłanie gotowego zdania, odczyt u trenera, odpowiedź i powrót do rozmowy po restarcie. Brak dowodu doręczenia każdej odpowiedzi i wolnego tekstu. |
| Społeczność i pojedynki | Działa częściowo | Otwierają się ekrany. Brak pełnej próby postów i pojedynku dwóch osób w Chrome. |
| Trener, podopieczni, szablony, zgody i [raport](Raport%20sezonu.png) | Działa częściowo | Gotowa relacja. Dostępne kopiowanie tygodnia i raport. Bez pełnej kwalifikacji zaproszeń, biblioteki i zmian zakresów w UI. |
| [Recepcja](studio.png), klient, karnet i sesja | Działa od początku do końca | Rezerwacja w istniejącym terminie, wejście, start bez stanowiska, zakończenie, raport, saldo 4 → 3 i zgodność całego stanu studia po restarcie. |
| Zajęcia i grafik | Działa częściowo | Utworzono własny wzór. Rezerwacja dotyczy istniejącego terminu. Nowy cykl, wyjątki i kolejka wymagają osobnego odbioru UI. |
| Intervals.icu | Symulacja | Lokalny odpowiednik serwisu i testy kontraktu. Bez rzeczywistego konta i transferu danych z urządzenia. |
| GPS, kamera, Bluetooth | Niedostępne | Brak fizycznej próby. Ekran Next w tym laboratorium blokuje kamerę i mikrofon. Symulacja parowania nie kwalifikuje BLE. |
| Czesław Next, Podcast, oprowadzanie, World | Działa częściowo | Sprawdzone wejścia do paneli i obecność ramek Next i World. Bez odsłuchu, OBS, pełnej trasy oraz pomiarów sprzętowych. |
| Kanał zmian w dwóch kartach | Błąd | Na kodzie bazowym karty tej samej sesji kończą sobie oczekiwanie. Poprawka w Real Athlete. |
| Duża historia zegarka | Błąd | Przekroczenie limitu w pierwszej próbie. Poprawka i wyniki poniżej. |

## Odtwarzanie

W katalogu gałęzi Astry. Kopia nominacji leży obok, w rc2-a6ebcaa7. Node i Chrome muszą mieć dostęp do uruchomienia swoich procesów. Na tym komputerze próby Chrome wykonano w kontekście właściciela Windows.

```powershell
node one/przygotuj.mjs
node one/convergence/real-athlete.mjs --rc2
node one/convergence/real-athlete.mjs --rc2 --pliki
node one/convergence/real-athlete.mjs
node one/convergence/real-athlete.mjs --pliki
node --test --test-concurrency=1 one/kanal-karty.test.mjs one/kanal.test.mjs one/dziennik.test.mjs
node --test --test-name-pattern="duża historia" one/convergence-intervals.test.mjs
node --test --test-concurrency=1 --test-reporter=tap one/kanal*.test.mjs one/dziennik.test.mjs one/archiwum-terminow.test.mjs one/convergence-studio.test.mjs one/convergence-cel.test.mjs one/serwer.test.mjs one/convergence-live.test.mjs one/convergence-intervals.test.mjs one/convergence-wizyty.test.mjs one/odczucia.test.mjs one/wizyty.test.mjs one/coach.test.mjs one/zywienie.test.mjs one/heritage-spolecznosc.test.mjs one/heritage-akcje.test.mjs one/heritage-medale.test.mjs one/glos.test.mjs one/pomiar-biegu.test.mjs one/odznaki.test.mjs one/convergence-fit.test.mjs one/klub.test.mjs one/stanowiska.test.mjs one/wyniki-world.test.mjs
```

## Wydajność i nieudane próby

- Serwer zastępował kanał obserwacji drugiej karty tej samej sesji. Odpowiedź false wywoływała kolejne zapytanie natychmiast. W próbie 400 ms odtworzono 38 żądań. Po zmianie 2, po jednym na kartę. W końcowym zestawie powiadomienie o cofnięciu zgody dotarło do obu po 18 ms, maksymalne opóźnienie pętli wyniosło 23,5 ms. W pojedynczych wcześniejszych pomiarach maksimum wyniosło 42 ms przed i 87 ms po zmianie. Wyniki są zależne od obciążenia. To nie jest pomiar czasu doręczania wiadomości. W widok.mjs nadal działa osobne odświeżanie skrzynki co 5 s.
- Nowy klient rozdziela obserwatorów losowym identyfikatorem. Nie jest on poświadczeniem. Każda sesja ma do czterech kanałów. Piąta karta ponawia po 3 s, zachowuje kontrolę uprawnień. Stary klient bez identyfikatora zachowuje kontrakt pojedynczego kanału.
- Pierwszy zestaw 144/145. Lokalny Intervals.icu, 2500 biegów i 500 innych aktywności, import 35,6 s, oczekiwanie drugiego użytkownika 3765 ms przy limicie 1500 ms. Po ograniczeniu konstrukcji formaterów tylko w dzienniku 1992 ms, nadal błąd. Wspólne formatowanie w adapterze i dzienniku przechowuje maksymalnie 32 formatery stref, bez danych zawodników. Ponowna próba 607 ms. Zestaw końcowy 7,5 s importu, maksymalny czas oczekiwania 705 ms, odczyt Heritage 2084 ms. To inny poziom obciążenia niż pierwszy pomiar. Nie ustalono przyczyny wszystkich dawnych opóźnień.
- W pierwszej próbie Chrome zamiana dwóch dni odpoczynku nie utworzyła szkicu. Test sprawdza teraz odmowę, tworzy mobilność, dopiero potem zamienia dni. Druga nieudana próba czekała na powtórzenie tylko 12 sekund przy 10 sekundach przerwy i 5 sekundach pokazu. Zmieniono czas oczekiwania testu, zachowując wszystkie etapy ćwiczenia i potwierdzenia.
- Zestaw końcowy 3b90f72d na Windows obejmuje **163/163**, 0 pominiętych, 239,75 s. Kontrola 27 składników bez błędów. To wybrane testy One, poza pełną regresją projektu. Wcześniejsze dwa błędy fsync hostingu na Windows pozostają otwarte. Nie powtarzano testów hostingu, których kodu nie zmieniano.
- Do właściciela Heritage i trenera • w Historii po zatwierdzeniu FIT sprawdzić wiersz z 12 000 m na szerokości 1280 px. Łamanie cyfr utrudnia odczyt, patrz [zrzut](fit.png). Bez zmiany wartości w bazie. Do właściciela Convergence • odtworzyć próbę dużej historii powyższą komendą i porównać limity w docelowym środowisku. Dla prowadzącego testy sprzętu • fizyczne źródła, głos i kamera pozostają otwarte.

## Centrum

Testy Chrome przeszły na nominacji (24 widoki, zapis z restartem i pliki) i na 3b90f72d (dodatkowo próba A25/A30/A26). Wstępny test obu przycisków Centrum dał 6/7. Test przekazał do Centrum nieodpowiedni klucz opcji i próbował uruchomić RC2 dwa razy, co zatrzymała blokada. Po poprawce testu 7/7. Odtworzenie na gałęzi codex/delivery-rc2 przy zamkniętych kopiach aplikacji.

```powershell
node --test --test-concurrency=1 one/delivery/centrum.test.mjs one/delivery/rc2.test.mjs
```

Katalogi one/.odbior/astra-rc2 i one/.odbior/rc2-a6ebcaa7 muszą pozostać czyste na wskazanych wersjach. Dalsze zmiany aplikacji prowadzić w kolejnym worktree. Stary skrót zachowano w pakiecie nowego Centrum. Nie używać wyników do kwalifikacji Androida.
