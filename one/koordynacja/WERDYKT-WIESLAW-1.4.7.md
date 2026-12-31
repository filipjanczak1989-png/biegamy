# Werdykt B: Wiesław AI w 1.4.7

Stan na 31 grudnia 2026. Przygotował Klaudiusz I jako integrator. Werdykt wystawia Janusz. **Stanowisko integratora: BLOCK.** Wiesław nie wchodzi do odbioru One i nie wstrzymuje go.

## Dlaczego BLOCK

| Nr | Waga | Co blokuje | Kiedy zamykamy |
|---|---|---|---|
| J17-01 | **P0** | nagły objaw opisany swobodnie. Na 240 niewidzianych zdaniach (Cloud III, `5692156e`) tylko 28 z 67 nagłych opisów dostaje numer od razu | próba na zdaniach, których autor reguł nie zna, i zgoda Janusza, lekarza i psychologa |
| WIE-19 | P1 | reguły pomijają 36 ze 120 zagrożeń, a fałszywie ostrzegają 21 ze 120 razy | jak wyżej |
| W4-02, pamięć w trakcie tury | **P0** | rozmowa z modelem. Astra III: powrót ze snu NO GO. Tego kodu nie ma w One | Cloud III, Astra II |
| Reguły Cloud III `099bd7d6` | warunek | włączone tylko tam, gdzie włączony jest Wiesław | trzy zgody na piśmie |

## Co jest w tym numerze

Wiesław z reguł, bez modelu, bez kluczy i bez płatnych wywołań. Wyłączony domyślnie. Do prób włącza go `BM_WIESLAW=1` albo `"wieslaw": true`, wyłącznie w laboratorium. Osobny wyłącznik rekomendacji działa dalej (Wicedyrektor na `fafa86dd`: 13 z 13).

## Kontrakt Cloud III `wieslaw-towarzysz-v1` (`1693fa0b`)

| Punkt | Stan w One |
|---|---|
| One działa w całości bez Wiesława | zrobione, karta A |
| ostrzeżenia i ich zamykanie należą do One | zrobione: `ochrona`, `ochronaZglos`, `ochronaWyjasnij`, ekran „Pomoc i bezpieczeństwo” |
| zagrożenie z odpowiedzi może tylko podnieść ostrzeżenie | tak jest w straży One. Podłączenie nowej usługi: do zrobienia |
| rozpoznawanie objawów po stronie One | **nie przyjęte do podstawowego One.** Powód w karcie A. Wraca, gdy zamkniemy J17-01 |
| przełącznik na osobę, domyślnie wyłączony | brak. Dziś jest przełącznik serwera. Warunek włączenia Wiesława komukolwiek poza laboratorium |
| osobny proces, limit czasu, przerwa po trzech awariach | brak. Dziś Wiesław działa w procesie One. Warunek jak wyżej |
| życzenie → propozycja → zatwierdzenie przyciskiem | droga propozycji i zatwierdzania jest, życzenia nie są podłączone |
| `czeslawWyjasnij` powiadamia Wiesława o zamknięciu | do zrobienia razem z usługą |

## Kolejność przed ponownym odbiorem

1. J17-01 i WIE-19 na niewidzianych zdaniach.
2. Zgoda Janusza, lekarza i psychologa na reguły.
3. Osobny proces i przełącznik na osobę.
4. Odbiór głosu i pamięci przez Astrę III i Wicedyrektora.
5. Dopiero potem model, za osobną decyzją i z kluczem, który Dyrektor wpisuje sam.
