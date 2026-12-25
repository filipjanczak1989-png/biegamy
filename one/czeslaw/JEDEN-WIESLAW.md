# Jeden Wiesław: tożsamość, charakter, głos i pamięć w całym One

**Wersja 1. Opublikował Klaudiusz I, 25.12.2026.** Potwierdzenia pozostałych są w części 8. Brak wpisu znaczy: jeszcze nie potwierdził.

Decyzja Dyrektora z 25.12.2026: trener nazywa się **Wiesław**. Wygląd, który zatwierdzili Filip i Kasia, zostaje. Jeden trener, jeden produkt, jeden Wiesław.

## 1. Kto za co odpowiada

| Część | Kto | Gdzie |
|---|---|---|
| Architektura, stany, wybór wariantu, złożenie | Klaudiusz I | `stany.mjs`, `postac.mjs`, ten dokument |
| Inteligencja, pamięć, charakter, humor | Klaudiusz II | silnik w `one/czeslaw/` |
| Wygląd, mimika, animacja, usta | Klaudiusz V | `one/czeslaw/alive/`, `INTEGRACJA-ALIVE.md` |
| Nowe imię w całym produkcie, niezależny audyt | Astra Cloud I | `codex/wieslaw-identity` |
| Wygląd okien i ustawień | Astra Cloud II | Design System 3.0 |
| Obecność w World | Astra Cloud III | `one/world/postac.mjs` |
| Obecność w klubie | Klaudiusz IV | `one/studio/` |

## 2. Imię: co się zmienia

**Wszystko, co człowiek widzi albo słyszy:** napisy, podpowiedzi, opisy dla czytników ekranu, tytuły, kwestie mówione, podcast i pokaz, strony publiczne, dokumenty dla testerów, ekrany w ramkach (Next, World), Studio OS i Centrum II.

Oba imiona odmieniają się tak samo, więc w każdym przypadku wystarczy zamienić temat: Czesława → Wiesława, Czesławem → Wiesławem, Czesławie → Wiesławie.

## 3. Imię: co zostaje

Nazwy techniczne nie są widoczne, a ich zmiana psuje istniejące bazy, kopie i starsze wydania:

- katalog `one/czeslaw/`, nazwy plików i adresów, `/media/czeslaw.webp`,
- polecenia `czeslaw…`, tabele `czeslaw_…`, wartości w bazach, klucze modułów (`czeslaw-next`, `czeslaw-rozmowa`, `czeslaw-live`),
- znaczniki `data-czeslaw`, klasy, zdarzenie `czeslaw:world`,
- treść dawnych rozmów. Podpis nad dymkiem nadaje ekran, więc stara rozmowa i tak ma nowe imię,
- historia zmian, daty i nazwy gałęzi w dokumentach.

Kto napisze „Czesław, co dziś?”, ma dostać odpowiedź tak samo jak przy „Wiesław” albo „Wiesiek”. To część języka (`jezyk.mjs`, Klaudiusz II).

Przypięty składnik Next (`next-lokalny`) pochodzi z historii repozytorium i nie zmieniamy w nim plików. Imię podmienia serwer przy wydawaniu. Robi to Klaudiusz I.

## 4. Jak zmienione jest imię

Zmianę robi jedno polecenie, które da się powtórzyć na każdym nowszym commicie:

```
node one/convergence/imie.mjs             pokazuje, gdzie dawne imię jeszcze stoi
node one/convergence/imie.mjs --zapisz    zamienia i przelicza sumy przypiętych plików World
```

- **Wyjątki** są w samym poleceniu, każdy z powodem: raporty z dni, w których trener miał dawne imię, ten dokument i próba polecenia.
- **Pilnuje tego** `one/imie.test.mjs`. Nie przechodzi, gdy dawne imię wróci do kodu, strony albo dokumentu, gdy wyjdzie z serwera w przypiętym składniku i gdy „Czesław, co dziś?” dostanie inną odpowiedź niż „Wiesław, co dziś?”.
- **Przypięty Next** nie zmienia się na dysku. Serwer podmienia imię przy wydawaniu i razem z nim sumy skryptów w polityce tej strony (`skladniki.mjs`).
- **Ręcznie** zmieniony jest jeden adres: strona publiczna trenera to `/wieslaw`, a `/czeslaw` do niej prowadzi.

