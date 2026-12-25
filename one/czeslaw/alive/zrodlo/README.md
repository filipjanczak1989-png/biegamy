# Odtworzenie modelu

Python 3.13 z `bpy` 5.x, `numpy`, `scipy`, `pillow`. Zasoby CC0: repozytorium `makehumancommunity/mpfb2`, ścieżka do `src/mpfb/data` w zmiennej `MPFB`.

- `python -I buduj.py <katalog>`: siatki, tekstury i GLB (`TEX=2048`, około 1,5 min).
- `python -I zapis.py <katalog>`: same GLB po zmianie poziomów szczegółu.
- `python -I male.py <katalog>`: mniejsze tekstury dla przeglądarki.
- `python -I wzorzec.py <katalog> przod,polprofil,stoper 56 1024`: render wzorca w Cycles, po `buduj.py`.
- `python -I dopasuj.py <katalog>`: dopasowanie głowy do `referencja.jpg`, wynik `podobienstwo.npz`. Oba pliki są celowo poza gitem (`../STATUS.md`), bez nich nowa twarz się nie zbuduje.
- Zmienne `buduj.py` i `wzorzec.py`: `STYL=stylizowany`, `POZA=luz|macha|stoper`. Tylko `wzorzec.py`: `MINA=neutral`, `SWIATLO=dzien|film|studio`, `TLO=#rrggbb`, `SMYCZ=czarna|pom`, `EKSP`. Ujęcia `refA`, `refB`, `refC` mają kamery z oryginału, `obr00`–`obr71` to obrót co 5°. Ten sam `STYL` i `POZA` w obu poleceniach. Z `POZA` nie powstaje GLB.
- `node portrety.cjs …` i `python -I warstwy.py …`: portrety i warstwy Lite. `node nagraj.cjs …`: film. `python glos.py …`: próbki głosu.

Pokaz: serwer plików w katalogu repozytorium i `one/czeslaw/alive/pokaz/index.html`.
