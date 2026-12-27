# Product First • odbiór Windows 27.12.2026

Wspólne One fe62012ae215f28e3bd01ed5c944da86a718389f, status BLOCK dla Bety. Centrum 25abba909d58fda4d46c1a4e60abab91a3362783. Lokalny adapter mowy z c96a0da3, bez publikacji historii konfiguracji sieci domowej. Żadna z tych wersji nie zmienia nominacji ffaa4a8f. Poprzednie wydanie ma własny katalog i dane. Zamknięcie okna PF zwalnia blokadę.

## Odtworzenie
- Osobny checkout PF w pf-fe62012a obok centrum-ii. Node 24.12.0, Three 0.180.0. Przygotować lokalne zależności zgodnie z one/PRODUCT-FIRST-MAPA.md. Wymagane 39 składników, czysty Git, kontrola manifestu, serwera i klienta.
- W nowym katalogu danych BiegaMy-Delivery/pf-fe62012a w LOCALAPPDATA, jako BM_ZYWE, uruchomić one/zywe/start.mjs --przygotuj z NODE_OPTIONS=--import=<file URL do one/delivery/obsada-pf.mjs w Centrum>. Nie przenosić żadnych baz. Obsada syntetyczna mapuje nazwę konta ania na Kasię. Identyfikator i uprawnienia pozostają te same. Po zbudowaniu pierwszej historii przygotować konfigurację ulicy poleceniem node one/delivery/ulica-pf.mjs z Centrum przy tym samym BM_ZYWE, tylko w świeżym katalogu. Zostawia stan.json.przed-soul. Nie powtarzać na bazie użytkownika.
- Moduły mowa.mjs i wymowa.mjs umieścić w mobile-ffaa4a8f/one obok Centrum zgodnie z glos-pf.mjs. Kontrola SHA-256 przed użyciem. Adapter przez BM_GLOS_LOKALNY działa tylko na głównej stronie lokalnego okna zarządzanego przez Centrum. Nie jest częścią upstreamu ani mobilnego klienta. Rozpoznawanie tylko processLocally, brak pakietu oznacza brak mikrofonu. W Chrome wykryto Adam i Paulina, dostępność rozpoznawania pl-PL downloadable. Nie instalowano pakietu, nie uruchamiano wejść audio lub wideo.
- Testy Centrum: node --test --test-concurrency=1 one/delivery/produkt.test.mjs one/delivery/start-centrum.test.mjs one/delivery/centrum.test.mjs. 11/11. Windows, Chrome. Kilka uruchomień przez laboratorium i jedno z produktem otwartym w zwykłym Chrome przez skrót Centrum i jego chronioną akcję. Nie potwierdzono telefonu. Wi-Fi Public, brak nasłuchu 8443. Bez zmiany zapory ani zaufania certyfikatów.

## Do integracji
- Cloud I • PF-ID-01. Filip lub Kasia, Dzisiaj → Ja. Oczekiwano historii. Otrzymano 403 z /v1 i komunikat o dostępie. HTML ma data-soul i data-identity, stan.ulica ma siec, soul i identity. one/miasto/identity-db.mjs wymaga org bm przy studiu swietlik. Potrzebny zatwierdzony kontrakt organizacji i test izolacji. Nie usunięto kontroli. Świeże tabele, bez opublikowanych profili.
- Cloud II • „Ja” przejściowo wyświetla „Mój tydzień” podczas ładowania. Pierwsze kliknięcie czatu przy przejściu po logowaniu raz nie pokazało głosu. Po rejestracji Page.enable i ponowieniu testu działał. Pierwsza próba wyboru Kasi błędnie szukała etykiety Zawodnik przy jednej roli. Naprawione przez użycie Wejdź. Pierwsza próba sprawdzenia globalnego adaptera zakończyła się błędem Runtime.evaluate, poprawiono odczyt przez globalThis i weryfikację po logowaniu.
- Cloud III • z sekcji narzędzi otwarto Jezioro Świetlik, pokazany ekran FILIP · WORLD. Brak potwierdzenia renderowania pełnej trasy. Ograniczenia urządzeń bez zmian.
- Próbna baza syntetyczna powstała od zera. Generator obsłużył 1077 zdarzeń. Odczyt Heritage 21 relacji, 21 wpisów, 12 komentarzy. Otworzono aktualności i znajomych w obie strony. Brak próby wspólnego wydarzenia. Kasia 31 ze 131 widocznych odznak. Otworzono kalendarz, analizę i formularz Dodaj bez zapisu treningu. Ulica Fabianka otwiera się bez sumy i bez automatycznego zapisu na akcję.
- Próba pytania Co dzisiaj biegam? w głównym czacie Filipa przez Chrome z interfejsem automatyzacji. Odpowiedź wskazała 5,5 km, jutro 8 km. Zdarzenie syntezy po 1208 ms, wymagany odsłuch człowieka. Głos każdego nowego czatu domyślnie wyłączony. Rozmowa testowa może pozostać w historii syntetycznej. Na Windows wcześniej wystąpił błąd generatora innej wersji, bez kopiowania tych danych do PF.

🟠 ASTRA LOKALNA  
OPERATION PRODUCT FIRST  
One App, One Wiesław  
Wersja Centrum: 25abba90  
Wersja One: fe62012a  
Stan głosu: lokalna synteza, bez odsłuchu człowieka  
Stan mikrofonu: wyłączony  
Stan telefonu: brak odbioru  
Status: laboratorium, BLOCK dla Bety  
Następny krok: odbiór Filipa i poprawka Identity
