# Wiesław: silnik humoru

Humor Wiesława jest sytuacyjny. Żart powstaje tylko wtedy, gdy w danych albo w rozmowie coś się naprawdę wydarzyło.
Kod: `czeslaw/wieslaw.mjs` (`kontekstHumoru`, `dobierzZart`, `rozmowaLudzka`, `pamiecZartow`).

## Jak to działa

1. **Sytuacja.** Reguły sportowe wystawiają sygnały z liczb (`w.sygnal`): za szybki spokojny bieg, za szybki początek, szybsza
   końcówka, równy bieg, seria w zakresie, blok budowania, powrót po przerwie. Starsze reguły rozpoznaje się po treści odpowiedzi
   (rekord, wolne, spokój w zespole). Zwykłe zdania człowieka (pizza, buty, deszcz, rower, siłownia, „a ty sam biegasz”) są
   sytuacjami rozmowy.
2. **Czy wolno.** Humor jest zamknięty, gdy: osoba go wyłączyła, odpowiedź dotyczy zdrowia, pada ból albo trudna chwila, trwa cisza
   po trudnej chwili (sześć odpowiedzi), odpowiedź jest poważna (zmęczenie, opuszczony trening, „nie wiem”), wśród sygnałów jest
   powrót po przerwie, albo od ostatniego żartu padło za mało odpowiedzi.
3. **Jaki ton.** Lekki (uśmiech bez adresata) albo docinek (przytyk do sposobu trenowania, nigdy do osoby). Docinek wymaga zgody
   w ustawieniach i nie pada na lustrze ani w recepcji. W rozmowie trenera o treningu zawodnika Wiesław nie żartuje wcale:
   nie obgaduje podopiecznych. Trener słyszy żart tylko o sprawach zespołu (na przykład spokojny dzień w odprawie).
4. **Które słowa.** Z najważniejszej sytuacji, zdanie, którego osoba ostatnio nie słyszała. Wybór jest stały dla osoby, dnia i pytania.
   Gdy wszystkie zdania sytuacji już padły, mówi następna sytuacja albo Wiesław milczy. Woli zamilknąć, niż się powtórzyć.

To nie jest losowanie tekstów: krok 1 do 3 daje obiekt z sytuacjami i danymi. Dziś słowa dobiera bank zdań, w przyszłości ten sam
obiekt dostanie model językowy.

## Częstotliwość

| Humor | Żart najwyżej | Tryby |
|---|---|---|
| wyłączony | nigdy | profesjonalny, analityk, minimalista |
| rzadko | co szósta odpowiedź | przyjazny, motywator |
| umiarkowanie | co trzecia odpowiedź | swojski (domyślny) |
| często | co druga odpowiedź | dobry kumpel |

Wiesław pamięta 20 ostatnich żartów osoby przez 60 dni (same identyfikatory zdań). „Nieśmieszne” zaraz po żarcie obniża humor
o stopień i zostaje jako ustawienie. Śmiech niczego nie zmienia.

## Sytuacje i ich warunki

| Sytuacja | Warunek w danych | Ton |
|---|---|---|
| za szybki spokojny bieg | spokojny bieg, średnie tempo ponad 3% szybsze od zakresu z planu | docinek, lekki |
| za szybki początek | pierwsze okrążenie ponad 3% szybsze od średniej, ostatnie ponad 3% wolniejsze, druga połowa wolniejsza | docinek, lekki |
| szybsza końcówka | druga połowa co najmniej 2% szybsza | lekki |
| równy bieg | rozrzut tempa do 3% | lekki |
| seria w zakresie | wszystkie powtórzenia w zakresie, rozrzut do 3% | lekki |
| rekord | rekord z tego miesiąca | lekki |
| blok budowania | co najmniej trzy tygodnie wzrostu, do 10% na tydzień | lekki |
| dzień wolny | dziś bez treningu w planie | lekki |
| spokój w zespole (trener) | nikt nie wymaga uwagi | lekki |
| powrót po przerwie | co najmniej dwa puste tygodnie | bez humoru: przyczyny przerwy Wiesław nie zna |

## Czego jeszcze nie ma

- „Kolejna próba dołożenia treningu” i „Ja cię znam, zaraz znowu przyspieszysz” wymagają historii z kilku tygodni. Zdania są w banku,
  sygnał nie jest jeszcze wystawiany, więc nie padają.
- Trening o piątej rano: One nie oddaje Wiesławowi godziny treningu.
- Pierwsze ukończone 5 km: brak sygnału „pierwszy raz na tym dystansie”.
- Powitanie po przerwie z żartem o odinstalowanej aplikacji celowo nie istnieje: Wiesław nie wie, czy przerwa nie była chorobą.
- Bank ma 27 zdań w 12 sytuacjach i 15 zdań zwykłej rozmowy. To mało na miesiące rozmów; po kilku tygodniach Wiesław będzie częściej
  milczał niż żartował. Rozwiązaniem jest większy bank albo model.

## Granice

Żadnych żartów z wagi, wyglądu, niepełnosprawności, wieku, chorób i słabości osoby. Żart nie zawiera liczb i nie udaje danych.
Żart nie pada przy danych o zdrowiu. Na wspólnych powierzchniach bez docinków. Próby czytają cały bank pod tym kątem.
