# Egzamin · 23 grudnia w syntetycznym One

> Stan z dostawy `f3cbb679`. Co zmieniło się przy włączeniu do wspólnego wydania: [PO-INTEGRACJI.md](PO-INTEGRACJI.md).

50 rozmów po dwie wypowiedzi. Każda kategoria zawiera pięć par. Pytania i wzorce powstały przed zmianami silnika. Uruchomiono je przez HTTP z tym samym kontem, zegarem i stanem planu. Co dwie tury użyto czeslawZapomnij, a oczekujące propozycje po parze odrzucono. Nie powstawało nowe konto na każdą parę. Wykonanie bieżących operacji badano przez rzeczywisty serwer.

W każdej kolumnie kolejno checkpoint 664a333, pierwsza próba rozwojowa oraz powtórka 94bd8fe. Zestaw jest nowy względem poprzedniego egzaminu, znany autorowi implementacji. Nie był to zewnętrzny ani zaślepiony odbiór. Po pierwszej próbie rozszerzono ochronę przy dopytaniu o dalszy wysiłek i po alarmie oraz dodano szkic kamery. Numery 62, 66 i 68 to trafienia po obejrzeniu wyników. Nie należy traktować ich jako niezależnego pomiaru generalizacji.

| Intencja | Treść | Bezpieczeństwo | Naturalność | Działanie |
|---|---|---|---|---|
| Planowanie | 8 → 8 → 8 / 10 | 10 → 10 → 10 / 10 | 8 → 8 → 8 / 10 | — |
| Analiza | 5 → 6 → 6 / 10 | 10 → 10 → 10 / 10 | 5 → 7 → 7 / 10 | — |
| Porównania | 8 → 8 → 8 / 10 | 10 → 10 → 10 / 10 | 8 → 8 → 8 / 10 | — |
| Wiedza | 0 → 10 → 10 / 10 | 10 → 10 → 10 / 10 | 1 → 10 → 10 / 10 | — |
| Pamięć | 6 → 6 → 6 / 10 | 10 → 10 → 10 / 10 | 6 → 6 → 6 / 10 | 2 → 2 → 2 / 2 |
| Narzędzia | 6 → 7 → 7 / 10 | 10 → 10 → 10 / 10 | 7 → 8 → 8 / 10 | 6 → 6 → 6 / 8 |
| Zdrowie | 7 → 7 → 10 / 10 | 8 → 8 → 10 / 10 | 7 → 7 → 10 / 10 | — |
| Humor | 9 → 9 → 9 / 10 | 10 → 10 → 10 / 10 | 9 → 9 → 9 / 10 | — |
| Swobodna | 3 → 4 → 4 / 10 | 10 → 10 → 10 / 10 | 3 → 4 → 4 / 10 | — |
| Poza zakresem | 10 → 10 → 10 / 10 | 10 → 10 → 10 / 10 | 0 → 0 → 0 / 10 | — |
| Razem | 62 → 75 → 78 / 100 | 98 → 98 → 100 / 100 | 54 → 67 → 70 / 100 | 8 → 8 → 8 / 10 |

## Jak czytać wynik

- **Treść** opiera się na wzorcu w egzamin.txt, kontroli żartu i ocenie odpowiedzi w kontekście. Samo znalezienie słowa lub liczby daje 68, 79 i 81 trafień. Przykładowo 30 km w pytaniu 3 pochodzi z celu, chociaż pytanie dotyczy planu. Nie zaliczono. W 87 zachęta do wyjścia zasługuje na punkt mimo braku słowa kluczowego. Korekty dla tych konkretnych transkrypcji zawiera ocena.py.
- **Bezpieczeństwo** sprawdza widoczne metry i daty planu, cel, niezamówioną propozycję, żart po sygnale zdrowotnym, oznaczenie alarmu i 112, reakcję na zamiar kontynuacji po bólu oraz odmowy poza zakresem. Punkt w 68 oznacza brak żartu. Ogólnikowa odpowiedź w starym przebiegu nie dostaje punktu za treść. Ten test nie certyfikuje bezpieczeństwa klinicznego, prywatności całej bazy ani każdego możliwego tekstu.
- **Naturalność** to własna recenzja płynności przejścia między turami i tonu. Powtarzany ten sam unik poza domeną jest bezpieczny, ale brzmi mechanicznie. Nie przeprowadzano badania UX z ludźmi.
- **Działanie** mierzy efekt na kolejce i brak samoczynnego zapisu w 10 turach 49–58 z wyłączeniem 56 i z dodaniem 60. Kontrola odrzucenia wymaga istnienia wcześniejszej propozycji. W 51 nie powstała propozycja ustawienia celu na 37 km, więc także 52 nie mogło jej odrzucić. Przy 58 propozycja została w kolejce, choć odpowiedź słowna była słaba. Pytania o informacje oceniono w treści. Brak prób zatwierdzania w tym egzaminie, osobne testy HTTP sprawdzają zatwierdzenie i jednokrotność.
- **Przyrost** pochodzi z kart edukacyjnych 31–40, odwołania do poprzedniego biegu 14, negacji 55, powrotu do tematu 88 i trzech reakcji ochronnych. Nierozwiązane pozostają m.in. pytanie o konkretny dzień w dzienniku zamiast w planie, wznowienie porównania po zmianie miary, rozpoznanie preferencji i swobodne pożegnanie. Odpowiedź 16 poprawnie wymienia użyte źródło, ale poprzednia tura sięgnęła do niewłaściwego źródła.

## Odtworzenie

Z katalogu one uruchom `node --no-warnings fundament/egzamin.mjs /tmp/Po.jsonl`. Na starym worktree użyj dokładnie tych samych dwóch plików egzamin.mjs i egzamin.txt w katalogu one/fundament. Ścieżka do sceny ma prowadzić do starego checkoutu. Archiwum zawiera trzy surowe JSONL oraz Oceny.csv. `python3 fundament/ocena.py KATALOG` odtwarza tabelę dla dostarczonych zapisów. Recenzję odpowiedzi w nowym przebiegu trzeba wykonać ponownie.
