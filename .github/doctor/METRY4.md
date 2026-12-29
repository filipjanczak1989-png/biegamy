# Every Meter Matters • odbiór księgowy

**BLOCK** dla bezstratnego przejścia. Jest to ocena spójności, bez przejęcia decyzji o wydaniu. [Dane prób i błędy](METRY4.txt) · [161 czynności](MACIERZ133.md) · [punkt odniesienia](HISTORIA3.md)

- 1.3.5 d3617f9e8ec7ee3351771a27522d618a5e8830f0, baza Dyrektora, porównanie.
- 1.3.6 0b7b19c182ebc90972280793eb5a30a73c1f9093, bezpośredni potomek, czubek codex/claudius-stabilizacja-133, manifest approved, sequence 15, STAN wskazuje 1.3.6. Główny techniczny obiekt prób.
- P1 REG4 • K1 • INCOMPLETE. Na obu SHA i na codex/claudius-master-integration c26bd6a19c52c076313f540836af1a1dce5f6a26 rejestr wskazuje 50cdf1ccb0f2f9414a4f47531252896050dcc9ca (1.3.3). Nie potwierdzam formalnej nominacji 1.3.6. Zamknięcie wymaga zgodności REJESTR-WYDAN.json, STAN, manifestu i osiągalnego SHA. Nie zmieniałam wpisów.
- Narzędzia 2b58d6918cd88436792301ddd2c73b3dcefb6e63 (wcześniejsza iteracja 1f510daacd3035dd2fab71b4ded050abd2f79fcd). Sekcje status i final-status zawierają kody wyjścia, 1 oznacza niespełnione asercje. Logi skrócone do danych i komunikatów bez ścieżek lokalnych. accounts to ostatni przebieg order4, final-cross4 obejmuje TCX. Powtórki nie zwiększają mianowników.

## Saldo i kryteria odbioru dla Klaudiusza I

Każdy wiersz opisuje osobną bazę albo wariant tej samej historii. Nie sumować różnych wariantów. Wszystkie dane syntetyczne. Miary w metrach, o ile nie podano inaczej.

| Próba | Oczekiwane | Faktyczne | Decyzja |
|---|---:|---:|---|
| RC1-DUP, jeden bieg z ręki i Intervals, obie wersje | 4257 | 4257 | PASS, history3 minimal i decision3, pytanie pozostaje |
| P1 AM4 dwa realne biegi 08 i 20 UTC | 8514 | 4257, potem 8514 | BLOCK przed decyzją według starej asercji. 4257 oczekuje. K1 pokazać oczekującą część i zachować odwracalny wybór. W decision--evening wybór 2→1→2 i ponowienia PASS. Bez dowodu trwałej utraty |
| P0 RC3-AKCJA stare źródło | 4257 | 12 771 | BLOCK, +8514. K1 i Dyrektor, potwierdzić pary i odrębnie zatwierdzić wyłączenie przed przejściem |
| P0 DEL4 dodanie i usunięcie konta | +4257 | 0 | BLOCK, brakuje 4257 |
| P0 DEL4 wycofanie i usunięcie konta | 0 | +4257 | BLOCK, nadmiar 4257 |
| P1 R15 mieszane UTC | 6000 / 3200 | 9200 / 0 | BLOCK, błędny dzień i tydzień, dystans ogółem zgodny |
| P1 SRC4 trzy źródła | 4257 | 4257 | PASS dystansu. BLOCK równoważności źródła w 4 z 6 porównań |

**DEL4, K1.** deletion4 zakłada udział, zapisuje bieg, opcjonalnie wycofuje po odczycie, opcjonalnie odbiera rolę, usuwa przez Genesis i odczytuje saldo z innego konta. Cztery porażki bez końcowego odczytu i cztery poprawne kontrole z odczytem. Wymagać jednakowego anonimowego salda bez otwierania planu, także po odebraniu roli. Testuje wynik, nie diagnozuje wnętrza usuwania danych.

**RC3-AKCJA.** order4 sprawdza każdą z sześciu kolejności zapisów ręcznego, zegarka Intervals i prywatnej Stravy. Każde źródło wnosi 4257 brutto, jeden faktyczny wysiłek 4257. Przed odpowiedzią One wskazuje 0 potwierdzonych kopii, dwie czekające, razem 8514 potencjalnej nadwyżki i 0 brakujących. To samo we wszystkich 12 próbach. SQL Klaudiusza uruchomiony bez zmian w transakcji read only. Dla odczytu kolumn wykonano dodatkowo sam SELECT. licznik_km i kontrola_km zgodne po zaokrągleniu, licznik przed i po identyczny. SQL klasyfikuje dwie kopie jako pewne, do sprawdzenia 0 km. Nie jest to zgoda człowieka.

**P2 PREC4, K1.** SQL pokazuje 8,51 km, raport One czekajaKm 8,52 km. Obie liczby są przybliżeniami. Wymagać rozliczenia przed zaokrągleniem z kwotami w metrach. Nie odejmować wartości ekranowych. city3 dla dwóch źródeł po wyborze zegarka utrzymuje 1195,364 zamiast 1191,107 km. Czerwona próba dokumentuje domyślną politykę pozostawienia, nie awarię świadomego wyłączenia. W suite test migracja-audyt potwierdza osobny wybór wylacz po odpowiedzi i idempotencję na danych syntetycznych. Nie przenosić tej decyzji na prawdziwą akcję.

