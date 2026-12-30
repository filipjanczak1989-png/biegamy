# Budżet miesięczny • PLN

Model do planowania, bez ofert handlowych ani pomiarów ruchu One w chmurze. Jedna instancja aplikacji, szczyt około 10% kont jednocześnie, bez lokalnych modeli, renderowania map, hostowania kafelków, wideo i archiwum surowych śladów. Dla małych grup dopuszczam jednoczesne wejście wszystkich. Wartości obejmują system, środowisko próbne i miejsce na wydania.

|Konta|vCPU lub OCPU ARM*|RAM GB|Dysk GB|Transfer wychodzący GB/mies.|Cel kopii GB|Host + kopie PLN/mies.|
|---:|---:|---:|---:|---:|---:|---:|
|2|2|4|50|6|5|0 warunkowo lub 30–80|
|10|2|4|50|10|5|0 warunkowo lub 30–80|
|50|2|4|60|30|10|45–110|
|100|2|6|80|55|20|60–160|
|500|4|8|200|255|100|120–330|
|1000|4–8|16|400|505|200|230–640|

*Jednostki przybliżone, wydajność zależy od hosta. Model ruchu 5 GB bazowo + 0,5 GB/konto. Przy 8 MB stanu na konto i około 20 pełnych kopiach potrzeba około 160 MB/konto poza hostem plus zapas. Uwzględnić drugie tyle historii lokalnie i miejsce robocze. Po 100 zdjęć po 1 MB na osobę zwiększyłoby samą historię 1000 osób o ok. 2 TB na lokalizację. Mierzyć co tydzień. Widełki zakładają orientacyjnie VPS 25–440 zł z transferem i 5–200 zł za oddzielny dysk/SSH zależnie od rozmiaru. 0 zł wymaga własnego lub bezpłatnego hosta, celu rsync i świadka. Osobno prąd, domena, ewentualne Auth, SMTP, VAT/kurs, wsparcie i drugi węzeł HA. Nie kupowano usług.

one/hosting/VPS.md podaje dla 100 równoczesnych osób i syntetycznych historii około 54 ms p95 zwykłego ruchu i 3,9 s przy jednoczesnym ciężkim odczycie. To pomiar autorów. Proces One jest pojedynczy. Dodatkowe rdzenie przydadzą się do kopii i pracy pomocniczej. Od 50 osób zmiana limitu zaproszeń i odbiór obciążenia obowiązkowe. Przy stałym p95 >500 ms, rosnących blokadach SQLite, braku 20% miejsca lub kopii dłuższej niż okno utrzymania wstrzymać skalowanie i sprofilować obciążenie.

**Claude Haiku** w tym etapie 0 zł, wyłączony. Później liczyć osobno miesięczne tokeny wejścia i wyjścia podzielone przez milion razy stawki modelu, doliczyć cache i narzędzia według aktualnego [cennika](https://www.anthropic.com/pricing), kurs i podatki. Przykład 100 rozmów dziennie po 1500/300 tokenów to 4,5 mln wejściowych i 0,9 mln wyjściowych w 30 dni. Budżet dzienny i miesięczny po stronie bramy, limit per konto, przerwanie po wyczerpaniu, bez klucza w PWA i APK.

ARM64 nadaje się do agregacji okresowych i lekkiej syntezy mowy po sprawdzeniu binariów, licencji głosu, opóźnień i zużycia pamięci. Rozpoznawanie mowy, OCR i analitykę wsadową badać w kolejce z limitem współbieżności i osobnym limitem CPU/RAM. W pierwszej kolejności funkcje urządzenia. Nie instalowano modeli.
