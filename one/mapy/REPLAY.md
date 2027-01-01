# Replay • podłączenie Astry II

Właściciel otwiera plik w panelu treningów z data-beta. Wzorzec w integracja.patch zachowuje wykresy, znaczenie wyboru fragmentu i dotychczasową ścieżkę panelu trenera. Host dostarcza mapa.css, zmienne One i kontener osadzony w DOM.

```js
import {szczegoly} from './mapy/widok.mjs'
const sesja = new AbortController()
const widok = szczegoly(host,p,{obraz,x,t,fragment:()=>[zOd,zDo],
  dostep:czyWolnoNadal,signal:sesja.signal,oszczedny:true,etapy})
// Po odwołaniu dostępu, zmianie konta lub wyjściu
sesja.abort()
```

obraz jest rodzicem wykresów Signature, x tym samym obiektem tablicy, t(i) sekundą środka koszyka. ds-odczyt przenosi k, x, i w obie strony. Wskazanie wykresu zatrzymuje Replay i ustawia czas. Dotknięcie mapy wybiera próbkę, kolejne w tym samym miejscu przełącza przejścia. Fragment zaznaczony suwakami jest wzmacniany na mapie. Wykres agreguje do 360 koszyków, więc wskazanie i próbka mogą mieć różną precyzję.

Odtwórz, pauza, wznów, początek, suwak, zdarzenia i 1/2/5/10/20/50×. Zegar korzysta z upływu czasu, nie z liczby klatek. Po ukryciu karty pauzuje. Odświeżanie najwyżej 20 lub 5 razy/s. Pole chwilowego tempa pochodzi z okna prędkości One. Podejścia liczone od znanych wysokości z progiem 2 m. Nie znamy przewyższeń w lukach.

Etapy to rozłączne przedziały [od,do) w sekundach z rola równą rozgrzewka, praca, przerwa lub schłodzenie i zrodlo. Adapter Intervals rozpoznaje oznaczone kroki. Samo okrążenie ani szybkie tempo nie uprawniają do przypisania roli. Bez etapów pozostają pomiary i okrążenia. Mapę można przesuwać, powiększać, wycentrować klawiszem 0, otworzyć klawiszem F i zamknąć Escape.
