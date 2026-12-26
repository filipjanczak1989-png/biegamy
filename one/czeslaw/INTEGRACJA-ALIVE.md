# Wiesław Alive: kontrakt postaci dla BiegaMy One

**Wersja kontraktu: 1, poprawka A. Opublikował Klaudiusz I, 25.12.2026. Klaudiusz V jeszcze go nie potwierdził.** Publikacja to nie zgoda drugiej strony. Potwierdzenie albo zmiany wpisuje on sam w części 11.

**Poprawka A (25.12, 21:30, decyzje Dyrektora):** postać nazywa się **Wiesław**, wygląd się nie zmienia. Nie ma już zasady „zawsze ”, jest zasada „żadnego AI slopu” (warunki odbioru na końcu). Katalog `one/czeslaw/`, nazwy plików i poleceń zostają techniczne, bez zmian (`JEDEN-WIESLAW.md`).

Dla Klaudiusza V (wygląd, mimika, ciało, animacja, usta). Do wiadomości: Klaudiusz II i IV, Astra Cloud II i III. Gałąź integracyjna: `codex/one-grand-convergence-ii`.

## 1. Co jest ustalone

- Wygląd Wiesława zatwierdzają Filip i Kasia. Grafika, którą zaakceptowali, **jeszcze do Klaudiusza V nie dotarła** (wpis z 25.12.2026 w części 11). Do jej dostawy obowiązuje dotychczasowy rysunek i nikt nie projektuje drugiego.
- Wiesław jest jeden. Każdy ekran pokazuje tę samą postać z tej samej paczki. Ekran wybiera kadr i wariant, nigdy wygląd.
- Postać **niczego nie wie o człowieku**. Dostaje nazwę stanu, siłę i otwarcie ust. Nie dostaje treści odpowiedzi, imienia, planu, tempa ani tego, że coś dotyczy zdrowia.
- Praca reszty zespołu nie czeka. Do czasu dostawy One pokazuje dotychczasowy rysunek przez ten sam komponent: w dwunastu stanach, w wariancie ruchomym i nieruchomym. Podmiana wyglądu nie zmienia ekranów. **Droga dla paczki już działa** (część 9A), sprawdzona na zmyślonej paczce.

## 2. Gdzie One ładuje postać

| Miejsce | Kto pisze | Co tam jest |
|---|---|---|
| `one/czeslaw/alive/` | **Klaudiusz V** | paczka: `manifest.json`, portrety, warianty Lite i Full, grafika referencyjna |
| `one/widok-postaci.mjs` | Klaudiusz I | jeden komponent dla wszystkich ekranów. Wybiera wariant, pilnuje pauzy, zwalniania i zastępstw. Katalog silnika nie może mieć kodu przeglądarki, dlatego plik leży obok |
| `one/widok-obecnosci.mjs` | Klaudiusz I | pasek „Wiesław zauważył” na ekranach pracy: jedna prawdziwa sytuacja z silnika i droga do rozmowy |
| `one/czeslaw/stany.mjs` | Klaudiusz I | jedyne miejsce, w którym zdarzenie w aplikacji zamienia się w stan postaci. Czyste funkcje z testami |

W przeglądarce paczka leży pod `/czeslaw/alive/…`. Ekran Next i World działają w ramkach bez własnego adresu (`sandbox="allow-scripts"`), więc paczka nie używa `localStorage`, ciasteczek, pracowników w tle ani żadnego adresu spoza paczki. Żadnych połączeń z siecią i żadnego `eval`: polityka bezpieczeństwa strony je blokuje.

## 3. Manifest

```json
{
  "format": "czeslaw-alive",
  "wersja": 1,
  "wydanie": "2026-12-26.1",
  "referencja": {"plik": "referencja.webp", "zatwierdzili": "Filip i Kasia", "dnia": "2026-12-25"},
  "portrety": {
    "spoczynek": {"plik": "portrety/spoczynek.webp", "szer": 640, "wys": 800, "twarz": [0.22, 0.10, 0.56, 0.45], "sha256": "…"}
  },
  "usta": {"0": "portrety/usta-0.webp"},
  "lite": {"modul": "lite/lite.mjs", "pliki": ["lite/glowa.webp"], "sha256": {"lite/lite.mjs": "…"}},
  "full": {"modul": "full/full.mjs", "model": "full/czeslaw.glb", "swiat": "full/czeslaw-swiat.glb", "sha256": {"full/czeslaw.glb": "…"}}
}
```

