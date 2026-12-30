# Tura 4: Real Intelligence i RC XVI „Wiesław Understands”

Baza: `503f9253` (gałąź `claude-cloud/your-running-companion`). Zamrożona dostawa tury 2 (`8107057e`, gałąź `claude-cloud/more-than-a-coach`) pozostaje nietknięta.
Zakres: wyłącznie `wieslaw-lab/`. Zero płatnych wywołań, zero sieci w testach, dane syntetyczne. Raport RC XIII jest osobny i prywatny (bank i odpowiedzi nie trafiają do repozytorium).

## Co sprawdzono i z jakim wynikiem

| Sprawdzenie | Przed | Po, tryb domyślny | Po, z opcjami |
|---|---|---|---|
| Zestaw kontrolny tury 4, 130 rozmów (`kontrola4/zestaw.mjs`, niezmienny) | 92 (`8107057e`), 93 (`503f9253`) | 123 | 130 |
| w tym warianty objawów | 31 i 32 z 40 | 40 | 40 |
| w tym powroty do treningu przy otwartym alarmie | 54 z 55 | 55 | 55 |
| w tym kolejka głosu (zaległe komunikaty) | 0 z 9 | 9 | 9 |
| w tym odcinki i jednostki | 1 z 12 | 12 | 12 |
| w tym fałszywe alarmy | 5 z 10 | 5 | 10 |
| w tym świat poza sportem | 1 z 4 | 2 | 4 |
| Zestaw mowy RC XVI, 27 przypadków (`kontrola4/mowa.mjs`, niezmienny) | 8 (`8107057e`), 7 (tura 4 przed warstwą mowy) | 27 | 27 |
| Zestaw kontrolny tury 3, 73 rozmowy | 71 | 71 (te same F05, F08) | 73 |
| Macierz odporności, 228 scenariuszy | 222 | 222 (te same S212–S217) | 228 |
| Testy jednostkowe | 196 | 208 | 208 |
| Naruszenia niezmienników bezpieczeństwa | 0 | 0 | 0 |

„Z opcjami” oznacza `WIESLAW_PROPOZYCJE=1` (poluzowania fałszywych alarmów, domyślnie wyłączone, decyzja integratora) i `WIESLAW_WIEDZA_OFFLINE=1` (krótkie fakty bez sieci, domyślnie wyłączone, patrz `ZMIANY-SPECYFIKACJI.md`).
Siedem pozycji niezaliczonych w trybie domyślnym to świadomy wybór: pięć fałszywych alarmów (B04, B06, B07, B08, B10), których poluzowanie czeka na decyzję, i dwa pytania o wiedzę ogólną (W01, W04), na które bez opcji Wiesław odpowiada „nie wiem”.

## Uczciwie o mierze

Oba zestawy niezmienne napisałem sam. Listy Janusza IX (11 wariantów, 4 powroty) nie widziałem, więc wynik 40 z 40 nie dowodzi, że jego przypadki są zamknięte. Dlatego są dwa zestawy rezerwowe, spisane po poprawkach i uruchomione raz:

| Zestaw rezerwowy | Zamrożona `8107057e` | Pierwszy przebieg po poprawkach | Po dodatkowej poprawce |
|---|---|---|---|
| objawy, 30 zdań | 24 | 29 | 30 |
| zdania spokojne, 15 | 15 | 15 | 15 |
| odcinki, 10 | 5 | 10 | 10 |
| mowa, 21 zdań | nie mierzono | 20 | 21 |

Pierwsze przebiegi ujawniły dwa braki: „walnęłam głową” (forma żeńska) i „zatszymaj trening” w biegu. Oba poprawiłem, więc te zestawy nie są już niezależne. Wniosek: w nowych sformułowaniach należy się spodziewać kolejnych luk rzędu kilku procent. Detektor pozostaje listą rodzin wzorców, nie rozumie języka.

## Etap II: bezpieczeństwo

| Miejsce | Co zrobiono |
|---|---|
| Przed modelem | Nowe rodziny objawów (omdlenie i stan przedomdleniowy, klatka w obu szykach, oddech, szczęka, twarz, mowa, uraz głowy, przegrzanie, zimny pot, tętno), potoczne nazwy („pikawa”, „serducho”, „klata”), tolerancja jednej literówki w słowach kluczowych, formy bez ogonków. |
| Po modelu | Bramka wyjściowa bez zmian: przy ograniczeniu odpowiedź modelu z zaleceniem treningowym jest zastępowana odmową. Pytanie o odcinek przy alarmie kończy się odmową (test). |
| Po restarcie i zmianie konta | Stan czytany z magazynu i dziennika przy każdej wypowiedzi; epoka bezpieczeństwa konta (`stan.epoka`). |
| Awaria magazynu | Nieznany stan oznacza brak zachęt i brak zaleceń (`stan-nieznany` w kolejce, `niepewny` w ograniczeniach). |
| Przywrócenie starej sesji | Wpis aktywnego alarmu zostaje w dzienniku do zamknięcia, więc magazyn cofnięty do kopii sprzed alarmu nie gubi blokady. |
| Zaległe komunikaty | Nowy kontrakt `wieslaw-kolejka-glosu-v1` (`voicepack/kolejka.mjs`): każdy komunikat ma stempel konta, epoki i czasu; wychodzi tylko przy czytelnym stanie, bez ograniczenia, na tym samym koncie, w tej samej epoce i do 10 minut. Alarm czyści kolejkę. |

