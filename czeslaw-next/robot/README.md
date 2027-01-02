# Symulator ramion | kontrakt integracji

Wyłącznie model ilustracji w pamięci. Brak sprzętu, transportu, sterowników, zegara, nasłuchu i efektów ubocznych. Nie wolno używać wartości ilustracji jako poleceń dla napędów. Opis sprzętowy sekcji 15 nie był dostępny. Zakres wynika z zadania E.

## Użycie lokalne

```js
import { poczatek, zdarzenie, obraz } from './gesty.mjs';
let stan = poczatek();
stan = zdarzenie(stan, { typ: 'gest', gest: 'machanie', strona: 'prawa', czas: 0, numer: 1 });
stan = zdarzenie(stan, { typ: 'tik', czas: 600 });
const klatka = obraz(stan);
stan = zdarzenie(stan, { typ: 'stop' });
```

- Adapter tworzy świeży stan dla jednej sesji i jednego zegara monotonicznego. Czas to całkowite ms od początku sesji. Odrzuca obce sesje i nieaktualne żądania przed wywołaniem. Nie przyjmuje dowolnych obiektów stanu od klienta. Karmi funkcję wyłącznie zweryfikowanymi obiektami zdarzeń.
- Gest musi mieć ściśle rosnący dodatni numer całkowity. Zajętość, zły gest lub strona zużywają numer bez kolejkowania. Czas starszy od poprzedniego jest ignorowany. Tik przesuwa czas. Klatki można pominąć bez wydłużania gestu.
- Machanie trwa 2200 ms, wskazanie 2400 ms. Wymagają strony lewa albo prawa z perspektywy postaci. Powitanie trwa 1750 ms, gratulacje 2100 ms. Oba są symetryczne i wymagają pominięcia strony.
- Wynik obraz zawiera tryb oraz dwa ramiona z polami uniesienie i zgiecie w zakresie od 0 do 1. Renderowanie można skalować do ilustracji. Przy ograniczonym ruchu pokazać nieruchomą ikonę. Po końcu gestu następuje spoczynek bez nowej akcji.
- Stop i rozlaczenie mają pierwszeństwo nawet przy nieaktualnym czasie. Wynik blokada z dwoma wartościami null oznacza brak dalszych klatek ruchu. Adapter zatrzymuje własny zegar i odłącza źródła. Nie wznawia automatycznie. Ponowne rozpoczęcie wymaga osobnego utworzenia sesji.
- Dozwolone źródło gestu to deterministyczny kontroler sesji z listą gestów. Tekst modelu nie jest poleceniem. Adapter wykrywa utratę połączenia i przekazuje rozlaczenie. Ten moduł nie wykrywa jej samodzielnie.

## Granice i odbiór

Uruchomić z katalogu głównego `node --test tests/czeslaw-next-gesty.test.js`. Porównać obie strony i finalną klatkę. Sprawdzić stop w połowie gestu, brak kolejki, opóźnione zdarzenie, nieregularny odstęp klatek i utratę połączenia. Nie rejestrować danych uczestnika.

Ewentualna integracja fizyczna wymaga osobnego projektu dla konkretnego sprzętu, niezależnej kontroli dostępu, ograniczników, oceny kolizji, utraty łączności i fizycznego zatrzymania awaryjnego oraz odbioru przez odpowiedzialny zespół. Symulacja nie potwierdza żadnego z tych warunków.
