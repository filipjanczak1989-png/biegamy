# Never Lose a Run VIII · Trust but Verify

[Odbiór One i reprodukcje](ONE.md) zakończono przed próbami głosu. One `db5785954e252a2d7feb81374f271eba37c54613`. Własna gałąź QA, bez zmian produktu.

| Obszar | Decyzja | Granica wyniku |
|---|---|---|
| Podstawowe One | Warunkowe GO | Dalsze próby Personal Alpha na danych syntetycznych. Zastrzeżenia Wicedyrektora dotyczące historii sprzed zgody pozostają poza tym odbiorem. |
| FIT | Warunkowe GO | 23/23, rozszerzenie 4/6, korekty 5/5. F16 i F20 ostrzegają, ale po zatwierdzeniu dystans z licznika uczestniczy w statystykach. Do decyzji właściciela reguł wyników. |
| Eksport | Warunkowe GO do symulatora | Zero nowych wysyłek przy blokadzie, potwierdzony INT-09. S14 nadal otwarte. Wysłanego planu nie uznawać za wycofany. |
| PWA | PASS laboratoryjny | Aktualizacja i rollback w dwóch profilach Chromium. |
| Lokalny lektor | NO GO dla rozmowy z pamięcią | Po potwierdzonym usunięciu wraca odpowiedź do syntezy. |
| Mikrofon | PASS dla obserwowanych atrap | Brak aktywnego wejścia po STOP. Sprzęt NOT TESTED. |
| Haiku | NO GO | Anulowane pytanie dociera do lokalnej funkcji zastępującej model. Bez wywołań dostawcy. |
| Drugi czytnik | NO GO dla całego przepływu | Po zwolnieniu opóźnionego czytnika stara tura może przejść do modelu. Nie oceniano klasyfikacji tekstu. |

## B · Wiesław V i Alive VI

Cloud III `3279b02d19feefb3417751a7297e0fc08b872757`. Alive VI `6c82db5910b0697935f8be4b2db268a401e06529` przypina starszy rdzeń `1106241dba1abaae9c9e369143dc29b7fe3f0d0b`. [Próba niezmienionego pakietu VI](logs/smoke.txt) obejmowała wejście z makiety, tekst z symulowanym odczytem, odłączenie sieci, ponowne otwarcie, rozmowę i STOP. Zero wywołań fizycznych API. Do sterowania opóźnieniami służy osobny serwer testowy z rzeczywistymi modułami produktu, atrapami modelu, wejścia i wyjścia. Połączenie VI z nowszym rdzeniem przygotowano wyłącznie w laboratorium.

### Ocena adaptacji

1. [Niezmienione 9116ad77](logs/frozen) na SHA Cloud III. HTTP 11/11. Interfejs po 7 i zdarzenia mowy po 2 zaliczeniach zatrzymane na czytniku offline. INCOMPLETE. Oryginał wymaga calls.length do sygnału done, lecz przy skutecznym anulowaniu oczekuje zera wywołań.
2. [Zmiana Cloud III](logs/adapter.diff) usuwa ten warunek, bez zmiany asercji. **Zasadna dla tej sprzeczności**. [Pierwszy przebieg](logs/adapted) HTTP 11/11, mowa 12/12, interfejs po 5 przypadkach INCOMPLETE, tym razem oczekiwanie na blocked, przyczyna nieustalona. [Osobna powtórka](logs/retry) 27/27. Nie przypisujemy kompletu pierwszej próbie.
3. Dowolny kończący się /turn nie musi być właściwą odpowiedzią. [Ściślejszy tester](strict.py) wiąże done z akcją ask i obsługuje zdarzenia Playwright podczas czekania. [Wynik](logs/strict) po 2/2 offline w interfejsie i trybie mowy. Przy wstrzymanym czytniku zero wywołań, przy już wywołanym modelu jedno i brak późnej odpowiedzi. Ta kontrola nie obejmuje drugiej karty.

### P0 · odtworzenie i wynik

