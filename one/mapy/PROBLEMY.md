# Nierozwiązane problemy i granice

## Wymaga decyzji

1. **Podkład mapy.** Moduł go nie ma. Opcje, koszty i skutki dla prywatności: `ROZPOZNANIE.md`. Wtyczka `podklad` działa i jest sprawdzona na kaflach próbnych z serwera demonstratora, nie na prawdziwych.
2. **Intervals.icu w One nie pobiera strumieni ani śladu**, a ujawnienie zgody obiecuje, że tras nie zapisujemy. Adapter jest gotowy, pobranie i tekst zgody to zakres integratora.
3. **Trasa z telefonu nie trafia do One** (kontrakt native-run-v1, pkt 10). Mapa natywnego biegu może dziś powstać tylko na telefonie, z dziennika.
4. **Brak wiersza w `koordynacja/TASKS.md`** dla tego zadania.

## Niesprawdzone na prawdziwych danych

5. Wszystko liczone na danych zmyślonych. Żadnego pliku z prawdziwego zegarka, żadnej odpowiedzi z prawdziwego konta Intervals, żadnego biegu z telefonu.
6. Symulacja nie dowodzi dokładności GPS telefonu. Szum w próbach jest biały; prawdziwy odbiornik dryfuje inaczej.
7. Gest dwoma palcami jest w kodzie, ale automat sprawdzał mysz, klawiaturę i dotyk jednym palcem. Wymaga telefonu.

## Granice modułu

8. **Natywny bieg: rozkład metrów w czasie jest przybliżony.** Silnik oddaje sumę, a nie chwilę powstania każdego metra. Suma zgadza się z silnikiem. W 12 próbach z szumem 1 m początek i koniec postoju 40 s wypadały z błędem do 6 s; przy szumie 1,5 m i postoju tuż przed utratą sygnału błąd początku sięgał 9 s.
9. **Natywny bieg nie ma tętna ani kadencji** (wersja 1 kontraktu). Miary mają stan `brak`.
10. **Tempo na płaskim to model.** Zależy od jakości wysokości. Nachylenie ucinamy do ±30%. Wysokość z GPS telefonu jest słabsza niż barometr zegarka.
11. **Strefy tętna** wymagają tętna maksymalnego albo progów od osoby. One nie ma ich w profilu, więc demonstrator podaje wartość próbną.
12. **GPX nie mówi, czy stoper stał.** Dziura z ruchem (co najmniej 20 m i 0,5 m/s) jest traktowana jako utrata zapisu. Spacer z zatrzymanym stoperem zostanie policzony jako ruch.
13. **Wykresy** używają `wykres` z `signature.mjs` i 480 kubełków. Długi trening traci szczegół, a wykres nie ma przybliżania.
14. **Dostępność.** Płótno ma opis i klawiaturę, ale samej trasy czytnik ekranu nie przejdzie. Odpowiednikiem tekstowym są tabele.
15. **Prywatność: co zostaje.** Kształt bez współrzędnych da się dopasować do mapy, jeśli ktoś zna okolicę. Koło strefy widać z wielu tras, więc jej promień nie jest tajemnicą; tajemnicą jest położenie domu w środku (przesunięcie do 40% promienia). Trasa w całości w strefie (stadion pod domem) nie ma czego udostępnić.
16. **Mapa nie zna ról.** Kto jest „innym”, rozstrzyga One.

## Uwagi do cudzych modułów (propozycje, nic nie zmieniłem)

17. `przebieg.mjs`: dziura w GPX i TCX dłuższa niż 10 s dostaje `skad:'stoper'` także wtedy, gdy człowiek biegł. Poprawiam to na kopii w `rozdzielLuki`.
18. `przebieg.mjs`: dystans ze śladu sumuje surowe odczyty. Przy białym szumie na próbkę co sekundę i biegu 3 m/s wychodzi za dużo o: 0,15% (szum 0,15 m), 1,6% (0,4 m), 11% (1 m), 27% (1,5 m). Uwaga „ślad myli się o 1–2%” jest prawdziwa tylko dla czystego śladu.
19. `przebieg.mjs`: `kilometry()` potrafi oddać ostatni „niepełny” kilometr o długości poniżej metra. Odfiltrowuję odcinki krótsze niż 10 m.
20. `widok-przebiegu.mjs`: kształt trasy rysuje jedną linię przez luki.
21. `inwentaryzacja.test.mjs` nie przechodzi już na bazie, z powodu `native-run/` (opisane w `NATIVE-RUN.md`).

## Po dogrywce (podkład online, Map Signature)

- OpenFreeMap nie jest na liście dostawców One ani w polityce prywatności: decyzja i wpis należą do integratora (`INTEGRACJA.md`, punkt 8).
- Płynność podkładu na słabym telefonie niezmierzona (WebGL programowy w środowisku). Do sprawdzenia na fizycznym urządzeniu.
- OpenFreeMap to usługa darmowa bez umowy o dostępności. Gdy nie odpowiada, mapa wraca do trybu prywatnego; nic więcej nie gwarantuję.
- Trasy w galerii są zmyślone i nie idą po prawdziwych drogach, więc galeria pokazuje styl, a nie dopasowanie śladu do ulic.
- Zawyżanie dystansu GPX przy szumie: przyczyna i poprawka opisane, łatka nienałożona (cudzy plik).
- Nazwy na mapie pochodzą z danych OpenStreetMap w języku lokalnym; nie tłumaczę ich.
