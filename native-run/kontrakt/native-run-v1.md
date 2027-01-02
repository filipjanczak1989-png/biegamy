# Kontrakt native-run-v1

Stan: zamrożony 29.12.2026, uzupełnienie 1 z 30.12.2026. Uzupełnienie nie zmienia zdarzeń, dziennika, wektorów ani znaczenia liczb: dzienniki sprzed niego czyta się tak samo. Lista zmian jest na końcu. Zmienia go tylko Klaudiusz I, osobnym commitem i z nowym numerem. Reszta zespołu zgłasza propozycję w swojej gałęzi, w pliku `PROPOZYCJE.md` obok własnego kodu.

Kod kontraktu: `zdarzenia.mjs` (kształt zdarzeń i dziennika), `wektory.mjs` (przebiegi z ręcznie policzonym wynikiem), `sprawdz.mjs` (porównanie dowolnego silnika z wektorami).

## 1. Zasada

Aktywny trening żyje w natywnej usłudze. Nie zależy od WebView, ekranu, internetu, serwera One ani modelu językowego. Każdy z nich może zniknąć w trakcie biegu, a pomiar trwa.

Dziennik zdarzeń jest prawdą. Stan treningu jest wynikiem policzonym z dziennika i zawsze da się go policzyć od nowa. Silnik jest funkcją: te same zdarzenia dają ten sam wynik, bez zegara, plików i systemu.

## 2. Warstwy

| Warstwa | Odpowiada za | Nie robi |
|---|---|---|
| Ekran (WebView albo natywny) | pokazuje stan, wysyła polecenia człowieka | nie liczy dystansu, nie trzyma stanu treningu |
| Most `most-1` | zamknięta lista poleceń i jeden kształt stanu | nie przyjmuje kodu, adresów ani plików |
| Usługa pomiaru | uprawnienia, GPS, zegar, powiadomienie, zapis, głos | nie zawiera reguł sportowych |
| Dziennik | dopisywanie, suma kontrolna, utrwalenie, odzyskanie | nie poprawia ani nie usuwa wpisów |
| Silnik | dystans, tempo, odcinki, komunikaty z listy | nie zna Androida, plików ani sieci |
| Synchronizacja | wysłanie zakończonego treningu za zgodą | nie działa w trakcie biegu, nie blokuje zakończenia |
| Wiesław | może opisać zakończony trening | nie uruchamia, nie zatrzymuje i nie liczy pomiaru |

## 3. Czas

- `t`: milisekundy od startu sesji, zegar monotoniczny telefonu liczący także sen urządzenia (`elapsedRealtime`). Nigdy się nie cofa. Tylko z niego liczy się czas i tempo.
- `utc`: czas ścienny w milisekundach. Służy do daty treningu i do przerwy po ponownym uruchomieniu telefonu. Zmiana godziny w telefonie nie zmienia wyniku.
- `uruchomienie`: identyfikator uruchomienia telefonu. Po restarcie zegar monotoniczny zaczyna od zera, więc przerwę mierzy `utc`, a wpis dostaje `zegar:"utc"`.

## 4. Zdarzenia

Każde: `{v:1, sesja, nr, t, typ, …}`. `nr` rośnie dokładnie o jeden od 1. `t` nie maleje. Nieznane pole albo typ jest błędem, nie ostrzeżeniem.

| typ | pola | znaczenie |
|---|---|---|
| `start` | `utc, wlasciciel, uruchomienie, rodzaj, plan, aplikacja` | pierwszy wpis. `plan` to pełna kopia `{id, wersja, odcinki}` albo `null` |
| `polozenie` | `lat, lon, dokl` i opcjonalnie `wys, wysDokl, predkosc` | odczyt GPS. `t` to chwila pomiaru, nie dostarczenia |
| `takt` | brak | upływ czasu bez pomiaru. Dzięki niemu brak GPS jest zauważony |
| `pauza`, `wznow`, `okrazenie` | brak | decyzje człowieka |
| `przerwa` | `od, do, powod, zegar` | pomiar nie działał: `proces` albo `restart`. `t` równe `do` |
| `zakoncz` | `utc` | koniec. Potem nie ma już żadnego wpisu |
| `wycofaj` | `utc` | człowiek usuwa trening. Dozwolone też po `zakoncz` |

