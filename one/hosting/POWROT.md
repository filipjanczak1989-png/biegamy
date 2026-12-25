# Trzy powroty

Stan na 25.12.2026, wydanie rozwojowe z gałęzi `codex/one-nastepne`. Wszystko sprawdzone na wymyślonych osobach, na jednym komputerze z Linuksem. Nic nie zostało wykonane na produkcji.

| Co się stało | Powrót | Polecenie | Co może zginąć |
|---|---|---|---|
| Nowe wydanie One działa źle | Poprzednie wydanie One, ten sam serwer | `biegamy-one cofnij beta` | Zwykle nic. Gdy dawny kod nie otworzy nowszych danych, zapisy z czasu po aktualizacji, ale dopiero po Twojej zgodzie |
| Przepadły dane albo cały serwer | Kopia zapasowa | `biegamy-one` na nowym serwerze, `VPS.md`, „Gdy coś się stanie” | Do 6 godzin zapisów, a przy utracie serwera do 7 |
| One nie nadaje się do dalszej pracy | BiegaMy.run | `biegamy-one strona stara`, potem `biegamy-one przejscie beta powrot` | To, czego stara aplikacja nie zna. Raport wymienia to z nazwy i liczby osób |

Usunięte konto nie wraca żadną z tych dróg.

## 1. Poprzednie wydanie One

1. Nieudana aktualizacja wycofuje się sama. Wydanie, które nie wstanie na kopii danych, w ogóle nie dotyka działającej usługi.
2. Przy świadomym powrocie poprzednie wydanie **najpierw wstaje obok, na kopii tego, co jest w bazach teraz**. Gdy wstanie, przełącza się sam kod, a dane zostają.
3. Gdy nie wstanie, polecenie mówi, z której chwili będą dane, i niczego nie zmienia. Dopiero `biegamy-one cofnij beta z-danymi` oddaje dane sprzed aktualizacji. Nowsze bazy leżą odłożone przez 7 dni.
4. Usługa nigdy nie zostaje wyłączona. Gdy poprzednie wydanie nie wstanie na miejscu, wraca to, które pracowało.

### To wydanie a poprzednie, `11ab4418`

Próba prawdziwymi procesami obu wydań: `node one/hosting/proba-wydan.mjs <czysta kopia poprzedniego wydania>`.

| Sytuacja | Wynik |
|---|---|
| Aktualizacja `11ab4418` → to wydanie | Treningi, konta, studio i karnety są, nowe zapisy działają |
| Powrót, gdy nikt nie użył nowości | Sam kod, nic nie ginie |
| Powrót po wizycie z karnetem i po umówionej konsultacji | Sam kod, bez pytania o zgodę. `11ab4418` czyta karnety, a konsultacji nie zna: zostają w bazie, tylko nie widać ich na ekranie. Do następnej aktualizacji czeka pobranie danych i usunięcie konta, bo dawna mapa danych nie zna tej tabeli. Nadzór mówi o tym z nazwy |
| Druga aktualizacja po powrocie | Konsultacja i zajęcia są znowu w kalendarzu |

### To wydanie a zamrożony kandydat `3e2d6845`

Ta sama próba na kopii `3e2d6845`.

| Sytuacja | Wynik |
|---|---|
| Aktualizacja `3e2d6845` → to wydanie | Treningi, konta i studio są, nowe zapisy działają |
| Powrót, gdy nikt nie użył karnetów Studio OS | Sam kod. Zostaje też trening zapisany po aktualizacji. Do następnej aktualizacji czeka pobranie danych i usunięcie konta, bo dawna mapa danych nie zna tabel Studio OS |
| Powrót po pierwszej wizycie z karnetem | `3e2d6845` nie czyta takiej wizyty i zatrzymuje się przy starcie. Polecenie pyta o zgodę, a usługa pracuje bez przerwy. Po zgodzie wracają dane z chwili aktualizacji |
| Druga aktualizacja po powrocie | Działa |

Trzeci wiersz jest nowy. Do tej pory polecenie patrzyło tylko na numer budowy baz, a karnet go nie zmienia, więc powrót zostawiłby wyłączoną usługę.

**Zalecenie na czas Bety:** Studio OS włączyć dopiero wtedy, gdy wydanie przepracuje kilka dni bez niego (`"wylaczone": ["studio-os"]` w `konfiguracja.json`). Do tego czasu powrót nie kosztuje nikogo żadnego zapisu.

Telefony: strona zapasowa zostaje i nie przeszkadza dawnemu wydaniu (`convergence/PWA.md`, „Aktualizacja i powrót do starszego wydania”).

## 2. Kopia zapasowa

Bez zmian w tym wydaniu: `HOSTING.md` („Usunięte konto nie wraca”) i `VPS.md`. Nowe tabele Studio OS i World są w kopii, w mapie danych i w czyszczeniu po usunięciu konta.

## 3. BiegaMy.run

Plan dnia, polecenia i ich kolejność: `przejscie/DZIEN-PRZEJSCIA.md`. Zasady: `one/migracja/MIGRACJA.md`.

- **Wraca:** biegi, plan, wpisy, komentarze, brawa, znajomi, obserwowani, blokady, odznaki.
- **Zostaje w One, z liczbą w raporcie:** odczucia i odpowiedzi trenera, notatki, bloki i szkice, starty, rekordy wpisane, posiłki, rower i siła wpisane ręką.
- **Zostaje w One, bo stara aplikacja tego nie zna:** karnety, rezerwacje i wizyty w studiu, wyniki World, rozmowy z zawodnikami, z trenerem i z Czesławem, cele. Raport bierze te nazwy z mapy danych, więc następny moduł trafi do niego sam.

Studio, które zacznie pracować na Studio OS, nie ma dokąd wrócić. Dla niego powrotem jest punkt 1 albo 2.

## Dowody

```bash
node --test one/hosting-gospodarz.test.mjs one/migracja-powrot.test.mjs
node one/hosting/proba-wydan.mjs <czysta kopia poprzedniego wydania po „node one/instaluj.mjs”>
node one/migracja/polecenie.mjs proba --osob 300
node one/hosting/vps/proba-instalatora.mjs
python3 one/hosting/przejscie/proba-pwa.py
```

**Niesprawdzone:** kupiony serwer, prawdziwe dane, prawdziwy telefon, Windows.
