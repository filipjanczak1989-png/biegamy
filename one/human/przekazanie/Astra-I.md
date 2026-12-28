# Astra Cloud I i Wicedyrektor • integracja

Zamrożona wspólna baza codex/one-personal-alpha 6dc69308bc083f9a7c6237d6fa47b196776a35fe. Kod funkcjonalny kończy się na 5334f6e581e865279a76d904e876a74c1bbe411a. Pełny wykaz checkpointów w commits.txt w pakiecie. Żadnych migracji, zmian produkcji ani konfiguracji dostawców. Na nowej gałęzi od wspólnej bazy zastosuj uporządkowane pliki patch/*.patch przez git am albo użyj opublikowanej gałęzi. Nie stosuj obu metod. Przy innej bazie sprawdź konflikty w mowa, widoku, silniku i rejestracji mobilnej. Nie kopiuj całego starego Voice PL. Nie zmieniaj bramy mikrofonu. Materiały one/human pozostają po stronie repozytorium i testów.

Weryfikacja z katalogu one po node instaluj.mjs:

```bash
node --test --test-concurrency=3 czeslaw*.test.mjs tozsamosc-wieslawa.test.mjs alpha-rozmowa.test.mjs mowa.test.mjs glos.test.mjs wieslaw.test.mjs alpha/mobile/*.test.mjs human/*.test.mjs
node --test convergence-sesje.test.mjs izolacja-polecen.test.mjs zgody-osoby.test.mjs
python convergence/proba-dyktowania.py
```

W Cloud instalacja npm nie skończyła się prawidłowo. Wykorzystano identyczną lokalną zależność three ze wspólnego środowiska. node przygotuj.mjs potwierdził 42 składniki, 0 błędów. Wymagane osobne sprawdzenie czystej instalacji. Dla fizycznego testu patrz Lokalna.md. Połączenie HTTP używa dotychczasowych kształtów żądań. Nie dodano opcji dostępu przez sieć. Odbiór fizyczny i CI nie są zastępowane przez lokalne testy.

Wycofanie przed integracją polega na powrocie do osobnej kopii bazy. Po integracji odwróć wyłącznie dedykowany merge przez git revert -m 1 na gałęzi korekty albo nasze commity od najnowszego do najstarszego. Nie wycofuj równoległych prac. Zrestartuj proces testowy, aby wyczyścić ulotny kontekst i powtórz testy sesji.
