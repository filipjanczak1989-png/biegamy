# Grand Convergence RC4 • przekazanie dla Klaudiusza I i Astry Cloud III

Propozycja do uzgodnienia, bez zmiany kodu obu dostaw. Wyniki autora z izolowanego Linuksa.

| Wejście | Dokładny commit |
|---|---|
| codex/one-grand-convergence | b962df1ec3bf15a0cfc8873740036da8bc59763b |
| codex/world-beyond-reality | c38d772674e611fb3562a1cd980db473c301a4d6 |
| codex/universe-4 | 4be098d49252769028d1c701726abf7da46324a5 |
| codex/universe-4-qa | 614023d00f8eb26feb3dd853bb659f7aef4a71cd |

Świetlik jest już przodkiem wspólnego złożenia. Zachować poprawki wspólnej gałęzi wprowadzone po Świetliku. QA dodaje tylko zakończenie nasłuchu w stanowisko.py. W świeżym klonie potwierdzono SHA, spójność obiektów i identyczny katalog one obu dostaw Universe. Do aplikacji przenieść zmiany one z gałęzi rozwojowej. Próby audyt-universe uruchamiać osobno, poza katalogiem publikowanym. Nie dołączać całej gałęzi narzędzi do wydania.

## Kolejność rozstrzygnięć

Polecenie w kopii z oboma obiektami powtarza kontrolę bez dotykania indeksu. Kod wyjścia 1 oznacza konflikty.

    git merge-tree --write-tree --name-only b962df1ec3bf15a0cfc8873740036da8bc59763b 4be098d49252769028d1c701726abf7da46324a5

14 konfliktujących plików pod one/. Przy zmianie któregokolwiek wejścia powtórzyć kontrolę.

| Pliki | Właściciel decyzji i warunek |
|---|---|
| world/swiat.mjs | Cloud III zachowuje dolinę, las, jezioro, pogodę, kamery, kolejkę GPU i skalowanie CPU. Włączyć bufor i port mechaniki opisane niżej. |
| world/start.mjs, world/index.html, world/styl.css | Cloud I łączy wyprawy, stanowiska, sygnały, strój i zdarzenia z panelem Widok Cloud III. Jedno pole jakości i pogody, jeden zegar gry. Sprawdzić selektory obu prób. |
| convergence/mapa-danych.mjs, hosting/gospodarz.mjs | Klaudiusz I zachowuje MAPA_STUDIA i wszystkie reguły złożenia oraz eksport i czyszczenie u3_stan, u3_czas, u3_odcinki z wersji 6. Sprawdzić kopie sprzed i po uczestnictwie, odmowę bez świadka i ponowne usunięcie. |
| heritage/akcje.mjs, heritage/organizator.mjs | Jeden licznik. Migracja u3_suma według UNIVERSE-4.md, odmowa przy dwóch saldach. Przy pozostawionej anonimowej sumie nie ujawniać podziału zespołów. Bez trwałych wydarzeń do kompletnego wpięcia odtworzenia. |
| serwer.mjs, panel.mjs, styl.css | Zachować bramkę Laboratorium także przed utworzeniem tabel i tras API. W Becie brak Areny i Atlasu. Do ramki tylko dozwolony opis dnia i długości odcinków. Bez tempa z planu, tętna i notatek trenera. Zachować ograniczenia sesji, organizacji i uprawnień. |
| skladniki.mjs, wersje.json | Po przeglądzie uzgodnić listę serwowanych plików z jezioro.mjs, atlas.mjs i postac.mjs. Sprawdzić przypięcia po normalizacji CR i licencję Three.js. |
| PARYTET.md | Po próbach zachować stan obu dostaw, wpisać faktyczny SHA kandydata i braki. |

## Granica gry i obrazu

- Cloud I dostarcza gra.mjs i start.mjs. kadr(g,stroj) tworzy zamrożoną migawkę s, pozycje duch i partner w metrach, strój i odczyt naTrasie(i) przez kopię. Brak danych tożsamości i poleceń sprzętowych. Sektor 800 m, przeszkody co 25 m. Ruch wyłącznie w symulacji. dt w sekundach, 0 przerysowuje. Odstęp powyżej 500 ms zatrzymuje przed doliczeniem ruchu także przy zajętej kolejce.
- Cloud III dostarcza krajobraz(canvas). Widok ma metody przygotuj, wybierz, rysuj, gotowa, jakosc, pora, rozmiar, info, zwolnij, szlak(m,x) oraz obiekt opcje z kamera, pogoda, trener, stabilna. Strój z kadru przekazać do pozy zawodnika. Jeden kontekst WebGL. Od 600 m przygotuj(id) rezerwuje najwyżej jedną scenę bez zmiany aktywnego sektora. Powtórzenie jest obojętne, nowy wybór zwalnia niewykorzystaną rezerwę. Dopiero widok = widok.wybierz(id) zmienia sektor i data-trasa. W ostatnich 30 m można interpolować kamerę bez zmiany kilometrów i wyniku. Zwolnić własne mapy, cienie i bufory także przy anulowaniu.
- Pułapka kamery w obu swiat.mjs. Warunek poprzedni===g traci ciągłość przy nowych migawkach. Proponowany kontrakt docelowy to lokalny nieosobowy numer ujęcia nadany przez sterownik gry, stały w obrębie odcinka. Porównywać numery, wyzerować ciągłość przy nowej grze, cięciu i odtworzeniu kontekstu. Dwa kolejne kadry tego samego ujęcia z dt>0 mają dać 0<k<1, cięcie k=1. Nie przekazywać mutowalnej gry. To zalecenie do wdrożenia i oddzielnego pomiaru, obecna próba nie mierzy ruchu kamery.

## Odbiór

W oddzielnej kopii kandydata przygotować Node 24.12.0, Three.js 0.180.0, przypięty Next, Python i Playwright z BM_CHROMIUM. Wskazać skrypt z tej gałęzi bez kopiowania go do aplikacji. Polecenia dla powłoki Linux z katalogu głównego kandydata.

    node one/przygotuj.mjs
    node --test one/world/test.mjs one/beta-prawda.test.mjs one/przypiecia.test.mjs
    RC4=1 python3 /sciezka/do/kontraktu/audyt-universe/port-rc4.py
    python3 one/world/qa/swietlik.py wyniki 830 840 sceny

W kopii testowej z próbami QA obok one uruchomić też audyt-universe/sektory.py wyniki 830 840 900 oraz próby z UNIVERSE-4.md. Sprawdzić osobno 500 ms, zmianę wyboru przed bramą, utratę sygnału, czyszczenie danych i odrzucenie wirtualnych kilometrów. Warunkiem odbioru jest powtórzenie obu zestawów na tym samym SHA.

### Wyniki przed integracją

- Świeży klon QA przed przygotowaniem zależności zwrócił 503 w próbie modelu, 27/28. Po dostarczeniu lokalnych przypiętych zależności kontrola 31 składników bez błędów, node --test one/world/test.mjs audyt-universe/v4.test.mjs 28/28, zero pominięć.
- Chromium bez RC4=1 na QA przeszedł sześć sektorów i powrót. W Polsce 51 geometrii i 1 tekstura na początku oraz na końcu. To próba interfejsu na dodatkowym płótnie z lokalnymi modułami, bez pełnego panelu.
- Kontrpróby RC4=1 celowo wymagają sumy obu interfejsów. QA zgłasza brak szlak i opcje. Grand Convergence po sprawdzeniu 32 składników zgłasza brak przygotuj i kadr. Obie odmowy są odtwarzalne. Brak wyniku na połączonym kodzie.
