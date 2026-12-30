# Odbiór Alive II

**Decyzja warunkowa.** Widok gotowy do połączenia. Potwierdzono poprawkę na 43db1d1b, bez potwierdzenia pełnej dostawy ONE BUTTON III i sprzętu docelowego. Szczegóły kontraktu i SHA w README.md.

| Próba | Wynik | Dowód w pakiecie |
|---|---|---|
| RC22 • przerwanie podczas odczytu | 37a9e981 spóźnione wywołania 4/4. Po 43db1d1b 0/4. Brak starej treści w kolejnej turze po cofnięciu zgody, zapomnieniu, STOP i przerwaniu | rc22-http.json, after.json |
| Kolejność zdarzeń | 10/10 w dwóch fazach. Nie sumować z wynikiem całego RC22 | rc22-check.txt, race.json |
| Zestaw Wicedyrektora | 30/36 wobec bazowych 26/36. Pozostały trzy utracone imiona po dygresjach, utrata imienia gitary przy korekcie, wyparcie jazzu przez film i brak personalizacji po restarcie | race.json, styl.json |
| Pokój, sterownik i czytnik | 57/57 istniejących testów | core.txt |
| Chromium • 360 × 800 i 1366 × 584 | 56/56 sprawdzeń bez przewijania w bok i z widocznym STOP, w tym 200% tekstu. 24 próby Lite bez aktywnych animacji | results.txt |
| Lite • spowolnienie CPU ×4 | 10/10 pomiarów, cisza, diagnostyka, decyzja i usunięcie rozmowy, STOP. Zero animacji. Dwie pojedyncze odpowiedzi lokalne po 30 i 22 ms w ostatniej serii. To nie benchmark sprzętu | accept.txt |
| Bezpieczeństwo widoku | 4/4 prób opóźnionego transportu. Treść po STOP, przerwaniu lub zamknięciu pamięci nie wraca. Alarm po STOP pozostaje widoczny | late.txt, late-alarm.png |
| Klawiatura i alarm | 4/4 prób STOP, alarm po F5, wycofanie i potwierdzenie, STOP w pamięci | stop.txt, integration.txt |
| axe | Cztery skany bez wykrytych naruszeń, telefon na starcie i w pamięci w dwóch wariantach. To nie pełny audyt | results.txt |

Wszystkie próby wykonano na syntetycznych profilach. Bez zgody na model zewnętrzny, bez rzeczywistego mikrofonu i lektora, bez opłat. Spowolnienie CPU w Chromium na Linux nie odwzorowuje w pełni Windows ani Samsunga M12. Nie potwierdzono zatrzymania rejestracji treningu na urządzeniu.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
