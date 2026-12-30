# Brama modelu: gotowość na Claude Haiku i przyszłego Bielika

Stan: kontrakt i implementacja laboratoryjna (`adapter/brama.mjs`). Bez kluczy, bez sieci, bez płatnych wywołań.
**Wszystkie przebiegi używają symulatora. Nie są dowodem jakości Haiku.** Jakość prawdziwego modelu: INCOMPLETE do czasu próby z kluczem po stronie integratora.

## Zasada

Klucz dostawcy istnieje tylko na serwerze. Urządzenie rozmawia z bramą, brama z dostawcą. Model nie decyduje o zdrowiu, uprawnieniach ani planie: te decyzje zapadają przed bramą i po niej, lokalnie.

## Kolejność w bramie (`wieslaw-brama-modelu-v1`)

1. **Koperta**: znany cel (`rozumienie`, `wypowiedz`, `rozmowa`), kontekst pasuje do celu, rozmiar w limicie.
2. **Prywatność**: całe żądanie jest odrzucane, jeśli zawiera pole z listy zakazanych (trasa, punkty, GPS, audio, e-mail, telefon, zdrowie, objawy, leki, alarm, tokeny) albo treść wyglądającą na adres e-mail, telefon, współrzędne czy klucz. Odrzucenie, nie ciche przycięcie.
3. **Limity na osobę**: 6 wywołań na minutę, 120 dziennie, 0,02 USD dziennie, 0,30 USD miesięcznie. Liczniki są osobne dla każdej osoby.
4. **Dostawca**: lista od podstawowego; awaria przełącza na następnego. Po trzech awariach z rzędu dostawca ma minutę przerwy.
5. **Walidacja odpowiedzi**: długość, żadnej liczby spoza przekazanych faktów (cel `wypowiedz`), żadnej diagnozy ani dawkowania, żadnych danych osobowych.
6. **Dziennik**: skrót konta, cel, dostawca, tokeny, koszt, wynik. Bez treści pytania i odpowiedzi.

Każda odmowa ma `lokalnie:true`: Wiesław odpowiada wtedy ścieżką lokalną („tego teraz nie sprawdzę…”), a dane sportowe i komunikaty biegu działają bez zmian.

## Minimalny kontekst

`kontekstMinimalny()` buduje to, co wolno wysłać:

| Cel | Tury rozmowy | Fakty | Pamięć |
|---|---|---|---|
| rozumienie | do 4 ostatnich, bez wątków zdrowotnych | brak | brak |
| wypowiedz | brak | tylko fakty do tej odpowiedzi (do 24) | brak |
| rozmowa | do 6 ostatnich, bez wątków zdrowotnych | brak danych sportowych | do 5 wpisów objętych zgodą, bez klasy „zdrowie” |

Dostawca nie dostaje identyfikatora konta, tylko skrót z solą serwera.

## Wymienność dostawcy

Dostawca to obiekt `{nazwa, wywolaj(zadanie), cennik, symulacja}`. Haiku i Bielik różnią się tylko transportem i cennikiem; reguły bramy są wspólne. Zgodne z opisem dostawców w `one/modele/dostawcy.mjs` i z `adapter/modele.mjs`.

## Zgodność z bramą One

One ma własny kontrakt (`one/BRAMA-AI-KONTRAKT.md`): `bramaAI().wywolaj({podmiot,cel,dostawca,dane,pytanie,chronione})`. Odwzorowanie:

| Tu | W One |
|---|---|
| `podmiot` | `podmiot` |
| `cel` | `cel` (`rozumienie`, `wypowiedz`; `rozmowa` do dodania albo pod `czeslaw`) |
| `kontekst.fakty`, `kontekst.tury`, `kontekst.pamiec` | `dane` |
| `kontekst.pytanie` | `pytanie` |
| lista zakazanych pól | `chronione` |

Ten moduł nie zastępuje bramy One. Jest propozycją reguł, które brama One powinna spełniać dla Wiesława, razem z testami (`egzamin3/trener.test.mjs`, część „brama”). Podłączenie: integrator.

## Koszty

Cennik i scenariusze: `KOSZTY.md` (bez zmian w tej turze). Twardy sufit na osobę wynika z limitów bramy: 0,30 USD miesięcznie.
Tryb trenera, rytuał dnia, Studio, komunikaty biegu i adapter Cloud II nie wołają modelu: koszt 0.

## Czego nie da się potwierdzić bez klucza (INCOMPLETE)

- jakość i styl odpowiedzi Haiku po polsku,
- rzeczywiste czasy odpowiedzi i częstość odmów,
- rzeczywiste zużycie tokenów i działanie pamięci podręcznej dostawcy,
- Bielik: nie ma jeszcze dostawcy do podłączenia.
