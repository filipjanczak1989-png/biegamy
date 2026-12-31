# Moduły niezależne w One

Stan na 25.12.2026. Spis w kodzie: `one/moduly.mjs`. Stan w swojej kopii pokazuje `node one/moduly.mjs`.

## Po co

World, Wiesław Next i inne moduły powstają obok One, mają własnych właścicieli i własne wydania. Decyzja Dyrektora: usterka jednego z nich nie może zatrzymać całej integracji. Dlatego każdy moduł jest w One gościem z umową i ma jeden z czterech stanów.

| Stan | Co to znaczy |
|---|---|
| dopuszczony | działa i służy prawdziwym ćwiczeniom osoby |
| laboratorium | działa jako pokaz, z wyraźnym napisem na ekranie (`one/laboratorium.mjs`) |
| tylko laboratorium | działa wyłącznie na serwerze laboratoryjnym z danymi syntetycznymi, na przykład w Centrum II. Serwer Bety go nie zna |
| niedopuszczony | nie wychodzi z serwera, a ekran mówi, że jest wyłączony. Powód jest w spisie |

## Co dziś czeka i na co

| Moduł | Stan | Co musi się stać |
|---|---|---|
| World: wyprawy Universe 4.0 i obraz doliny Świetlika w jednej scenie | laboratorium | odbiór na prawdziwej karcie graficznej i telefonie; przyjęcie złożenia przez obie Astry. Pogoda, jakość grafiki i strój mają po jednym polu, a na procesorze jakość to najwyżej Low. Renderer dostaje zamrożony kadr gry i nie może jej zmienić |
| Arena, zapisane wyprawy z punktem wznowienia, ulubione trasy i drużyny World | tylko laboratorium | zdanie w polityce prywatności o kodzie drużyny (osoby z tym samym kodem widzą nawzajem swoje czasy, bez nazw), odbiór w sieci z dwoma studiami. Dane są już w mapie danych: znikają z kontem i są w jego kopii |
| Wiesław Next | laboratorium | zostaje pokazem na przykładowych danych |
| Wiesław, prowadzenie ćwiczeń | dopuszczony | nic. Prowadzi mobilność z planu i trening wizyty w studiu |
| Kalendarz | dopuszczony | nic |
| Studio OS (obiekt, karnety, zajęcia na żywo, urządzenia) | dopuszczony | niezależny odbiór tego wydania. Część 14 polityki prywatności i umowa ze studiem u prawnika. Bez tej części w polityce moduł zamyka się sam, a zwykłe studio One działa dalej |
| Wiesław, rozmowa o planie i dzienniku | tylko laboratorium | zdanie w polityce prywatności o rozmowach (30 dni), odbiór prywatności na serwerze testowym, decyzja Dyrektora. Odpowiada z danych, bez modelu AI. Model wymaga osobnej, zatwierdzonej zgody |
| Ulica Miasta Dobra | tylko laboratorium | tekst zgody na udział u prawnika, rozdział w polityce prywatności, decyzja, kto zakłada ulicę w organizacji, odbiór prywatności. Liczy kilometry z dziennika tylko tych osób, które zapisały zgodę, a sumę pokazuje od trzech osób |
| Wydarzenia Miasta Dobra | niedopuszczony | zapis zgody na udział publiczny w Genesis (tekst u prawnika), bo dziś żyje tylko w sesji; trwały rejestr uczestników; tabele `heritage_ulice_publiczne`, `historia_ulic` i `u3_suma` (sama liczba osób, które odeszły) w mapie danych; odbiór. Sumę po usunięciu konta trzyma już jeden licznik, `heritage_akcja_odeszli`. Działa w osobnym laboratorium: `node one/universe-lab.mjs <projekt.json>` |
| Wiesław Live (bieg z GPS) | niedopuszczony | zapis do dziennika One zamiast własnej pamięci przeglądarki, zgoda na położenie, odbiór w terenie |
| Aplikacja na Androida | niedopuszczony | ustalenie, dlaczego Samsung odrzuca instalację |

## Umowa każdego modułu

