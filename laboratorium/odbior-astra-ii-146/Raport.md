# Odbiór wizualny One 1.4.6 · sekwencja 23
**Wstrzymuję akceptację widoku alarmu.** Dwa problemy z dostępem do pomocy. W sprawdzonych ścieżkach blokada przetrwała odświeżenie i rezygnację. Nie wykazałam wznowienia treningu w trakcie blokady.

Produkt wydanie/one-1.4.6 db5785954e252a2d7feb81374f271eba37c54613. Instrukcja i spis na 0e238c274fb0aeb5de69ba3fc8b09de04668524f. Punkt odniesienia Wicedyrektora dbecb9a3259edb95dc622fa1bd61ac51830f97d3. Niezależne próby interfejsu w Chromium Linux z syntetycznymi kontami, lokalnym serwerem i symulatorem Intervals. Bez modyfikacji śledzonych plików wydania. Galeria.html działa offline, kliknięcie zdjęcia pokazuje oryginalny rozmiar. Numery poniżej odpowiadają galerii.

## Priorytety dla integratora
1. **P1 · 6.** Po alarmie i odświeżeniu na 360 × 800 zwiększ rozmiar tekstu na elemencie głównym do 200%. Skrót „Zadzwoń · 112” zajmuje y=772–846, środek nie trafia w link. Potrzebne przewijanie. Umieścić pomoc przed opisem oraz poza obszarem pola rozmowy. Wymagać dostępnego całego celu dotykowego na pierwszym ekranie. Przy 100% po F5 i powrocie y=426–477, test trafienia dodatni. Przy 1366 × 584 działa także z tekstem 200%.
2. **P1 · 9–10.** Otwórz wyjaśnianie, przejdź do „Tak, potwierdzam”. Link tel:112 znika z widoku mimo aktywnej ochrony. Po „Wróć” i „Jeszcze nie” wraca wraz z alarmem. Pozostawić pomoc poza zmienną treścią obu kroków. Nie nawiązywano połączeń.
3. **P2 · 9.** Ogólne „Wróć” konkuruje z nawigacją rozmowy, a „Porozmawiaj” pozostaje przy informacji o niedostępnym głosie. Nazwać lokalną akcję „Wróć do alarmu”. W tym stanie pierwszeństwo powinny mieć pomoc i rezygnacja.
4. **P2 · 1.** Pierwsze wejście bez planu. „Kontekst”, „Arena”, „Układ dnia” i wielokrotne „Bez planu” poprzedzają decyzję. Opis proponuje dopisanie treningu, główna akcja to „Zaplanuj trening”. Rozdzielić zapis wykonanego spaceru od planowania. To ocena ekspercka ekranu po wejściu na konto, bez badania nowych użytkowników.

## Pozostałe wyniki
- 2–14. Rozmowa po przeładowaniu i symulacji visibilitychange zachowała alarm. Dzisiaj ukrywa zadanie, plan i kalendarz pokazują ostrzeżenie. Nie znalazłam zachęty do rozpoczęcia w sprawdzonych widokach. Trener widzi plan bez prywatnej przyczyny. Osobne zgłoszenie bólu widoczne nad zatwierdzeniem. Po wyjaśnieniu plan wraca na Dzisiaj. Nie testowano fizycznego uśpienia ani każdej kombinacji zakładek.
- 15. Dzień wolny i własny trening pozostają widoczne z pytaniem o rozbieżność.
- 16–18. Unieważnienie sesji, karta „Masz niezapisany szkic”, powrót pól i izolacja kont. 23/23 w sesja1.log. Dodatkowy test mobilny draft1.log korzysta z przykładowego manifestu skryptu produktu, osobno od odbioru sekwencji 23.
- 19–23. Oczekuje → zgodny → rozbieżny po zmianie 8 na 19 km w symulatorze. Po alarmie flaga wstrzymania, po wyjaśnieniu znika, rozbieżność pozostaje. Bez automatycznej ponownej wysyłki.
- 24–26. Piotr → Tola → Piotr z udzieleniem zgód w scenariuszu. Dzień wolny zastępcy zastępuje interwały. Po powrocie brak samoczynnego przywrócenia starszego planu i komunikat dla zawodnika. Zmiany wywołano przez mechanizmy produktu, oceniano wynik w UI.

## Pierwsze wyniki i ograniczenia
dowody.zip zawiera logi i skrypty stanowiska. Pierwsza instalacja miała problem z archiwum three, przygotowanie wykazało trzy błędy. Po uzupełnieniu zależności z lokalnej instalacji o zgodnej blokadzie zależności przygotowanie 42 składników bez błędów. Bez dodatkowego OCR. Pierwsza próba alarmu nieukończona przy niewłaściwym „Wróć”, druga utraciła kontekst po symulacji powrotu. Trzecia używa lokalnego przycisku i visibilitychange. Pierwszy odczyt zegarka przed terminem weryfikacji, kolejna próba z przesunięciem zegara i błędem zamykania potoku, trzecia z niedostępnym skrótem testowym. Wynik końcowy watch4.log po przejściu przez UI. Nie doliczam powtórek do pierwszych wyników. Narzędzia używają lokalnych ścieżek laboratorium, nie są częścią wydania.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
