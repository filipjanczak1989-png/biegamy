# BiegaMy.run K2 · BLOCK dla 461023260eabc63753234a15f107b13ec7edf89b

Gałąź codex/biegamy-run-k2. Kontrola porównawcza na 81b6d790b23fcf7d2c2e5f08b1e6cfef87e7485c. Obie kopie czyste, odłączone od aktywnych gałęzi. Nie uruchamiano migracji produkcyjnych, synchronizacji z usługami, przeliczenia istniejących danych ani zapisu odznak. Nie szacowano strat użytkowników.

## Co działa
Ręczny lub OCR o 07:31 po biegu 07:00–07:30, potem zegarek 19:00–19:30. W obu importerach dwa wiersze po 5 km, 60 min, HR odpowiednio 111 i 155, oba plany zamknięte, 10 km tygodniowo, 10 km licznika i wkładu, kwalifikacja do pierwsze_10km. W bazie porównawczej pozostawało 5 km i HR 155. Jedna aktywność zgłoszona ręcznie po biegu, a potem dosłana z zegarka, prawidłowo daje 5 km. Dwie różne aktywności z zegarka dają 10 km.

## K2-A · nowa regresja, blokada
1. Wpis poranny jak wyżej. Zegarek ma **oba** biegi W1 (07:00) i W2 (19:00).
2. W2 przychodzi pierwszy, potem W1 oddzielnie lub W2 i W1 w kolejnej paczce. Oczekiwano 2 treningów, 10 km, 3600 s. Sync i webhook zwracają sukces, ale są 3 treningi, 15 km, 5400 s. Wkład i suma Dla Fabianka są większe o 5 km. Z wcześniejszymi 35 km reguła dystans_50 trafia do kolejki przy faktycznych 45 km. Zmiana kolejności na W1, W2 usuwa błąd. W jednej paczce W2, W1 sync liczy 10, webhook 15. Przed zmianą suma była 10, lecz W2 podpinano do poranka. Powrót do starej reguły nie rozwiązuje problemu.
3. W _shared/kolizja-importu.mjs warunek wpis_ma_juz_pare (ok. 126–130) blokuje W1, mimo że wpis_sprzed_biegu wyklucza parę wpisu z W2. Sync analizuje paczkę na jednym obrazie wejściowym, webhook odczytuje stan po każdym zdarzeniu. Test blizna-638 (1) wywołuje regułę dwukrotnie z tym samym pojedynczym wpisem. Nie sprawdza skutku pierwszego zapisu.
4. Próby minimum.mjs, osobno-PM-AM, PM-potem-obydwa, K2-odwrotnie, prog.mjs. Kontrole osobno-AM-PM i K2-dwa-importy. Odbiór wymaga zgodności sum **i przypisania W1 do poranka** przy dowolnym podziale i kolejności dostaw.

## K2-B · istniejący problem w sync
powtorka-w-paczce oznacza ręczny wpis po biegu oraz [W1,W1] w jednej odpowiedzi. Wynik sync 10 zamiast 5, webhook 5. Pierwszy rekord rezerwuje cel do wzbogacenia, drugi idzie do insertu przed aktualizacją celu (intervals-sync/index.ts ok. 182–205 i 257–262). Konflikt unikalności pozostawia ręczny wpis i import. Sytuacja syntetyczna, brak dowodu, że dostawca zwraca takie paczki. To inny przypadek niż osobne ponowienia. W każdej z 60 prób ponowienie dwukrotnie tym samym kanałem i raz drugim nie zmieniło już uzyskanego stanu, również gdy był błędny.