1. **Jedno konto i jedne uprawnienia.** Moduł nie zna konta, sesji ani innych osób. Otwiera go zalogowana osoba w One, a One przekazuje mu tylko to, co wymienia kolumna „czyta”.
2. **Ramka bez dostępu.** World, Wiesław Next i Kalendarz działają w ramce `sandbox="allow-scripts"`, bez sieci, kamery, mikrofonu i położenia. Rozmawiają z One wyłącznie wiadomościami, które One sprawdza.
3. **Zapis tylko przez One.** Z ramki wychodzą tylko wyniki wirtualne World: polecenie `wynikGry`, a w laboratorium także `atlas` (wyprawa, ulubione trasy i czasy tras) i `arena`. Nie trafiają do dziennika, odznak, planu ani Miasta Dobra. W drugą stronę World dostaje opis dnia i długości odcinków, bez tempa, tętna i słów trenera. Wiesław w rozmowie nie zapisuje niczego w One: czyta poleceniami serwera, sesją pytającego, i zostawia propozycję, którą człowiek zatwierdza sam.
4. **Przypięte wydanie.** Każdy plik ma sumę SHA-256 w `one/wersje.json`. Moduł, którego pliki się nie zgadzają, sam staje się niedopuszczony. Pozostałe działają. Rozmowa z Wiesławem i Studio OS są częścią wydania, więc pilnuje ich zwykły odbiór.
5. **Najpierw polityka prywatności.** Moduł z polem `zapowiedz` działa na prawdziwym serwerze dopiero wtedy, gdy polityka ma rozdział o tej nazwie.

## Jak wyłączyć moduł

- **Na serwerze, od ręki:** `"wylaczone": ["world"]` w `konfiguracja.json` i ponowny start. Serwer może moduł wyłączyć, ale nie włączy takiego, którego nie dopuszcza wydanie.
- **Wiesław jest opcjonalny i domyślnie wyłączony** (INDEPENDENT ONE, 31.12.2026). Włącza go tylko `"wieslaw": true`, a na własnym komputerze `BM_WIESLAW=1`. Bez tego One jest kompletne: `koordynacja/WERDYKT-ONE-1.4.7.md`.
- **Same rekomendacje Wiesława, gdy jest włączony:** `"wylaczone": ["wieslaw-rekomendacje"]`. Rozmowa i ochrona zostają. Zakres i zależności: `czeslaw/REKOMENDACJE.md`.
- **W wydaniu:** `stan:'niedopuszczony'` i `powod` w `one/moduly.mjs`. Od tej chwili próby tego modułu nie zatrzymują odbioru całości (`convergence/kandydat.mjs`), a pozostałe są nadal obowiązkowe.

Osoba nie traci niczego swojego: dawne wyniki World widać dalej, a plan, dziennik i konto nie zależą od modułów. Po wyłączeniu Studio OS zostają zapisy na zajęcia, obecności, lokalizacje i zapłacone karnetem wejścia, bo prowadzi je dziennik wizyt One. Znikają ekrany obiektu i strona `/stanowisko`, a urządzenia dostają odmowę.

## Przełączniki, które mają własny mechanizm

| Co | Gdzie | Dziś |
|---|---|---|
| Zegarek (intervals.icu) | `zegarek` w konfiguracji i zgłoszenie aplikacji | próbny, czeka na zgłoszenie |
| Import FIT i GPX | decyzja operatora dla organizacji w Genesis | zamknięte, dopóki operator nie dopuści |
| Powiadomienia na telefon | port wysyłki, którego serwer nie podaje | wyłączone, decyzja M-9 |
| Rozmowa z modelem AI | brama prywatności i zatwierdzony tekst zgody | zamknięta |
| Regeneracja, Ból i dyskomfort | rozdział w `dokumenty/ZGODY-ZDROWIE.md` | zamknięte, tekst u prawnika |

## Dowody

`one/moduly.test.mjs`: każdy adres modułu ma jednego właściciela, przypięte źródła zgadzają się z instalatorem, wyłączony World znika z serwera i menu, a plan, dziennik i dawne wyniki działają dalej, moduł ze zmienionym plikiem wypada sam, literówka w wyłączniku zatrzymuje start, a odbiór całości pomija tylko próby modułu niedopuszczonego.
