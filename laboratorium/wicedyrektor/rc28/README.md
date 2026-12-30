# RC XXVIII • Dwóch trenerów odchodzi z klubu

One robocze 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Bez nominacji 1.4.6. Laboratorium HTTP One, Genesis i tymczasowe bazy. Dane syntetyczne. Zmiany relacji przez Genesis, logowanie demo i odczyty przez lokalny serwer. Bez usług zewnętrznych.

## Wynik

- **PASS w badanym zakresie izolacji.** 500 zawodników, 10 trenerów po 50 osób. Przed zmianą potwierdzono wszystkie dystanse, a w grupie transferowej także 100 planów i 100 zgłoszeń bólu. Po odebraniu dwóch ról 300/300 odczytów ze starych sesji zwróciło 401 bez przesuwania zegara. Obie próby ponownego logowania odrzucone. Niezmieniony trener nadal odczytał kontrolny wpis.
- 100 zawodników przeszło do ośmiu trenerów z nowymi zgodami. Następcy nie otrzymali wcześniejszych wpisów biegowych, planów ani zgłoszeń bólu w badanych widokach. Osobna próba skrzynki po restarcie pokazała nową wiadomość bez starej.
- 50 osób cofnęło zakresy treningów i bólu. Po zalogowaniu i po restarcie w obu zakresach 50/50 odmów HTTP 403. Pozostałe 50 osób miało po jednym biegu u trenera. Każdy ze 100 właścicieli nadal widział oba dystanse i zgłoszenie bólu. Dla 400 pozostałych trenerzy odczytali prawidłowe dystanse po restarcie.
- Były trener otrzymał rolę w drugim klubie. Dla 20 osób z dwiema przynależnościami widział wyłącznie dystans drugiego klubu. Dla 80 bez powiązania dostał 403. Tak samo po restarcie. Próba powrotu do pierwszego klubu przez zmianę roli odrzucona.

## XXVIII-01 • widoczność spóźnionego wpisu do decyzji

Bieg z 6 lipca wpisany 9 lipca nie przeszedł do następcy. Po zgodzie z 10 lipca zawodnik 11 lipca wpisał bieg z 7 lipca. Następca zobaczył go 100/100 razy. W odpowiedzi właściciela flaga sprzedZgody obecna 100/100, inaczej niż we wcześniejszej próbie RC XXIV. Nie sprawdzono, czy ostrzeżenie jest widoczne przed zapisem. To rozróżnienie daty aktywności i zapisu przy aktywnej zgodzie. Rekomenduję wybór właściciela przed pierwszym udostępnieniem starszego biegu. Nie stwierdzono odczytu po cofnięciu zgody.

## XXVIII-02 • ciągłość pracy trenera

W osobnej próbie cofnięcie zgody Ani powoduje HTTP 401 także przy odczycie Eli przez wspólnego trenera. Ponowne logowanie daje 200. W dużej próbie czterech trenerów objętych cofnięciami traci sesje, czterech pozostałych zachowuje dostęp. To obserwacja ochrony sesji. Do odbioru w UI pozostaje zachowanie szkicu i wybór właściwego konta po ponownym wejściu. Nie osłabiać unieważniania sesji.

## Powtórzenie

Node 24.22.3, w tym katalogu na gałęzi wicedyrektor/rc28

```sh
node --test --test-concurrency=1 klub.mjs poczta.mjs sesja.mjs
```

[Agregaty](wzorzec.json) pochodzą z pierwszego pełnego przebiegu. [Powtórka](przebieg.log) porównuje je dokładnie. To regresja zachowania, także dla obserwacji wymagających decyzji. Przy zmianie polityki ocenić różnice przed aktualizacją wzorca. W przygotowaniu danych poprawiono godzinę zakończenia biegu, wersję drugiego zapisu i kolejność cofnięć po unieważnieniu sesji. Restart oznacza zamknięcie i otwarcie serwera w jednym procesie. Próby sekwencyjne, bez testu obciążenia, urządzeń, głosu i AI.
