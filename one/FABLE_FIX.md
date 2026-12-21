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
