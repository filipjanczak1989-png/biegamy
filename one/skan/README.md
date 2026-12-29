# Import Everything | Reality Check 04

Laboratorium Director. Wyłącznie lokalnie, na syntetycznych profilach i obrazach. Sprawdzone na Node 24.12.0. Z katalogu repozytorium po pobraniu gałęzi wykonaj

```sh
node one/instaluj.mjs
npm --prefix one/skan ci --ignore-scripts --no-audit --no-fund
node one/skan/start.mjs
```

Otwórz wypisany adres pętli zwrotnej. Wejdź jako Kasia, wybierz „Dodaj aktywność”, następnie „Skanuj trening ze zdjęcia”. Dla sportów innych niż bieg najpierw wybierz „Rower, siła i inne”. Sprawdź każdy odczyt na obrazie. Potwierdzenie przenosi wartości do formularza, w którym obowiązują zwykłe zasady szkiców. Dopiero kolejna decyzja zapisuje trening. Obrazy nie trafiają do dziennika. Zamknięcie procesu usuwa tymczasowe studio przy normalnym zakończeniu. Nie podłączaj istniejącej bazy. Nie włączaj flag laboratoryjnych na serwerze użytkowników.

## Wspólny kontrakt v1

- Moduł `one/wartosci-treningu.mjs` działa w przeglądarce i Node. `oblicz({metry:7500,tempo:330})` zwraca także czas 2475 i wyliczone „czas”. Brak oznacza null lub pominięty klucz. Trzy wpisane wartości muszą się zgadzać po zaokrągleniu. Interfejs śledzi ostatnią wartość wyliczoną. Zmiana ręczna odbiera zgodę na jej zastępowanie. Dystans w km w formularzu ma trzy miejsca po przecinku.
- `odcinki(lista,{metry,czas})` sprawdza do 100 wierszy z dokładnie czterema polami. rodzajOdcinka ∈ powtorzenie, przerwa, miedzyczas. ile 1–100, zawsze 1 dla międzyczasu. metry i czas dotyczą jednego wykonania. Przerwa może mieć 0 m. Międzyczasy są kolejnymi częściami biegu. Nie dubluj okrążeń i ich składowych. Suma może być mniejsza od całości. Przycisk sumy zastępuje niepuste wartości tylko za zgodą.
- `one/skan/kontrakt.mjs` udostępnia `podglad(zrodlo,dane,stany)`, `zPrzebiegu(p,miary(p))` i `zZegarka(opisAktywnosci(a))`. Dozwolone źródła to ocr, reczny, fit, gpx, tcx, zegarek. Wynik zawiera wersja, zrodlo, dane, pochodzenie, wyliczone, bledy. Stany pól to odczyt, wpis, przeliczone (jednostka), wyliczone, korekta, niepewne. Odrzuć nieznany schemat. Zablokuj zatwierdzenie przy błędach lub brakujących polach wymaganych przez konkretny sport. Zawsze pokaż niepewność. Nie wysyłaj całego obiektu do API.
- Wartości podstawowe to sport, rodzaj, dzien (RRRR-MM-DD), start (HH:mm), utc (ms), strefa IANA, metry, km, czas i ruch w s, tempo w s/km, predkosc w km/h. Oddziel tempoCalkowite od tempoRuchu. Ręczne starty w Polsce wymagają wyboru właściwego UTC przy jesiennej zmianie czasu.
- Pola opcjonalne obejmują hr i max w bpm, kcal, wznios i spadek w m, moc W, kadencja/min, krok m, temperatura °C, oscylacja mm, kontakt ms, lapy jako tekst OCR, odcinkiReczne jako struktury, gap w s/km, obciazenie, intensywnosc, urzadzenie i idZewnetrzne. nazwa, rodzaj, komentarz, feel (good/mid/bad), casual_effort (bool), odczucie i wysilek 1–10, planId i zalacznikId są tylko informacyjne. link to publiczny HTTPS bez parametrów, fragmentu i danych logowania. Nie pobieraj URL, nie wstawiaj HTML, nigdy nie loguj zawartości. Brak pomiaru to brak pola.
- `zapiszReczny` przyjmuje utc, metry, czas, wersja, potwierdzam=true, ewentualnie rodzaj i po wyraźnej decyzji osobny=true. Tylko w laboratorium także zrodlo=ocr i odcinkiReczne. Właściciel odczytuje odcinki przez treningi. Ponowienie po utracie odpowiedzi najpierw sprawdza dziennik. Ten sam klucz z inną nadesłaną listą daje 409. Szkic zawiera dotychczasowe pola podstawowe, bez listy, tempa i znacznika OCR. Po odtworzeniu sprawdź je ponownie.
- Pozostałe sporty korzystają z zapiszAktywnosc w pełnych minutach, bez trwałej informacji OCR. FIT zachowuje dotychczasowe zatwierdzenie i zgody. GPX/TCX używają bramki szacowanego śladu. Dla biegów OCR i TCX w laboratorium zrodloImportu zachowuje pochodzenie mimo korekty nazwy. Dane dodatkowe podglądu nie rozszerzają zgód ani trwałego zakresu dziennika. Plan i duplikaty rozstrzyga One.

## Odbiór

`node --test one/skan/*.test.mjs` sprawdza logikę, pliki i lokalny symulator. `python one/skan/odbior.py` wymaga Playwright dla Pythona oraz Chromium (opcjonalna zmienna BM_CHROMIUM). Tworzy PNG, sprawdza anulowanie, rzeczywisty OCR, zapis, obliczenia oraz odcinki. Bez zewnętrznego OCR, kluczy i prawdziwych kont.

ASTRA CLOUD III
