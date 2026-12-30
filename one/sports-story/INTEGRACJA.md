# Instrukcja integracji dla Klaudiusza I (`one/sports-story/`)

Nic nie integrowałem. Wszystko jest w `one/sports-story/` i `one/mapy/`; wspólnych plików nie dotykam.

## Karta po treningu

```js
import {analiza} from '/mapy/analiza.mjs'
import {zTreningu} from '/sports-story/dane.mjs'
import {modelKarty,rysujKarte,doPng,plikKarty,mozeUdostepnic,udostepnij} from '/sports-story/karty.mjs'
const d=zTreningu(przebieg,analiza(przebieg),{strefy,zTetnem:false})      // strefy prywatne właściciela
const model=modelKarty({rodzaj:'mapa',dane:d,format:'4:5',motyw:'ciemny'}) // stan: 'gotowa' albo 'brak danych' z powodem
rysujKarte(plotno.getContext('2d'),model,{zdjecie})                         // podgląd
const wynik=await doPng(model,{zdjecie})                                    // dopiero po podglądzie
```

Dane innych kart: `{okres}` (`okres(dni)` z `dane.mjs`, kontrakt `biegamy-okres-v1`), `{zawody:{nazwa,dystans,czas,rekord,poprzedni}}`,
`{wyzwanie:{nazwa,cel,wykonano,jednostka,dni}}`, `{fabianka:{imie,metry,dni,ulica:{metry,cel}}}`, `{pierwszy:{co:'spacer'|'trening'}}`.
Karta dostaje wyłącznie dane swojego rodzaju. Wzór studia (wybór pól, zdjęcie, podgląd, zapis): `demo/demo.mjs`, funkcja `karty`.

Zamiana `design3/share.mjs` to Twoja decyzja. Ten moduł go nie rusza i może działać obok.

## Prezentacje

```js
import {prezentacja} from '/mapy/kontrakty.mjs'
import {zbuduj,pokaz} from '/sports-story/prezentacje.mjs'
const pr=zbuduj('bieg',{bieg:prezentacja(analiza(przebieg))},{komentarze:{podsumowanie:'tekst od Wiesława'}})
pokaz(host,pr,{wykres})   // wykres z signature.mjs
```

Rodzaje: `tydzien`, `dni30`, `zawody` (potrzebuje `start`), `forma` (`sprawdziany`), `bieg`, `sezon` (`rekordy`). Komentarze to słownik
`id ekranu → tekst`; identyfikatory ekranów są w `pr.ekrany[].id`. Moduł Wiesława dostaje te same fakty, które widać na ekranie.

## Replay i momenty

```js
import {scena} from '/mapy/kontrakty.mjs'
import {replay} from '/sports-story/replay.mjs'
replay(host,scena(przebiegPelny,analizaWidoku,{dla:'inni',strefy}))   // pełny przebieg + strefy: scena sama wycina okolicę domu
import {momenty} from '/sports-story/momenty.mjs'                     // {momenty:[{id,tytul,opis,od,do}],brak:[zdania]}
```

Uwaga z własnego błędu: scenie „dla innych” podaje się pełny przebieg i strefy. Podanie już uciętego przebiegu też ukrywa położenie,
ale ukryty odcinek jest wtedy opisany jako luka GPS, a nie jako okolica prywatna.

## Style i serwowanie

Jeden arkusz: `/sports-story/sports-story.css` (barwy z `design3/one.css`). Krój Stride z `design3/media/stride.ttf` musi być załadowany przed
rysowaniem karty (`document.fonts.load('800 40px Stride')`). Podkład na karcie wymaga wszystkiego z punktu 8 w `one/mapy/INTEGRACJA.md`.

## Miejsce na kontrakt Cloud I

`dane.mjs`: `okres(dni,{silnik})` przyjmuje pole `silnik` i niesie je dalej bez interpretacji. Gdy silnik zacznie oddawać gotowe podsumowania
okresu, formę albo obciążenie, wystarczy podać obiekt o kształcie `biegamy-okres-v1`; karty i prezentacje nie liczą nic poza sumowaniem dni.

## Testy

`node --test one/sports-story/sports-story.test.mjs` (16) i `node --test one/mapy/mapy.test.mjs` (22). Odbiór przeglądarkowy jest osobnym
skryptem i nie wchodzi do CI. Pełnej regresji One nie uruchamiałem w tej turze (zgodnie z poleceniem).
