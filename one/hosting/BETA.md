# Zamknięta Beta: od zgody do pierwszych zaproszeń

Dla Filipa. **Nic nie zostało kupione ani uruchomione.** Szczegóły każdego polecenia są w `VPS.md`, a to jest kolejność.

Całą drogę przeszedłem na próbnym serwerze w tym samym trybie, w którym stanie Beta: jeden commit ze zgodą, instalacja, druga lokalizacja, zaproszenia, logowanie, regulamin, kopia, odtworzenie, aktualizacja i powrót (`vps/proba-instalatora.mjs`, 19 kroków). Zastępcze były tylko: kupiony serwer, domena, prawdziwe logowanie i certyfikat.

## Co jest potrzebne od Ciebie

| Co | Koszt | Uwaga |
|---|---|---|
| Serwer: 2 rdzenie, 4 GB, 40 GB, Debian 13, Unia | od około 20 zł brutto miesięcznie (cena z 22.12.2026) | propozycje w `HOSTING.md` |
| Druga lokalizacja kopii u innego dostawcy: SSH i rsync | kilka złotych miesięcznie albo miejsce, które już masz | bez niej One nie wystartuje |
| Świadek usunięć: prywatny temat w aplikacji ntfy na telefonie | 0 zł | jedna linijka po każdym usunięciu konta i raz na dobę |
| Dwa rekordy A w panelu domeny: `test.one` i `one` | 0 zł | strona biegamy.run zostaje bez zmian |
| Trzeci, pusty projekt Supabase do prób | 0 zł, jeśli wstrzymasz stary testowy | jedno polecenie: `one/supabase-test/SUPABASE-TEST.md` |
| Osobna aplikacja w intervals.icu | 0 zł | w zgłoszeniu dwa zakresy: `ACTIVITY:READ` (treningi) i `CALENDAR:WRITE` (plan na zegarek). Stara obsługuje dzisiejszych użytkowników i zostaje nietknięta |
| Regulamin i polityka prywatności | przegląd prawnika | listę pustych miejsc wypisuje `biegamy-one gotowosc beta` |
| Druga osoba do odwołań | | nikt nie rozpatruje odwołania od własnej decyzji |

Trzy decyzje, bez których nie zaczniemy:

1. **Treść trzech zgód na dane o zdrowiu** (`one/dokumenty/ZGODY-ZDROWIE.md`): tętno, odczucia, żywienie. Ekran, odmowa zapisu bez zgody i usuwanie po cofnięciu są gotowe. Kto nie da żadnej zgody, korzysta z całej reszty.
2. **Biegi z pliku FIT i GPX.** Dziś w Becie plik służy tylko do porównania z planem. Zapis do dziennika wymaga Twojej zgody dla konkretnej organizacji.
3. **Wiek** testerów. W projekcie jest 16 albo 18 lat, polecam 18.

## Kolejność

**1. Serwer testowy.** Instalator, druga lokalizacja, Twój profil, operator. Dokładnie według `VPS.md`. Potem:

```bash
biegamy-one gotowosc test
```

Polecenie wypisuje, co działa, czego brakuje i co z tym zrobić. Niczego nie zmienia.

**2. Odbiór na telefonie.** Lista „Sprawdzenie na telefonie” w `VPS.md`: jeden Android, jeden iPhone, jeden zegarek.

**3. Twoja zgoda na Betę.** Jeden commit, który przygotuję po Twoim „tak”. Zmienia dwie rzeczy: otwiera zamek w `decyzje.mjs` i wstawia zatwierdzone dokumenty. Samo otwarcie zamka nie wystarczy: dopóki w dokumentach jest napis PROJEKT albo pusty nawias, serwer odmówi startu.

**4. Ten commit najpierw na teście, potem jako Beta.** Plik logowania powstaje z `przejscie/logowanie-beta.przyklad.json`. Wklejasz do niego klucz publikowalny z panelu Supabase, ten sam, który jest w kodzie strony. Klucza tajnego One nie przyjmie, a w Supabase niczego nie zmieniamy.

