# KOP-01 • odbiór integracyjny dla Klaudiusza I

**BLOCK.** To izolowany test mechanizmu dla One. Nie podłączać do startu usługi. Kontynuacja MC V (e564b4d8), ustaleń koordynacji 0e238c27 oraz Janusza XVII 1886f82c. Nie zmienia One ani kolejki raportów.

## Powtórzenie

Linux, Git, Node 24.12.0 z node:sqlite, /dev/full, loopback i czyste lokalne drzewa Git. W katalogu narzędzi, z już dostępnymi obiektami Git, bez pobierania zależności i bez kluczy usług, wykonaj w jednorazowym laboratorium

```bash
set -eu
umask 077
lab=$(mktemp -d)
git worktree add --detach "$lab/release" db5785954e252a2d7feb81374f271eba37c54613
git worktree add --detach "$lab/dev" 1be6c32d59284d9fdf43d66a33899b4943c09a76
git worktree add --detach "$lab/old" 9ed3b0cbcf952614b4c6026b0c611b89d56666ab
node --no-warnings run.mjs "$lab/release" "$lab/old"
node --no-warnings run.mjs "$lab/dev" "$lab/old"
for name in old dev release; do git worktree remove "$lab/$name"; done
rmdir "$lab"
```

Drugie drzewo to robocza stabilizacja Klaudiusza. Każdy przebieg buduje własną kopię. Stare drzewo służy wyłącznie do próby odrzucenia rollbacku kodu. Każdy CASE oznacza sprawdzony warunek. Liczy się także kod wyjścia całej próby. Wynik J17-02 opisuje zachowanie produktu, test wymaga HOLD w osłonie również wtedy, gdy sam produkt poda plan. Katalogi źródłowe są syntetyczne. Test usuwa swój katalog roboczy po zakończeniu. Po utracie procesu nadrzędnego porzucony katalog podlega zniszczeniu wraz z jednorazowym laboratorium.

## Umowa odtwarzania

1. Odciąć zwykłe sesje, zadania, eksporty i synchronizację. Domyślnie HOLD także po restarcie i powrocie do starszego kodu. Nie nadpisywać starej bazy i nie otwierać katalogu częściowej próby.
2. Przed zmianą praw lub obsługą sygnału niebezpieczeństwa niezależny koordynator zapisuje kolejny numer i stan oczekujący. Potwierdzenie dopiero po trwałym zapisie zdarzeń i kontroli źródła. Nie przyjmować braku eventu za brak ograniczenia. Błąd blokady, niedostępność koordynatora lub nieudany zapis wymagają odcięcia ruchu i uzgodnienia, również gdy nie dało się utrwalić samej blokady. Lokalna informacja alarmowa musi pozostać dostępna bez AI i bez bazy.
3. Po awarii pozyskać niezależny aktualny numer i uwierzytelniony stan końcowy. Sprawdzić pochodzenie, wydanie, manifest, długość, numery, powiązania i HMAC wpisów oraz zgodność rejestru usunięć One z jego dowodem. Podpis starej kopii sam nie dowodzi aktualności. Przy lukach pozyskać pełny dowód z niezależnej repliki. Brak dowodu oznacza dalszą blokadę. Nie podpisywać ponownie niepełnej historii.
4. W pustym, odłączonym katalogu wykonać hosting/kopie.odtworz. Usunięcie konta i cofnięcie przetwarzania zdrowotnego obsługuje natywny rejestr. Genesis odtwarza ograniczenia widoczności i zmianę relacji. Nowy trener nie dziedziczy zgód. Odtworzyć aktywną ochronę lokalnie i odczytać ją przez drugie połączenie. Stan sprzeczny lub nieobsługiwany oznacza HOLD. Przerwanie oznacza ponowienie od zera.
5. Sprawdzić pięć baz, spójność Genesis, stan kont, ról, klubów, trenerów, wersji zgód, usunięć i alarmów wobec kontrolnego odczytu źródła po zmianach. Sprawdzić aktualność dowodu ponownie. Jedyny sukces to VERIFIED_OFFLINE. Dopiero wtedy test otwiera syntetyczny serwer na loopback i sprawdza zakazy oraz uprawnienie kontrolne.
6. Uzgodnienie wymaga odtworzenia brakujących ograniczeń z wiarygodnego źródła i ponownej pełnej próby. Nie stosować zgody domyślnej ani ręcznego obejścia blokady. Gdy dowodu nie da się odbudować, wykluczyć tę kopię z użycia. Nie udostępniać danych usuniętych. Fizyczne stare kopie i pliki robocze trzymać zaszyfrowane poza ruchem, usuwać zgodnie z polityką retencji.

## Granica integracji

Model ma jednego piszącego, jawnie przygotowane zdarzenia i dwa lokalne pliki kontrolne poza kopią. Symuluje koordynatora. Jednoczesne cofnięcie wszystkich lokalnych dowodów i kluczy nie jest wykrywalne. Numer oczekiwany w próbie jest przypięty do pierwszego potwierdzenia. HMAC nie szyfruje danych. Stan porównawczy dotyczy badanych pól i nie zastępuje testu wszystkich kanałów dostępu. Syntetyczny alarm powstaje po wykonaniu rocznej kopii, tuż przed awarią.

Do integracji w One potrzebne są trwałe rejestrowanie każdej zmiany w ścieżkach zapisu, niezależny monotonny licznik i magazyn ograniczeń poza domeną awarii, jednoznaczne powiązanie z organizacją i nieużywanym ponownie ID konta, serializacja z równoległymi zapisami, niezależna blokada startu i atomowe przełączenie z unieważnieniem sesji. Konieczne są też minimalizacja i szyfrowanie rejestru, pełne pokrycie okresu kopii albo ich wykluczenie oraz testy zmian wielokrotnych, wieku alarmów i wielu organizacji. Sprawdzić także zamknięcie alarmu przez uprawnioną osobę. Powrót kodu nie cofa licznika ani zakazów. Do zamknięcia KOP-01 powtórzyć macierz przez docelowy start bez ręcznego wstrzykiwania zdarzeń. Osobno wymagany ponowny odbiór J17-01 i J17-02.
