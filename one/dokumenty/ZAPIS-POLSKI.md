# Zapis polski w One: ustalenie dla autorów ekranów

Obowiązuje na każdym ekranie, bez względu na język systemu i przeglądarki. Od 29.12.2026 pilnuje tego próba `one/convergence/proba-polski.py`: przeglądarka ustawiona po angielsku, w strefie Nowego Jorku, przechodzi ekrany Filipa i Kasi.

## Co widzi człowiek

| Rzecz | Zapis | Nigdy |
|---|---|---|
| Godzina | 18:30, 07:05, 00:00, 12:00 | 6:30 PM, 7:05 |
| Data w tabeli i w polu | 28.12.2026 | 12/28/2026, 2026-12-28 |
| Data w zdaniu | 28 grudnia, a w innym roku 5 stycznia 2027 | Dec 28 |
| Tydzień | od poniedziałku | od niedzieli |
| Liczba | 8,2 km, 72,5 kg | 8.2 km |
| Czas biegu | 42:16, 1:35:53 | 00:42:16 |
| Tempo i międzyczas | 5:09 min/km | 05:09 |

Godzina ma zawsze dwie cyfry przed dwukropkiem. Czas trwania i tempo nie mają zera na początku. Po tym rozróżnia je także głos.

## Czego używać

- `polski.mjs`: `godzina(ms)`, `chwila(ms)`, `dzienKrotko(iso)`, `dzienSlownie(iso,{rok,dzien})`, `miesiacSlownie('2026-12')`, `naEkran(tekst)` dla podpisu z datą, `zdania(obiekt)` dla odpowiedzi serwera.
- Pola formularza: zwykłe `input type="date"`, `"time"` i `"month"`. `polskie-pola.mjs` sam pokazuje obok polskie pole z kalendarzem od poniedziałku. Wartość, `min`, `max`, `required` i zdarzenia zostają na zwykłym polu, więc formularz niczego nie musi wiedzieć.
- `Intl` i `toLocale…` zawsze z `'pl-PL'`, strefą `Europe/Warsaw`, a przy godzinie z `hourCycle:'h23'`.

## Czego nie zmieniać

W bazie, w poleceniach serwera, w plikach ICS i GPX oraz w kopii danych do przeniesienia zostaje `RRRR-MM-DD` i czas UTC. Wiesław na serwerze też podaje daty w tym zapisie, a zamienia je dopiero ekran i głos.

## Próby

Nowy ekran dopisuje się do próby sam, jeśli prowadzi do niego przycisk. W próbach `input[type=date]` i `input[type=time]` działają dalej: `fill('2026-12-28')`, `.value='2026-12-28'`. Skupienie sprawdza się na polu widocznym: `input[data-pl=time]`.

## Znane ograniczenia

- `heritage/panel-ulicy.html`, narzędzie operatora otwierane z dysku, ma pola przeglądarki.
- Na telefonie polskie pole otwiera klawiaturę z cyframi i własny kalendarz zamiast kółka systemowego. Nie sprawdzono tego na fizycznym telefonie.
