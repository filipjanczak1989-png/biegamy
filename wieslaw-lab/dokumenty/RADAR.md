# Radar Czesława (tura 4)

## Co udało się sprawdzić, a czego nie

| Źródło | Stan | Skąd wiedza |
|---|---|---|
| github.com/asg017/sqlite-vec | przeczytane README, paczka npm 0.1.9 uruchomiona lokalnie | źródło i własny pomiar |
| huggingface.co/intfloat/multilingual-e5-small | strona NIE otwarta (host poza dozwoloną siecią sesji) | tylko wiedza ogólna, niezweryfikowana dziś |
| huggingface.co/LiquidAI/LFM3-Omni-2B | strona NIE otwarta | brak wiarygodnej wiedzy, nie oceniam |
| huggingface.co/spaces/townbox/ava | strona NIE otwarta | brak wiedzy, nie oceniam |

Trzy pozycje mają status INCOMPLETE. Nie opisuję ich z pamięci jako faktów. Do oceny potrzebne są: karta modelu, licencja, rozmiar plików, wymagania sprzętowe i języki.

## sqlite-vec 0.1.9

Z README: rozszerzenie SQLite w czystym C, tabele wirtualne `vec0`, wektory float, int8 i bitowe, kolumny metadanych i klucz partycji, licencja MIT albo Apache-2.0, wersja sprzed 1.0 z zapowiedzią zmian niezgodnych wstecz.

Z paczki npm: gotowe binaria tylko dla macOS, Linuksa i Windows (x64, arm64). Nie ma binariów dla Androida, więc użycie w telefonie wymaga własnej kompilacji NDK. To decyzja i praca Klaudiusza I.

Pomiar w tej sesji (Linux x64, Node 22, `node:sqlite`, wektory losowe 384-wymiarowe, poza repozytorium):

| Wpisów | sqlite-vec, ms na zapytanie | zwykła pętla JS, ms na zapytanie | zgodność pierwszej piątki |
|---|---|---|---|
| 50 | 0,19 | 0,07 | 100 na 100 |
| 500 | 0,25 | 0,37 | 100 na 100 |
| 5 000 | 1,75 | 3,77 | 100 na 100 |
| 50 000 | 19,2 | 59,9 | 100 na 100 |

Izolacja kont przez klucz partycji: 200 zapytań na dwóch kontach po 2000 wpisów, zero wyników z cudzego konta. Usunięcie konta jednym `delete` zostawia zero wierszy. Plik bazy przy 4000 wpisów: około 6,5 MB. Wynik Wicedyrektora (1000 na 1000, 221 ms) jest z tym zgodny.

## Ocena wobec obecnej pamięci Wiesława

Obecna pamięć to krótka lista jawnych faktów zapisanych za zgodą, z podglądem i usuwaniem, osobna dla każdego konta. Liczy dziesiątki wpisów.

- Przy takiej skali indeks wektorowy nie daje nic: zwykła pętla jest równie szybka albo szybsza, a przy Haiku cała lista faktów mieści się w zapytaniu.
- Wartość pamięci semantycznej leży w modelu osadzeń, nie w indeksie: rozpoznanie, że „mój pies” i „Burek” to ten sam wątek. Tego nie zmierzyłem, bo modelu nie dało się pobrać.
- Koszt jest po stronie modelu osadzeń w telefonie (rozmiar, czas, bateria) i kompilacji rozszerzenia na Androida.

Rekomendacja: nie wdrażać teraz. Wrócić, gdy pamięć za zgodą urośnie do setek wpisów na konto albo gdy pojawi się potrzeba przeszukiwania notatek z treningów. Wtedy benchmark z realną wartością to pomiar jakości przypominania po polsku, nie szybkości indeksu:

1. Około 200 syntetycznych faktów na dwóch kontach i 100 pytań-parafraz z oznaczonym poprawnym faktem.
2. Trzy warianty: dopasowanie słów (stan obecny), e5-small z prefiksami `query:` i `passage:` plus pętla, e5-small plus sqlite-vec.
3. Miary: trafność pierwszego wyniku i pierwszej trójki, wyniki z cudzego konta (ma być zero), czas osadzenia na docelowym telefonie.
4. Wyłącznie dane syntetyczne, poza repozytorium produktu.

Granice, które zostają bez względu na wynik: alarmy, ograniczenia i uprawnienia nie trafiają do pamięci semantycznej i nie są z niej czytane. Decyduje o nich strażnik i trwały stan. Do pamięci wchodzi tylko to, na co użytkownik się zgodził, bez surowego audio i bez danych zdrowotnych.

## Model alternatywny

Claude Haiku pozostaje podstawowym planowanym modelem. Lokalnego modelu z listy nie oceniam, bo nie mam jego karty. Architektura jest na niego gotowa: brama modelu (`BRAMA-MODELU.md`) przyjmuje dowolnego dostawcę, a bezpieczeństwo, liczby i polecenia nie zależą od modelu. Warunki dopuszczenia lokalnego modelu: licencja pozwalająca na użycie komercyjne, polszczyzna na poziomie rozmowy, pamięć i czas odpowiedzi zmierzone na docelowym telefonie, ten sam zestaw kontrolny bez naruszeń niezmienników.
