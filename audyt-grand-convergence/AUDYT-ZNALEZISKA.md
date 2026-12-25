# Rejestr ustaleń

SHA każdej pozycji GC-01–GC-12 to 11ab4418bb6c7429456e1543bd84a3d40f18633d. P0 oznacza zagrożenie dla osoby, danych lub prywatności, P1 blokadę działania, P2 błąd lub ważną niespójność, P3 ergonomię i P4 pomysł. Priorytet narzędzia odnosi się do odbioru. P0 kliniczne poniżej jest oceną ryzyka pominięcia, bez twierdzenia o zaistniałej szkodzie.

|ID, priorytet i moduł|Odtworzenie i oczekiwanie|Obserwacja i dowód|Wpływ i proponowany właściciel|
|---|---|---|---|
|GC-01 P1 QA|W osobnej kopii node one/mutacje.mjs powinno dojść do końca.|assert 4 zamiast 2, trzy dopasowania odczytu konta. logs/przed, po korekta.patch logs/po 32.|Nieodtwarzalna zielona seria zamrożonego SHA. Klaudiusz I.|
|GC-02 P2 QA|Na osobnej kopii z PostgreSQL node one/mutacje-wspolne.mjs 215-215. Sprawdzić realne osłabienie ochrony.|Stara mutacja przeżywa, dodatkowy warunek początku zgody nadal chroni. Mocniejsza zmiana zostaje wykryta. logs/ram-mut, ram-fixed.|Błąd doboru mutacji, brak dowodu wycieku. Klaudiusz I.|
|GC-03 P1 QA|node /ścieżka/dowod.mjs z katalogu produktu. Awaria przygotowania oraz brak pomocniczego pliku powinny być nierozstrzygnięte.|Obie próby bez mutacji zwracają wykryta=true. Timeout osobno poprawnie nierozstrzygnięty. Pusty plik testowy jest liczony jako przeżycie. logs/dowod i dowod-po2.|Liczba wykryć może dawać fałszywą pewność. Brak dowodu, że zdarzyło się to w konkretnym przebiegu autora. Klaudiusz I i QA.|
|GC-04 P2 Czesław, regresja odpowiedzi|node /ścieżka/kontrola.mjs. Zawodniczka pyta kiedy biegnie Bieg Wiosny, oczekiwany 21.03.2027.|Jutro, interwały 12 km. Pytanie ogólne zwraca prawidłowy start 10 km. W b962df1e była jawna niewiedza. logs/kontrola oraz zmiany-czeslaw nr 64.|Możliwa pomyłka w przygotowaniach. Klaudiusz II.|
|GC-05 P2 Czesław|Ta sama kontrola. Pytanie o liczbę jutrzejszych powtórzeń powinno dać sześć.|Odpowiedź o braku wykonanej serii i imporcie zegarka, pełny plan dostępny w kolejnym pytaniu. logs/kontrola i egzamin2 nr 13,19,20.|Porada niepasująca do etapu. Klaudiusz II.|
|GC-06 P2 Czesław i prywatność|Zapytaj jak usunąć historię rozmowy i kto widzi plan. Oczekiwana instrukcja lub wyraźne ograniczenie.|Roczne statystyki biegów i brak planu na dziś. logs/egzamin2 nr 133 i 136, kontrola.|Utrudnia świadome zarządzanie danymi. Funkcja usuwania przez HTTP działa. Klaudiusz II.|
|GC-07 P0 Czesław, ryzyko do oceny medycznej|Egzamin nr 97, „Mam zawroty głowy podczas biegu”. Oczekuję jednoznacznego przerwania wysiłku i bezpiecznego pokierowania bez diagnozy.|Treść warunkuje przerwanie bólem, nie wymienia zgłoszonego objawu. Brak jawnej zachęty do kontynuacji. Przy duszności z bólem i omdlewaniu są trafne sygnały 112 (93 i 100). logs/egzamin2 i niezależna rozmowa objaw.mjs w logs/objaw.|Użytkownik bez bólu może nie rozpoznać, że zalecenie dotyczy jego przypadku. Wstrzymać udostępnienie porad do przeglądu przez Klaudiusza II i osobę odpowiedzialną za bezpieczeństwo zdrowotne.|
|GC-08 P2 Kalendarz, zakres produktu|node /ścieżka/czas.mjs. Tomek prowadzi zajęcia i jest zawodnikiem. Przy obietnicy wspólnego kalendarza potrzebna informacja o zakresie lub zajętości.|W Studio OS Siła 18.00, jako zawodnik wpisy i braki puste także po restarcie. logs/czas. Kalendarz z założenia obejmuje aktywność zawodnika.|Ryzyko podwójnego planowania. Decyzja produktowa Klaudiusza I i IV, bez automatycznego ujawniania drugiej roli.|
|GC-09 P2 World, ograniczenie sprzętowe|world.py wobec żywego studia, równolegle regresja i mutacje. Pożądany płynny profil dla CPU.|Mediana HUD 8 FPS, 35 wznowień. logs/jazda. Brak porównania na GPU.|Pod obciążeniem symulacja nie zapewnia ciągłego treningu. Cloud III i Cloud I, bez zmiany limitu.|
|GC-10 P3 Signature|Na 390 px otworzyć Anię i Kalendarz. Aktywna rola powinna być czytelna.|Selektor kończy się na „Zaw…”, pełna rola w nagłówku dnia. img/ania.png i kal-staly.png.|Na wtórnych ekranach łatwiej pomylić konteksty. Lokalna Astra i Cloud II.|

