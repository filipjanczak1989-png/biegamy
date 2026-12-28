# Granice integracji
API 1 i schemat director-iii do odczytu i zapisu. Brak migracji. Używać nowego katalogu syntetycznego. Genesis wyznacza rolę, konto i organizację. Identity inicjalizuje przygotujUlice przy obu wejściach. Zwykłe HTTPS rozmawia z wydawcą logowania. Tylko brama z paraOne publikuje bramaParowania=true i używa cookie tego samego origin z testowym wydawcą loopback. Nie wystawiać serwera wyboru osób w LAN.

Zapis ręczny przez POST /v1, typ zapiszReczny. Ponowienie zachowuje utc, metry, czas i potwierdzam. Nie zgaduj nowej godziny. Sprawdź treningi po utracie odpowiedzi. Konflikt 409 wymaga ponownego odczytu. Rodzaj zapisywany w jednej transakcji. Po zmianie konta, organizacji lub roli nie odtwarzać formularza bez nowego sprawdzenia dostępu.

Wiesław korzysta z jednego portu zamontuj. Wydanie zawiera mowa.mjs i obsługę mobilną. W Centrum dla tego SHA pomiń skrypt glosAlpha z 4c3b49a1. Stary skrypt szuka innej nazwy kontrolki. Nie wstrzykuj drugiego BM_GLOS_LOKALNY. Głos i dyktowanie są odrębnymi możliwościami. Tekst działa bez mikrofonu. Nie włączaj dostawców sieciowych ani zewnętrznego rozpoznawania.

Wersję ustala GET /alpha/release i meta one-alpha. Porównaj sha, build oraz api. PWA przyjmuje wyłącznie spójny zestaw zasobów. Aktualizację i powrót wykonuj według one/alpha/mobile/CLEAN-HOUSE.md, przy rosnącej sequence, odrębnym potwierdzeniu wycofania i bez zmian baz.

Niezapisany bieg (od 1.3.0). Serwer z tożsamością oddaje zawodnikowi klucz poleceniem kluczSzkicu, a przeglądarka trzyma zaszyfrowaną kopię pól do 48 godzin. Plik szkice.klucz powstaje sam przy bazach, BM_ALPHA_DRAFT_SECRET wskazuje inny. Klucza nie wkłada się do paczek ani kopii. Po jego utracie niedokończone biegi na telefonach są nie do odczytania i to jest zamierzone. Urządzenie oznaczone w formularzu jako wspólne nie ma kopii, a jego karta, recepcja i właściciel mają limit 5 minut. Zawodnik i trener odzyskują formularz w tej samej karcie do 12 godzin, zawsze po sprawdzeniu tej samej sesji i uprawnień. Odzyskane pola nie są dowodem zapisu.

Kto dostaje klucz: wyłącznie zawodnik we własnej sesji, w każdym środowisku z nazwą. Trener, recepcja, właściciel i sesja po wylogowaniu dostają odmowę. Pilnują tego izolacja-polecen.test.mjs i uprawnienia-rejestr.json.

Wydanie. GET /alpha/numer oddaje sam numer i sekwencję, a otwarta aplikacja pyta o niego co 20 sekund. Pełny wykaz z /alpha/release pobiera przy zmianie. Pliki spod /alpha/v/{build}/ są niezmienne i zostają w pamięci przeglądarki. Które wydanie jest właściwe, mówi REJESTR-WYDAN.json, a nie kod Centrum. Kontrola działającego One: node one/koordynacja/wydanie.mjs sprawdz <adres>.