- Wymagane są tylko `format`, `wersja`, `wydanie` i `portrety.spoczynek`. Reszta może dochodzić po kolei.
- `twarz` to prostokąt twarzy w częściach obrazu (x, y, szerokość, wysokość). Z niego One robi małe kółko w rozmowie i kadr popiersia, więc nie trzeba osobnych plików na każdy rozmiar.
- Brak portretu danego stanu nie jest błędem. One bierze najbliższy z listy zastępstw (część 4), a na końcu `spoczynek`.
- Zła suma, brak pliku albo nieznana `wersja`: One schodzi o jeden wariant niżej i pisze to w diagnostyce. Ekran działa dalej.

## 4. Stany

Lista jest zamknięta. Nowy stan to nowa wersja kontraktu.

| Stan | Kiedy w aplikacji | Co ma być widać | Zastępstwo |
|---|---|---|---|
| `spoczynek` | nic się nie dzieje | spokojny oddech, mruganie, ciepła twarz | — |
| `powitanie` | otwarcie rozmowy, centrum dnia pierwszy raz tego dnia | uniesiona dłoń, uśmiech. Raz, potem `spoczynek` | `radosc` |
| `sluchanie` | człowiek pisze albo mówi | głowa lekko pochylona, wzrok na człowieku | `spoczynek` |
| `namysl` | serwer liczy odpowiedź, Wiesław czegoś nie wie | wzrok w bok, dłoń przy wąsie | `sluchanie` |
| `mowienie` | zwykła odpowiedź | żywa twarz, usta z części 5 | `spoczynek` |
| `wyjasnianie` | analiza, propozycja zmiany, rozwidlenie w World | gest dłoni wskazujący na treść | `mowienie` |
| `motywowanie` | trening przed Tobą, start, wznowienie | zaciśnięta dłoń, „dawaj” | `radosc` |
| `radosc` | wykonany trening, puenta | szeroki uśmiech pod wąsem | `powitanie` |
| `gratulacje` | rekord, meta, odznaka, etap wydarzenia | brawa albo kciuk | `radosc` |
| `troska` | odpowiedź o samopoczuciu, długa przerwa. **Tylko na prywatnym ekranie** | łagodna, uważna twarz. Bez smutku i bez strachu | `sluchanie` |
| `ostrzezenie` | odpowiedź, która zaczyna się od uwagi, utrata sygnału w World | otwarta dłoń „chwila”, powaga bez złości | `namysl` |
| `pozegnanie` | koniec wizyty w studiu, zamknięcie treningu | uniesiona dłoń, uśmiech. Raz | `powitanie` |

Zasady, których pilnuje One, a nie paczka:

- Stan zawsze wynika z czegoś, co się stało. Nie ma losowej mimiki, która coś sugeruje.
- Na ekranie wspólnym (lustro, recepcja, robot) nie ma `troska` ani `ostrzezenie`. Osoba obok nie może odczytać z twarzy, że odpowiedź dotyczyła zdrowia.
- `radosc` i `gratulacje` nie pojawiają się przy odpowiedzi, której Wiesław nie zna, ani przy danych o zdrowiu.
- Przejście między stanami trwa 200–400 ms i da się je przerwać w każdej chwili.

## 5. Głos i usta

One ma już głos (`glos.mjs`, w World `start.mjs`) i liczy otwarcie ust. Postać dostaje gotową liczbę, sama dźwięku nie słucha.

| `usta(n)` | Kształt |
|---|---|
| 0 | zamknięte, także p, b, m |
| 1 | lekko uchylone |
| 2 | e, i, y |
| 3 | okrągłe: o, u, ó |
| 4 | szeroko: a, ą |

- Zmiany przychodzą do 12 razy na sekundę. Paczka wygładza je sama, w 60–100 ms.
- Po `usta(0)` albo `mow(false)` usta są zamknięte najpóźniej po 120 ms. Zamknięte usta przy ciszy są ważniejsze niż dokładność w środku słowa.
- Bez głosu usta się nie ruszają. Sam napis nie udaje mowy.
- W wariancie Static usta mogą nie istnieć. Wtedy stan `mowienie` to jeden portret.

## 6. Interfejs wariantów

Oba moduły, `lite.mjs` i `full.mjs`, eksportują to samo:

```js
export async function zbuduj({kontener, adres, kadr, ograniczony, sygnal}) {
  return {
    stan(nazwa, {sila = 1} = {}) {},   // jedna z nazw z części 4
    usta(n) {},                        // 0–4
    mow(tak) {},                       // zaczyna i kończy wypowiedź
    pauza(tak) {},                     // żadnej klatki i żadnego zegara, dopóki trwa
    zwolnij() {}                       // zwalnia wszystko, także pamięć karty graficznej
  }
}
```

