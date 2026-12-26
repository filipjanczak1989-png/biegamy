# Fundament Wiesława po włączeniu do wspólnego wydania

Dostawa Astry z gałęzi `codex/astra-intelligence-foundation`, `f3cbb67922895421c20d3bfd8f3b7412eea254ed`, a po niej `0c1effa2406ab13201de0b9b12f520b47c700ec8`. Pozostałe dokumenty w tym katalogu opisują stan z tej gałęzi. Tu jest tylko to, co przy łączeniu wygląda inaczej.

## Zostało bez zmian

- `czeslaw/kontekst.mjs`: czteropolowy fakt, jego sprawdzenie i odczyt dopiero wtedy, gdy reguła sięga po daną sekcję.
- Atrapy, egzamin i odbiór w tym katalogu.
- W oknie One nie pada wolny tekst modelu, nawet gdy osoba zgodziła się na AI. Najpierw liczby i daty musi potwierdzić `kontekst.mjs`, a takiego połączenia jeszcze nie ma. Pilnuje tego próba w `czeslaw.test.mjs`.
- Powrót do poprzedniego tematu, karty wiedzy i diagnostyka w warsztacie.

## Zmienione po przeglądzie

| W dostawie | We wspólnym wydaniu | Dlaczego |
|---|---|---|
| „Nic nie zmieniam” przy każdym zdaniu z „nie zmieniaj”, „nie przenoś”, „nie dodawaj” | Odmowa dotyczy tylko samej prośby, żeby czegoś nie robić | „Nie przenoś, tylko skróć jutrzejszy trening do 5 km” przestawało przygotowywać propozycję, a „Nie zmieniaj nic, tylko powiedz, co mam jutro” nie dostawało planu |
| Karta wiedzy przy „po co” z każdą nazwą treningu | Karta omija pytania o siebie, o konkretny dzień, o plan i o zdrowie | „Po co mi te interwały w czwartek?” traciło odpowiedź z planu |
| Osobne odpowiedzi dla ostatniego biegu, tygodnia i celu | Odpowiadają dotychczasowe reguły, które mówią więcej | Dwie drogi do tej samej liczby prędzej czy później się rozjadą |
| Rozmowa, w której silnik przeczytał dane o zdrowiu, nie trafia do historii | Nie trafia wtedy, gdy dane o zdrowiu są w odpowiedzi. Astra doszła do tego samego w `0c1effa2` | Z historii znikały zwykłe pytania, na przykład „To co byś zmienił?”. Trzy starsze próby pilnują, że żadna odpowiedź ze zdrowiem nie zostaje |
| Ostrożność po objawie w samym silniku | Dołączona do reguł w `glos.mjs`, więc działa na każdym ekranie | Doszły „nie odpuszczę”, „dobiegnę do domu?” i żart po alarmie |
| Adresy publikacji w katalogu silnika | W kartach są oznaczenia, a odnośnik składa ekran i tylko do trzech miejsc. W `0c1effa2` tak samo, dla samych numerów PubMed | Silnik nie zna adresów sieciowych. Pilnuje tego `czeslaw-router.test.mjs` |
| Karty pisane językiem opracowania | Krótsze zdania. Granica pada raz, a nie przy każdym „rozwiń” | Wiesław mówi do człowieka |

## Publikacje

Odnośnik otwiera człowiek, w nowej karcie. One niczego tam nie wysyła, a strona wydawcy nie dowiaduje się, skąd ktoś przyszedł. Polityka prywatności dla rozmów z Wiesławem ma o tym powiedzieć jednym zdaniem.

Dziewiętnaście kart powołuje się na osiemnaście publikacji. 26 grudnia sprawdziliśmy w wyszukiwarce numery 20861519, 30427900, 32899777, 37071283, 37462761 i 37474743 oraz artykuły PMC10771621 i 10.3389/fspor.2026.1843803. Zgadzają się z tym, co mówią karty.

Trzech numerów z dostawy nie dało się potwierdzić: 34749417, 42267259 i 42654401. Pierwszy usunęliśmy, a w miejscu dwóch pozostałych stoją artykuły, które mówią dokładnie to, co karta.

Dziesięciu numerów nikt po naszej stronie jeszcze nie otworzył: 11547894, 17762369, 19204579, 23539308, 26002286, 26891166, 29345524, 33144349, 35418513 i 35993829. Zanim karty zobaczy ktoś spoza laboratorium, trzeba je otworzyć, a treść powinien przeczytać trener i lekarz sportowy.
