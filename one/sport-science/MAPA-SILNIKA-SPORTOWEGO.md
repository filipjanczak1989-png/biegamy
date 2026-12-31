# Mapa silnika sportowego

Stan z 31.12.2026, One `8b58834c`. Plik generuje `odbior/generuj-sb8.mjs`: każdy wiersz „w One” ma sprawdzony plik obliczenia i ekran.

W One działa 20 z 30 pozycji. 7 są tylko w laboratorium, 1 czeka jako łatka. Dla przewyższeń okresu nie ma danych, a suma sezonu nie ma ekranu.

| Funkcja | Stan | Liczy | Dane | Ekran | Wiesław | Zgoda |
|---|---|---|---|---|---|---|
| Tempo, dystans i czas biegu | w One | rodzaje.mjs | dziennik | widok-treningow.mjs | ostatnie-treningi, dziennik-dalej | treningi |
| Czas całkowity i czas w ruchu osobno | w One | rodzaje.mjs | dziennik; czas w ruchu tylko z urządzenia | widok-treningow.mjs | okres, zakres | treningi |
| Tydzień, miesiąc i dowolny zakres dni | w One | okres.mjs | dziennik i plan | widok-analizy.mjs | okres, zakres | treningi, plan |
| Trendy: tygodnie, miesiące, lata, bloki, przerwy, regularność | w One | nauka-okresow.mjs | dziennik i plan | widok-trendow.mjs | trendy | treningi, plan |
| Rok do roku i miesiące roku | w One | zawody.mjs | dziennik | widok-startow.mjs | rok | treningi |
| Rekordy: życiowy, rok, sezon | w One | rekordy.mjs | całe biegi na pełnym dystansie, czas całkowity | widok-startow.mjs | rekordy, rekordy-historia, rekordy-pelne | treningi |
| Prognozy 5 km do maratonu | w One | forma.mjs | świeży wynik na dystansie | widok-analizy.mjs | forma | treningi |
| Forma, zmęczenie, świeżość | w One | forma.mjs | czas i rodzaj każdego treningu z 42 dni | widok-analizy.mjs | forma | treningi |
| Punkty obciążenia i monotonia | w One | forma.mjs | czas i rodzaj treningu | widok-analizy.mjs | forma | treningi |
| Realizacja planu | w One | wykonanie.mjs | plan i dziennik | widok-planu.mjs | plan-tygodnia, plan-wstecz, okres | plan, treningi |
| Odcinki i interwały | w One | interwaly.mjs | plik FIT z okrążeniami | widok-pomiaru.mjs | odcinki | treningi; tętno: osobna zgoda |
| Kadencja i moc | w One | lapy.mjs | plik FIT, tylko odcinki; sum tygodnia nie ma | widok-przebiegu.mjs | odcinki | treningi |
| Przewyższenia jednego pliku | w One | przebieg.mjs | plik FIT, TCX albo GPX w chwili oglądania; dziennik ich nie zapisuje | widok-przebiegu.mjs | — | plik osoby |
| Przewyższenia tygodnia, miesiąca, roku | **brak danych** | — | dziennik nie przechowuje podejść | — | — | — |
| Suma kilometrów sezonu od 1 listopada | **brak ekranu** | — | dziennik ma dane; sezon jest dziś tylko w rekordach, a sumę da dowolny zakres dni | — | zakres | treningi |
| Zespół w dowolnym okresie | w One | zespol-trenera.mjs | dziennik i plan osób ze zgodą | widok-kalendarza-zespolu.mjs | zespol-okres | treningi, plan, osobno dla każdej osoby |
| Jeden wysiłek, jeden wynik | w One | ten-sam-bieg.mjs | start, dystans i czas każdego zapisu | wybor-pomiaru.mjs | — | osoba odpowiada sama |
| Wybór lepszego pomiaru (Fair Play) | w One | bramka-fit.mjs | rodzaj źródła i luki w zapisie | wybor-pomiaru.mjs | — | osoba odpowiada sama |
| Pytanie o zegar przestawiony o 1–3 godziny | w One | ten-sam-bieg.mjs | start z urządzenia | wybor-pomiaru.mjs | — | osoba odpowiada sama |
| Pytanie o zegarek na godzinie z domu | **łatka 04** | — | strefa biegu | — | — | osoba odpowiada sama |
| 26 odznak tygodniowych i miesięcznych według daty treningu | w One | heritage/historia.mjs | dziennik | heritage/galeria.mjs | — | konto osoby; włącza operator |
| Rachunek z liczb podanych w pytaniu | w One | czeslaw/rachunek.mjs | pytanie | — | (rachunek, bez odczytu) | brak danych osoby |
| Skąd wolno wziąć liczbę: pytanie czy dziennik | w One | czeslaw/rachunek.mjs | pytanie | — | (reguła rozmowy) | brak danych osoby |
| Pochodzenie każdego kilometra | **laboratorium** | sport-science/pochodzenie-kilometra.mjs | historia wpisu; bez nazwy urządzenia i odrzuconych zapisów | — | — | konto osoby |
| „Dlaczego mój wynik się zmienił” | **laboratorium** | sport-science/wyjasnienie-zmiany.mjs | różnica wyników przed poprawką i po niej | — | — | konto osoby |
| Klasyfikacja po zamknięciu z wersjami korekt | **laboratorium** | sport-science/zamkniecie-akcji.mjs | udziały akcji | — | — | wspólne wyniki grupy |
| Analizy wieloletnie z rodzajami twierdzeń | **laboratorium** | sport-science/lata.mjs | dziennik, plan, starty | — | — | jak odczyty One |
| Pamięć wyników z unieważnianiem | **laboratorium** | sport-science/pamiec-wynikow.mjs | zdarzenia zmian | — | — | klucz zawiera zgody |
| Trend wydolności, dryf, tętno wobec tempa | **laboratorium** | sport-science/wydolnosc.mjs | dziennik One nie zapisuje tętna biegu | — | — | osobna zgoda na tętno |
| Centrum analiz (demonstrator) | **laboratorium** | sport-science/centrum.mjs | dane zmyślone | — | — | — |

