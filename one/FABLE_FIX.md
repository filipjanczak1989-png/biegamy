# Ponowny odbiór Fable

## P0 • Pages

Osobny [PR #10](https://github.com/filipjanczak1989-png/biegamy/pull/10) z bazy a6d4c09e. Przed scaleniem wymagaj pełnego testu tests/blizna-319*.js w Linux z rsync również na kandydacie łączącym obie zmiany. Sprawdź artefakt i próbę negatywną, bez deployu. Nie scalaj #9 przed wdrożeniem ochrony. Ochrony gałęzi nie zmieniano.

## P1 • kontrola zawartości

node one/przypiecia.mjs porównuje siedem plików produkcji z one/wersje.json. Tekst normalizuje CR jak dotychczas, PNG sprawdza bajtowo. node one/przygotuj.mjs zatrzymuje kwalifikację po rozbieżności, sprawdza także World i Next. Niezależnie pozostają licencja Three, dystrybucja Gradle oraz identyfikatory syntetycznych próbek FIT. Nie aktualizuj tych wartości poleceniem dla produkcji.

W razie zmiany przejrzyj git diff względem ostatniego zatwierdzonego SHA dla wskazanego pliku. Odnotuj wpływ na reguły, 144 identyfikatory, dotychczasowe przyznania, granice okien i uprawnienia. Bez przeglądu nie zmieniaj manifestu. Po sprawdzeniu uruchom dla pojedynczej ścieżki

```powershell
node one/przypiecia.mjs sprawdzono-reguly PLIK STARA_SHA256 NOWA_SHA256
```

Skrypt odrzuca inną wersję i wypisuje tylko propozycję jednej pozycji. Przenieś ją do manifestu w osobnym przeglądanym diffie. Polecenie nie zatwierdza samodzielnie zmian. Uruchom node one/przygotuj.mjs i node --test one/przypiecia.test.mjs one/odznaki.test.mjs one/los-medalu.test.mjs, potem pełną regresję. Id historycznej reguły w zapisach medali pozostaje skrótem strony z momentu decyzji. Zmiana innych reguł wymaga oddzielnej decyzji wersjonowania, sam skrót strony jej nie opisuje.

## P2 • FIT

[Garmin FIT SDK](https://github.com/garmin/fit-javascript-sdk/blob/main/src/profile.js) i [odpowiedź Garmin o kadencji](https://forums.garmin.com/developer/fit-sdk/f/discussion/288454/fractional-cadence-values/1391870). Wymagana jedna sesja 18 z polem sport 5 równym 1, lap 19 z polem 25 pustym lub wskazującym bieg. Pole 17 to cykle/min. Pole 80 dodaje ułamek skali 128. Kroki/min = 2 × (17 + 80/128), gdzie liczby oznaczają wartości pól. Dla 74 i 64 wynik to 149. Brak podstawowej kadencji nie daje wyniku. Nie przeliczamy nieokreślonych jednostek. Rower jest odrzucany przez importer biegowy.

Zapis wcześniejszych dziewięciu pól zachowano. Dziesiąte przenosi opcjonalny niezerowy ułamek. Stare zapisy nie zawierają części ułamkowej. Ponowienie starego pliku, którego znormalizowane dane zmieniły się po uwzględnieniu ułamka, może dać konflikt. Nie nadpisuj historii. Źródło lokalne nie poświadcza urządzenia.

## P3 • granica HTTP

Konta zwracały 200 bez sesji. Teraz konta i podgladKorekty zwracają 403 z pustym obiektem. Stałe persony testowe w panelu są publiczne, bez pobierania spisu z serwera. Dostęp do próby chronionej nadal wymaga kodu. Podgląd pozostaje potrzebny wewnątrz klub.koryguj. RaportSerii wymaga bieżącej rewizji, brak lub zły typ daje 409, aktualna rewizja bez zgody daje 403. Odtworzenie po restarcie i ponownym udzieleniu zgody w postep.test.mjs. MASTER_REQUIREMENTS jest historycznym odsyłaczem do jednego rejestru BIEGAMY_MASTER_REQUIREMENTS.
