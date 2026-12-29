# NR-02 · propozycje dla Klaudiusza I i NR-04

Obowiązuje [native-run-v1](../kontrakt/native-run-v1.md). Poniższe wymagania audytowe i etykiety są propozycją odbioru. Nie zmieniono formatu v1. Priorytety dotyczą przyszłego mostu telefonu.

## Cztery otwarte próby

ID | Reprodukcja na 120ad29b | Obserwacja i kryterium zamknięcia
---|---|---
NR02-01 P1 | gaps.mjs · jeden plan 10 km 22 XII i port telefonu z takim samym biegiem | Dziennik 10000 m. W mojKalendarz plan ma „brak danych”, w historiaSerii zero wyborów. plan-importu.mjs traktuje wersjonowany telefon inaczej niż Intervals, a bramka-fit.mjs w wyborach pomija dzień z jednym planem. Wymagać jednego wykonania z potwierdzonym odniesieniem do aktualnej wersji albo dostępnej decyzji. Nie przypisywać samym dystansem. Dwa plany z ręcznym wyborem działają.
NR02-02 P1 | gaps.mjs · 4000 m z 1 I 2098 | Port przyjmuje do salda. dziennik.mjs kontroluje granice kalendarza, telefon w bramka-fit.mjs nie potwierdza chwili ukończenia jak gpx. Wymagać odłożenia takiego wyniku do decyzji, bez utraty oryginału i bez wpływu na sport. Dopuszczalny dryf ustala integrator.
NR02-03 P0 przed aktualizacją | reader-gaps.mjs · jedyny pełny wiersz z v=2 i prawidłowym CRC | odczytaj zwraca pusty prefiks i uciety=true. Nie da się odróżnić wymogu aktualizacji. Wymagać jednoznacznego stanu, braku zapisu, obcięcia i synchronizacji. Sprawdzić również nowszą wersję po prefiksie v1. Test nie wykazał fizycznego usunięcia pliku.
NR02-04 P1 | reader-gaps.mjs · uszkodzony CRC pełnego zakończenia z LF i poprawny ogon bez LF | Oba odczyty mają takie same flagi. W zdarzenia.mjs ostatni błędny wiersz zakończony LF wpada w tę samą kategorię co ucięcie. Zachować bajty i wyświetlić problem integralności. Nie wznawiać samoczynnie. Jest to zaostrzenie rozróżnienia błędów do decyzji NR-00.

## Warunki trwałości i zgody

Stan | Dowód i dopuszczalne przejście
---|---
Aktywny lub pauza | Jedna sesja na urządzeniu, UUID z warstwy natywnej. Prywatny zapis v1. Żadnej synchronizacji. Przerwanie wymaga decyzji człowieka.
Zakończony lokalnie | Zdarzenie zakoncz kompletne i utrwalone. Zgoda na pomiar nie jest zgodą na wysłanie. Użytkownik może pozostać offline.
Oczekujący | Po potwierdzeniu osoby. Przechować dowód lokalny także po wysłaniu, utracie połączenia, 5xx i restarcie.
Wymagający decyzji | Kolizja źródeł, niezgodność sumy, czasu, rewizji, konta lub wersji. Brak dodatkowego naliczenia. Zakaz automatycznego osobny:true po 409.
Potwierdzony | Serwer trwale zatwierdził zgodną treść. Odpowiedź odpowiada tej samej sesji, zakresowi konta, organizacji i rewizji. Dopiero wtedy wolno usunąć tymczasową kopię wysyłki. Lokalny ślad ma osobną politykę.
Wycofany | Przed pierwszą próbą wysłania usunąć dziennik i zachować tylko identyfikator wycofania. Po możliwym wysłaniu, również przy utracie odpowiedzi, doręczyć wycofanie w tym samym zakresie. Spóźniona odpowiedź nie wskrzesza wpisu.