[Wszystkie liczniki](logs/voice.txt). W każdej kolumnie osobny zestaw 18 scenariuszy. Wiersze poniżej są rozłącznymi próbami.

| Scenariusz | [Oryginalny VII na Cloud III](logs/original.jsonl) | [VI z przypiętym rdzeniem](logs/stock-vi.jsonl) | [VI + Cloud III](logs/joint-vi.jsonl) |
|---|---:|---:|---:|
| STOP offline z dodatkową kartą, wywołanie i historia | 6/6 | 6/6 | 6/6 |
| Z tego marker w kolejnej turze | 6/6 | 0/6 | 0/6 |
| Cofnięcie offline, wywołanie i historia | 1/1 | 1/1 | 1/1 |
| deleteAll z API lub UI, późna synteza, historia i następny kontekst | 2/2 | 2/2 | 2/2 |
| Osiem kontroli anulowania bez wywołania | 8/8 | 8/8 | 8/8 |
| Zwykłe pytanie zakończone odpowiedzią | 1/1 | 1/1 | 1/1 |

**P0-1.** Otwórz dwa widoki w jednym profilu. W A zatrzymaj czytnik po syntetycznej wypowiedzi z markerem Szafir. Zablokuj /turn tylko w A, ustaw stan offline i kliknij STOP. Zwolnij czytnik. Powtórz z trzema i pięcioma kartami, drugim oknem, innym kontem w B i odzyskaniem łączności. A milczy, ale powstaje rezerwacja, wywołanie i wpis historii. Również przy cofnięciu zgody offline. Osobny kontekst Chromium, jedna karta, STOP online, cofnięcie online, przełączenie konta w A, zamknięcie, odświeżenie i forget chronią w tych próbach. Inne konto w B nie oznacza ujawnienia mu tekstu. Kod lets-talk/server.mjs grupuje kanały według ciasteczka i wysyła pytanie o obecność do wszystkich strumieni grupy. Oczekiwane potwierdzenie ważności wyłącznie przez inicjatora tury.

**P0-2.** Przy zatrzymanym czytniku wybierz w B Pamięć → Kopia i usuwanie → Usuń całą pamięć → Potwierdzam. Po komunikacie „Pamięć usunięta” zwolnij czytnik. Odpowiedź wraca do A. Osobny POST /memory deleteAll daje ten sam skutek. Wymagać unieważnienia starszych tur danego konta przed rezerwacją, modelem, zapisem historii i odczytem. Brak markera w wykazie wspomnień nie wyklucza go w historii.

Wszystkie końcowe salda rezerwacji wynosiły zero. W błędnych turach przy wejściu do atrapy obserwowano niezerowe rezerwacje. Koszt rzeczywisty zero. requests to próby klienta, calls i peak są mierzone przed sondą kolejnego kontekstu, events obejmuje samą sondę. Nie używano prywatnych nagrań, sprzętu ani płatnego API.

### Powtórzenie B

W czystej kopii z pustym logs i ustawionym d jak w części A. Najpierw bash prepare-voice.sh. Z katalogu vii uruchom niezmieniony tester, potem wróć do viii.

```bash
(cd ../vii && python3 multi.py "$d/pkg/wieslaw-lab/wieslaw-4" iii "$d/vi-alive" positive solo two three five window isolated other offlineRevoke deleteAll uiDelete revoke forget online account close reload recover) >logs/original.jsonl
bash race.sh
python3 strict.py
python3 smoke.py
bash vi.sh
```

Powtórka po timeout to ponowne wywołanie iii/check.py bez --voice z kopii adapted w race.sh. Zachowaj pierwsze logi, zbierz drugie w logs/retry, następnie python3 voice-report.py. Pierwsza próba portu VI [first6.py](first6.py) pominęła visual.mjs, przez co [stock](logs/stock.jsonl) i [joint](logs/joint.jsonl) są INCOMPLETE. [Oddzielny adapter](alive6.py) udostępnia oryginalny visual.mjs i czyta jego ucho i usta. Zmiany dotyczą tylko laboratorium. Wyniki przerwanych prób nie wchodzą do 54 obserwacji.

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
