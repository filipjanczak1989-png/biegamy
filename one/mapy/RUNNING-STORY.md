# Moja historia biegania

Lokalny fundament. Karta historii i wpis do menu czekają na właściciela interfejsu. Gospodarz wybiera jednego właściciela, jedną organizację i jedną aktualną rewizję każdego rozstrzygniętego wysiłku. Nie sklejać źródeł na podstawie podobnej geometrii.

| Pole | Znaczenie |
|---|---|
| osoba, id | lokalny klucz konta w organizacji i unikalny klucz wysiłku |
| dzien, utc | zatwierdzony dzień YYYY-MM-DD i opcjonalny absolutny czas startu w ms |
| typ, metry, start | bieg lub inna dyscyplina, zatwierdzone metry, true zawody, false trening |
| zatwierdzona, wirtualna, wycofana | wymagana jawna akceptacja, pomijamy symulację i wycofania |
| trasaId, miejsceId, miejsceTyp, sprzetId, urzadzenie | prywatne klucze i opcjonalne etykiety, stadion wyłącznie z jawnego tagu |
| jakoscOK, tempo | jawna porównywalność i tempo s/km na jednej podstawie od Cloud II |
| linie | indeks(model) ze zbior.mjs. Uproszczone współrzędne Merkatora są prywatne |

`zbior(host,lista,{osoba,dostep,signal})` zwraca funkcję usuwającą widok. Wszystkie pozycje muszą należeć do osoba. Rok, miesiąc, daty włącznie, typ, metry od/do, start i urządzenie filtrują wspólną siatkę. Częstość zlicza maksymalnie jedno odwiedzenie komórki na aktywność. Nie używać do naliczania kilometrów. Agregacja obejmuje tylko dostępny zbiór. Przy brakach wskaż użytkownikowi zakres i liczebność.

`historia(lista,{rekordy})` podaje pierwszą i najdłuższą aktywność biegową, pierwsze przekroczenia progów 5000, 10000, 21097 i 42195 m, sumy roczne i miesięczne, listę powrotów po odstępie co najmniej 30 dni oraz częstość tras, miejsc i sprzętu. Pierwsze przekroczenie progu nie orzeka o ukończeniu zawodów ani rekordzie. Rekordy dostarcza Cloud II. Przy nieznanej kolejności w ramach dnia wiarygodna jest data, bez rozstrzygania pierwszeństwa w godzinach.

Cloud III może lokalnie wywołać `odpowiedz(lista,k,{osoba,pozwol,rok,trasaId,miejsceId})`. Funkcja pozwol(k) musi jawnie potwierdzić konkretny cel. Kody 10km i ostatnio zwracają dzień, stadion metry, trasa i miejsce numer zwycięzcy na lokalnej liście i liczbę wizyt. Przy remisie lub braku podstaw null. porownaj zwraca dwa lata, liczby biegów i średnie arytmetyczne zatwierdzonych temp na trasie, bez wnioskowania o przyczynach. Wymaga wiarygodnej grupy trasaId. Przed włączeniem do kontraktu Wiesława 4 dodać w porcie gospodarza jednostkę, zakres, podstawę, liczebność i powód braku. Nie przekazywać zewnętrznemu modelowi historii ani lokalizacji.

`podobne(a,b)` porównuje modele tego samego sportu, od 100 m, bez przerw i istotnych zastrzeżeń. Długości do 4% różnicy, średnia odległość do 12 m i co najmniej 116/128 punktów bliżej niż 25 m. Próbki równomierne po długości. Sprawdza oba kierunki i 128 przesunięć początku pętli przy końcach bliżej niż 40 m. Zwraca powód, różnice czasu, ruchu, postojów, tempa, podejść i rozstępu temp pełnych kilometrów. Różnice narastające co 500 m tylko przy zgodnej orientacji i początku. Dodatkowe okrążenie, rozbieżne alejki, skróty, przesunięcia poniżej rozdzielczości i różne warunki mogą zmylić heurystykę. To sugestia do oceny przez użytkownika.