`sesja`: losowy UUID nadany raz, przy starcie. `wlasciciel`: nieprzezroczysty identyfikator konta One, bez nazwy i adresu e-mail. Zmiana zalogowanego konta w trakcie biegu nie zmienia właściciela.

Odcinek planu: `{rodzaj, metry}` albo `{rodzaj, sekundy}`, opcjonalnie `tempo:[szybkie, wolne]` w s/km. Rodzaje: `rozgrzewka, praca, przerwa, bieg, schlodzenie`. Zmiana planu u trenera w trakcie biegu nie dotyka trwającej sesji.

## 5. Dziennik na telefonie

- Jeden plik na sesję w prywatnym katalogu aplikacji. Wiersz: `suma json\n`, suma to CRC-32 bajtów JSON, osiem cyfr szesnastkowych.
- Tylko dopisywanie. Decyzja człowieka jest utrwalana (`fsync`) przed potwierdzeniem na ekranie. Pomiary najpóźniej co 5 sekund, więc nagłe zabicie procesu zabiera najwyżej 5 sekund.
- Ucięty ostatni wiersz, czyli bez znaku końca, jest pomijany. Pełny wiersz, który się nie zgadza, także ostatni, zatrzymuje odczyt w tym miejscu i jest pokazany człowiekowi. Takiej sesji nie da się wznowić, a pliku nie zmieniamy. Niczego nie zgadujemy i nie „naprawiamy” po cichu.

## 6. Stany sesji

`trwa` ⇄ `pauza` → `zakonczona` → `wycofana`. Gdy ostatni wpis nie jest końcem, a usługa nie działa, sesja jest `przerwana`.

Przerwana sesja czeka na człowieka: **wznów**, **zakończ i zapisz** albo **usuń**. Sama nie rusza dalej i nie blokuje aplikacji. Wznowienie dopisuje `przerwa`, a stan pokazuje, ile trwała.

Jednocześnie trwa najwyżej jedna sesja na telefonie.

## 7. Liczby

| Pole | Znaczenie |
|---|---|
| `czasCalkowityMs` | od startu do końca, z pauzami i przerwami |
| `czasAktywnyMs` | bez pauz i bez przerw w działaniu pomiaru |
| `czasRuchuMs` | czas faktycznego ruchu. `null`, dopóki silnik go nie mierzy. **Nigdy zero zamiast braku** |
| `metryZmierzone` | z kolejnych odczytów GPS |
| `metrySzacowane` | linia prosta przez utratę sygnału do 10 minut, gdy pomiar działał |
| `tempoSrednie` | s/km: `czasAktywnyMs` przez sumę obu dystansów |
| `tempoChwilowe` | s/km z ostatnich 30 sekund. `null` bez świeżego sygnału |

- Utrata sygnału: czas biegnie dalej, dystans z linii prostej jest osobną liczbą. Prosta jest krótsza niż droga, więc wynik może być zaniżony i ekran to mówi.
- Przerwa w działaniu (zabity proces, restart): ani czas, ani dystans nie wchodzą do tempa. Obie wielkości są w `przerwy`.
- Odczyt gorszy niż 30 m, skok ponad 12 m/s i ruch w czasie pauzy nie dodają dystansu.
- Stanie w miejscu nie może nabijać metrów: przesunięcie liczy się od `max(4 m, połowa dokładności)`.

Progi są stałymi w silniku. Zmienia je NR-01 na podstawie wektorów albo nagrań z telefonu, nigdy po to, żeby zaliczyć test.

## 8. Komunikaty głosowe

Silnik zwraca kod z listy, a tekst układa jedna funkcja. Model językowy w tym nie uczestniczy.

