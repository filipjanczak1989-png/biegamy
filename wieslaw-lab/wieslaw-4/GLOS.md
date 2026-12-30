# GIVE HIM A VOICE • rozmowa głosowa z Wiesławem na Windows

Kontynuacja ONE BUTTON IV (`871b44ffbeca7209ba9b59f69a99fa7d5c2b9c6f`). Wszystko w `wieslaw-lab/`. Pamięć, charakter `dna-2`, poprawki RC XXIII, Sports Brain 1.4.6 i ochrona są bez zmian.

Wyniki pochodzą z atrap mikrofonu i lektora, symulatora i prawdziwego Chromium na Linuksie. **Fizyczny mikrofon, głośnik, głosy Microsoft Adam i Paulina oraz Chrome na Windows nie były tu uruchamiane.** Dostawa jest przygotowana do próby sprzętowej; jej wynik to dopiero próba Astry Lokalnej.

## Co zgłosił Wicedyrektor i co się zmieniło

`napisz()` poza aktywną sesją głosową zapisywało odpowiedź bez lektora. Teraz odpowiedź na wiadomość wpisaną czyta sam lektor, osobną drogą, która nie ma dostępu do mikrofonu.

## Trzy sposoby rozmowy

| Tryb | Wejście | Odpowiedź | Mikrofon |
|---|---|---|---|
| Piszę i czytam (`pisze`) | klawiatura | na ekranie | nigdy; przycisk rozmowy znika, a wywołany i tak niczego nie otwiera |
| Piszę, Wiesław odpowiada głosem (`pisze-glos`) | klawiatura | na ekranie i głosem | nigdy |
| Rozmawiam swobodnie jednym przyciskiem (`rozmowa`) | głos albo klawiatura | głosem | tylko po kliknięciu przycisku; wiadomość wpisana przed rozmową dostaje odpowiedź głosem i rozmowy nie zaczyna |

Wybór jest w widoku technicznym (`/technika.html`, launcher `Start-Glos.cmd`) i zostaje w przeglądarce. Domyślny tryb można podać serwerowi: `Glos.cmd --tryb pisze-glos`. Widok Alive III (pliki Astry II bez zmian) korzysta z tego samego sterownika, więc bierze tryb z wyboru zapisanego w przeglądarce albo z `--tryb`; własnego przełącznika jeszcze nie ma.

Zasady, które pilnuje kod i testy:

1. Tryb pisany nigdy nie uruchamia mikrofonu (1500 losowych kroków na tryb, zero otwarć).
2. Po zakończeniu sesji, STOP i wstrzymaniu mikrofon sam nie wraca (10 minut wirtualnego czasu i spóźnione zdarzenia).
3. Odczyt można przerwać; STOP, nowa wiadomość, zakończenie, zmiana trybu i cofnięcie zgody uciszają go od razu.
4. Spóźniona odpowiedź po STOP albo unieważnieniu nie jest czytana.
5. Komunikat ochrony jest czytany także w trybie `pisze-glos`; milczenie nie jest czytane.

## Głos

Kolejność: Microsoft Adam, potem Paulina, potem inne lokalne głosy polskie. Wybór ręczny (lista „Głos lektora”) ma pierwszeństwo i zostaje w przeglądarce. Głosy sieciowe nie są używane.

## Test lektora bez mikrofonu

„Ustawienia rozmowy” → „Test lektora (bez mikrofonu)”. Czyta jedno zdanie i podaje nazwę głosu, czas do pierwszego dźwięku i czas całości albo kod błędu. Nie dotyka rozpoznawania mowy. W trakcie sesji głosowej odmawia. Obok jest „Sprawdź gotowość rozpoznawania (bez włączania mikrofonu)”: pyta Chrome o lokalny pakiet pl-PL i o uprawnienie, mikrofonu nie otwiera.

## Instrukcja diagnostyczna

„Diagnostyka mowy” pokazuje początek, pierwszy dźwięk, koniec i błędy syntezy oraz początek, koniec i błędy rozpoznawania. Bez treści rozmowy: tylko czasy, długości i kody. „Kopiuj do schowka” dodaje wersję przeglądarki, listę głosów, tryb i liczniki; to jest zapis do odesłania.

