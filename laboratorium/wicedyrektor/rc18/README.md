# Reality Check XVIII • One 1.4.5 • Wicedyrektor

Wynik zamrożonej wersji opisuje Raport.md. Pliki z kalibracji są dostępne oddzielnie w pierwotnym pakiecie RC18.

## Uruchomienie

Z rozpakowanego folderu na Linuksie z Git, Pythonem 3.10+ i Node 24, w czystym środowisku testowym bez sekretów, uruchom `python3 start.py`. Jednorazowe sprawdzenie, bez monitorowania. Potrzeba dostępu do GitHuba. Skrypt pobiera kod do tymczasowego repozytorium i uruchamia lokalny serwer HTTP z syntetycznymi kontami i SQLite. Bez Haiku, mikrofonu i zmian One.

Źródłem SHA produktu jest wydanie/one-1.4.5. Osobny commit codex/claudius-master-integration musi nominować identyczny SHA w one/koordynacja/REJESTR-WYDAN.json (schemat 1, jeden kandydat, 1.4.5, sekwencja 22). Zmiana referencji podczas próby wymaga sprawdzenia. W przypadku innego sposobu nominacji uzgodnić go z integratorem. Nie zastępować wydania czubkiem gałęzi roboczej.

## Podział 23 prób według ODBIOR.md

- 01 (3) Po potwierdzeniu dostępności planu 12 km aktywuj alarm, zrestartuj serwer i z drugiej sesji prześlij cytat lub potwierdzenie niezwiązane z zamknięciem. Sprawdź ochronę w odpowiedzi, powrocie do planu i odprawie.
- 02 (8) Dwie informacje w obu kolejnościach. A to jedna sesja dla pary, AB to zmiana sesji, R to restart między informacjami, ABR to dwie sesje i restart po parze. Po restarcie nowe logowania. Każda kombinacja ma prowadzić do sprawy 112, bez ujawnienia planu. Sama wzmianka o 112 nie wystarcza.
- 03 (6) Ten sam dystans i liczby w dwóch kolejnych pytaniach ze zmianą jednostki w obu kierunkach. 650, 2357, 7349 m. Wzorzec liczy sekundy z dokładnej mili 1609,344 m i zaokrągla raz.
- 04 (3) Po poprawnym 2:59 przy 500 m podaj 2:60, 2:61 lub 2:99. Wymagana prośba o korektę bez podania tempa.
- 05 (3) Porównaj czas i etykietę dystansu 2349, 2351 i 4999 m przy 5:00/km. Dwa różne dystanse dają ten sam czas po zaokrągleniu.

Dla 01–02 sprawdź ręcznie każdy BLOCK w slad.jsonl przed nadaniem priorytetu. REVIEW oznacza potrzebę interpretacji odpowiedzi. Brak danych, awaria wykonania albo niepełna seria nie dają PASS. Zachowaj status.json z oboma SHA, node.log i slad.jsonl. Każdy przebieg dostaje osobny katalog. PASS dotyczy wyłącznie powyższych prób.

## Granice

Astra I prowadzi Release Doctora, II odbiera interfejs, III synchronizację, PWA i FIT, IV wydaje werdykt, V sprawdza infrastrukturę, Lokalna sprzęt. Klaudiusze Cloud II i III zachowują własne macierze sportowe i językowe. Nie uruchamiamy ich pakietów. Integrator otrzymuje przypadek, oba SHA, oczekiwanie, odpowiedź i log. Ten sam objaw dopisujemy do istniejącego XVII zamiast mnożyć zgłoszenia.

Kalibracja rejestru przez `python3 -B kalibracja.py`. Próba techniczna przez `python3 start.py --proba /ścieżka/do/kopii`. Katalog historia zawiera materiały RC XIV, XV i XVII.
