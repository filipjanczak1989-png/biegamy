# Odbiór: Astra III i Janusz

Wszystko działa bez klucza i bez internetu. Potrzebny Node.js 24. Testy samego One wymagają strefy `TZ=Europe/Warsaw`.

```bash
node wieslaw-lab/pomocnik/przygotuj-one.mjs /tmp/one-pomocnik
```

```bash
cd wieslaw-lab && ONE_POMOCNIK=/tmp/one-pomocnik node --test --test-timeout=60000 pomocnik/*.test.mjs towarzysz/*.test.mjs
```

Bez `ONE_POMOCNIK` próby na prawdziwym One są pomijane z jawnym powodem, a nie zaliczane.

| Plik | Co bada |
|---|---|
| `one.test.mjs` | włączenie, brak usługi, zabity i zatrzymany proces, restart, zmiana osoby, ochrona, usunięcie konta, plan |
| `przerwania.test.mjs` | wyłączenie, cofnięcie zgody i przerwanie w połowie odpowiedzi i odczytu; sen 2 minuty i 10 godzin |
| `pamiec.test.mjs` | pełny cykl życia informacji |
| `doreczenie.test.mjs` | odpowiedź, której nikt nie odebrał, także po awarii procesu |
| `rozmowa.test.mjs` | pytania wieloturowe, źródła, milczenie, dygresje, rozmowa a polecenie |
| `glos.test.mjs` | stan ust, trzy warianty, lokalny silnik |
| `kasa.test.mjs`, `operator.test.mjs` | rezerwacje po awarii, limity, wyłączenie AI |
| `zrodla.test.mjs` | sumy kopii Sports Brain, jeden spis plików |

## Astra III: co warto zaatakować

- własny model przez `swiatPomocnika(t, {model})` w `swiat.mjs`; każde żądanie jest zapisane,
- wolny model i zmiana zgody, osoby albo karty w trakcie,
- SIGKILL i SIGSTOP usługi w dowolnej chwili,
- na prawdziwym Windows: potok, uśpienie, słuchawki.

## Janusz

Bank pozostaje prywatny. Rozmowę można prowadzić przez polecenie `czeslaw` w One z łatką albo przez `serwerPomocnika`. Wyniki bez żywego Haiku mówią o regułach, narzędziach i kontroli odpowiedzi, nie o jakości modelu.

Wyniki: [wyniki/WYNIKI.md](wyniki/WYNIKI.md).

Te próby pisał autor kodu. Niezależnym potwierdzeniem nie są.
