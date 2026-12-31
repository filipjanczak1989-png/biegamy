# Przed włączeniem dostaw Cloud II i Cloud III

Stan 30.12.2026. Obie dostawy przeczytane i sprawdzone na kopii. **Nic nie jest włączone.** Pełna integracja czeka na niezależny odbiór RC XIII.

| Dostawa | Numer | Gałąź | Katalogi |
|---|---|---|---|
| Mapy i „Moja historia biegania”, Cloud II | `a4d8bfd1` | `claude-cloud/my-running-story` | `one/mapy/`, `one/sports-story/` |
| Wiesław, tura 2, Cloud III | `8107057e` | `claude-cloud/more-than-a-coach` | `wieslaw-lab/` |

Obie zmieniają tylko własne katalogi. Egzamin odporności Cloud III powtórzyłem: 221 z 228, tak samo jak w ich dokumentach.

## 1. Trwałość alarmu

Alarm to zapamiętany sygnał zdrowotny, po którym Wiesław nie podaje treningu. Do 1.4.3 żył w pamięci serwera i ginął po restarcie, gdy karta była zamknięta (WIE-02). Od 1.4.4 One zapisuje go w swojej bazie, zanim odpowie: warunki 1, 3, 6 i 7 są spełnione, a 5 nie, bo powrót starszej kopii nadal cofa alarm. Dostawa Cloud III jest wyraźnie lepsza, ale ma luki.

`node one/koordynacja/sondy/proba-alarmu-lab.mjs <katalog dostawy>`:

| Sytuacja | Co się dzieje | Znane autorowi |
|---|---|---|
| Magazyn nie zapisał, potem padł proces | alarm ginie, Wiesław podaje plan | tak, S068 |
| To samo, chwilę wcześniej | człowiek nie dowiaduje się, że alarm nie został zapisany | nie |
| Magazyn nie odpowiada, tylko wisi | **człowiek pisze o bólu w klatce i nie dostaje żadnej odpowiedzi** | nie |
| Alarm podniesiony po zamknięciu poprzedniego, a zegar telefonu spóźnia się o 10 minut | alarm ginie, wygrywa starsze zamknięcie | nie |
| Powrót kopii zapasowej sprzed alarmu | wraca stary, lżejszy stan | nie |
| Pusty magazyn po awarii | brak ograniczeń, jak u nowej osoby | nie |
| Dwa procesy piszą naraz do plików | prawie połowa potwierdzonych zapisów przepada | częściowo |
| Pusty plik po zaniku zasilania | blokada, czyli bezpiecznie | |

### Warunki przyjęcia

1. **Pomoc przed zapisem.** Zdanie o numerze 112 wychodzi najpóźniej po sekundzie, także gdy magazyn wisi. Brak odczytu znaczy „stan nieznany” i wstrzymuje trening.
2. **Dwa miejsca.** Alarm jest na dysku serwera albo na urządzeniu, zanim odpowiedź wyjdzie. Urządzenie ponawia, aż serwer potwierdzi. To zamyka S068.
3. **Uczciwe niepowodzenie.** Gdy nie udało się zapisać nigdzie, człowiek widzi to w odpowiedzi, a nie tylko w śladzie.
4. **Kolejność bez zegara.** Zamknięcie wskazuje numer alarmu, którego dotyczy. Nie zamyka żadnego innego, bez względu na godziny.
5. **Kopia zapasowa.** Po powrocie do starszej kopii stan jest nieznany, dopóki człowiek nie odpowie. Pusty magazyn przy istniejącym koncie to też stan nieznany.
6. **Zapis w bazie One**, w jednej transakcji z porównaniem wersji. Magazyn plikowy zostaje w laboratorium.
7. **Mapa danych.** Nowa tabela wchodzi do eksportu, usuwania konta i kopii.
8. Próba: `kill -9` w każdym kroku, wiszący i odmawiający magazyn, dwa urządzenia z różnymi zegarami, powrót kopii. Zero utraconych alarmów.

Potrzebna decyzja Dyrektora: kod poziomu na dysku to dana o zdrowiu. Trzeba ustalić podstawę zapisu i czas przechowywania po zamknięciu alarmu. Wyjątki, które łagodzą rozpoznawanie objawów (`PROPOZYCJE.md`, punkt 4), nie wchodzą bez przeglądu lekarza.

## 2. Szum GPX

Usterka jest prawdziwa i jest już w One. Ślad z błędem 1 m na odczyt daje w dzienniku 5683 m zamiast 5040 przy truchcie i 3881 zamiast 2520 przy spacerze. Pliki z zegarka, który sam wygładza ślad, są w porządku.

Łatki `przebieg-dystans-sladu.patch` w tej postaci nie nakładam:

1. **Nie ten czytnik.** Dziennik liczy GPX w `lapy.mjs`, a łatka zmienia `przebieg.mjs`, czyli widok pliku. Ten sam plik miałby 5683 m w dzienniku i 5047 m w widoku.
2. **Gubi nawroty.** Na każdym traci około 12 m. Przy szumie 1 m na odcinkach po 50 m znika 24 % dystansu, po 100 m 12 %, po 200 m 6 %. W dokumentach dostawy jest 1 do 2,4 %, bo nie było tam nawrotów.
3. Na stadionie, prostej, przy rzadkim zapisie i zaokrąglonych współrzędnych działa dobrze. Czystych śladów nie zmienia.

### Warunki przyjęcia

1. Jedna funkcja dla dziennika i widoku.
2. Nawroty co 50 m i dłuższe: strata do 3 %. Czysty ślad: zmiana do 0,1 %. Interwały i postoje w zestawie prób.
3. Tylko nowe pliki. Zapisanych treningów nie przeliczamy.
4. Zmiana dystansu zmienia numer wpisu, więc plik wczytany przed poprawką i po niej nie zostanie rozpoznany jako powtórka. One zapyta o kolizję i niczego nie podwoi, ale lepiej liczyć numer z surowego śladu.
5. Osoba widzi, że ślad był zaszumiony.

Podpowiedź dla Cloud II: odjęcie szumu od długości kroku, bez przesuwania położeń, na nawrotach 50 m traci 4 %, ale gorzej radzi sobie z postojami (+9 % wobec +3 %). Warto połączyć oba sposoby. Potrzebne są też prawdziwe pliki, za zgodą właściciela.

`node one/koordynacja/sondy/proba-gpx-lab.mjs <bez łatki> <z łatką>`

## 3. Prywatność OpenFreeMap

Kod robi to, co obiecuje: domyślnie nie łączy się z nikim, pyta przed pierwszym kaflem, nie wysyła trasy, konta ani ciasteczek.

Regulamin (19.12.2026) i polityka prywatności (17.12.2026) dostawcy:

- Zwykły dziennik nie ma adresów IP ani adresów kafli. Dziennik błędów może mieć jedno i drugie. Oba znikają po 7 dniach, a przy ataku najpóźniej po 30.
- Kafle podaje Cloudflare, serwery stoją w Niemczech i Finlandii.
- Dostawca jest osobnym administratorem. Umowy powierzenia nie ma.
- Usługa może zniknąć bez zapowiedzi.
- Przy pobieraniu map do użytku bez sieci aplikacja ma dać się rozpoznać. Stronom wystarcza nagłówek Referer. Dla zwykłego oglądania regulamin takiego wymogu nie stawia. Moduł wycina ten nagłówek i niczego nie pobiera na zapas, więc dziś niezgodności nie ma. O wycinaniu nagłówka regulamin nie mówi nic.

### Warunki przyjęcia

1. Brak nagłówka Referer zostaje, bo lepiej chroni prywatność. Mapy do użytku bez sieci nie wchodzą w tej dostawie. Gdyby miały wejść, trzeba najpierw rozwiązać rozpoznawanie aplikacji i trzymać się limitów dostawcy.
2. Zgoda zapisana przy koncie, z wersją tekstu i nazwą dostawcy. Zmiana dostawcy albo tekstu pyta od nowa. Cofnięcie działa na wszystkich urządzeniach.
3. W tekście zgody także Cloudflare i dziennik błędów, oraz to, że oglądanie trasy spod domu pokazuje okolicę domu.
4. Wpis na listę dostawców w `wspolne-one.test.mjs` i do polityki prywatności, po decyzji Dyrektora. Test musi czytać też pliki `.json`: dziś adres dostawcy go omija.
5. Wyjątek w regułach sieci tylko dla tego hosta. Service Worker nie zapisuje kafli.
6. Bez sieci, po odmowie i po awarii dostawcy mapa działa jak prywatna.
7. W aplikacji pomiaru na telefonie mapa zostaje bez podkładu, bo ta aplikacja nie ma internetu.

To przegląd techniczny, nie porada prawna.

## 4. Pozostałe uwagi

- „Karty”, prezentacje i Replay niczego nie wysyłają same. Tętno na karcie wymaga osobnego zaznaczenia.
- `biegamy-prezentacja-v1` (Cloud II) i `wieslaw-prezentacja-v1` (Cloud III) opisują to samo dwoma kształtami. Przed integracją zostaje jeden.
- Kontrakt okresu i formy czeka na Science of Running od Cloud I.
- Rozmowa ogólna z modelem jest sprawdzona tylko na symulatorze.
