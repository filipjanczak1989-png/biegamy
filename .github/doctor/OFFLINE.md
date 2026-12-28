# RD-OFFLINE-01 • blokada automatycznego powrotu

Właściciel integracji i sesji — Klaudiusz I. Do sprawdzenia z Astrą III przy obsłudze szkicu. Bez zmiany testów lub produktu.

| Kod z integracji | Próba proby.mjs offline | Wynik |
|---|---|---|
| ea8fa7f424daedb1ae213eaa5b138ef66a346fa4 | pojedyncza | PASS |
| 211ce518e7e7b1ba1bca4412f160e88fb1da61cc | bezpośredni rodzic | PASS |
| 3777ba01cbfb0b77090be78b741bf1ea4798a0b6 | pierwszy następca | FAIL |
| 2f90fa27b03910d5b4f31a9a76145752a083b4e8 | DAILY oraz dwie osobne próby | FAIL w każdej |

Na każdą próbę osobna czysta kopia danego SHA, Linux, Node 24.12.0, Python 3.12.14, Chromium 156.0.8078.79, Caddy, Playwright. W katalogu produktu:

```bash
node one/instaluj.mjs
TZ=Europe/Warsaw BM_FILM=0 BM_CHROMIUM=/usr/bin/google-chrome node one/convergence/proby.mjs offline
```

W laboratorium Cloud użyto systemowego Chromium przez lokalny launcher z flagami --no-sandbox --enable-unsafe-swiftshader --disable-dev-shm-usage. Uruchomienie w czystej przestrzeni testowej, syntetyczny wydawca i dane, HTTPS localhost, pośrednik One. Brak nieoczekiwanych hostów. Nie wyłączaj zabezpieczeń na komputerze użytkownika.

W one/hosting/proba-offline.py:176 po przejściu sekwencji przerwa, start przy odstępie 0 ms strona powinna samoczynnie odzyskać sesję w 60000 ms. Otrzymano:

```
AssertionError: One nie wróciło samo po przerwie 0
PROBA offline            kod 1 · nieoczekiwane brak
```

Osobna kontrpróba z obserwatorem na 2f90fa27. Wskaż absolutną ścieżkę do tego katalogu w DOCTOR. Skrypt nie podmienia funkcji, nie klika przycisku i nie przechwytuje treści wprowadzanych przez użytkownika.

```bash
BM_FILM=0 BM_PROBA_LOKALNA=1 BM_ZRZUT=bez-zapisu BM_AWARIE=1 TZ=Europe/Warsaw node one/convergence/siec.mjs -- python3 -u "$DOCTOR/offline.py"
```

```
RD {'old': True, 'hidden': False, 'events': [], 'offline': True, 'editing': False, 'alpha': False}
AssertionError: One nie wróciło samo po przerwie 0
SIEC wynik polecenia 1 · nieoczekiwane hosty 0
```

Widoczna karta HTTPS w trybie PWA, bez znacznika mobilnej Alfy. Nadal stary dokument, oferta ręcznego biegu widoczna, bez otwartego formularza. Brak one-przerwa i one-wygasla. W one/panel.mjs:1780 udane biegBezSieci kończy kontrolę przed wysłaniem one-przerwa. W one/convergence/pwa.mjs:55 to zdarzenie uruchamia sprawdzanie dostępności, a ochrona details[open] działa dopiero w tym sprawdzaniu. To tłumaczy obserwację. Test nie dowodzi utraty danych ani zachowania fizycznego telefonu.

Odbiór poprawki powinien potwierdzić samoczynny powrót bez edycji przy 0 i 7000 ms, utrzymanie szkicu w trakcie edycji, ponowienie po zamknięciu formularza, ochronę współdzielonego urządzenia oraz dotychczasowe ograniczenie liczby odświeżeń. Zachować całą dotychczasową próbę, łącznie z wariantem odcięcia obserwacji.
