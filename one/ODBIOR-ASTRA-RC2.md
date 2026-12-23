# Odbiór Astry • osobna gałąź codex/astra-one-rc2

Centrum na pulpicie uruchamia **wyłącznie** nominację a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da w laboratorium. Poniższe poprawki do przeglądu nie zmieniają jej ani gałęzi Klaudiusza.

## Przyjęte i sprawdzone

- A5, A9 • convergence-cel sprawdza tygodnie, konflikty i historię po zmianie trenera.
- A21, A24 • convergence-studio, klub i platforma sprawdzają wzory, wejścia i sesje. Zachowano implementacje z nominacji.
- A31 • zachowano obsługę SAVEPOINT. Próba „ktoś czyta bazę” potwierdziła odmowę i kolejny trwały zapis. Próba działającego hostingu wymaga powtórki na systemie obsługującym synchronizację katalogów.
- A4, A23 • b0590896a7c09a47d7f69124453fcbcb17a57563. Genesis podaje zakresy. One ogranicza wyniki raportów i pomiarów, zanim trafią do HTTP. Zaktualizowano cele mutacji, pełnych mutacji nie wykonano. Filtr profili na listach pozostał w adapterze Genesis. Windows używa python.exe z opcją -I. W próbie serwera po nieudanym starcie zamykane są uchwyty SQLite.
- A26 • 30782b623a77fe766b96bb454faf9c6022be7fb4. Minione terminy bez otwartej sesji trafiają do zwijanego archiwum. Liczenie według Warszawy w chwili operacji. Po restarcie i ponowieniu 263 pozycje, 19 archiwalnych. Archiwum pozostaje w odpowiedzi studio, bez paginacji.
- A25, A30 • odbior-astra sprawdza zakaz importu próbek, pustą historię i oznaczenia w trybie beta, ukrywanie formularza, powrót niezapisanego tekstu, odrzucenie po wylogowaniu i archiwum. Chrome 390 × 844, zdarzenie widoczności symulowane. Pełny kontekst na osobnej linii. [Profil](astra-profil.png) i [archiwum](astra-archiwum.png) pokazują wyłącznie syntetyczny test flagi beta. Nie oznaczają odbioru Bety.

## Powtórzenie z katalogu repozytorium

Windows, Node v24.12.0, Chrome, lokalne Three 0.180.0 i obiekt Git Next wymagany przez przygotuj. Polecenia wykonywać po kolei.

```
node one/przygotuj.mjs
node --test --test-concurrency=1 one/archiwum-terminow.test.mjs one/convergence-b10.test.mjs one/convergence-live.test.mjs one/convergence-fit.test.mjs one/convergence-cel.test.mjs one/convergence-studio.test.mjs one/convergence-rc2.test.mjs one/convergence-aplikacja.test.mjs one/klub.test.mjs one/platforma.test.mjs
node --test --test-name-pattern="ktoś czyta bazę" one/hosting-kopie.test.mjs
node --test one/convergence/odbior-astra.mjs
node --test --test-name-pattern="poza laboratorium nie ma|inny program czyta bazy" one/hosting-gospodarz.test.mjs
```

Na 30782b62 składniki 27/27, testy celowane 71/71 bez pominięć, kopia 1/1. Wcześniej B10 zwracał 415, a po pierwszej zmianie 2/69 prób zgłosiły EPERM sprzątania plików po celowo błędnym starcie. Oba problemy poprawiono. Ostatnie polecenie 0/2, EPERM fsync w hosting/kopie.mjs także poza sandboxem. Nie pominięto synchronizacji. Próba Chrome po korekcie CSS przeszła poza sandboxem, po dwóch wcześniejszych timeoutach Runtime.evaluate w sandboxie. Brak Playwright dla proba-telefonu.py. Nie wykonano pełnej regresji, kwalifikacji telefonu ani długiej utraty sieci. Kolejny krok to dwa testy hostingu na Linux oraz mutacje.
