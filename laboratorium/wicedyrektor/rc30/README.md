# RC XXX • Wielka migracja

**Historia serwerowa zachowana w badanym zakresie. Szkic i kopia offline wymagają uwagi przed zmianą telefonu.**

- Start na One 1.4.5, 9ed3b0cbcf952614b4c6026b0c611b89d56666ab.
- Aktualizacja do roboczego One 1.4.6, 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f.
- [500 nowych profili i 50 ponownych instalacji](phones.csv) · [Zmiana trenera](transfer.json) · [Archiwum](archive.csv) · [Powrót między wersjami](transfer.log) · [Dane lokalne](offline.log)

## Jak wyglądała próba

Na 1.4.5 przez testowego dostawcę tożsamości zarejestrowano 500 syntetycznych zawodników i przypisano im 10 trenerów. Każdy dostał odrębny dystans, czas biegu i plan, co dziesiąty zawodnik zgłosił ból. Po zamknięciu serwera wykonano kopię pięciu baz do drugiego scenariusza.

### A. Zmiana urządzenia

W Chromium 156 uruchomiono po pięć izolowanych kontekstów jednocześnie, po 360 × 800 px z obsługą dotyku. Każdy zaczynał bez cookies i danych w localStorage oraz sessionStorage. Strona testowa korzystała z HTTP One na localhost, świeżego dowodu tożsamości, wejścia w rolę zawodnika i aktualnej rewizji. Porównano numer konta, datę, dystans i czas biegu, datę i dystans planu, liczbę oraz treść zgłoszeń. Każdą sesję zakończono. Dla pierwszych 50 kont wykonano drugie logowanie w kolejnych czystych profilach.

Wszystkie 500 pierwszych i 50 powtórnych odczytów zgodne. Symulacja reinstalacji obejmuje utratę lokalnego stanu. Nie testowano instalatora, ekranów logowania, urządzeń fizycznych, dostawcy produkcyjnego ani resetu hasła.

### B. Zmiana trenera i powrót do poprzedniego wydania

Na oddzielnej kopii po aktualizacji dla 50 osób otwarto po dwie sesje. Wylogowanie pierwszej zamykało dostęp tylko w niej. Po przesunięciu zegara o 61 minut druga również zwracała 401. Po ponownym logowaniu każdy odzyskał bieg. Przed odebraniem roli trener odczytał 50 wpisów, po odebraniu wszystkie 50 odczytów dostało 401.

Po przejściu do następcy i udzieleniu zgód poprzednie 50 planów zniknęło z bieżącego tygodnia. Właściciele mieli je nadal w historii serii, następca widział zero dawnych planów i zero dawnych biegów. Po dopisaniu przez każdego nowego biegu następca widział wyłącznie ten bieg.

Zamknięto serwer, uruchomiono 1.4.5 na zmienionych bazach, potem ponownie 1.4.6. Za każdym razem zgodne dystanse i czasy 550 biegów, 450 aktywnych jednostek i 50 zgłoszeń bólu. Dawne plany sprawdzono w archiwum po ostatnim starcie.

### XXX-01 • przed wyczyszczeniem starego telefonu

Dwa dodatkowe konteksty Chromium korzystały bezpośrednio z modułów szkicu i planu offline z 1.4.6. Po przeładowaniu pierwszego profilu odczytano szkic 7,31 km oraz lokalną kopię planu. W drugim nawet z tym samym materiałem dostępowym obu kopii brakowało. Plan pochodził z syntetycznego interfejsu danych. To obserwacja granic lokalnego zapisu. Brak dowodu utraty zatwierdzonego biegu.

Zalecenie dla aplikacji przed wymianą urządzenia — pokaż niezapisane formularze, pozwól je dokończyć i potwierdź zapis na serwerze. Po zalogowaniu na nowym telefonie zaproponuj ponowne pobranie planu offline.

## Powtórzenie

W czystej kopii gałęzi wicedyrektor/rc30 przejdź do tego katalogu. Node 24.22.3, Python 3.12, Playwright i systemowy chromium. Pełny przebieg nadpisuje dowody w tej kopii. Osobny katalog 1.4.5 musi zawierać czystą wersję z podanego SHA.

```sh
python verify.py
bash run.sh /absolutna/sciezka/do/One145
```

W pierwszych próbach przygotowania tester korzystał z widoku trenera zamiast tygodnia zawodnika, zachował sesję po zmianie składu, pominął rewizję, ustawił koniec biegu w przyszłości i użył niespójnego zegara kopii offline. Poprawiono tester. Skrypt zbiorczy odtwarza etapy prowadzone osobno. Pliki nie zawierają baz ani sesji.
