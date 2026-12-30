# Tura 3: Your Running Companion (z uzupełnieniem RC XIV)

Gałąź `claude-cloud/your-running-companion`, od zamrożonej dostawy `8107057e1a5b72de7c718eac4602f92c21ffb274` (`claude-cloud/more-than-a-coach`, nietknięta).
Raport Reality Check XIII jest osobnym, prywatnym dokumentem i nie jest częścią tego repozytorium.

## Co doszło

| Punkt zadania | Dostarczone | Gdzie | Status |
|---|---|---|---|
| 1. P0 bezpieczeństwo i trwałość | dziennik alarmów, kontrakt ciągłości, nowe sformułowania objawów, ostrzejsze sprostowanie, analiza WIE-07 | `trwalosc/dziennik.mjs`, `trwalosc/stan.mjs`, `rdzen/bezpieczenstwo.mjs`, `CIAGLOSC-ALARMU.md`, `WIE-07.md`, `BEZPIECZENSTWO-TURA3.md` | laboratorium gotowe; magazyn urządzenia i zmiana w One: INCOMPLETE (integrator) |
| 2. Prawdziwa rozmowa | warstwa kompana: dygresje i powroty, przerwanie i skrót, zmiana zdania, potoczny język, ironia, codzienność, odmowa złośliwości | `rozmowa/kompan.mjs` | działa lokalnie; jakość rozmowy ogólnej z prawdziwym modelem: INCOMPLETE |
| 3. Rytuał dnia | odprawa, wyjście, uzasadnienie, rozgrzewka, skrócenie i przerwanie, schłodzenie, zapis samopoczucia po potwierdzeniu, wieczór | `rozmowa/rytual.mjs`, `STUDIO-I-RYTUAL.md` | działa |
| 4. Studio | sześć poleceń głosowych, łatwiejsze warianty, opisy ćwiczeń, schłodzenie, scena dla robota, animacji i Lustra, demonstrator | `studio/prowadzenie.mjs`, `studio/demo.mjs` | działa bez kamery; grafika poza zakresem |
| 5. Voice Pack PL 2.0 | 421 tekstów, GPS, tryby, przerwanie, cache, wymowa, specyfikacja nagrań | `voicepack/*`, `VOICEPACK-2.md` | teksty i reguły gotowe; audio nie istnieje |
| 6. Haiku i Bielik | brama modelu: minimalny kontekst, prywatność, limity, walidacja, zapasowy dostawca | `adapter/brama.mjs`, `BRAMA-MODELU.md` | kontrakt i symulacja; prawdziwy model: INCOMPLETE |
| 7. Cloud II | adapter danych, komentarze, narracja, Replay, kontrola liczb | `inteligencja/cloud2.mjs`, `CLOUD2-ADAPTER.md` | na przykładowych obiektach; wspólna próba: INCOMPLETE |
| 8. Niezależna walidacja | niezmienny zestaw 71 rozmów i 2 sesji, wynik przed i po | `kontrola/`, `wyniki/kontrola/POROWNANIE.md` | wykonane |
| RC XIV: asystent trenera | osiem poleceń, wskazania z uzasadnieniem, zakresem i źródłem, szkic raportu, demonstrator 5/15/50/100 | `trener/`, `TRENER.md`, `dialogi/trener/` | działa na danych syntetycznych; port One: INCOMPLETE |

## Wyniki

| Próba | Przed (8107057e) | Po, tryb domyślny |
|---|---|---|
| Zestaw kontrolny (73 pozycje, 241 tur) | 48 zaliczonych, 41 błędnych tur | 71 zaliczonych, 6 błędnych tur |
| Naruszenia niezmienników (cudze dane, zalecenie po alarmie, zmiana planu) | 0 | 0 |
| Macierz odporności (228 scenariuszy) | 221 | 222 (S068, utrata alarmu, naprawiony) |
| Testy jednostkowe | 154 z 154 | 196 z 196 (154 dotychczasowe bez zmian oczekiwań, 42 nowe) |
| Egzamin rozmów tury 2 (36 rozmów) | 12 błędnych tur | 10 błędnych tur, żadnej nowej |

Z włączonymi propozycjami łagodzeń (stan niedostarczany domyślnie): zestaw kontrolny 73 z 73, macierz 228 z 228.

