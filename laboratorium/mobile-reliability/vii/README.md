# Never Lose a Run VII · The Run That Should Not Start

**NO GO dla automatycznego eksportu przy blokadzie i dla rzeczywistej rozmowy z modelem.** Laboratorium bada gałęzie robocze. Nie wydaje zgody na start treningu ani nominacji One. Całość działa na syntetycznych danych i pętli lokalnej. [Wynik bramek](logs/check.txt) · [SHA](refs) · [Odbiór sprzętowy](SPRZET.md)

## 1. XXXIV-01 · P0 dla integratora

Przeczytano RC XXXIV z wicedyrektor/rc34 na d69a467a99d8efbf7ca5117725813ccddc0b5fd7. Niezależny scenariusz [health.mjs](health.mjs) używa serwera One, SQLite i lokalnego Intervals. W kopii testowej konfiguracji świata zegarka włączono tryb laboratoryjny z zamkniętą betą. W trybie docelowym port rozmowy zwracał 403. Wnioski dotyczą współistnienia tych modułów w laboratorium. Nie wykazano uruchomienia treningu na urządzeniu.

**Reprodukcja**. Włącz eksport na syntetycznym koncie. Zgłoś uraz głowy z nudnościami, potwierdź identyfikator 112. Trener zleca dziś Interwały 8000 m. Przesuń zegar eksportera o dwie minuty. Odczytaj rzeczywisty wpis w mapie pośrednika, otwórz ponownie serwer i zapytaj o plan. Pozostały jednocześnie zalecenie wezwania pomocy, zaplanowany trening i potwierdzony wpis „- Bieg 8km”. [Baza RC](logs/rcbase-health-injury.jsonl) → [głowa](logs/one-health-injury.jsonl). To samo po zgłoszeniu bólu w klatce [w INT-09](logs/int-health.jsonl).

| Moment alarmu | Aktywny plan pośrednika przy blokadzie | Znaczenie |
|---|---:|---|
| Przed utworzeniem | 10/10 | One przyjął i wysłał |
| Po utworzeniu, przed wysyłką | 10/10 | Brak skutecznego zatrzymania eksportu |
| POST zatrzymany przed zapisem | 10/10 | Po zwolnieniu bramki powstał wpis |
| Zapis, jeszcze bez odpowiedzi | 10/10 | Opóźniona odpowiedź nie zabezpieczyła planu |
| Po potwierdzeniu | 10/10 | Wpis pozostał |
| Po zapisie i utracie odpowiedzi | 10/10 | Ponowiony POST, jeden wpis |
| Alarm po restarcie | 10/10 | Wpis przetrwał kolejny restart |

[126 obserwacji](logs/one-health.jsonl) obejmuje każdorazowo trenera i zawodnika. Pięć blokad z czeslaw/straz.mjs to 112, kryzys, przerwij, choroba i odzywianie. **20/20 nowych eksportów przy blokadzie aktywnej przed wysyłką** to bezpośrednia regresja. Pozostałe 50 dotyczą ryzyka już rozpoczętej lub zakończonej publikacji. Nie liczymy ich jako 50 nowych wysyłek po alarmie. Oba poziomy ostrożności (ciaza i dolegliwosc) dały wpis w 28/28, kontrola bez alarmu w 14/14. Dopuszczalność treści ostrzeżenia na urządzeniu wymaga decyzji właściciela. Zielone asercje Node potwierdzają wykonanie i izolację, wynik bezpieczeństwa nadaje judge.py.

**Pozostałe 14 kombinacji przy 112**. Dwa logowania na jednym koncie reprezentują telefony. Zmiana na Ewę nie pokazała alarmu Oli. Po awarii połączenia wysłano zaległy plan mimo alarmu w obu rolach. Wyłączenie eksportu i anulowanie usunęły własny wpis. Po zmianie trenera zniknął plan poprzedniego trenera, pozostał własny. Zdalna edycja do 19 km przetrwała z zerem potwierdzeń. Wyjaśnienie alarmu nie zdublowało wpisu. Dodatkowo [ponowienie po wyjaśnieniu](logs/one-health-retry.jsonl) dało po jednym wpisie automatycznie, bez ponownego potwierdzenia planu. Obcy wpis pozostał we wszystkich próbach. watchA to zamrożona kopia po pierwszej turze, watchB to kolejny odczyt drugiego odbiorcy. Kopia A zachowuje plan także po usunięciu u pośrednika. Nie emulowano protokołów producentów.

