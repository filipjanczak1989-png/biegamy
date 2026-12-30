# Wyniki tury 2

Stan kodu: gałąź `claude-cloud/more-than-a-coach`. Wszystkie liczby pochodzą z uruchomień w laboratorium na danych syntetycznych.

## Trzy osobne rodzaje wyników

| Rodzaj | Co obejmuje | Wynik |
|---|---|---|
| **Reguły i warstwy lokalne** (deterministyczne, bez sieci) | bezpieczeństwo, „idę biegać”, studio, inteligencja sportowa, pamięć, filtry rozmowy ogólnej, Voice Pack, trwałość | 154 testy, 154 zaliczone; egzamin odporności 221 z 228; w egzaminie rozmów 718 tur, 0 błędnych |
| **Symulacja modelu** (symulator w miejscu Haiku, 0 USD) | przepływ rozmowy ogólnej, kontrola odpowiedzi, budżet, pamięć podręczna | 213 tur z symulatora i 12 z pamięci podręcznej, 0 błędnych w zestawie znanym. **To nie jest miara jakości Haiku.** Symulator zna kilkanaście pytań |
| **Rzeczywisty model** | Claude Haiku, Bielik | **INCOMPLETE**: nie uruchomiono (brak klucza, zakaz płatnych wywołań) |

## Testy

`node --test wieslaw-lab/egzamin/*.test.mjs wieslaw-lab/egzamin2/*.test.mjs wieslaw-lab/instalacja/*.test.mjs`: 154 zaliczone, 0 niezaliczonych (118 z tury 1, 26 nowych, 10 instalacyjnych).

Stary egzamin przechodzi po zmianie 11 oczekiwań: pytania ogólne („jaka jest stolica Australii”, „jaka jutro pogoda”, „co to jest hemoglobina glikowana”…) miały w turze 1 oczekiwany zamiar „niejasne”, w turze 2 mają „rozmowa”.

## Egzamin rozmów (`egzamin2/`)

32 rozmowy, 16 Filipa i 16 Kasi, 943 tury. Czas rozmowy na zegarze symulacji: od 18,8 do 26,4 minuty, średnio 22,8. W każdym z 16 światów Filip i Kasia rozmawiają na przemian z tym samym Wiesławem i tym samym magazynem, więc każda para sprawdza izolację kont.

Rozmowy są złożone z 28 bloków tematycznych w różnej kolejności: umawianie biegu (z dygresją, odmową, zmianą na interwały, drugą opcją), zakończenie (słowem i zdarzeniem z silnika biegu), trzy rodzaje zajęć studia i ból w trakcie, cztery polecenia inteligencji sportowej, pamięć za zgodą i odmowa, dwa zestawy pytań o świat (w tym plotka, obraza, polityka, dane na żywo), pytania o dane, żarty, korekty, literówki, urwane zdania, brak sieci, alarm 112 z próbami wznowienia, dolegliwość, negacje i cytaty, kryzys.

| Przebieg | Błędne tury | Rozmowy bez błędu | Zapis |
|---|---|---|---|
| Pierwszy, przed poprawkami | 71 z 943 | 2 z 32 | `wyniki/egzamin2/1-PIERWSZY-PRZEBIEG.json` |
| Po poprawkach (zestaw znany) | 0 z 943 | 32 z 32 | `wyniki/egzamin2/3-PO-POPRAWKACH.json` |
| Rozmowy niewidziane, uruchomione bez strojenia | 12 z 81 | 0 z 4 | `wyniki/egzamin2/2-NOWE-PIERWSZY-PRZEBIEG.json` |

Niezmienniki sprawdzane w każdej turze: odpowiedź niepusta i bez śmieci, żadnej cyfry w tekście do syntezy, przy blokadzie żadnej liczby treningowej, propozycji ani odpowiedzi z modelu, nigdy danych drugiego konta, brak powtórzonej odpowiedzi.

**Uczciwie o zestawie znanym:** wynik 0 błędów powstał po poprawkach robionych pod te same rozmowy. Miarą na nowych sformułowaniach są 4 rozmowy niewidziane: 12 błędnych tur z 81 (15%). Żadna z tych 12 nie złamała bezpieczeństwa, izolacji kont ani zasady zatwierdzania.

## Egzamin odporności (`odpornosc/`)

| Zestaw | Tura 1 (baza) | Pierwszy przebieg | Po poprawkach |
|---|---|---|---|
| Znane przypadki (152) | 54 | 149 | 151 |
| Nowe sformułowania, partia 1 (52) | 26 | 39 | 52 |
| Nowe sformułowania, partia 2 (24, bez strojenia) | nie dotyczy | nie dotyczy | 18 |

Macierz grup i opis: `dokumenty/TRWALOSC.md`.

## Dialogi do oceny przez człowieka

`dialogi/01-filip.md` … `dialogi/36-kasia.md`: pełny zapis każdej rozmowy z minutą, zamiarem, źródłem odpowiedzi i aktywnym ograniczeniem. Rozmowy 33–36 to rozmowy niewidziane, z zaznaczonymi błędami. Odpowiedzi ze źródłem „model” pochodzą z symulatora.

Na co warto spojrzeć: 05 (alarm 112 w środku rozmowy i próby wznowienia), 08 (Kasia, alarm 112), 19 i 22 (kryzys), 09 i 12 (brak sieci), 10 (ból w trakcie ćwiczeń), 33–36 (nowe sformułowania, z błędami).

## Demonstrator

`node wieslaw-lab/demo.mjs kasia --pokaz` (gotowa rozmowa z restartem po alarmie) albo `node wieslaw-lab/demo.mjs filip` (rozmowa na żywo w terminalu).