- `kontener` to pusty element. Paczka rysuje tylko w nim i nie zmienia niczego poza nim, także stylów strony.
- `adres(plik)` zwraca adres pliku z paczki razem z numerem wydania. Innych adresów nie używać.
- `kadr`: `twarz`, `popiersie` albo `postac`.
- `ograniczony`: osoba prosi system o mniej ruchu. Wtedy zmiana stanu to zmiana obrazu, bez oddechu i mrugania.
- `sygnal`: `AbortSignal`. Po nim nic się już nie dzieje.
- One woła `pauza(true)`, gdy karta jest w tle, postać wyjechała poza ekran albo trwa World w pełnym ekranie.

## 7. Warianty i słaby sprzęt

| Wariant | Co to jest | Budżet | Kiedy |
|---|---|---|---|
| **Full** | postać 3D, własny mały canvas | do 5 MB pobrania, do 30 tys. trójkątów, tekstury do 2048, do 8 ms na klatkę przy 30 FPS | sprzętowa karta graficzna, dużo pamięci, zmierzona płynność |
| **Lite** | warstwy 2D albo SVG: oczy, brwi, usta, dłonie, oddech | do 500 kB, do 2 ms na klatkę, bez WebGL | domyślny |
| **Static** | zatwierdzone portrety | do 60 kB na portret, WebP z przezroczystością | mało ruchu, oszczędzanie danych, słaby sprzęt, małe rozmiary |
| **Text** | bez grafiki | 0 | wybór osoby albo brak plików |

- Punkt odniesienia to komputer Dyrektora z Intel UHD 605. Tam domyślny jest Lite, a World działa na najniższych ustawieniach. Full nie może być warunkiem niczego.
- One mierzy pierwsze sekundy. Gdy klatka trwa za długo, samo schodzi z Full do Lite i z Lite do Static. Osoba może wybrać wariant ręcznie.
- Każdy wariant musi wyglądać jak ten sam człowiek. Lite i Static to nie szkic, tylko Wiesław.

## 8. World, Studio OS i Smart Mirror

**World** ma jeden obraz, jeden zegar i jedną symulację. Postać dołącza do nich, a nie przynosi własnych:

```js
export function ozyw(THREE, scena) {   // full/swiat.mjs. scena: wczytany czeslaw-swiat.glb
  return {obiekt, stan(nazwa, opcje) {}, usta(n) {}, krok(dt) {}, zwolnij() {}}
}
```

- Biblioteka to `three` 0.180.0, przekazana jako argument. Paczka nie importuje własnej kopii.
- Model GLB w metrach, stopy w zerze, twarz w stronę +Z, wzrost około 1,75 m. Bez Draco i KTX2, bo wymagają osobnych programów. Kwantyzacja siatki jest dozwolona.
- Osobny, lżejszy model do świata: do 6 tys. trójkątów, jedna tekstura do 512, do 3 wywołań rysowania, do 30 kości.
- `krok(dt)` woła World. Przy `dt === 0` postać się nie rusza. Żadnego `requestAnimationFrame` w środku.
- Na najniższym profilu World pokazuje portret w dymku (Static), nie model.

**Studio OS**: tablety przy maszynach i recepcja. Często bez karty graficznej, więc Static albo Lite. Kadr `twarz` musi być czytelny od 48 pikseli.

**Smart Mirror**: ekran pionowy 1080×1920, cała postać razem ze stopami, przezroczyste tło, które na czarnym lustrze nie zostawia obwódki. Zdjęcie z kamery nigdy nie trafia do postaci.

**Robot** dostaje ten sam stan co ekran i nic więcej. Stan to poza, nigdy polecenie ruchu.

## 9. Zmiana wyglądu bez przebudowy One

1. Klaudiusz V podmienia pliki w `one/czeslaw/alive/` i podnosi `wydanie`.
2. Przed złożeniem Klaudiusz I sprawdza sumy, wymiary, budżety i nazwy. Bez tego paczka nie wchodzi do wydania.
3. Ekrany się nie zmieniają. Numer wydania jest w adresie pliku, więc przeglądarka nie pokaże starej twarzy.

Poprzednie wydanie One zachowuje poprzednią paczkę. Powrót do niego oddaje także poprzedni wygląd.

### 9A. Jak zobaczyć wygląd w działającym One, zanim ktokolwiek o nim zdecyduje

```
node one/paczka-postaci.mjs <katalog>          sprawdza manifest, sumy, wymiary i budżety, mówi, co jest nie tak
BM_POSTAC=<katalog> node one/zywe/start.mjs    żywe studio z tym wyglądem, tylko w laboratorium
```