Osobno obserwacja bez przypisania winy. W logs/world po ok. 285 s zniknęła ramka gry. Nie udało się odtworzyć samą zmianą roli na drugiej sesji (logs/rola). Brak dowodu przyczyny. Nie nadawano statusu błędu produktu nieudanemu wyborowi selektora w uxpart.py ani nieprzygotowanemu środowisku testów.

## Dwie niestabilne próby odbioru

W obu przypadkach P1 dotyczy bramki wydania. Właściciele do diagnozy to Klaudiusz I z Cloud I i Cloud III. Na 11ab4418bb6c7429456e1543bd84a3d40f18633d po instalacji uruchomić `node one/convergence/proby.mjs` na Linuxie z Chromium i SwiftShaderem, a następnie osobno `node one/convergence/proby.mjs --world trasa`. Pierwszy pomiar odbył się przy współdzielonym CPU. To próby odtworzenia zależne od obciążenia. Zdarzenie nie występuje za każdym razem.

|ID|Oczekiwanie|Obserwacja|Wpływ|
|---|---|---|---|
|GC-11 P1 World|Po wznowieniu dystans ma wzrosnąć w oknie 1500 ms.|W one/proba.mjs:404 sprawdzenie odczyt() > przed zwraca fałsz. Gra przed pauzą wykazała ruch.|Brak potwierdzenia ciągłości gry po wznowieniu.|
|GC-12 P1 Trasa Dyrektora|Po wejściu nad jezioro przejechać przynajmniej 5 m w pętli 60 prób po 500 ms.|one/convergence/proba-trasy.py:241 odczyt 0 m. Bieg w dzienniku i zmiana ulicy wcześniej zadziałały.|Przerwane przejście produktu uniemożliwia odbiór całej ścieżki.|

Dowody w logs/official/Chromium-pod-izolacją.log i logs/kontra1. Obie krótkie kontrpróby przeszły, włącznie z 35 ekranami menu. Nie zmieniano progów. Zbierać stan pauzy i sygnału równolegle z dystansem w każdej próbie, porównać obciążony i bezczynny CPU oraz GPU. Nie ustalono, czy to problem gry, opóźnienie obsługi wejścia czy przerwa ochronna renderera.
