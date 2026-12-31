> **Zastąpiony 31.12.2026.** Nie wdrażaj z tego pliku. Obowiązuje `kontrakt-koncowy.json`.

# Kontrakty danych

Jednostki wszędzie: metry, sekundy, s/km, ud./min, punkty, daty `RRRR-MM-DD` (dzień w miejscu biegu). Przykłady: `przyklady/*.json` (dane zmyślone, test pilnuje aktualności).

## Wejście

```js
zapis = {dostawca,id,wersja,aktywny?,duplikatOd?,zrodlo:'gps'|'sprzet'|'recznie'|'gra',utc,strefa,dzien?,metry,czas,ruch|null,grupa,rodzaj,szczegoly?:{teren,zawody,luzno,world},
  pomiary?:{tetno,tetnoMaks,kadencja,podejscia,strefyTetna:[s1..s5],okrazenia:[{metry,sekundy,tetno}]}}
jednostka = {id,data,typ,cel:{metry,sekundy},stan,wykonanie:{metry,sekundy,procent}}          // wynik wykonanie.mjs (One)
trening = {id,dzien,plan?:{powtorzen,metry|sekundy,tempo:{od,do},przerwa},odcinki:[{rodzaj,metry,czas,tetno?,tetnoPoczatek?,tetnoKoniec?,tetnoPoMinucie?}]}
```

## Fakt

```js
{nazwa,wartosc|null,jednostka,zrodlo,podstawa,okres:{od,do}|null,liczbaBiegow,kompletnosc:{stan:'pełne'|'częściowe'|'brak',pokrycie},powodBraku,zakres?,zmiana?}
```

Pola `nazwa, wartosc, jednostka, podstawa, okres, liczbaBiegow, powodBraku, zmiana` są faktem Wiesława (Cloud III). `zrodlo`, `kompletnosc` i `zakres` to rozszerzenie.

## Dla Wiesława (Cloud III): `biegamy-nauka-wieslaw-v1`

```js
import {daneDlaWieslawa,portyWieslawa} from './wieslaw.mjs'
const d=daneDlaWieslawa({zapisy,jednostki,treningi,regeneracja,odczucia,dzis})
// d.pytania.{formaRosnie,dlaczegoGorzej,tempoTrzyMiesiace,realizacjaPlanu,wczorajszeInterwaly,prognoza,prezentacjaSezonu}
// każde: {pytanie,stan:'gotowe'|'częściowe'|'brak danych',fakty:[fakt],brakujace:[{pomiar,powod}],...}
```

| Pytanie | Dodatkowe pola |
|---|---|
| Czy moja forma rośnie? | `seria` (forma dzień po dniu), `tempoSpokojnych` (miesiące) |
| Dlaczego dzisiaj biegło mi się gorzej? | `bieg`, `czynniki:[{kod,…liczby}]`, `nieZnamy`, `zastrzezenie` |
| Jak zmieniło się moje tempo przez trzy miesiące? | `seria` (trzy okna po 30 dni na jednej podstawie), `uwaga` |
| Czy realizuję plan? | po dwa fakty na okres (jednostki, dystans), `rozliczenie`, `niepelne`, `niewykonane` |
| Jak wykonałem wczorajsze interwały? | `trening.wczoraj` (false: ostatni trening, nie wczorajszy), `powtorzenia`, `plan`, `czasPlanu`, `podobne`, `odcinki`, `poprzedniTakiSam` |
| Na jaki wynik mogę obecnie liczyć? | `dystanse` (wynik, ograniczenia), `strefyTempa`, `zastrzezenie` |
| Pokaż mi prezentację mojego sezonu | `prezentacja` w kształcie `wieslaw-prezentacja-v1`, `narracja:null` |

### Kontrakt obliczeń: `biegamy-obliczenia-wieslaw-v1`

`kontrakt-obliczen.mjs: kontraktObliczen()` (przykład: `przyklady/wieslaw-kontrakt-obliczen.json`). Dla każdej liczby: których faktów dotyczy, wzór słowami, jednostka, zaokrąglenie, kiedy liczby nie ma i czego liczba nie znaczy. `obliczenie(fakt)` zwraca wpis dla faktu. Test pilnuje, że każdy fakt oddawany Wiesławowi ma wpis.

Zasady dla rozmowy:

1. Wiesław nie liczy i nie zaokrągla ponownie: mówi wartość faktu w jego jednostce.
2. Fakt bez wartości ma powód braku i ten powód jest odpowiedzią.
3. Przy kompletności częściowej trzeba powiedzieć, z jakiej części danych jest liczba.
4. Realizacja jednostek i realizacja dystansu to dwie liczby (`biegamy-rozliczenie-planu-v1`, `plan.mjs: rozliczenie`, przykład `rozliczenie-planu.json`). 5 km z 8 km to 62,5% dystansu.
5. Czas odcinków, czas przerw i czas całego treningu to trzy liczby (`czasy` w analizie interwałów, `czasPlanu` w pytaniu o interwały). Suma przerw nigdy nie jest czasem treningu.

