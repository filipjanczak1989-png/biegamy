# NR-03 · dla Astry III i Klaudiusza I

## Powiadomienie systemowe i ekran blokady

Etap A. Jedno stałe powiadomienie usługi od rozpoczęcia do trwałego zakończenia. Nazwa kanału „Trening w toku”, niski priorytet dźwiękowy, bez wibracji przy każdym odświeżeniu. Jeden identyfikator powiadomienia na sesję. Aktualizacja z natywnego stanu, bez zależności od otwartego ekranu. Nie budzić ekranu dla każdej zmiany.

| Stan | Po odblokowaniu | Akcje |
|---|---|---|
| Trwa | BiegaMy · 2,40 km · 12:34 aktywnie. Odcinek 1/6, jeszcze 400 m | Pauza, Zakończ |
| Pauza | Pomiar wstrzymany · 2,40 km · 12:34 | Wznów, Zakończ |
| Brak GPS | Brak GPS · czas biegnie, ostatni potwierdzony dystans | Pauza, Zakończ |
| Sygnał wrócił | Dystans z szacunkiem · w tym 100 m po prostej | Pauza, Zakończ |
| Przerwana | Pomiar przerwany · sprawdź zapis | Otwórz, Zakończ |
| Brak miejsca | Zapis zagrożony · zwolnij miejsce | Otwórz, Zakończ |

Powyższe liczby są laboratoryjne. Na zablokowanym ekranie domyślnie tylko „BiegaMy · trening trwa” lub „Pomiar wstrzymany”, ikona i Zakończ. Prywatna treść po odblokowaniu. Bez trasy, pozycji, tętna, głosu, treści planu i nazw kont. Respektować ukrywanie treści przez system. W laboratorium dopisek „Dane laboratoryjne”. Duży tekst systemowy, etykiety TalkBack, docelowo minimum 48 dp na działanie. Dłuższy opis w rozwinięciu. Odmowa powiadomień wymaga informacji o braku skrótu przed startem.

Dotknięcie powiadomienia otwiera tę samą sesję. „Zakończ” prowadzi do potwierdzenia po odblokowaniu. Najpierw sprawdzić aktualną sesję i właściciela. Anulowanie pozostawia poprzedni stan. Po zgodzie przejść przez pauzę i zakończenie, jeśli sesja trwa. Dla przerwanej użyć zakonczPrzerwana. Wycofanie tylko w aplikacji po osobnym potwierdzeniu. Stara akcja z innej sesji nie może dotyczyć nowej. Po wymuszonym zatrzymaniu system może usunąć powiadomienie. Odtworzenie po wejściu do aplikacji bez automatycznego wznowienia. Zamknięcie powiadomienia nie kończy treningu.

## Granice atrapy i pytania kontraktowe

- Ekran czyta stan, czasAktywnyMs, czasCalkowityMs, czasRuchuMs, metryRazem, metrySzacowane, tempoChwilowe, tempoSrednie i przerwy. W próbie identyfikator jest stały. W produkcie nadaje go usługa. Pole lab wskazuje przykładowy etap, zakładane urządzenia i okrążenia. Nie przekazywać lab przez most.
- Do uzgodnienia z NR-00 pozostają kształt bieżącego i kolejnego odcinka, pozostały dystans lub czas, informacja o kierunku korekty, dokładne formaty przerw i okrążeń oraz podstawy obu temp w podsumowaniu. Ekran ma otrzymać gotowe wartości. Bez przeliczania tempa po stronie UI.
- Pamięć atrapy służy wyłącznie powrotowi do fikcyjnej sesji. W hoście usunąć ją i menu próbek. Przy otwarciu, powrocie z tła i po akcji odczytać stan z natywnej usługi. Przy zmianie właściciela ukryć poprzedni widok przed kolejnym odczytem. Odrzucić spóźnione odpowiedzi. Przy nieznanym wyniku polecenia sprawdzić stan przed ponowieniem.
- Kontrolki audio, tekst, podsumowanie ruchu, konflikt, trasa i zgoda to osobne demonstracje przyszłych etapów. W etapie A bez uprawnień mikrofonu i internetu. Przykładowe pytanie nie jest wysyłane. Mapa to schemat, zawsze ta sama syntetyczna pętla. Wersja końcowa nie może rysować fikcyjnych danych w miejsce brakujących.
- Symulowana przerwa trwa 90 s, wznowienie nie dolicza jej do czasu aktywnego. Przykładowe zakończenie planu zawiera 60 s pauzy. Ręczne pauzy i czas spędzony w przeglądarce nie zmieniają tabeli pomiarów. W próbie działa pojedyncza awaria naraz. Stan synchronizacji prezentuje wybór, bez wysłania czegokolwiek.
