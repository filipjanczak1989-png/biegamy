# Odbiór Windows • Personal Alpha • 28 grudnia 2026

Badany SHA One 6dc69308bc083f9a7c6237d6fa47b196776a35fe. Centrum kontrola HTTPS 9608a2e4a4336a6851abe902e636e834387fb55e, głos 4c3b49a1252d24f5523942f81e82a40866d8d54c. Janusz bdb418b829df78005fb10e30f5ac0ad8ee2d4a7c. Node 24.12.0, Python 3.14.2 zamiast referencyjnego 3.12, izolowane Playwright 1.62.0, tzdata 2025.2 oraz pomocnicze FFmpeg i Winldd. Systemowy Chrome. Bez dodatkowej przeglądarki. Dane syntetyczne. Zachować obecne repozytoria, profil i bazy. Powrót przez Zaawansowane → Wydania One po zamknięciu One.

## Janusz

Pierwszy standard 20261228-135004-db8948 INCOMPLETE. Przy ledger i explore Windows odmówił podmiany run.tmp → run.json. Wznowienie przez --resume z weryfikacją starych dowodów, bez równoległego czytania run.json, 20261228-141840-fb12e5. Wszystkie sześć zadań DONE, nadal INCOMPLETE. G,L,M,N,O bez kompletu, pozostałe REVIEW. Dziewięć kroków do przeglądu, nie dziewięć potwierdzonych usterek. Nie zmieniano kryteriów kontroli. Raport standardowy obejmuje aplikację One w środowisku testowym Janusza, bez adaptera nakładanego przez Centrum.

* Oba konta — przekroczono 12 s przy wyszukiwaniu details z „Wszystkie narzędzia”. Sprawdzić zgodność selektora z uproszczonym widokiem.
* Filip — plan jutro osiągnięty. Brak „Zapytaj” w oczekiwanym miejscu. Przy ręcznym biegu liczba pasujących wpisów 0 → 0 w chwili kontroli. Ekran „Zapis niepotwierdzony” zamiast „Bieg zapisany”. Brak potwierdzonego powrotu do dnia. Czas sekwencji 94,27 s, kryterium ukończenia w 120 s niespełnione.
* Kasia — przesunięcie, podsumowanie, medal i powrót osiągnięte. Przekroczono limit oczekiwania na odblokowanie strony po zapisie, wyszukanie „Jak poszło” i reakcję. Czas 199,44 s.
* Eksploracja bez znajomości ścieżek — znaleziono dodawanie biegu i jutro, brak potwierdzenia znalezienia pytania do Wiesława i medali. W próbie medali „Moje konto” → „Konto” nie dało oczekiwanej zmiany. Sprawdzić ręcznie.
* Ledger — Identity 200 dla obu kont przed i po restarcie. Zapis 10 km 200, powtórzenie 200, jeden wpis przed i po ponowieniu. Wzrost po restarcie o jeden względem stanu sprzed operacji. To inny scenariusz niż niepotwierdzony zapis z exams.py.

## P1 • szkic po 310 s

Uruchomić janusz/draft.py z czystym SHA i osobnym katalogiem wyników. Konto próbne, bieg 7,31 km i 43 min. Po odłączeniu sieci próba zapisu. Zegar Playwright +290 s i +20 s. Oczekiwane odzyskanie lub bezpieczne zachowanie treści. Po 290 s widoczny odliczany czas, po 310 s „Szkic został usunięty”, po powrocie 0 zapisów. Zobacz one/panel.mjs, odrzuc i timer 300000. Nie usuwać limitu prywatności bez decyzji. Zaproponować użytkownikowi zabezpieczony szkic przed terminem wygaśnięcia. Janusz runner.py oczekuje „Usunięto kopię”, więc nie wykrywa nowego brzmienia. Centrum dodaje własną kontrolę wyniku dla danego SHA bez zapisu treści formularza.

## Telefony

Kontrola HTTPS używa bramy przypiętej do loopback. Weryfikuje certyfikat, jego podpis i zgodność adresu, jednorazowe zaproszenie, blokadę obcego Origin, konto w żądaniu dostawców, prywatne cookie, API 426, SHA, worker i odmowę po wylogowaniu. Sprawdzone dla obu profili oddzielnie. Brama zamyka się po próbie. Nie wystawiać serwera wyboru kont ani haseł. Nie ma jeszcze produkcyjnej usługi parowania lub nominacji. Bez zgody nie wolno dokonywać zmian sieciowych ani instalować certyfikatu.

Próba delivery 20261228-142617-a21dd5 INCOMPLETE. Dwa testowe konteksty mobilne Chrome. Instalowalność ograniczona przez incognito. Blokady treningu, głosu, synchronizacji, zapisu, planu i notatki osiągnięte. Pierwszy klient 1.0.0 → 1.0.1, drugi przekroczył 25 s w oczekiwaniu na nawigację. Bez dowodu fizycznej aktualizacji. Próby mają jeden SHA i symulują zmiany zasobów.

## Dodatkowe próby lokalne

Poza kryteriami Janusza, bez zmian w badanym repozytorium i bez zwiększania limitu oczekiwania na nawigację. Dodano przechwytywanie stanu panelu przy wyjątku w apply.

1. Z wstrzykiwaniem awarii na wierszu 33 awarie.py po jednorazowej odpowiedzi testowej 503 oczekiwano „niedostępny”, ale do końca limitu 14 s panel pokazywał ofertę 1.0.1. Sprawdzić kolejność zapytań i odświeżeń. Brak dowodu, że właściwe żądanie odebrało 503.
2. Bez rozszerzonego zestawu awarii obie wersje 1.0.0 i 1.0.1 zgodne u obu syntetycznych klientów, 31217 i 24131 m, oddzielne motywy. Przy zerwaniu transferu CSS 1.0.2 zachowano poprzednią wersję. Ponowienie u Filipa zatrzymało się na blokadzie aktywnej pracy. Nie rozstrzygnięto rodzaju blokady.
3. Dodatkowa próba z oczekiwaniem na gotowość przed apply (widoczność, brak dialogu, aria-busy, inert i zgoda one-przed-aktualizacja). Filip osiągnął 1.0.2 po przerwaniu i ponowieniu. Kasia wciąż weryfikowała 115/146 plików po 25 s. Zachować kontrolę integralności. Zmierzyć osobno czas weryfikacji plików i nawigacji. Nie ukrywać błędu przez wydłużenie progu. Brak wyniku C → B. Testy na fizycznych urządzeniach nierozpoczęte.

ASTRA LOKALNA • FINALLY MAKE IT WORK II • One 6dc69308 • Centrum 67dc80cf + ostrzeżenie P1 • odbiór niepełny • dalszy krok to naprawa szkicu i odbiór aktualizacji.
