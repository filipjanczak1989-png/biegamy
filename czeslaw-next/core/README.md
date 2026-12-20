# Czesław Core | demo jednej sesji

Uruchom w katalogu głównym gałęzi `python -m http.server 8080 --bind 127.0.0.1`. Otwórz http://127.0.0.1:8080/czeslaw-next/core/ albo dodaj `?diag=1` dla panelu technicznego. Strona działa bez logowania, modelu, mikrofonu, kamery i dostawcy głosu. Nie modyfikuje stanowiska.

## Próba

1. Wybierz **Rozmowa**, a następnie **Odezwij się** jeszcze w trakcie powitania. Druga kwestia czeka na ten sam kanał. **Przerwij głos** czyści napisy i kolejkę.
2. **Zacznij trening** uruchamia scenariusz odcinków istniejącego symulatora Run. Co sekundę przekazuje pięć sekund sztucznych próbek. Na ekranie widać czas aktywny, dystans i etap. Zmiana etapu zastępuje nieaktualną wypowiedź. Sprawdź pauzę i wznowienie. Po ukończeniu można wybrać podsumowanie.
3. **Coś boli** kończy symulację, zatrzymuje poprzednią wypowiedź i blokuje kolejne tryby do Stop. **Stop** lub ukrycie karty czyści stan ćwiczenia i wyłącza zegar. Wyjście zamyka kanał głosu. Przy powrocie z pamięci przeglądarki sesja pozostaje w spoczynku.
4. Oddech i analiza pokazują wyłącznie stan oraz zatwierdzone zdanie. Nie prowadzą ćwiczenia ani nie pobierają historii. W trybie diagnostycznym przycisk kontroli wysyła niedozwolone polecenie startu treningu ze źródła modelu. Powinna pojawić się odmowa bez zmiany trybu.

## Granice modułów

- `reguly.mjs` sprawdza zamknięte listy źródeł, typów i pól, stan sesji oraz kontekst wypowiedzi przed kolejką, po przygotowaniu i przed napisami. Na stanowisku dozwolone są wyłącznie identyfikatory 478 i box. Model może w rozmowie wybrać jedną publiczną kwestię. Nie może dostarczyć swobodnego tekstu, diagnozy, liczby, priorytetu, wyniku, polecenia sprzętu ani zmienić treningu. Nie ma podłączonego modelu. Źródło ustala zaufany adapter. Kod z dostępem do całej strony nie jest izolowany przez ten interfejs.
- `rdzen.mjs` udostępnia osobne wejścia panel, model, tik oraz audio. Kolejka obsługuje paczki i zdarzenia zwrotne. Najpierw zamknięcie i Stop, następnie ból, wyciszenie, pauza lub wznowienie, zmiana trybu i potwierdzenia audio, zegar, wreszcie rozmowa. Przy remisie zachowana jest kolejność zgłoszeń. Zdarzenie o wyższym priorytecie nie cofa już wykonanej operacji. Po zmianie generacji rdzeń ignoruje stare identyfikatory. Obserwator dostaje zamrożoną migawkę i może się odłączyć.
- Jeden egzemplarz Voice rozstrzyga priorytety mowy. Jego bufor przechowuje tylko indeksy zatwierdzonych zdań. `odtwarzacz.mjs` wybiera wyłącznie lokalny polski głos systemowy. Bez niego lub po błędzie symuluje odtwarzanie napisami. To demonstracja koordynacji. Mimika mówienia jest zsynchronizowana ze stanem kanału, bez śledzenia fonemów.
- Panel wywołuje oryginalną funkcję Alive na lokalnej kopii sceny. Test porównuje rysunki. Diagnostyka pokazuje stan modułów, tryb głosu i do 24 lokalnych wpisów bez treści poleceń, identyfikatorów kont i tekstów wyjątków. Vision pozostaje odłączony. Brak zapisu logu i połączenia z produkcją.
- Przed dodaniem kolejnego modułu zdefiniuj w regułach jego wejście, dozwolone pola i stany, kryterium unieważnienia, sposób przerwania i testy odmowy. Nie przekazuj mu wykonawcy dźwięku. Reguły nie zastępują autoryzacji serwerowej ani zabezpieczeń urządzenia.

Testy lokalne uruchamia `node --test tests/czeslaw-next-core.test.js`.
