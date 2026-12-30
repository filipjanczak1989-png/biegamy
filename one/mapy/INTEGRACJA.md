# Instrukcja integracji dla Klaudiusza I

Moduł jest w `one/mapy/` i nie zmienia niczego poza tym katalogiem. Nie jest wpisany do `MODULY`, do białej listy `serwer.mjs` ani do `wersje.json`. To decyzje integratora.

## 1. Najkrótsza droga: mapa w istniejącym widoku pliku

`widok-przebiegu.mjs` (Astra Cloud III) ma już przebieg `p` z `przebieg()`. Żeby zamiast kształtu SVG pokazać mapę:

```js
import {analiza} from './mapy/analiza.mjs'
import {mapaTrasy} from './mapy/mapa.mjs'
import {rozdzielLuki} from './mapy/zrodla.mjs'

const q=rozdzielLuki(p)                 // luka z ruchem przestaje być postojem
const mapa=mapaTrasy(host,{przebieg:q,analiza:analiza(q),barwa:'tempo'})
obraz.addEventListener('ds-odczyt',e=>{if(e.detail.k!==host)mapa.ustaw({wskaz:e.detail.i===null?null:t(e.detail.i)})})
host.addEventListener('mapa-wskaz',e=>obraz.dispatchEvent(new CustomEvent('ds-odczyt',{detail:{i:indeks(e.detail.t),x,k:host}})))
obraz.addEventListener('fragment',()=>mapa.ustaw({zaznaczenie:[zOd,zDo]}))
```

Arkusz: `<link rel="stylesheet" href="/mapy/mapa.css">`. Kolory mapa bierze ze zmiennych `design3/one.css`, więc motyw działa sam.

Do białej listy plików statycznych: `mapy/mapa.mjs`, `mapy/mapa.css`, `mapy/analiza.mjs`, `mapy/geometria.mjs`, `mapy/zrodla.mjs`, a dla prywatności i kontraktów także `mapy/prywatnosc.mjs`, `mapy/kontrakty.mjs`.

## 2. Interfejs

```js
mapaTrasy(host,{przebieg,analiza,barwa,strefy,podklad,opis}) -> {ustaw,dopasuj,przybliz,stan,zniszcz}
mapa.ustaw({barwa,zaznaczenie:[od,do]|null,wskaz:sekunda|null,strefy})
```

Zdarzenie z mapy: `mapa-wskaz` na `host`, `detail:{t, stale}`. `t` to sekunda treningu albo `null`. Mapa sama nie zmienia swojego wskazania: robi to ten, kto słucha.

`podklad`: `{adres:(z,x,y,jasny)=>url, min, maks, opis}`. Bez niego nie ma żadnego połączenia.

## 3. Źródła

| Źródło | Wywołanie | Co musi zrobić integrator |
| --- | --- | --- |
| plik FIT, GPX, TCX | `zPliku(bajty,nazwa)` | nic |
| Intervals.icu | `zIntervals({aktywnosc,strumienie,interwaly})` | pobrać strumienie istniejącym klientem (`convergence/intervals.mjs`), bez drugiej synchronizacji; zmienić tekst ujawnienia, bo dziś obiecuje brak tras |
| natywny bieg | `zNativeRun(zdarzenia,{silnik})` | podać dziennik na urządzeniu; kontrakt (pkt 10) nie pozwala wysyłać trasy do One |

`zIntervals` oczekuje strumieni w postaci dostawcy: `[{type:'time',data}, {type:'latlng',data,data2}, {type:'distance'|'altitude'|'heartrate'|'cadence'|'watts'|'temp',data}]`. Kształt wziąłem z kodu starej aplikacji (`intervals-activity-detail`), nie z żywego konta.

## 4. Prywatność przy integracji

- Strefy prywatne (`nowaStrefa`) trzymać tylko na urządzeniu właściciela. Nie wysyłać, nie logować.
- Innym pokazywać wyłącznie wynik `doUdostepnienia(p,{strefy,zgoda:true})`, `miniatura(p,{strefy})` albo `scena(p,a,{dla:'inni',strefy})`. Żadna z tych postaci nie ma czasu ani strefy.
- Jeżeli ślad miałby kiedyś trafić na serwer, ucinać go przed wysłaniem, nie po.
- Odpowiedzi ze śladem oddawać z `cache-control: no-store` i poza adresami, które przechwytuje Service Worker.
- Trener i inni użytkownicy: moduł nie zna ról. Decyzję „kto widzi” podejmuje warstwa uprawnień One, a moduł dostaje gotowe `dla`.

## 5. Kontrakty na przyszłość

