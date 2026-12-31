# Kontrakt integracji: Wiesław jako opcjonalny pomocnik One

`wieslaw-towarzysz-v1` • Cloud III • 31.12.2026 • integruje wyłącznie Klaudiusz I

## Zasada

One działa w całości bez Wiesława. Wiesław dostaje tekst i zgody. Oddaje tekst, najwyżej jedno życzenie człowieka i ewentualny poziom zagrożenia. W kontrakcie nie ma operacji, którą mógłby zmienić plan, usunąć trening albo coś zatwierdzić.

| Należy do One | Należy do Wiesława |
|---|---|
| plan, dziennik, powiadomienia | rozmowa po polsku, charakter, humor |
| trening i STOP | pamięć rozmów, za zgodą |
| rozpoznawanie objawów na urządzeniu | drugi czytnik, za osobną zgodą |
| otwarte ostrzeżenia i ich zamykanie | zgłoszenie poziomu, zawsze tylko w górę |
| zgody, uprawnienia, zatwierdzanie | życzenie: słowa człowieka i dzień |

## Kolejność jednej wypowiedzi (`gospodarz.mjs`, strona One)

1. **STOP.** Wykonuje One, nie czeka na nikogo.
2. **Objawy.** Reguły One, także przy wyłączonym Wiesławie.
3. **Przełącznik.** „Wyłącz się” wykonuje One, więc działa też wtedy, gdy proces Wiesława wisi.
4. **Aktywne ostrzeżenie.** Wiesław nie jest pytany.
5. **Wiesław**, z limitem czasu. Odpowiedź przechodzi kontrolę kształtu.
6. **Zagrożenie z odpowiedzi** podnosi ostrzeżenie One zawsze: także z odpowiedzi spóźnionej, odrzuconej i po wyłączeniu. Tekst z takiej odpowiedzi przepada.
7. **Życzenie** trafia do One. Propozycję buduje, sprawdza i daje do zatwierdzenia One.

Wynik to zwykła wartość: `odpowiedz`, `ochrona`, `stop`, `wylaczony`, `niedostepny` albo `przerwana`. Gospodarz nie rzuca wyjątków.

## Wyłączenie

- **Domyślnie wyłączony.** Nieczytelny zapis przełącznika też znaczy „wyłączony”.
- **Działa od razu**, również w środku tury. Cofa obie zgody i czyści bieżącą rozmowę. Zostaje po restarcie.
- **Wspomnienia zostają**, chyba że człowiek wybierze „wyłącz i usuń pamięć”. Gdy Wiesław akurat nie działa, usunięcie jest zapisane i musi się udać, zanim dostanie następne słowo.
- **Ostrzeżenie nie gaśnie** od wyłączenia ani od usunięcia pamięci.
- **Głos (Astra III):** po wyniku `wylaczony` i po `naZmiane` karta kończy sesję, zamyka mikrofon i ucisza lektora. Ponowne włączenie nie uruchamia mikrofonu.

## Awarie

| Co się dzieje | Co widzi człowiek |
|---|---|
| proces zabity, zawieszony, urwane połączenie, śmieci zamiast odpowiedzi | „Wiesław teraz nie odpowiada. Plan, dziennik i STOP działają normalnie.” |
| 3 awarie z rzędu | minuta przerwy, One nie pyta |
| odpowiedź „usunąłem trening” | odrzucona, bo takiej operacji nie ma |
| nieznany poziom zagrożenia | liczy się jak „przerwij” |
| ochrona One nieczytelna | stan „nieznany”, trening czeka |

## Kształty

```text
do Wiesława   POST /tura  {kontrakt, konto, tura, tekst, zgody:{model, ochrona}}
od Wiesława   {kontrakt, tura, tekst, cisza, zrodlo, zagrozenie:{poziom, nr}|null,
               zyczenie:{rodzaj, slowa, zdanie, dzien}|null, cofnijZyczenie,
               sterowanie:'wylacz'|'koniec'|null, odczyt:nr|null, kosztUSD}
```

- `zyczenie.rodzaj`: `zmiana-planu` albo `usun-trening`. Pola spoza listy znikają przy odbiorze.
- `zyczenie.zdanie` jest samodzielne: „Przełóż go na niedzielę” dociera jako „Przełóż trening z jutra na niedzielę”.
- Pozostałe operacje: `odczyt`, `przerwij`, `cofnij-zgody`, `zapomnij`, `sprawa-zamknieta`, `stan`.
- Droga: gniazdo lokalne z prawami 0600, zgodnie z wymaganiem Astry V (osobny proces `m3one-ai`).

## Co zmienić w One

**Dla Klaudiusza I:**

1. **Najważniejsze: rozpoznawanie objawów wyjąć z rozmowy.** Dziś ostrzeżenie powstaje tylko w rozmowie z Wiesławem. Wyłączenie modułu `czeslaw-rozmowa` wyłącza je razem z nim. Notatka do treningu i zamykanie ostrzeżenia muszą działać bez tego modułu.
2. **Przełącznik na osobę.** Dzisiejsze „wylaczone” jest ustawieniem serwera. Potrzebny jest wybór człowieka, domyślnie „wyłączony”.
3. **Życzenie → `czeslawZaproponuj`** ze zdaniem z pola `zdanie`. Zatwierdzenie bez zmian: `czeslawZatwierdz`. Najpierw sprawdzić, czy trening tego dnia istnieje.
4. **`czeslawWyjasnij`** po zamknięciu sprawy woła `sprawaZamknieta`, żeby Wiesław zamknął swoją kopię.
5. **`wieslaw-rekomendacje`** zostaje osobnym wyłącznikiem. Bez niego życzenia o zmianę planu odrzuca One.
6. **Plan i dane sportowe** Wiesław czyta sesją pytającego, jak dziś. Kontrakt nie daje mu szerszego dostępu. W pokazie usługa ma własne dane syntetyczne.

**Dla pozostałych:**

- **Astra II:** przełącznik „Wiesław”, stan „nie odpowiada”, ostrzeżenie widoczne poza ekranem rozmowy.
- **Astra III:** zakończenie sesji głosowej po wyłączeniu.
- **Astra V:** osobny proces, dwie księgi kosztów, brak ponowień po restarcie.

## Znane granice

- Numer sprawy zgłoszonej przez Wiesława żyje w pamięci gospodarza. Po restarcie One ta sama sprawa może pojawić się drugi raz i trzeba ją zamknąć ponownie. Błąd idzie w stronę ostrożności.
- Kontrola „usunąłem trening” jest słownikowa. Prawdziwym zabezpieczeniem jest brak operacji, nie ten filtr.
- Po wyłączeniu w środku odczytu wynik drugiego czytnika nadal może podnieść ostrzeżenie. Tak samo działa Operacja IX.
