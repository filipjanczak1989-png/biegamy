# Wymiana danych

| Kierunek | Format | Gdzie | Uwagi |
| --- | --- | --- | --- |
| Do One | GPX, TCX, FIT | dziennik | istniejąca droga z zatwierdzaniem i wykrywaniem duplikatów |
| Do One, podgląd i zapis | FIT, GPX, TCX, plik BiegaMy Bieg | „Wczytaj plik treningu” | podgląd niczego nie wysyła. Zapis wysyła czas i dystans, nigdy trasę |
| Do One | GPX bez czasu | plan startu, „Dopisz punkty z profilu” | podejścia odcinkami |
| Z One | FIT Workout | szczegóły jednostki ze strukturą | do ręcznego wgrania na zegarek |
| Z One | ICS (RFC 5545) | kalendarz okresu | wydarzenia całodniowe, zdjęcie planu z chwili pobrania |
| Z One | CSV | plan, dziennik, trendy, zespół, odcinki | wzory arkusza są unieszkodliwiane |

**FIT Workout.** Cele: tempo, czas odcinka, prędkość, tętno i moc jako zakres. Strefa, RPE, kadencja i procenty progowe trafiają do notatki kroku, bo zegarek policzyłby je z własnych ustawień. Najwyżej 50 kroków. Serie w seriach są rozpisane.

Sprawdzone: `garmin-fit-sdk` (oficjalny dekoder) czyta plik bez błędów, z poprawną sumą kontrolną i tymi samymi krokami. **Niesprawdzone: odczyt na prawdziwym zegarku.** Identyfikator producenta to „development”.

Bez dodatkowych bibliotek: czytnik i zapis są własne, więc nie wchodzi żadna nowa licencja.
