# Ekonomia rozmowy (ONE BUTTON IV)

Model: Claude Haiku 5.5. Wszystko poniżej to pomiar znaków w przechwyconych żądaniach i SZACUNEK kosztu. Żadne wywołanie modelu nie zostało wykonane.

## Skąd bierze się koszt

Pomiar na rozmowie syntetycznej (sześć spotkań w trzy miesiące, 162 żądania do modelu), wariant referencyjny `dluga`:

| Część żądania | Znaki | Udział |
|---|---|---|
| instrukcja (charakter i zasady) | 723 978 | 69 % |
| blok kontekstu, wskazówki tury i wypowiedź | 252 625 | 24 % |
| historia rozmowy | 73 096 | 7 % |

Wniosek: kosztuje powtarzana instrukcja, nie pamięć. Skracanie pamięci dałoby mało i psuło jakość, więc pamięci nie skracam.

## Co zrobiłem

1. **Pamięć podręczna dostawcy** (`cache_control`): stała instrukcja i dotychczasowa rozmowa stoją na początku żądania, zmienna część (kontekst, tryb, wypowiedź) na końcu. Znaczniki idą wyłącznie do żywego modelu; w symulacji żądanie ma zwykłą postać. Treść żądania jest identyczna (test).
2. **Wariant `oszczedna`**: te same limity pamięci co `dluga` (test pilnuje równości), a do tego:
   - zwięzła postać tej samej instrukcji (`DNA_RDZEN`, 3428 znaków zamiast 4469),
   - żadne zdanie nie stoi w bloku kontekstu dwa razy (epizod traci zdania, które są już wyżej jako wpis albo w tej rozmowie),
   - rozmowa skracana porcjami po sześć wymian, żeby jej początek był stały między turami (inaczej pamięć podręczna historii nigdy nie trafia).
3. **Limity odpowiedzi** bez zmian: 240 tokenów w rozmowie głosem, 420 po „opowiedz więcej”, 520 w piśmie. Są już rozsądne; odpowiedzi to około jednej dziesiątej kosztu.
4. `dluga` zostaje wariantem referencyjnym i domyślnym. `oszczedna` włącza się świadomie (`--wariant oszczedna`).

## Wyniki

Bank RC XXIII Wicedyrektora (130 tur, 109 żądań do modelu), koszt z jego wzoru (2,2 znaku na token, 60 tokenów odpowiedzi):

| Wariant | Znaki wejścia | Koszt bez pamięci podręcznej | Koszt z pamięcią podręczną (szacunek) |
|---|---|---|---|
| III `dluga` (BEFORE, `5a907db4`) | 552 138 | odniesienie | nie dotyczy |
| IV `dluga` | 578 025 | +4 % (instrukcja `dna-2` dłuższa o 445 znaków) | −40 % |
| IV `krotka` | 581 946 | +4 % | −38 % |
| IV `oszczedna` | 479 634 | **−12 %** | **−48 %** |

Dla porządku: sama pamięć podręczna na niezmienionym III dałaby według tego samego szacunku −42 %.

Rozmowa syntetyczna na trzy miesiące (względem IV `dluga` bez pamięci podręcznej): `oszczedna` −18 % kosztu bez pamięci podręcznej i −62 % z nią; `dluga` z pamięcią podręczną −54 %. Trafienia sond pamięci: `dluga` 29/30, `oszczedna` 29/30 (jedyna nietrafiona sonda to wpis wywnioskowany, który zgodnie z retencją wygasł po 90 dniach).

Maraton RC XXIII (jedna długa rozmowa): 170 623 znaków w III, 154 322 w IV `oszczedna` (−10 % surowych znaków).

## Odpowiedź na cel 30–50 %

- Bez pamięci podręcznej dostawcy i bez pogorszenia pamięci: **−12 % na banku RC XXIII, −18 % na rozmowie trzymiesięcznej**. To poniżej celu. Dalsze cięcie wymagałoby skracania charakteru albo pamięci; tego nie robię bez dowodu z żywej rozmowy.
- Z pamięcią podręczną dostawcy: **szacunkowo −38 % do −62 %**, zależnie od wariantu i rozmowy. To mieści się w celu, ale jest szacunkiem z tekstów żądań.

## Co jest niepewne (INCOMPLETE)

1. Czy pamięć podręczna w ogóle zadziała, zależy od najmniejszego początku żądania, który dostawca buforuje dla tego modelu. Raport RC XXI podawał 512 tokenów; nie mogłem tego potwierdzić. Czułość wyniku (rozmowa syntetyczna, oszczędność kosztu):

| Próg buforowania | `dluga` | `oszczedna` |
|---|---|---|
| 512 albo 1024 tokeny | −54 % | −62 % |
| 2048 tokenów | −9 % | −18 % |
| 4096 tokenów | 0 % | −18 % |

2. Pamięć podręczna żyje około pięciu minut. Rozmowa głosowa mieści się w tym z zapasem; pierwsza tura po dłuższej przerwie płaci pełną stawkę plus 25 % za zapis.
3. Zwięzła instrukcja może dać inną jakość rozmowy niż pełna. To rozstrzyga tylko egzamin na żywym Haiku.

Sprawdzenie na żywo (Astra Lokalna): po próbie z `Haiku.ps1 -Cache` widok techniczny pokazuje w diagnostyce tury pola `zCache` i `doCache` (tokeny odczytane z pamięci podręcznej i zapisane do niej). `zCache` równe zero w kolejnych turach oznacza, że pamięć podręczna nie działa i obowiązuje wiersz „bez pamięci podręcznej”.

## Powtórzenie pomiaru

```bash
node wieslaw-lab/dusza/ekonomia.mjs
```

```bash
node wieslaw-lab/dusza/ekonomia.mjs --log wieslaw-lab/wyniki/wieslaw-4/rc23-sonda-oszczedna.json
```
