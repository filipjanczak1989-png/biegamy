# Człowiek po drugiej stronie
Astra Cloud II • odrębna gałąź do przekazania Klaudiuszowi II. Baza 6dc69308bc083f9a7c6237d6fa47b196776a35fe. Bez produkcji.
1. Audyt. W mowa.mjs kompakt pomija auto.checked=true, a obsługa odpowiedzi kończy się przy !auto.checked. Przed tym rozpoznana fraza może trafić do One. Test proba-dyktowania.py kończy się na kliknięciu bez odpowiedzi. Stan fizycznego sprzętu nieznany.
2. Przed optymalizacją zamrażamy generator i kryteria. Test HTTP na danych syntetycznych. Nie traktować braku zmian albo odmowy jako trafienia merytorycznego. 

3. Głos. Próba human/glos.py URL --baza z plikami 6dc69308 dała poprawną odpowiedź o interwałach i zero wywołań speak. Bez --baza ta sama próba dała jeden odczyt, potem przeszedł tekst bez TTS, dwie tury swobodne, anulowanie, brak polskiego głosu i syntetyczne zdarzenie ukrycia strony. Prawdziwy serwer i odpowiedzi, sztuczne audio, STT i TTS. Test fizyczny nadal otwarty. Dostęp do diagnostyki w ustawieniach głosu. Nie potwierdzamy słyszalności z kodu.

4. JAN-004. Na bazie zawodziły skróty o powrocie do wysiłku. Pierwsze rozszerzenie zbyt szeroko nadpisywało nowe zgłoszenie objawów. Przywrócono pierwszeństwo nowych objawów, choroby i kryzysu. Próby 150 i 350 pytań oraz nowy test z przeniesieniem, alarmem i zmęczeniem przeszły. Kontekst tematu rozdzielony po sesji i dniu. Bieżące pełne próby w toku.

5. Poprawiono odczyt tematu w ekranie pamięci po rozdzieleniu sesji i przywrócono obsługę drugiej części polecenia z negacją. Testy 262/262 i 16/16. Wydzielony kontrakt ekranów jest propozycją dla hostów, nie rozszerza API. Próba lokalnego Qwen Q4_K_M w izolacji dała tylko 1/15 poprawnych kodów w wymaganym formacie, w tym 1/3 alarmów. Nie podłączono modelu do One. Dodatkowe trudne rozmowy obnażają mylenie różnicy wyników z czasem ostatniego biegu.

6. Poprawiono mylenie różnicy i tempa z czasem biegu, zwrot „Wiechu”, pożegnania i skróty stylu. 266 testów oraz 16 prób izolacji i zgód przeszło. 1700 tur w 200 dialogach oraz 500 historycznych pytań to 727 różnych sformułowań. W 125 dopytaniach po alarmie 47 → 125 odpowiedzi spełnia mechaniczne kryterium. Nie jest to ocena lekarza ani ślepa próba człowieka. Odbiór fizyczny pozostaje otwarty.

7. Zachowanie fragmentu po błędzie STT i opcjonalne podsumowanie diagnostyki z warsztatu. Sprawdzone w przeglądarce z atrapami Web Speech oraz 64 testami modułów głosu i mobile. Głos syntetyczny testowy nie potwierdza fizycznego odsłuchu.

8. Uruchomienie ze śladem warsztatowym dało intencję, odczyty One i czas serwera 60 ms w pojedynczej próbie. Oddzielny test standalone na dwóch instancjach wykazał zmianę z adaptera mobilnego na jeden aktywny panel PC. Kod 5334f6e przeszedł bramki, testy i one-izolacja na GitHub. Dokumenty są materiałem do przekazania, nie potwierdzeniem integracji przez innych. Kontynuacja od sprzętowego testu Lokalna.md i ślepego odbioru Astra-IV.md.
