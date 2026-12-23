# Poprawki po niezależnym odbiorze `a6ebcaa7`

Gałąź `codex/biegamy-rc2-poprawki`, odgałęziona dokładnie od `a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da`. Nominowany commit i `main` są bez zmian. **To nie jest nowy kandydat.** Nowy powstanie po odbiorze tych poprawek i dostanie własny SHA.

Raportu z odbioru nie ma w repozytorium. Punkty pochodzą z polecenia dyrektora z 23.12.2026 i z notatek audytorki w `one/black-box/README.md`. Kolejność była wszędzie taka sama: najpierw test, który pokazuje błąd na `a6ebcaa7`, potem poprawka.

Próby biegły w pięciu przeglądarkach: Chrome for Testing 158 bez okna i w oknie (Xvfb) oraz Chromium 119, 131 i 143 bez okna. Wszystkie bez karty graficznej, na dwóch rdzeniach, na Linuksie.

Cały zestaw 21 prób aplikacji przechodzi w Chrome 158 i w Chromium 143. W Chromium 119 przechodzi 20. Podcast zatrzymuje się tam tak samo na `a6ebcaa7`, bo ta stara wersja podaje próbie szerokość rysunku, który na stronie jest ukryty.

## 1. World: 14 m i 0 punktów zamiast 26 m i 10 punktów

| Przeglądarka | `a6ebcaa7`, wolniejsza chwila maszyny | `a6ebcaa7`, szybsza | Po poprawce, najgorszy z trzech przebiegów |
|---|---|---|---|
| Chromium 119 | **0 m, 0 pkt**, 600 ms | 26 m, 10 pkt, 467 ms | 26 m, 10 pkt, 183 ms |
| Chromium 131 | **0 m, 0 pkt**, 783 ms | 27 m, 10 pkt, 433 ms | 26 m, 10 pkt, 200 ms |
| Chromium 143 | **0 m, 0 pkt**, 750 ms | 27 m, 10 pkt, 467 ms | 26 m, 10 pkt, 200 ms |
| Chrome 158 w oknie | **8 m, 0 pkt**, 500 ms | **21 m, 0 pkt**, 533 ms | 26 m, 10 pkt, 183 ms |
| Chrome 158 bez okna | 27 m, 10 pkt, 283 ms | 26 m, 10 pkt, 217 ms | 26 m, 10 pkt, 67 ms |

Czas to najdłuższa klatka. Pogrubione próby nie przeszły. Chrome 158 w oknie bez karty graficznej domyślnie nie daje grze obrazu i World mówi o tym komunikatem, więc tę próbę uruchamia flaga `--enable-unsafe-swiftshader`.

**Przyczyna.** Pierwsza obręcz stoi na 25 metrze, więc 14 m to zawsze 0 punktów. Punktacja jest dobra, a pauza po klatce dłuższej niż 500 ms zadziałała tak, jak powinna. Bez karty graficznej każdą klatkę liczy procesor i w czterech z pięciu przeglądarek zajmuje to od 430 do 780 ms, czyli tuż obok limitu. Dlatego ten sam kod raz przechodzi, a raz nie: wystarczy trochę wolniejsza maszyna. Najwięcej kosztuje wygładzanie krawędzi, potem cienie.

**Poprawka.** `rysujeProcesor` w `world/gra.mjs` pyta przeglądarkę, czy obraz liczy karta, czy procesor. Przy procesorze każda jakość rysuje się jak Low i bez wygładzania, a menu gry mówi o tym graczowi. Z kartą graficzną nic się nie zmienia.

**Limit 500 ms zostaje**, pilnuje go osobny test i mutacja. Na komputerze dodatkowo obciążonym innymi programami gra nadal się zatrzyma i o to chodzi.

## 2. Pełny ekran studia

**Odtworzenie.** Chromium 119 powtarza błąd dokładnie: przeglądarka zgłasza, że umie pełny ekran, i nigdy nie odpowiada na prośbę. Nie ma zgody, odmowy ani zdarzenia. **W oknie tej ciszy nie udało mi się wywołać.** Chrome 158 w oknie dawał pełny ekran za każdym razem, także bez menedżera okien, z menedżerem, który nie reaguje, na małym ekranie i pod obciążeniem. Odmawiał tylko wtedy, gdy pokaz nie był na wierzchu. Przyczyny z maszyny audytorki więc nie znam. Aplikacja miała błąd niezależnie od niej: przy ciszy nie działo się nic, a po odmowie przycisk gasł na stałe.

