# Sprzęt i buty

Kod: `sprzet.mjs` (przebieg), `teczka.mjs` (zapis `sprzet` i `szczegoly`), `widok-teczki.mjs`. Ekran „Sprzęt”, u trenera „Sprzęt zawodnika”.

Rodzaje: buty, rower, trenażer, bieżnia, zegarek, pas tętna, czujnik, inny. Zapis ma nazwę, dzień rozpoczęcia, przebieg początkowy, limit, rodzaje treningu, przy których sprzęt jest domyślny, korektę i datę archiwizacji.

## Skąd bierze się przebieg

Nie jest nigdzie zapisany. Za każdym razem liczy się z dziennika: przebieg początkowy, korekta i dystans treningów. Dlatego poprawka albo usunięcie treningu od razu zmienia licznik.

1. Ręczne przypisanie przy treningu wygrywa.
2. Bez niego liczy się sprzęt domyślny dla rodzaju treningu, a potem domyślny dla wszystkiego.
3. Dwie domyślne pary dla tego samego rodzaju to brak odpowiedzi. One nie zgaduje.
4. Buty dostają bieg i spacer, rower tylko rower.
5. Trening bez dystansu jest liczony osobno i nie dodaje zera.
6. Trening sprzed dnia rozpoczęcia albo po archiwizacji się nie liczy.

Stany: w porządku, blisko limitu (90%), po limicie, bez limitu, archiwum. Limit wybiera człowiek. One nie twierdzi, że po tylu kilometrach but jest zużyty.

Testy: `teczka.test.mjs`. W przeglądarce: próba `narzedzia`.

Czego nie ma: zdjęcia sprzętu, historii serwisu z datami, przypomnienia na telefon (powiadomienia zewnętrzne są wyłączone), rozpoznawania czujników. Treningi z BiegaMy.run liczą się dopiero po przeniesieniu.
