# Heritage · stan wyjściowy 301655cd

Odczyt kodu i migracji w repozytorium. Tabela opisuje stan przed podłączeniem laboratorium. Numery testów oznaczają tests/blizna-*. Nie przeprowadzano inspekcji produkcyjnej bazy.

|Funkcja i ekran|Kod, dane i zależności|Kto może co zrobić|Testy, pokrycie One i luka|
|---|---|---|---|
|Profil, karta i ustawienia|profil.html, zawodnik.html loadProfile, athletes, public_athletes, sb.js|właściciel zmienia, obcy tylko publiczna projekcja|494–500, 532. Konto studia nie przenosi zgód ani awatara|
|Znajomi i zaproszenia|zawodnik.html loadFriends, sendFriendFromSearch, friendships, requester_id i addressee_id|adresat przyjmuje lub odrzuca, żadna strona po blokadzie|20261252, brak portu relacji One i testu pary|
|Obserwowanie i filtr|loadFollowing, toggleFollow, follows, 20261253|własny kierunek, obserwowanie nie przyznaje dostępu|460, 513. Brak listy One|
|Tablica, post, zdjęcie|js/spolecznosc-nowa.mjs, profile_posts, migracje 20261250–56, wpisy-zdjecia|własny zapis, publiczny widok po kontroli blokad i moderacji|460, 529, 598. W One brak tablicy, magazynu i moderacji|
|Komentarze, historia|20261253_wpisy_komentarze.sql, js/moderacja.mjs, widoczność wpisu nadrzędnego|autor komentarza, odbiorcy wpisu, obustronne blokady|513–515. Komentarz wpisu nie jest log_comments i nie daje odznaki treningu|
|Pojedynek|zawodnik.html acceptDuel, _calculateDuelScores, duels i training_logs|uczestnicy, decyzja adresata, od akceptacji 3–60 dób|brak portu i testu One. km, liczba biegów dodatnich, najlepsze tempo od 5 km|
|Cel startowy|saveGoal, sb.js czytajRaceGoals, athletes.race_goals, races, impreza_klucz|właściciel, uszkodzonych danych nie nadpisujemy|87, 606d. one/cele.mjs tylko dystans tygodnia, brak synchronizacji wydarzeń|
|Wyzwania|wyzwania.html, sb.js i supabase/functions/_shared/wyzwania.mjs, training_logs|własne, tydzień od poniedziałku, miesiąc od pierwszego dnia Warszawy|64, 90, 437, wyzwania.test.js. One wymaga oddzielnych filtrów okresu|
|Odznaki|odznaki.html, js/odznaki-katalog.js, _checkBadgeRules, achievements|własna historia, z_bazy tylko serwer, bez_reguly ukryte|455, 484, one/los-medalu.test.mjs. one/odznaki.mjs nie przenosi tempa, feel ani relacji. Błąd odczytu urodzin kończy reguły przed sekcją społeczną|
|Miasto Dobra, firmy i drużyny|miasto*.html, js/miasto*.mjs, akcja_firmy, assets/miasto|publiczna mapa, zarządzanie oddzielne|206, 214, 240. Brak historycznych przypisań w One|
|Dla Fabianka|dla-fabianka.html, js/akcja.mjs, js/odznaki-akcji.mjs, akcja-licznik, migracje 20261102 i 20261210|wkład własny, próba oddzielna, progi zachowane|99, 100, 105, one/akcje.test.mjs. Licznik kontrolny bez zapisów i wpłat|
|Bieg Mikołajkowy i kolejne biegi|bieg.html, js/bieg.mjs, akcja_bieg, 20261219 zamrożenie|uczestnik, organizator, ranking GPS odrębny od ukończenia|329 i testy akcja-bieg. Brak autoryzowanych migawek i wyników w One|
|#100kmDlaKasi i Razem|zawodnik.html WYZWANIA, _odznakaWOknie, achievements|15.08–20.09.2026, 100 i 1 km, kontrola daty wpisu i przyznania|455, one/odznaki.mjs. Po zamknięciu wyłącznie historia|
|Pozostałe wydarzenia|kalendarz.html, races.html, js/wyniki-api.js, race_signups|własny zapis, zgłoszenie nie oznacza ukończenia|87, 110, 111. Bez odczytu bazy nie ustalać frekwencji ani statusów|

Granica z Astrą obejmuje wyłącznie propozycję odczytu zatwierdzonych rewizji aktywności. Nie zapisujemy do treningów, dziennika, sesji One, achievements, profili ani tabel oryginału. Nie wolno używać syntetycznych wyników jako dowodu praw historycznych.
