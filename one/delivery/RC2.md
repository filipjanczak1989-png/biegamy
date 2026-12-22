# Odbiór lokalny RC2

Zamknij stare okno Centrum. Otwórz skrót **BiegaMy Centrum** na pulpicie i kliknij **Uruchom RC2**. W oknie Chrome wybierz **Kontekst**. Zrzuty przedstawiają [trenera](rc2-0.png), [właściciela](rc2-1.png) i [zawodnika](rc2-2.png). Po wylogowaniu zamknij okno RC2 i uruchom je ponownie.

Centrum 0227839df1ceed393c4af431f38208bf92427ce8 uruchamia lokalny, syntetyczny wariant laboratorium z oddzielnego katalogu one/.odbior/rc2-a6ebcaa7 na a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da. Zmiana SHA lub brudne drzewo blokują start. Nie jest to odbiór Bety. W razie zajętego portu 8191 startuje aplikacja bez symulatora zegarka. W próbie na Windows port był zajęty. W tym wydaniu dekoder zdjęć wywołuje python3, co na tym komputerze powoduje HTTP 415. Poprawki do weryfikacji są oddzielnie na codex/astra-one-rc2.

Próba lokalna z gotową kopią i Chrome
```
node --test --test-concurrency=1 one/.odbior/centrum-0227839df1ce/one/delivery/rc2.test.mjs one/delivery/centrum.test.mjs
```
Wynik 6/6. Próba sprawdza start przez Centrum, sesję i przełączanie widoków. Nie kwalifikuje wszystkich funkcji ani sprzętu. Poprzedni skrót zachowano w katalogu dostarczonego Centrum.