## Ograniczenia z dokumentacji i granice
- L1-przed, wpis przed treningiem daje 10 zamiast 5. L2-opozniony, poranny zegarek dosłany po wieczornym ręcznym daje 5 zamiast 10. ten-sam-pozny-zapis ma identyczne dane jak L2, ale oznacza w rzeczywistości jeden bieg. Bez lepszego dowodu nie da się rozróżnić intencji.
- L3-bez-zapisu, null w created_at daje 5 zamiast 10. Przy jednym biegu suma prawidłowa. L4-dwa-reczne, dwa ręczne i wieczorny zegarek dają 15 zamiast 10. ponowienie-historyczne potwierdza, że ponowne dostarczenie już powiązanego identyfikatora nie przywraca drugiego biegu. Zegar przed wpisem ręcznym pozostawia dwa wiersze po dodaniu ręcznego i ponowieniu. Samo dodanie ręczne symuluje zapis, nie wywołuje formularza.
- 23:50–00:20 i wpis pod dniem startu dają 5 km, pod dniem mety 10. Oddzielny bieg rano i przez północ prawidłowo dają 10. W bez-strefy-lokalny importer przelicza start_date_local przez Europe/Warsaw na UTC. Brak strefy w surowym zdarzeniu nie oznacza braku strefy na wejściu reguły.
- Jeden bieg opisany 5 km i 5,04 daje 5, a 5,05 i 5,60 odpowiednio 10,05 i 10,60. Przy 30:00 i 27:00 jest jeden, 26:59 lub brak czasu daje dwa. Zapis 120 s przed końcem daje jeden, 121 s dwa. To progi jawnej polityki ostrożności. Nie uznano każdego odchylenia za nową regresję.

## Odtworzenie
Linux, Node 24.12.0, PostgreSQL 16.16 (initdb, pg_ctl, psql w PATH), Python 3, Git, zwykły użytkownik. Z katalogu czystej kopii kandydata, D wskazuje rozpakowane dowody poza drzewem. Polecenia uruchamiać osobno. Kody 1 przy niespełnionym oczekiwaniu są zamierzone.
```
node --test --test-reporter=tap tests/*kolizja* tests/blizna-{638,444,627a,432,99,436}* tests/odznaki.test.js
node --test "$D/minimum.mjs"
CASE=PM-potem-obydwa bash "$D/start.sh" "$PWD"
CASE=powtorka-w-paczce bash "$D/start.sh" "$PWD"
bash "$D/start.sh" "$PWD"
node "$D/prog.mjs"
(cd "$D" && python3 tabela.py)
```
CASE przyjmuje dowolną nazwę z porownanie.csv. start.sh akceptuje również czystą kopię bazową. prog.mjs odczytuje zapisane wyniki k2.log. Każda linia JSON zawiera źródła, oczekiwanie, pierwszy i końcowy dziennik, odpowiedzi, plany, statystyki, c (licznik), w (wkład), earned (kolejka). Daty względne, strefa Warszawy. Oddzielnie repo.tap 103/103, minimum.tap 2/3, macierz 30 scenariuszy × 2 kanały, 30 odchyleń od faktycznej liczby treningów lub kilometrów. To również świadome rozbieżności dla niejednoznacznych wejść. Porównanie w przedK2.log jest osobnym przebiegiem.

Oryginalny TypeScript obu importerów działa pod Node z lokalnymi adapterami Deno, auth, Supabase i odpowiedzi zegarka. Zapisy treningów obsługuje izolowany PostgreSQL na gnieździe Unix z odtworzonym częściowym indeksem unikalnym. Badane funkcje SQL są wyciągnięte bez zmian z migracji do minimalnego schematu. Testowa akcja obejmuje jednego zawodnika, stawka zero. Reguła _checkBadgeRules pochodzi z zawodnik.html w środowisku testowym repo. Nie testowano zewnętrznego API, pełnej infrastruktury Supabase, faktycznego zapisu odznak, cache strony ani rozliczeń. Próby wstępne odrzucono po błędach adaptera (UUID, komentarze, ścieżka gniazda) i nadpisaniu identyfikatora historycznego przez dane testowe. W załączonych końcowych uruchomieniach zachowano właściwy identyfikator W1.