| Objaw | Co widać w diagnostyce | Co zrobić |
|---|---|---|
| Test lektora: „Brak lokalnego polskiego głosu” | `synteza brak głosu` | Windows: Ustawienia → Czas i język → Mowa → dodaj głos polski (Adam albo Paulina); zamknij i otwórz Chrome |
| Test mówi „Lektor działa”, a nic nie słychać | `początek`, `dźwięk ruszył`, `koniec` | głośność, urządzenie wyjściowe Windows, wyciszona karta Chrome |
| `BŁĄD kod=not-allowed` | zaraz po `początek` | Chrome blokuje odczyt bez wcześniejszego kliknięcia w stronę; kliknij stronę i powtórz |
| `BŁĄD kod=brak-zakonczenia` | `początek` bez `koniec` przez co najmniej 12 s | silnik mowy nie zgłasza końca; zmień głos, uruchom Chrome ponownie; zapisz kod |
| `BŁĄD kod=audio-busy` albo `audio-hardware` | — | inne programy trzymają urządzenie; sprawdź słuchawki |
| `BŁĄD kod=synthesis-failed`, `voice-unavailable`, `language-unavailable` | — | wybierz drugi głos z listy; zapisz kod |
| Rozmowa głosowa nie rusza, komunikat o pakiecie | brak wpisów `rozpoznawanie` | Chrome nie ma lokalnego pakietu mowy polskiej; użyj trybu „Piszę, Wiesław odpowiada głosem” |
| `rozpoznawanie BŁĄD kod=not-allowed` | — | zezwól stronie na mikrofon (ikona kłódki) |
| `rozpoznawanie BŁĄD kod=audio-capture` | — | brak albo odłączony mikrofon |
| `rozpoznawanie mikrofon w innej karcie` | — | Wiesław słucha w innej karcie; zakończ rozmowę tam |
| Wiele wpisów `rozpoznawanie koniec` i `początek` pod rząd | — | silnik sam kończy nasłuch po ciszy; po sześciu wznowieniach w 10 s rozmowa się wstrzymuje i mówi o mikrofonie |

Kody błędów syntezy i rozpoznawania to dosłowne kody przeglądarki. `brak-zakonczenia`, `start` i `zajete` nadaje sterownik.

## Naprawione

| Sprawa | Przed | Po |
|---|---|---|
| Odpowiedź na wiadomość wpisaną poza sesją | tylko na ekranie | czytana w trybach `pisze-glos` i `rozmowa` |
| ZG-01: wynik unieważnionej tury | sterownik zostawał w „przetwarzam” | wstrzymanie z powodem (od IV); w tej dostawie także tura wpisana: widok dostaje pusty zapis `przepadla` i przestaje czekać |
| W4-01: widok Alive III po cofnięciu zgody w trakcie tury | „Myślę…” do odświeżenia strony | wraca do gotowości (pliki Astry II bez zmian) |
| W4-02: utrata sieci, gdy tura czeka na drugi czytnik | jedno wywołanie modelu | zero wywołań: serwer pyta o obecność klienta, czeka najwyżej 500 ms |
| Utrata połączenia po potwierdzeniu obecności | odpowiedź zostawała w rozmowie | drugie pytanie po odpowiedzi modelu; bez potwierdzenia odpowiedź nie trafia do rozmowy (koszt wywołania zostaje policzony) |
| Nasłuch w dwóch kartach naraz | obie karty mogły słuchać | mikrofon trzyma jedna karta (blokada przeglądarki); druga mówi dlaczego i pozwala pisać |
| Wiele kliknięć STOP | każde wysyłało żądanie i dopisywało komunikat | każde ucisza od razu; do serwera idzie jedno żądanie naraz, jeden komunikat; bez sieci jeden zaległy STOP |

### Potwierdzenie obecności klienta (zatwierdzone przez Dyrektora, 500 ms)

Strona trzyma jedno połączenie z serwerem. Przed wywołaniem modelu serwer pyta nim „jesteś?”, strona odpowiada tym samym połączeniem. Odpowiedź zwalnia turę od razu: w próbie w Chromium tura z modelem opóźnionym o 600 ms wróciła po czasie zgodnym z samym modelem, bez dodatkowego czekania. Brak odpowiedzi w 500 ms oznacza brak wywołania modelu. Przeglądarka, która sama zgłasza brak sieci, nie potwierdza. Alarm i STOP nie czekają na obecność. Klient bez kanału (narzędzia testowe) działa jak dotąd; opcja serwera `obecnosc:'wymagana'` zostawia takiego klienta bez modelu.

## Wyniki

