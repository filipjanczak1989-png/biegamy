# Pakiet do konsultacji prawnej: zgody i prywatność w BiegaMy One

Przekazanie z 24.12.2026. **Wszystko w tym pakiecie jest projektem. Nic nie jest aktywne i nic nie stanie się aktywne przez samo zatwierdzenie tego pliku.** Aktywacja to osobna zmiana w `one/dokumenty/`, po decyzji Filipa, z własnym odbiorem.

## Co przeczytać, w tej kolejności

| Nr | Plik | Co to jest | Stan |
|---|---|---|---|
| 1 | `one/dokumenty/ZGODY-ZDROWIE.md` | Zgody na dane o zdrowiu, które obowiązują dziś: tętno, odczucia, żywienie | obowiązuje, bez zmian |
| 2 | `one/convergence/PROJEKT-ZGODY-FAZA2.md` | Nowe brzmienia: część wspólna, odczucia, żywienie, nowa kategoria Regeneracja | projekt |
| 2a | `one/convergence/PROJEKT-ZGODY-BOL.md` | Zgoda „Ból i dyskomfort” z pytaniami do prawnika. Jeden ujednolicony projekt z dwóch wersji | projekt |
| 2b | `one/convergence/CYKL-ZGODY.md` | Jak działa cofnięcie i ponowne nadanie zakresu trenerowi. Tło do zdania polityki „Ponowna zgoda nie odsłania tego, co było przed jej cofnięciem” | opis techniczny |
| 3 | `one/convergence/PROJEKT-ZGODY-AI.md` | Siedem zgód na przekazanie danych modelowi AI, po jednej na cel | projekt, z miejscami do uzupełnienia |
| 4 | `one/convergence/DO-KONSULTACJI-PRAWNEJ.md` | Pytania do prawnika w ośmiu rozdziałach, ze stanem faktycznym przy każdym | lista pytań |
| 5 | `one/dokumenty/POLITYKA-PRYWATNOSCI.md`, `REGULAMIN-BETY.md`, `RETENCJA.md` | Dokumenty Bety, do których projekty się odnoszą. 25.12.2026 w polityce doszły dwa akapity w części 11: strona bez połączenia i plan na urządzeniu (pytania w `DO-KONSULTACJI-PRAWNEJ.md`, część 9) | projekty do zatwierdzenia |
| 6 | `one/BRAMA-AI-KONTRAKT.md` | Co technicznie dostaje model i czego nie może. Tło do punktu 3 | opis techniczny |

## Co się stanie po zatwierdzeniu, a co nie

- Zmiana tekstu zgody zmienia jej wersję. Nikt nie dostaje nowej zgody automatycznie i żadna wcześniejsza zgoda się nie rozszerza. Osoba zobaczy nowy tekst i zdecyduje od nowa. Do tego czasu One nie przyjmuje nowych danych tej kategorii i nie pokazuje ich trenerowi.
- Regeneracja (sen, HRV, tętno spoczynkowe) oraz zgłoszenia bólu są dziś zamknięte w Becie, bo nie mają zatwierdzonych rozdziałów.
- Zgody na AI nie mają dziś ekranu, serwer ich nie przyjmuje, a brama AI odmawia wszystkim. Zatwierdzenie tekstu tego nie zmienia. Potrzebne są jeszcze: decyzja o dostawcy, umowa powierzenia, zmiana zdania „nie przekazujemy modelom AI” w obowiązujących zgodach, ekran i niezależny audyt.

## Zabezpieczenia przed przypadkową aktywacją

- One wczytuje teksty wyłącznie z `one/dokumenty/`. Projekty leżą poza tym katalogiem.
- Tekst zgód na AI ze słowem PROJEKT albo z miejscem w nawiasie kwadratowym jest odrzucany przez kod.
- Próba w `zgody-osoby.test.mjs` pada, jeśli jakikolwiek plik produktu sięgnie po projekt albo jeśli w `one/dokumenty/` pojawi się tekst zgód na AI.

## Decyzje, których potrzebujemy od Filipa po konsultacji

1. Zatwierdzenie albo poprawki tekstów z punktów 2 i 3.
2. Dostawca modelu, kraj przetwarzania, okres przechowywania.
3. Odpowiedzi na pytania z punktu 4, w szczególności: notatki trenera, mała akcja charytatywna, rozmowa po usunięciu konta, przechowywanie zgłoszeń.
