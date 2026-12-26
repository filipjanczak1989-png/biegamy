# Raport odbioru • Signature Experience

## Pokrycie i ograniczenia

Chromium 156.0.8078.79, Playwright, Europe/Warsaw. 147 wejść i wariantów ról One oraz osobno D0 z Centrum II. Poprzednia wersja w galerii jest wspólnym wydaniem sprzed zmian Signature. D0 porównuje osobną bazę launchera. PARYTET.md łączy klucze z kadrami. Galeria zawiera 444 obrazy porównawcze, 78 ujęć telefonu i cztery ujęcia interakcji. Dołączono cztery PNG wyeksportowane przez aplikację i 47-sekundowy zapis sesji Chromium, 1366 × 850, H.264, bez dźwięku. W filmie ograniczono długość nieruchomych przerw. Nie jest on pomiarem czasu reakcji.

Osiem szerokości w dwóch motywach daje 2368 pomiarów szerokości głównego dokumentu. W ostatnich odczytach nie było przekroczeń powyżej jednego piksela. Osobno sprawdzono szerokość otwartego dialogu eksportu oraz propagację motywu do ramek World i kalendarza na 390 i 1440 px. Szerokie tabele mogą przewijać się lokalnie. P18 przechwycono z niedostępnym żądaniem /wydanie. Kadry mierzą widoczny obszar. To nie jest inwentaryzacja wszystkich dynamicznych stanów danych, błędów, edytorów ani ukrytych przycisków.

axe-core 4.14.1 z tagami wcag2a, wcag2aa, wcag21aa, wcag22aa na 39 reprezentatywnych ekranach po dwa motywy w szerokości 1440. Po korekcie kontrastu pól Centrum II w ostatnich odczytach nie było zgłoszeń. Nie oceniono ręcznie pełnej zgodności WCAG, czytników ekranu, prywatnego wnętrza każdej ramki ani działania z fizycznymi urządzeniami. Pomiar etapowy z powtórkami dla zmienionych widoków, bez pełnego powtórzenia na końcowym SHA.

## Sprawdzone interakcje

- Wejście do rozmowy z galerii ról Studio OS dla zawodnika, trenera, recepcji i właściciela. Odprawa i widok treningu. Pytanie z analizy, odpowiedź z danych dziennika i wykres z klawiaturą.
- Prośba o cel 40 km, podgląd, odrzucenie i brak oczekującej propozycji. W interfejsie nie zatwierdzano zapisu celu. Zatwierdzanie, wycofanie zgody i izolacja w testach logiki.
- Raporty miesiąca, roku i sezonu, także dla przedziału od 1 października. Sam dzień bez aktywności nie tworzy grafiki wyników. Ważne odznaki, zmiana wyróżnionej pozycji i dwa dostępne rekordy w danych próbnych.
- W dzienniku ustawienia grafiki początkowo bez zaznaczonych pól. Po wyborze dystansu i czasu pobrano pliki o rozmiarach 1080 × 1920, 1080 × 1350, 1200 × 630, 1080 × 1080. Escape zamyka okno. Wysyłka do serwisów społecznościowych nie jest częścią eksportu. Użytkownik może rozpoznać kategorię na karcie nawet bez liczb.
- Centrum II uruchomiono na jego serwerze Node z osobnymi pakietami testowymi w Linux. Bez uruchamiania natywnych programów Windows, synchronizacji wydań i podłączania sprzętu.

Nie potwierdzono każdego wariantu godziny, startu, dnia po rekordzie, pełnego zestawu odznak, puenty ani wyniku World w żywej sesji. Badanie nie obejmowało zewnętrznej rejestracji, kodów, pełnego audytu treści prawnych, operacji finansowych i usuwania kont. Szczegóły blokad w INTEGRACJA.md.

## Wydajność

Mediany z trzech świeżych kontekstów Chromium na 1440 × 900. Czas load i pierwszego renderowania treści FCP w ms. Transfer z Performance API w KiB wraz z dokumentem i zasobami zarejestrowanymi 480 ms po wejściu i gotowości fontów.

| Widok | load | FCP | KiB | Liczba zasobów |
|---|---:|---:|---:|---:|
| Start | 145 | 416 | 518 | 14 |
| Logowanie | 255 | 248 | 562 | 17 |
| Zawodnik | 249 | 260 | 3796 | 70 |
| Trener | 239 | 228 | 3687 | 56 |
| Właściciel | 240 | 236 | 3644 | 38 |

Próba na loopback bez emulacji sieci komórkowej. Obciążenie hosta i pamięć podręczna zmieniały wyniki. Pomiar nie ustala wydajności na telefonie ani pełnego czasu gotowości. Transfer panelu przekracza 3,5 MiB. Priorytety optymalizacji to ładowanie zdjęć poniżej pierwszego ekranu i lżejszy odczyt odprawy.

## Regresja

Pierwszy zestaw 182/182. Po korektach etykiet, World i wykresu drugi zestaw 29/29. Zestawy częściowo wspólne. Odtworzenie z katalogu repozytorium w Bash

```sh
node --test --test-concurrency=2 one/{publiczne,pulpit,forma-analiza,coach-pro,coach,tydzien,rc3-plan-tygodnia,beta-plan-wykonanie,convergence-aplikacja,czeslaw*,moduly,heritage-medale,odznaki,profil-porownanie,wyniki-world,glos,kalendarz-osoby,studio-os-centrum}.test.mjs
node --test --test-concurrency=2 one/{signature4,moduly,publiczne,wyniki-world,czeslaw-kontrakty,convergence-aplikacja}.test.mjs
```
