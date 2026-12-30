# Decyzje sportowe wydania 1.4.0

Właściciel: Klaudiusz I. Decyzje obowiązują zawodnika, trenera, Wiesława i eksport. Reguł obliczeń nie zmieniono po to, żeby przeszedł test. Zmieniły się dwa podpisy i to, co liczy się przed odpowiedzią na pytanie o powtórzony bieg.

| Nr | Sprawa | Decyzja | Dlaczego | Gdzie | Test |
|---|---|---|---|---|---|
| 1 | Start 42:30,12 | W bazie zostaje dokładnie 42:30,12. Skrót pokazuje 42:31, pełna lista rekordów setne | Biegi uliczne zaokrągla się w górę do pełnej sekundy (World Athletics, reguła 19) | `rekordy.mjs` | `integralnosc-sportowa.test.mjs` |
| 2 | Dystans zawodów i ślad GPS | Rekord startu ma dystans nominalny. Dystans z zegarka zostaje przy treningu i niczego nie nadpisuje | Zegarek na atestowanej trasie prawie zawsze pokazuje trochę więcej | `teczka.mjs`, `rekordy.mjs` | tamże |
| 3 | Rekord półmaratonu z treningu | Od 21 097 m do 2% więcej. 21 000 i 21 096 m nie wystarczą | 21 097,5 m zapisane w pełnych metrach to 21 097. Próg 21 098 odrzucałby prawdziwy półmaraton | `rekordy.mjs` | tamże |
| 4 | Kopia tygodnia 12 km przy 150% daje 16 km | Interwałów nie skalujemy. Ekran mówi, ile wyszło naprawdę: „Cały tydzień wychodzi 133%, a nie 150%” | Liczba i tempo powtórzeń to dawka treningowa. O jej zmianie decyduje człowiek | `widok-planu.mjs` | `design3/rc3/kopia.test.mjs` |
| 5 | Zrobione 5 z 8 km | Stan w planie: wykonany. Podpis dla obu ról i u Wiesława: „częściowo”, gdy zrobiono najwyżej 70% | Trening się odbył i liczy się do dziennika, ale nikt nie może myśleć, że zrobiono całość | `rodzaje.mjs` (`CZESC`) | `integralnosc-sportowa.test.mjs` |
| 6 | Dawne nagrania głosowe | Do One przechodzi opis z długością nagrania. Plik zostaje w BiegaMy.run | Nagranie to dane osobowe. Miejsce i czas przechowywania wymagają zgody Dyrektora | `migracja/wiadomosc.mjs` | `migracja-porownanie.test.mjs` |
| 7 | Rozszerzony trening: formularz, skan, import | Jeden kontrakt `podziel`. Każde pole jest zapisane albo wymienione na liście „niezapisane”. Doszły czas w ruchu i odrzucony odnośnik | Zgubione po cichu pole wygląda dla człowieka jak błąd pamięci | `rozszerzony-trening.mjs` | `rc3-czasy.test.mjs` |
| 8 | Ten sam bieg z zegarka, z ręki i ze Stravy | Kopia zgodna do 10 metrów i 2 sekund czeka przy pytaniu i nie podwaja kilometrów. Podobne, ale nie identyczne biegi liczą się oba do odpowiedzi zawodnika | Dwa prawdziwe treningi dziennie są częste, a dwa co do sekundy równe prawie się nie zdarzają | `migracja/przeklad.mjs` | `rc3-kilometry.test.mjs`, `migracja-audyt.test.mjs` |
| 9 | Tempo spokojnych biegów, od 1.4.1 | Od trzech biegów z pomiarem ruchu liczy się czas w ruchu tylko z nich. W przeciwnym razie czas całkowity ze wszystkich. Wykres okresów ma jedną podstawę dla całej serii. Podstawa jest nazwana | Mieszanka dawała liczbę, która nie była ani tempem w ruchu, ani całkowitym. Zmiana sposobu pomiaru nie może wyglądać jak poprawa formy | `rodzaje.mjs`, `nauka-okresow.mjs` | `u01/`, `esc/`, `nauka-okresow.test.mjs` |
| 10 | Porównanie biegów, od 1.4.1 | Jedna podstawa dla wszystkich porównywanych biegów i łączny czas przez łączny dystans, a nie średnia temp | Bieg z pomiarem ruchu wygrywał z biegiem bez pomiaru tylko dlatego, że miał odjęte postoje | `rodzaje.mjs` (`porownywalneTempo`) | `rc8/tempo.test.mjs` |
| 11 | Postoje, od 1.4.1 | Liczą się wszystkie biegi z czasem, także bez dystansu. „Bez postojów” tylko przy pełnym pomiarze | Bieg na bieżni bez dystansu z przerwą znikał z rachunku | `rodzaje.mjs` (`pomiarTempa`) | `esc/dogrywka.test.mjs` |

Punkt 3 Janusz ocenia według progu 21 098 m, więc jego próba dalej pokaże różnicę. To świadoma decyzja, a nie przeoczenie. Dyrektor może ją zmienić.

W punkcie 8 zostaje jeden świadomy kompromis. Kto rano i wieczorem przebiegł dokładnie tyle samo metrów w tyle samo sekund, a jeden z biegów wpisał z ręki, do swojej odpowiedzi zobaczy jeden bieg i pytanie. Dawna aplikacja nie zapisywała godziny wpisu, więc program tych dwóch przypadków nie rozróżni. Nic nie ginie, odpowiedź „to dwa treningi” przywraca oba. Dwa biegi z zegarka liczą się zawsze oba.

Punkt 8 ma też część poza One: publiczny licznik akcji prowadzi stara baza i sumuje każdy zapis. Skalę pokaże `migracja/audyt-licznikow.sql`, który tylko czyta. Korekta licznika wymaga decyzji Dyrektora.
