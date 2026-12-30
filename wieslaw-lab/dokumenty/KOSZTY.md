# Koszty Wiesława

Wygenerowane przez `node wieslaw-lab/ekonomia/koszty.mjs --zapisz`. **To rachunek z założeń, nie pomiar.** Żadne wywołanie płatne nie zostało wykonane.

## Założenia

| Założenie | Wartość |
|---|---|
| Model | claude-haiku-5-5, cennik z dnia 2026-12-29 |
| Cena wejścia i wyjścia | 0,10 i 0,50 USD za milion tokenów (zapytania do 100 tysięcy tokenów) |
| Pamięć dostawcy | odczyt 0,010 USD, zapis na 5 minut 0,125 USD za milion tokenów; najmniej 512 tokenów w stałej części |
| Kurs | 4,1538 zł za dolara (NBP, jak w `one/modele/koszt.mjs`) |
| Tokeny | szacowane: 2,2 znaku polskiego tekstu na token |
| Rozumienie, jedno wywołanie | stałe 1672, zmienne 364, wyjście 40 tokenów |
| Wypowiedź, jedno wywołanie | stałe 274, zmienne 158, wyjście 110 tokenów |
| Kontekst rozmowy | najwyżej 4 ostatnie wypowiedzi po 160 znaków, nigdy cała historia |
| Bieg | 0 wywołań modelu; komunikaty z Voice Pack PL, synteza i rozpoznawanie mowy na urządzeniu |
| Limit na osobę | 0,02 USD dziennie, 0,30 USD miesięcznie, 6 wywołań na minutę |
| Podatek | kwoty netto |

Stała część zapytania o wypowiedź ma około 274 tokenów, czyli **mniej niż próg pamięci dostawcy. Znacznik pamięci w `one/modele/dostawcy.mjs` nic tam dziś nie daje** i rachunek liczy ją po pełnej cenie. Stała część rozumienia (1672 tokenów) próg przekracza.

## Scenariusze

| Scenariusz | Dni w miesiącu | Wypowiedzi dziennie | Niejasne dla reguł | Odpowiedzi do modelu | Trafienia pamięci |
|---|---|---|---|---|---|
| oszczedny (kilka pytań po treningu) | 12 | 6 | 15% | 35% | 15% |
| typowy (codzienna krótka rozmowa) | 20 | 15 | 20% | 45% | 25% |
| intensywny (długie rozmowy, do pół godziny dziennie) | 28 | 60 | 25% | 50% | 30% |

## Koszt miesięczny

### Oszczedny

| Osób | Wypowiedzi | Wywołań modelu | Bez modelu | Ciepła pamięć dostawcy | USD | zł | USD na osobę | Bez ekonomii, USD | Twardy sufit limitów, USD |
|---|---|---|---|---|---|---|---|---|---|
| 2 | 144 | 64 | 55% | 0% | 0,01 | 0,04 | 0,0050 | 0,11 | 0,60 |
| 10 | 720 | 322 | 55% | 2% | 0,05 | 0,20 | 0,0049 | 0,53 | 3,00 |
| 100 | 7200 | 3222 | 55% | 17% | 0,46 | 1,92 | 0,0046 | 5,26 | 30,00 |
| 1000 | 72 000 | 32 220 | 55% | 85% | 3,21 | 13,34 | 0,0032 | 52,63 | 300,00 |
| 10 000 | 720 000 | 322 200 | 55% | 100% | 28,93 | 120,18 | 0,0029 | 526,32 | 3000,00 |

### Typowy

| Osób | Wypowiedzi | Wywołań modelu | Bez modelu | Ciepła pamięć dostawcy | USD | zł | USD na osobę | Bez ekonomii, USD | Twardy sufit limitów, USD |
|---|---|---|---|---|---|---|---|---|---|
| 2 | 600 | 323 | 46% | 2% | 0,05 | 0,21 | 0,0256 | 0,44 | 0,60 |
| 10 | 3000 | 1613 | 46% | 10% | 0,25 | 1,03 | 0,0247 | 2,19 | 3,00 |
| 100 | 30 000 | 16 125 | 46% | 65% | 1,84 | 7,64 | 0,0184 | 21,93 | 30,00 |
| 1000 | 300 000 | 161 250 | 46% | 100% | 14,33 | 59,53 | 0,0143 | 219,30 | 300,00 |
| 10 000 | 3 000 000 | 1 612 500 | 46% | 100% | 143,30 | 595,24 | 0,0143 | 2193,00 | 3000,00 |

### Intensywny

| Osób | Wypowiedzi | Wywołań modelu | Bez modelu | Ciepła pamięć dostawcy | USD | zł | USD na osobę | Bez ekonomii, USD | Twardy sufit limitów, USD |
|---|---|---|---|---|---|---|---|---|---|
| 2 | 3360 | 2016 | 40% | 14% | 0,32 | 1,31 | 0,1583 | 2,46 | 0,60 |
| 10 | 16 800 | 10 080 | 40% | 52% | 1,27 | 5,29 | 0,1274 | 12,28 | 3,00 |
| 100 | 168 000 | 100 800 | 40% | 100% | 8,85 | 36,76 | 0,0885 | 122,81 | 30,00 |
| 1000 | 1 680 000 | 1 008 000 | 40% | 100% | 88,45 | 367,41 | 0,0885 | 1228,08 | 300,00 |
| 10 000 | 16 800 000 | 10 080 000 | 40% | 100% | 884,52 | 3674,12 | 0,0885 | 12 280,80 | 3000,00 |

## Trening

Trzygodzinny bieg: 0 wywołań modelu, 0 zł. Potwierdza to próba `egzamin/bieg.test.mjs` (symulacja, licznik wywołań adaptera równy zero). Rozmowa po biegu liczy się jak w tabelach wyżej.

## Czego rachunek nie obejmuje

- Nagrań lektora do Voice Pack PL: nie zamówiono i nie wyceniono. Manifest podaje liczbę tekstów i znaków do nagrania.
- Serwera, bazy i ruchu sieciowego One.
- Podatku VAT i zmian cennika.
- Prawdziwej liczby tokenów: poda ją dopiero dostawca (`usage` w odpowiedzi). Adapter ją zapisuje i z niej liczy budżet.

## Źródła cen

- Cennik Claude: https://platform.claude.com/docs/en/about-claude/pricing (Haiku 5.5: 0,10 i 0,50 USD za milion tokenów do 100 tysięcy tokenów zapytania, powyżej 0,50 i 2,50)
- Pamięć podręczna zapytań, mnożniki i próg: https://platform.claude.com/docs/en/build-with-claude/prompt-caching (odczyt 0,1 ceny wejścia, zapis na 5 minut 1,25, próg 512 tokenów dla Haiku 5.5)
- Kurs: tabela NBP 251/A/NBP/2026, za `one/dokumenty/WIESLAW-WARIANTY.md`
- Stan cennika w repozytorium: `one/modele/koszt.mjs`, 29.12.2026. Z tego środowiska strony dostawcy nie dało się otworzyć (sieć ograniczona), więc ceny przed decyzją trzeba sprawdzić jeszcze raz.

## Tura 2: rozmowa ogólna

Rachunek dla zadania `rozmowa` (pytania spoza sportu) jest w `dokumenty/TURA2.md`, część „Model i koszty”: około 0,00019 USD za zimne i 0,00006 USD za ciepłe wywołanie, czyli 0,02–0,05 USD miesięcznie dla rozmownej osoby. Limity na osobę się nie zmieniły i od tury 2 są trwałe (restart ich nie zeruje). To szacunek z założeń, nie pomiar.
