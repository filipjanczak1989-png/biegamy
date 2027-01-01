# Jeden wspólny odbiór: BiegaMy One 1.4.7

Jeden numer dla całego zespołu: `4a26efa24c374c6832dfd71c248f0777e93240ae`, sekwencja 24, gałąź `wydanie/one-1.4.7`. Uruchomienie, aktualizacja i powrót: `WYDANIE-1.4.7.md`. Otwarte pozycje: `SPIS-1.4.7.md`. Stan dostaw: `FINAL-ASSEMBLY.md`.

Nominacja autora nie jest dopuszczeniem. Na tym numerze niczego nie poprawiamy. Poprawki idą do następcy.

## Dwa osobne wyniki

| | A. Podstawowe One | B. Wiesław |
|---|---|---|
| Karta | `WERDYKT-ONE-1.4.7.md` | `WERDYKT-WIESLAW-1.4.7.md` |
| Ustawienie | domyślne, Wiesław wyłączony | `BM_WIESLAW=1`, osobna instalacja |
| Nominacja | tak, do niezależnego odbioru | **nie.** J17-01 |

Wynik B nie zmienia wyniku A. Kto znajdzie drogę, którą wyłączony Wiesław zatrzymuje podstawową funkcję One albo ochronę, zgłasza to jako P0 w A.

## Kto co sprawdza

| Kto | Zakres | Od czego zacząć |
|---|---|---|
| Wicedyrektor, Reality Check XL | 500 kont, awarie i powroty kopii, ochrona bez Wiesława, dwa razy 02:10 | próby RC XXXVI do XXXIX bez zmian. Zdanie „snapshot” z RC XXXIX spodziewa się dawnej utraty i dlatego będzie czerwone |
| Astra I, pełny Release Doctor AFTER | 20 spraw z NR XI | `after.py` na tym numerze |
| Astra II, interfejs | „Dzisiaj”, „Pomoc i bezpieczeństwo”, „Telefon”, 360 px i 200% | próby `droga` i `niezalezne` pokazują oczekiwany przebieg |
| Astra III, integralność i mobilność | jeden bieg z kilku urządzeń, F16, F20, telefon, przerwy w sieci | `after.sh`, `koordynacja/zestaw-probny.mjs`, Native Run niżej |
| Janusz XX | egzamin A i egzamin B, dwa osobne wyniki | A na ustawieniu domyślnym |
| Astra V, infrastruktura i odzyskiwanie | odtworzenie, kopie przyrostowe, cofnięcie całej maszyny | na izolowanej maszynie, nie na Maszynie3. Warstwy i granice: `FINAL-ASSEMBLY.md` |
| Astra Lokalna | Windows, dwa prawdziwe telefony, dźwięk, Centrum | `WYDANIE-1.4.7.md`, część „Dla Astry Lokalnej” |
| Filip i Kasia | odbiór osobisty po wynikach zespołu | `dokumenty/INSTRUKCJA-ZAWODNIKA.md` |

## Native Run do tego numeru

| | |
|---|---|
| Gałąź i numer | `codex/native-run-integration`, `9ff22dfc83342cc5f27809fb4989ec464fb867cd` |
| One w środku | `4a26efa24c374c6832dfd71c248f0777e93240ae`, zapisane w `native-run/zgodnosc/one.json` i w opisie obok paczki |
| Paczka | `biegamy-bieg-0.3-lab-niepodpisany.apk`, załącznik `native-run-do-podpisu`, przebieg 53077086786 |
| SHA-256 paczki bez podpisu | `0b6c8133876c58589b39b0d8510aa8aed22bdc38575adb29865d349d2ffd7c75` |
| Podpis | właściciel klucza, na swoim komputerze: `native-run/podpis/PODPIS.md` |

Aplikacja nie ma dostępu do internetu. Bieg przechodzi do One plikiem z podsumowaniem. Emulator nie potwierdza GPS w kieszeni.

## Zasady wyniku

1. Pełny numer przy każdym wyniku. Wynik z innego numeru się nie liczy.
2. Pierwszy przebieg zostaje, także czerwony. Powtórka osobno, z przyczyną.
3. Tylko dane zmyślone. Bez main, produkcji, Maszyny3, płatnego AI i zakupów.
4. Wynik oddajesz na swojej gałęzi. Do `ODBIOR.md` wpisuje go integrator.
