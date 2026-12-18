# Czesław Next 1.0 | audyt i granice

Baza f475b1fe. Klient bez bundlera. Oddzielny katalog chroni przed kolizją z równoległymi pracami na stanowisku. Nie zmieniamy logowania, istniejącego klienta Supabase, planów, zgód, głównego SW, CI ani produkcji. Brak AGENTS.md w bazie. Obowiązują CLAUDE.md, .githooks, bramki CI, testy blizn i osobny test generatora. Migracji nie stosuje się automatycznie.

## Stan źródeł

Sprawdzone przez historię main, porównanie referencji, testy i odczyt implementacji. Obecność w Git nie potwierdza stanu wdrożenia.

| Zakres | Stan i decyzje |
|---|---|
| 612, 612b, 614, 615, 616 | W historii main. Zachowujemy SVG, gotowe kwestie i dopasowanie, mowę lokalną, kontrakty funkcji rozmowy i głosu. |
| 618, 619, 620, 629, 630 | W historii main. Priorytet zagrożenia, bez biografii. Nie zmieniamy limitów, roli testera ani zgłoszeń. |
| 622, 622b | W main. Jedno źródło katalogu, stron, nazw, dawki i mediów. |
| 624, 624b, 634, 635 | W main. Funkcja serwerowa weryfikuje tożsamość i zgody. Zachować jej autoryzację, w tym odmowę przy błędzie. Nie udostępniać danych klienta na podstawie samego imienia. |
| 625a do 625d, 626a | W historii main. Pomiar do początku wypowiedzi, strumień pierwszego zdania, obsługa utraty sieci. 626b pozostaje projektem, bez potwierdzenia implementacji. |
| 636 d684d3e2, 639 ab8d9ade, 640 24434859, 641 9eddb757 | Osobne gałęzie. Weekend obejmuje wyłącznie kontynuację 636 w osobnym katalogu oraz odrębny symulator Run. 639, 640 i 641 nie są kopiowane ani zmieniane. |
| 637 | Lokalna referencja wskazywała bazę. Nie włączamy cudzych zmian z roboczego katalogu. |

Weryfikacja bazowa Node 24 obejmowała 265 testów Czesława i zgód. W publicznym drzewie biegamy-assets było 1603 wpisów, w tym exercise-przysiad.webp. Nie kopiowano prywatnych raportów ani rozmów.

## Ścieżki audytu i ograniczenia

- Przeczytano CLAUDE.md, sprawdzono haki i definicje CI. Faktyczną ścieżkę publikacji opisuje .github/workflows/deploy.yml. Automatyczny start jest na main. Osobno są testy, generator, bramki oraz procedura wycofania. Push gałęzi roboczej nie jest zgodą na publikację.
- Git udostępnił 23 zdalne gałęzie Czesława. Po odświeżeniu referencji 19 końcówek było przodkami origin/main, pozostałe cztery wskazano wyżej. Lokalne i zdalne końcówki części dawnych gałęzi mają różne identyfikatory. Za źródło oceny przyjęto historię zdalną. Zgody 634 sprawdzono po d5a68823, a politykę 635 po 4a474397.
- Źródła w repozytorium obejmują czeslaw-demo.html, js/czeslaw-*, js/cwiczenia-nazwy.mjs, js/zgoda-analizy.mjs, funkcje i części wspólne Supabase, testy blizn, zestaw wzorcowy i skrypty narzędziowe. Dane w supabase/schema są migawkami. Nie sprawdzano prywatnej bazy, dzienników kosztów, wdrożonych funkcji ani kluczy.
- Lokalne materiały projektu przejrzano selektywnie pod kątem decyzji, istniejących prac i kolizji. Nie potwierdzono kompletności archiwum. Nie odnaleziono osobnej, wdrożonej 626b. Brak podstaw, by włączać szkic wiedzy lub zmieniać inne stanowisko.
- Weryfikacja regresji dotyczy obszaru Czesława i zgód. Pełny zestaw aplikacji oraz generator są osobnymi bramkami, które muszą pozostać aktywne. Dawnych testów i narzędzi nie edytowano.

