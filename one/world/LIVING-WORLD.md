# Living World • przekazanie do Grand Convergence II

Dla Klaudiusza I, II i V. Bazą jest codex/one-grand-convergence-ii, a05085e7282b18a01f61dbfd783335029e0d9f55. Porównano G9 faa8125755343e60777e36e8e0134ea9cb0e977c, razem z późniejszymi zmianami w One. W chwili sprawdzenia G9 był nadal końcem codex/world-great-expansion. To propozycja do przeglądu na oddzielnej gałęzi. Nie ma potwierdzeń pozostałych właścicieli.

| Obszar | Stan na wspólnej bazie i decyzja |
|---|---|
| Mechanika U4 | Wspólna gra.mjs dodaje numer ujęcia do migawki. Zachowano plik i trasy.mjs. Zmiana kamery lub ujęcia zeruje tłumienie. |
| Wyprawy | Pozostają mapa własnej trasy, korekty dotyku, samoczynny bieg, wznowienie i kontrola ładowania z One. Dodano skróty 123, 654, 234561 i rotację według lokalnej daty. Używają dotychczasowych krawędzi i trybu wyzwanie. |
| Grafika | Wspólna wersja nie zawierała kolekcja.mjs ani audio-world.mjs G9. Przywrócono te moduły, warianty sezonowe i stadionowe, kamerę przy trasie i wizualizację Areny. Jeden WebGL i jedna rezerwa tworzona w idle. Zmiana sektora nadal przez cięcie. |
| Wydajność | Pięć profili. Potato domyślnie przy CPU, małej pamięci lub rozpoznaniu UHD 605. Odczyt nazwy karty lokalny, bez zapisu i wysyłki. Obcięcie detali na podstawie dystansu, uproszczone korony, pnie i niebo. Dwie dynamiczne paczki tła, niezależne od listy graczy. |
| Arena | W one/panel.mjs przenieść wyłącznie funkcję obrazAreny i wywołania przy widoku i ruchu. Zachować kontrolę sesji i źródła. Widok uprawnionego uczestnika przekazuje nr, m, studio, brak, czas, numer własny i format. Interpolacja wygasa po 20 s bez aktualizacji. Obserwator korzysta z istniejącej tablicy. Bez nowych uprawnień, operacji serwera lub nazwisk. |
| Heritage i Miasto Dobra | Pozostaje wspólny zapis etapu, pętli, duchów, gablotki i ulubionych. Pamiątka jest lokalnym podsumowaniem. Rekord tylko względem czasu przekazanego przez One. Bez nowej waluty, odblokowań, wpisów w treningach ani wliczania dystansu do kilometrów charytatywnych. Warianty opcje.ubior wymagają zatwierdzonego wyboru hosta. |
| Integracja | W one/skladniki.mjs dodać moduły i istniejący portret, zachować wstrzyknięcie wyniku oraz design3/world.css. Sumy w one/wersje.json dotyczą gałęzi laboratoryjnej. Po scaleniu Klaudiusz I przelicza je dla wspólnego zestawu. Utrzymać sandbox, wyłączniki Bety i polityki dostępu. |

## Wiesław • oferta adaptera dla Klaudiusza V

Przyjęto sekcję 8 one/czeslaw/INTEGRACJA-ALIVE.md v1A i JEDEN-WIESLAW.md. Do dostawy A5 w HUD działa istniejący one/media/czeslaw.webp pod /world/wieslaw.webp. Usunięto odrębny model trenera G9. Nie dostarczono jeszcze zatwierdzonego GLB ani wspólnego komponentu postac.mjs i stany.mjs z katalogu czeslaw.

Po kontroli manifestu i plików przez One host przekazuje do aktywnego widoku `widok.wieslaw(ozyw, scenaGLB)` po każdym wyborze trasy. Własność instancji przechodzi na widok. Wejście to już wczytana scena, bez nowego połączenia i bez własnego zegara. Użyć Three 0.180.0, metrów, +Z, stóp w zerze, około 1,75 m, GLB bez Draco i KTX2, do 6000 trójkątów, 30 kości, jednej mapy do 512 i trzech wywołań. Nazwy kości, klipy, materiały i przejścia pozostają wewnątrz paczki V. Oczekiwane obiekt, stan, usta, krok i zwolnij. Brak lub awaria paczki pozostawia portret. Potato zawsze bez widocznego GLB. Przy mniejszym ruchu zatrzymany krok. Żadnego automatycznego rozmieszczania innej twarzy.

Start i linia końcowa mają kotwice na 6 i 799 m, pozostałe przy 200, 400 i 600 m. Na stadionie odpowiadają miejscom obserwatora. Obok to pozycja ruchoma. Rozgrzewkę i instrukcje sygnalizuje plan, rekord i metę wynik gry. Animacja pełnej ceremonii wymaga klipów V. Adapter nie ładuje paczki samodzielnie.

## Wiadomości dla Klaudiusza II

Porównano komentarzWorld w One i codex/czeslaw-next-intelligence 9adf2a441c216577566420ccdc80541a4324a500. Zachowano start, postep, meta i stop oraz techniczne czeslaw:world z typ, rola, etap, metry, sekundy. Bez rozmów i danych osoby. Tymczasowe stany w start.mjs wynikają ze zdarzenia. Wpiąć centralne stany.mjs po dostawie. Zero wnioskowania z tekstu. Do modelu idą tylko stan, siła i numer ust. Głos wyłącznie lokalny polski. Wspólny ekran nie odczytuje imienia. Krótkie kwestie lokalne ustępują pauzie. Osobny alarm działa również w ciszy. Limit do komentarza jest opcjonalny i nie steruje napędem. Odliczanie bazuje wyłącznie na starcie Areny. Do przeglądu pozostaje wspólna regulacja humoru.

## Cofnięcie

Zatrzymać pokaz. W oddzielnej kopii laboratoryjnej odtworzyć bazowy SHA wraz z jego przypięciami i uruchomić kontrolę składników i testy. Nie cofać baz ani stanu zgód. W razie konfliktu po zmianach w One połączyć ręcznie panel, start, styl, indeks i listę modułów. Nie kopiować całych starszych plików.

## Kontrola wyłącznika modułu

Cztery nowe adresy World (zycie.mjs, kolekcja.mjs, audio-world.mjs i wieslaw.webp) należą do listy world w one/moduly.mjs. Przy scaleniu zachować je razem z one/skladniki.mjs. Wyłączenie World obejmuje wszystkie cztery. Wpisy pozostałych modułów pozostają bez zmian. Portret korzysta z istniejącego lokalnego pliku One. Laboratorium samodzielne ma wyłącznie statyczny zakres /world/ na pętli zwrotnej.

Weryfikacja obejmuje uruchomienie node one/przygotuj.mjs i testów one/moduly.test.mjs, one/world/test.mjs, one/world/qa/zycie.test.mjs, one/universe-*.test.mjs oraz prób laboratoryjnych z QA-LIVING.md.
