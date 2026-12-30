# Never Regress V · BLOCK · laboratorium

[Panel](evidence/index.html) · [Macierz](evidence/matrix.csv) · [12 wersji](evidence/versions.csv) · [IV i wcześniejsze BEFORE](../nr4/README.md)

Produkt 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f jest roboczy. Centralny rejestr 422f8df87290f3bdb258cf93d67a8966fa6dc8e3 wskazuje 1.4.5 na 9ed3b0cbcf952614b4c6026b0c611b89d56666ab. [Odmowa AFTER](evidence/nonnom.log). Narzędzia d20eaaaafbe111ba5bf0d4f9d3aeb38c3f3e26ea i rozszerzenie 12ca9ad66db5e85ea4999ac21a56303e44370a34. SHA pakietu wskazuje kod do odtworzenia. Próby powstawały etapami przed zamrożeniem, także na wcześniejszych wersjach skryptów. Bez zmian produktu.

## Rejestr dla K1

* P1 XXV-01. Chromium, dwa odrębne konta zawodnicze i trener. [1.4.5](evidence/beforeV) i [robocze](evidence/releaseV). Plan jednego dnia, opis bólu i tekst do trenera znikają przy 401 po cofnięciu treningów. W roboczym również po 1800 s, w obu kartach oraz przy [odświeżaniu w tle](evidence/typingV.log). W planie i wiadomości znikało nawet przed kliknięciem. Po zalogowaniu otwórz ponownie ten sam formularz. Oczekiwane wyraźne „nie zapisano”, prywatny szkic, jawne przywrócenie i dokładnie jeden zapis. Bieg 5427 m / 2160 s odzyskany przez „Przywróć ten bieg”. Przy odmowie porownaj nie doszło do wysłania, komunikat mimo to sugeruje sprawdzenie zapisu. Inna osoba nie zobaczyła pól biegu, bólu ani tekstu. Po utracie odpowiedzi po zapisie i ręcznym ponowieniu czterech czynności po jednym wpisie. Osobno potwierdzone 401 i 403 po cofnięciu. Nie utrzymywać starej sesji.
* [Łatka do przeglądu](XXV-01.patch), tylko jako diff. [Próba 6](evidence/patch6) przez podmianę odpowiedzi czterech modułów na localhost w Playwright. 16 scenariuszy i osobny zapis czterech prób podczas edycji. Ograniczony bufor karty do 5 min od edycji lub odmowy, bez automatycznej wysyłki i bez odzyskania zaznaczenia udostępnienia. Nie zastępuje szyfrowanego szkicu biegu. Wymaga przeglądu zmiany relacji podczas sesji, identyfikatora odbiorcy rozmowy po transferze, TTL, utraty karty, nawigacji, pełnego logowania Genesis i ochrony urządzenia współdzielonego. Nie wdrażać bez tych prób. Sesje laboratoryjne z serwera podstawiane przez one-wejscie, ponowne wejście przez przycisk. Bez prawdziwych tożsamości, urządzeń i service workera.
* P0 przed migracją RC3-AKCJA. [Decyzje](evidence/vtrust/undo.log) dają w starej akcji 12 771 zamiast 4257 m. Wyłączenie kopii przywraca zgodność, zmiana na trzy daje niedobór 8514 m. [Zmiana dystansu](evidence/vtrust/edit.log) 5020 zamiast 5021 m, [daty](evidence/vtrust/date.log) 8/11 rozkładów błędnych, [usunięcie](evidence/vtrust/remove.log) po ponowieniu 4257 m w One przy zerze u źródła. [Kolejność](evidence/orderv.log) w 4/12 różne źródło przy stałym dystansie. Warunek zamknięcia to zgodność źródła, decyzji, metrów i okresów również po cofnięciu. K1 i Dyrektor, bez automatycznego wyrównywania. [Ulica Fabianka](evidence/vtrust/deletion4.log) osobno 8/8. Bez wnioskowania o wpłatach.
* [XXIV-01](evidence/smallv/transfer.json). Wszystkie trzy wpisy 4444 m oznaczone sprzed zgody, trener je widzi. Granica historyczna do decyzji Dyrektora. [Raport](evidence/rc19v/report.json) daje trzy INCOMPLETE dawnego klasyfikatora. [Nowe testy](evidence/performed.log) potwierdzają częściowe wykonanie, właściwy filtr i ostrzeżenie w kalendarzu. [SHARED](evidence/lifev.log), [FULL i BUSY](evidence/faultsv2.log) i [TABS](evidence/tabsV.log) przeszły. [Weryfikacja 24–26](evidence/smallv.log) obejmuje sumy kontrolne, statusy baseline, oryginalne mikropróby, granice roku i sezonu. 350 odpowiedzi inflight 401 to odczyt cudzych dowodów.
* [Aktualizacja](evidence/migrationFinal.log) 11 baz, 5 odczytów każdej. Identyfikator biegu, źródło, czas, UTC, dystans, plan, prywatny ból i tekst zachowane. 44 stare sesje odrzucone. Rollback z kopii, bez obietnicy wstecznej zgodności nowej bazy. [Wersje](evidence/allvers) pokazują UI i potwierdzenie biegu przez API, dla bólu i tekstu komunikat UI. Także odrzucone bazy. Dwie pozornie brakujące etykiety skrzynki nadal działają. [1.4.0](evidence/mail-67ac5010.log) pomijała nieprzeczytaną po 31 kolejnych, [1.4.5](evidence/mail-9ed3b0cb.log) i [1.4.6](evidence/mail-6a4315e2.log) pokazują 1, po odczycie 0.
* [Mutacje](evidence/mutv.log) na kopiach stanu po restarcie, 6/6, 0/4 alarmów na poprawnych permutacjach. Pierwsze błędy selektorów i formatu daty, inicjalizacji PostgreSQL, kart oraz iteracje nakładki pozostają w evidence. Pierwsze próby nakładki nie obejmowały wszystkich plików. Nie sumować powtórek. Wiersze grupowe pokrywają się ze szczegółowymi. NOT TESTED oznacza brak nowego rozstrzygnięcia.

## Odtwarzanie

Linux, Node 24.12.0, Python 3.12 z Playwright, Chromium pod /usr/bin/chromium, Git, age, PostgreSQL 17 z BM_PG_BIN i PATH według ../nr4/README.md. Katalog produktu czysty i odrębny. D to absolutna ścieżka .github/doctor w kopii narzędzi. Wyniki poza repo, zawsze nowy katalog. Nie używać -O.

```bash
export TZ=Europe/Warsaw BM_FILM=0 PYTHONDONTWRITEBYTECODE=1
A="$D/nr5"
S=$(git rev-parse HEAD)
R=$(mktemp -d)
python3 "$A/ui.py" "$S" "$R/ui"
python3 "$A/typing_probe.py" "$S"
python3 "$A/mail.py" "$S"
python3 "$A/midnight.py" "$S"
python3 "$A/small.py" "$R/small"
node --no-warnings "$A/integrity.mjs" "$S" >"$R/state"
python3 "$A/mutations.py" "$R/state"
bash "$A/preview.sh" "$S" "$R/preview"
node "$D/trust8.mjs" "$S" "$R/trust"
node "$D/order4.mjs" "$S"
```

Odczytać statusy JSON, również przy kodzie wyjścia 0. Panel.py odtwarza tylko zamrożony raport V. Pełny after.py po nominacji wymaga 11 czystych kopii wg versions.csv w kolejności 134 135 136 137 140 130 124 102 123 133 145 po argumentach SHA i nowym katalogu. Zawiera historyczny profil IV. Do VI użyć procedury VI, która pomija duże obciążenia.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
