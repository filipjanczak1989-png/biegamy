# Pomiary Alpha

| Środowisko | Obserwacja | Granica interpretacji |
|---|---|---|
| Windows, Node 24.12.0, dwa procesy testowe, fe880029 | 836,20 s pełnej regresji w świeżym klonie | Czas zestawu nie mierzy czasu odpowiedzi aplikacji |
| Chrome, World w One, symulator | Dwa przejścia po zmianie dnia po 26 m, 10 pkt. Odczyty 60 i 46 FPS. Ostatnie przejście po zmianie trenera 60 FPS | Odczyty chwilowe. Wcześniej przestój przy 1 m. Brak potwierdzenia stabilności długiej sesji |
| APK offline | 0.1 zajmuje 4 056 149 B, 0.2 zajmuje 2 808 743 B, 0.3 zajmuje 2 826 542 B | Nowa ikona zwiększa rozmiar względem 0.2 o 17 799 B. Sprawdzono piksele, bez oceny czasu instalacji |
| Gradle offline | 0.3 w 98 s po ponowieniu dostępu do pliku R.jar. 7 z 35 zadań wykonanych od nowa | Ciepły cache, nie jest to czas pierwszej instalacji SDK |

Chrome miał również przerwany przebieg na etapie pakietu offline. Dziennik wskazał przekroczenie czasu, bez potwierdzonej przyczyny. Ponowienie przeszło bez zmiany limitu. Brakuje profilu RAM, GPU, p95 i długiego testu Vision na sprzęcie docelowym. Nie uruchamiano wielu ciężkich prób jednocześnie.

Świeży klon e14b0f48062f761112b4ec9e340426cadae3c402. Instalacja z nowym cache npm, 23/23 składników, próba restartu dwóch procesów. Pełna regresja 5032 zaliczone, 0 błędów, 1 pominięty (migracja poza commitem), 103 zestawy, 460,60 s. Osobno One 103/103, World 8/8, Next 1/1. Wykryte mutacje 32/32 i 10/10. Po testach czyste drzewo Git. Różnica między dwoma czasami przebiegu może wynikać z obciążenia komputera. Nie jest podstawą do wniosku o przyspieszeniu programu.

Alpha IX. Na 800 m i 7 m/s test niezależny wymaga czasu 800/7 s przy kroku 450 ms. Wcześniej doliczano resztę klatki po mecie. Nowy test sprawdza również liczbę bramek. Próba Chrome z symulowanym opóźnieniem i utratą kontekstu dotyczy odzyskiwania stanu w otwartej karcie. Nie potwierdza trwałego wznowienia po zamknięciu procesu.

[Pomiar zapisów Studio](POMIAR_STUDIO.md) na 355c8e34. W jednej próbie przy 500 syntetycznych klientach p95 operacji zapisu wyniósł 21,72 ms. Ponowne otwarcie i odtworzenie zajęło 52 ms. Bez pomiaru sieci ani równoległych klientów.

World po 355c8e34. Na 26 metrach obserwator DOM widział jedną aktualizację licznika punktów. Odczyt 48 FPS. Ostatnia klatka przed sztucznym opóźnieniem 683 ms zajęła 0,4 ms logiki oraz 2,1 ms wywołania renderera. To czas po stronie JS bez pomiaru ukończenia pracy GPU. Brak podstaw do porównania średniego FPS. Próg przerwy pozostaje powyżej 500 ms.
