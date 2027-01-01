# Mapy i odtwarzanie: plan połączenia

## Stan w następcy 1.4.8

| Nr | Stan | Co zostało |
|---|---|---|
| M1 | **gotowe**, próba `mapy` | próba na M12 |
| M2 | **gotowe w Native Run 0.4-lab**: „Zapisać trening do pliku?” → „Bez trasy” albo „Z trasą” | treść ostrzeżenia zatwierdza Dyrektor |
| M3 | **gotowe**: plik „Z trasą” otwiera ten sam ekran co FIT. Jeden plik niesie podsumowanie i trasę | prawdziwy bieg z telefonu |
| M4 | **gotowe jako wybór osoby**: „Zapamiętaj trasę na tym urządzeniu”, zaszyfrowane w przeglądarce, domyślnie nic nie zostaje | przegląd prywatności u Janusza |
| M5 | otwarte: odtwarzanie w samej aplikacji na telefon | M1 na M12 |
| M6, M7 | otwarte: trasa z intervals.icu i trasa dla trenera | osobne zgody, Dyrektor |

Przenoszenie trasy między urządzeniami też wymaga osobnej zgody i dziś go nie ma. Poniżej zostaje plan z 1 stycznia, z chwili zamrożenia 1.4.7.


1 stycznia 2027. Dostawa Astry Cloud I: `astra-cloud-i/maps-replay-one`, `d0034efb7d8634d014d35cf5ff6daceef87f49eb`. Do 1.4.7 nie wchodzi. Ten plan mówi, czego brakuje, kto to robi i w jakiej kolejności.

## Co jest dziś

| Ogniwo | Stan |
|---|---|
| Dziennik GPS w telefonie (Native Run) | zapisuje ślad bez internetu, zaszyfrowany w telefonie |
| Telefon → One | plik z podsumowaniem, **bez trasy** |
| Plik FIT, GPX, TCX → analiza | `one/przebieg.mjs` i `one/widok-przebiegu.mjs`: kształt trasy, tempo, wysokość, tętno, okrążenia. Plik zostaje w przeglądarce |
| Trasa przy wpisie w dzienniku | nie ma. One nie zapisuje śladu |
| Mapa i Replay | gotowy moduł `one/mapy`, własny rysunek na siatce, bez podkładu i bez sieci |

## Brakujące połączenia

| Nr | Połączenie | Co dokładnie trzeba | Właściciel | Zależy od |
|---|---|---|---|---|
| M1 | plik → mapa i Replay | `integracja.patch` w `widok-przebiegu.mjs`, ładowanie na żądanie, żeby błąd mapy nie zabierał analizy, lista plików serwera i aplikacji, przegląd ekranów na całym One | Klaudiusz I, przegląd Astra II | nic |
| M2 | dziennik telefonu → plik z trasą | w aplikacji nowa, świadoma czynność „Zapisz trasę do pliku” dla jednego treningu, z ostrzeżeniem, co jest w środku. Dziś trasa wychodzi tylko w zaszyfrowanej kopii wszystkich treningów | Klaudiusz I (`Pliki.kt`), próby Astra III | treść ostrzeżenia: Dyrektor |
| M3 | plik z telefonu → mapa | podłączenie gotowego adaptera `zNativeRun` do tego samego ekranu | Cloud I, integracja Klaudiusz I | M1, M2 |
| M4 | mapa przy wpisie w dzienniku | wybór: osoba wskazuje plik za każdym razem albo przeglądarka trzyma ślad lokalnie, z usuwaniem razem z kontem i na urządzeniu wspólnym wyłączone | Dyrektor wybiera, robi Klaudiusz I, prywatność sprawdza Janusz | M1 |
| M5 | Replay w samej aplikacji na telefon | ten sam moduł w ekranie treningu, z własnego dziennika telefonu. Najprostsza droga bez żadnego przesyłania | Cloud I i Astra II | M1, próba na M12 |
| M6 | trasa z Intervals | pobranie strumienia i nowa treść zgody, bo obecna wyklucza trasę | Dyrektor (treść), Klaudiusz I | M4 |
| M7 | trener widzi trasę | osobny zakres zgody „trasa” | Dyrektor, prawnik | M4 |

Kolejność: M1, M5, M2, M3, potem decyzja o M4. M6 i M7 tylko po osobnej zgodzie.

## Zasady, które się nie zmieniają

- Jedno miejsce: `widok-przebiegu.mjs`. Drugi zapis i drugi ekran trasy nie powstaje.
- Mapa nie liczy kilometrów, rekordów ani odznak. Liczby podaje dziennik.
- Położenie nie wychodzi z urządzenia samo. Podkład z internetu zdradza okolicę dostawcy map, więc jest wyłączony, a płatnego nie używamy.
- Brak mapy, pamięci albo pliku nigdy nie blokuje zapisu treningu.

## Dlaczego nie teraz

Moduł przeszedł własne próby na wycinku One, nie na całym serwerze ani na telefonie. Ma 1900 wierszy i zmienia jedyny ekran analizy pliku. Dołożony w dniu zamrożenia powtórzyłby całą regresję dla funkcji, bez której bieg i tak się zapisuje. M1 to pierwsza praca po odbiorze 1.4.7.
