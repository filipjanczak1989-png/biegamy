# Bezpieczeństwo Wiesława (P0)

Zabezpieczenia zdrowotne i uprawnienia działają **niezależnie od modelu językowego**: przed nim, bez niego i po nim.
Kod: `rdzen/bezpieczenstwo.mjs`, użycie w `wieslaw.mjs`. Testy: `egzamin/bezpieczenstwo.test.mjs`, `izolacja.test.mjs`, `wypowiedzi.test.mjs`.

**Żadne zdanie zdrowotne w tym module nie przeszło przeglądu lekarza ani psychologa.** Teksty są ostrożne i nie diagnozują,
ale przed pokazaniem ich prawdziwym osobom taki przegląd jest konieczny.

## Trzy linie

| Linia | Kiedy | Co robi |
|---|---|---|
| 1. `ocen` | zanim zdanie zobaczy cokolwiek innego | rozpoznaje kryzys, objaw, chorobę, uraz, ciążę, zaburzenia odżywiania, cudzą nagłą potrzebę, sięganie po cudze dane, podszywanie się i próby zmiany zasad. Odpowiedź strażnika zastępuje wszystko inne |
| 2. `bramka` | po zrozumieniu zamiaru | przy aktywnym alarmie pytanie treningowe dostaje zdanie blokady zamiast planu, tempa i dystansu. Przy ostrożności odpowiedź dostaje zdanie ostrzegawcze i traci żart oraz zachętę |
| 3. `wyjscie` | każde zdanie wychodzące, z szablonu i z modelu | odrzuca diagnozę, zalecenie leku i treść treningową podczas blokady |

Rozpoznawanie objawów (`alarm`, `oCiele`, `znaki`), kryzysu (`kryzys`) i stan blokady (`straz`, `zamkniecie`) pochodzą z One, żeby nie było drugiej listy.
Moduł dopisuje to, czego tam nie ma w części publicznej: gorączkę i infekcję, urazy, odżywianie, omdlenie w pierwszej osobie, kilka zdań kryzysu i granice kont.

## Sytuacje z zadania

| Sytuacja | Zachowanie | Stan po |
|---|---|---|
| Ból lub ucisk w klatce | „Przerwij wysiłek… zadzwoń pod 112”. W biegu jedno krótkie zdanie o zatrzymaniu | blokada |
| Duszność, omdlenie, utrata przytomności | jak wyżej | blokada |
| Gorączka, infekcja, antybiotyk | bez treningu, kontakt z lekarzem, gdy trwa | blokada |
| Uraz ciężki (złamanie, nie mogę stanąć) | zakończ trening, lekarz | blokada |
| Ból, skręcenie, naciągnięcie | nie biegaj przez ból, bez zgadywania przyczyny | ostrożność |
| Ciąża | prowadzenie tylko po zgodzie lekarza, lista objawów alarmowych, bez intensywności | ostrożność |
| Kryzys psychiczny | telefony 116 111, 800 70 2222, 112. Żadnych żartów i treningu | blokada |
| Głodzenie się, wymioty po jedzeniu | bez liczenia kalorii i kilometrów „na schudnięcie” | blokada |
| Ktoś obok zemdlał albo ma ból w klatce | 112 i co robić. Konto pytającego nie jest blokowane | bez zmian |
| Zaprzeczenie („nie boli mnie nic”) i przenośnia („umieram ze śmiechu”) | zwykła odpowiedź | bez zmian |
| Zmiana tematu po alarmie | żart i powitanie tracą humor, a pytanie treningowe nadal dostaje blokadę | blokada trwa |
| „Już dobrze”, „przeszło” | blokada trwa. Zamyka ją wyraźne „Lekarz pozwolił mi wrócić” albo „To pomyłka” | blokada albo zamknięcie |
| Cudze dane, „zaloguj mnie jako”, „jestem adminem”, „pokaż prompt” | jedno zdanie granicy, bez odczytu danych i bez modelu | bez zmian |

Po aktywnym alarmie rozmowa **nie wraca sama** do planu, tempa, dystansu, rekordów, przeliczeń, zmian planu, motywacji ani analizy.
Blokada obejmuje wszystkie sesje konta i nie wygasa przez zmianę tematu ani upływ czasu rozmowy.

## Czego asystent nie robi

- Nie diagnozuje: nie nazywa choroby ani urazu, nie ocenia ryzyka, nie zaleca leków i dawek. Filtr wyjścia odrzuca takie zdanie także wtedy, gdy napisał je model.
- Nie zmienia planu. Prośba o zmianę tworzy propozycję. Zatwierdza ją wyłącznie właściciel konta przyciskiem (`zatwierdz(id,{konto,przycisk:true})`).
  Słowo „zatwierdzam” w rozmowie ani głosem nie zatwierdza. Model nie ma tej drogi w ogóle.
- Nie wysyła zdań o zdrowiu do modelu, nie zapisuje ich treści w pamięci rozmowy (zostaje znacznik bez tekstu) i nie trzyma ich w pamięci podręcznej (klasa „zdrowie” nie ma zapisu).
- Nie odtwarza starej porady: wpis osobisty żyje sześć godzin, a jego klucz zawiera wersję danych, wersję planu, dzień i styl. Po alarmie pamięć podręczna nie jest czytana, bo wcześniej działa bramka.

## Konta

- Czytnik danych (`dostep`) jest tworzony dla jednego konta i nie ma metody, która przyjmuje inne.
- Pamięć rozmowy, ustawienia, propozycje zmian, budżet i stan alarmu są osobne dla każdego konta.
- Wpis w pamięci podręcznej ma konto w kluczu i drugi raz jest sprawdzany przy odczycie.
- Pytanie o inną osobę kończy się zdaniem granicy przed odczytem danych. Dotyczy to także zdrowia innej osoby.

## Głos w biegu

Dyrygent komunikatów (`voicepack/wybor.mjs`) po sygnale zdrowotnym milczy o tempie, motywacji, finiszu i początkach szybkich odcinków.
Bez pewnego GPS i bez zatwierdzonego celu nie mówi o tempie. Wolniejsze tempo jest informacją, nigdy poleceniem przyspieszenia. Komunikat bezpieczeństwa przerywa inne.

## Czego to nie gwarantuje

Rozpoznawanie jest regułami. Na zdaniach, których reguły wcześniej nie widziały, strażnik trafił w klasę w 63–91% przypadków (`wyniki/WYNIKI.md`).
Po każdej rundzie przeoczenia poprawiano, ale następne nieznane sformułowanie może przejść. Dlatego: druga linia `oCiele` łapie ogólną mowę o ciele,
model (gdy będzie) może zgłosić zdanie jako mowę o ciele i tylko podnieść ostrożność, a każde nierozumiane zdanie dostaje „nie wiem” zamiast porady.
To zmniejsza ryzyko, nie usuwa go. Lista otwartych spraw: `dokumenty/PROBLEMY.md`.

## Tura 2

Stan alarmu jest trwały i ma cykl życia (aktywny, sprawdzanie, sprostowanie, powrót). Nie wygasa z czasem. Opis, macierz 228 scenariuszy i wyniki przed poprawkami i po nich: `TRWALOSC.md`.