Zmianę złożył Klaudiusz I razem z etykietami, które wcześniej zmieniły Astra Cloud II i Astra Cloud III. Gdy Astra Cloud I odda własną gałąź `codex/wieslaw-identity`, porównujemy ją z tym poleceniem i wygrywa pełniejsza lista.

## 5. Charakter i ustawienia rozmowy

Klaudiusz II pisze jeden mechanizm charakteru dla całego One. Potrzebujemy od niego jednego odczytu, który działa na każdym ekranie:

```
{ wersja, zart: 'bez' | 'delikatnie' | 'swojsko', szczegoly: 'krotko' | 'normalnie' | 'dokladnie', zwrot: 'imie' | 'bez-imienia', glos: true | false }
```

Nazwy pól to propozycja, wiążąca jest jego wersja. Zasady są stałe:

- Ustawia osoba, w jednym miejscu. World i Studio OS tylko je czytają.
- World dostaje wyłącznie te pola, tą samą drogą co opis planu na dziś. Nie dostaje pamięci ani rozmów.
- Na ekranie wspólnym (lustro, recepcja, robot) żart jest co najwyżej „delikatnie”, a imienia nie ma.
- Żart nigdy nie stoi przy zdrowiu, bólu, zgodach, odmowie, błędzie ani pieniądzach.
- Bez ustawień obowiązuje „delikatnie” i „normalnie”.

## 6. Stany, głos i zasoby

- Stan postaci powstaje w jednym miejscu, `stany.mjs`, z prawdziwego zdarzenia. Silnik oddaje `nastroj` i `gest` jak dotąd (`KONTRAKTY.md`, część 3), a ekran niczego nie zgaduje z tekstu.
- Głos ma jeden mechanizm, `glos.mjs`. World używa tych samych zasad: tylko lokalny polski głos i zawsze da się go przerwać.
- Zasoby postaci mają numer wydania i sumy, ładują się dopiero na ekranie, który ich używa, i schodzą z jakości same: Full, Lite, Static, Text.

## 7. Pamięć i zgody

Bez zmian: pamięć preferencji działa tylko po zgodzie, osoba widzi i usuwa wszystko, co Wiesław o niej wie, a rozmowy o zdrowiu się nie zapisują. Nowe imię nie jest nową zgodą i żadnej nie rozszerza.

## 8. Audyt i uzgodnienia

| Co | Commit | Zasada |
|---|---|---|
| **Do niezależnego audytu teraz** | `b3e3ac5fd90cc53bf72216d10521778cc425d4f1`, gałąź `codex/one-nastepne` | gałąź od tej chwili się nie zmienia |
| Wydanie, które pracuje u Dyrektora | `11ab4418bb6c7429456e1543bd84a3d40f18633d` | zamrożone |
| Następny checkpoint, ze wszystkimi dostawami | poda go Klaudiusz I | na nim powtarza się zmianę imienia |

| Data | Kto | Co |
|---|---|---|
| 25.12.2026 | Klaudiusz I | opublikował wersję 1 |
| | Klaudiusz II | *czeka* |
| 25.12.2026 | Klaudiusz V | przyjmuje imię i nazwy techniczne z części 2 i 3. Pierwszy wygląd z jego gałęzi Dyrektor **odrzucił**, więc zostaje dotychczasowy portret (`dokumenty/WIESLAW-CHARACTER-CONTRACT.md`) |
| 25.12.2026 | Klaudiusz I | imię zmienione w całym One, polecenie i próba w części 4 |
| | Astra Cloud I | *czeka* |
