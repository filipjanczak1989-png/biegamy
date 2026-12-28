# Rejestr pracy
SHA wskazuje kod poprawki albo badaną bazę. Repozytorium zawiera procedury. Wyniki pojedynczego uruchomienia dołącza się do pakietu ze wskazaniem pełnego SHA.

| ID | Właściciel | Priorytet | Stan | SHA | Kryterium | Dowód lub próba do wykonania |
|---|---|---|---|---|---|---|
| PA-01 | I | P1 | poprawiono, retest IV | 6bb26369 | zwykłe HTTPS loguje bez proxy, oba sparowane konta po odświeżeniu widzą swoje Ja i odpowiedź | convergence-logowanie.test.mjs, zywe/proba-parowania.py, proby.mjs https |
| PA-02 | I | P1 | poprawiono, retest IV | 6bb26369 | wejście na konto demonstracyjne bez Genesis nie wymaga prywatnej teczki, oba układy respektują blokadę World | beta-prawda.test.mjs, world-plan, world-wyprawa |
| PA-03 | I | P1 | test integracyjny | 6bb26369 | równoczesne potwierdzenie i próba po 310 s dają jeden bieg, inne konto zachowuje własny typ | beta-dziennik.test.mjs |
| PA-04 | III | P1 | w odbiorze | 0a631bc6 | ochrona bez ujawnienia treści, wyraźna oferta przed utratą po 310 s | janusz/draft.py, alpha/mobile/szkic.test.mjs |
| PA-05 | III | P1 | w odbiorze | 0a631bc6 | dwa klienty kończą aktualizację po zerwaniu CSS i powrót bez pominięcia kontroli pracy | REAL-DEVICES.md, janusz/mobile_release.py |
| PA-06 | II | P2 | do kontroli | 6bb26369 | tylko samoprowadzący dostaje objaśnienie uprawnień, zwykły zawodnik dostaje propozycję | czeslaw-dzialania.test.mjs |
| PA-07 | IV | P2 | otwarte | bdb418b8 | zweryfikować Dzisiaj, Wyślij pytanie i zapisy na obu kontach z pomiarem czasu | janusz/exams.py, porównać z ledger.py |
| PA-08 | Lokalna | P1 | oczekuje sprzętu | 79c290eb | jeden lektor, brak przechwytywania po Stop, dwa telefony po restarcie i instalacji | REAL-DEVICES.md, human/przekazanie/Lokalna.md |
| PA-09 | IV | P1 | oczekuje niezależnej próby | 6bb26369 | JAN-002, JAN-004 i JAN-005 bez regresji na dokładnym SHA paczki | janusz/identity.py i control.mjs |
| PA-10 | I | P1 | retest | 8bb99e02 | powrót w poniedziałek bez drugiej rezerwacji | zywe.test.mjs, sobotnia budowa |
| PA-11 | II | P2 | retest | 3f786a88 | Dzisiaj, powrót, komentarze i zespół | heritage-most.test.mjs i Chromium |
| PA-12 | I | P1 | retest | 8bb99e02 | mutacja usuwa tylko rozpoznanie żartu po alarmie | wzorce-usterek.test.mjs |
| PA-13 | III + I | P1 | w odbiorze | 3c7b173a | izolacja klucza i odmowa dla nieaktywnych sesji | izolacja-polecen.test.mjs, szkic.test.mjs |
| PA-14 | II | P1 | w odbiorze | 7df8f570 | właściwy wpis po restarcie i powrocie do profilu | product-first/recovery.py |
| PA-15 | Lokalna | P1 | otwarte | 1e7cb27f | Centrum potwierdza pełny SHA, build i API nowej integracji | porównaj shaII, warunek wersji w rc2.mjs oraz /alpha/release |
