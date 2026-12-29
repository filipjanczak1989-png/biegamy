# BiegaMy · Biegnij ze mną

NR-03 • ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE

Baza 1 `120ad29b9c47fd25321615bd99beb8a53b7baf93`. Gałąź z polecenia Dyrektora `astra-cloud-ii/NR-03-run-with-me`. W tabeli Klaudiusza jest wcześniejsza nazwa `astra-cloud-ii/native-run-ekran`. Cały przydział mieści się w `native-run/ekran/`.

## Próba

Z katalogu repozytorium uruchom `python -m http.server 8321 --bind 127.0.0.1` i otwórz http://127.0.0.1:8321/native-run/ekran/. Alternatywnie w katalogu ekranu wykonaj `python pakuj.py /tmp/BiegaMy.html`. Plik zawiera fotografię toru i font Barlow z One. Wersja lokalna wymaga przeglądarki z obsługą skryptów. Do prób powrotu użyj HTTP i tego samego profilu.

Start planu wymaga jednego dotknięcia, spacer dwóch. „Lab · kolejna próbka” przesuwa pokaz o jeden stan. W menu „Dane laboratoryjne” można wybrać awarię lub przeskoczyć do mety. Po ukończeniu planu sesja nadal trwa. Pauza, Zakończ i osobne potwierdzenie prowadzą do wyniku. Blokada wymaga dwóch działań przy odblokowaniu. Akcent pomarańczowy wskazuje aktualny etap i główne działanie. Światło słoneczne ma osobny motyw z czarnymi konturami.

Wszystkie liczby, trasa, głos, odczyt urządzeń, ocena i stany zapisu są laboratoryjne. Brak uprawnień, mikrofonu, ruchu sieciowego do One i trwałego dziennika. Notatka i samopoczucie obowiązują do końca próby. Tylko indeksy próby, ustawienie prowadzenia i stan atrapy są pamiętane w pamięci przeglądarki. Jedna karta, jeden profil laboratoryjny. Nie wpisuj danych osobistych. Pobranie SVG tworzy rzeczywisty plik bez trasy. Nie publikuje go. Konflikt pokazuje decyzję, bez zmiany danych.

## Mapa przejść

```mermaid
flowchart TD
 S[Start · wybór aktywności] --> T[Tempo]
 T <--> D[Dane]
 T <--> M[Mapa syntetyczna]
 T --> L[Blokada] --> U{Odblokować?}
 U -->|tak| T
 U -->|nie| L
 T --> W[Wiesław · komunikat i symulacja głosu] --> T
 T --> P[Pauza] -->|Wznów| T
 P -->|Tekst próbny| W2[Wiesław] --> P
 P --> F{Zakończyć?}
 F -->|wróć| P
 F -->|potwierdź| R[Wynik lokalny]
 P --> X{Odrzucić?}
 X -->|nie| P
 X -->|tak| S
 T --> A[Awaria procesu] --> P
 R <--> B[Analiza i międzyczasy]
 R <--> K[Prywatna karta SVG]
 R --> C{Zgoda na wysłanie?}
 C --> R
 R -->|Gotowe| S
```

Dane i mapa mają te same działania co tempo. Wznowienie wraca do tempa. Zamknięcie widoku i powrót odczytuje stan atrapy, w tym blokadę. Awaria procesu to oddzielny scenariusz z jawną luką. Brak GPS ukrywa bieżące tempo. Po odzyskaniu sygnału w przykładzie po starcie 100 m jest oszacowane, z ostrzeżeniem o możliwym zaniżeniu.

## Punkty odniesienia

