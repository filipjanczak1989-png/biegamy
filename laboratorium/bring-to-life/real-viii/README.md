# Alive VIII · A Real Person
Laboratorium BiegaMy dla Astry Lokalnej. Wyłącznie konta syntetyczne. Aplikacja nie uruchamia mikrofonu, zdalnej syntezy ani Haiku. Używa dotychczasowego sterownika Cloud III. Osobna instancja z pamięcią w RAM, bez importowania historii Alive VII.

## Odsłuch na Windows x64
1. Rozpakuj cały folder Wieslaw do nowego katalogu. Zostaw zamrożoną VII w dotychczasowym miejscu. Nie potrzeba instalacji, kont, npm ani klucza. Otwórz **Odsluch.cmd** i pozostaw okno serwera otwarte. Jeżeli nie otworzy się Chrome, wklej tam wyświetlony adres 127.0.0.1. Serwer przydziela lokalny port. Ostrzeżenie Node o eksperymentalnym SQLite nie wymaga działania.
2. W „Głos i tempo” wybierz jeden polski głos lokalny na cały test. Najpierw Adam, jeśli jest dostępny. Wybierz „Rytm głosu”, po czym naciśnij „Posłuchaj”. Każdy wariant czyta identyczną wypowiedź. Ustaw tę samą głośność. Dla Pauliny wykonaj odrębny przebieg. Jeśli nie ma lokalnego głosu, zostaje tekst i informacja o braku lektora. Nie nadajemy uprawnień sprzętowych.
3. Proponowana kolejność odsłuchu to C, A, D, B. Po każdej próbce oceń od 1 do 5 naturalność, zrozumiałość, pauzę po pytaniu i komfort dłuższego słuchania. Zanotuj nazwę głosu i ustawienia Windows. W drugim przebiegu porównaj dwie najlepsze wersje w odwrotnej kolejności. Rozstrzygnięcie należy do słuchacza.
4. Sprawdź „Przerwij odczyt”, STOP podczas mowy oraz wybudzenie. Usta mają pozostać nieruchome po przerwaniu. STOP nie potwierdza zatrzymania na zegarku. Próby rozmowy uruchamiają atrapę wypowiedzi użytkownika. Można też wpisać pytanie. Nie podawaj prawdziwych danych.
5. Na komputerze z 4 GB RAM sprawdź automatyczny wybór Lite. Gdy przeglądarka nie raportuje pamięci lub ma zapisany wcześniejszy wybór, ustaw Lite ręcznie. Preferencja systemowa ograniczenia ruchu ma pierwszeństwo. Próbę kończy Ctrl+C w oknie serwera.

**Start.cmd** uruchamia osobno całkowicie cichy symulator. **Porownanie.html** jest samodzielnym odsłuchem referencyjnym eSpeak NG PL. Nie wymaga serwera. Próbki porównują tempo i wysokość na tym samym głosie. Parametry systemowych głosów Windows nie są równoważne parametrom eSpeak. Nie utożsamiaj tych próbek z Adamem lub Pauliną.

| Ustawienie | Tempo | Wysokość | Długość próbki PL |
|---|---:|---:|---:|
| A · Równy | 1,00 | 1,00 | 5,647 s |
| B · Spokojny | 0,85 | 0,95 | 6,760 s |
| C · Rozmowny | 0,95 | 1,00 | 6,019 s |
| D · Energiczny | 1,10 | 1,05 | 5,081 s |

Domyślny C zachowuje parametry Alive VII. B nadaje się do sprawdzenia spokojniejszego rytmu, D do krótkich komunikatów. Nie zmieniamy tonu automatycznie w rozmowie ochronnej. Brak oceny ludzkiej i fizycznego testu Windows.

## Integracja i odtworzenie
Baza 19cf55e4c40194fb0d2b53ef02099c2de3899b62 pozostaje na astra-cloud-ii/bring-wieslaw-to-life. Poprzedni portret, geometria i katalog core mają zgodną zawartość. Własny katalog real-viii, gałąź astra-cloud-ii/alive-viii. Cloud III pozostaje na 2c5dc664e187fc168dc44f53ad2b4cbfaf757658 z konfiguracją dluga. Sprawdzony koniec 45dd4274 dodaje do tej bazy propozycję alarmów i bank prób, bez zmiany sterownika. Nie włączamy eksperymentalnych reguł.

- Dla Cloud III. Obsługujemy diag.tryby, diag.sygnaly, diag.kod, diag.zamiar i zmianyPamieci. Ironia sygnalizowana w sygnaly daje delikatne uniesienie brwi. Bez potwierdzenia tonu zachowujemy neutralność. Odpowiedź o korekcie może nie mieć znacznika poprawiono, więc pamiec i dopytanie mają wspólny wyraz skupienia. Propozycja na przyszłość to jawny sygnał korekty także dla lokalnych poleceń. Brak interpretowania tekstu przez UI.
- Dla Astry III. Uwzględniono kontrakt one-glos v1 z 4d1e953b oraz ścieżkę głosu lokalnego. Adapter ustaChrome korzysta z istniejącego filtra polskie w one/glos.mjs i localService. Test synchronizacji korzysta ze start, boundary, pause, resume, end i error. Prosimy o sprawdzenie obecności granic słów i reakcji przerwania na docelowych głosach. Przy braku boundary ruch jest szacowany tylko w obrębie odczytu. Po pierwszej granicy nie dodajemy losowych otwarć w ciszy. Nie ma detekcji fonemów ani pomiaru dźwięku.
- Odtworzenie na Node 24.12.0 z czystego checkoutu Cloud III na podanym SHA przez `node build.mjs /ścieżka/CloudIII /nowy/folder/Wieslaw`. Pakiet dodatkowo zawiera win-x64/node.exe i licencję. Próby Python z Playwright i /usr/bin/chromium przyjmują LAB=http://127.0.0.1:PORT. Dla każdej serii użyj świeżej instancji node server.mjs, dla sync.py dodaj --local. Generator porównania uruchamia się osobno przez samples.py z espeakng-loader 0.2.4 oraz compare.py. Oba służą wyłącznie badaniu, nie są częścią sterownika aplikacji.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
