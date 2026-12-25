# Wiesław: stan artystyczny

**25.12.2026: wygląd z pierwszej galerii ODRZUCONY przez Dyrektora. Nie wdrażać go nigdzie.** One, World, Studio OS i lustro zostają przy dotychczasowym portrecie. W tym katalogu celowo nie ma `manifest.json`, więc komponent postaci nie ma czego pokazać.

## Grafika referencyjna nie dotarła

Kontrakt i zlecenia zakładają, że ma ją Klaudiusz V. **Nie ma i nigdy nie miał.** Nie było jej w żadnej wiadomości tej sesji, w przesłanych plikach ani na gałęziach repozytorium. Odrzucony model powstał wyłącznie z opisu słownego. Do czasu otrzymania oryginału nie powstają trzy kierunki twarzy ani porównanie podobieństwa.

Potrzebne: plik od Filipa, najlepiej w pełnej rozdzielczości, jako `one/czeslaw/alive/referencja.webp` (albo `.png`, `.jpg`) lub załącznik w rozmowie. Jeśli są ujęcia z boku lub z tyłu, także one.

## Co jest czym

| Element | Czym jest | Stan |
|---|---|---|
| `full/`, `lite/`, `portrety/` | działający kod i render odrzuconego modelu | technika zostaje, wygląd do wymiany |
| `pokaz/` | działająca próba sceniczna: warianty, stany, gesty, 15 kwestii z ustami zgodnymi z nagraniem | działa na odrzuconym modelu |
| `proba/` | prawdziwy render modelu 3D śledzeniem promieni, bez retuszu i bez generatora obrazów | **próba metody, nie propozycja twarzy**. Nie działa w aplikacji |
| grafika koncepcyjna | | nie ma żadnej |

## Dlaczego pierwszy model wyglądał źle

1. Bez oryginału nie było z czym porównywać twarzy.
2. Obraz oceniano od razu z lekkiego silnika przeglądarki: skóra bez rozpraszania światła, wąs z 2300 płaskich pasków, zmarszczki namalowane zamiast wymodelowanych.
3. Szyja i szczęka z siatki bazowej bez zagęszczenia, stąd kanciasty kontur.
4. Smutny wyraz w spoczynku: opadające powieki i uśmiech schowany pod wąsem.
5. Stoper ze wskazówką z daleka był okrągłą tarczą, czyli medalem.

## Nowa metoda

Najpierw wzorzec w Blenderze (Cycles), potem wersje dla przeglądarki wypalone z wzorca. `zrodlo/wzorzec.py`: siatka zagęszczona, światło wnikające w skórę, pory jako nierówność, około 34 tys. włosów, brwi i meszku jako krzywe, włókna na czapce, światło portretowe. `zrodlo/stoper.py`: stoper A z LCD, trzema przyciskami i pomarańczową smyczą. Ta sama bryła posłuży w wariancie C, trzymana w dłoni.

Uczciwie o granicach:

- Ta jakość powstaje w kilka minut na obraz. **W przeglądarce na żywo nie będzie taka sama.** Portrety i wariant Lite mogą być z niej wyrenderowane wprost, więc na komputerze Dyrektora będą wyglądać jak wzorzec. Najbardziej straci Full.
- Podobieństwo do konkretnej twarzy wymaga rzeźbienia według oryginału. Suwaki siatki bazowej dadzą dobre zbliżenie, nie gwarantują „TO JE ŁUN”. Jeśli po dwóch rundach z oryginałem nie będzie trafione, uczciwa droga to rzeźbiarz postaci (model głowy z topologią pod animację). Rig, gesty i usta z tego katalogu da się do niego podłączyć.
- Do zrobienia po otrzymaniu oryginału: twarz, sylwetka z większym brzuchem i luźniejszymi barkami, prawdziwe fałdy i szwy dresu, porządny suwak (dziś jest namalowany), rzęsy i mokry brzeg powiek, dłonie.

## Wstrzymane

Nowe animacje, garderoba, World, lustro i pakiet Express. Zachowane: szkielet, 12 stanów z kontraktu, 15 emocji, ponad 20 gestów, synchronizacja ust, warianty, testy.

## Źródła i licencje

| Zasób | Źródło | Licencja |
|---|---|---|
| siatka bazowa, jednostki mimiki, wagi | MakeHuman / MPFB2, zasoby | CC0 |
| `full/three.mjs` | three.js 0.180.0 | MIT |
| cyfry odrzuconego stopera (tekstura tarczy) | krój Inter z Blendera | OFL |
| tekstury, włosy, ubiór, stoper A | własny kod z `zrodlo/` | własne |
| próbki głosu `pokaz/glos` | Piper, głos `pl_PL-darkman-medium`, zbiór CC0 | **do sprawdzenia przed użyciem komercyjnym**: model dostrojono z angielskiego głosu „lessac”, którego warunków nie potwierdziłem |
| Blender (bpy), Piper, espeak-ng | tylko narzędzia, nie trafiają do aplikacji | GPL |

Głosu nie dało się tu odsłuchać. Sprawdzono wysokość tonu i czasy głosek, nie brzmienie.