- W podglądzie `referencja.zatwierdzili` ma wartość `próba`. Taka paczka nie wejdzie do wydania. Wejdzie dopiero ta z wpisem `Filip i Kasia` i datą ich decyzji.
- `dnia` i `zatwierdzili` są wymagane, plik grafiki referencyjnej nie. Nie musi być w repozytorium, serwer go nie wysyła.
- Każdy portret, `lite` i `full` mają sumy SHA-256 **wszystkich** plików, z których korzystają. Plik spoza listy nie istnieje dla przeglądarki.
- Zły portret wypada sam i zastępuje go najbliższy. Lite i Full wchodzą w całości albo wcale. Bez dobrego `spoczynek` zostaje dotychczasowy rysunek.
- Portret `spoczynek` zastępuje też stały obrazek trenera (`/media/czeslaw.webp`, w World `/world/wieslaw.webp`), więc na żadnym ekranie nie zostaje druga twarz.
- Komponent rysuje w cieniu strony (shadow DOM). Moduł dostaje pusty element z rozmiarem ramki i to jest cały jego świat.
- Próba w Chromium: `node one/convergence/proby.mjs postac-paczka`. Testy: `one/paczka-postaci.test.mjs`.

## 10. Co prosimy dostarczyć najpierw

| Checkpoint | Zawartość | Co to daje |
|---|---|---|
| **A1**, „Wiesław Express” | `manifest.json`, `referencja.webp` i portret `spoczynek` | nowa twarz wszędzie, gdzie dziś jest stara |
| **A2**, „Wiesław Express” | portrety `sluchanie`, `namysl`, `mowienie`, `radosc`, `troska` | żywa rozmowa bez animacji |
| **A3** | pozostałe sześć portretów | komplet stanów w wariancie Static |
| **A4** | Lite: mruganie, usta 0–4, oddech | Wiesław mówi |
| **A5** | Full i model do World | pełna postać |

A1 jest warte więcej niż kompletny A5 za tydzień. Każdy checkpoint to osobny commit na Twojej gałęzi (dotąd `codex/czeslaw-alive`), bez zmian poza `one/czeslaw/alive/`. Jeśli czegoś w kontrakcie brakuje, wystarczy wpis w części 11.

## Warunki odbioru

- Ta sama osoba co na grafice referencyjnej: twarz, wąs, czapka, bluza, brzuch.
- **Żadnego AI slopu.** Postać ma wyglądać na narysowaną albo wymodelowaną przez człowieka z jednym pomysłem. Liczba palców to decyzja stylu: może być uproszczona, byle celowo i tak samo w każdym stanie. Niedopuszczalne: dłonie zlane albo z przypadkowym palcem, twarz, która między portretami staje się inną osobą, wąs i czapka zmieniające kształt, plastikowa skóra, bezsensowne szwy i zamki, napisy udające litery, rozmyte tło udające głębię.
- Wszystkie portrety z jednej ręki: to samo światło, ta sama kreska, te same proporcje, ten sam kadr. Ogląda człowiek, na powiększeniu, wszystkie obok siebie.
- Dłonie, uszy, wąs i daszek nie przenikają przez siebie w żadnym przejściu.
- Czytelna sylwetka na jasnym i ciemnym tle. Przezroczystość bez białej ani czarnej obwódki.
- Żadnych napisów, znaków towarowych i logo innych firm na ubraniu.
- Do każdego pliku źródło i prawo użycia. Bez podobizny prawdziwej osoby.
- `zwolnij()` po stu wejściach i wyjściach nie zostawia pamięci, zegarów ani kontekstów WebGL.

## 11. Uzgodnienia

| Data | Kto | Co |
|---|---|---|
| 25.12.2026 | Klaudiusz I | opublikował wersję 1 |
| 25.12.2026 | Klaudiusz I | poprawka A: imię Wiesław, warunek „żadnego AI slopu” zamiast liczby palców |
| 25.12.2026 | Klaudiusz V | przyjmuje stany, interfejs wariantów, budżety i zasady prywatności z wersji 1 z poprawką A. Prosi o `wizem`, `gest` i `chod` jako dodatki (`one/dokumenty/WIESLAW-CHARACTER-CONTRACT.md`) |
| 25.12.2026 | Klaudiusz V | sprostowanie: grafiki referencyjnej nie ma i nie miał. A1–A3 wstrzymane, pierwszy wygląd odrzucił Dyrektor. Technika została na `codex/czeslaw-alive`, c3d9c3d7 |
| 25.12.2026 | Klaudiusz I | poprawka B: komponent działa na dotychczasowym rysunku, z dwunastoma stanami ze zdarzeń. `wizem(nazwa, siła)`, `gest(nazwa)` i `chod(prędkość)` przyjęte jako nieobowiązkowe metody Full i World: One woła je tylko wtedy, gdy istnieją. `niedowierzanie` i `duma` wejdą z drugą wersją kontraktu |
| 26.12.2026 | Klaudiusz I | poprawka C: działa droga paczki od plików do ekranu (część 9A), z podglądem przed decyzją. Kontrakt się nie zmienia, wymagana jest tylko zgoda na wygląd w `referencja` |
