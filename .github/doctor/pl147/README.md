# BiegaMy mówi po polsku · galeria

Chromium 156, angielski interfejs. Przed zmianami One 4a26efa24c374c6832dfd71c248f0777e93240ae. Po zmianach 485cbf688c526218bddff09e564cc0750f27bde4 z Mapami II. Dane wyłącznie laboratoryjne.

| Przed | Po |
|---|---|
| ![Jeden plik](galeria/jeden-390-przed.png) | ![Wybierz plik](galeria/jeden-390-po.png) |
| ![Kilka plików](galeria/wiele-390-przed.png) | ![Wybierz pliki](galeria/wiele-390-po.png) |
| ![Błąd pomiaru](galeria/telefon-przed.png) | ![Stan telefonu](galeria/telefon-po.png) |
| ![Centrum](galeria/centrum-przed.png) | ![Centrum po zmianie](galeria/centrum-po.png) |

[Wszystkie zrzuty, błędny FIT, szeroki ekran i odtwarzanie](galeria).

## Zakres odbioru

- [proba7.txt](proba7.txt) · obie szerokości, wybór i anulowanie, rzeczywiste komponenty importu. Próby 1–2 błędnie wyłączały pliki, 3 oczekiwała nazwy poza kontrolką, 4 nie otrzymała zdarzenia okna. Pozostawiono logi. Próby 5–6 robocze przed zamrożeniem kodu. [pola3.txt](pola3.txt) kontrola obu klawiszy, Tab, wymuszonych kolorów, nazwy i opisu dostępności, zawijania długiej nazwy, resetu, walidacji. Pierwsza próba miała błąd pomocnika, druga wykryła brak fokusu po błędnym zapisie. Po zmianie fokus po zakończeniu walidacji działa.
- [polski3.txt](polski3.txt) · na zamrożonym kodzie 323 obserwacje czterech perspektyw w strefie Nowego Jorku, zero naruszeń reguł dat i liczb. 351 z próby 2 dotyczy innego stanu roboczego i zmiennej liczby przycisków. Nie dodawać. Pierwszy start bez zależności nieudany. [slowa1.txt](slowa1.txt) · dodatkowy słownik zgłosił jedno trafienie „Nordic walking”. Zachowano nazwę dyscypliny z rodzaje.mjs i wynik czerwony słownika. [node2.txt](node2.txt) · 90/90, w tym mowa, wymowa, pakiet głosu, FIT, przebieg, trening telefonu i Studio. Analiza i odtwarzanie z czterech źródeł w replay.txt.
- [inwentaryzacja.csv](inwentaryzacja.csv) · przegląd leksykalny 664 plików One, 93 Native Run, 39 Centrum. Trafienia obejmują identyfikatory, słowa w danych i komunikaty systemowe. Nie jest to dowód obejrzenia każdej ścieżki. Zakres wzorców i wyłączeń w inventory.py. Brak dowodu dla wszystkich wyjątków backendu, wymowy urządzenia, wszystkich czytników ekranu, eksportów zewnętrznych i nieaktywnych modułów. Nie tłumaczymy nazw plików, danych użytkownika ani systemowego okna wyboru i systemowych komunikatów technologii asystujących.
- [satelity1.txt](satelity1.txt) · fronty z oddzielnych dostaw. Usterka mostu symulowana, żądania Centrum zablokowane. Native Run 9ff22dfc83342cc5f27809fb4989ec464fb867cd → 615d107d78a28db3173ae77676cf4cb6fd2dcf57. Centrum 52bb9d1db43859ea8beba84226b2e279f93d918c → bd64bb881575d34c560acfb157bd6ec950a2de95. Do integracji na ich własnych podstawach. Brak odbioru fizycznego.
- Dla Astry II · zostawić prawdziwy input, etykietę i aria-describedby. Centralny moduł polskie-pola.mjs dodaje polską prezentację i ogłoszenia. Nie ukrywać pola przed czytnikiem ani nie klonować przycisku. Wymaga przeglądu na M12 i NVDA. Nie zastępuje walidacji serwera.

## Powtórzenie

W kopii gałęzi z Node 24, Pythonem z Playwright i /usr/bin/chromium, po node one/instaluj.mjs. To samo przygotowanie dla oddzielnej kopii 1.4.7. Wykonanie zastępuje zrzuty, więc pracować na prywatnej kopii.

```sh
P=.github/doctor/pl147
python3 "$P/odbior.py" /kopia/147
python3 "$P/pola.py"
python3 "$P/satelity.py" /kopia/native /kopia/centrum
python3 "$P/inventory.py" /kopia/native /kopia/centrum
python3 one/convergence/proba-polski.py
python3 "$P/slowa.py"
BM_MAPY_PNG="$PWD/$P/galeria" python3 one/mapy/chromium.py
```