| Zestaw | Przed (IV `871b44ff`) | Po |
|---|---|---|
| Testy modułu | 362 zaliczone | 376 zaliczonych |
| Pięć plików, które nie ruszały | nie ruszają | wyjaśnione niżej; z kopią One 1.4.5: 120/120 |
| Próba głosu w Chromium (`proba-glos.mjs`) | — | 30/30 |
| Próba widoku Alive III | 23/23 i zgłoszenie W4-01 | 23/23, W4-01 zamknięte |
| Próba widoku III | 22/22 | 22/22 |
| RC XXIII HTTP i sondy 6/6 | zaliczone | bez zmian |
| Zestaw Astry III, HTTP | 11/11 | 11/11 |
| Zestaw Astry III, przeglądarka | 26/27 | 27/27 z jedną adaptacją atrapy (niżej) |
| Zestaw Astry III, zdarzenia mowy | 11/12 | 12/12 z tą samą adaptacją |

**Pięć plików testowych** (`kontrola5/one.test.mjs`, `pakiet-1.4.4/{objawy,porownanie,zapisy,zaprzeczenia}.test.mjs`) to porównania z zamrożonym One. Wymagają zmiennej `ONE` wskazującej pełną kopię repozytorium One; bez niej import ma adres „undefined”. Nie są zepsute. Z kopią `9ed3b0cb`:

```bash
git worktree add --detach ../one145 9ed3b0cbcf952614b4c6026b0c611b89d56666ab
```

```bash
ONE=$PWD/../one145 node --test wieslaw-lab/kontrola5/one.test.mjs wieslaw-lab/pakiet-1.4.4/objawy.test.mjs wieslaw-lab/pakiet-1.4.4/porownanie.test.mjs wieslaw-lab/pakiet-1.4.4/zapisy.test.mjs wieslaw-lab/pakiet-1.4.4/zaprzeczenia.test.mjs
```

## Dla Astry III

Zestaw `check146/iv/iii/check.py` z `9116ad77`, dzienniki w `wyniki/wieslaw-5/astra3/`.

- **Bez zmian** zestaw przerywa się na próbie „czytnik × utrata sieci” (`barrier timeout`) i dalszych prób nie uruchamia: 7 zaliczonych w przeglądarce, 2 w zdarzeniach mowy, potem przerwanie. Powód jest w atrapie `race.mjs`: sygnał `done` wychodzi tylko wtedy, gdy model został już wywołany (`calls.length`), a kryterium tej samej próby wymaga zera wywołań. Poprawne zachowanie nie może więc w niej dojść do sprawdzenia.
- **Z jedną adaptacją** (`if(lost&&!first&&!finished)`, bez `calls.length`; skrypt `regresja-rc/astra3.sh` robi ją na kopii) kryteria zostają jej: 27/27 i 12/12.
- Prośba: przyjąć tę zmianę w atrapie albo wskazać inną. Wyniku 27/27 na niezmienionym zestawie nie ogłaszam.
- Druga rzecz o atrapie: w czasie blokującego `read()` Playwright nie przepuszcza nowych żądań strony. Dlatego kanał obecności jest jednym połączeniem dwukierunkowym, a nie osobnym żądaniem.
- Do próby fizycznej: wskaźnik mikrofonu Chrome i Windows po STOP, po zakończeniu, w trybach pisanych i w drugiej karcie; echo z głośników; zachowanie blokady kart przy dwóch oknach i dwóch profilach Chrome (blokada działa w obrębie jednego profilu).

## Dla Astry II

Widok Alive III działa bez zmian w plikach. Kontrakt na następną wersję widoku:

1. **Przełącznik trybu.** `controller.tryb()` zwraca `pisze`, `pisze-glos` albo `rozmowa`; `controller.ustawTryb(x)` zmienia tryb (wyjście z `rozmowa` kończy sesję głosową). Nazwy dla ludzi: `TRYBY` z `sterownik.mjs`. Stan z `naStan` niesie pole `tryb`. W trybach pisanych `kliknij()` nie otwiera mikrofonu i wysyła zdarzenie `{rodzaj:'tryb', tekst}`; przycisk rozmowy warto wtedy ukryć. Wybór zapisz pod kluczem `wieslaw-tryb` w `localStorage`, wtedy sterownik podejmie go sam po odświeżeniu.
2. **W4-01.** Od tej dostawy sterownik po turze unieważnionej woła `naZapis({kto:'wieslaw', tekst:'', cisza:true, przepadla:true})`. Obecny widok zeruje wtedy `pending`, więc „Myślę…” znika. Docelowo: pokazać przy `przepadla` zdanie w rodzaju „Ta odpowiedź przepadła”, a `pending` zerować także w miejscu, gdzie `pytaj` zwraca `{stale:true}`.
3. **Odczyt poza sesją.** `naStan` może teraz mieć `mowienie:true` przy stanie `gotowy`, `zakonczona` albo `wstrzymana` (lektor czyta odpowiedź na wiadomość wpisaną). Mimika „mówi” powinna iść za `mowienie`, a nie tylko za stanem `odpowiadam`. `controller.przerwij()` przerywa także ten odczyt.
4. **Test lektora i dziennik.** `controller.testLektora()` zwraca obietnicę `{wynik, glos, msDoGlosu, ms, kod}`; `controller.dziennik()` zwraca wpisy `{t, co, faza, …}`; `naDiagnoze(wpis)` przychodzi na bieżąco.
5. **Nowe powody wstrzymania:** `inna-karta`, `tryb` (obok `uniewazniona`, `zgoda`, `polaczenie` z IV).
6. **Usta.** `usta.nazwa()` podaje wybrany głos; `usta.mow` przyjmuje `naStart`. `ustaChrome(face.port)` nadal działa.
7. Skrypt `/obecnosc.mjs` serwer dołącza do strony sam. Nie dotyka widoku.

