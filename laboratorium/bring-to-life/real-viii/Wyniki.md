# Odbiór Alive VIII · naturalność

Wynik laboratoryjny pozytywny. Zachowano twarz z Alive VII, bez zmian plików portrait.mjs i portrait.svg. SHA-256 SVG 94262872f1f8c9b7f8628ba207f9c7dffd2a9ddeb3054215aaae7252c647a53d. Katalog core identyczny z zamrożonym pakietem VII. Porównanie przeprowadzono na syntetycznych profilach w Chromium Linux.

## Rytm i wybudzenie

| Tryb | VII | VIII | Mrugnięcia VIII/min | Odstępy w VIII |
|---|---:|---:|---:|---:|
| Pełny | 664 | 454 | 7,55 | 3,30–11,67 s |
| Lite | 316 | 265 | 4,41 | 8,93–18,75 s |

Dla każdej wersji i trybu 120 tur tekstowych z symulowanym odczytem, 30 s przesunięcia zegara na turę plus czas przetwarzania. W VIII 3608 s w pełnym i 3609 s w Lite. Nie była to godzina ciągłego nagrania z mikrofonu. Liczniki dotyczą uruchomień animacji na elementach DOM. Przy tym samym ziarnie generatora wynik waha się z czasem dostarczenia odpowiedzi. Pierwsza próba pełna dała 451 mrugnięć, końcowa 454. To obserwacja techniczna, bez normy fizjologicznej lub oceny zmęczenia przez ludzi.

- W Lite zero spontanicznych animacji źrenic, wcześniej 466 wywołań na elementach źrenic. W pełnym 366 zamiast 1330. To wywołania na składowych SVG, nie liczba spojrzeń.
- Symulowana pamięć urządzenia 4 GB włącza Lite bez zapisanego wyboru. Po freeze, przesunięciu zegara o 180 s i resume brak mowy, stanu oczekiwania i automatycznego słuchania w obu trybach. Bez rzeczywistej hibernacji Windows.
- 100 przerwań odczytu w dwóch seriach po 50. Spokojne usta bez aktywnej animacji po każdym przerwaniu i 900 ms później. Odrębnie zbadano STOP, utratę sieci, błąd syntezy, cofnięcie zgody i deleteAll.
- 1000 tur tekstowych w jednej sesji Lite 360 px, ograniczenie CPU ×4, old space 96 MiB. Sterta JS po GC 2,36 MiB po 100 i 2,47 MiB po 1000 turach. 78 nasłuchów w każdym pomiarze. Widok przechowuje maksymalnie 30 par, STOP go czyści. To nie jest pomiar pamięci całego procesu ani ocena trafności tysiąca odpowiedzi.

## Reakcje i korekty
W pierwszych próbach checkbox zapisu wymagał oczekiwania na odpowiedź serwera. Początkowa korekta nie otrzymała sygnału zmiany, a ironię błędnie sprawdzano tylko w trybach. Po poprawce sprawdzono zmianę Torunia na Poznań, żart, ironię, poważną informację i aktywną ochronę. Wypowiedź ironiczna dostaje osobną reakcję wyłącznie przy sygnale silnika. Test żartu używa odpowiedzi lokalnej, test ironii włączonego symulatora. Bez Haiku. Szczegóły w reactions.log.

## Usta i odsłuch
Port lokalnej syntezy przeszedł próbę czterech wariantów po 12 granic słów. Źródłem czasu były zdarzenia eSpeak NG PL zapisane podczas generowania próbek. Playwright odtworzył je przez atrapę Web Speech w normalnej ścieżce ustaChrome. 48/48 granic uruchomiło animację. Przy opóźnieniu startu o 440 ms nie wykryto wcześniejszego ruchu. Pauza, wznowienie, STOP i spóźniony start przeszły. Bez granic słów sprawdzono odrębne serie godzinne. W teście nie mierzono opóźnienia głośnika względem klatki ani zgodności fonemów z obrazem.

W przeglądarce laboratorium lista polskich głosów lokalnych jest pusta. Porownanie.html zawiera 4 rzeczywiste próbki offline i przeszło odtwarzanie sekwencji A–D oraz kontrolę szerokości 320, 360 i 1366 px. Odsłuch Adam/Paulina, naturalność i sprawność fizycznego Windows pozostają do oceny lokalnej. Koordynacja z Astrą III i Cloud III przez ich opublikowane kontrakty i notę w README, bez deklarowania akceptacji przez inne osoby.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
