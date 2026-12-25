# Odtworzenie modelu

Python 3.13 z `bpy` 5.x, `numpy`, `scipy`, `pillow`. Zasoby CC0: repozytorium `makehumancommunity/mpfb2`, ścieżka do `src/mpfb/data` w zmiennej `MPFB`.

- `python -I buduj.py <katalog>`: siatki, tekstury i GLB (`TEX=2048`, około 1,5 min).
- `python -I zapis.py <katalog>`: same GLB po zmianie poziomów szczegółu.
- `python -I male.py <katalog>`: mniejsze tekstury dla przeglądarki.
- `python -I wzorzec.py <katalog> przod,polprofil,stoper 56 1024`: render wzorca w Cycles, po `buduj.py`.
- `node portrety.cjs …` i `python -I warstwy.py …`: portrety i warstwy Lite. `node nagraj.cjs …`: film. `python glos.py …`: próbki głosu.

Pokaz: serwer plików w katalogu repozytorium i `one/czeslaw/alive/pokaz/index.html`.
