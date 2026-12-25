# Moduły niezależne w One

Stan na 25.12.2026. Spis w kodzie: `one/moduly.mjs`. Stan w swojej kopii pokazuje `node one/moduly.mjs`.

## Po co

World, Czesław Next i inne moduły powstają obok One, mają własnych właścicieli i własne wydania. Decyzja Dyrektora: usterka jednego z nich nie może zatrzymać całej integracji. Dlatego każdy moduł jest w One gościem z umową i ma jeden z czterech stanów.

| Stan | Co to znaczy |
|---|---|
| dopuszczony | działa i służy prawdziwym ćwiczeniom osoby |
| laboratorium | działa jako pokaz, z wyraźnym napisem na ekranie (`one/laboratorium.mjs`) |
| tylko laboratorium | działa wyłącznie na serwerze laboratoryjnym z danymi syntetycznymi, na przykład w Centrum II. Serwer Bety go nie zna |
| niedopuszczony | nie wychodzi z serwera, a ekran mówi, że jest wyłączony. Powód jest w spisie |

## Co dziś czeka i na co

| Moduł | Stan | Co musi się stać |
|---|---|---|
| World 2.0, wydanie Universe (sześć tras, duch, próby) | laboratorium | odbiór na prawdziwej karcie graficznej i telefonie |
| Czesław Next | laboratorium | zostaje pokazem na przykładowych danych |
| Czesław, prowadzenie ćwiczeń | dopuszczony | nic. Prowadzi mobilność z planu i trening wizyty w studiu |
| Kalendarz | dopuszczony | nic |
| Studio OS (obiekt, karnety, zajęcia na żywo, urządzenia) | dopuszczony | niezależny odbiór tego wydania. Część 14 polityki prywatności i umowa ze studiem u prawnika. Bez tej części w polityce moduł zamyka się sam, a zwykłe studio One działa dalej |
| Czesław, rozmowa o planie i dzienniku | tylko laboratorium | zdanie w polityce prywatności o rozmowach (30 dni), odbiór prywatności na serwerze testowym, decyzja Dyrektora. Odpowiada z danych, bez modelu AI. Model wymaga osobnej, zatwierdzonej zgody |
| Wydarzenia Miasta Dobra | niedopuszczony | zgoda na udział publiczny (tekst u prawnika), lista uczestników z Genesis, tabele `heritage_ulice_publiczne` i `historia_ulic` w mapie danych, strona w polityce prywatności, odbiór |
| Czesław Live (bieg z GPS) | niedopuszczony | zapis do dziennika One zamiast własnej pamięci przeglądarki, zgoda na położenie, odbiór w terenie |
| Aplikacja na Androida | niedopuszczony | ustalenie, dlaczego Samsung odrzuca instalację |

## Umowa każdego modułu

1. **Jedno konto i jedne uprawnienia.** Moduł nie zna konta, sesji ani innych osób. Otwiera go zalogowana osoba w One, a One przekazuje mu tylko to, co wymienia kolumna „czyta”.
2. **Ramka bez dostępu.** World, Czesław Next i Kalendarz działają w ramce `sandbox="allow-scripts"`, bez sieci, kamery, mikrofonu i położenia. Rozmawiają z One wyłącznie wiadomościami, które One sprawdza.
3. **Zapis tylko przez One.** Jedyny zapis z ramki to wynik wirtualny World, polecenie `wynikGry`. Nie trafia do dziennika, odznak, planu ani Miasta Dobra. Czesław w rozmowie nie zapisuje niczego w One: czyta poleceniami serwera, sesją pytającego, i zostawia propozycję, którą człowiek zatwierdza sam.
4. **Przypięte wydanie.** Każdy plik ma sumę SHA-256 w `one/wersje.json`. Moduł, którego pliki się nie zgadzają, sam staje się niedopuszczony. Pozostałe działają. Rozmowa z Czesławem i Studio OS są częścią wydania, więc pilnuje ich zwykły odbiór.
5. **Najpierw polityka prywatności.** Moduł z polem `zapowiedz` działa na prawdziwym serwerze dopiero wtedy, gdy polityka ma rozdział o tej nazwie.

## Jak wyłączyć moduł

- **Na serwerze, od ręki:** `"wylaczone": ["world"]` w `konfiguracja.json` i ponowny start. Serwer może moduł wyłączyć, ale nie włączy takiego, którego nie dopuszcza wydanie.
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
