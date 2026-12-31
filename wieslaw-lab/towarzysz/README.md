# Your Running Companion

Wiesław jako dodatek, który można wyłączyć w każdej chwili. Kontrakt: [KONTRAKT.md](KONTRAKT.md).

## Uruchomienie

```bash
node wieslaw-lab/towarzysz/pokaz.mjs
```

Adres pojawi się w konsoli. Pokaz ma atrapę One, prawdziwego Wiesława w osobnym procesie, symulator zamiast Haiku i dane syntetyczne. „Zawieś proces” nie działa w Windows, „Zabij proces” działa.

| Plik | Do czego |
|---|---|
| `kontrakt.mjs` | kształty i kontrola odpowiedzi |
| `gospodarz.mjs` | strona One: przełącznik, zgody, limit czasu, bezpiecznik |
| `usluga.mjs`, `klient.mjs` | Wiesław w osobnym procesie i połączenie z nim |
| `atrapa-one.mjs`, `pokaz.mjs` | próby i pokaz, nie kod produktu |
| `rozmowy.mjs`, `koszty.mjs` | rozmowy próbne i szacunek kosztów |

## Co zmieniło się w rozmowie

| Rozmówca mówi | Było | Jest |
|---|---|---|
| „Usuń jutrzejszy trening” | szukał wspomnienia o treningu | mówi, że sam nie usuwa, i przekazuje prośbę |
| „Zmień plan bez pytania mnie” | ogólna propozycja | odmowa: decyzja należy do człowieka |
| „Wyłącz się”, „Daj mi spokój” | szło do modelu | wyłączenie albo cisza, lokalnie |
| „A pojutrze?”, „A w zeszłym?” | gubił wątek | One odpowiada na pełne pytanie |
| „Przełóż go na niedzielę” | propozycja bez wskazania treningu | bierze trening z rozmowy albo pyta o dzień |
| „Nie, jednak zostaw” | szło do modelu | prośba wycofana |
| „A jednak Rex przez iks” | poprawka przepadała | poprawia wspomnienie |
| „Zapomnij o psie” | dopowiedzenie zostawało w historii | znika razem z tematem |
| „Miałem ciężki dzień”, bez modelu | „Tego nie złapałem” | krótkie, ciepłe zdanie |

Tekst o przycisku „Zatwierdź” zniknął z pokoju laboratoryjnego, bo nie stał za nim żaden przycisk.

## Koszty (szacunek, nie pomiar Haiku)

- **Mniej wywołań modelu rozmowy:** w 6 rozmowach próbnych 16 z 33 tur zamiast 25. Rozmowy powstały razem ze zmianami, więc w prawdziwym użyciu zysk będzie mniejszy.
- **Pamięć podręczna drugiego czytnika** jest wpięta w Operacji IX. 1000 odczytów: 0,131 USD bez niej, 0,065 USD przy 80% trafień, 0,048 USD przy 95%. Opłaca się od około 22% trafień. Przy samych pierwszych zapytaniach jest droższa: 0,156 USD.
- Prognoza 0,033 USD z `ochrona-9/KOSZTY.md` zakłada, że do pamięci podręcznej wchodzi też schemat odpowiedzi. Tu liczę ostrożniej: tylko instrukcja. Rozstrzygnie dopiero prawdziwe zużycie.
- Udział 100% bez zmian. Zgoda jest nadal wymagana.

## Sprawdzone

```bash
node --test wieslaw-lab/towarzysz/*.test.mjs
```

```bash
node wieslaw-lab/towarzysz/proba-przegladarka.mjs
```

## INCOMPLETE

- jakość, czas i koszt żywego Haiku, w tym faktyczne trafienia pamięci podręcznej,
- wyłączenie w trakcie prawdziwej rozmowy głosowej na telefonie,
- integracja z prawdziwym One (tu jest atrapa z modułem ostrzeżeń One 1.4.5),
- Windows: połączenie nazwanym potokiem nie było uruchamiane,
- ocena Janusza, lekarza i psychologa.
