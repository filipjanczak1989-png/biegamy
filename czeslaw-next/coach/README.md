# Coach | raporty lokalne

Moduł oblicza zestawienia z przekazanych wpisów. Nie pobiera historii, nie zapisuje wyników i nie modyfikuje planu. Korzysta z czystych funkcji wspólnych dla 624 i 624b. Nie wymaga połączenia z bazą.

```js
import { trening, porownaj, raport, porownajOkresy } from './raport.mjs';

const wpis = {
  dzien: '2024-03-03', typ: 'spokojny', km: 5, tempo: '5:10',
  tetno: 140, odczucie: 'good', planKm: 5, planTempo: '5:00-5:30',
};
const poprzedni = { ...wpis, dzien: '2024-02-25', km: 6, tempo: '5:20' };
const historia = [poprzedni, wpis];
trening(wpis);
porownaj(wpis, poprzedni);
raport(historia, wpis.dzien, 'tydzien', 20);
porownajOkresy(historia, wpis.dzien, 'tydzien');
```

- Każdy wpis oznacza jeden trening. Dostawca przekazuje kompletne, odduplikowane dane oraz datę lokalną w formacie RRRR-MM-DD. Brak całego wpisu jest niewykrywalny. Dwa biegi jednego dnia to dwa wpisy i jeden dzień aktywny.
- Typy i zakresy pomiarów pochodzą z dotychczasowych reguł. Kilometry pojedynczej jednostki poza zakresem 0,1 do 300 są nieznane. Zakres tempa można podać w planie. Wykonanie wymaga pojedynczej wartości. Odczucia są zliczane według kategorii.
- Raport od poniedziałku lub pierwszego dnia miesiąca do wskazanego dnia włącznie przyjmuje rodzaj `tydzien` albo `miesiac`. Opcjonalny cel w km dotyczy całego okresu. Pusta lista lub brak dystansu w rozpoznanym biegu oznacza nieznaną sumę i realizację celu (`null`). Liczby próbek pokazują pokrycie. Tempo w s/km jest ważone dystansem, tętno w uderzeniach na minutę to średnia z dostępnych średnich sesji.
- Różnice liczone są jako nowsza wartość minus starsza. Ujemna różnica tempa oznacza mniej sekund na kilometr. Zmiany tempa i tętna dotyczą tego samego rodzaju treningu. Porównanie okresów wymaga ostatniego dnia tygodnia albo miesiąca. Miesiące mogą mieć różną liczbę dni. Zestawienie nie ustala przyczyn zmian formy.

Uruchom testy z katalogu repozytorium poleceniem `node --test tests/czeslaw-next-coach.test.js`.
