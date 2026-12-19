# Akcje i gry w One

## Co sprawdzamy lokalnie

Uruchom `node --test one/akcje.test.mjs`. Jedna seria liczb kontrolnych oznacza jedną osobę i jedno okno. Adapter wejściowy musi wcześniej uzgodnić tożsamość aktywności, uprawnienie do udziału, źródło i limit. Nie przyjmujemy tego kontraktu od klienta HTTP. Brak zapisu, wypłat i nadawania nagród. Po zakończeniu zwracamy brak odczytu. Historyczny wynik wymaga dostępu do zatwierdzonego archiwum.

* Typy pochodzą z migracji 20261007_is_run_type_jedna_lista_w_bazie i 20261102_akcja_typy. Kod dostawcy VirtualRun sam nie potwierdza pochodzenia. Gra, symulator i wynik organizatora są wyłączone.
* Limit domyślny 100 km na osobę i dzień w Warszawie pochodzi z 20261102_akcje. Odrębna ścieżka wyprawy z 20261105_akcja_sciezka ma własny limit. Próba nie przelicza wypraw.
* js/odznaki-akcji.mjs wyznacza kandydatów według progów oraz serii dni. Odfiltrowujemy istniejące identyfikatory. Nie wnioskujemy o statusie sponsora i nie odbieramy nagród.
* Dla Fabianka zachowujemy progi do 12 500 km z 20261210_akcja_progi. Korekta nie resetuje osiągniętych kamieni milowych. Próbne obliczenia nie zapisują progów.
* Wirtualny Bieg Mikołajkowy wymaga osobnego odczytu zamrożonych wyników i obsługi wyjątków dla oczekującej synchronizacji zegarka. Patrz 20261219_akcja_bieg_zamrozenie_po_koncu i 20261233_akcja_bieg_wyniki_organizatora. Nie odtwarzamy list startowych z bieżących aktywności.
* Bieguś został wycofany w 62b55a9f. Test blizny 41 wymaga przekierowania. Powrót sklepu, walut i zasobów wymaga rozstrzygnięcia tej sprzeczności. Cegiełki mają osobną logikę.

Do audytu pozostaje zgodność z wykonaniem SQL, archiwami i regulaminami każdej edycji. Nie podłączono produkcji.
