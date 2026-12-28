# Telefony: łączenie, odłączanie i granice

Wejście z telefonu na konto Filipa albo Kasi w laboratorium na domowym komputerze. Kod: `brama.mjs`, `parowanie.mjs`, `para.html`, `para.js`.

## Jak to działa

1. Komputer wydaje zaproszenie: `zapros('filip')` albo `zapros('kasia')`. Kod ma dziesięć znaków, żyje dwie minuty, działa raz i należy do jednej osoby. Nowe zaproszenie unieważnia poprzednie. Osiem złych kodów w minucie kasuje wszystkie zaproszenia.
2. Telefon otwiera `https://<adres>/`. Niepołączony trafia na stronę łączenia. Kod wpisuje człowiek. Kodu nie ma w adresie, w obrazku QR ani w dzienniku.
3. Serwer oddaje znak urządzenia w ciasteczku `Secure; HttpOnly; SameSite=Strict`. Skrypt na stronie go nie widzi. W pliku `telefony.json` leży tylko skrót znaku.
4. Wejście na konto: telefon prosi o dowód (`POST /para/dowod`), serwer wydaje go osobie, do której należy urządzenie. Dowód działa raz i otwiera zwykłą sesję.

Telefon nie dostaje e-maila, hasła, sekretu ani kodu z aplikacji. Brama nie przepuszcza logowania hasłem (`/auth/v1`) w żadnej postaci. Nie ma też listy osób do wyboru.

## Czas i odwołanie

| Co | Ile | Kto kończy wcześniej |
|---|---|---|
| Zaproszenie | 2 minuty, jedno użycie | nowe zaproszenie, osiem złych prób |
| Połączenie telefonu | 30 dni, przeżywa ponowne uruchomienie komputera | `odwolaj(nr)` jednego telefonu, `wyloguj(osoba)` wszystkich, przycisk „Odłącz ten telefon” |
| Sesja w One | 30 minut, przedłużana do 12 godzin, potem wraca sama | wylogowanie, odłączenie |
| Usunięcie konta i kopia danych | do 5 minut od połączenia | potem trzeba połączyć telefon jeszcze raz |

Jedna osoba może mieć pięć telefonów naraz. Szósty wypiera najstarszy. Każdy ma własną sesję.

Odwołanie działa od następnego żądania. Telefon bez zasięgu dowie się o nim dopiero, gdy połączy się z komputerem. Do tego czasu może pokazać plan zapisany do czytania bez internetu, jeśli ktoś go włączył.

## Dla BiegaMy Centrum

`brama({dom,dir,tlsDir,nasluch})` zwraca `origin`, `zapros(osoba)`, `telefony()` (numer, osoba, rodzaj urządzenia, daty, bez skrótów), `odwolaj(nr)`, `wyloguj(osoba)`, `aktywne()`, `zamknij()`.

Zmiany wobec poprzedniej bramy: `parowanie()` przyjmuje obiekt `{teraz,plik}`, `POST /para` oddaje 200 z imieniem i rolami zamiast 204, nie ma pól `osobyProbne` ani `bramaParowania`.

## Domowe Wi-Fi

Domyślnie brama słucha wyłącznie na `127.0.0.1`, więc telefon jej nie zobaczy. Adres domowy wymaga dwóch jawnych kroków: `nasluch:{adres,port}` w wywołaniu i tego samego adresu w `BM_ONE_LAN`. Adresy publiczne i `0.0.0.0` są odrzucane.

Zapora Windows, zaufanie do certyfikatu na telefonie i stały adres komputera to decyzje Dyrektora. Kod ich nie zmienia. Kroki opisuje `one/delivery/TELEFONY-II.md` Astry Lokalnej.

Na iPhonie ikona z ekranu początkowego ma własną pamięć, osobną od Safari. Dlatego łączy się telefon po otwarciu z ikony, a nie w Safari.

## Dowody

- `one/zywe/parowanie.test.mjs`: kody, upływ, zgadywanie, dwa telefony, plik, dowód.
- `one/zywe/brama.test.mjs`: prawdziwe HTTPS, dwie osoby, obce konto, odwołanie, ponowne uruchomienie, przeszukanie wszystkiego, co wyszło przez bramę.
- `one/convergence/proba-parowania.py`: Chromium z ekranem telefonu.

Nie sprawdzono na fizycznym telefonie, w Safari ani w domowej sieci.
