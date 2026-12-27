# Personal Alpha • kandydat roboczy
Gałąź codex/one-personal-alpha łączy interfejs ba589db08728dc07d7576f9dfb4c3519d99a0ef2 i kanał mobilny 0864bc01c946bdb74275836567697ea68eb04090 na bazie be924a6597d23112e2956b7b0628fca09dec4fb6.
Zachować oba źródła i poprawki rozmowy. W razie odzyskania poprzedniej kopii porównać zmiany przed włączeniem. Nie nadpisywać gałęzi.

## Odtworzenie
Użyj czystej kopii Git i Node 24.12.0. Uruchom node one/instaluj.mjs, potem node --test one/alpha-rozmowa.test.mjs one/product-first.test.mjs one/alpha/mobile/*.test.mjs.
Uruchom kolejno python one/alpha/mobile/restart.py i python one/alpha/mobile/egzamin.py KATALOG_WYNIKOW z Playwright i BM_CHROMIUM. Druga próba symuluje zmiany zasobów jednego commita.

## Granice
Tylko dane syntetyczne. Wyboru kont Director nie wystawiać do sieci. Nie nominować do aktualizacji. Potrzebne osobne uwierzytelnienie mobilne, zgodna brama HTTPS i manifest wydawcy, odbiór przez Janusza, pełny Chromium, sprawdzenie odzyskiwania szkiców i głosu na Windows oraz dwóch urządzeń. Sprawdzić też ograniczenia Identity Razem. Próby rozmowy nie kwalifikują porad zdrowotnych. Lokalne zmiany Centrum mają osobną historię.