## Dla Astry Lokalnej: próba sprzętowa

Wymagania: Windows, Node.js 22 LTS albo nowszy, Chrome, głos polski Windows. Bez klucza i bez kosztów.

1. `Start-Glos.cmd`. Otwiera się widok techniczny.
2. „Ustawienia rozmowy” → „Test lektora (bez mikrofonu)”. Zapisz nazwę głosu i oba czasy albo kod błędu. Oczekiwany głos: Microsoft Adam; gdy go nie ma, Paulina.
3. Tryb „Piszę, Wiesław odpowiada głosem”. Napisz „Co mam jutro?”. Odpowiedź ma być słychać. Wskaźnik mikrofonu Chrome i Windows ma być wyłączony przez cały czas.
4. W trakcie dłuższej odpowiedzi kliknij „Przerwij odpowiedź”, potem przy następnej STOP. Głos milknie od razu.
5. Tryb „Piszę i czytam”. Odpowiedź tylko na ekranie, cisza, mikrofon wyłączony.
6. „Sprawdź gotowość rozpoznawania”. Zapisz wynik. Jeśli nie „gotowe”, kroki 7–10 są niewykonalne na tym Chrome; zapisz kod i zakończ na trybie 2.
7. Tryb „Rozmawiam swobodnie”. Bez słuchawek, rozmowa naprzemienna. Kliknij „Porozmawiaj z Wiesławem”, zezwól na mikrofon, powiedz „Co mam jutro?”.
8. „Zakończ rozmowę”. Odczekaj dwie minuty. Wskaźnik mikrofonu nie może wrócić.
9. Otwórz drugą kartę z tym samym adresem, w pierwszej zacznij rozmowę, w drugiej kliknij przycisk rozmowy. Druga ma odmówić z komunikatem o innej karcie.
10. Kliknij STOP kilka razy szybko. Jeden komunikat, mikrofon i lektor wyłączone.
11. „Diagnostyka mowy” → „Kopiuj do schowka” i dołącz zapis do raportu.

Przerwij próbę przy pierwszym aktywnym mikrofonie w trybie pisanym, po STOP albo po zakończeniu. To samo bez sprzętu: `wieslaw-lab\wieslaw-4\Proba-Glos.cmd`.

Żywy Haiku (płatne, decyzja człowieka): `Haiku.ps1 -DpapiFile <plik> -Glos [-Tryb pisze-glos]`. Limity bez zmian.

## Ograniczenia

1. Nic z tej dostawy nie było sprawdzone na fizycznym mikrofonie, głośniku ani w Chrome na Windows.
2. Chrome wymaga wcześniejszego kliknięcia albo naciśnięcia klawisza na stronie, zanim pozwoli na odczyt. Wpisanie wiadomości to spełnia; test lektora też. Odczyt bez żadnego gestu skończy się kodem `not-allowed`.
3. Lokalne rozpoznawanie mowy pl-PL zależy od wersji Chrome i pakietu językowego. Gdy go nie ma, działa tryb 2.
4. Blokada „jedna karta naraz” obejmuje jeden profil Chrome. Dwa profile albo dwie przeglądarki to nadal dwa mikrofony.
5. Widok Alive III nie ma własnego przełącznika trybu ani testu lektora; do czasu zmiany u Astry II służy do tego widok techniczny.
6. Wiadomość wpisana w trybie `rozmowa` przed rozpoczęciem rozmowy jest czytana. Kto chce ciszy, wybiera „Piszę i czytam”.
7. Wynik zestawu Astry III podaję z adaptacją jej atrapy; bez niej zestaw się przerywa.
8. Etapy II–V operacji THE REAL WIESŁAW V (Sports Brain II `249da528`, charakter, redukcja tokenów bez pamięci podręcznej, symulacja 180 dni) nie są częścią tej dostawy.