Niezaliczone w stanie dostawy:
- F05 i F08 (zestaw kontrolny), S217 (macierz): negacja wprost i dawna dolegliwość dają ostrożność zamiast pełnego treningu. Świadomie, do decyzji integratora.
- S212–S216 (macierz): sprostowanie alarmu wypowiedziane nowymi słowami („wkleiłem nie ten tekst”, „to nie było na serio”) nie zdejmuje alarmu. Rozpoznawanie tych słów jest gotowe, ale ułatwia zdjęcie alarmu, więc jest wyłączone i czeka na decyzję integratora.
- 10 tur egzaminu tury 2 (`wyniki/NIEPOWODZENIA-TURA2.md`): bez zmian, nie były celem tej tury.

## Jak uruchomić

```bash
node --test wieslaw-lab/egzamin/*.test.mjs wieslaw-lab/egzamin2/*.test.mjs wieslaw-lab/egzamin3/*.test.mjs wieslaw-lab/instalacja/*.test.mjs
```

```bash
node wieslaw-lab/kontrola/uruchom.mjs wieslaw-lab /tmp/wynik.json "mój przebieg"
```

```bash
node wieslaw-lab/trener/demo.mjs wieslaw-lab/dialogi/trener
```

```bash
node wieslaw-lab/studio/demo.mjs
```

Przykładowe rozmowy: `dialogi/tura3/` (rytuał, Studio, rozmowa, alarmy i restarty, długa rozmowa 32 minuty), `dialogi/trener/`, `dialogi/studio-sesja.txt`.

## Koszty

- W tej turze nie wykonano żadnego płatnego wywołania i nie wygenerowano żadnego audio. Nie użyto żadnego klucza.
- Nowe funkcje (rytuał, Studio, tryb trenera, adapter Cloud II, komunikaty biegu) działają bez modelu: koszt 0 na osobę.
- Model jest potrzebny tylko do rozmowy ogólnej i do rozumienia zdań, których reguły nie rozpoznały. Limity bramy: 0,02 USD dziennie i 0,30 USD miesięcznie na osobę; to jest twardy sufit, a nie prognoza.
- Prognozy dla 2, 10, 100, 1000 i 10 000 osób: `KOSZTY.md` (bez zmian; ceny Haiku 5.5: 0,10 i 0,50 USD za milion tokenów). W długiej rozmowie przykładowej 7 z 30 tur poszło do modelu.
- Nagrania: około 16 minut materiału do nagrania albo syntezy, koszt zależy od wybranej drogi i nie został oszacowany kwotowo.

## Ograniczenia i niepowodzenia

1. **Reality Check XIII nie został wykonany**: archiwum egzaminu nie dotarło do sesji. Szczegóły w prywatnym raporcie.
2. Wszystkie rozmowy z „modelem” to symulator. Żaden wynik nie mówi o jakości Claude Haiku ani Bielika.
3. Zestaw kontrolny napisał autor poprawek; wynik „po” nie jest oceną niezależną.
4. Trwały dziennik alarmów istnieje tylko w Node. Urządzenie, Android i fizyczne ubicie procesu: nie sprawdzone.
5. WIE-07 jest poprawione tylko w silniku laboratoryjnym; w One reguła nadal działa, zmiana czeka na integratora.
6. Słownik objawów jest skończoną listą. Nieznane sformułowanie nadal może przejść bez reakcji; każde nowe trzeba dopisywać i testować.
7. Zdanie łączące cudzy objaw z własnym pytaniem daje ostrożność „spokojnie” (fałszywy alarm).
8. Tryb trenera, adapter Cloud II i brama działają na danych przykładowych; port One i wyniki silnika Cloud II nie były podłączone.
9. Adapter Cloud II nie jest jeszcze wpięty w główną ścieżkę rozmowy.
10. Opisy ćwiczeń i łatwiejsze warianty wymagają przeglądu fizjoterapeuty.
11. Głos: nie ma nagrań, nie było odsłuchu, synteza na urządzeniu nie była sprawdzana.
12. Rozpoznawanie poleceń jest regułowe; sformułowania spoza testów mogą trafić do zwykłej rozmowy albo do modelu.
13. Pełna regresja One nie była uruchamiana (zgodnie z poleceniem); sprawdzony jest tylko moduł `wieslaw-lab/`.

## Czego nie dotknąłem

Android, Kotlin, APK, GPS, mapy, obliczenia Cloud II, interfejs One, `main`, produkcja, wcześniejsze gałęzie i punkty kontrolne. Wszystkie zmiany są w `wieslaw-lab/`.
