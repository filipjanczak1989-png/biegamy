# Mapa zależności i dowody 1.4.7

Do odbioru przez Wicedyrektora, Janusza, Astrę I, III i V. BEFORE to zamrożone `db5785954e252a2d7feb81374f271eba37c54613`. Dane zmyślone, tylko adres lokalny. To dowody autora, nie odbiór.

## Gdzie stoi ochrona

```
 wypowiedź ──> reguły (glos, alarmy, kryzys, zagrozenia, rozpoznanie)
                 │ poziom
                 v
               straż (czeslaw/straz.mjs) ──zapis──> 1. klub.sqlite
                 │                          ├─────> 2. <świadek>/<id>-ochrona.sqlite
                 │                          ├─────> 3. plik-ślad z miejscem zajętym wcześniej
                 │                          └─────> 4. pamięć urządzenia osoby, tylko gdy żaden plik nie przyjął
                 │ jeden stan: blokada / ostrożnie / niepewny / plan
      ┌──────────┼───────────────┬──────────────────┐
      v          v               v                  v
  rozmowa   ekran planu   kalendarz, Dzisiaj   wysyłka na zegarek

 zgody, relacje, role ──> dziennik Genesis ──lustro──> <świadek>/<id>-decyzje.sqlite
 plan trenera i własny ──> klub.sqlite ───────lustro──> <świadek>/<id>-plany.sqlite
```

Świadek leży poza katalogiem baz: w laboratorium obok niego (`swiadek-one`), na serwerze w `<kopie>/ochrona`. Przy starcie serwer porównuje bazy ze świadkiem.

| Co zastaje przy starcie | Co robi |
|---|---|
| bazy starsze od świadka | dopisuje brakujące decyzje i wersje planów |
| bazy i świadek poszły różnymi drogami | tożsamość: serwer nie wstaje (503) do polecenia `uzgodnij`. Plan: stoi tylko plan tej osoby, do zapisu trenera |
| świadek zginął | jak wyżej |
| alarm zamknięty świadomie po kopii | nie wraca: liczy się chwila zamknięcia |
| nie wiadomo, czy zgłoszenie nie przepadło | „niepewny”: osoba potwierdza raz, trening do tego czasu stoi |

## Co od czego zależy

| Zmiana | Wymaga | Rusza | Jak wycofać |
|---|---|---|---|
| Zapas ochrony (J17-02) | katalog świadka | straż, eksport, czeslawStart, panel | powrót do 1.4.6: pliki zostają i śpią |
| Pamięć urządzenia | odpowiedź `nietrwale` z serwera | panel, okno Wiesława, paczka na telefon | jak wyżej |
| Świadek decyzji (KOP-01) | łańcuch Genesis | start, kopie, powrót wydania, nadzór | jak wyżej. Po ponownej aktualizacji świadek dogania bazy |
| Świadek planów (XXXVII-01) | świadek decyzji | plan, Wiesław, zegarek, usuwanie danych | jak wyżej |
| Reguły zagrożeń (J17-01) | nic | rozmowa | `git revert` pliku `zagrozenia.mjs` i wpięć |
| Reguły Cloud III | powyższe | rozmowa | jedna linia w `rozpoznanie.mjs`. Do porównań: `BM_ROZPOZNANIE=bez` |
| Zasady pomiaru | `sport-science/zasady-wysilku.mjs` | import, telefon, zegarek, ulica | zapis w bazie to zwykła korekta wpisu, 1.4.6 ją czyta |
| Odznaka zostaje | nic | gablota | jedna linia w `heritage/most.mjs` |
| 26 odznak z historii | polecenie operatora `przelicz-odznaki.mjs wlacz` | gablota, skrzynka | `wstrzymaj` albo `wycofaj`. Przed powrotem do 1.4.6: `przed-powrotem` |
| Zmiana u źródła | połączony zegarek | dziennik, Zegarek w Moim koncie, licznik na liście treningów | nic: przyjęta zmiana to zwykłe wycofanie i zwykły nowy wpis, 1.4.6 je czyta |
| Wyłącznik rekomendacji | nic | rozmowa, propozycje, odprawa | usunąć nazwę z `wylaczone`. 1.4.6 tej nazwy nie zna i z nią nie wstanie |

Samo wgranie nie dodaje tabel ani kolumn w bazach produktu, więc powrót do 1.4.6 jest możliwy. Dwie tabele zakłada dopiero włączenie przeliczenia odznak, a zdejmuje je `przed-powrotem`. Nowe dane leżą w plikach świadka.

## BEFORE i AFTER

