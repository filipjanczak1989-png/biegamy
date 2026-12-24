# Eksport danych i kontrolowana retencja (Privacy Shield II, pkt 4)

## Eksport: `js/eksport-danych.mjs`

Osoba pobiera jeden plik JSON z własnymi danymi. Plik składa przeglądarka, czytając bazę jako zalogowana osoba. Nie ma nowej funkcji na serwerze, klucza serwera ani zapisu w bazie.

Zabezpieczenia, każde przypięte testem `blizna-653`:

- każde zapytanie ma filtr po własnym koncie albo własnym wierszu zawodnika, więc w pliku nie znajdą się cudze wpisy, które baza oddałaby jako publiczne,
- bez poprawnego identyfikatora konta i zawodnika moduł nie pyta bazy wcale,
- na liście źródeł nie ma tabel z tokenami i kluczami, a pola o nazwach z „token”, „key”, „secret” są wycinane nawet wtedy, gdy baza je odda,
- brak tabeli albo brak dostępu nie przerywa eksportu: pozycja trafia do sekcji `pominiete` z powodem, więc plik nie udaje pełnego,
- kolumny profilu są tylko z tych, które zalogowany może czytać według migawki dostępu (inaczej odczyt profilu kończyłby się odmową).

Co jest w pliku: profil, zgody z historią, treningi wykonane i zaplanowane, plany, dane z zegarka (tętno spoczynkowe, HRV, sen, gotowość), zgłoszenia bólu, żywienie, raporty udostępnione przez trenera, odznaki, zapisy i wyniki, kształty tras, wpisy i komentarze, wiadomości z trenerem, powiadomienia, pamięć asystenta, zapisy na bieg wirtualny.

Czego nie ma i dlaczego: notatek trenera o zawodniku i alertów AI dla trenera (osoba nie ma do nich odczytu; wydanie na prośbę mailem, do rozstrzygnięcia z prawnikiem), plików (zdjęcia, zrzuty; plik podaje ich ścieżki, same pliki to osobny krok), danych innych osób.

Stan: moduł i testy gotowe, **niepodpięte**. Podpięcie to przycisk „Pobierz moje dane” w Ustawieniach, grupa Prywatność (`profil.html`), wołający `BM_EKSPORT_DANYCH.zbierz({ sb, konto: _myUserId, zawodnik: _myId })`, a potem `pobierz(window, dane)`; plus wpis w `sw.js` i zdanie w polityce (sekcja 8). Wymaga zgody Dyrektora (`status-wdrozen.md`).

Ograniczenie, o którym trzeba wiedzieć: lista tabel jest w kodzie. Nowa tabela z danymi osoby nie trafi do eksportu sama. Proponuję dopisać to do bramki prywatności razem z podpięciem (tabela wskazująca na osobę musi stać na liście eksportu albo na liście wyjątków, tak jak dziś przy usuwaniu konta).

## Retencja: migracja `20261294_retencja_kontrolowana.sql`

Terminy przechowywania są wierszami w tabeli `retencja_terminy`, nie stałymi w kodzie. Kontrola polega na trzech rzeczach:

1. **Nic nie kasuje się samo.** Migracja niczego nie usuwa i nie zakłada harmonogramu. Każdy termin ma `wlaczone = false`.
2. **Najpierw liczby.** `select * from public.retencja_podglad();` pokazuje dla każdej tabeli, ile wierszy jest po terminie i z kiedy jest najstarszy. Bez treści.
3. **Włączenie po jednym.** Dyrektor włącza konkretną tabelę. Sprzątanie zapisuje, kiedy i ile usunęło.

Dodatkowe zamki: wpisu z nieistniejącą tabelą albo kolumną baza nie przyjmie; tabele `zgody`, `athletes`, `training_logs` i `account_deletions_audit` są wykluczone na sztywno; nazwy są zawsze cytowane, a wartość filtra jest literałem (test z próbą wstrzyknięcia); przeglądarka nie widzi listy i nie woła funkcji.

Propozycje wpisywane przez migrację, wszystkie wyłączone (liczby dni do decyzji, patrz materiał dla prawnika, część 6):

| Tabela | Dni | Uwaga |
|---|---|---|
| `ai_usage_log` | 90 | |
| `client_errors` | 90 | |
| `security_events` | 365 | |
| `notifications` | 90 | |
| `daily_briefs` | 30 | |
| `ai_alerts` | 365 | |
| `wpisy_zdjecia_log` | 90 | |
| `czeslaw_zgloszenia` | 180 | |
| `generator_proby` | 180 | |

Nazwy kolumn czasu dla starszych tabel wziąłem z kodu stron, nie z produkcji. Jeśli któraś się nie zgadza, migracja ten wiersz pomija i wypisuje nazwę tabeli w komunikacie końcowym; nic się wtedy nie psuje, wiersz dopisuje się ręcznie z poprawną kolumną.

Czego retencja celowo nie obejmuje:

- **Ankiety startowe nieprzyjęte.** Wiersz wskazuje skan badań w magazynie plików, a SQL pliku nie usunie. Potrzebna mała funkcja serwera na wzór `wpisy-zdjecia-sprzatanie`: najpierw plik, potem wiersz. Do zrobienia po decyzji o terminie (propozycja 30 dni).
- **Raporty AI i notatki trenera.** Termin zależy od trwania współpracy, nie od wieku wiersza. Osobna reguła po decyzji.
- **Kolejka `storage_cleanup_queue`.** Dziś nic jej nie opróżnia. To nie retencja, tylko brakujące ponawianie; do zrobienia razem z funkcją od ankiet.

Włączenie po zgodzie Dyrektora:

```sql
select * from public.retencja_podglad();
update public.retencja_terminy set wlaczone = true where tabela = 'client_errors';
select public.retencja_sprzataj();
-- dopiero gdy ręczne przebiegi wyglądają dobrze:
select cron.schedule('retencja-doba', '11 3 * * *', $$select public.retencja_sprzataj()$$);
```
