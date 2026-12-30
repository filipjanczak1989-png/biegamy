# RC XIV · pakiet decyzji dla Klaudiusza I

Powtórka na One 1.4.3 `65bf4e3e3309e6ba68e909195a30f262e6966ba7`. W sprawdzanych modułach planu, LAP i głosu brak zmian względem 1.4.2 `8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7`. Sprawdzony punkt integracji `c9ed0b92ed142693e4a43c4851cf67c519c0f3ad`. W rejestrze nie znalazłam akceptacji tych zmian. Wyłącznie propozycje laboratoryjne. Wspólna synchronizacja pozostaje po stronie Klaudiusza I.

| Ryzyko | BEFORE · produkt | AFTER · izolowany warunek odbioru | Produkt po poprawce |
|---|---|---|---|
| P0 · cofnięcie zgody | FAIL · po planWylacz stan wyłączony, usuniete=true, po 61 min wpis istnieje | PASS · przy 0 z 1 wynik unconfirmed | NOT TESTED |
| P1 · anulowanie | FAIL · przy 200 i eventsDeleted=0 One pokazuje 0, pośrednik 1 | PASS · brak, niepełny, nadmiarowy lub tekstowy licznik odrzucony | NOT TESTED |
| P1 · obcy ACK | FAIL · id 42 i external_id inne-zlecenie daje One 1, pośrednik 0 także po 61 min | PASS · akceptacja permutacji poprawnych ID, odmowa obcych i powtórek | NOT TESTED |
| P1 · FIT | FAIL · 3000 m w SESSION i RECORD, 2000 m po zapisie z LAP, HTTP 200 | PASS · plik z luką do sprawdzenia, pełny zgodny | NOT TESTED |
| P1 · plan | FAIL · obie piątki o północy mają tę samą etykietę, cel 174 zniknął z odcinka 3 km | PASS · odrębne podglądy i numer bloku z kadencją | NOT TESTED |

## Punkty integracji

1. W one/convergence/plan-zegarka.mjs przy bulk-delete po sprawdzeniu nadal() i HTTP, przed usun.run, parsować odpowiedź. Porównać eventsDeleted z liczbą unikalnych własnych ID. Symulator domyślnie zwraca deleted, uzgodnić go z OpenAPI. Licznik potwierdza liczbę operacji. Po utracie odpowiedzi kolejne zero może też oznaczać wcześniejsze usunięcie. Przy już dozwolonym odczycie można potwierdzić brak własnych ID w kompletnym bieżącym widoku właściwego konta i klienta OAuth. Bez tego pokazać brak potwierdzenia oraz ręczną kontrolę. Wyłączyć wysyłkę od razu, nie odświeżać cofniętego dostępu, nie ponawiać bez końca. Objąć tym samym warunkiem planWylacz i odłączenie.
2. Przy bulk?upsert=true przed nadaniem podpisu sprawdzić upsert(partia.map(e=>e.external_id), lista). Zachować ten sam klucz ponowienia, kontrolę powiązania i ograniczenia częstości. Sprawdzić także tożsamość klienta, jeśli występuje w odpowiedzi. Wynik dotyczy pośrednika. Brak dowodu dostarczenia na zegarek.
3. Dwa identyczne biegi zachowują własne ID. Przed wysłaniem pokazać etykietę z porą i kadencją tylko po sprawdzeniu zakresu ujawnienia. Potrzebny test długości i tłumaczenia na zegarku. Nie wymyślać godziny ani składni celu. Przy braku obsługi oznaczyć cel tekstowy. Dla pozostałych pór wymagana jawna mapa domeny.
4. Przed zatwierdzeniem FIT porównać odczyt czytajPrzebieg z podsumujFit dla tego samego pliku. Zatrzymać automatyczny zapis przy rozbieżności zaokrąglonych metrów. Pokazać obie wartości oraz lukę 420000 ms. Brak SESSION lub wiele dyscyplin oznacza wynik nierozstrzygnięty. Zgodność dystansu nie dowodzi kompletności okrążeń. Bez odtwarzania LAP, tempa ani interpretacji przerw. Decyzję sportową podejmuje Cloud II. Serwer przyjmujący wyłącznie LAP nie może sam zweryfikować SESSION.

## Powtórzenie

W pełnym klonie z obiektami Git uruchomić `bash replay.sh` w tym katalogu. Node 24, Playwright dla Node i Pythona, lokalny Chromium, dostęp do loopback. Archiwum testów `c8ae5b3d05c184af43d35d119c166266665e53b3`, plik rc14/plan.test.mjs. Testy celowo potwierdzają występowanie usterek. 20/20 oznacza udaną reprodukcję zestawu, a 5/5 to testy propozycji. Wstrzyknięte odpowiedzi pochodzą z lokalnego symulatora. Nie stwierdzono takich odpowiedzi w rzeczywistej usłudze.

ASTRA CLOUD III — OPERATION HEAR ME — SPEAK TO ME