**SRC4, K1.** Wstaw manual → intervals → strava, migruj po każdym wpisie albo raz na końcu. Paczka wskazuje intervals/i990002, etapowy zachowuje wcześniejszy biegamy. Przy starcie od zegarka rozbieżności nie było. Oczekiwane jednoznaczne źródło lub udokumentowane pierwszeństwo i dostępna historia wszystkich powiązań. Ponowienie po otwarciu baz zachowuje stan. Kolejności dotyczą trzech kanałów starej bazy. Nie potwierdzono zmiany sumy One na tym zestawie.

**R15, K1.** ledger3 mixed --no-copy. W starszej próbce z przewagą przesuniętych godzin trzy poprawne UTC objęto korektą. Poniedziałek 26 X 00:15 stał się niedzielą 23:15, obie 02:15 cofnięto o 120 min. Wymagać zachowania udokumentowanej chwili albo jawnej niepewności. W legacy dwa identyczne lokalne 02:15 pozostają osobne, ale drugie UTC jest o godzinę wcześniejsze. Brak offsetu w źródle, odtworzenie bez dodatkowych informacji INCOMPLETE. missing4 zachowuje oba ID, brak daty poza dziennikiem, wpis z dniem widoczny, PASS. ledger3 late --no-copy --calendar zachowuje 15 ID i 58 654 m, starty i czas, dzień, granice roku, miesiąca, tygodnia, północ, zmianę czasu wiosną i jesienią, zawody i rozgrzewkę. Porównanie miesięcy i dni wyliczone z dziennika, dwie tygodniówki z analizy One. Testy restartu zamykają bazy i ponawiają wczytanie, bez symulowania awarii systemu.

## Pokrycie i ponowienie

- Obie wersje osobno. history3 20/21 zgodnych przed decyzją, wyjątek AM4. decision3 PASS. city3 BLOCK. cross3 PASS. ledger3 late z kopią i bez PASS, mixed i legacy niespełnione.
- 1.3.6 cross4 PASS sald po decyzji 30/30, 22 wymagały decyzji. Trzy źródła starej bazy × pięć istniejących w One (FIT, GPX, TCX jako GPX z pochodzeniem, OCR jako ręczny z pochodzeniem, ręczny) × jedna lub dwie aktywności. Dodatkowo 20 porównań kontraktowych w obu kierunkach. NOT TESTED wszystkie permutacje siedmiu kanałów, sprzęt, rozpoznawanie obrazu i rzeczywiste pliki w cross4. Użyto zatwierdzonego kształtu SQLite. Próby plików produktu osobno w suite.
- 1.3.6 wybrane testy Node 155/155, 0 pominięć, 205,008 s. Narzędzie 135/135, w tym 7 wykrytych mutacji kopii danych oraz kontrola kolejności. NOT TESTED pełna regresja produktu, płatności i produkcja.
- Linux Node 24.12.0, PostgreSQL 17, TZ Europe/Warsaw. Pierwsze instalacje 1.3.5 i 1.3.6 zakończone npm ENOENT dla pamięci podręcznej. Użyto lokalnej zależności World z identycznym lockfile i przygotuj.mjs 42/42 na każdej kopii. Ponowienie instaluj.mjs na 1.3.6 z osobnym cache zakończone 42/42. To nie jest odbiór instalacji od zera.

W osobnej czystej kopii gałęzi narzędzia ustaw D na bezwzględną ścieżkę .github/doctor. W czystej kopii produktu po instalacji, ze środowiskiem według README, wykonaj poniższe polecenia w Bash. Nie zatrzymuj pętli na czerwonej próbie.

```bash
S=$(git rev-parse HEAD)
export TZ=Europe/Warsaw BM_FILM=0
for t in history3 decision3 city3 cross3 cross4 missing4 order4 deletion4; do
  node --no-warnings "$D/$t.mjs" "$S"
  echo "$t $?"
done
node "$D/history3.mjs" "$S" --minimal
node "$D/decision3.mjs" "$S" --evening
for m in late mixed legacy; do node "$D/ledger3.mjs" "$S" "$m" --no-copy; done
node "$D/ledger3.mjs" "$S" late
node "$D/ledger3.mjs" "$S" late --no-copy --calendar
node --test "$D"/*.test.mjs
node --no-warnings --test --test-concurrency=2 one/{rc3-kilometry,rc3-dziennik,rc3-wspolne,convergence-fit,convergence-intervals,ten-sam-bieg,migracja-licznik,migracja-porownanie,skan/zegarek,lapy,migracja-audyt,rc3-korekta-pliki}.test.mjs
```

Następna nominacja z czystej kopii narzędzia. `node .github/doctor/next.mjs --wait /tmp/one-metry` sprawdza dwa rejestry co pięć minut, wybiera nową zgodną sekwencję powyżej 15 i wykonuje DAILY oraz dodatkowe bramki na detached SHA. --once sprawdza jednokrotnie. Wynik --once przed publikacją to brak następnej nominacji. Bez uruchomionego obserwatora. Sama aktualizacja rejestru dla 1.3.5 lub 1.3.6 nie uruchomi powtórki. Wtedy użyć powyższych poleceń. Wycofanie narzędzi przez powrót do 464c65fde90ab2d7491c5f7f847c97e10a7beb7d w oddzielnej kopii. Bez integracji produktu.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
