# Bieguś w World • projekt do decyzji

Bramka 41 i przekierowanie po 62b55a9f pozostają w mocy. Ten projekt nie dodaje ekranu, zasobu ani działającej funkcji. Nie uruchamia starego sklepu.

## Granice

1. Właściciel zatwierdza zasoby i przeznaczenie postaci. Zespół potwierdza prawa, pochodzenie i identyfikatory dawnych elementów. Jeśli nie ma potwierdzenia, opcja pozostaje niewidoczna.
2. World może w przyszłości dostać opcjonalnego towarzysza trasy wyłącznie w trybie wirtualnym. Renderer pobiera zasoby dopiero po wyborze. Błąd ładowania pozostawia działający bieg bez towarzysza.
3. Kontrakt wersji 1 po stronie serwera obejmie organizację i profil z aktualnej sesji, identyfikator sesji gry, identyfikator zdarzenia, numer kolejny, rodzaj gry i zatwierdzony identyfikator kosmetyczny. Z przeglądarki nie przyjmujemy kwot ani uprawnień.
4. Najpierw wyłącznie lokalny profil próbny. Brak odczytu starych sald, migracji, realnych odznak, rekordów i kilometrów. Historyczny ekwipunek wymaga osobnego uzgodnienia źródła i decyzji. Żadnego przelicznika monet na wpłaty.
5. Docelowy serwer potwierdza jedno zdarzenie tylko raz. Przy utracie połączenia użytkownik widzi brak potwierdzenia. Po zmianie konta nie wznawiamy poprzedniej kolejki. Cofnięcie polega na wyłączeniu opcjonalnego modułu, bez zmiany historii.

## Warunki osobnego PR

Zielona blizna 41, brak importu na stronie dnia, kontrola integralności grafiki, powtórzenie zdarzenia, zamiana kolejności, odmowa z obcego konta, niedostępny zasób i wyłączony moduł. Po każdej próbie porównać stan historii sportowej, akcji i sald. Potrzebne osobne zatwierdzenie przed integracją.
