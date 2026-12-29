# One Experience • Zero Dead Ends

B2B-02, warstwa widoków zawodnika. Baza Personal Alpha 1.3.5 d3617f9e8ec7ee3351771a27522d618a5e8830f0. Poprzedni krok b0c2c3e5fcb0025790626756188fada740550dcd. Dla integratora i niezależnej kontroli Astry Cloud IV. Wyłącznie lokalny Director z danymi demonstracyjnymi.

## Co się zmienia

- design3/obszary.css nadaje wspólny wygląd pięciu obszarom, rozróżnia fazy wysiłku, zawija zakładki i usuwa pustą kolumnę profilu. Jasny i ciemny motyw używają tego samego układu.
- design3/motyw.mjs wzbogaca już zamontowany ekran. Korzysta z pf.wroc, oryginalnych pytań, ustawień i stanów adaptera. Brak własnej historii, odpytywania w tle, nagrywania dźwięku lub zapisu transkrypcji. Osobny tryb Porozmawiaj zachowuje automatyczne wysyłanie pełnych pytań. Adapter 1.3.5 sygnalizuje koniec dyktowania przez programowe kliknięcie. Widok przechwytuje je tylko podczas samodzielnego dyktowania. Przed zmianą adaptera trzeba ponowić próbę tej umowy. Docelowo wskazane odrębne zdarzenie gotowej transkrypcji.
- miasto/soul.mjs pobiera imię wyłącznie w widoku dziennym z dostępnego profilu heritage. To dodatkowe żądanie przy otwarciu widoku. Brak pamięci podręcznej między kontami. widok-startu.mjs pokazuje drugą część odprawy, jeżeli pierwsza powtarza plan.
- miasto/identity.mjs pokazuje jeden wybór rozdziału i łączy progi tylko przy jednoznacznym treningu ze zgodnym czasem i dyscypliną. Nie modyfikuje przyznanych medali, dziennika ani rekordów.

## Powtórzenie odbioru

1. Na czystej gałęzi od bazy zastosuj oba kroki w kolejności. Jeśli RC V został już włączony, zastosuj jedynie drugi. Uruchom Node 24.12.0 i testy z katalogu repozytorium.

       node --no-warnings --test one/design3/one-experience/progi.test.mjs one/design3/rc5/odmiana.test.mjs one/identity.test.mjs one/pierwsze.test.mjs one/mowa.test.mjs one/wyglad.test.mjs

2. Uruchom laboratorium według one/product-first/DIRECTOR.md, na własnym SHA tej gałęzi. Sprawdź widoczność faz w dniu interwałowym oraz powrót z historii do planu klawiszem Enter. W profilu sprawdź wszystkie 14 rozdziałów, własne zdjęcie, kontrast i puste konto. Zweryfikuj, że brak portretu nie włącza zastępczej twarzy.
3. Na urządzeniu z lokalnym pakietem PL sprawdź zatrzymanie w połowie zdania, edycję, strzałkę, Enter, odmowę zgody, zmianę karty, przerwanie wypowiedzi i zakończenie rozmowy swobodnej. W drugim koncie nie może być widoczny tekst pierwszej osoby.
4. Sprawdź przywracanie sekcji również po kilku powrotach. Wstecz korzysta z istniejącej umowy jednego kroku. Właścicielem stosu historii i routera pozostaje integrator.

Wycofanie na gałęzi integracyjnej przez git revert numeru drugiego kroku. Jeśli wracasz do czystej 1.3.5, wycofaj następnie także włączenie RC V. Nie ma migracji ani zmian danych.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