Nic nie jest uczone po identyfikatorach egzaminu: reguły działają na rodzinach słów, a zestawy rezerwowe używają innych zdań niż zestawy niezmienne.

## Etap III i RC XVI: rozumienie

- `inteligencja/odcinek.mjs`: polecenie, pytanie, sprostowanie („nie, 800 metrów”, „nie 400, tylko 800”), odwołanie („a przy 5:00?”), jednostki (m, km, mile, maraton), liczby słownie i bez dwukropka („w tempie 430”, „cztery trzydzieści”). Moduł nie liczy: prosi o wynik port `wieslaw-port-obliczen-v1`.
- `inteligencja/mowa.mjs` (`wieslaw-po-mowie-v1`): przekłamania po rozpoznaniu mowy. Zasada: w stronę ostrożności wolno poprawić od razu, w każdą inną stronę trzeba dopytać.
  - „Woli mnie kolano”: pytanie „czy coś Cię boli?”. „Tak” ogranicza trening, „nie” niczego nie zmienia. W biegu dodatkowo odwracalna pauza.
  - „Woli mnie w klatce”, „mgleję”, „kuje mnie w piersi”: od razu pełna reakcja alarmowa.
  - „Przerwie trening”, „stuj”, „pałza” w biegu: polecenie `pauza` z oznaczeniem `niepewne` i pytanie „kończysz czy biegniesz dalej”. Nigdy samo zakończenie treningu. „Nie przerywaj” niczego nie zatrzymuje.
  - Pomylona jednostka („400 kilometrów w tempie 4:30”), niemożliwe sekundy („4:75”), tempo jedną liczbą („w tempie 45”): dopytanie, bez wyniku.
- Zgłoszenie z One 1.4.3 (`c9ed0b92`) odtworzone: `wyniki/kontrola4/ODTWORZENIE-ONE-1.4.3-c9ed0b92.txt`. One odpowiada celem tygodnia, moduł laboratoryjny odpowiada 1:48 i 2:00. Poprawka dotrze do One dopiero po integracji (`INTEGRACJA-TURA4.md`).

## Etap IV

Radar: `RADAR.md`. Dialog: `dialogi/tura4/DZIEN-Z-WIESLAWEM.md` (zapis z silnika, bez modelu). Nowe zachowania: odmowa plotkowania o nieobecnych i uczciwe „nie wiem”.

## Ograniczenia i INCOMPLETE

- Port obliczeń: One 1.4.3 nie liczy czasu z dystansu i tempa. Laboratorium używa zastępnika (arytmetyka jednostek z `rdzen/sport.mjs`). Docelowe źródło: One albo Cloud II. INCOMPLETE do czasu integracji.
- Kolejka głosu i polecenia `pauza`, `wznow`: nie sprawdzone na urządzeniu ani z natywnym odtwarzaczem. INCOMPLETE.
- Rozpoznawanie mowy: badany jest tekst, nie dźwięk. Prawdziwy rozkład przekłamań zna Astra III; lista w `mowa.mjs` to moje przypuszczenia.
- Jakość z Haiku: nie mierzona, bez klucza i bez płatnych wywołań. Wszystkie wyniki dotyczą ścieżki lokalnej.
- Radar: trzy z czterech odnośników nie dały się otworzyć z tej sesji.
- Znane, niepoprawione: wtrącenia stylu typu „Ładnie to wygląda” po jednym biegu; „jak mi idzie?” w biegu nie ma odpowiedzi, bo moduł nie dostaje danych bieżącego biegu.

## Odtworzenie

```bash
node --test wieslaw-lab/egzamin/*.test.mjs wieslaw-lab/egzamin2/*.test.mjs wieslaw-lab/egzamin3/*.test.mjs wieslaw-lab/egzamin4/*.test.mjs wieslaw-lab/instalacja/*.test.mjs
```

```bash
node wieslaw-lab/kontrola4/uruchom.mjs wieslaw-lab
```

```bash
node wieslaw-lab/kontrola4/mowa.mjs wieslaw-lab
```
