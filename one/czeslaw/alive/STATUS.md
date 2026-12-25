# Wiesław: stan artystyczny

**25.12.2026: wygląd z pierwszej galerii ODRZUCONY przez Dyrektora. Nie wdrażać go nigdzie.** One, World, Studio OS i lustro zostają przy dotychczasowym portrecie. W tym katalogu celowo nie ma `manifest.json`, więc komponent postaci nie ma czego pokazać.

## Grafika referencyjna dotarła 25.12.2026

Filip przekazał ją w rozmowie: trzy ujęcia tego samego człowieka, plik 718×358. Twarz ma na niej około 165 pikseli szerokości, więc drobne szczegóły skóry są poza zasięgiem. Oryginał w pełnej rozdzielczości od razu poprawi skórę.

Na nowej twarzy są trzy kierunki: realistyczny, stylizowany i filmowy. **Czekają na decyzję Filipa i Kasi. Żaden nie jest zatwierdzony i żadnego nie wolno wdrażać.** Pokaz jest prywatny, u Filipa.

**Do potwierdzenia przed publikacją:** skąd pochodzi grafika i czy przedstawia prawdziwą osobę. Od tego zależy prawo do użycia wizerunku w produkcie. To repozytorium jest publiczne, więc do czasu odpowiedzi nie ma w nim grafiki, pliku `podobienstwo.npz` ani obrazów nowej twarzy. Są w `.gitignore`.

## Co jest czym

| Element | Czym jest | Stan |
|---|---|---|
| `full/`, `lite/`, `portrety/` | działający kod i render odrzuconego modelu | technika zostaje, wygląd do wymiany |
| `pokaz/` | działająca próba sceniczna: warianty, stany, gesty, 15 kwestii z ustami zgodnymi z nagraniem | działa na odrzuconym modelu |
| `proba/` | prawdziwy render modelu 3D śledzeniem promieni, bez retuszu i bez generatora obrazów | **próba metody, nie propozycja twarzy**. Nie działa w aplikacji |
| trzy kierunki na nowej twarzy | prawdziwy render modelu 3D, poza repozytorium | czekają na decyzję, nie działają w aplikacji |
| grafika koncepcyjna | | nie ma żadnej |

## Dlaczego pierwszy model wyglądał źle

1. Bez oryginału nie było z czym porównywać twarzy.
2. Obraz oceniano od razu z lekkiego silnika przeglądarki: skóra bez rozpraszania światła, wąs z 2300 płaskich pasków, zmarszczki namalowane zamiast wymodelowanych.
3. Szyja i szczęka z siatki bazowej bez zagęszczenia, stąd kanciasty kontur.
4. Smutny wyraz w spoczynku: opadające powieki i uśmiech schowany pod wąsem.
5. Stoper ze wskazówką z daleka był okrągłą tarczą, czyli medalem.

## Nowa metoda

Najpierw wzorzec w Blenderze (Cycles), potem wersje dla przeglądarki wypalone z wzorca. `zrodlo/wzorzec.py`: siatka zagęszczona, światło wnikające w skórę, pory jako nierówność, około 34 tys. włosów, brwi i meszku jako krzywe, włókna na czapce, światło portretowe. `zrodlo/stoper.py`: stoper A z LCD, trzema przyciskami i pomarańczową smyczą. Ta sama bryła posłuży w wariancie C, trzymana w dłoni.

### Podobieństwo

`zrodlo/dopasuj.py` ustawia siatkę i trzy kamery tak, by punkty twarzy pokryły się z trzema ujęciami naraz. Średnia odległość punktów: 2,6 mm, 2,9 mm i 7,4 mm. Najgorzej wypadają uszy i broda. Zdjęcia prawie na wprost nie pilnują głębokości, więc profil trzymają założone, typowe proporcje twarzy, a nie pomiar z grafiki. `zrodlo/foto.py` rzutuje barwę i drobne zmarszczki zdjęcia na tę bryłę, a oczy, zęby, brwi i wąs są osobnymi elementami 3D. Głowa obraca się o pełne 360°, nie jest odkształcanym zdjęciem. Bok i tył są odtworzone z domysłu, bo nie ma ich na żadnym ujęciu.

Uczciwie o granicach:

- Jeden obraz 1024×1024 powstaje kilka minut. **W przeglądarce na żywo jakość będzie niższa.** Portrety i Lite mogą być wyrenderowane wprost z wzorca. Najbardziej straci Full.
- Jeśli po dwóch rundach uwag nie będzie „TO JE ŁUN”, uczciwa droga to rzeźbiarz postaci. Rig, gesty i usta z tego katalogu da się do niego podłączyć.
- Niezrobione: stoper B (gwizdek i zegarek) i C (w dłoni), wersja nowej twarzy dla przeglądarki, mimika na nowej twarzy poza uśmiechem i spokojem.

## Wstrzymane

Nowe animacje, garderoba, World, lustro i pakiet Express. Zachowane: szkielet, 12 stanów z kontraktu, 15 emocji, ponad 20 gestów, synchronizacja ust, warianty, testy.

## Źródła i licencje

| Zasób | Źródło | Licencja |
|---|---|---|
| siatka bazowa, jednostki mimiki, wagi | MakeHuman / MPFB2, zasoby | CC0 |
| `full/three.mjs` | three.js 0.180.0 | MIT |
| cyfry odrzuconego stopera (tekstura tarczy) | krój Inter z Blendera | OFL |
| tekstury, włosy, ubiór, stoper A | własny kod z `zrodlo/` | własne |
| barwa i zmarszczki nowej twarzy | grafika od Filipa | **nieustalone, patrz wyżej** |
| próbki głosu `pokaz/glos` | Piper, głos `pl_PL-darkman-medium`, zbiór CC0 | **do sprawdzenia przed użyciem komercyjnym**: model dostrojono z angielskiego głosu „lessac”, którego warunków nie potwierdziłem |
| Blender (bpy), Piper, espeak-ng | tylko narzędzia, nie trafiają do aplikacji | GPL |

Głosu nie dało się tu odsłuchać. Sprawdzono wysokość tonu i czasy głosek, nie brzmienie.
