# Kontrakt rozszerzonego treningu

Dla Astry II (formularz i ekrany), Astry III (import i skan) oraz migracji. Właściciel kontraktu: Klaudiusz I. Kod: `one/rozszerzony-trening.mjs`. Test: `one/integralnosc-sportowa.test.mjs`. Zmianę pola uzgadnia się tutaj, zanim ktoś ją zapisze.

## Zasada

Trening w dzienniku ma trzy pewne liczby: start, dystans i czas. Wszystko inne stoi obok niego pod tym samym kluczem `dostawca/numer`. Dzięki temu poprawka pogody nie tworzy nowej wersji biegu, a brak pola niczego nie blokuje.

| Pole | Skąd zwykle | Gdzie leży | Kto widzi | Stan |
|---|---|---|---|---|
| start, dystans, czas, czas ruchu | wpis, zegarek, plik | dziennik | autor, trener z zakresem „treningi” | działa |
| rodzaj biegu | wpis, plan, dawna aplikacja | `rodzajBiegu` | jak wyżej | działa |
| odcinki, przerwy, międzyczasy | wpis, skan | dziennik, `odcinkiReczne` | jak wyżej | działa przy biegu z ręki |
| podbiegi `wGore`, teren, pogoda, temperatura, sprzęt | wpis, skan, dawna aplikacja | teczka, `szczegoly` | jak wyżej | działa |
| zawody `zawody`, start treningowy `luzno` | wpis, dawna aplikacja | teczka, `szczegoly` | jak wyżej | działa |
| odnośnik do innego serwisu | wpis, dawna aplikacja | teczka, `link` | tylko autor | działa, bez pola na ekranie |
| samopoczucie, notatka | wpis | `ocenaTreningu` | trener tylko z zakresem „odczucia” | działa po zgodzie na odczucia |
| tętno wpisane z ręki | skan, wpis | nigdzie | | czeka: treść zgody go nie obejmuje |
| kalorie treningu | skan, wpis | nigdzie | | czeka: żadna zgoda ich nie obejmuje |
| zdjęcie i plik przy treningu | wpis | nigdzie | | czeka na decyzję o prywatnych plikach |
| moc, kadencja | plik | tylko podgląd otwartego pliku | autor | czeka |

Pole „czeka” ma być na ekranie nazwane jako niezapisane. Nie wolno go przyjąć i zgubić.

## Jak użyć

```js
import {podziel} from '/rozszerzony-trening.mjs'
const p=podziel(podglad.dane)          // podglad z one/skan/kontrakt.mjs, wersja 1
// p.wpis        do polecenia zapiszReczny (dołóż wersja i potwierdzam)
// p.szczegoly   do zapiszTeczke {rodzaj:'szczegoly', id:'reczny/'+numer, wersja:0, dane}
// p.link        do zapiszTeczke {rodzaj:'link', ...}
// p.ocena       do ocenaTreningu, tylko gdy osoba ma zgodę na odczucia
// p.niezapisane [{pole, powod}] pokaż przed zatwierdzeniem
```

Kolejność: najpierw `zapiszReczny`, potem reszta z numerem, który zwrócił. Gdy połączenie padnie w środku, bieg już jest, a ponowienie `zapiszTeczke` z tą samą treścią niczego nie dubluje.

Odnośnik przyjmujemy wyłącznie jako `https`, bez danych logowania, parametrów i fragmentu, bo bywają w nich żetony dostępu. One go nie otwiera.

## Jedno źródło wyników

Rekordy, prognozy, tempo progowe, profil, porównanie ze znajomym i odpowiedzi Wiesława liczą się z jednej listy: `wynikiOsoby` w `analiza.mjs`. Reguły stoją w `rekordy.mjs`:

- dystans jest pełny od całych metrów (półmaraton od 21 097 m) do 2% dłuższego, na każdym ekranie tak samo;
- bieżnia mechaniczna i World stoją osobno, nie są rekordem i nie zasilają prognozy;
- prognoza bierze wyniki z ostatnich 183 dni i dopiero wśród nich wybiera najlepszy;
- start treningowy może być rekordem, ale nie zasila prognozy, bo nie mówi, na co osobę stać.

Ekran pokazuje wynik tej listy i nie liczy własnego.