**Poprawka.** Pokaz od razu wypełnia okno. Gdy przeglądarka da pełny ekran, on przejmuje obraz. Gdy odmówi, milczy dłużej niż 2 s albo nie zna tej funkcji (telefony Apple), pokaz zostaje na całym oknie i mówi dlaczego. Wychodzi się przez Stop, Escape albo nowy przycisk. Zgoda, która przyjdzie po zamknięciu, jest odsyłana.

**Dowód.** `proba-pokazu.py`: na `a6ebcaa7` 3 z 10, po poprawce 26 z 26 w każdej z pięciu przeglądarek.

**Zmiana w cudzym teście.** `one/proba.mjs --pokaz` przyjmuje teraz dwa wyniki i wypisuje, który był: `włączony przez przeglądarkę` albo `NIEPOTWIERDZONY: przeglądarka go nie dała, pokaz wypełnia okno`. Ten drugi nie jest odbiorem pełnego ekranu. Taki odbiór trzeba zrobić na telewizorze w studiu.

## 3. Dwie karty trenera

Przecieku nie było i w kodzie aplikacji nic nie zmieniłem. Chromium 119, 131 i 143 bez okna zatrzymują się dokładnie w tym miejscu co u audytorki, bo nie zgłaszają stronie, że jej karta jest zasłonięta. Chrome 158 zgłasza i próba przechodzi, zgodnie z jej ustaleniem dla przeglądarki w oknie.

Zmierzyłem też przypadek trudniejszy, gdy karta trenera cały czas jest widoczna. Po cofnięciu zgody rozmowa znika mu najpóźniej razem z potwierdzeniem u zawodnika (16 na 16 pomiarów, Chrome 158 w oknie i bez okna, Chromium 119 i 143).

**Zmiana w teście.** Gdy przeglądarka nie zasłania kart, sygnał podaje próba, a dziennik to wypisuje. Ukrycie widoku jest sprawdzane zawsze.

## 4. Zdjęcia z telefonu

**Odtworzenie.** `proba-zdjec.py` na `a6ebcaa7`: 4 z 13. Każde zdjęcie z telefonu, zrzut ekranu i obraz z galerii kończy się na „Wybierz plik JPEG do 1 MiB”. Małe zdjęcie przechodzi, ale wysyła na serwer zapisane w nim miejsce wykonania. Serwer usuwa je przed zapisem.

**Poprawka.** Zdjęcie zmniejsza przeglądarka na urządzeniu, zanim cokolwiek wyjdzie do sieci (`heritage/aparat.mjs`). Dłuższy bok ma najwyżej 1920 px, wynik do 700 KB. Oryginał, miejsce wykonania i model telefonu nie są wysyłane. Autor widzi dokładnie ten obraz, który wyśle. **Limit serwera 1 MiB, 12 mln pikseli i osobny dekoder zostają bez zmian.**

| Plik | Wysłano | Przygotowanie | Procesor 6 razy wolniejszy |
|---|---|---|---|
| 12 Mpx z telefonu, bokiem, 5,1 MB | 1440 × 1920, 335 KB | 0,4 s | 1,9 s |
| 50 Mpx, 8,8 MB | 1920 × 1440, 96 KB | 0,8 s | 4,0 s |
| sam szum, 12,3 MB | 1229 × 922, 464 KB | 0,9 s | 4,1 s |
| zrzut ekranu PNG, 6,1 MB | 886 × 1920, 36 KB | 0,5 s | 2,0 s |

Po poprawce 25 z 25 w Chrome 158 oraz Chromium 119 i 143. Powyżej 65 mln pikseli albo 40 MB osoba dostaje zrozumiały powód. Próba Astry Cloud `beta-foto.py` przechodzi bez zmian. Zdjęcia są wygenerowane, prawdziwych nie użyto.

**Zostaje:** Safari na iPhonie i prawdziwy aparat. Android z włączonym zapisem HEIF pokaże w Chrome komunikat zamiast zdjęcia, jeżeli telefon sam go nie zamieni.

## 5. Skutki `fc318fe2` lokalnej Astry

Sprawdzone wyłącznie na osobnej kopii: te poprawki połączone z `fc318fe2`. Na gałąź poprawek ani na kandydata niczego nie nałożyłem.

