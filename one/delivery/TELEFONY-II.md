# Dwa telefony • przygotowanie do odbioru PA-08

**Stan 28 grudnia 2026. Tylko próba na komputerze.** Nie instalować certyfikatu, nie otwierać portu i nie używać kodów innych laboratoriów. Stanowisko testowe musi działać przez cały czas korzystania z telefonu. Zamknięcie testu kończy bramę.

Przed dopuszczeniem LAN wymagany jest kontrakt bez danych logowania w odpowiedzi dostawców, bez selektora profili Director i z sesją związaną z osobą po stronie serwera. Brama w 435b9ed0 używa 127.0.0.1. Test „Połącz telefon” w Centrum sprawdza tor lokalny i odłącza sesje. Nie przekazywać surowej bramy dalej. Zaproszenie wygasa po 120 s. Po odłączeniu, restarcie lub po godzinie wymagane ponowne parowanie. Kod podawać tylko w oknie użytkownika. Nie utrwalać go w QR. Nie przekazywać klucza ani całego katalogu TLS. Sprawdzić nowy adres, zgodność SAN, daty i odciski przed każdą zmianą. Zaufanie CA jest szersze niż dostęp do jednej aplikacji.

## Zakres do zatwierdzenia po kwalifikacji

- Wyłącznie wskazane domowe Wi-Fi, po sprawdzeniu innych reguł prywatnych. Zmiana z Publicznego na Prywatne może uruchomić inne udostępnianie. Cofnięcie przez poprzednią kategorię tej samej sieci.
- Jedna reguła dla konkretnego node.exe i TCP 8443, profil prywatny, interfejs Wi-Fi, konkretny lokalny adres oraz podsieć. Wszyscy w tej podsieci będą mogli próbować nawiązać połączenie. Wymaga ochrony aplikacji przed dostępem bez parowania. Powrót przez zatrzymanie własnego procesu i usunięcie tylko tej reguły. Nie zmieniać routera.
- Oddzielna zgoda dla każdego telefonu na konkretny certyfikat domowego CA. Sprawdzić na drugim ekranie pełny odcisk SHA-256 publicznego pliku. Zmiana certyfikatu wymaga ponownej kontroli. Nigdy nie omijać ostrzeżeń HTTPS.

## Po kwalifikacji i zgodzie

Android. W ustawieniach zabezpieczeń znajdź instalowanie certyfikatu urzędu. Jeśli administrator urządzenia blokuje funkcję, przerwij. Cofnięcie przez usunięcie wyłącznie tego certyfikatu użytkownika. W Chrome otwórz zweryfikowany adres, wybierz instalację aplikacji w menu i sprawdź ikonę. Sam skrót nie dowodzi instalacji. [Google o certyfikatach](https://support.google.com/android/answer/2844832?hl=pl) i [aplikacjach internetowych](https://support.google.com/chrome/answer/9658361?hl=pl&co=GENIE.Platform%3DAndroid).

iPhone. Po instalacji sprawdzonego profilu w Ustawieniach ogólnych przejdź do informacji o urządzeniu i ustawień zaufania certyfikatów. Włącz zaufanie wyłącznie do uzgodnionego urzędu. Cofnięcie przez wyłączenie zaufania i usunięcie tego profilu w VPN i zarządzanie urządzeniem. Safari, Udostępnij, Do ekranu początkowego, otwieranie jako aplikacja. [Apple o zaufaniu](https://support.apple.com/en-us/102390) i [instalacji](https://support.apple.com/pl-pl/guide/iphone/iph42ab2f3a7/ios).

Parować uruchomioną ikonę każdego telefonu osobno. Nie zakładać przeniesienia sesji z przeglądarki. Po potwierdzeniu kont porównać wersje z Centrum. Odłączyć Kasię, sprawdzić utratę dostępu na jej telefonie i dalszy dostęp Filipa. Po nowym zaproszeniu powtórzyć po zaniku Wi-Fi, po restarcie oraz po aktualizacji z niezapisanym formularzem. Nie włączać prywatnego mikrofonu podczas próby. Obecna brama blokuje mikrofon i kamerę.

ASTRA LOKALNA • PERSONAL ALPHA II — REAL DEVICES • Windows i telefony • 435b9ed0 • LAN zablokowany do odbioru i zgód.
