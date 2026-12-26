# Przekazanie do Astry Cloud I

Plik one/delivery/nominacja.json jest lokalną nominacją, zakotwiczoną przez pełny SHA w rc2.mjs. Kontrole push dla tego SHA sprawdzono przez GitHub. Integrator powinien publikować te same pola we wspólnym repo wraz z nominacją, bez sekretów. Zmiana numeru w odpowiedzi sieciowej nie autoryzuje uruchomienia. Przy przejęciu kolejnego manifestu sprawdzić autora, pochodzenie i związanie przebiegów z SHA oraz właściwą gałęzią. Zatwierdzić oddzielną zmianę lokalnej listy. Nie połączono dotąd automatycznego pobierania z autoryzowanym kanałem manifestów.

Sprawdzenie przy starcie i co godzinę wykonuje git ls-remote. Brak uprawnień lub sieci nie blokuje startu. Liczba zmian i log wymagają dostępnych obiektów Git. Nowa gałąź rozwojowa wymaga odrębnej nominacji. Sprawdzaj testy poleceniem node --test --test-concurrency=1 one/delivery/operator.test.mjs one/delivery/gotowosc.test.mjs one/delivery/aktualizuj.test.mjs one/delivery/start-centrum.test.mjs. Próby odbior-wersji.mjs, odbior-tras.mjs i glos-odbior.mjs wymagają osobnego katalogu zrzutów w AUDIT. Wykonuj kolejno.

━━━━━━━━━━━━━━━━━━━━━━━━━━
🟠 ASTRA LOKALNA
Windows • Centrum • Mobile Alpha
Projekt: BiegaMy One
Etap: Konsolidacja Centrum
Wersja: ffaa4a8f127fcf67caa9add7e4b688ebece015dc (One)
Status: Odbiór lokalny, telefony wstrzymane
Następny krok: Nominacja integratora i kwalifikacja połączenia HTTPS
━━━━━━━━━━━━━━━━━━━━━━━━━━