# Kopia, wycofanie i utrata serwera

**Cel do sprawdzenia na sprzęcie** • nominalnie do około 7 h 5 min utraconych zmian przy sprawnym cyklu kopii 6 h i wysyłce co godzinę z jitterem do 5 min, plus czas wykonania. Awaria wysyłki lub przerwa w działaniu może wydłużyć okno. Docelowy powrót w 2–4 h od uzyskania hosta, dostępu i kluczy. Brak gwarancji pojemności OCI.

## Co zachować

* /var/lib/biegamy-one/test/bazy i kopie na trwałym dysku. hosting/kopie.mjs używa VACUUM INTO, manifestu, kontroli baz, podpisu i rejestru usunięć. Wszystkie kopie przez 48 h, potem jedna dziennie do 14 dni, ostatnia sprawna chroniona. Lokalnie są dane czytelne dla usługi. Nie kopiować samych otwartych plików SQLite.
* Druga lokalizacja pod oddzielnym kontem SSH z rsync ≥3.2.3. Wysyłka szyfrowana age. Osobny prywatny odbiornik HTTPS dla świadka obsługuje POST text/plain i tytuł, zachowuje ostatni numer, skrót i zaszyfrowaną treść rejestru. Dostęp tylko właściciela. Rejestr musi przeżyć utratę obu serwerów. Unikać niekontrolowanych migawek z usuniętymi danymi.
* Po konfiguracji uruchomić lokalnie `biegamy-one zestaw test`. Schować wynik razem z prywatnym kluczem age pokazanym przy konfiguracji, identyfikatorem wydania, danymi odzyskania Auth, kopią ustawień i osobno zabezpieczonym szkice.klucz. Nie przenosić starego stanu potwierdzenia rozruchu. Kopia SQLite nie obejmuje kont u wydawcy Auth, APK ani kluczy VPN.
* Co tydzień i przed zmianą wersji sprawdzić `biegamy-one stan`, `biegamy-one kopia test`, `biegamy-one wyslij test`, `biegamy-one proba-odtworzenia test`. Ostatnie polecenie sprawdza zdalny materiał w osobnym katalogu. Zarejestrować czas, SHA, wynik, wiek i zgodność świadka bez danych osób.

## Postępowanie

|Awaria|Działanie i warunek powrotu|
|---|---|
|Przerwany zapis lub restart|Wstrzymać kolejne próby użytkownika. Sprawdzić stan systemd, synchronizację zegara, potwierdzenie rozruchu, dziennik i ostatnią operację po identyfikatorze. Dozwolone jedno ponowienie zgodnie z kontraktem klienta. Zweryfikować liczbę zapisów.|
|Mało miejsca|Alarm operacyjny przy 20% wolnego, nadzór One domyślnie przy 10%. Wstrzymać aktualizację i zapisy, w razie potrzeby zatrzymać biegamy-one@test. Sprawdzić df -h i df -i, zwolnić wyłącznie potwierdzone pliki tymczasowe, ewentualnie zwiększyć wolumen po akceptacji kosztu. Nie kasować WAL, rejestru ani ostatniej dobrej kopii. Wymaga udanej nowej kopii i próby odtworzenia.|
|Aktualizacja lub błąd danych|Zamknąć ruch testerów. Sprawdzić automatyczny rollback i aktualne SHA. Jeśli pozostaje nowe wydanie, wykonać `biegamy-one cofnij test`. Gdy program ostrzega o utracie zapisów, zatrzymać się, zabezpieczyć nowsze bazy, porównać zmiany i uzyskać decyzję właściciela. Nigdy automatycznie nie dodawać z-danymi.|
|Utrata sieci lub Auth|Sprawdzić VPN, DNS, NTP i Auth. Nie przełączać na tryb demo. Przy niedostępnym lustrze przywrócić łączność i ponowić wysyłkę. Przy starcie One może czekać na potwierdzenie. AI i Intervals pozostają wyłączone.|
|Uszkodzona kopia|Odizolować wadliwy materiał. Wybrać poprzednią sprawną kopię z najnowszym rejestrem i świadkiem. Przy rozbieżności pozostawić kwarantannę. Nie przywracać starego obrazu na ruch.|
|Utrata hosta|Odciąć poprzedni host od ruchu i lustra. Przygotować nowy wg DEPLOY, tryb recover z oryginalnym kluczem kopii. Zapewnić odczyt starego celu przez SSH. Uruchomić `biegamy-one odtworz test`, podać lokalnie klucz age i ostatni dowód świadka. Kreator konfiguruje nowe lustro. Zabezpieczyć nowy zestaw. Zweryfikować obsługę szkiców przed powrotem klientów.|

Warunek otwarcia po odzyskaniu to zgodny SHA, zdrowie, test dwóch ról, brak odtworzonego usuniętego konta, jeden zapis po ponowieniu, nowa wysyłka i poprawna próba odtworzenia. Dopiero potem zmienić adresy VPN i DNS, wycofać stare klucze oraz uporządkować dawny cel zgodnie z retencją.
