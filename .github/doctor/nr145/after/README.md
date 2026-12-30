# NEVER REGRESS II · AFTER · 1.4.5

**BLOCK w zakresie rozliczeń i migracji.** Alarmy i prywatność 9/9 PASS. Nie zamykać archiwum pierwszego BiegaMy ani nie wyrównywać automatycznie zamkniętych akcji na podstawie tych wyników.

**Wpis dla Klaudiusza I do ODBIOR.md** · Astra Cloud I, Release Doctor na `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Pierwszy przebieg 18 PASS, 6 BLOCK, 0 INCOMPLETE z 24. Pięć blokad rozliczeń i migracji, jedna niezgodność testu XV-01 ze zmienionym kontraktem. Oddzielny odbiór XV-01 na 50 osobach i XV-05 integratora na 125 osobach PASS. Cele, zgłoszenia bólu, XVII-01–05 i cykl życia alarmu PASS. Bez werdyktu całości.

[Wszystkie bramki i ścieżki logów](bramki.csv) · [pierwszy raport](first/results.json) · [macierz CSV](macierz.csv) · [interaktywna macierz](index.html) · [kontrola migawki](check.txt)

## Pochodzenie

- Czysty odłączony worktree wydanie/one-1.4.5, sekwencja 22. [Rejestr i instrukcja](https://github.com/filipjanczak1989-png/biegamy/blob/422f8df87290f3bdb258cf93d67a8966fa6dc8e3/one/koordynacja/ODBIOR.md) na 422f8df87290f3bdb258cf93d67a8966fa6dc8e3. Git fetch, FETCH_HEAD i HEAD zgodne z nominacją.
- [Zamrożone narzędzia](https://github.com/filipjanczak1989-png/biegamy/tree/41f7f39494dcf2570cbd0a70f3242b39dc2d3894/.github/doctor/nr145). [BEFORE](../before/results.json) e770292384c13fb8a69a72b2d4702ec649bf8480. Odrębny worktree 67ac501016b0b6adc14a75a888d15707eaa6a471 tylko jako baza aktualizacji RC14.
- Linux, Node 24.12.0, PostgreSQL 17, Chromium przez Playwright, Europe/Warsaw, BM_FILM=0. Lokalne dane syntetyczne. Sprawdzono 42 składniki, 0 błędów. [Próba pomiaru](preflight.txt) zatrzymała się przed startem Doctora, bo brakowało /usr/bin/time. Jedyny pełny przebieg zmierzono zegarem monotonicznym Pythona. [76,750 s, kod 1](time.txt), maksymalny RSS procesu potomnego 508 220 KiB, nie suma pamięci równoległych grup. [Standardowe wyjście](out.txt). Nie powtarzano całej bramki.
- [Oryginalny plik macierzy](first/macierz.csv) zachowuje względne ścieżki ze starej macierzy względem katalogu xvii. W widoku obok poprawiono bazę linków i dodano wyjaśnienie numeracji. 28 z 290 pozycji ma bezpośrednio powiązany przebieg grupy (17 przy PASS, 11 przy BLOCK). Nie są to niezależne wyniki 28 funkcji. Pozostałe 262 mają wyłącznie dowody historyczne i NOT TESTED dla 1.4.5. Osobne kontrole techniczne i lista trenera nie zwiększają liczby 290. Oceny ogólne 1.4.4 nie przechodzą na 1.4.5.

## Wyniki i ograniczenia

- [Alarmy](first/alarm.txt). Cztery wypowiedzi nie zamknęły 112. Potrzebne potwierdzenie bieżącej sprawy. Po zmianie sprawy stara decyzja zwróciła 409. KEEP zachował ochronę po usunięciu samej rozmowy. LATE i LATE-RESTART po świadomym usunięciu ochrony i przesłaniu starszego stanu dały HTTP 200 i puste tabele, także po ponownym otwarciu bazy. DUAL zachował silniejszy sygnał w obu kolejnościach dwóch sesji. WRITE wymusił blokadę SQLite, sprawdził ponowienie zapisu oraz odmowę usunięcia przy awarii. Eksport właściciela obejmował zapis i skrót. Obce konto i trener nie uzyskali kopii ani prawa usunięcia (403), niespójny dowód 401. Po kasowaniu konta i restarcie pozostał alarm drugiej osoby, stara sesja 401. Restart oznacza ponowne otwarcie serwera i SQLite w tym samym procesie Node. Nie badano awarii zasilania ani fizycznych urządzeń.
- [Rachunek](first/sport.txt). 5000 m przy 8:00/mi daje 24:51, przy 8:00/km 40:00. Nieprawidłowe sekundy 60, 75 i 99 oznaczają prośbę o korektę. 4257 m wyświetlone jako 4,257 km, czas 21:17. Niezależny wzorzec sport8, bez egzaminu językowego.
- [Cele](first/rc14/goals14.txt) 5/5. Indywidualne 25 301 i 32 617 m zachowane po aktualizacji, restarcie i kopii. Bloki z zerowym tygodniem zachowały kolejność w eksporcie. [Ból](first/rc14/live14.txt) 1/1. Druga sesja, po 65 s w aktywnej karcie jedno zgłoszenie i jeden odczyt, po F5 nadal jedno. 65 s to okno obserwacji.
- [Nowa Ulica Fabianka](first/trust/deletion4.log) 8/8 wariantów usuwania kont. [Kontrole bazowe akcji](first/trust/counters6.log) obejmują limit i niezmienione 219 330 m Mikołajek. Te wyniki nie potwierdzają zgodności historycznej akcji Dla Fabianka. Kilometry nie są dowodem wpłat.

## Pięć otwartych bramek dla integratora

Priorytety audytowe. Metry w tabeli dotyczą przykładowego wkładu, różnica to akcja minus One. Nie są to polecenia modyfikacji danych.

| Bramka | Kroki i wynik | Kryterium zamknięcia |
|---|---|---|
| P0 [undo](first/trust/undo.log) | Zapisz 4257 m ręcznie, przez Intervals i Stravę. Wybierz jeden, zaimportuj ponownie, wykonaj dwukrotnie wyrównanie z zachowaniem historii. One 4257, akcja 12 771. Jawne wyłączenie kopii wyrównuje. Odwróć na trzy i powtórz wyrównanie. One 12 771, akcja 4257. | Rozliczyć +8514 i −8514 m po zmianach decyzji albo formalnie wskazać zatwierdzone różnice archiwalne. |
| P1 [edit](first/trust/edit.log) | Zmień na 5021 m, wyrównaj, wycofaj i przywróć. W akcji odpowiednio 5020, 5020 i 5020. | Oczekiwane 5021, 0 i 5021 m. |
| P1 [date](first/trust/date.log) | Zmień datę przy tym samym ID. Dla źródła i akcji 2025-12-31 w One nadal 2026-12-18. Suma 4257 m poprawna, okresy niespójne w 8/11 stanów. | Porównać dzień, tydzień, miesiąc i rok po każdej korekcie i ponowieniu. |
| P1 [remove](first/trust/remove.log) | Usuń u źródła i importuj dwukrotnie. One 4257 m, akcja 0. | Wymaga jawnej decyzji o brakującym źródle i uzgodnienia salda bez automatycznego kasowania historii. |
| P1 [order](first/order.txt) | Sześć kolejności, paczka i etapy. W 12/12 stabilny pojedynczy bieg 4257 m. W 4/6 dogrywek inne źródło reprezentujące bieg. | Zapewnić stałą tożsamość lub udowodnić równoważność późniejszych korekt. Nie stwierdzono utraty kilometrów w tej próbie. |

## Numeracja RC XV

**XV-01** dotyczy zawodnika znikającego pomiędzy stronami. Pierwsze uruchomienie zatrzymało próbę przed zgłoszeniem bólu. [Stary test](first/sport.txt) porównuje długość pola uklad z liczbą 50. W 1.4.5 serwer przechowuje kolejność i zwraca 16-znakowy identyfikator. To błąd testu. [Osobna kontrpróba](xv01.mjs) odczytuje wszystkie ID przez HTTP, sprawdza pierwszą stronę, wysyła zgłoszenie ostatniego zawodnika i weryfikuje pełną sekwencję starej i świeżej listy. [Wynik](xv01.txt) 50/50 różnych osób na 5 stronach, pozycja 50 → 1. Dla **XV-05 integratora** 125/125 na 11 stronach, pozycja 125 → 1, dawna lista zajęłaby 4319 bajtów. Osobny wynik, bez zastąpienia pierwszego.

| Numer integratora | Znaczenie | Numer Wicedyrektora | Znaczenie i status |
|---|---|---|---|
| XV-02 | Ból bez F5, RC14-B PASS | RC15-02 | 5 z 8 km jako pełne wykonanie, otwarte |
| XV-03 | Powrót do osoby i tygodnia, bez powtórki | RC15-03 | Spóźniony wpis poza filtrem, otwarte |
| XV-04 | Skojarzenie innych dni, bez powtórki | RC15-04 | Data zgody wobec dawnego wpisu, decyzja Dyrektora |
| XV-05 | Duże listy, dodatkowa próba PASS | RC15-05 | Plan podczas niedostępności, otwarte |

RC15-02 do RC15-05 to statusy z rejestru, nie były ponownie badane. Poza zakresem również RC XVIII, język, WIE-19 i synchronizacja urządzeń.

## Reprodukcja

W czystej kopii produktu po instalacji, ze zmiennymi BM_PG_BIN i BM_CHROMIUM jak w [instrukcji](../README.md). D wskazuje katalog .github/doctor z rewizji narzędzi. A wskazuje katalog niniejszego raportu. Tryb after sprawdza aktualny rejestr na GitHubie i odmówi po zmianie nominacji.

```bash
git fetch origin codex/claudius-master-integration
git fetch origin wydanie/one-1.4.5
S=9ed3b0cbcf952614b4c6026b0c611b89d56666ab
test "$(git rev-parse FETCH_HEAD)" = "$S" || exit 3
R=$(mktemp -d)
python3 -B "$D/nr145/doctor.py" after "$S" /workspace/pa/nr02 "$R/first"
node --no-warnings "$A/xv01.mjs"
```

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
