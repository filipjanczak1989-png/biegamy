# Sports Brain VII: prawda o każdym kilometrze

31.12.2026. Symulacja na One `37a8c607`, czyli jeszcze bez łatki 03; dziś 03 jest już w One. Dane zmyślone, bez płatnych wywołań, bez zmian zasad.

**Najważniejsze:** suma u trenera zawsze równa się sumie w dzienniku, a każdy kilometr roku ma swój wpis. Kilometry psują się wcześniej: gdy zegar w podróży jest przestawiony, gdy zapis się urwie albo gdy jazda zostanie zapisana jako bieg.

## Dziesięć lat, 500 osób

966 241 treningów, 1 239 131 pomiarów, 9,75 mln km. Drugi przebieg z innym ziarnem dał ten sam obraz. **Częstość awarii i podróży to moje założenia**, a nie pomiar prawdziwych osób. Liczby pokazują, co One robi w danym przypadku, a nie jak często to się zdarza.

| | Bez łatek | Z łatką 03 | Z 03 i 04 |
|---|---|---|---|
| Ten sam bieg policzony dwa razy po podróży | 310 | 199 | 23 |
| To samo, bo zegar nie zmienił czasu na letni lub zimowy | 178 | – | 14 |
| Słuszne pytania o zegar | 0 | 276 | 456 |
| Niesłuszne pytania o zegar | 0 | 3764 | 3764 |
| Niesłuszne odznaki, na około 11 820 | 38 | 38 | 36 |

- Roczna suma kilometrów różni się od prawdy zwykle o 0,9%, w 95% przypadków najwyżej o 2,7%. Największa różnica: 8,7%.
- Prawie wszystkie niesłuszne pytania pochodzą z par, które ustawiłem złośliwie: dwa podobne treningi dokładnie co 1, 2 albo 3 godziny.
- Niezależny rachunek w Pythonie: 122 500 porównań, 0 różnic. Prawdziwa bramka One odpowiedziała na próbce jak model.

**Dwa podobne treningi jednego dnia:** 72 osoby, 55 182 pary. Przy prawdziwych odpowiedziach nie zginął żaden bieg. Przy co dwudziestej odpowiedzi błędnej zginęło 158 biegów, 964 km. Zwykłych par One pyta o około 0,6%.

**Pytania po zmianie producenta zegarka:** 90 osób dostało co najmniej 50 pytań w jeden dzień, najwięcej 97. Jedno pytanie zbiorcze byłoby lepsze.

## Dziennik, rekordy, odznaki, klasyfikacje, akcje, trener

| Porównanie | Wynik |
|---|---|
| Trener wobec dziennika | 0 różnic |
| Odznaki | 38 niesłusznych, 27 pominiętych |
| Rekordy | z 2000 sprawdzonych 905 to ten sam bieg co naprawdę; najczęstszy powód to 1–2% błędu GPS przy progu dystansu |
| Akcje | 248 tys. km doszło po ogłoszeniu wyniku, z późnych importów |
| Klasyfikacje | w 79 ze 120 miesięcy podium różni się od prawdziwego, bo decydują małe błędy GPS |
| Dzień w miejscu biegu a dzień w Polsce | różni 2905 biegów; żadna odznaka przez to nie doszła ani nie przepadła |

## Siedem niesłusznych odznak z Sports Brain VI

| Osoba | Odznaka | Zmierzone | Prawdziwe | Powód |
|---|---|---|---|---|
| 3 | granice | 254,3 km | 249,8 km | skok GPS w telefonie |
| 189 | 300 km miesiąca | 301,0 | 296,5 | błąd urządzenia |
| 246 | 60 km tygodnia | 60,4 | 60,0 (59 964 m) | błąd urządzenia, 36 m pod progiem |
| 471 | 200 km miesiąca | 200,0 | 199,8 | błąd urządzenia |
| 321 | granice | 254,4 | 228,3 | jazda zapisana jako bieg |
| 427 | 300 km miesiąca | 302,9 | 270,2 | jazda zapisana jako bieg |
| 434 | 80 km tygodnia | 87,1 | 60,0 | jazda zapisana jako bieg |

Czterech pierwszych nie da się wykryć bez krzywdzenia uczciwych. Odznaki zostają.

## Co zmienia jedna poprawka

Sprawdziłem 16 rodzajów poprawek i 1499 poprawek u 500 osób. Zwykle zmienia się 13 innych wyników, najwięcej 46.

- Zawsze zmienia się dziennik. W ponad 80% przypadków także raport trenera, profil i sprzęt. Rekord w 2,8%.
- Nic nie zmieniają: sama nazwa, ukrycie drugiego zapisu tego samego biegu i dwie poprawki, które się znoszą.
- Żadna poprawka nie ruszyła dziennika ani raportu trenera poza dniem, tygodniem, miesiącem i rokiem tego biegu.
- Żadna odznaka nie znikła, a zamknięta akcja nigdy się nie zmieniła.

Celowo nie idą za poprawką: zamknięte wyniki akcji, suma osób, które odeszły, rekord wpisany ręcznie, odznaki i medale.

## Pochodzenie kilometra

Tak, każdy rok da się rozłożyć na wpisy i suma się zgadza (0 różnic). Dla każdego wpisu widać: pierwszy pomiar, wybrany drugi pomiar albo poprawkę osoby. Kod: `pochodzenie-kilometra.mjs`.

One nie zapisuje: nazwy urządzenia przy wybranym drugim pomiarze, modelu telefonu, wersji aplikacji ani odrzuconych zapisów. Plik GPX lub FIT i wpis ręczny dostają zawsze polską strefę.

## Ekran „Dlaczego mój wynik się zmienił”

Propozycja: co poprawiono, było i jest, co jeszcze się przeliczyło i co zostaje. Gdy One nie zna powodu, mówi to wprost. Kod: `wyjasnienie-zmiany.mjs`, obejrzany w przeglądarce na szerokości 390 i 320 px. Na prawdziwym telefonie go nie oglądałem.

```bash
node one/sport-science/demo/serwer.mjs
```

Adres: `http://127.0.0.1:8791/sport-science/demo/wyjasnienie.html`

Wyniki: `odbior/wyniki-147/sb7.json`. Powtórzenie: `TZ=Europe/Warsaw node one/sport-science/odbior/dziesiec-lat.mjs 500 2027`.
