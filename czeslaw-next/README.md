# Czesław Next 1.0 | dwa stanowiska testowe

[Audyt](AUDYT.md) · [Plan architektury](ARCHITEKTURA.md) · [Wyniki mutacji](WERYFIKACJA.md)

W katalogu głównym osobnego worktree użyj wolnego portu bez wcześniejszego service workera BiegaMy. Przykład dla lokalnej maszyny z Pythonem i Node 24.

```sh
node --test --test-concurrency=1 "tests/czeslaw-next*.test.js"
node --test --test-concurrency=1 "tests/*czeslaw*.test.js" "tests/blizna-634*.test.js"
python -m http.server 8080 --bind 127.0.0.1
```

## Run

Otwórz http://127.0.0.1:8080/czeslaw-next/run/index.html i poczekaj na gotowość offline. Wybierz plan, uruchom bieg i zmień prędkość symulacji. Porównaj tempo bieżące, wygładzone i średnie. Wyłącz GPS oraz puls na ponad 15 sekund symulacji. Po powrocie sygnału nie powinien powstać odcinek łączący brzegi luki. Wprowadź skok pozycji. Sprawdź odcinki, okrążenie, pauzę i zakończenie.

W trakcie kolejnego biegu zatrzymaj serwer, odśwież ten sam adres i przywróć sesję. Powinna czekać na wznowienie. Zapis obejmuje tylko sztuczny stan bez współrzędnych. Po Stop kopia sesji powinna zniknąć. Pamięć offline wymaga pierwszego udanego pobrania na localhost lub 127.0.0.1. Testy Node symulują obsługę pamięci podręcznej. Nie używamy urządzeń, GPS telefonu, BLE, konta ani synchronizacji.

## Vision

Otwórz http://127.0.0.1:8080/czeslaw-next/vision/index.html?diag=1 i sprawdź odmowę dostępu, a następnie zgodę. Podgląd powinien działać również podczas pobierania modelu. Po zmianie kamery ponownie włącz obraz. Sprawdź odbicie, nakładkę, kalibrację, zakrycie kończyn, wyjście z kadru, zmianę ćwiczenia, Stop w czasie ładowania i schowanie karty. Po zakończeniu wszystkie ścieżki powinny być zatrzymane.

Przeglądarka pobiera TensorFlow.js 4.22.0, bibliotekę pose-detection 2.1.3, pliki WASM oraz MoveNet SinglePose Lightning v4. Dozwolone zewnętrzne hosty to cdn.jsdelivr.net, tfhub.dev, www.kaggle.com i storage.googleapis.com. Przetwarzanie obrazu odbywa się lokalnie, bez nagrywania i wysyłania klatek lub punktów. Przed produkcją zweryfikować integralność i przenieść zależności na kontrolowany hosting. Nie zakładać działania Vision bez sieci.

Przy szarym podglądzie sprawdź fizyczną osłonę i tryb prywatności sprzętu, uprawnienie systemowe i podgląd systemowy. Porównaj rozdzielczość i postęp czasu wideo w diagnostyce z rzeczywistym obrazem. Również sterownik może dostarczać zastępcze klatki. Sam błąd WebGL nie wyjaśnia ikony kłódki. Nie ustalono przyczyny na zgłoszonym komputerze.

Powtórz próbę z wyłączonym WebGL, a potem z dodatkowo zablokowanymi plikami WASM. Zanotuj backend, FPS, czas analizy i liczbę pewnych punktów. Limity wynoszą 15 FPS dla WebGL i WASM oraz 5 FPS dla CPU w osobnym wątku. To limity, nie osiągnięte wyniki. Zbyt wolny komputer może stale wracać do kalibracji.

### Warunki pomiaru

Jedna osoba, nieruchoma kamera 640 × 480. Jakość oznacza odsetek spośród 17 punktów mieszczących się w kadrze z wynikiem co najmniej 0,55. Nie jest oceną poprawności ćwiczenia. Wymagany widoczny bark, biodro, kolano i kostka po tej samej stronie. Długość tułowia T od barku do biodra co najmniej 32 px, podudzie co najmniej 12 px. Cztery stabilne próbki z przesunięciem biodra do 0,1 T. Brak wymaganych punktów, zmiana mierzonego boku lub luka ponad 750 ms przerywa ciągłość. Nowe ruchy powtórzeniowe wymagają pozycji wyjściowej, dwóch kolejnych próbek ruchu i powrotu.

| Ćwiczenie | Ustawienie | Co jest mierzone i kiedy wynik traci sens |
|---|---|---|
| Przysiad | Bokiem do głębokości, przodem do kolan, widoczny nos | Kąt kolana od 165° przez 145° do 105° i powrót. Bez obu nóg nie porównujemy rozstawu kolan. |
| Deska | Bokiem, widoczny nos | Czas przy wyprostowanym kolanie od 150° i odchyleniu biodra do 8% długości bark do kostki. Skrót perspektywy zniekształca linię. |
| Wykroki | Ukośnie, obie nogi | Rozstaw kostek ponad 0,65 T. Kolano od 150° do 108°. Strona bardziej zgięta przy różnicy ponad 8°. |
| Deska boczna | Klatką do kamery, oba boki | Barki jeden nad drugim z różnicą wysokości ponad 0,25 T. Czas przy kącie biodra od 160° i kolana od 150°. |
| Wspięcia | Przodem, obie stopy płasko przy kalibracji | Wzrost średniej wysokości kostek od 0,08 do 0,30 T, powrót poniżej 0,035 T. Brak punktu pięty. Podskok może dać fałszywy wynik. |
| Stanie na jednej nodze | Przodem, obie nogi | Czas przy różnicy wysokości kostek ponad 0,22 T i kolanie podporowym od 150°. Nie potwierdza kontaktu z podłożem. |
| Most biodrowy | Bokiem, biodra na dole | Biodro od najwyżej 140° do co najmniej 160°, kolano poniżej 145°. Wymagana widoczna kostka poniżej kolana. |
| Bird dog | Ukośnie, klęk podparty | Jedna przeciwna para wyciągnięta poziomo w przeciwnych kierunkach, łokieć ponad 140°, kolano ponad 145°. Wymagane obie ręce i nogi. |
| Dead bug | Ukośnie, na plecach | Jak wyżej, powrót z dłońmi i kolanami powyżej tułowia. Nakładanie się kończyn utrudnia rozróżnienie stron. |
| Pompki | Bokiem, dłoń poniżej barku | Łokieć od 155° do 105°, linia ciała ponad 145°. Utrata nadgarstka przerywa pomiar. |
| Mountain climbers | Ukośnie, obie nogi | Jedno biodro poniżej 95°, drugie ponad 140°. Powrót obu ponad 140° przed następnym ruchem. Szybka zmiana może zostać pominięta. |

Progi są hipotezami dla rzutu 2D. Przed użyciem porównać dla każdej pozycji serię poprawną, skróconą, zasłoniętą i lustrzaną z oceną trenera. Zanotować pominięcia i fałszywe zaliczenia bez zapisu obrazu. Wyniki nie służą diagnozie ani potwierdzaniu bezpieczeństwa ruchu.