Podział pracy: liczby, kody czynników i powody braku są tu. Zdania, ton i interpretację pisze Wiesław. `czynniki` to zbieżność liczb, nie przyczyna. `regeneracja` i `odczucia` przekazuje wołający tylko przy zgodzie na AI na danych o zdrowiu; bez nich w kontrakcie ich nie ma.

Porty `rdzen/dane.mjs`: `portyWieslawa(...).forma()` → `{wartosc,jednostka,zmiana,podstawa}`, `.seria(nazwa,{od,do,skala})` → `[{etykieta,wartosc,jednostka}]` (dystans, tempo, czas, obciazenie, tetno), `.analizaTreninguGlosem(id)` → `{odcinki:[{nr,metry,czas}],poprzedniTakiSam}`.

Brakujące intencje po stronie Wiesława (propozycja): prognoza wyniku, wykonanie interwałów, realizacja planu, zmiana tempa w trzech miesiącach. `kontrakt-wieslawa.mjs: daneOTempie` (wersja 3) zostaje bez zmian; propozycja wersji 4: dołożyć `okres` dowolny i fakt w powyższym kształcie.

## Dla Astry II (warsztat trenera): `biegamy-warsztat-trenera-v1`

| Funkcja (`trener.mjs`) | Wynik | Przykład |
|---|---|---|
| `progiZawodnika({zapisy,profil,dzis})` | `{tempoProgowe,tetnoMaks,tetnoProgowe,ftp}`, każdy `{wartosc,jednostka,zrodlo,dzien}` albo `{wartosc:null,powod}` | w `trening-grupowy.json` |
| `treningDlaGrupy(szablon,zawodnicy)` | `{zawodnikow,gotowych,zZamiennikiem,niepelnych,brakujaceProgi,zawodnicy:[{id,stan,brakuje,kroki:[{cel:{stan,od,do,jednostka,zCzego,jak}}]}]}` | `trening-grupowy.json` |
| `ocenaOdcinkow(rozwin(kroki),wykonanie)` | `{odcinki:[{krok,odcinek,stan,dlugosc,cel:{zmierzone,odchylenie,kierunek},uwagi}],podsumowanie:{…,zgodnosc:fakt,stan}}` | `ocena-odcinkow.json` |
| `porownanieZawodnikow(lista 2–4,dzis)` | `{zawodnicy,miary:[{pole,wartosci,porownywalne,brakuje,rozstep}],uwagi}` | `porownanie-zawodnikow.json` |
| `zestawienieGrupy(lista,dzis)` | `{osob,stany,mediany,zSygnalem,sygnaly,wiersze}` | `zestawienie-grupy-15.json`, `…-100-podsumowanie.json` |
| `progiMonitorowania({zapisy,jednostki,dzis,ustawienia})` | `{stan,progi:{obciazenie,dni,kilometry},zrodloProgow,sygnaly:[{kod,rodzajProgu,wartosc,prog,zrodlo}]}` | `progi-monitorowania.json` |
| `stanDanych({zapisy,synchronizacja,dzis,teraz})` | `{wniosek,aktywnosc,synchronizacja,pomiary,wyjasnienie}` | `stan-danych.json` |

Stany odcinka: `zgodny`, `poza celem`, `skrócony`, `wydłużony`, `pominięty`, `częściowo oceniony`, `bez oceny`, `poza planem`. Stany treningu: `oceniony`, `oceniony częściowo`, `niedokończony`, `niewykonany`.
Wniosek stanu danych: `dane kompletne`, `brak pomiarów`, `brak aktywności`, `nieaktualna synchronizacja`.
Stan zawodnika w treningu grupowym: `gotowy`, `z zamiennikiem`, `niepełny`.

Moduł nie rozstrzyga dostępu: lista zawodników trenera i zgody są po stronie One. Inspiracja OpenAthlete: tylko opis funkcji z publicznego README (cele ze stref własnych zawodnika, ocena każdego interwału względem planu, zgodność, objętość i forma grupy na jednym ekranie); kodu nie czytałem, dokumentacja była niedostępna z tej sesji.

## Centrum analiz

`centrum({zapisy,jednostki,treningi,regeneracja,odczucia,dzis})` → `{dziennik,przeglad,statystyki:{dzien,tydzien,miesiac,sezon,rok},obciazenie,forma,interwaly,wieslaw,story}`. `okresDowolny(dane,od,do)` → `{podsumowanie,porownanie}`.