- Pierwsze BiegaMy w `kalendarz.html` używa typu treningu, tempa docelowego i edytora etapów. Tutaj cel jest przy aktualnym tempie, a cały plan pod skrótem rozgrzewki.
- One w `one/koordynacja/PODSTAWY.md` i `one/design3/README.md` stawia na dzisiejszy trening widoczny od razu. Przeniesione są tor, krój cyfr i paleta. Własny ekran działa bez panelu.
- Czesław Next `1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c`, `czeslaw-next/GLOS.md` i `run/bieg.mjs` dają wzorzec napisów i przerwania. Zgodnie z native-run-v1 pomiar należy do usługi. Koniec planu pozostawia decyzję człowiekowi.
- [Strava](https://support.strava.com/en-us/articles/15402137-how-do-i-record-an-activity-on-strava) rozdziela statystyki i mapę. Tutaj wybór jest podpisany i dostępny bez gestu.
- [Garmin Connect](https://apps.apple.com/us/app/garmin-connect/id583446403) opisuje planowanie treningów i przegląd wyników. W próbie można sprawdzić wykonanie kolejnych odcinków po treningu.
- [Nike Run Club](https://www.nike.com/nrc-app) opisuje prowadzone biegi. Wybór prowadzenia jest pamiętany i nie wymaga konfiguracji przed każdym startem.
- [adidas Running](https://apps.apple.com/us/app/adidas-running-run-tracker/id336599882) uwzględnia spacery i wiele dyscyplin. Spacer ma własny start i wynik w minutach.
- Porównanie opiera się na kodzie i publicznych opisach. Bez badań konkurencyjnych aplikacji na urządzeniach.

## Weryfikacja

W katalogu ekranu uruchom `node --test plan.test.mjs ../kontrakt/kontrakt.test.mjs`. Test planu wymaga nowego pliku most-lab.js i odrzuca m.in. szóstą przerwę. Testy przeglądarkowe wymagają lokalnego serwera, Python Playwright, Chromium i axe-core. Ustaw AXE na ścieżkę do axe.min.js, CHROMIUM na plik Chromium i OUT na katalog wyników. Uruchom `python proby.py`, następnie `python nagranie.py` z FFmpeg Playwright. Nagrania są bez dźwięku. Kółko pokazuje miejsce dotknięcia.

Macierz obejmuje siedem ekranów w trzech motywach i siedmiu szerokościach. Sprawdza szerokość dokumentu, rozmiary przycisków głównego widoku, dolną krawędź pauzy i wysokość pięciu widoków. Dłuższy wynik i analiza mogą się przewijać. Axe działa dla 390 px i osobno w dialogach. Sprawdzenie 200% dotyczy szerokości ekranu tempa. Testy klawiatury obejmują Enter, spację, Escape i powrót fokusu. To automatyzacja w Chromium. Do sprawdzenia na urządzeniu pozostają TalkBack, słońce, dłonie w rękawiczkach, wygaszenie, ubicie procesu, GPS i bateria.

## The Mother Test · kartka uczestnika

1. Masz dziś ochotę na spacer. Wyjdź na 22 minuty i sprawdź swój wynik.
2. Jutro czeka Cię plan Filipa. Ile razy pobiegniesz szybko i co zrobisz po ostatnim odcinku?
3. Pokaż, jak zabezpieczysz telefon w kieszeni. Zatrzymaj się na światłach i rusz dalej.
4. Powiedz, co teraz robisz i co będzie za chwilę. Sprawdź, jak reagować na utratę sygnału.
5. Telefon wyłączył się w czasie biegu. Zachowaj dotychczasowy wysiłek.
6. Zapisz wrażenia tylko dla siebie. Przygotuj wynik dla znajomej bez pokazywania trasy.

Prowadzący zmienia wyłącznie próbki laboratoryjne i wyzwala awarie. Bez podpowiadania nazw kontrolek. Mierzy czas do pierwszego działania, pomyłki, prośby o pomoc i samodzielny powrót. Utrata wyniku albo ujawnienie trasy przerywa próbę. Test z człowiekiem czeka na realizację.

## Integracja

Pliki index.html, run.css, run.js i most-lab.js tworzą izolowany dokument. CSS ma zakres całego tego dokumentu. Nie włączać go do globalnych stylów panelu. Widoki start, live, report, route, card i modal są punktami podziału. Atrapa odpowiada na podzbiór most-1 potrzebny do tej ścieżki. Pole lab i przełączniki próbek istnieją wyłącznie w demonstracji. Szczegóły w PROPOZYCJE.md. Wycofanie przez revert pojedynczego commitu NR-03. Włączenie należy do Klaudiusza I, niezależny odbiór do Astry IV.
