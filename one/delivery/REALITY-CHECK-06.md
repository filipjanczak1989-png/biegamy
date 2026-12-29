# REALITY CHECK 06 • odbiór z urządzeń

## Próba bez terminala po dopuszczeniu

Centrum → Telefony Filipa i Kasi. Poczekaj na potwierdzenie usługi. Zeskanuj adres bez kodu dostępu. Chrome na Androidzie → Dodaj do ekranu głównego → Zainstaluj. Safari na iPhonie → Udostępnij → Do ekranu głównego → Otwórz jako aplikację internetową. Otwórz ikonę. Każda osoba pobiera swój oddzielny kod z Centrum i wpisuje go w ciągu dwóch minut. Sprawdź imię i rolę na ekranie. Nigdy nie omijaj ostrzeżeń o certyfikacie. Nie fotografuj zaproszenia. Gdy Centrum informuje o blokadzie, nie ma jeszcze usługi do skanowania.

Filip dodaje przykładowy bieg, Kasia inny. Zamknijcie aplikację i otwórzcie ją z ikony. Każde widzi własny zapis. Jedna osoba zostawia otwarty szkic, druga przyjmuje aktualizację. Sprawdźcie, że szkic nie zniknął. Dopiero po zapisie lub świadomym odrzuceniu szkicu zaktualizujcie drugie urządzenie. Nie usuwajcie aplikacji. W razie rozbieżności pozostawcie szkic i zgłoście ekran oraz godzinę bez prywatnych danych.

## Odbiór powiadomień

Wymagane są stabilny origin HTTPS, aktywny worker z obsługą push i notificationclick, zgoda po geście właściciela, odrębna subskrypcja przypisana do urządzenia i konta, backend z chronionym kluczem VAPID oraz łączność wychodząca do usługi push przeglądarki. Nie potrzeba publicznego portu na komputerze do samego wysyłania powiadomień. Otwierany link wymaga dostępu do One. Na iOS/iPadOS od 16.4 sprawdzaj z ikony aplikacji internetowej. Na Androidzie sprawdź Chrome, uprawnienie witryny oraz ustawienia powiadomień systemowych. Zablokowany ekran i tryb skupienia mogą zmienić prezentację. Źródła [WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) oraz [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API).

Kod push.mjs zawiera obsługę dostawców. Sam plik nie dowodzi konfiguracji nadawcy ani aktywnej subskrypcji. Nie przekazuj adresów subskrypcji, kluczy ani treści użytkownika do Centrum. Próba wymaga dostępności infrastruktury i decyzji właściciela telefonu. Obserwacja samego zdarzenia w workerze nie potwierdza dostarczenia.

- Na obu urządzeniach osobno zacznij bez zgody. Odmowa nie może blokować logowania. Po zgodzie nadaj jedno neutralne zdarzenie z konta testowego, np. „Nowość w BiegaMy”. Zapisz lokalną godzinę nadania, odbioru i otwarcia. Odbiorca tylko właściwy. Po dotknięciu oczekuj właściwego ekranu, a po wygaśnięciu sesji najpierw uwierzytelnienia.
- Powtórz z zamkniętym oknem, po zablokowaniu telefonu na 6 minut, po aktualizacji i po restarcie. Odłącz Wi-Fi, oddzielnie sprawdź LTE i całkowity brak sieci. Po wznowieniu oceń kolejność, duplikaty oraz wygaśnięcie. Nie zakładaj natychmiastowego dostarczenia.
- Cofnij powiązanie jednego testowego urządzenia. Następna wiadomość nie może zostać skierowana do odwołanej subskrypcji. Sprawdź usuwanie subskrypcji po 404/410 i brak wycieku po zmianie konta. Druga osoba nadal powinna otrzymywać swoje zdarzenia. Wymaga współpracy integratora.

## Import, OCR i schowek

Wykorzystaj wyłącznie próbki z pakietu odbiorowego. Nie otwieraj prywatnej galerii, plików ani schowka w automacie. Właściciel wykonuje wybór i ręczne wklejenie. Nie przesyłaj zdjęć z danymi osobowymi. Przy braku wejścia zgłoś „niedostępne” wraz z nazwą widoku.

1. Windows Chrome • wybór pliku i anulowanie, potem obraz z syntetycznym wynikiem. Android Chrome i PWA • wybierz tylko wskazane zdjęcie z galerii. iPhone Safari i PWA • osobno Zdjęcia oraz Pliki. Nie wymagaj aparatu ani dostępu do całej biblioteki.
2. OCR • sprawdź 7,31 km, 00:43:00 i 152 bpm, przecinek i jednostki. Porównaj oryginał, obraz obrócony i ucięty. Niepewne wartości do ręcznego poprawienia. OCR nie może sam zapisać aktywności. Nie akceptuj zmyślonego wyniku przy nieczytelnym źródle.
3. Pliki • sprawdź próbny GPX z trzema punktami na sztucznej trasie, anulowanie, ponowny wybór, odrzucenie uszkodzonej kopii oraz komunikat dla niewspieranego formatu. Dla TCX i FIT użyj zatwierdzonych syntetycznych próbek integratora, jeśli dostarczone. Sprawdź lokalną strefę czasu i brak zdublowania po ponowieniu. Bez zapisu na kontach rzeczywistych.
4. Schowek • skopiuj tylko przykładowy tekst, samodzielnie wklej, sprawdź odmowę, wielowierszowość i format liczb. Dla obrazu wklej ze schowka tylko po świadomym skopiowaniu próbki. Brak obsługi wklejania obrazu nie oznacza braku obsługi wyboru pliku. Po zmianie konta nie może pojawić się cudzy szkic.
5. Powtórz w tle ponad 310 s, przerwij sieć przed wysłaniem i w trakcie zapisu, wróć do Wi-Fi. Porównaj liczbę aktywności, wersję planu, konto i zawartość szkicu przed i po. Przy nieznanym wyniku zapisu nie ponawiaj w ciemno. Odmowa aktualizacji musi pozostawić formularz. Powrót wymaga zatwierdzonego manifestu i zgodnej bazy.

## Wybór infrastruktury

Dom • mniejszy koszt usług, dane na komputerze, konieczne zasilanie i utrzymanie DNS, HTTPS oraz zapory. Poza domem brak serwera bez dodatkowej infrastruktury. Prywatny serwer PA3-04b • stabilny adres i zaufane HTTPS, dostęp z LTE bez pozostawiania komputera włączonego. Wymaga kosztu hostingu, odrębnego uwierzytelniania, kopii, ochrony dostępu, ustalenia retencji i odpowiedzialności. Nie przenosić automatycznie laboratoryjnych baz. Zalecany do testów codziennych po odbiorze. Brak wdrożenia i zakupów.

Flaga Chrome host-resolver-rules ogranicza rozwiązywanie nazw poza lokalnym serwerem. To nie jest pełna kontrola całego ruchu. Może kolidować z pobieraniem komponentów i zewnętrznym push. Nie wykazano, że spowodowała brak transkrypcji. [Opis mechanizmu Chromium](https://www.chromium.org/developers/design-documents/network-stack/socks-proxy/). Sama lista adresów w przeglądarce ani CSP nie zapewnia takiego samego ograniczenia DNS. Do zastąpienia potrzebna osobno zweryfikowana izolacja ruchu profilu testowego lub dedykowanego środowiska. Nie nakładać zasad na prywatny Chrome. Bez zmian zabezpieczeń.

ASTRA LOKALNA • ONE APPLICATION