`kilometr, brak-sygnalu, sygnal-wrocil, za-szybko, za-wolno, w-tempie, koniec-odcinka-za, odcinek, koniec-planu, pauza, wznowienie, przerwa, koniec`

- Brak GPS: jeden komunikat po 15 sekundach bez odczytu, jeden po powrocie.
- Tempo: komunikat dopiero po 10 sekundach poza zakresem. Powtórka najwcześniej po 60 sekundach, najwyżej dwie na odcinek w jedną stronę. Po powrocie jedno „w tempie”.
- Koniec planu nie kończy treningu. Kończy go człowiek.

## 9. Most `most-1`

Polecenia: `stan`, `start {rodzaj, plan}`, `pauza`, `wznow`, `okrazenie`, `zakoncz`, `glos {wlaczony}`, `sesje`, `trening {sesja}`, `wznowPrzerwana {sesja}`, `zakonczPrzerwana {sesja}`, `wycofaj {sesja}`. Odpowiedź: `{v:1, ok, stan|sesje|trening|powod}`.

- `stan` oddaje też `opis {rodzaj, plan}` trwającego treningu z jego dziennika, `glos {wlaczony, stan}`, `przerwana` i `blad`.
- `trening` to wynik zakończonej sesji policzony od nowa z dziennika oraz liczniki próby. Bez punktów trasy.
- Głos jest domyślnie wyłączony. Włącza go człowiek i od razu słyszy próbkę.

- Dostępny tylko dla głównej ramki z zasobów aplikacji.
- `start` i `wznowPrzerwana` działają wyłącznie, gdy aplikacja jest na ekranie, a człowiek udzielił zgody na lokalizację.
- Właściciela i identyfikator sesji nadaje strona natywna. Ekran ich nie podaje.

## 10. Synchronizacja z One (etap B)

- Dopiero po `zakoncz` i po potwierdzeniu człowieka. Klucz idempotencji: `sesja`. Powtórzenie tej samej sesji daje ten sam wynik, nie drugi trening.
- Do One idzie podsumowanie: `utc`, `metry`, `czas` (z `czasCalkowityMs`), `ruch` (z `czasRuchuMs`, a gdy `null`, pola nie ma), informacja o dystansie szacowanym i przerwach.
- **Trasa zostaje na telefonie.** Wysłanie jej wymaga osobnej zgody, której dziś nie ma w One.
- Wycofanie przed wysłaniem kasuje dziennik i zostawia sam identyfikator, żeby sesja nie wróciła. Wycofanie po wysłaniu wysyła też wycofanie do One.
- Ten sam bieg z zegarka i z telefonu to dwa źródła jednego treningu. Obowiązują istniejące reguły duplikatów One.

## 11. Zgodność wersji

Aplikacja czyta dzienniki `v:1` bezterminowo. Nowe pole albo typ zdarzenia oznacza `v:2`. Starsza aplikacja, która widzi nowszą wersję, nie rusza pliku i mówi, że trzeba ją zaktualizować.

## 12. Prywatność i zgody

- Uprawnienia etapu A: dokładna lokalizacja podczas używania, usługa pierwszoplanowa typu lokalizacja, powiadomienia, podtrzymanie procesora. Bez lokalizacji w tle, mikrofonu, kontaktów i internetu. Od 0.6-lab dochodzi internet i stan sieci, wyłącznie dla wysyłki opisanej w `synchro-1.md`; pomiar nadal ich nie potrzebuje.
- Powiadomienie widać przez cały pomiar i ma „Zakończ”.
- W logach systemowych są kody i liczniki. Bez współrzędnych, identyfikatora właściciela i treści planu.
- Kopia zapasowa Androida jest wyłączona dla aplikacji.

## 13. Uzupełnienie 1, 30.12.2026

