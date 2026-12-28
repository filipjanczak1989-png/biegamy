# GC IV • przekazanie do odbioru

Wydanie INTEGRATION. Wspólna baza i punkt powrotu to GC III 4e89195bc96ae61a6f89d89837ddc7d1c3727181. Instalacja obok poprzedniej wersji, wyłącznie na syntetycznych danych w nowym katalogu. Brak wymaganej migracji poprzednich danych. W osobnej próbie Soul III powstają trzy dodatkowe tabele w bazie Heritage, a po aktywacji Identity V także heritage_identity. Wymaga to jednocześnie opis.soul i opis.identity. Wszystkie cztery wymieniono w manifeście. Nie przenosić tej bazy do starszej wersji. M4 uruchamiać jedynie z syntetycznym wejściem, bez dostępu do urządzeń. Nie otwierać bazy innego wydania. Nie zmieniono istniejącego Centrum, jego kanału ani domyślnego przypięcia.

## Kontrakt dla Centrum

Po instalacji zależności na czystym klonie uruchom node one/convergence/kanaly.mjs ścieżka-do-paczki-Git. Wynik JSON rozszerza manifest.mjs. Numer GC-IV i skrót identyfikują wariant, do kontroli obowiązuje pełny SHA. Stan PENDING pozostaje do czasu oddzielnego odbioru. Wynik prób dostarczamy osobno. Sam wydruk nigdy nie udziela zgody.

Astra Lokalna może wykorzystać funkcję dopusc w przypiętej, uprzednio sprawdzonej wersji Centrum przed wywołaniem istniejącej procedury instalacji. Dla DEVELOPMENT i INTEGRATION wyłącznie ręczny odbiór. Dla ALPHA, BETA CANDIDATE i BETA wymagana zgodność wybranego kanału, Node, punktu powrotu i zatwierdzonego skrótu całego dokumentu z lokalną decyzją operatora. PRODUCTION wyłączony. Prawdziwa decyzja to osobny wpis w chronionym magazynie operatora po odbiorze. Nie wolno pobierać polityki z paczki, adresu z gałęzi ani uruchamiać skryptu pobranego od kandydata w celu autoryzacji jego samego. Do chwili dostarczenia magazynu i testu Windows automatyzacja pozostaje wyłączona.

Po decyzji zweryfikować Git bundle, porównać obiekt ze wskazanym SHA i czystość, sprawdzić zależności oraz brak zmian starych baz przed przełączeniem. W razie błędu nie przełączać. Powrót przez zamknięcie nowej instancji i wybór wcześniejszego przypięcia z jego własnym katalogiem. Mechanizm nie migruje zapisów między wersjami. Przyszłe migracje wymagają osobnego kontraktu.

## Dostęp

Lista wylaczeniaCore z kanaly.mjs jest wejściem istniejącej opcji wylaczone na serwerze. Nie zmienia uprawnień Genesis ani nie włącza wykluczonych modułów. Przed zaproszeniami trzeba osobno odebrać powierzchnie poza rejestrem, w tym zdjęcia, publiczną społeczność i FIT. Nie traktować listy jako wyłącznika każdej funkcji produktu.

## Odtworzenie prób

- Node 24.12.0, node one/instaluj.mjs, node --test one/road-*.test.mjs one/convergence-beta23.test.mjs
- node one/convergence/obciazenie-ulic.mjs mierzy czas klienta HTTP łącznie z kontrolą kontekstu. 200 pomiarów po pierwszym odczycie, jeden aktywny wkład na osobę. RSS dotyczy procesu razem z klientem próby.
- Python z Playwright, BM_CHROMIUM wskazuje plik Chromium. Utwórz pusty katalog poza klonem. python3 one/world/qa/stadion.py KATALOG --restart --wygasla sprawdza przerwanie 401 po potwierdzonym zapisie. Po ponownym zalogowaniu wybierz to samo konto, World, stadion i Wznów zapis. Utrata niepotwierdzonej końcówki pozostaje możliwa. Brak bufora wrażliwych danych na współdzielonym komputerze.
- Pełna bramka node one/convergence/kandydat.mjs --logi KATALOG_LOGÓW i osobna kwalifikacja node one/convergence/beta-readiness.mjs KATALOG_LOGÓW. Wyłącznie izolowane środowisko próbne. Zestawy mutacji wymagają opcji --mutacje, dedykowanej kopii oraz oddzielnego budżetu czasu. Brak próby lub upływ limitu nie potwierdza wykrycia.
