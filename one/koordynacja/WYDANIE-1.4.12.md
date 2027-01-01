# 1.4.12 (robocze, sekwencja 29)

Następca zamrożonego 1.4.11 (`c93432821928fc604b80aa902c8b082ca67629ef`). Nie jest zgłoszony do odbioru. Kod produktu jest taki sam jak w 1.4.11.

## Próba `atleta` miała datę ważności

- Próba wpisywała na sztywno pierwszy termin zajęć 8 stycznia 2027. Po tym dniu formularz słusznie odrzuca datę z przeszłości („Sprawdź datę i liczbę tygodni.”), a próba kończy się błędem `0 !== 3`.
- Przed: zadanie „proby +174 h” w przebiegu 53202657074 czerwone, u mnie czerwone przy zegarze +190 h, zielone przy +0 h i +145 h.
- Po: próba bierze najwcześniejszą datę z formularza i liczy tydzień, dwa i trzy naprzód. Zielona przy +0 h, +190 h i +2000 h.
- **Skutek dla odbioru 1.4.11:** od 9 stycznia 2027 próba `atleta` na zamrożonym numerze będzie czerwona z tego powodu. Nie świadczy to o usterce aplikacji. Do sprawdzenia grafiku na 1.4.11 po tej dacie trzeba użyć próby z tego numeru.

## Próba pakietu ścigała się z otwartą kartą

- Po przywróceniu danych otwarta karta biegacza wraca do aplikacji sama. Próba w tej samej chwili wpisywała adres i przeglądarka zgłaszała przerwaną nawigację.
- Przed: jedna z dwóch prób spakowanego 1.4.11 na Linuksie czerwona w kroku 10, druga 14 kroków bez błędu. Kopia i przywrócenie danych wykonały się w obu.
- Po: próba najpierw zamyka starą stronę. Dwa przejścia po 14 kroków bez błędu. Na Windows nie powtarzano.
