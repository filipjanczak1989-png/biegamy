# BiegaMy One • PHONE FIRST

🟣 ASTRA CLOUD II | PRODUCT DESIGN & USER EXPERIENCE

[Porównanie offline](Porownanie.html) · [Pomiary układu](matrix.csv) · [Scenariusz](m12.py)

Baza Klaudiusza I to One 1.5.0, d6f5008334d98f8e9c76bb95b0564aff8e4d33ec. Kod po zmianach ma SHA a15331a36477565f18f79a9ed59ce6183d341726. Pracowałam w prawdziwych komponentach One na danych syntetycznych. Widoki porównawcze pochodzą z dwóch oddzielnych uruchomień przez lokalne HTTPS.

## Pierwsze decyzje na telefonie

| Gdzie pojawiała się wątpliwość | Po zmianie | Co pozostaje |
|---|---|---|
| Czy „Dodaj aktywność” zacznie mierzyć trasę? | Osobne „Jak rozpocząć bieg?” pod zadaniem dnia. Z niego można od razu przejść do pliku. | Prywatna wersja WWW nie prowadzi pomiaru. W wersji z obsługą telefonu wejście prowadzi do instrukcji Androida. |
| Czy trzeba zaplanować aktywność przed zapisem? | Na pustym koncie „Zapisz spacer”, „Wybierz dzień” i osobne dodawanie. | Pierwsze wejście nadal wymaga potwierdzenia kodu odzyskiwania. |
| Gdzie wrócić po wczorajszym biegu? | Ostatni wpis obok tygodnia, potem jutro i skrót do danych regeneracji. | Dane zależą od źródeł i zgód. Kontakt z trenerem wymaga przypisania. |
| Czy wybranie pliku oznacza zapis? | Stan nad pomiarami, ostrzeżenie o utracie podglądu, osobne połączenie z dziennikiem i potwierdzenie. | Bez serwera zachowaj plik. Nie ma gwarancji kolejki ani odzyskania po zamknięciu. |
| Gdzie jest mapa i najszybszy kilometr? | Po jednym wczytaniu FIT cztery skróty i pytanie o bieg mieszczą się na 360 × 800. Wcześniej na tej wysokości widać było dopiero tętno i przewyższenie. | Mapa, fragmenty i wykresy zależą od zawartości pliku. |
| Czy lokalna analiza i rozmowa są tym samym? | „Co sądzisz o tym biegu?” działa lokalnie. Odrębny mały portret otwiera opcjonalną rozmowę o wpisie. | Obie akcje mają zbliżony sens. Warto sprawdzić, czy Filip rozpoznaje różnicę. |

Z Dzisiaj plan i formularz wymagają po jednym dotknięciu. Do importu przez instrukcję są dwa dotknięcia. Po wybraniu pliku dojście do mapy, wykresów, powtórki lub kilometrów to jedno dotknięcie. Do rozpoczęcia odtwarzania potrzeba kolejnego. Przy włączonym pomocniku z Dzisiaj do rozmowy o ostatnim wpisie są dwa wybory i może być potrzebne przewinięcie. To liczba akcji w scenariuszu, bez wpisywania danych i systemowego wyboru pliku. Nie mierzono czasu rozumienia ekranu przez człowieka.

## Włączenie przez Klaudiusza I

1. Porównaj gałąź astra-cloud-ii/phone-first z d6f50083. W tej bazie jest już zakres 4ea4f9fa8c3a201d6b70e28d80210d0bf359fd05. Nie nakładaj ponownie wcześniejszego przeniesienia 3e22f8d1. Użyj całej gałęzi albo różnicy netto w PHONE-FIRST.patch na oddzielnej kopii bazy. Najpierw wykonaj git apply --check.
2. Zmiana 097e35a7 zawiera tylko komunikat panelu offline i odpowiadające mu oczekiwanie testu. Odświeżanie i mechanizmy zapisu pozostają własnością integratora. Zachowaj parę tych zmian razem.
3. Zostaw dotychczasowe warunki dostępu. Przy braku sieci przycisk połączenia nie zamyka podglądu. Po powrocie sieci trzeba ponownie zainicjować połączenie, sprawdzić dane i zapisać. Status wpisu nie gwarantuje zapisu surowego pliku.
4. W prywatnym One tekstowy Wiesław jest domyślnie wyłączony. Włącz go w ustawieniach aplikacji. STOP zamyka tę rozmowę. Wyłącznik konta usuwa wejścia również po F5. W osobnym wariancie Director STOP korzysta z istniejącego sterownika głosu, a wyłącznik karty dotyczy tej karty. Nie podłączano nowej syntezy. Portret z Alive VIII jest przycięty do koła. Lekka mimika reaguje na stan, a ograniczenie ruchu ma pierwszeństwo. Widok samych danych pozostaje dostępny.
5. Uruchom testy poniżej przed wydaniem. Nie zmieniano wersji, backendu ani paczek produkcyjnych.

