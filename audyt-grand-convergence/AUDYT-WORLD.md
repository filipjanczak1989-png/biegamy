# World, Heritage i Miasto Dobra • kontrola integracyjna autorki

11ab4418bb6c7429456e1543bd84a3d40f18633d. Poniższe wyniki dotyczą częściowo własnego kodu. Przed Betą druga osoba powinna odtworzyć przejście gry, separację odznak i sum, prywatność ulicy, przerwy dostępu, odtworzenie i test na GPU.

## Chromium

Rower z symulatora, 85 obr./min, Potato, zmiana kamery, 960 × 840 CSS, ANGLE SwiftShader. Pomiary rzeczywiste w czasie równoległej regresji i prób mutacyjnych na 4 vCPU. Nie jest to pomiar wydajności samej grafiki. Skrypt nie usuwa pauz z czasu, ręczne wznowienia symuluje kliknięciem. Poziom ustawiony przez menu. Zmiany bufora w logach. Bez sprzętu i sprzętowego GPU.

| Próba | Czas ostatniej próbki | Dystans | Wynik |
|---|---:|---:|---|
| Filip, logs/world | 285,17 s | 1729 m | Utrata ramki podczas prac w innym kontekście. 9 wznowień. Nieukończona. |
| Ania, logs/jazda | 902,02 s | 4904 m | Polska, Iten, góry, wybrzeże, miasto, stadion, Polska. Zakończenie przyciskiem Stop. 35 wznowień. |
| Bieg Filip, logs/rola | krótka kontrola | 21 → 54 m | Druga sesja przeszła w trenera, gra działała. Stop i powrót na dzień. Pierwszej utraty ramki nie przypisuję zmianie roli. |

W drugiej próbie mediana HUD 8 FPS, zakres 3–18. Wszystkie 106 odczytów liczbowych poniżej 30. Pozostałe 35 z 141 próbek nie zawierało liczby. Zarejestrowano 12 714 odstępów requestAnimationFrame, mediana 49,9 ms, p95 216,7 ms, maksymalnie 1866,7 ms, 39 powyżej 500 ms. Są to odstępy wywołań przeglądarki także podczas pauz, a nie czas pracy GPU. 34 próbki ze stanem klatka, 35 kliknięć wznowienia, bo stan sprawdzano także po odczycie próbki. Sterta JS 14,47–30,07 MiB, na końcu 23,76 MiB. Minimum MemAvailable hosta 28,04 GiB. Bez pomiaru VRAM. Czas sesji obejmuje postoje. Nie ukończono pełnych 8 km. Powtórzenie sześciu sektorów nie zwiększa unikalnych 4,8 km.

## Jedna tożsamość i licznik

Własna próba suma.mjs używa testowego serwera One i kont Genesis. 4 + 5 + 6 km. Po dwóch osobach suma niewidoczna, po trzech 15 km. Dwukrotny zapis tego samego ducha roweru nie zmienił ani sumy, ani całego widoku sport z historią, spełnionymi odznakami i sezonem. Po restarcie pozostał ślad, po cofnięciu udziału suma zniknęła, po powrocie znowu 15 km. Jest to próba zapisu Atlasu, nie pełen wyścig. Sam przejazd nie dowodzi ukończenia i zapisu wyniku. Nie zweryfikowano wszystkich poziomów XP, progów wizualnych rozwoju, wszystkich medali ani pracy głosowej w czasie jazdy. Interfejs Miasta pokazuje 1196,6 km / 1600 km i siedem osób na danych przykładowych.

Dowody w logs/suma, logs/rola, logs/world, logs/jazda, img i stats.py. Pierwsza próba zgłasza timeout Playwright. Druga potwierdza dostępność obrazu, lecz płynność pod obciążeniem blokuje pozytywny odbiór tego profilu.

### Dodatkowy przejazd • logs/solo i img-solo

Po zakończeniu mutacji, przy równoległej pracy innej bramki, 906,23 s rzeczywistego czasu Chromium na SwiftShader. Sześć środowisk, następnie znowu Polska i Iten. 5842 m. Z 156 odczytów HUD mediana 23 FPS, 124 poniżej 30. Dwa wznowienia po pauzie klatki. 18837 odstępów rAF, mediana 33,4 ms, p95 116,6 ms, maks. 1099,9 ms, osiem ponad 500 ms. rAF nie jest licznikiem pauz silnika. JS 15,41–33,77 MiB, na końcu 21,41 MiB. Minimalna dostępna pamięć hosta 28,9 GiB. Bez dowodu płynności GPU lub wielogodzinnej stabilności.
