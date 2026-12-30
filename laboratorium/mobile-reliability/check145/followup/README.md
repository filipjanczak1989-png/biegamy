# NEVER LOSE A RUN II · ponowny odbiór AFTER

**Wstrzymać automatyczne sprzątanie historycznych wpisów do naprawy INT-08.** W lokalnym symulatorze po kolizji zniknął wpis innej aplikacji. Bieżące anulowanie tego błędu nie wykazało.

Produkt One 1.4.5 `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Poprzedni odbiór `7ece4d952a76c23fb218bd8114e9482e001824d2`. Ponowiono audit.py after na tej samej wersji i wszystkich 39 przypadkach. Macierz JSON identyczna z poprzednią. Kod 1 wynika z S14. [Surowy wynik](../results/after.md) obejmuje 36 PASS, 1 FAIL i 2 REVIEW. [Ocena techniczna](matrix.md) po rozstrzygnięciu obejmuje **36 PASS, 2 FAIL jakości, 1 otwarte**. Badania dodatkowe poniżej są osobne.

## Intervals i One

[Log 24 prób](../results/after-sync.log). One to rzeczywisty serwer z danymi syntetycznymi. Pośrednik to wyłącznie symulator HTTP. Nie sprawdzano rzeczywistego Intervals.icu, producenta ani zegarka. Nie potwierdzono żadnego doręczenia do urządzenia.

- S01–S06. W pięciu kolizjach przy bieżącym usuwaniu zniknął własny 1001, ocalał 1002 także po restarcie.
- S07–S11 i S24. Wspólny id dla dwóch zleceń, zły dzień, obcy klient lub klucz i id zero nie dały fałszywego sukcesu. Cudzy wpis nie zastąpił potwierdzenia. S16–S23 przeszły, w tym trzy utraty odpowiedzi, opóźnienie podczas cofania zgody i dwa HTTP 200 bez usunięcia. W S18 anulowany wpis pozostał do ponowienia. Docelowo zero. S16 jeden wpis, zero duplikatów.
- S12–S15. Dwie piątki mają odrębne klucze i numerację, obie T00:00:00. Anulowanie jednej zachowuje drugą. S14 przy godzina=06:15 zwraca HTTP 400. **Otwarte do decyzji o zgodzie**, bez dorabiania godziny z pory. Cel 174 kroków/min znajduje się w opisie, target pozostaje PACE. Nie dowodzi to sterowania kadencją.

### INT-08 · odtworzone w 2 z 2 kolizji historycznych

[Reprodukcja](legacy.mjs) i [log](legacy.log). Użyć sceny z one/plan-na-zegarek.test.mjs. Dodać w dawne dawny plan użytkownika studio/ola. W kalendarzu umieścić biegamy-run 1001, a obok 1002 z identycznym external_id. Włączyć plan, odczytać kalendarz, zrestartować One i ponowić po 61 minutach zegara próbnego. Przy kliencie other (H1) i przy braku identyfikatora klienta (H2) został wyłącznie nowy 1003. W kontroli H0 z różnymi kluczami zostały 1002 i 1003. To dwa oddzielne syntetyczne kalendarze z kolizją, nie dowód strat w usłudze.

W one/convergence/plan-zegarka.mjs wiersze 188–200 przejęcie planu wybiera zdarzenia po dawnym external_id i obecności id. Kryterium dla Klaudiusza I to dowód własności w obrębie konta i dawnej aplikacji przed usunięciem konkretnego id. Zachować obce i nierozstrzygnięte 1002 w nienaruszonym stanie. Przy braku dowodu wstrzymać usuwanie i zgłosić konflikt. Powtórzyć H0–H2 po zmianie.

## FIT · rozstrzygnięcie techniczne

[Log 15 plików](../results/after-fit.log) i [odczyt RECORD](records.log). F00, F07, F12 mają zgodne podsumowanie i końcowy dystans 3000 m. W tych trzech próbach po zatwierdzeniu zapisano 3000 m. Podglądy identyczne znak w znak, łącznie z informacją o 120 s pomiędzy segmentami.

- **F07 FAIL ostrzeżenia, PASS dystansu.** Wśród 903 próbek między sekundą 558 i 559 licznik maleje z 1660 do 10 m, bez postoju. Oznaczyć cofnięcie i nie używać tej różnicy do oceny tempa.
- **F12 FAIL ostrzeżenia, PASS dystansu.** 604 zamiast 903 próbek. Między sekundą 360 a 660 licznik rośnie z 1000 do 2000 m bez próbek wewnętrznych i bez pauzy stopera. Brakuje 299 próbek. Dwa prawidłowe postoje po 60 s są poza tą luką. Wymagać odrębnego komunikatu o niepełnym przebiegu, bez dopisywania pauzy lub próbek.

Ocena dotyczy technicznego wykrycia i podglądu. Reguła sportowa pozostaje po stronie Cloud II. F04, F09–F11 i F13 zostały odrzucone bez zapisu.

### Dodatkowy wybór FIT · 14/14

[Log](choice.log). W każdym wariancie wybrano osobno oba przyciski w czystych środowiskach. Po restarcie powtórzono żądanie i odczytano dziennik. Za każdym razem HTTP 200, ponowienie 200 i jeden wpis. Sprawdzono alternatywny dystans w wPlikuCm przy różnych dystansach. Tabela podaje m / czas całkowity s / czas ruchu s. Ruch odczytano z logu.

| Plik | Cały bieg | Suma okrążeń |
|---|---|---|
| F01 | 3000 / 1020 / 900 | 2000 / 660 / 600 |
| F02 | 3000 / 1020 / 900 | 2000 / 1020 / 600 |
| F03 | 3000 / 1020 / 900 | 2000 / 660 / 600 |
| F05 | 3000 / 1020 / 900 | 3500 / 1020 / 900 |
| F06 | 3900 / 1020 / 900 | 3000 / 1020 / 900 |
| F08 | 3000 / 1080 / 900 | 3000 / 1020 / 900 |
| F14 | 3000 / 900 / 900 | 2000 / 900 / 600 |

F01 nagłówek nadal pokazuje 06:21. Po wyborze całości zapisano 06:15 Warszawa, po wyborze okrążeń 06:21. Pokazać oba czasy przed decyzją. Testuje się zachowanie wyboru użytkownika, nie prawdziwość sprzecznych źródeł. Wykorzystano widok importu z laboratoryjnym mostem do One.

## PWA

[Log](../results/after-pwa.log). Dwa trwałe profile Chromium. 1.4.4 e770292384c13fb8a69a72b2d4702ec649bf8480 → 1.4.5 → 1.4.4 z laboratoryjną sekwencją powrotu 23. 4/4 przejścia, trzy przy ponownym logowaniu i jeden powrót przez przycisk. Po pierwszym otwarciu jeden aktywny worker i jedna pamięć strony offline w obu krokach. W sześciu kontrolnych wpisach brak strat, duplikatów i przenikania kont.

## ONE BUTTON · niezależne laboratorium

[Instrukcja zespołu](https://github.com/filipjanczak1989-png/biegamy/blob/6603b77af9847d690dcd091b422006a4a10bb36d/wieslaw-lab/one-button/INSTRUKCJE.md). Osobny SHA 6603b77af9847d690dcd091b422006a4a10bb36d. [Log 9 prób](audio.log) na atrapach zdarzeń i zegarze wirtualnym. 4 PASS, 5 FAIL. Bez modeli, fizycznego toru i benchmarku mowy.

- A1, A3, A4. Wymuszenie lokalności, kumulacja transkrypcji, odrzucenie zdarzeń po porzuceniu, prawidłowe zakończenie odczytu i powrót nasłuchu działają na atrapach.
- A2. Powtórzone onend ostatniej frazy dwukrotnie wywołuje naKoniec adaptera. Wymagać jednorazowego zamknięcia każdej frazy. To nie dowodzi podwójnego wysłania pytania.
- A5–A7. Zewnętrzne interrupted, canceled bez ręcznego przerwania oraz brak zdarzenia końca pozostawiają „Odpowiadam” po 30 s dla krótkiego zdania. Wymagać jednego zdarzenia końcowego, ograniczenia czasu i bezpiecznego wstrzymania przy niepotwierdzonym wyciszeniu. Nie otwierać mikrofonu nad niepotwierdzonym odczytem.
- A8–A9. Instrukcja 15 zakłada „Dobra, wystarczy”. Samo zaznaczenie słuchawek zmienia tylko echoBezpieczne. Domyślne przerywanieGlosem=false wyłącza wejście podczas TTS. Z obiema flagami atrapa odebrała komendę raz. Rozdzielić próbę przyciskiem od próby głosowej. Nie włączać równoczesnego nasłuchu na podstawie samego zaznaczenia. STOP musi mieć niezależny tor lokalny.

**Odpowiedzi dla Astry Lokalnej.** Nie zmierzono rzeczywistego confidence ani opóźnienia startu Chrome. W atrapach zero daje null, a 0,9 i 0,8 dają minimum 0,8. Na konkretnym profilu PL zapisać tylko udział wyników dodatnich, czas od start() do onaudiostart oraz od końca TTS do gotowości wejścia, oddzielnie dla zimnego startu i wznowień. Raportować medianę i p95. poMowie=450 ms jest ustawieniem, nie pomiarem. Android pozostaje echoBezpieczne=false do fizycznej próby głośnika, słuchawek i zmiany trasy dźwięku. Po utracie słuchawek przerwać prywatną wypowiedź. Samo udostępnienie AEC nie dowodzi skutecznego tłumienia. Nie usuwać magazynu ochrony jako sposobu na wznowienie rozmowy. Do kolejnej próby użyć osobnego stanu syntetycznego.

## Odtworzenie

Z katalogu check145 przy Node 24.12.0, Playwright, Chromium i dostępnych obiektach Git wykonać kolejno:

    python3 audit.py after 9ed3b0cbcf952614b4c6026b0c611b89d56666ab
    python3 followup/run.py
    python3 followup/verdict.py
    python3 followup/audio.py

Oczekiwane kody dla tej wersji to 1, 1, 0, 1. Polecenia uruchamiać niezależnie. run.py używa istniejących scen, a fragmenty legacy i choice dołącza tylko do kopii testów w katalogu tymczasowym. Reprodukcje nie zmieniają produktu. Usunięto końcowe spacje z logów.

ASTRA CLOUD III — MOBILE & DATA RELIABILITY