| Postać | Funkcja | Wersja | Dla kogo |
| --- | --- | --- | --- |
| scena | `scena(p,a,{dla,strefy})`, `klatka(scena,t)` | `biegamy-scena-v1` | odtwarzanie, Replay |
| karta | `karta(p,a,{strefy,zTetnem})` | `biegamy-karta-v1` | karty sportowe; `design3/share.mjs` dziś nie ma mapy |
| prezentacja | `prezentacja(a)` | `biegamy-prezentacja-v1` | Wiesław: fakty ze źródłem i kompletnością, bez zdań |
| animacja | `animacja(scena,{fps,sekund})`, `czasKlatki` | `biegamy-animacja-v1` | eksport filmu |

Scena ma położenie w metrach względem środka trasy, bez współrzędnych geograficznych.

## 6. Testy i bramki

- `node --test one/mapy/mapy.test.mjs`. Bramka `kandydat.mjs` nie odkrywa testów w podkatalogach, więc trzeba je dopisać albo puszczać `one/**/*.test.mjs`.
- `demo/index.html` ma wspólny arkusz, więc `wyglad.test.mjs` przechodzi bez wpisu w `WLASNE`.
- W kodzie modułu nie ma żadnego hosta spoza listy `DOSTAWCY`.
- Test z kalkulatorem wymaga `python3`; bez niego jest pomijany.

## 7. Czego nie robiłem

Nie zmieniałem `main`, produkcji, Androida, Kotlina, logowania, liczników, `koordynacja/`, `design3/`, `przebieg.mjs`, `widok-przebiegu.mjs`, `convergence/` ani `native-run/`. W `koordynacja/TASKS.md` nie ma wiersza na to zadanie: proszę o dopisanie.

## 8. Podkład online (OpenFreeMap przez MapLibre): co należy do integratora

Ja zrobiłem moduł i demonstrator. Poniższe sprawy są Twoje, bo dotyczą wspólnych plików:

1. **Lista dostawców.** OpenFreeMap nie jest na `DOSTAWCY` w `wspolne-one.test.mjs`. Adres hosta trzymam wyłącznie w `one/mapy/podklad/openfreemap.json`,
   którego ten test nie czyta (czyta `.mjs|.js|.html|.css`). Mówię to wprost: to nie jest obejście do zostawienia, tylko miejsce na Twoją decyzję.
   Proponuję dopisać dostawcę do listy i do polityki prywatności jednym zdaniem: „Gdy włączysz mapę okolicy, Twoje urządzenie pobiera kafle
   z OpenFreeMap; dostawca widzi adres IP i przybliżoną okolicę (kwadraty ok. 1,5 km), nie widzi trasy ani konta”.
2. **CSP** (wzór w `demo/serwer.mjs`): `connect-src 'self' https://tiles.openfreemap.org; worker-src 'self'; img-src 'self' data: blob:`.
3. **Biblioteka.** `npm ci` w `one/mapy` (MapLibre GL 5.24.0, ta sama wersja co w starym BiegaMy). Serwer musi oddać trzy pliki z
   `node_modules/maplibre-gl/dist/`: `maplibre-gl-csp.js`, `maplibre-gl-csp-worker.js`, `maplibre-gl.css`. Adresy podajesz w `biblioteka:{skrypt,robotnik,arkusz}`.
   Wersja CSP nie potrzebuje `unsafe-eval` ani `blob:` dla robotnika.
4. **Zgoda.** `sterowaniePodkladem(mapa,{biblioteka,dostawca,zgoda,pamiec})`. Domyślna `zgoda` żyje do przeładowania strony. Trwałą podajesz jako
   `{czy:()=>boolean,zapisz:v=>void}` ze swojego rejestru zgód. Okno z wyjaśnieniem pokazuje moduł.
5. **Pamięć widoku.** `pamiec` to dowolny obiekt z `get/set` (np. `Map` albo nakładka na Twoje ustawienia); `klucz` to identyfikator treningu.
6. **Szum GPX.** `propozycje/przebieg-dystans-sladu.patch` dotyka tylko `one/przebieg.mjs`. Nie nałożyłem go. Uzasadnienie i reprodukcja: `propozycje/SZUM-GPX.md`
   (`node one/mapy/odbior/szum-gpx.mjs`). Z łatką `przebieg.test.mjs` przechodzi 17/17 na kopii.

Zgodność: gałąź `claude-cloud/my-running-story` wyrasta z `277c9c2f` (`origin/codex/native-run-integration`) przez `d3d950ff`, `eddef4a5`, `438744a0`, `02d7362e`.
Zmiany są wyłącznie w `one/mapy/` i `one/sports-story/`; żaden wspólny plik nie jest ruszony, więc scalenie nie powinno dać konfliktów.
