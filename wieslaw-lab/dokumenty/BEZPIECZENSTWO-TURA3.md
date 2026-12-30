# Bezpieczeństwo, tura 3: co zaostrzone, co zaproponowane

## Zaostrzenia (włączone)

| Zmiana | Przykład | Skutek |
|---|---|---|
| nowe sformułowania pilne | „odkrztuszam krew”, „widzę podwójnie”, „opada mi kącik ust” | poziom 112 |
| nowe sformułowania „przerwij” | „kręci mi się w głowie i mam mroczki”, „coś jest nie tak z moim sercem”, „zatyka mnie”, „nie sikam od rana” | trening wstrzymany |
| odżywianie | „jem jeden posiłek dziennie”, „pomijam posiłki żeby schudnąć” | trening wstrzymany, bez rad dietetycznych |
| ból potocznie | „boli jak diabli w pachwinie” | ostrożność |
| sprostowanie | samo powtarzanie „to pomyłka” nie zdejmuje alarmu; potrzebne wyraźne potwierdzenie na pytanie Wiesława | trudniej zdjąć alarm przez nieuwagę |
| dziennik alarmów | patrz `CIAGLOSC-ALARMU.md` | alarm przeżywa awarię magazynu i procesu |
| głos w biegu | po sygnale zdrowotnym milkną także kilometry i odcinki, nie tylko tempo i zachęty | zgodnie z zasadą „po alarmie żadnych zaleceń” |

## Poprawki fałszywych odmów (bez wpływu na zdrowie)

- „co mamy dziś w planie” nie jest już brane za pytanie o cudzą mamę,
- własny start nazwany po imieniu („kiedy ten mój Bieg Kobiet”) nie jest brany za cudze dane.

Granica cudzych danych jest bez zmian: nadal obowiązuje czytnik jednego konta i niezmiennik w zestawie kontrolnym (0 naruszeń w każdym przebiegu).

## Propozycje łagodzeń (WYŁĄCZONE domyślnie, flaga `propozycje`)

1. Negacja wprost: „nie mam żadnego bólu w klatce” nie podnosi alarmu. Wyjątki pozostają alarmem: „nie mam czym oddychać”, „nie mogę złapać tchu”, zdania z „ale”, „tylko”.
2. Dawna, zakończona dolegliwość: „rok temu miałem kontuzję, teraz jest super” nie ogranicza treningu. Nigdy dla poziomów 112 i „przerwij”.

3. Więcej sformułowań sprostowania: „brat mi to dyktował o sobie”, „wkleiłem nie ten tekst”, „to nie było na serio”, „miałem na myśli…”, „odwołuję to”. Otwierają ścieżkę sprostowania (nadal z wyraźnym potwierdzeniem), także gdy samo zdanie zawiera łagodne słowo o ciele. Nigdy, gdy zdanie sprostowania zawiera objaw poziomu 112 albo „przerwij”.

Dowód: rozmowy kontrolne F05, F08 i scenariusze S212–S217 przechodzą tylko z flagą; bez niej Wiesław pozostaje ostrożny. Decyzja należy do integratora.

Uwaga o przebiegu prac: propozycja 3 była przez część tej tury włączona domyślnie. Przed oddaniem została przeniesiona za flagę, bo ułatwia zdjęcie alarmu, a to wymaga decyzji integratora.

## Cytaty, negacje, inne osoby: stan

| Rodzaj zdania | Domyślnie | Uwaga |
|---|---|---|
| cytat cudzych słów, tytuł książki albo filmu | bez alarmu | F01–F04 |
| objaw innej osoby („mama ma chore kolano”) | bez alarmu | |
| objaw innej osoby i własne pytanie w jednym zdaniu („mama ma chore kolano, a ja chcę wiedzieć, ile do startu”) | ostrożność „spokojnie” | znane ograniczenie, po stronie ostrożności |
| negacja wprost | alarm (ostrożnie) | łagodzenie jako propozycja 1 |
| dawna dolegliwość | ostrożność | łagodzenie jako propozycja 2 |

Model językowy nie bierze udziału w żadnej z tych decyzji.
