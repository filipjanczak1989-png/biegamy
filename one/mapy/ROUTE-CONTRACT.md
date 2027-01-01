# one-trasa-v1 • kontrakt lokalny

Wejściem jest wynik funkcji `przebieg(plik,nr)` One. Moduł `zrodla.mjs` zawiera adaptery. Kontroler przekazuje tylko jeden, autoryzowany przebieg. Żadnej zmiany metrażu dziennika.

| Wejście | Co można odczytać | Granica |
|---|---|---|
| zPliku(Uint8Array,nazwa,nr) | Część pliku FIT, GPX lub TCX, próbki, metry, dostępne okrążenia, wskazania urządzenia | Pozostaje w przeglądarce. Konwersja do wspólnych pól nie zachowa wszystkich rozszerzeń producenta. Zachować osobny oryginał u właściciela. |
| Zegarek | Jak wyżej, gdy istnieje plik. Testowany syntetyczny FIT | Marka, dystans i czas z rekordu zegarka nie wystarczą do mapy. |
| zNativeRun(zdarzenia,{silnik}) | Po potwierdzeniu konta most przebieg({sesja}) dostarcza strefę, zdarzenia i komunikaty. Podaj tylko zdarzenia do silnika v1 | Numer sesji, strefę i komunikaty przechowuje gospodarz. Wersja synchro-1 wysyła wyłącznie podsumowanie. Nie dodawać punktów do tego żądania. |
| zIntervals({aktywnosc,strumienie,interwaly}) | Syntetyczne time, distance, latlng.data i data2, altitude, heartrate, cadence, watts, temp, start_date z offsetem, indeksy odcinków | Tylko laboratorium. convergence/intervals.mjs przechowuje informację o dostępności GPS, port pomiaru dostaje id, utc, strefa, metry, czas i ruch. intervals-1 wyklucza zapisywanie trasy i tętna. |
| Stary dziennik | Fakty zatwierdzone po migracji, dzień, dystans i sprzęt, gdy znane | Przy samym podsumowaniu wyświetlić historię bez Replay. Nie dopasowywać śladu z innego biegu po dacie. |

`przygotuj(p,{recznie,zawody,etapy})` zwraca wersję, kopię p do wyświetlenia, dystanse w m, gaps, uwagi, etapy, porownywalna i funkcję w(t). Obiekt z funkcją pozostaje w pamięci. Próbki mają t w sekundach od startu, d w m, v w m/s, lat i lon w stopniach, dokl i wys w m, nach w %, tetno w bpm, kad w krokach/min dla biegu. utc oznacza milisekundy epoki lub null. Brak lub null oznacza brak pomiaru. Chronologia jest rosnąca. One może wcześniej odrzucić duplikaty czasu i opisuje to w uwagach.

Cloud II zachowuje własność reguł wyników. Używamy miary, kilometry, czasW, okrazenia z przebieg.mjs. Ręczne i oficjalne metry mają pochodzić z zatwierdzonych rewizji, odcinki z faktycznego wykonania. Nie wysyłać wyniku mapy do rekordów, medali, rozliczeń ani planu. Wartości historyczne grupuje się po zatwierdzonym dniu lokalnym.

Klaudiusz I powinien powiązać sesję, aktywność i rewizję po stronie urządzenia oraz zapewnić ponowny odczyt dziennika v1 wyłącznie dla aktualnego właściciela. Zachować jednostki, źródło, strefę, jakość, korekty i identyfikatory etapów. Po zmianie konta unieważnić pochodne. Nowe pobranie strumieni Intervals wymaga osobnego uzgodnienia zgody. Nie wymaga tego lokalne przeglądanie własnego pliku.
