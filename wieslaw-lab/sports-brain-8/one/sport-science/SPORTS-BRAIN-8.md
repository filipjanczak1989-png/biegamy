# Sports Brain VIII: każda liczba ma znaczenie

31.12.2026. Integrator: `8b58834c0e6cd18e6b85353b2407f4fb77a940d7` (`codex/claudius-stabilizacja-133`). Dane zmyślone, bez płatnych wywołań. Cudzych gałęzi i produkcji nie zmieniałem.

**Część sportowa jest gotowa do integracji.** Klaudiusz I przyjął już łatkę 03. Do przyjęcia są cztery małe łatki. Najpilniejsza jest 07.

## Co dostajesz

| Dostawa | Plik |
|---|---|
| Jeden kontrakt końcowy | `kontrakt-koncowy.json` |
| Łatki, kolejność, wycofanie | `dostawa-odznaki/INSTRUKCJA.md` |
| Funkcje naprawdę dostępne w One | `MAPA-SILNIKA-SPORTOWEGO.md` |
| Metody, źródła, ograniczenia | `MACIERZ-METOD.md` |
| 144 odznaki po integracji | `ODZNAKI-AUDYT.md` |
| Dziesięć lat i skutki poprawek | `SPORTS-BRAIN-7.md` |

## Znalezione błędy

1. **Przeciek w kolekcji odznak.** Kto udostępnił ostatnie odznaki, mógł pokazać innym także odznakę z samopoczucia. Test pokazał to przed poprawką. Naprawia łatka 07.
2. **Ten sam bieg liczony dwa razy przy złym zegarze.** 24 km zamiast 12 km, potwierdził to też RC XXXIX. Łatka 03, która o to pyta, jest już w One. Łatka 04 robi to samo w dalszej podróży.
3. **31 odznak nie do zdobycia widać w galerii.** Łatka 05.
4. **Plik CSV trendów liczy czas w ruchu**, a dziennik czas całkowity, i nie mówi o tym. Łatka 06 podpisuje kolumnę. Zrównanie obu zmieniłoby istniejący test, więc zostawiam to Klaudiuszowi I.

## Jeden wysiłek, jeden wynik

31 przypadków na prawdziwej bramce One: telefon, zegarek, FIT, synchronizacja, wpis ręczny, korekta, stara aplikacja, utrata urządzenia, kopia, strefy, zmiana czasu, północ, przerwy, bieg wielodniowy. Wynik zgodny z opisem: 31 z 31, na `8b58834c` i z łatką 04. Zgodny z opisem nie znaczy zawsze idealny: część przypadków opisuje znane ograniczenie, na przykład wznowiony bieg jako dwa treningi.

## Te same liczby wszędzie

Dziennik, raport zawodnika, trendy, cel tygodnia, raport trenera, zespół, odznaki i Wiesław podają te same kilometry, czasy i rekordy. Sprawdzone też po poprawce, ukryciu i przywróceniu biegu. Wiesław nie powtarza starej liczby w tej samej rozmowie. Po cofnięciu zgody, końcu relacji z trenerem i odejściu z klubu starych wyników nikt nie odczyta. Test: `zgodnosc-ekranow.test.mjs`.

Kontrakt zgadza się z `wieslaw-towarzysz-v1` Cloud III (czytany na `af9e65eb`): Wiesław czyta dane sesją pytającego i nie ma szerszego dostępu. Z Cloud III tego nie omawiałem, porównałem dokument.

## Zgodność z integratorem

- Cztery łatki nakładają się czysto w kolejności 04–07. Po wycofaniu kod jest identyczny z `8b58834c`.
- Testy One związane z łatkami przechodzą (20 plików), a testy mojego modułu 18 z 18. Trzy pliki są czerwone tak samo z łatkami i bez nich: `convergence-duchy`, `convergence-manifest`, `convergence-siec`.
- `convergence-beta23` i `hosting-diagnostyka` nie kończą się w moim kontenerze. Powinien je uruchomić Klaudiusz I.
- Pełnego odbioru nie robiłem: RC XL należy do Wicedyrektora. Prawdziwych plików z zegarków i telefonu nie badałem.

## Decyzje Dyrektora

| Pytanie | Moja rekomendacja |
|---|---|
| Czy pytać także o zegarek, który w podróży został na polskiej godzinie (łatka 04)? | tak: w symulacji podwójne biegi po podróży spadły ze 199 do 23, bez nowych zbędnych pytań |
| Czy ukryć 31 odznak nie do zdobycia (łatka 05)? | tak |
| Czy pozostałe 79 odznak też ma mieć datę treningu zamiast daty otwarcia aplikacji? | tak, tylko dla nowych |
| Czy dalej przyznawać osiem odznak za bieganie codziennie bez odpoczynku? | wstrzymać nowe, zdobyte zostają |
| Czy uruchomić cztery odznaki, do których wystarczy sam bieg: `maratonczyk`, `poranek_5`, `noc_marathon`, `ultra_mindset`? | może poczekać |
| Czy pytać, gdy zegarek zapisał w tym czasie jazdę, a telefon bieg? | tak, przyjmuje osoba |
| Czy bieg wznowiony po przerwaniu zapisu to jeden trening? | tak, po potwierdzeniu przez osobę |
| Czy po zmianie zegarka zadać jedno pytanie zbiorcze? | tak |
| FIT bez okrążeń, powtórzenia krótsze niż 90 s (FIT-02) | nie oceniać ich |
| Czy wdrożyć ekran „Dlaczego mój wynik się zmienił”? | tak, po scaleniu |

Dystans z niewygładzonego pliku GPX (GPX-01) jest nadal otwarty: moja dawna łatka gubiła nawroty i nie nadaje się do przyjęcia.