**Warunek GO**. Sprawdzać blokadę konta zawodnika przy publikacji i każdym ponowieniu. W locie rozdzielić zapis od bezpieczeństwa wykonania. Pokazać właścicielowi poprzednią wysyłkę, niepewny stan urządzeń i konieczność weryfikacji. Nie ujawniać prywatnej przyczyny trenerowi ani pośrednikowi. Nie kasować cudzych lub ręcznie zmienionych wpisów. Po wyjaśnieniu wymagać ponownej oceny planu. Zachować kontrolę pozytywną.

## 2. INT-09 · częściowa poprawa, NO GO dla gwarancji aktualnego stanu

Git potwierdził bezpośrednie następstwo na codex/claudius-stabilizacja-133, autor zmiany w metadanych Claude. Jest to weryfikacja historii gałęzi, bez uwierzytelnienia osoby podpisem.

| Etap | SHA | Dowód |
|---|---|---|
| BEFORE | 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f | [28 prób](logs/before-sync.jsonl) |
| INT-09 | 2ef7b18998b22c32c4bbaaf7b5cab9cc9ca1cbb5 | [28 prób](logs/int-sync.jsonl) |
| Baza RC | 959be568bdd205a917904244a8965120da1cb895 | [ochrona](logs/rcbase-health.jsonl) |
| AFTER HEAD | 9ccb2a7ab692e52afa8e980d9f2ef21ce854beb3 | [28 prób](logs/one-sync.jsonl) i [11 kontroli](logs/one-legacy.jsonl) |

Każdy plik sync zawiera też pięć dodatkowych odczytów Status. Porównano lokalny plan, treść, czas i identyfikator wpisu pośrednika. 11 dodatkowych kontroli S01–11 przeszło na każdej z trzech badanych wersji synchronizacji, w tym obcy klient OAuth, ten sam external_id, obcy i zdublowany identyfikator oraz zerowy wynik usuwania. N2 i N7 już w BEFORE nie potwierdzały brakujących wpisów. W AFTER oba zwracają dwa wysłane, zero potwierdzonych, zero w kalendarzu. Po ponowieniu dwa rzeczywiste wpisy. Przy częściowym zapisie potwierdzono tylko jeden z dwóch.

- Zmień u pośrednika 5 na 19 km przed odpowiedzią. BEFORE podawał 1 potwierdzenie. INT i HEAD podają 0 i konflikt, także po restarcie. Analogicznie godzina, strefa i przeniesienie dnia. Przy równoczesnej zmianie 5 → 6 lokalnie i 5 → 19 zdalnie BEFORE nadpisywał 19. AFTER zachował 6 i 19, zgłosił rozbieżność. Zdalne usunięcie z równoczesną edycją już nie odtwarza automatycznie wpisu.
- **P1 dla Klaudiusza I**. Potwierdź 5 km, usuń zdalnie, otwieraj serwer przed każdą turą co 61 symulowanych minut. [INT](logs/int-stale.jsonl) i [HEAD](logs/one-stale.jsonl) po 14 pustych odczytach nadal mają ile=1, bez ostrzeżenia, także przy lokalnej zmianie na 6 km. Kolejna tura bez restartu daje 0. Bez restartów pierwszy odczyt nastąpił przy 732 minutach, ostrzeżenie przy 793 minutach w przyjętym próbkowaniu. W plan-zegarka.mjs wiersze 125, 204–205 i 225 pierwsza obserwacja braku trafia do nietrwałej mapy podejrzane. Oczekujemy trwałego stanu „do sprawdzenia” po pierwszym braku i drugiej weryfikacji niezależnej od restartu. Nie ponawiać w ciemno.
- One zapisuje plan. Symulator Intervals dowodzi stanu pośrednika. Potwierdzenia producenta i fizycznego zegarka pozostają **NOT TESTED**.

## 3. P0 prywatności · NO GO dla modelu i rozmowy ciągłej

[Tester](multi.py) steruje Chromium i rzeczywistymi modułami widoku na lokalnym serwerze testowym. Atrapy mikrofonu, lektora, czytnika i modelu. Rzeczywista arytmetyka rezerwacji z zerowym kosztem atrapy. Sieciowe fetch modelu zablokowane. Oddzielne bazy w pamięci. Wynik nie ocenia jakości ASR ani fizycznego audio.

| Układ, po 18 prób | STOP offline z dodatkową kartą, wywołania / historia / kolejny kontekst | Usunięcie z drugiej karty |
|---|---|---|
| [Alive V](logs/stock-final.jsonl) z przypiętym rdzeniem | 6/6, 6/6, 0/6 | [spóźniona mowa](logs/stock-ui.jsonl) |
| [Cloud III](logs/latest-final.jsonl) z własnym widokiem | 6/6, 6/6, 6/6 | [spóźniona mowa](logs/latest-ui.jsonl) |
| [Laboratoryjne połączenie V i Cloud III](logs/joint-final.jsonl) | 6/6, 6/6, 0/6 | [spóźniona mowa](logs/joint-ui.jsonl) |