„Zgoda” mówi, na co osoba musi pozwolić, żeby liczbę zobaczył trener. Własne liczby osoba widzi zawsze.

## Moje pliki, których używa One

| Plik | Kto z niego korzysta |
|---|---|
| `jednostki.mjs` | czeslaw/rachunek.mjs, czeslaw/watek.mjs |
| `ocena.mjs` | wykonanie.mjs |
| `odznaki-okresy.mjs` | heritage/historia.mjs, heritage/reguly.mjs |
| `zasady-wysilku.mjs` | bramka-fit.mjs, heritage/ulica-one.mjs |
| `zrodlo-liczby.mjs` | czeslaw/rachunek.mjs |

Pozostałe pliki tego katalogu to laboratorium, testy i narzędzia odbioru. Nie podłączaj ich zamiast istniejących modułów One.

## Dokumenty

**Obowiązują:** `MAPA-SILNIKA-SPORTOWEGO.md` (co jest w One, a co w laboratorium); `kontrakt-koncowy.json` (jedyny obowiązujący kontrakt); `SPORTS-BRAIN-8.md` (raport i zgodność z integratorem); `SPORTS-BRAIN-7.md` (dziesięć lat, poprawki, pochodzenie kilometra); `MACIERZ-METOD.md` (metody, źródła, ograniczenia); `dostawa-odznaki/INSTRUKCJA.md` (łatki, kolejność, wycofanie); `ODZNAKI-AUDYT.md` (144 odznaki po integracji); `ZASADY-FAIR-PLAY.md` (specyfikacja zasad jednego wysiłku); `METODY.md` (wzory szczegółowo); `ODZNAKI-OKRESOWE.md` (tabela 26 odznak); `REKOMENDACJA-BRAK-LAP.md` (otwarta decyzja FIT-02).

| Zastąpiony | Czytaj zamiast niego |
|---|---|
| `INTEGRACJA.md` | `MAPA-SILNIKA-SPORTOWEGO.md` |
| `KONTRAKTY.md` | `kontrakt-koncowy.json` |
| `KALKULATOR-WIESLAWA.md` | `kontrakt-koncowy.json` |
| `KONTRAKT-DANYCH-WIESLAWA.md` | `kontrakt-koncowy.json` |
| `KONTRAKT-NARZEDZI-1.4.6.md` | `kontrakt-koncowy.json` |
| `PODLACZENIE-ONE-BUTTON.md` | `kontrakt-koncowy.json` |
| `kalkulator-kontrakt.json` | `kontrakt-koncowy.json` |
| `wieslaw-dane-kontrakt.json` | `kontrakt-koncowy.json` |
| `kontrakt-sports-brain-2.json` | `kontrakt-koncowy.json` |
| `kontrakt-sports-brain-3.json` | `kontrakt-koncowy.json` |
| `kontrakt-sports-brain-3-lata.json` | `kontrakt-koncowy.json` |
| `kontrakt-sports-brain-4.json` | `kontrakt-koncowy.json` |
| `kontrakt-fair-play.json` | `kontrakt-koncowy.json` |
| `kontrakt-odznaki.json` | `kontrakt-koncowy.json` |
| `ZASADY-POMIARU.md` | `ZASADY-FAIR-PLAY.md` |

**Zapis historyczny**, nie instrukcja: `KONTRAKT-JEDNOSTKI.md`, `KONTRAKT-REALIZACJA.md`, `ODBIOR-1.4.5-FINAL.md`, `ODBIOR-1.4.6.md`, `ODBIOR-1.4.6-NOMINACJA.md`, `RAPORT-1.4.5-EVERY-NUMBER-MATTERS.md`, `SPORTS-BRAIN-2.md`, `SPORTS-BRAIN-3.md`, `SPORTS-BRAIN-3-ROK.md`, `SPORTS-BRAIN-4.md`, `SPORTS-BRAIN-5.md`, `SPORTS-BRAIN-6.md`, `WIARYGODNOSC.md`.
