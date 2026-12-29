# Reality Check III: zgłoszenia i kryteria odbioru

Źródło: Wicedyrektor, badanie `50cdf1ccb0f2f9414a4f47531252896050dcc9ca` (1.3.3). Lista jest dla Janusza, Release Doctora i Wicedyrektora. Moje testy pokazują, że poprawka działa u autora. Odbiór robi ktoś inny, własnymi próbami, na numerze z pola `kandydat`.

Dane wyłącznie zmyślone. Każdy punkt sprawdza się osobno przez API i w prawdziwym interfejsie, a stan końcowy po restarcie serwera i ponownym wejściu.

| ID | Zgłoszenie | Stan u autora | Dowód autora |
|---|---|---|---|
| RC3-01 | treści nie ma w repozytorium | nieocenione | |
| RC3-02 | Oba czasy, całkowity i w ruchu, przy imporcie i w dzienniku | naprawione, Astra Cloud III i Klaudiusz I | `rc3-czasy.test.mjs`, `alpha/mobile/proba-szkicu.py` |
| RC3-03 | Odcinki i tempo w niedokończonym biegu | naprawione, Astra Cloud III i Klaudiusz I | `alpha/mobile/rc3-odcinki.test.mjs`, `proba-szkicu.py` |
| RC3-04 | Pora dnia w planie bez sieci | naprawione, Astra Cloud III | `alpha/mobile/plan-offline.test.mjs`, próba `plan-awaria` |
| RC3-05 | treści nie ma w repozytorium | nieocenione | |
| RC3-06 | Ciche ignorowanie korekty treningu | naprawione, Klaudiusz I | `rc3-korekta-pliki.test.mjs`, próba `rc3` |
| RC3-07 | Analiza pliku a zapis treningu | naprawione, Klaudiusz I | `rc3-korekta-pliki.test.mjs`, próba `rc3` |

## RC3-06: ciche ignorowanie korekty treningu

Reprodukcja na 1.3.3:

1. Zapisz siedem biegów po 7315 m w 2580 sekund.
2. Ponów ostatni wpis z identycznym początkiem, dystansem i czasem, zmieniając rodzaj na „Start”.
3. API zwraca `powtorzenie=true`, a rodzaj zostaje pusty i nikt o tym nie mówi.

Kryteria:

- [ ] Nadal siedem treningów, 51 205 m i 18 060 s.
- [ ] API: odpowiedź na ponowienie niesie `roznica.rodzaj` z polami `jest`, `podany` i `wersja`. Samo ponowienie niczego nie zmienia.
- [ ] Interfejs: „Ten bieg już jest w dzienniku”, obok rodzaj z dziennika i z formularza, do wyboru zmiana albo zostawienie bez zmian.
- [ ] Zmiana dopiero po potwierdzeniu, poleceniem `rodzajBiegu` z numerem `wersja`. Nieaktualny numer dostaje 409.
- [ ] Potwierdzona zmiana jest po restarcie, wpis nadal jeden.
- [ ] Ponowienie bez różnicy nie pyta o nic.

## RC3-07: analiza pliku a zapis treningu

Reprodukcja na 1.3.3: „Dodaj aktywność”, potem analiza TCX. Widać czas, tempo i tętno, ale bieg nie trafia do dziennika. Rozpoznanie pliku jako TCX zależało od włączonego skanera zdjęć.

Kryteria, osobno dla FIT, TCX i GPX:

- [ ] „Dodaj aktywność”, „Plik FIT, GPX lub TCX”: dwa osobne przyciski, „Dodaj bieg z pliku do dziennika” i „Tylko przeanalizuj plik”.
- [ ] Przed zapisem podgląd: data, dystans, czas, tempo, źródło i zdanie, że biegu jeszcze nie ma w dzienniku.
- [ ] Zapis dopiero po „Potwierdzam zapis … do dziennika”.
- [ ] Źródło zostaje przy wpisie: `zrodloImportu` to `fit` albo `tcx`, przy GPX `dostawca` to `gpx`.
- [ ] Po restarcie dokładnie jeden trening.
- [ ] Anulowanie i sama analiza zostawiają dziennik bez zmian.
- [ ] Ten sam plik drugi raz: „Ten ślad jest już w dzienniku.”, bez drugiego wpisu.
- [ ] To samo przy `BM_OCR_LAB=0` i bez zainstalowanego silnika skanera.

Granica: tętno, moc i trasa z pliku zostają w przeglądarce, serwer odrzuca próbę ich przysłania. Zapis pliku FIT z odcinkami planu nadal działa osobno, przy planie.

## Jak uruchomić dowody autora

```bash
node --test one/rc3-korekta-pliki.test.mjs one/rc3-czasy.test.mjs
node one/convergence/proby.mjs rc3 plan-awaria szkic
```