| Zmiana | Skąd | Punkt |
|---|---|---|
| Pełny ostatni wiersz z błędną sumą to uszkodzenie, nie ucięcie | NR02-04 | 5 |
| Czytnik rozpoznaje nowszą wersję (`wymagaAktualizacji`) i nie rusza pliku | NR02-03 | 11 |
| Odczyt z tej samej chwili co `pauza` należy do biegu, a z tej samej co `wznow` zaczyna nowy ślad | NR-01, P5 | 4 |
| Stan ma `szczegoly`: podział czasu, tempa, bieżący odcinek, luki, jakość pomiaru z oceną `pełna`, `ograniczona`, `słaba`, `brak` | NR-01, P7 | 7 |
| `czasRuchuMs` jest mierzony. `null` zostaje, dopóki nie ma ani metra pomiaru | NR-01 | 7 |
| `sygnal` jest `null` w pauzie i po wycofaniu | NR-01, R6 | 7 |
| Most: `glos`, `trening`, `opis` w stanie | integracja z NR-03 | 9 |
| Obowiązuje też 15 wektorów NR01–NR15 i porównanie ze wzorcem pole po polu (`native-run/zgodnosc/`) | NR-01, P6 | 8 |
| Przed głosem stoi filtr: brak zatwierdzonego celu, sygnał zdrowotny i niepewny GPS uciszają uwagi o tempie | NR-01 | 8 |

Cel tempa zatwierdza człowiek, odpowiadając na pytanie o start planu, który widzi na ekranie.

Odłożone do wersji 2, bo zmieniają zdarzenia: `czujnik` (P1), czas pomiaru w paczkach odczytów (P2), rodzaje `marsz` i `podbieg` (P3), `kontekst` ze zdrowiem i samopoczuciem (P4). Do tego czasu sygnał zdrowotny nie ma w aplikacji przycisku ani wpisu w dzienniku. Filtr go zna, ale nikt go jeszcze nie podaje.

## 14. Uzupełnienie 2, baza 4, 30.12.2026

Zdarzenia, stany i liczby bez zmian. Zmienia się tylko to, jak dziennik leży na dysku i co umie most.

**Zapis na telefonie.** Plik `<sesja>.zapis`: wiersz `BMZ1 <nagłówek w base64>`, potem jeden wiersz base64 na każdy wiersz dziennika.

- Każda sesja ma własny losowy klucz AES-256. Leży w nagłówku zaszyfrowany kluczem Android Keystore, którego nie da się wyjąć z telefonu.
- Każdy wpis to AES-GCM z losową jednorazówką. Podpisane są też skrót nagłówka i numer wpisu, więc wpisu nie da się zmienić, przestawić, powtórzyć ani przenieść do innej sesji.
- W środku jest niezmieniony wiersz dziennika. Reguły ucięcia, uszkodzenia i nowszej wersji z punktu 5 działają tak samo.
- Pisanie wpisu nie woła Keystore. Woła go tylko otwarcie sesji.
- Brak klucza to osobny stan `brak-klucza`. Pliku wtedy nie kasujemy i nie nazywamy uszkodzonym.
- Szyfrowanie chroni pliki aplikacji skopiowane poza telefon. Nie chroni przed kimś, kto ma odblokowany telefon i otworzy aplikację.

**Kopia.** Plik `.biegamy` z wszystkimi treningami, zaszyfrowany hasłem: PBKDF2-HMAC-SHA256, 600 000 powtórzeń, AES-256-GCM. Ucięta, zmieniona i otwarta złym hasłem kopia nie zmienia w telefonie niczego. Przywracanie zastępuje tylko zapis nieczytelny albo taki, który jest dokładnym początkiem zapisu z kopii. Usunięty trening nie wraca.

**Most, nowe polecenia.** `przebieg {sesja}` oddaje `{strefa, zdarzenia, komunikaty}` dla mapy i opowieści po biegu. `oAplikacji` oddaje wersję, odcisk podpisu, model i wersję Androida. `kopia`, `przywroc` i `podsumowanie {sesja}` otwierają okno systemu: hasło i miejsce pliku wybiera człowiek poza stroną.

**Synchronizacja.** Punkt 10 rozwija `synchro-1.md`. Uprawnienia z punktu 12 rozszerza o internet i stan sieci (od 0.6-lab).