| Sprawa | Narzędzie | 1.4.6 | 1.4.7 |
|---|---|---|---|
| J17-02: zajęta baza, restart | `ochrona-trwala`, tester RC XXXVI | plan 6,2 km po restarcie | trening stoi. RC XXXVI bez zmian: 0 błędów na 500 osobach po restarcie i na starym obrazie (`029c05af`) |
| J17-02: zajęty też zapas | `ochrona-trwala` | jak wyżej | trzeci plik przyjmuje |
| J17-02: żaden plik nie przyjmuje | `ochrona-trwala`, próba `ochrona` | jak wyżej | człowiek o tym wie, urządzenie pamięta, po nagłym końcu procesu „niepewny” |
| Eksport po nieudanym zapisie | `j17` Astry III | trening w symulatorze kalendarza | 4 z 4 bez wysyłki |
| KOP-01: zgoda, relacja, alarm, zamknięcie | `alarms.mjs` Astry I | były trener widzi 4257 m | wszystkie sześć trybów trzyma (`d3fff26b`) |
| XXXVII-01 na 500 osobach | tester RC XXXVII z dopisanymi grupami, 50 osób w grupie | niżej | niżej |
| Bieg usunięty albo przesunięty u źródła | `zmiany-zrodla`, próba `zegarek` | jedno zdanie bez liczb i „Ukryj”; przesuniętego nie dało się przyjąć | różnica z datą, godziną i liczbami, dwa przyciski, pamięć wyboru |
| Dziennik z przesuniętym biegiem w 1.4.6 i ponownie w 1.4.7 | otwarcie tej samej bazy przez oba wydania | nie dotyczy | oba czytają te same dwa biegi i tę samą gablotę |
| Rada od Wiesława przy wyłączonych rekomendacjach, 220 pytań z repozytorium | porównanie dwóch serwerów | nie dotyczy | 160 odpowiedzi bez zmian, 37 bez części z radą, 23 zastąpione zdaniem o wyłączeniu. Przejrzałem je sam: rady nie znalazłem. To nie jest dowód dla zdań spoza listy |
| MIG-UNDO | `meter5` Astry I | 12 771 m zamiast 4257 m | różnica 0 po każdym wyrównaniu |

Stary obraz baz, świadek na miejscu:

| Zmiana po kopii | Wiesław w 1.4.6 | Wiesław w 1.4.7 |
|---|---|---|
| nowy alarm | Interwały 6,2 km, 50 z 50 | 112, trening stoi, 50 z 50 |
| cofnięta zgoda | były trener czyta plan | odmowa 403 |
| zmiana trenera | czyta dawny, nowy nie | czyta nowy, dawny 403 |
| alarm zamknięty świadomie | wraca, 50 z 50 | nie wraca |
| skrócenie do 2,3 km | 6,2 km | 2,3 km |
| trening odwołany | 6,2 km | brak treningu |
| dzień wolny | 6,2 km | odpoczynek |
| spokojny bieg zamiast interwałów | Interwały | Spokojny bieg |
| dzień wolny po zgłoszeniu bólu | Interwały | odpoczynek, osoba raz potwierdza stan |

Ten sam obraz bez świadka planów: żaden z 500 planów nie jest podany jako pewny.

## Zestawy na numerze roboczym

| Zestaw | Numer | Wynik |
|---|---|---|
| pełna regresja | `f1bfdce4`, powtórzona na `0a7266d7` | 2535: 2533 dobre, 0 błędów, 2 pominięte (tylko Windows; reguły Cloud III przy świadomym wyłączeniu) |
| próby w Chrome | `39789098` | 74 dobre, 2 złe: `domyslna`, `odswiezenie`. Obie z winy próby, poprawione w `f1bfdce4` i powtórzone z dobrym wynikiem |
| aktualizacja 1.4.5, 1.4.6, 1.4.7, powrót do 1.4.6 i ponownie 1.4.7 | `f1bfdce4` | dwa profile, wpisy zostały |
| nowe celowe usterki | `39789098` | wykryte wszystkie |
| Linux na GitHubie 53000195386 | `39789098` | regresja na siedmiu godzinach dobra. Zadania z próbami czerwone przez `odswiezenie` |
| Linux 53020628969, cztery poprawione próby na siedmiu godzinach | `0a7266d7` | 27 z 28. Raz `wstrzymanie`: próba otwierała następny ekran, gdy poprzednia czynność jeszcze trwała. Powtórzone na wolnym łączu, poprawione |
| Windows 53028206207 | `79a575de` | 10 z 10. Wcześniej dwie części wisiały, bo próby usuwały katalog przed zamknięciem bazy, a raz nadzór zgłosił 503 i przyczyny już nie poznałem. Teraz próba ją wypisze |
| Linux 53028210110, trzy próby na siedmiu godzinach | `79a575de` | 21 z 21 |

To nie jest zestaw do nominacji. Przed nią wszystko idzie jeszcze raz na jednym, zamrożonym numerze.

Od `39789098` zmieniały się tylko próby i dokumenty, kod produktu nie.

## Czego te próby nie mówią

- Jeśli osoba cofnie przyjętą nową datę, przywracając dawny wpis, ocena treningu zostaje przy nowszym, wycofanym.
- Nie było prawdziwego zegarka, intervals.icu, dwóch telefonów ani serwera.
- Cofnięcia całej maszyny razem ze świadkiem serwer nie wykryje.
- Wpis wysłany do kalendarza przed odtworzeniem zostaje, dopóki osoba nie wznowi wysyłki albo go nie zdejmie.
- Reguły rozumienia mierzono na zestawach rozwojowych. Nowy, niewidziany zestaw ma Janusz.
- Tester RC XXXVII jest przypięty do 1.4.6 i dziennika Astry V, więc do 1.4.7 dopisałem własny wariant. Niezależny AFTER należy do Wicedyrektora.
