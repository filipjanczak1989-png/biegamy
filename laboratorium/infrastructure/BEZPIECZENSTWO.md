# Granice dostępu

1. Dedykowany, aktualny Linux. SSH wyłącznie kluczem, wyłączyć hasło i zdalne logowanie root po próbie drugiej sesji. Szyfrowanie dysku u dostawcy lub LUKS z udokumentowanym odblokowaniem. MFA na kontach administracyjnych. Przed instalacją sprawdzić pochodzenie ZIP i diff zatwierdzonego SHA, w tym instalatory wykonujące się jako root.
2. Generowanie kluczy WireGuard w aplikacji każdego urządzenia. Na serwer trafiają wyłącznie ich klucze publiczne. Jedno urządzenie = jeden peer /32. Dostęp VPN daje też dostęp do APK. Nie dodawać obcych peerów. Caddy sprawdza adres źródłowy połączenia, ignoruje deklaracje X-Forwarded-For przy autoryzacji. Loopback ma osobne GET /zdrowie. /szczegoly pozostaje lokalne.
3. Bramka HTTP kontroluje metodę i Origin przed zmianą Host. Wyłącznie /v1/bieg-z-telefonu dopuszcza POST JSON bez Origin, do 16 KiB, bez cookies. Pozostałe zapisy tylko z https://one.ruszamy.fun, do 2 MB. Nie aktywować publicznych callbacków. Potwierdzić na ARM docelowy rozmiar zdjęć oraz eksportów. Nie wyłączać CSP.
4. Izolowany projekt Auth. Wyłączona rejestracja i anonimowość, potwierdzony e-mail, bez ogólnych przekierowań. Oddzielne tożsamości i kody, minimalne role. Podział danych musi przejść próbę po zmianie roli, wylogowaniu i wycofaniu zgody. Utrata telefonu wymaga usunięcia peera z wg0 i konfiguracji, zawieszenia konta przez biegamy-one zawies test NUMER, odwołania sesji Auth i parowania Native Run. Zweryfikować utratę dostępu na wszystkich urządzeniach. VPN nie usuwa pobranego pliku ani danych offline.

## Sekrety tylko lokalnie

Na zaufanej konsoli bez nagrywania uruchomić umask 077. Pliki w katalogu root poza repozytorium i poza /srv, katalog 0700, pliki 0600. Do edycji użyć lokalnego edytora bez kopii tymczasowych. Przenosić przez SSH po sprawdzeniu odcisku hosta. Bez wartości w argumentach powłoki, URL raportów, historii, komunikatorach, CI i zdjęciach ekranu. Nie uruchamiać bash -x. Przywrócić właściwe uprawnienia grupowe wymagane przez instalator One.

Token zarządzania Supabase tylko w interaktywnym programie na osobnym stanowisku, krótki czas życia, unieważnienie po odbiorze. Na serwerze tylko klucz publishable projektu TEST. Żadnego service_role. Zestaw awaryjny w szyfrowanym sejfie, kopia dostępna offline. W razie wycieku zatrzymać dostęp i wymienić zagrożone poświadczenia. Podpisy kopii wymagają zachowania właściwego starego klucza do odtworzenia.

Caddy bez access log, filtr obiektu request w logach procesu. Journald z instalatora One ograniczony do 500 MB i 30 dni na hoście. Oddzielna diagnostyka aplikacji grupuje powtórki. Monitorować zajętość również poza journald. Zachować zdarzenia bezpieczeństwa. Przed przekazaniem diagnostyki sprawdzić brak nagłówków, tras, identyfikatorów i treści treningów.
