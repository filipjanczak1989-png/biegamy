# Zgoda „Ból i dyskomfort”: projekt tekstu

> **PROJEKT z 24.12.2026, niezatwierdzony i nieaktywny.** Ten plik niczego w One nie zmienia. Do sprawdzenia przez Klaudiusza II i prawnika, do zatwierdzenia przez Filipa.
> Uzupełnia `PROJEKT-ZGODY-FAZA2.md`: tam ból miał dostać własną kategorię i własny tekst. Kategoria `bol` już jest w Genesis, brakuje tekstu.

**Nie wklejaj rozdziału do `dokumenty/ZGODY-ZDROWIE.md` przed zatwierdzeniem.** Samo pojawienie się tam rozdziału otwiera zapis bólu.

## Ból i dyskomfort

Zgadzam się, żeby BiegaMy One zapisywał moje zgłoszenia bólu i dyskomfortu.

- Co zapisujemy: od kiedy boli, miejsce i stronę ciała, nasilenie, wpływ na trening, czy i kiedy ból ustąpił oraz opis, jeśli go dodasz. Wszystko wpisujesz sam. Gdy zmienisz zgłoszenie, zachowamy też jego wcześniejsze wersje.
- Po co: żebyś mógł śledzić przebieg dolegliwości, a jeśli zechcesz, także powiedzieć o niej trenerowi.
- Trener: zobaczy zgłoszenie tylko wtedy, gdy dasz mu zakresy Treningi i raporty oraz Ból i dyskomfort, a przy tym zgłoszeniu zaznaczysz, że ma je zobaczyć. Możesz to w każdej chwili odznaczyć. Gdy trener oznaczy zgłoszenie jako przeczytane, zapiszemy kiedy i pokażemy to Tobie.
- Czego One nie robi: nie stawia diagnozy, nie ocenia, czy możesz trenować, i nie zmienia planu na podstawie zgłoszenia. Trener może je przeczytać dopiero po pewnym czasie, bo nie wysyłamy mu wiadomości poza One. W nagłym przypadku dzwoń pod 112.
- Bez zgody: zgłoszeń bólu nie zapiszesz. Reszta One działa tak samo.
- Po cofnięciu usuniemy wszystkie zgłoszenia razem z ich wcześniejszymi wersjami. Trener od razu przestanie je widzieć.

## Skąd to wiadomo

| Zdanie | Kod |
|---|---|
| Zakres zapisywanych danych i wcześniejsze wersje | `bol.mjs`, tabela `zgloszenia_bolu` |
| Trener potrzebuje dwóch zakresów i zaznaczenia przy zgłoszeniu | `bol.mjs`, `odbiorca` i `dlaTrenera` |
| Chwila przeczytania | `bol.mjs`, `odczytBolu` |
| Bez zgody nie ma zapisu | `convergence/zdrowie.mjs`, `przepusc` (428) |
| Cofnięcie usuwa wszystko, także z kopii zapasowych | `convergence/mapa-danych.mjs`, wpis `bol` |

## Pytania do prawnika

1. Czy brzmienie wystarcza jako wyraźna zgoda na dane o zdrowiu, także na wolny opis, w którym ktoś poda więcej, niż pytamy (na przykład rozpoznanie albo leki)?
2. Czy dwie osobne decyzje, zgoda na zapis i zakres dla trenera, wystarczają, żeby trener mógł czytać zgłoszenia? Jaką rolę ma wtedy trener wobec tych danych?
3. Czy zgłoszenia, które ustąpiły, mogą zostać tak długo jak konto, czy potrzebny jest krótszy termin?
4. Czy zdania o opóźnionym odczycie i numerze 112 wystarczają, skoro trener nie dostaje wiadomości poza One?
5. Czy osoba przed 18. rokiem życia może sama udzielić tej zgody? Granica wieku Bety jest nadal otwarta (16 albo 18 lat).
6. Czy dziennik bólu zmienia wynik oceny ryzyka z `dokumenty/RETENCJA.md`?

## Pytania do Klaudiusza II

1. **Rozjazd z polityką prywatności, do usunięcia przed zatwierdzeniem.** Polityka mówi: „Ponowna zgoda nie odsłania tego, co było przed jej cofnięciem”. Przy bólu jest inaczej: gdy zawodnik cofnie trenerowi sam zakres „Ból i dyskomfort”, a potem da go znowu, trener znów zobaczy dawne, zaznaczone zgłoszenia (sprawdzone 24.12.2026 na danych syntetycznych). Pokazanie jest związane z okresem zgody na treningi, a nie z okresem zakresu „bol”. Cofnięcie zgody na treningi działa zgodnie z polityką. Czy okres każdego zakresu zdrowotnego ma prowadzić Genesis, czy One?
2. Czy wgląd trenera w ból ma wymagać dosłownej zapowiedzi w przyjętym tekście, tak jak żywienie (`ZAPOWIEDZ_TRENERA`)? Dziś pilnuje tego sama wersja rozdziału, w którym zdanie o trenerze już jest.

## Co zmienić przy zatwierdzeniu

Wszystko w jednym wydaniu:

1. Rozdział „Ból i dyskomfort” dopisać na końcu `dokumenty/ZGODY-ZDROWIE.md`, bez zmian w układzie: jedno zdanie zgody i jedna lista.
2. W `dokumenty/POLITYKA-PRYWATNOSCI.md` dopisać ból w tabeli danych i w miejscach, które wymieniają rodzaje danych o zdrowiu, a „trzy zgody” zastąpić zdaniem bez liczby. W `dokumenty/REGULAMIN-BETY.md` to samo w punkcie 10.
3. Zdanie „Tętno, samopoczucie i posiłki mogą mówić o Twoim zdrowiu” w części wspólnej zgód też warto uzupełnić. Zmiana części wspólnej zmienia jednak wersję wszystkich zgód i każdy decyduje od nowa. Najlepiej zrobić to razem ze zmianami z `PROJEKT-ZGODY-FAZA2.md`, przed wejściem pierwszej osoby do Bety. Samo dopisanie rozdziału pozostałych zgód nie rusza.
4. W `bol.test.mjs` i `zgody-osoby.test.mjs` zmienić założenie, że tego rozdziału nie ma w wydaniu, i uruchomić pełną regresję.
