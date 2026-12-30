# NEVER REGRESS III · uzupełnienie przed 1.4.6

[322 pozycje](macierz.csv) · [HTML offline](index.html) · [Wynik pierwszej powtórki](first/report.json) · [Kontrola narzędzia](check.txt) · [Instrukcja pełnego przebiegu](../README.md)

**BLOCK dla ciągłości przeglądu trenera na 1.4.5.** Zawodnik z silnym bólem może zniknąć przy kontynuacji listy. Doraźnie odświeżyć od strony pierwszej. Brak dowodu utraty zgłoszenia w bazie.

## RC XIX · powtórka oryginalnego testera

Produkt 9ed3b0cbcf952614b4c6026b0c611b89d56666ab. [Wicedyrektor](https://github.com/filipjanczak1989-png/biegamy/tree/44d447bdda93343768cb38cae52966bdd995e560/laboratorium/wicedyrektor/rc19/) opublikował archiwum identyczne z załącznikiem, SHA-256 98b07a3dc4c82c95b33e08610e6c1dffd15adf2eb86199e35c7a660f9873d219. Sprawdzono 39 pozycji manifestu. Wcześniejszy lokalny f16debc9c0e9c874f521ec300419079597ef8ee5 pochodzi z deklaracji Dyrektora.

Node 24.12.0, Linux, czas syntetyczny, SQLite i lokalny HTTP. Pierwsze uruchomienie powtorz.sh zakończyło się kodem 1. Zachowano JSON i logi z usuniętymi końcowymi spacjami. Wszystkie 24 pliki JSON zgodne bajtowo z oryginałami. Drugi przebieg przez adapter miał te same wyniki i obserwacje. Każdy osobno 19 zielonych, 11 czerwonych, 0 pominiętych. [supplement.py](../supplement.py) sprawdza dowody bez uruchamiania scenariuszy. W 1.4.6 [run.py](../run.py) wywoła sześć tych samych plików mjs z przypiętego archiwum, każdy w osobnym procesie. Kontrolę wersji przejmuje Doctor, ponieważ powtorz.sh dopuszcza wyłącznie 1.4.5.

|ID i właściciel|Dowód i kryterium|
|---|---|
|XIX-01 P1 K1 BLOCK|[0–1200 s](first/lista.log), [bez wstępnego odczytu](first/kontrola.log), [jedna sesja](first/szukanie.log), [dwie sesje](first/sesje.log). 9 z 14 czerwonych. [900 s](first/lista-900.json) i [8 wyszukiwań](first/sesje-8.json) dają 50 wierszy, 49 osób, brak zaw9, dwa razy zaw19. Wymagane 50 różnych osób i zaw9 na początku świeżej listy. Jawne przerwanie i restart listy wymaga osobnego uzgodnienia kontraktu.|
|XIX-02 obserwacja Dyrektor/K1 INCOMPLETE|[4/6](first/progi.log). Przy planie 8000 m sygnał dla 5603 i 10396 m mimo wyniku wewnątrz przedziału. Wymagana decyzja o progach surowych lub zaokrąglonych. Rejestrujemy dwie porażki względem ścisłej reguły.|
|XV-02 P2 K1 BLOCK|[5000/8000](first/plan-5000-0.json). Rozdzielić 1/1 jednostek i 62,5% dystansu. Zmiana tekstu wymaga potwierdzenia czytelności.|
|XV-03 P1 K1 BLOCK|[5 km](first/plan-5000-2.json) i [12 km](first/plan-12000-2.json) po dwóch dniach poza filtrem. Wymagana widoczność obu również przy spóźnieniu. Osobny filtr wymaga kontrpróby.|
|XV-04 Dyrektor/K1 INCOMPLETE|[D1](first/zgoda-1.json) kontra [D3](first/zgoda-3.json). Po korekcie i restarcie 0 vs 8134 m. Ponowne cofnięcie daje 403 i zero. Uzgodnić granicę zgody dla historii. Nieskuteczne cofnięcie blokuje odbiór.|
|XV-05 P2 K1 BLOCK|[Kolizja](first/przerwa.json) 8 km podczas niedostępności. Wymagane ostrzeżenie w grupie i odprawie bez prywatnej przyczyny. Zmiana danych wymaga oceny.|

10/10 w [warsztacie](first/warsztat.log) dotyczy jego asercji. Doctor odczytuje dodatkowo obserwacje XV-02–05. RC15-05 Wicedyrektora i K1-XV-05 integratora pozostają osobne. Zwykła próba listy XV-01 zachowuje wcześniejszy wynik. Brak rozstrzygnięcia zasad lub niekompletna próba pozostawia INCOMPLETE, także gdy inne grupy mają BLOCK. Sprawdzić poszczególne wyniki.

## RC XXI · odrębne laboratorium

[Źródło](https://github.com/filipjanczak1989-png/biegamy/tree/50cb0f31e043d505868a6431ee77b0e4716128e5/laboratorium/wicedyrektor/rc21/) dotyczy ONE BUTTON II 37a9e98184e3e5138235915afaaab0a5eeb0c188. [Weryfikacja śladu](rc21.json) obejmuje 11 sum plików i odczyt danych bez ponawiania eksperymentów. Fraza w żądaniu 12/12 od razu, 4/12 po pięciu dygresjach, 0/12 po wygaśnięciu. Nie ocenia to trwałych preferencji ani jakości modelu. Po trzech lokalnych odmowach przy 100 wysyłkach i stałym spent rezerwacja wzrosła o 0,0008724 USD w symulacji. Brak rzeczywistej opłaty. Przy potwierdzonym braku wysyłki saldo rezerwacji musi pozostać bez zmian. Przy niepewnym stanie potrzebne uzgodnienie.

Pięć lokalnych identyfikatorów LAB21 w macierzy opisuje ryzyka do sprawdzenia po integracji. Brak powiązania badanego laboratorium z nominacją One. Status NOT TESTED na One. Bez kopiowania egzaminów językowych, wywołań modeli i zmian centralnego rejestru.

Nowa macierz zachowuje 315 pozycji, aktualizuje cztery RC15, dodaje dwie XIX oraz pięć LAB21. Rozkład 34 PASS, 15 BLOCK, 2 INCOMPLETE, 271 NOT TESTED dotyczy wierszy z różnych grup na 1.4.5. Nie dodawać wyników do zamrożonego przebiegu 32 bramek.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
