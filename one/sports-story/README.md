# Moja historia biegania (`one/sports-story/`)

Warstwa wizualna po treningu: karty sportowe, analiza z wyróżnionymi momentami, mini prezentacje dla Wiesława i laboratorium Replay.
Niczego nie liczy od nowa: bierze gotową analizę i kontrakty z `one/mapy/`. Dane w demonstratorze i próbach są wyłącznie zmyślone.

## Pliki

| Plik | Rola |
|---|---|
| `karty.mjs` | opis karty (`modelKarty`), rysowanie na płótnie (`rysujKarte`), plik PNG (`doPng`), przygotowanie do systemowego udostępniania |
| `karta-mapa.mjs` | podkład BiegaMy Minimal pod trasą na karcie; tylko po zgodzie na mapę online |
| `dane.mjs` | przepakowanie treningu i okresu do kart; kontrakt okresu `biegamy-okres-v1` (miejsce na silnik Cloud I) |
| `momenty.mjs` | najważniejsze momenty z gotowej analizy i zdania o brakach danych |
| `prezentacje.mjs` | sześć prezentacji po 3–6 ekranów i ich pokaz; miejsce na komentarz Wiesława |
| `replay.mjs` | odtwarzacz na płótnie czytający kontrakt sceny |
| `dane-probne.mjs` | zmyślone okresy, zawody, wyzwanie, Ulica Fabianka, „zdjęcie” |
| `demo/` | demonstrator; `odbior/przegladarka.mjs` odbiór w Chromium; `galeria/` zrzuty, karty i nagranie Replay |

## Uruchomienie

```bash
cd one/mapy && npm ci          # tylko dla podkładu online; reszta działa bez tego
node one/mapy/demo/serwer.mjs  # http://127.0.0.1:4780/sports-story/demo/index.html
node --test one/sports-story/sports-story.test.mjs
node one/sports-story/odbior/przegladarka.mjs /tmp/odbior-story
```

## Karty

Dziesięć rodzajów: minimalistyczna, z mapą, ze zdjęciem, zawody i rekord, interwały, tydzień, miesiąc, wyzwanie, Ulica Fabianka, pierwszy raz
(spacer albo trening). Formaty 1:1 (1080²), 4:5 (1080 × 1350), 9:16 (1080 × 1920, z marginesem na elementy relacji), poziomy (1200 × 630).
Motywy: ciemny, jasny, wysoki kontrast (7:1). Cztery kolory akcentu z osobnym odcieniem na każdy motyw, dwa kroje liczb, układ liczb u góry lub na dole,
wybór do czterech liczb, własny opis do 140 znaków, własne zdjęcie.

Co zachowałem ze starych kart (BiegaMy i `design3/share.mjs`): formaty relacji, postu, kwadratu i poziomy, wybór pól przez właściciela, własne zdjęcie,
karty rekordu, tygodnia, miesiąca i wkładu w Ulicę Fabianka, zapis PNG i systemowe udostępnianie z pobraniem jako wyjściem awaryjnym. Co doszło:
kształt trasy (stare karty nie miały mapy), interwały, pierwszy raz, trzy motywy, kontrola kontrastu, opis alternatywny, obowiązkowy podgląd.

## Prywatność

- Karta nie ma miejsca, godziny startu ani współrzędnych. Trasa to kształt bez skali, ucięty o strefy prywatne przy każdym przejściu i o końce trasy.
- Tętno jest na karcie tylko po zaznaczeniu „Dołącz tętno (dana o zdrowiu)”.
- Zdjęcie nie opuszcza urządzenia; na kartę trafiają piksele, więc plik PNG nie niesie EXIF, miejsca, daty ani nazwy pliku zdjęcia (sprawdzone w odbiorze).
- Plik powstaje dopiero w oknie podglądu, które wylicza, co jest na karcie. Nie ma automatycznej publikacji; udostępnienie wymaga ruchu użytkownika.
- Podkład mapy na karcie pokazuje okolicę, więc jest wyłączony, wymaga zgody na mapę online i osobnego zaznaczenia; karta dostaje podpis źródeł.
- Replay dla innych czyta scenę z wyciętą okolicą domu; przez luki GPS i strefy ukryte nic nie jest domalowywane.

## Odbiór (emulacja, nie fizyczny telefon)

`sports-story.test.mjs`: 16 prób. `odbior/przegladarka.mjs`: 73 sprawdzenia, w tym 40 kart bez uciętego tekstu, plik PNG bez metadanych,
sześć prezentacji z klawiatury, Replay z lukami i postojami, 360 × 800 i 1366 × 584 bez przewijania w poziomie i z przyciskami od 44 px.
Słabszy telefon (360 × 800, procesor ×6): studio kart 1,0 s, przerysowanie karty 9 ms, PNG 1080 × 1920 w 0,2 s, Replay maratonu 42 kl./s.

## Granice

- Karty tygodnia, miesiąca, wyzwania, Fabianki i zawodów mają dane zmyślone: prawdziwe przyjdą z silnika (kontrakt `biegamy-okres-v1`) i z modułów akcji.
- „Rekord życiowy” i „pierwszy raz” to flagi podane z zewnątrz. Ta warstwa ich nie rozstrzyga.
- Plan kontra wykonanie pokazuje to, co niesie analiza; treningi bez planu dostają zdanie o braku.
- Replay to laboratorium: bez podkładu mapy, bez eksportu filmu. Nagranie w galerii to zapis ekranu z odbioru.
- Prezentacje nie mają modelu językowego ani głosu; komentarz to tekst podany z zewnątrz.
- Systemowe udostępnianie sprawdzone tylko jako obecność przycisku tam, gdzie przeglądarka je ma; arkusza udostępniania Androida nie da się tu odebrać.

## Laboratorium: The Science of Running

Liczby okresu, formy i interwałów dla kart i prezentacji może podawać `one/sport-science/` (`most.mjs: okresStory, sprawdziany, kartaInterwalow`). Demonstrator: `node one/sport-science/demo/serwer.mjs`, karta „Historia”.