```bash
SHA=<40 znaków commita ze zgodą>
biegamy-one wydaj test "$SHA"
bash instaluj.sh --srodowisko beta --domena one.biegamy.run --email TWÓJ@EMAIL --wydanie "$SHA" --logowanie logowanie-beta.json
biegamy-one druga-lokalizacja beta
biegamy-one zapros beta 1              # link dla Ciebie
biegamy-one operator beta <numer konta>
biegamy-one zegarek beta
biegamy-one proba-odtworzenia beta
biegamy-one gotowosc beta
```

**5. Zaproszenia dopiero wtedy, gdy ostatnie polecenie pokaże „Lista jest pełna”.** Partiami po pięć: `biegamy-one zapros beta 5`. Miejsc jest 20.

## Wiadomość do testera

> Cześć! Zapraszam Cię do zamkniętej Bety BiegaMy One. Otwórz ten link na telefonie: [link]. Zaloguj się tym samym e-mailem i hasłem co w BiegaMy.run, przeczytaj regulamin i utwórz profil. Potem wejdź w Konto i podaj mi numer, który zaczyna się od k, a zaproszę Cię do naszej grupy. Zegarek połącz w zakładce Zegarek, ale w starej aplikacji niczego nie rozłączaj, bo to ona liczy kilometry dla Fabianka. Stara aplikacja działa dalej i nic z niej nie znika. Jak coś nie zadziała, po prostu napisz, co klikasz i co widzisz.

## Licznik „Dla Fabianka” w czasie Bety

Licznik jest jeden i prowadzi go stara aplikacja. Zegarek tam połączony zasila go sam, także wtedy, gdy ktoś na co dzień biega już z One. One pokazuje przy trwającej akcji odnośnik do żywego licznika, a nie własną liczbę.

Brakować może tylko tego, co zna samo One, na przykład biegu z pliku GPX. Co kilka dni, a na pewno w ostatnim dniu akcji i następnego dnia:

```bash
biegamy-one przejscie beta licznik
```

Polecenie zapisuje plik SQL i nic nie wykonuje. Plik uruchamiasz sam w edytorze SQL, drugi raz nie dopisze nic. Polecenie mówi cztery rzeczy:

- **ile dopisze** i ile wyłączy, bo stara aplikacja dostała ten sam bieg z zegarka później,
- **ile czeka.** Bieg podobny do wpisu ze starej aplikacji może być tym samym treningiem albo drugim tego dnia. Wie to tylko zawodnik. Pytanie dostaje przy `przejscie beta wczytaj`, a do odpowiedzi trening liczy się raz,
- **ile jest spacerów wpisanych w One z ręki.** Plik ich nie dopisuje, bo tylko ta osoba wie, czy stara aplikacja już je ma. Do akcji wpisuje je tam sama, a tester czyta o tym przed wejściem,
- **co widzi podwójnie w starej bazie.** To Twoja decyzja, plik tego nie rusza.

Gdy na końcu pliku jest mniej wierszy, niż miało być, ktoś w tym czasie dopisał trening. Uruchom `licznik` jeszcze raz.

Dzień po końcu akcji to ostatnia chwila. Potem jej wynik jest historią i polecenie odmówi.

Potrzebna jest do tego rola tylko do odczytu w starej bazie (`biegamy-one przejscie beta rola`), czyli osobna zgoda z `przejscie/DZIEN-PRZEJSCIA.md`.

## Gdy coś się stanie

Powrót do poprzedniego wydania: `biegamy-one cofnij beta`. Gdyby miał zabrać komuś zapisy, polecenie najpierw o tym mówi i niczego nie zmienia. Utrata serwera, brak drugiej lokalizacji i cofnięte dane: rozdział „Gdy coś się stanie” w `VPS.md`. Stara aplikacja działa cały czas obok, więc awaria Bety nikomu nie zabiera treningów.
