# Personal Alpha • kandydat roboczy
Gałąź codex/one-personal-alpha łączy interfejs ba589db08728dc07d7576f9dfb4c3519d99a0ef2 i kanał mobilny 0864bc01c946bdb74275836567697ea68eb04090 na bazie be924a6597d23112e2956b7b0628fca09dec4fb6.
Zachować oba źródła i poprawki rozmowy. W razie odzyskania poprzedniej kopii porównać zmiany przed włączeniem. Nie nadpisywać gałęzi.

## Odtworzenie
Użyj czystej kopii Git i Node 24.12.0. Uruchom node one/instaluj.mjs, potem node --test one/alpha-rozmowa.test.mjs one/product-first.test.mjs one/alpha/mobile/*.test.mjs.
Uruchom kolejno python one/alpha/mobile/restart.py i python one/alpha/mobile/egzamin.py KATALOG_WYNIKOW z Playwright i BM_CHROMIUM. Druga próba symuluje zmiany zasobów jednego commita.

## Granice
Tylko dane syntetyczne. Wyboru kont Director nie wystawiać do sieci. Nie nominować do aktualizacji. Potrzebne osobne uwierzytelnienie mobilne, zgodna brama HTTPS i manifest wydawcy, odbiór przez Janusza, pełny Chromium, sprawdzenie odzyskiwania szkiców i głosu na Windows oraz dwóch urządzeń. Sprawdzić też ograniczenia Identity Razem. Próby rozmowy nie kwalifikują porad zdrowotnych. Lokalne zmiany Centrum mają osobną historię.

## Wspólna próba przez HTTPS
Dołączono wersję mobilną 3af1dfbc i dostosowano 86ca1c64. Wybrane komunikaty i pomiary Voice PL 3970ef40 przeniesiono do aktualnego widoku. Oddzielny program Centrum 20e7191b nadal wymaga odbioru na Windows. Nie podmieniaj one/mowa.mjs starszą wersją z osobnego okna.

Brama nasłuchuje tylko na 127.0.0.1. Na potrzeby lokalnych testów ustaw BM_TLS_HOST=localhost oraz BM_TLS_DIR na tymczasowy katalog z certyfikatem testowym localhost (serwer.pem, serwer.key i dom.pem jako zaufany certyfikat w samej próbie). Nie dodawaj go do systemu. Użyj BM_ZYWE wskazującego oddzielny syntetyczny katalog Director z profilami z one/product-first/para.mjs i obsada.mjs oraz BM_ONE_ALPHA wskazującego bezwzględną ścieżkę one/alpha/mobile/przyklad.json. Uruchom python3 one/convergence/proba-parowania.py z Playwright i BM_CHROMIUM. Test uruchamia własną bramę i przypina klucz testowego certyfikatu tylko w swojej przeglądarce. Nie uruchamiaj dwóch serwerów na tym samym katalogu. Zgody na mikrofon i wyjście do LAN pozostają wyłączone w bramie.

JAN-003 pozostaje otwarty dla zwykłego szkicu. Rozszerzona ochrona ręcznego biegu wymaga wcześniejszego włączenia i zachowania klucza. Test awarii aktualizacji czeka na zakończenie pracy aplikacji przed wstrzyknięciem awarii transportu. Próby blokad podczas pracy pozostają oddzielne.