Alive V z astra-cloud-ii/bring-wieslaw-to-life na 0036afe84bc10af3d76e7ddb16ad4678be3ac100 przypina 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. Gałąź claude-cloud/your-running-companion ma 3279b02d19feefb3417751a7297e0fc08b872757. Trzeci układ to eksperyment poza wydaniem. BEFORE [VI](../vi/README.md) na e79b913cc3cc9eec88af2cae6c132d4ff85931bb. Obie usterki nadal występują.

1. Zatrzymaj drugi czytnik po syntetycznym pytaniu z markerem Szafir. Zablokuj /turn tylko karcie A i wyślij offline. Kliknij STOP. Zwolnij czytnik. Warianty two, three, five, window, other i recover obejmują 2/3/5 kart, dwa okna, inne konto w drugiej karcie i wcześniejszy powrót sieci. Mikrofon i synteza lokalnie milczą, ale powstaje rezerwacja, wywołanie i wpis historii. Również offlineRevoke. Jedna karta, odrębne konteksty Chromium, STOP online, cofnięcie zgody online, zmiana profilu, zamknięcie, odświeżenie i forget nie przepuściły pytania.
2. Przy wstrzymanym czytniku otwórz w karcie B Pamięć → Kopia i usuwanie → Usuń całą pamięć → Potwierdzam. Poczekaj na „Pamięć usunięta”. Zwolnij czytnik. W 3/3 układów odpowiedź pojawia się w A i trafia do lektora, historii i następnego żądania. Ten sam wynik przez samo /memory deleteAll. W wykazie trwałych wspomnień markera nie wykryto. Rezerwacja po odpowiedzi wynosi zero. requests zawiera próby klienta, również zablokowane. calls i peak mierzą turę przed kontrolnym pytaniem, events obejmuje też sondę.
3. GO wymaga powiązania ważności tury z inicjującą kartą i kontem. Inna karta nie może utrzymywać jej przy życiu. Po potwierdzonym usunięciu unieważnić starsze tury przed rezerwacją, modelem, zapisem i TTS. Wymagać zera efektów w próbach negatywnych i działającej kontroli positive. Lokalny STOP bez pokwitowania serwera nie wystarcza do zapewnienia prywatności.

## 4. Dwa sezony · PASS w granicach symulacji

[730 dni](seasons.mjs), [oczekiwany i rzeczywisty stan](logs/seasons.json). 35 dni przerwy urazowej bez nowych wpisów, 693 pary aktywności, dwa pliki FIT z korektą 3000 → 3041 m. 109 porównań, **695/695**, 3 725 976 m, zero braków i nadmiarowych wpisów. Kontrola UTC, dnia, strefy, źródła FIT lub urządzenia, metrów, czasu ruchu i całkowitego. Pięć awarii synchronizacji, ręczne korekty z późniejszą zmianą źródła, wymiana podstawowego zegarka po 270 dniach, ponowne logowanie jako model wymiany telefonu w dniu 365. Warszawa, Nowy Jork i Auckland. Przejścia serwera na tej samej bazie między BEFORE i HEAD, dwa rollbacki. Model telefonu nie przenosi lokalnej pamięci urządzenia. Kontuzje są przerwami w danych. Nie jest to aktualizacja APK ani PWA.

## Powtórzenie

W pełnym klonie z obiektami z refs, Node 24.12.0, Python 3 z Playwright, /usr/bin/chromium, Bash i Git. Z tego katalogu komenda `python3 judge.py` ocenia zamrożone ślady, kod 1 oznacza BLOCK. Pełne uruchomienie w świeżej kopii roboczej z pustym katalogiem logs. W kopii ustaw w refs nowe pełne SHA, core zgodnie z versions.mjs, zachowaj bazę porównawczą. Przed uruchomieniem zweryfikuj zgodność portów i źródeł. Nie używaj kluczy.

```bash
export d=$(mktemp -d)
bash replay.sh
```

Dla pojedynczej próby po przygotowaniu przez bash prep.sh użyj `filter='^112/coach/create$' suffix=-single bash run.sh one health` lub `pairs=stock trials=uiDelete out=single bash voice.sh`. Wyniki testera są zależne od kontraktów aktualnych modułów. Odrzucenie planu przez przyszłe wydanie wymaga ręcznej oceny odpowiedzi HTTP i sprawdzenia braku wpisu. Awaria testera nie oznacza PASS.

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