- Nadawcę ustala uwierzytelniony host. Porównać właściciela z początku treningu z bieżącym kontekstem przed wysłaniem, w transakcji i przy odbiorze. Zmiana konta wstrzymuje synchronizację. Nie wysyłać pod nową tożsamością. Dwa telefony mogą ponawiać ten sam klucz, ale inna treść wymaga decyzji. Dwa różne UUID tego samego wysiłku muszą przejść przez reguły kolizji.
- Klucz sesji musi być trwały w zakresie konta, organizacji i dostawcy. Adresat przechowuje decyzję i jej powiązanie ze źródłami. Przyjęty skrót nie może automatycznie nadpisać wcześniejszej korekty ani wycofania. W obecnym porcie wynik to tylko powtorzenie. Nie jest samodzielnym pokwitowaniem dla usługi mobilnej.
- Stary port wymaga dokładnie id, utc, strefa, metry, czas i ruch. Gdy brak pomiaru, v1 pomija ruch w wysyłce, port oczekuje jawnego null. Adapter musi mapować sesja na id oraz zdefiniować strefę startu. v1 nie zapisuje nazwy strefy w start. Nie odtwarzać jej z aktualnych ustawień telefonu po podróży. Błędne UTC nie koryguje czasu monotonicznego. Po restarcie z ujemną różnicą czasu wymagać decyzji.
- Port nie przyjmuje pól szacunku, przerw ani śladu. Nie gubić informacji o szacunku, czasie aktywnym i przerwach. Potrzebny uzgodniony kontrakt oraz reguła zaokrąglania ms, oddzielnie od matematyki NR-01. Nowe pola zdarzeń wyłącznie w nowej wersji. Nazwy szacowaneM i przerwyMs w dublerze to przykłady, nie ustalona specyfikacja sieciowa.
- Po starcie każda decyzja jest potwierdzana dopiero po trwałym zapisie. W razie ENOSPC, błędu fsync lub niepełnego zapisu nie pokazywać sukcesu. Ostatni trwały prefiks pozostaje do odczytu. Nie dopisywać za niezweryfikowanym ogonem. Nie obcinać obcej wersji. Wymagać wyłączności piszącego również po odtworzeniu procesu. CRC służy wykrywaniu uszkodzenia, nie potwierdza właściciela.

## Trasa i prywatność

1. Etap A jest lokalny. Prywatny katalog aplikacji, ograniczenie odczytu do właściciela, ochrona kluczem urządzenia, wyłączony backup Androida, brak punktów, właściciela, planu i surowego JSON w logach, telemetryce, raportach awarii, adresach URL i powiadomieniach. Zablokowany ekran ma ujawniać minimum. Po wylogowaniu nie udostępniać pliku następnemu użytkownikowi.
2. Zgody na lokalizację, synchronizację podsumowania, publikację statystyk i pokazanie mapy są odrębne. W v1 nie ma wysyłania trasy. W obecnej społeczności udostepnij pozwala na znajomych, publiczny trening jest odrzucany. Wycofanie publikacji nie usuwa aktywności. Wycofanie aktywności nie gwarantuje wycofania wcześniejszego postu.
3. Dla ewentualnej przyszłej mapy wymagać osobnego podglądu odbiorców i zamaskowanej geometrii przed publikacją. Usuwać początek, koniec i każde ponowne wejście do stref prywatnych. Usuwać czasy punktów, metadane plików, miniatury i współrzędne w eksporcie publicznym. Proste przycięcie zawsze o tę samą odległość pozwala odtworzyć centrum z wielu tras. Testować przecięcie co najmniej 20 syntetycznych tras o różnych kierunkach, powrotach i porach. Jeżeli pozostała geometria pozwala zlokalizować wspólny punkt, odmówić mapy i pozwolić na same statystyki. Nie obiecywać anonimowości.
4. Usunięcie śladu przy zachowaniu podsumowania wymaga jawnego potwierdzenia nieodwracalności i utraty możliwości ponownego przeliczenia GPS. Zapisać i sprawdzić podsumowanie przed zniszczeniem lokalnego pliku i jego pochodnych. Nie przepisywać zdarzeń v1 w miejscu. Eksport prywatnego śladu wyłącznie lokalnie za dodatkową decyzją. Eksport z One obejmuje własne podsumowanie, bez trasy.
5. Usunięcie konta musi odciąć sesje, odrzucić stare próby wysłania, wyczyścić pochodne, mapy i pamięci podręczne. Sprawdzić przywrócenie starszej kopii oraz urządzenie, które pozostawało offline. Natychmiastowego zdalnego skasowania odłączonego telefonu nie można zagwarantować. Anonimowy wkład akcji rozliczać zgodnie z jej decyzjami. Nie wyprowadzać wpłat z dystansu.

## Próby do niezależnego odbioru Janusza

- Zabij proces między fsync i potwierdzeniem zakończenia, następnie jednocześnie użyj Stop z powiadomienia oraz ekranu. Wymagany jeden koniec, zero automatycznych wznowień.
- Dostarcz wycofanie przed opóźnionym zapisem i po COMMIT bez odpowiedzi. Przywróć kopię sprzed wycofania. Sprawdź dziennik, publikację, rekord, medale, licznik, eksport i drugie urządzenie.
- Wyloguj A po wysłaniu, zaloguj B i dopiero wtedy dostarcz ACK A. B nie może dostać danych ani potwierdzić usunięcia pliku A.
- Zasymuluj pełny dysk podczas pauzy i wystąpienie v2 po poprawnym prefiksie. Porównaj oryginalne bajty przed próbą i po niej, w tym po aktualizacji w dół.
- Wykonaj próbę 30 minut z wygaszonym ekranem i niezależnym stoperem zgodnie z NATIVE-RUN.md. Zmierz straty po zabiciu procesu, a nie tylko czas między planowanymi zapisami.

🔵 ASTRA CLOUD I — EVERY METER SURVIVES
