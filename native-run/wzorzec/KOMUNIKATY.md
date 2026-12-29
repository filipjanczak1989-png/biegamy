# NR-01 — zdarzenia dla warstwy głosu (Astra III)

Silnik nie mówi i nie układa zdań. Oddaje zdarzenia: co się stało, kiedy i z jakimi liczbami. Synteza, dobór słów i kolejka audio należą do Astry III.

## Dwa poziomy

1. `komunikaty` w wyniku silnika: lista kodów z kontraktu `native-run-v1` (sekcja 8), bez zmian. To jest to, co sprawdzają wektory.
2. `szczegoly.komunikaty`: te same komunikaty z czasem i danymi: `{t, a, kod, dane?}` (`t` czas dziennika, `a` czas aktywny, oba w ms).
3. `zdarzenia(szczegoly.komunikaty, kontekst)` z `wieslaw.mjs`: zdarzenia semantyczne po filtrze bezpieczeństwa → `{zdarzenia, wstrzymane}`.

## Zdarzenia

| Zdarzenie | Z kodu silnika | Dane | Uwagi |
|---|---|---|---|
| `start` | — | — | zawsze pierwsze, `t = 0` |
| `kilometr` | `kilometr` | `nr` | |
| `przygotuj-zmiane` | `koniec-odcinka-za` | `ms` albo `metry` do końca | 10 s albo 50 m przed końcem; przy krótkim odcinku w połowie; raz na odcinek |
| `poczatek-odcinka` | `odcinek` | `nr`, `rodzaj`, `po` | |
| `poczatek-interwalu` | `odcinek`, gdy nowy odcinek to `praca` | `nr`, `rodzaj`, `po` | |
| `koniec-interwalu` | `odcinek` albo `koniec-planu` po odcinku `praca` | `nr` | przed zdarzeniem następnego odcinka |
| `powyzej-celu` | `za-szybko` | `tempo`, `zakres`, `sygnal` | `charakter: "zwolnij"` |
| `ponizej-celu` | `za-wolno` | `tempo`, `zakres`, `sygnal` | `charakter: "informacja"`; nigdy polecenie przyspieszenia |
| `w-celu` | `w-tempie` | `tempo` | tylko po wypowiedzianej uwadze |
| `utrata-gps` | `brak-sygnalu` | — | raz, po 15 s bez dobrego odczytu |
| `powrot-gps` | `sygnal-wrocil` | — | raz, przy pierwszym dobrym odczycie |
| `koniec-planu` | `koniec-planu` | `po` | trening trwa dalej |
| `pauza`, `wznowienie`, `przerwa`, `koniec` | te same | — | |

W zbiorze zdarzeń nie ma zachęty do przyspieszenia i nie należy jej dodawać w warstwie głosu. `ponizej-celu` to informacja o fakcie.

## Stabilizacja, histereza, limity

W silniku (reguły kontraktu i ich doprecyzowanie):
- tempo z okna 30 s, liczone tylko z danych bieżącego odcinka, co najmniej 10 s i 20 m danych;
- uwaga po 10 s nieprzerwanego odchylenia w tę samą stronę, widocznego także w ostatnich 6 s; w chwili uwagi ostatnie 4 s też muszą być poza zakresem;
- powtórka najwcześniej po 60 s, najwyżej dwie uwagi na odcinek w jedną stronę;
- `w-tempie` po 5 s w zakresie, raz, tylko jeśli wcześniej była uwaga;
- na postoju, w luce i przez 30 s po luce tempo nie jest oceniane albo uwaga niesie `sygnal: "ograniczony"`.

W warstwie zdarzeń:
- to samo zdarzenie o tempie nie częściej niż co 60 s, także przez granice odcinków (dwadzieścia odcinków po 30 s nie daje dwudziestu uwag);
- `w-celu` tylko wtedy, gdy poprzedzająca uwaga została wypowiedziana.

## Filtr bezpieczeństwa

Kontekst: `{celZatwierdzony: bool, sygnaly: [{t, rodzaj: "zdrowie" | "samopoczucie"}]}`. Sygnał działa od swojej chwili do końca treningu.

| Sytuacja | Skutek | Powód w `wstrzymane` |
|---|---|---|
| sygnał zdrowotny | od tej chwili żadnego zdarzenia o tempie; pomiar i pozostałe zdarzenia bez zmian | `sygnał zdrowotny` |
| cel niezatwierdzony | żadnego zdarzenia o tempie | `brak zatwierdzonego celu` |
| nietypowe samopoczucie | bez `ponizej-celu`; `powyzej-celu` zostaje | `nietypowe samopoczucie` |
| niepewny GPS (dokładność gorsza niż 15 m albo do 30 s po luce) | bez `ponizej-celu` | `niepewny GPS` |
| to samo zdarzenie w ciągu 60 s | pominięte | `to samo niedawno` |

Wstrzymane zdarzenia nie giną: są w `wstrzymane` z powodem, do dowodów i do diagnostyki. Plan bez zakresu tempa nie daje żadnych uwag już w silniku.
`plan.mjs` wpisuje zakres tylko wtedy, gdy wiersz treningu ma oba końce albo wywołujący poda tolerancję: silnik nie dostaje celu, którego nikt nie zatwierdził.

## Czego warstwa głosu nie powinna robić

Nie liczyć tempa sama, nie powtarzać zdarzenia według własnego zegara, nie zamieniać `ponizej-celu` na polecenie, nie mówić o tempie po `utrata-gps` przed `powrot-gps`.
Kolejność w `zdarzenia` jest kolejnością wypowiedzi; zdarzenia z tej samej chwili (`koniec-interwalu`, potem `poczatek-odcinka`) można połączyć w jedno zdanie.
