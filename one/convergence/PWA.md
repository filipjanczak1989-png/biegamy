# One na telefonie: instalacja, aktualizacje i praca bez internetu

Stan na 25.12.2026. Działa tam, gdzie One jest środowiskiem z nazwą (Beta, serwer testowy, `start.mjs --beta`). W laboratorium bez nazwy nie ma ani instalacji, ani pracownika.

## Co dostaje osoba

| Sytuacja | Co widzi |
|---|---|
| Chce mieć One jak aplikację | „Moje konto”, „One na tym urządzeniu”: przycisk „Zainstaluj One”, a na iPhonie krótka instrukcja |
| Otwiera One bez sieci | Stronę „Nie masz teraz połączenia” pod tym samym adresem. Gdy sieć wróci, One otwiera się samo |
| Otwiera One, gdy serwer jest właśnie aktualizowany | „One ma teraz krótką przerwę” i powrót bez jej udziału |
| Ma otwarte One, gdy serwer staje i wstaje | Widok zamyka się po kilku sekundach, jak przy każdym braku kontroli dostępu. Gdy serwer wróci, One otwiera się samo w tej samej roli, bez hasła |
| Ma bardzo słaby zasięg | Po 8 sekundach ciszy stronę zapasową. Każda następna próba czeka dwa razy dłużej, do minuty |
| Chce mieć plan przy sobie w lesie | „Włącz plan bez internetu”: dwa tygodnie planu do przeczytania na stronie zapasowej |
| Ma otwarte One, gdy na serwer wchodzi nowe wydanie | Pasek „Jest nowa wersja One. Dokończ to, co piszesz, i odśwież.” Nic nie przeładowuje się samo |

Bez internetu One niczego nie zapisuje i nie udaje, że zapisało.

## Zasady

1. **Ekrany i dane zawsze z serwera.** Każda odpowiedź ma `no-store`. Pracownik (`/one-sw.js`) zapamiętuje stronę zapasową i jej cztery pliki spod `/zapas/`. Nic więcej nie przechwytuje ani nie zapisuje: ani ekranów One, ani odpowiedzi `/v1`. Dlatego nikt nie zostaje ze starym wydaniem i nic o osobie nie leży w pamięci stron.
2. **Komplet albo nic.** Serwer wpisuje do pracownika sumy SHA-256 pięciu plików. Gdy choć jeden jest z innego wydania, instalacja się nie udaje i zostaje poprzedni pracownik. Strona zapasowa bierze swoje pliki tylko z tego kompletu, bo w czasie przerwy serwer odpowiadałby na nie 502, a przy słabym zasięgu wcale.
3. **Powrót sam, ale nie w pętli.** Strona zapasowa i zamknięty widok wracają do One bez udziału osoby najwyżej raz na minutę. Częściej tylko po stuknięciu.
4. **Jeden pracownik na adres.** Powiadomienia na telefon (M-9, nadal wyłączone) korzystają z tego samego pliku. Po włączeniu serwer dopisze do niego ich część.
5. **Wyłącznik po stronie serwera.** `"offline": false` w `konfiguracja.json` i ponowny start usługi. Telefony przy najbliższym otwarciu wyrejestrują pracownika i skasują stronę zapasową oraz plan. Ustawienie zostaje przy zmianie logowania i zegarków.

## Co leży na urządzeniu

| Co | Gdzie | Kiedy znika |
|---|---|---|
| Strona zapasowa, bez danych osoby | pamięć stron `one-bez-internetu-<skrót>` | gdy zmieni się jej treść albo zadziała wyłącznik |
| Plan na dwa tygodnie, tylko na życzenie | `one-plan-bez-internetu` | po wyłączeniu, po wylogowaniu, na innym koncie, po wyłączniku, a po 14 dniach bez odświeżenia przy najbliższym otwarciu One |

W planie jest rodzaj treningu, dystans albo czas, odcinki, nazwa organizacji i znak, że trening jest zrobiony. Nie ma wyników, ocen, pomiarów, posiłków, bólu, wiadomości ani opisu od trenera. Zamiast opisu osoba czyta „Opis treningu zobaczysz po połączeniu”. W odcinkach może być zadana strefa tętna, o co pytamy prawnika (`DO-KONSULTACJI-PRAWNEJ.md`, część 9).

Plan włącza tylko zawodnik i tylko przy „Zapamiętaj mnie”. Tam, gdzie obowiązują dokumenty, opcja pojawia się dopiero wtedy, gdy polityka prywatności o niej mówi (`ZAPOWIEDZ_PLANU` w `aplikacja.mjs`). Dziś mówi o niej projekt polityki, więc prawnik zobaczy to zdanie razem z resztą.

## Aktualizacja i powrót do starszego wydania

Numer wydania to skrót wszystkiego, co serwer wysyła przeglądarce. Ten sam kod daje ten sam numer na każdym komputerze. Otwarta strona pyta `/wydanie` po powrocie do karty i co kwadrans. Inny numer oznacza pasek, także po cofnięciu wydania na serwerze.

- **Cofnięcie do wydania z tą stroną zapasową** nie wymaga niczego.
- **Cofnięcie do wydania sprzed 25.12.2026** (bez pracownika) też działa: pracownik nadal bierze ekrany z serwera, a strona zapasowa wraca do One, gdy serwer odpowie czymkolwiek poza 502–504. Plan przestaje być odświeżany i znika po 14 dniach przy najbliższym otwarciu strony zapasowej. Kto chce wyczyścić telefony wcześniej, najpierw używa wyłącznika.

## Adres biegamy.run w dniu przejścia

Na tym adresie telefony mają następcę dawnego pracownika (`/sw.js`, `hosting/przejscie/`). Trzyma on zgodę na powiadomienia, której stara aplikacja potrzebuje po powrocie. One go nie zastępuje: gdy go zastanie, nie rejestruje swojego pracownika i strony zapasowej tam nie ma. Osoba, która nigdy nie miała starej aplikacji, dostaje pracownika One. Po powrocie do starej aplikacji zastąpi go jej własny.

## Dowody

- `one/pwa.test.mjs`: numer wydania, komplet plików z sumami, zachowanie bez sieci, przy 502–504 i przy milczeniu, lista zapytań, których pracownik nie dotyka, wyłącznik, treść planu z prawdziwego serwera One, wyjście z konta, warunek z polityki.
- `one/hosting/proba-offline.py` (`node one/convergence/proby.mjs offline`): całość w Chromium przez HTTPS i Caddy, z zatrzymaniem serwera i zmianą wydania.
- `one/hosting/przejscie/proba-pwa.py`: przejście ze starej aplikacji i powrót, bez zmian.

**Niesprawdzone:** prawdziwy iPhone i Android, instalacja z ikony, słaby zasięg w terenie. Należy to do odbioru telefonu (B11).