## Pliki względem bazy

- one/convergence/proba-lacza.py
- one/design3/pierwsze.css
- one/mapy/mapa.mjs
- one/mapy/widok.mjs
- one/mowa.mjs
- one/panel.mjs
- one/pierwsze.mjs
- one/prywatne/wieslaw-sport.css
- one/prywatne/wieslaw-sport.mjs
- one/sport-science/panel-biegu.mjs
- one/widok-czeslawa.mjs
- one/widok-fit.mjs
- one/widok-postaci.mjs
- one/widok-przebiegu.mjs
- one/widok-startu.mjs

## Odbiór i ograniczenia

[Wyniki](Proby.txt) obejmują 71/71 testów Node, 21 kroków oficjalnego scenariusza dwóch kont bez błędów po zmianach oraz dodatkowe próby. Przed zmianami zrzuty zapisano przed przerwaniem ostatniej próby ponownego otwarcia po wylogowaniu. Test łącza zakończył asercje wynikiem „ŁĄCZE OK”. Przy zamykaniu Playwright zgłosił anulowane zadania. Nie jest to dowód stabilności sprzętu.

W Chromium en-US przeszły 63 kontrole szerokości dokumentu, dialogu i prawych krawędzi kontrolek. Trzy widoki × siedem rozmiarów × 100, 150 i 200% bazowego tekstu. Pion 320, 360, 390, 412, 768 px oraz 1366 × 584 i poziom 800 × 360. Próba dotykowa, CPU spowolniony dwukrotnie, ograniczony ruch i limit starej generacji V8 128 MiB. Ograniczenie sterty JS nie odtwarza pamięci całego telefonu. Zmniejszenie wysokości do 390 px symuluje klawiaturę. Przy dużym tekście historia i opcje wymagają przewijania. Wybór plików, formularz, wynik i wskazane stany sprawdzono w polskim interfejsie przy en-US. Okno systemowe wyboru pliku pozostaje w języku urządzenia. Próba nie pokrywa wszystkich ekranów i komunikatów One.

W katalogu repozytorium wykonuj kolejno, używając Node 24, zależności One, Python Playwright, Chromium i OpenSSL. BM_CHROMIUM wskazuje plik wykonywalny. Użyj wolnych portów 8443 i 47313. Trzymaj katalogi zrzutów poza repozytorium. Oficjalna próba może też zapisać ekrany rejestracji, których nie dołączono do galerii.

```sh
node --test one/pierwsze.test.mjs one/mowa.test.mjs one/alpha-rozmowa.test.mjs one/postac.test.mjs one/sport-science/panel-biegu.test.mjs one/przebieg.test.mjs one/jeden-plik.test.mjs one/polskie-pola.test.mjs
python3 one/live/proba-telefonu.py
BM_ZRZUTY=/tmp/phone-first-odbior python3 laboratorium/phone-first/m12.py
python3 one/convergence/proba-lacza.py
```

## Astra Lokalna • fizyczny M12

- Po integracji otwórz z ikony na testowym koncie. Sprawdź pierwsze logowanie, zamknięcie i powrót. Próba chmurowa emulowała tryb samodzielny i trwały profil.
- Sprawdź, czy widać właściwy trening i instrukcję pomiaru. Start APK i GPS pozostają do fizycznego sprawdzenia. Wybierz syntetyczny FIT tylko raz.
- Po przygotowaniu analizy lokalnej odłącz sieć. Otwórz wykres, powtórkę i najszybszy kilometr. Wróć do sieci, połącz z dziennikiem i potwierdź. Sprawdź ostatni wpis.
- Włącz opcjonalnego Wiesława. Otwórz pytanie, wysuń klawiaturę Samsunga, obróć ekran i sprawdź dostęp do STOP i 112 bez dzwonienia. Sprawdź Lite, brak animacji, wyłączenie i powrót po zamknięciu.
