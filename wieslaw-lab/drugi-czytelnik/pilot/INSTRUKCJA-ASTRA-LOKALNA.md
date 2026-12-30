# The Second Reader: instrukcja dla Astry Lokalnej (Windows)

Cel: jeden płatny przebieg egzaminu drugiego czytelnika na Twoim komputerze, z limitem 2 USD. Dane są wyłącznie syntetyczne.

Skrypt PowerShell nie był uruchamiany na Windows (powstał w środowisku Linux). Sam biegacz `uruchom.mjs` jest sprawdzony na Linuksie, także na ścieżce płatnej ze sztucznym transportem. Jeśli skrypt zawiedzie, użyj poleceń z sekcji „Bez skryptu”.

## Zasady

- Klucza API nie wpisuj do żadnego pliku, do rozmowy ani do repozytorium. Skrypt pyta o niego bez echa i usuwa go z pamięci procesu po zakończeniu.
- Nie zmieniaj plików zestawów (`kontrola6/kontakt-d.mjs`, `kontakt-e.mjs`) ani plików wyników.
- Pierwszy plik wyniku zostaje bez poprawek, niezależnie od tego, co pokaże.
- Zalecany osobny klucz tylko do tego pilotażu, unieważniony po przebiegu.

## Przed startem

1. Node.js w wersji 22 lub nowszej: `node --version`.
2. Pobierz gałąź `claude-cloud/your-running-companion`.
3. W Claude Console sprawdź w ustawieniach rozliczeń, że automatyczne doładowania są wyłączone.
4. Otwórz PowerShell w katalogu `wieslaw-lab\drugi-czytelnik\pilot`.

Jeśli PowerShell odmawia uruchamiania skryptów, zezwól tylko w tym oknie:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

## Trzy kroki

**Krok 1. Próba bez sieci i bez klucza.** Powinna wypisać dwa wiersze z wariantem A: zestaw D 92 z 162, zestaw E 93 z 160.

```powershell
.\uruchom-windows.ps1 -Tryb na-sucho
```

**Krok 2. Jedno zapytanie kontrolne.** Sprawdza dostęp do modelu i kształt zapytania. Koszt poniżej 0,001 USD.

```powershell
.\uruchom-windows.ps1 -Tryb kontrola
```

Dobry wynik: wiersz `model dostępny: claude-haiku-5-5`, potem `kontrola: {"stan":"ok",…}` z liczbą tokenów i kosztem. Jeśli zobaczysz `PRZERWANO` albo `stan":"awaria"`, zatrzymaj się i przekaż dokładny komunikat. Nie uruchamiaj kroku 3.

**Krok 3. Cały egzamin.** Około 500 zapytań, górna prognoza kosztu 0,11 USD, kilka do kilkunastu minut.

```powershell
.\uruchom-windows.ps1 -Tryb platny
```

## Zatrzymanie i wznowienie

- **Zatrzymanie:** utwórz pusty plik `STOP` w katalogu `pilot` albo naciśnij Ctrl+C. Żadne następne zapytanie nie wyjdzie.
- **Wznowienie:** usuń plik `STOP` i uruchom krok 3 jeszcze raz. Odpowiedzi już opłacone są w `postep-pilotazu.json` i nie są płacone drugi raz. Wydatki sumują się w `ksiega-pilotazu.json`.
- **Limit:** biegacz rezerwuje koszt przed każdym zapytaniem i odmawia, gdy suma przekroczyłaby 2 USD. Limitu powyżej 2 USD kod nie przyjmie. Nie ma automatycznych ponowień.
- Plików `ksiega-pilotazu.json` i `postep-pilotazu.json` nie usuwaj między uruchomieniami: usunięcie księgi zeruje licznik wydatków.

## Co odesłać

Z katalogu `wieslaw-lab\wyniki\drugi-czytelnik`:

- `2-PRZEBIEG-platny.json` — pełny wynik,
- `2-PRZEBIEG-platny.md` — krótki raport: warianty A, B, C, tokeny, koszt, opóźnienia, awarie, koszt miesięczny,
- `2-PRZEBIEG-kontrola.json`,

oraz `pilot\ksiega-pilotazu.json`. Żaden z tych plików nie zawiera klucza. Zawierają liczby i treść syntetycznych zestawów. Dodatkowo podaj kwotę, o którą zmniejszyło się saldo kredytu w Console: to potwierdzi, że model jest objęty promocją.

## Bez skryptu

```powershell
npm ci
```

```powershell
$s = Read-Host 'Klucz API' -AsSecureString; $env:ANTHROPIC_API_KEY = [System.Net.NetworkCredential]::new('', $s).Password
```

```powershell
$env:WIESLAW_LAB_PLATNE = 'tak-place'
```

```powershell
node uruchom.mjs --tryb kontrola --wynik ..\..\wyniki\drugi-czytelnik\2-PRZEBIEG-kontrola.json
```

```powershell
node uruchom.mjs --tryb platny --limit 2 --wynik ..\..\wyniki\drugi-czytelnik\2-PRZEBIEG-platny.json
```

```powershell
Remove-Item Env:ANTHROPIC_API_KEY, Env:WIESLAW_LAB_PLATNE
```

## Komunikaty

| Komunikat | Znaczenie |
|---|---|
| `PRZERWANO: brak ANTHROPIC_API_KEY…` | klucz nie trafił do środowiska procesu |
| `PRZERWANO: API 401…` | klucz nieprawidłowy albo unieważniony |
| `PRZERWANO: API 404…` | model niedostępny dla tego konta |
| `Zapytanie kontrolne nieudane (transport:400)` | API odrzuciło kształt zapytania; przekaż komunikat, nie ponawiaj |
| `PRZERWANO: prognoza … przekracza pozostały budżet` | zestaw nie wystartował, nic nie wysłano |
| `PRZERWANO: plik STOP istnieje` | usuń plik `STOP`, żeby wznowić |
