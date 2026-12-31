# Ekonomia

Długości zmierzone na żądaniach prawdziwego silnika do atrap: rozmowa z 21 wypowiedzi, wszystkie zgody włączone. **Dolary są przeliczeniem, nie rachunkiem.** Przyjąłem 2,2 znaku na token, 60 tokenów odpowiedzi i cennik Haiku 5.5 z 30.12.2026. Surowy wynik: `wyniki/ekonomia.json`.

| Pozycja | Zmierzone | USD |
|---|---|---|
| Obsługa lokalna (plan, sumy, źródła, polecenia pamięci) | 7 z 21 wypowiedzi | 0 |
| Rozmowa z modelem | 14 wywołań, średnio 7 232 znaki | 0,00036 za wywołanie |
| … w tym stała instrukcja | 5 047 znaków | |
| … w tym historia rozmowy | średnio 1 177, najwięcej 1 489 znaków | |
| Drugi czytnik | 21 wywołań, średnio 2 501 znaków | 0,00013 za wywołanie |
| Pamięć podręczna dostawcy | stały początek 5 047 znaków | prognoza: 58% taniej za wywołanie |
| Pamięć długoterminowa | średnio 255, najwięcej 1 261 znaków | 0,00001 za wywołanie |
| Narzędzia Sports Brain | bez modelu | 0 |
| Diagnostyka | bez modelu | 0 |
| **Cała ta rozmowa** | | **0,0077** |

W tej rozmowie wspomnień jest mało. Przy bogatej pamięci udział pozycji „pamięć długoterminowa” wzrośnie.

## Limity

| Limit | Domyślnie |
|---|---|
| wszyscy, dzień i miesiąc | 0,25 i 3 USD |
| jedna osoba, dzień i miesiąc | 0,10 i 1 USD |
| część zarezerwowana dla drugiego czytnika | 40% |

- **Globalny:** `WIESLAW_LIMITY='{"dzienUSD":0.5,"miesiacUSD":5}'` przy starcie usługi.
- **Osoby:** `node pomocnik/operator.mjs <gniazdo> limit <org/konto> 0.05 0.5`.
- **Całe AI:** `node pomocnik/operator.mjs <gniazdo> ai wylacz`.

Rozmowa nie może zużyć części czytnika. Po wyczerpaniu limitu Wiesław odpowiada lokalnie albo oddaje głos One. Reguły ochrony nie zależą od limitu.

## Rezerwacja po awarii

Koszt jest rezerwowany na dysku przed wysłaniem. Jeśli proces padnie, rezerwacja po starcie staje się „niepotwierdzona”: liczy się po górnym oszacowaniu, ale tylko w swoim dniu i miesiącu, więc nie blokuje na stałe. Operator zamyka ją raz kwotą z panelu dostawcy: `operator.mjs <gniazdo> potwierdz <nr> <kwota>`.

Limit po naszej stronie nie zastępuje limitu w panelu dostawcy. Ustaw oba.
