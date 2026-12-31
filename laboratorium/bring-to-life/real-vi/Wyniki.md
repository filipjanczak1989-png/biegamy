# Alive VI · odbiór integracji symulatora
Wynik pozytywny w Chromium na Linux. **Windows x64, fizyczny mikrofon, głośniki i telefon pozostają poza tym wynikiem.** Testowano serwer z katalogu pakietu na Linux z Node 24.12.0. Nie uruchamiano Haiku ani systemowego lektora.

| Próba | Obserwacja |
|---|---|
| 1366 × 584 | Porozmawiaj → słuchanie → żart → uśmiech → przerwanie. |
| 360 × 800 Lite | Paulina, tempo 1,1×, tekst z odczytem. 18,5 km, 3 biegi syntetyczne. Źródło Sports Brain II Cloud II, 0 USD. 12/12 prób mostu w oryginalnym repozytorium. |
| Przerwania | Pięć kolejnych przerwań odczytu, STOP podczas odpowiedzi i z pamięci. Sygnał ruchu ust znika. Bez potwierdzenia zatrzymania na urządzeniu. |
| Awaria i brak sieci | Błąd atrapy pozostawia odpowiedź. Chromium offline w trakcie odczytu usuwa sygnał mowy i blokuje wysłanie. Po powrocie brak samoczynnego odczytu, następne pytanie działa. |
| Cisza | Zegar przyspieszony o 10 s, następnie 55 s i 1800 s. Czekanie, wstrzymanie, nadal wstrzymane. To zachowanie interfejsu, bez pomiaru czasu wygaśnięcia po stronie serwera. |
| Pamięć | Odrębne zgody, zapis i edycja, usunięcie rozmowy, kosz, przywrócenie wpisu, separacja Kasia/Filip, alarm po przeładowaniu. |
| Dostępność | 360 px, tekst 200% przez główny rozmiar fontu i zmniejszony ruch w stanie wstrzymanym. Tryb statyczny, bez poziomego przepełnienia, STOP w wysokości ekranu. Nie jest to pełny audyt WCAG. |

## Długa rozmowa
Jedna seria 500 naprzemiennych pytań o dziś i jutro przesłanych formularzem w trybie tekstowym. Lite, 360 px, CDP CPU ×4, limit old space V8 96 MiB. Próba sprawdzała pojawienie się nowej pary i zakończenie oczekiwania, bez oceny jakości 500 odpowiedzi. Stosowano oczyszczenie sterty przed odczytem.

| Tura | Pary w widoku | Sterta JS MiB | Nasłuchy JS |
|---:|---:|---:|---:|
|1|1|2,21|69|
|100|30|2,34|69|
|250|30|2,36|69|
|500|30|2,43|69|

Po STOP historia widoku pusta. Zmiana +0,09 MiB od 100 do 500 nie jest pomiarem pamięci całego procesu ani dowodem braku wycieków.

W trakcie przygotowania poprawiono powiązanie funkcji przeglądarki w atrapie po błędzie Illegal invocation. Próbę pamięci skorygowano, bo tryb pisania celowo ukrywa przycisk rozmowy. W próbie sportowej limit 6,5 s był krótszy niż cała symulowana wypowiedź. Końcowa próba z limitem 25 s czeka na zakończenie odczytu. Logi obok dotyczą wersji końcowej.

139 plików core porównano bajtowo z checkoutem 3279b02d. SHA-256 portrait.svg zgodne z pakietem Alive V `94262872f1f8c9b7f8628ba207f9c7dffd2a9ddeb3054215aaae7252c647a53d`. Node Windows PE32+ x86-64 `2ffe3acc0458fdde999f50d11809bbe7c9b7ef204dcf17094e325d26ace101d8`. Galeria.html działa offline. Sprawdzono dekodowanie 20 obrazów i przejście przyciskiem „Dalej”.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