| Co | Wynik |
|---|---|
| Konflikty przy łączeniu | brak |
| Testy z jej instrukcji | 71 z 71, kopia 1 z 1, próba w Chrome 1 z 1 |
| Dwa testy hostingu, których nie mogła wykonać na Windowsie | 2 z 2 na Linuksie |
| Pełna regresja połączenia | 5563 z 5565, 0 błędów, 2 stałe pominięcia |
| Odpowiedzi serwera dla trenera przy czterech zestawach zgód | 2952 porównane z `a6ebcaa7`, treść identyczna |
| Tętno u trenera bez zgody na tętno | w żadnej odpowiedzi |
| Mutacje w plikach, które zmieniła (`platforma`, `serwer`, `pomiar-biegu`, `tozsamosc`) | wykryte 170 z 170 |

**Co zmienia dla ludzi.** Minione terminy studia trafiają do zwijanego archiwum i nie zajmują limitu 250 zajęć. Na telefonie menu konta ma jedną kolumnę, więc widać całą nazwę roli. Przycinanie raportów trenera do zgód przeszło z mojej osłony do One, czyli tam, gdzie powinno być, i działa tak samo.

**Zalecenie:** włączyć do następnego kandydata razem z tymi poprawkami.

W trakcie pracy pojawiły się dwie nowsze gałęzie: `3b90f72d` lokalnej Astry (osobne powiadomienia dla każdej karty) i `bb0d0302` Astry Cloud (nowy wygląd „Signature”). Połączyłem je na próbę z tymi poprawkami. Konflikt jest jeden, w sumach kontrolnych `one/wersje.json`, i wystarczy je przeliczyć. Regresja całości 5564 z 5566, 0 błędów, próby Chromium 21 z 21. To sprawdzian zgodności, nie odbiór tych gałęzi.

## 6. Dodatkowo: błędy, których nie było na liście

Wszystkie są w `a6ebcaa7`. Znalazłem je przy próbie przejścia ze starego BiegaMy.

**Trening uznany za osobny był zamrożony.** Gdy zegarek dosłał bieg, który nakładał się na inny, i osoba zdecydowała, że to dwa treningi, One nie pozwalało już poprawić, opisać ani ukryć żadnego z nich. Teraz takie dwa treningi nie blokują się nawzajem. Poprawka, która wchodziłaby na trzeci trening, i przywrócenie na zajęte miejsce nadal są odmową. Plik `one/bramka-fit.mjs`, do przyjęcia przez lokalną Astrę.

**Wynik pojedynku w kopii danych.** Błąd mój. W pliku z kopią danych osoby każdy zakończony pojedynek był przegrany, także wygrany i remis. Na ekranie wynik był dobry. Teraz kopia mówi: wygrana, przegrana albo remis. Mój wcześniejszy test tego nie widział, bo miał zmyślone wartości, dlatego wynik liczy w nim teraz funkcja z modułu społeczności.

**Kod z drugiego urządzenia trenera był odrzucany.** BiegaMy.run prosi trenerów o dwa urządzenia z kodami, żeby zgubiony telefon nie zamknął konta. One sprawdzało tylko pierwsze. Teraz wpuszcza kod z każdego.

**Właściciel albo recepcja studia nie mieli gdzie włączyć kodu.** One kazało im zrobić to w ustawieniach BiegaMy.run, a tam ta karta jest tylko u trenerów. Rola zostawała zamknięta na stałe. Teraz na stronie „Moje konto” jest zakładka „Kod z aplikacji”: dodanie urządzenia, usunięcie zgubionego i podanie kodu bez ponownego logowania. Działa w niej ten sam moduł co w BiegaMy.run (`js/mfa.mjs`), bez zmian. Klucz widzi tylko osoba i dostawca logowania, serwer One go nie dostaje.

**Wylogowanie po pobraniu kopii danych zamykało nie tę sesję.** Telefon był czysty, ale sesja u dostawcy logowania zostawała otwarta do wygaśnięcia.

## Jak powtórzyć

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node --test one/world/test.mjs one/pokaz.test.mjs one/convergence-zdjecia.test.mjs one/convergence-usuwanie.test.mjs one/convergence-intervals.test.mjs one/convergence-logowanie.test.mjs
node one/convergence/proby.mjs --world
node one/convergence/proby.mjs --pokaz
node one/convergence/proby.mjs pelny-ekran
node one/convergence/proby.mjs zdjecia
python3 one/convergence/proba-zdjec.py --telefon       # procesor 6 razy wolniejszy
python3 one/convergence/proba-konta.py                 # logowanie, dwa urządzenia z kodem, usunięcie zgubionego
node one/convergence/mutacje.mjs 392-434               # mutacje tych poprawek
```

Próby `pelny-ekran` i `zdjecia` uruchomione na `a6ebcaa7` mają pokazać błędy. Wystarczy skopiować tam same pliki `proba-pokazu.py` i `proba-zdjec.py`.