## Najważniejsze ustalenia

1. Głos i rozmowa mają już mechanizmy lokalne, limitowe, strumieniowe i awaryjne. Przed rozbudową trzeba porównać zachowanie z istniejącymi testami 612 do 620 i 625a do 625d. Połączenie różnych strumieni wymaga unieważniania spóźnionych odpowiedzi.
2. Trenowanie według czasu może działać bez kamery. Nie każda pozycja z katalogu ma wystarczająco jednoznaczny obraz 2D. Wspięcia są przybliżeniem na podstawie kostek, a warianty deski i podporów wymagają kontroli widoku.
3. Na słabszym urządzeniu samo ograniczenie liczby klatek nie zapobiega zablokowaniu głównego wątku przy jednej kosztownej analizie CPU. Zachowano osobny wątek z 636. Stan kamery, gotowość modelu i jakość detekcji są rozłączne.
4. Stanowisko współdzielone nie może przywracać prywatnych wyników na podstawie ostatniego imienia. Raporty wymagają weryfikacji sesji, uprawnień i obu zgód po stronie serwera. Dostęp testera nie oznacza uprawnień trenera.
5. Lokalny symulator jest źródłem danych sztucznych. Nie może zapisywać wyników jako prawdziwych treningów. Odrębny zakres pamięci offline wyklucza przechwytywanie ruchu reszty aplikacji.

## Planowane granice integracji

Sterowanie sesją, czas, pozycja ciała, obliczenia oraz priorytety są deterministyczne. Odpowiedź dostawcy ma wyłącznie kanał tekstowy. Obraz, punkty sylwetki, współrzędne GPS i historia rozmowy nie trafiają do synchronizacji. Profil lokalny wymaga osobnego wyboru zapisu. Na wspólnym stanowisku pamięć sesji jest ulotna. Prywatne raporty pozostają w zweryfikowanym kontekście konta.

Docelowy projekt, poza zakresem weekendu. Urządzenie fizyczne wymaga osobnego sterownika z własnymi ogranicznikami i wyłącznikiem awaryjnym. Interfejs przeglądarkowy nie jest wyłącznikiem bezpieczeństwa. Urządzenie odbiera tylko dopuszczone gesty. Analiza obrazu 2D nie diagnozuje stanu zdrowia.

## Decyzje techniczne

- Lokalna synteza systemowa i polskie napisy są podstawą. Rozpoznawanie lokalne wymaga obsługi processLocally i pakietu języka. Nie przełączamy mikrofonu po cichu na usługę sieciową. Piper ma polskie głosy, przed dystrybucją trzeba ocenić licencję konkretnego modelu i silnika oraz pamięć na docelowym sprzęcie. Brak dołączonych wag głosu.
- W przyszłości Android może otrzymać lokalny interfejs ze wspólną logiką i natywną usługę lokalizacyjną. Do porównania są Capacitor z natywną wtyczką oraz mała aplikacja Kotlin z WebViewAssetLoader. Lokalnie wykryto JDK, Gradle i SDK 36. Nie budowano aplikacji Android. Bezpośrednia obsługa uprawnień, lokalizacji i BLE w serwisie, bez polegania na timerach strony w tle.
- Supabase wymaga sesji i polityk dostępu. Wyłącznie lokalne testy kontraktów. Istniejące funkcje serwerowe pozostają źródłem decyzji o dostępie. Nie stosować kluczy serwerowych w kliencie.

Źródła techniczne obejmują [lokalne zasoby Androida](https://developer.android.com/reference/androidx/webkit/WebViewAssetLoader), [Android](https://developer.android.com/develop/sensors-and-location/location/permissions), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [rozpoznawanie](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition), [katalog głosów](https://github.com/rhasspy/piper/blob/master/src/python_run/piper/voices.json).
