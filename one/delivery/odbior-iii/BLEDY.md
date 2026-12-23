# Niezaliczone próby na f9314960

Windows, Node 24.12.0. Wynik pierwotny zachowany także tam, gdzie później poprawiono sprzątanie.

| Test | Przyczyna w logu | Scenariusz |
|---|---|---|
| convergence-duchy.test.mjs:102:1 | EPERM • fsync | dokładny atak z raportów: kopia sprzed usunięcia i rejestr aktualny, pominięty, pusty oraz prawdziwy starszy |
| convergence-duchy.test.mjs:170:1 | EPERM • fsync | sesje i dowody wydane przed usunięciem nie działają po usunięciu, restarcie ani po odtworzeniu |
| convergence-duchy.test.mjs:196:1 | EPERM • fsync | kwarantanna na żądanie: bazy leżą osobno i żadna droga do nich nie prowadzi |
| convergence-duchy.test.mjs:232:1 | EPERM • fsync | awaria w trakcie odtwarzania i w trakcie wyjścia z kwarantanny nie zostawia otwartych danych |
| convergence-duchy.test.mjs:274:1 | EPERM • fsync | pliki wgrane ręcznie, z pominięciem odtworzenia: usunięcia wracają przed otwarciem portu |
| convergence-duchy.test.mjs:291:1 | EPERM • fsync | cały serwer cofnięty do starego obrazu: druga lokalizacja nie pozwala go otworzyć |
| convergence-duchy.test.mjs:330:1 | EPERM • fsync | potwierdzenie z drugiej lokalizacji traci ważność, a pracujący serwer zamyka się, gdy dane okażą się cofnięte |
| convergence-duchy.test.mjs:375:1 | EPERM • fsync | usunięcie przerwane w połowie jest w rejestrze, zanim zacznie się czyszczenie |
| convergence-duchy.test.mjs:398:1 | EPERM • fsync | zatrzymanie serwera między usunięciem a rejestrem i kopiami: start nadrabia wszystko |
| convergence-duchy.test.mjs:419:1 | EPERM • fsync | wycofanie aktualizacji: konto usunięte po aktualizacji nie wraca z danymi sprzed niej |
| convergence-duchy.test.mjs:441:1 | EPERM • fsync | migracja: stary rejestr, starsza mapa danych i kopia ze starszym dziennikiem |
| convergence-duchy.test.mjs:473:1 | EPERM • fsync | jednoczesne operacje: zdjęcie w drodze, podwójne usunięcie, eksport i kopia z innego procesu |
| convergence-duchy.test.mjs:496:1 | EPERM • fsync | retencja: rejestr nie zawiera numerów kont, a po terminie zapomina i nie przyjmuje starszych kopii |
| convergence-migracja.test.mjs:23:1 | EPERM • sprzątanie | ponowienie i kolejność źródeł: identyfikatory, role i historia są zachowane |
| convergence-migracja.test.mjs:48:1 | EPERM • sprzątanie | przerwanie w dowolnym miejscu: nic nie zostaje, ponowienie daje ten sam wynik co przebieg bez przerwy |
| convergence-migracja.test.mjs:93:1 | EPERM • sprzątanie | zgody: tylko udokumentowane zakresy, reszta do potwierdzenia, nic nie jest rozszerzane przy ponowieniu |
| convergence-sesje.test.mjs:29:1 | EPERM • fsync | sesja One przedłuża się świeżym żetonem, a kończy razem z sesją BiegaMy.run |
| convergence-sesje.test.mjs:61:1 | EPERM • fsync | wylogowanie zamyka też otwarte strony One, a jedno konto nie zajmie wszystkich miejsc |
| convergence-sesje.test.mjs:77:1 | EPERM • fsync | drugi składnik: odnowienie nie obniża poziomu, a ES256 i HS256 działają tak samo |
| convergence-sesje.test.mjs:92:1 | EPERM • fsync | wydawca nie odpowiada: czytelny błąd zamiast złego hasła, nadzór to widzi, otwarte sesje działają |
| convergence-siec.test.mjs:68:1 | ENOENT • sh | polecenie pod izolacją: ruch na zewnątrz jest odnotowany, lokalny omija pośrednika |
| convergence-siec.test.mjs:107:1 | ENOENT • sh | zawieszona próba kończy się błędem po limicie razem z procesami potomnymi |
| genesis-usuwanie.test.mjs:51:1 | EPERM • sprzątanie | usunięcie konta: treść osobowa znika z pliku co do bajtu, dziennik i projekcje pozostają zgodne |
| genesis-usuwanie.test.mjs:83:1 | EPERM • sprzątanie | kto może usunąć konto: osoba tylko siebie, operator i system tylko z własnym powodem |
| genesis-usuwanie.test.mjs:101:1 | EPERM • sprzątanie | treść wpisana przez usuniętą osobę o kimś innym też znika, a fakt i autorstwo pod numerem zostają |
| genesis-usuwanie.test.mjs:116:1 | EPERM • sprzątanie | organizacja nie zostaje bez właściciela, a platforma bez operatora |
| genesis-usuwanie.test.mjs:148:1 | EPERM • sprzątanie | usunięte konto nie wraca: ani przez polecenia, ani przez stare klucze, ani przez ponowną migrację |
| genesis-usuwanie.test.mjs:204:1 | EPERM • sprzątanie | wyczyszczenie modułów: każde usunięcie czeka na potwierdzenie według wersji mapy danych |
| genesis-usuwanie.test.mjs:223:1 | EPERM • sprzątanie | manipulacja treścią obok dziennika jest wykrywana |
| genesis-usuwanie.test.mjs:257:1 | EPERM • sprzątanie | zobowiązania: ta sama treść daje różne skróty, a każde pole z treścią o osobie jest na liście usuwalnych |
| genesis-usuwanie.test.mjs:274:1 | EPERM • sprzątanie | eksport tożsamości: komplet własnych danych, bez nazw, numerów i odcisków innych osób |
| hosting-gospodarz.test.mjs:41:1 | EPERM • fsync | gospodarz: tryb docelowy bez dróg laboratoryjnych, usunięcie konta sprząta też kopie, zdrowie bez danych osób |
| hosting-gospodarz.test.mjs:137:1 | EPERM • fsync | zamknięta Beta: samo konto BiegaMy.run nie wystarcza, zaproszenia wydaje obsługa przy pracującym serwerze |
| hosting-gospodarz.test.mjs:174:1 | EPERM • fsync | poza laboratorium nie ma zmyślonych biegów ani ekranów, które mówią o danych testowych |
| hosting-gospodarz.test.mjs:202:1 | EPERM • fsync | operator przy pracującym serwerze: dopuszczenie do FIT, zawieszenie konta i drugi operator |
| hosting-gospodarz.test.mjs:272:1 | EPERM • fsync | inny program czyta bazy przy pracującym serwerze: zapis czeka na niego i zostaje po restarcie |
| hosting-gospodarz.test.mjs:313:1 | boot_id | gospodarz nie startuje poza uzgodnionymi warunkami |
| hosting-gospodarz.test.mjs:358:1 | EPERM • fsync | zegar serwera cofnięty przed początek rejestru: usunięcie czeka, zamiast po cichu wypaść z rejestru |
| hosting-gospodarz.test.mjs:383:1 | EPERM • fsync | nadzór mówi wprost, gdy serwer nie umie przerabiać zdjęć |
| hosting-gospodarz.test.mjs:464:1 | EPERM • symlink | aktualizacja: próba na kopii, kopia przed zmianą, wycofanie samym przełączeniem kodu |
| hosting-kopie.test.mjs:42:1 | EPERM • fsync | kopia działającego serwera: spójna, sprawdzona i odtwarzalna w pustym katalogu |
| hosting-kopie.test.mjs:67:1 | EPERM • fsync | kopie z tej samej sekundy zachowują kolejność wykonania, a ostatnia jest naprawdę ostatnia |
| hosting-kopie.test.mjs:73:1 | EPERM • fsync | uszkodzona, niepełna lub podmieniona kopia nie zostanie odtworzona |
| hosting-kopie.test.mjs:111:1 | EPERM • fsync | usunięte konto znika z zachowanych kopii, a kopia spoza zasięgu dostaje usunięcie przy odtworzeniu |
| hosting-kopie.test.mjs:159:1 | EPERM • fsync | rotacja: gęsto przez dwie doby, potem raz na dobę, ostatnia sprawna kopia zostaje zawsze |
| hosting-kopie.test.mjs:183:1 | EPERM • fsync | rejestr usunięć: łańcuch, świadek i podpis serwera |
| hosting-kopie.test.mjs:235:1 | EPERM • fsync | druga lokalizacja i świadek: rejestr wychodzi pierwszy, a przerwa, pusty dysk i cofnięty serwer niczego tam nie psują |
