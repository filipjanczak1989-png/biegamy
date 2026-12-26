# World PI • odbiór laboratoryjny

Punkt integracji to `53731dd56ee90b3c89309cd3be11bf143a3f4ece` na `codex/one-grand-convergence-ii`. Zmiany dotyczą laboratorium. Bez wdrożeń, nowych usług i sprzętu. Zachowujemy pauzę przy kroku powyżej 500 ms, izolację ramki, podpisy składników i dotychczasowe zasady zapisu wyników.

## Astra Cloud I i Astra Lokalna

- Wspólny układ modułów i serwer One pozostają źródłem prawdy. Przy przenoszeniu aktualizować tylko zmienione skróty w `one/wersje.json`. Uruchomić `node one/przygotuj.mjs`, `node --test one/world/test.mjs one/world/qa/zycie.test.mjs one/heritage-universe.test.mjs one/wyniki-world.test.mjs` i próby przeglądarkowe poniżej.
- Panel wyświetla cele tempa, strefy i rytmu. Ramka dostaje ten sam opis dnia i dozwolone parametry kroków co w L3. Na początku kroku odsyła `krokWorld` z numerem od zera. Liczba kroków oznacza ukończenie, −1 usuwa wskazówki. Panel sprawdza źródło, sesję, aktywność widoku i zakres. Własne cele widać nad ramką w One, więc do planu używać zwykłego widoku lub F11, nie pełnego ekranu samej ramki.
- „Dopasuj trasę do planu” szacuje odcinki czasowe przy 3 lub 8 m/s i zerowej prędkości na postoju. Granica to 50 sektorów. Suwak w symulacji steruje tempem, strefa jest ręczna. Cel 150 W korzysta z istniejącego ćwiczenia rowerowego i mocy obliczanej z kadencji. Format kalendarza biegowego One nie przyjmuje watów.
- Powrót pokazuje liczbę zakończonych kroków obok potwierdzonego wyniku wirtualnego. Licznik jest jednorazowy. Nie powstaje wpis w dzienniku, wykonanie sportowe ani medal za rzeczywisty bieg. Wznowienie z punktu podlega wcześniejszym regułom niedublowania wyniku.

## Propozycja kontraktu dla Astry Cloud II

Wymaga potwierdzenia po stronie II. Portret statyczny i adapter Alive 1A zostają. Bez nowego modelu. Lokalne zdarzenie `czeslaw:world` przenosi tylko zamrożone pola `typ, rola, etap, metry, sekundy`. Przykładowe sytuacje to etap, zapowiedź, brama i meta. Zdarzenie opisuje sytuację. Decyzję o wypowiedzi podejmuje jedno miejsce w World. Minimalny odstęp to 3, 20, 60 lub 120 s. Ważny alarm omija odstęp. Cisza i wyłączony portret wygaszają komentarze oraz zdarzenia. Alarm tekstowy pozostaje. Głos wymaga osobnego włączenia.

Panel wysyła `wieslawWorld` z dotychczasowym wyborem żartów i krótkich wypowiedzi oraz opcjonalnym `glos` z polami `odstep` i `portret`. Ramka odsyła `glosWorld` tylko z tymi dwoma ustawieniami. Panel trzyma je w pamięci aktywnej sesji. Samodzielna wersja na stałym originie pamięta je w localStorage, jeśli jest dostępny. Losowy port po ponownym uruchomieniu demonstratora tworzy inny origin. Żadnego zapisu treści planu, mowy i danych czujników w ustawieniach.

## Windows • test na Intel UHD 605

1. Rozpakować komplet laboratorium. Użyć Node.js 24.12.0, Edge albo Chrome z włączonym przyspieszeniem. Zanotować wersję Windows, sterownik, pamięć, zasilanie i wynik `edge://gpu` lub `chrome://gpu`. Włączyć START.cmd. Pozostawić okno serwera otwarte. Po próbie zakończyć Ctrl+C. Używać wyłącznie symulatora.
2. Przy 1366 × 768 i skali 100% sprawdzić nazwę profilu. Gdy przeglądarka ukrywa nazwę GPU, wybrać Intel UHD 605 ręcznie. Profil ma współczynnik 0,54, limit 295 tys. pikseli przed adaptacją, uproszczone drzewa, bez map cieni i odbić planarnych. Sprawdzić również 1280 × 720, zmianę rozmiaru, F11, odłączenie ostrości i powrót.
3. Zarejestrować tę samą trasę 123456 na każdym profilu, osobno z adaptacją i bez. Wymusić zmianę kierunku przy rozwidleniu. Sprawdzić czytelność bram, dłonie i stopy z boku, wjazd drona do obu tuneli oraz brak migotania przy zmianie szczegółów. Obejrzeć wschód, deszcz i noc. Odczytać bufor z `JSON.parse(document.querySelector('canvas').dataset.scena)`. Wersja CPU ogranicza standardowe profile do Low.
4. W One sprawdzić próbny plan mieszany, przerwę, wznowienie, powrót i nietknięty dziennik. Porównać ciszę po ponownym wejściu. Po celowej blokadzie wątku na 700 ms wymagana jest pauza z widocznym alarmem, bez zwiększenia dystansu za przerwę. Zmierzyć sesje 15, 30, 60 minut oraz pełną trasę. Nie podpisywać odbioru sprzętowego na podstawie renderera programowego.

## Powtarzalność

Uruchamiać pojedynczo z katalogu repozytorium z przygotowanymi zależnościami One, Pythonem i Playwright. Zmienna BM_CHROMIUM wskazuje plik wykonywalny. Długie próby używają baz tymczasowych. Wymagają nieprzerwanej dostępności CPU.

```sh
python -B one/world/qa/plan.py wyniki
python -B one/world/qa/spotkania.py wyniki
python -B one/world/qa/wyprawa.py wyniki
python -B one/world/qa/dluga.py 70 wyniki/dluga.json
python -B one/world/qa/ogony.py Laboratorium wyniki/profile Potato UHD605 Low Medium High Ultra
python -B one/world/qa/metryki.py wyniki/dluga.jsonl wyniki/profile/*.json
```

Odstępy wysłania obrazu uwzględniają czekanie na znacznik WebGL. Nie są czasem samego GPU ani pomiarem fizycznej prezentacji. Mediana FPS to 1000 podzielone przez medianę ms. Low to 1000 podzielone przez średnią z najwolniejszych 1% albo 0,1%, z licznością zaokrągloną w górę. Percentyle według rangi zaokrąglonej w górę. Liczniki progów są ścisłe i kumulatywne. Pamięć to sterta JS w MB i liczniki zasobów Three, bez VRAM. Czas animacji obejmuje pozę głównej postaci. Tło jest aktualizacją świata. Koszty CPU są mierzone zegarem przeglądarki, więc drobne operacje mogą dać zero. Ślad GC pokazuje współwystępowanie, nie dowodzi przyczyny. Wywołania compileShader/linkProgram są asynchroniczne. Pierwsze rysowanie oraz zmiany bufora raportować oddzielnie. Pomiar profili wyłącza adaptację i ograniczenie CPU w trybie galerii. Nie zmienia pętli gry. Zegar symulacji w tej próbie przyspiesza, podczas gdy odstępy wysłania są rzeczywiste.
