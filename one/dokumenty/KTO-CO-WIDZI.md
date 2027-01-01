# Kto co widzi: zgoda, historia, trasa, zdrowie

Sprawdzone na osobach zmyślonych. Próby: `zasady-do-decyzji.test.mjs`, `prywatne.test.mjs`, `prywatne/proba-domu.py`, `convergence-zdrowie.test.mjs`, `rc24-relacje.test.mjs`.

## Trening sprzed zgody

Wicedyrektor zobaczył zdanie: „Trener widzi ten trening. Jest sprzed Twojej obecnej zgody, ale zapisał się po niej”. Zdanie było prawdziwe. Liczy się chwila zapisu, a nie data biegu.

| Kiedy był bieg | Kiedy trafił do One | Dziś | Wariant ochronny |
|---|---|---|---|
| przed zgodą | przed zgodą | trener nie widzi | nie widzi |
| przed zgodą | po zgodzie, na przykład z pliku | **widzi** | nie widzi |
| w trakcie zgody | w trakcie zgody | widzi | widzi |
| w trakcie zgody, którą potem cofnięto | w trakcie zgody | nie widzi od razu po cofnięciu | tak samo |
| bez zgody | po ponownej zgodzie | **widzi** | nie widzi |
| za poprzedniego trenera | przy nowym trenerze | **widzi nowy** | nie widzi |
| w trakcie obecnej zgody | w trakcie obecnej zgody | widzi | widzi |

Ekran zawodnika i to, co trener naprawdę dostaje, są zgodne w każdym wierszu, w obu wariantach. Cofnięcie działa od razu, także dla treningów już obejrzanych. Ponowna zgoda nie oddaje dawnych.

**Rekomendacja: wariant ochronny.** Człowiek, który dziś włącza trenera i jutro wczytuje pliki z całego roku, nie ma powodu sądzić, że właśnie pokazał mu rok życia. Cena: trener nie zobaczy historii, nawet gdy zawodnik by tego chciał. Świadome „Pokaż trenerowi ten dawny trening” byłoby nową funkcją i wymaga osobnej decyzji.

W trybie domowym wariant ochronny jest włączony. Poza nim nic się nie zmieniło.

## Reszta

| Co | Gdzie leży | Kto widzi |
|---|---|---|
| Trasa, mapa, wykresy | w przeglądarce osoby. Serwer nigdy jej nie dostaje | tylko ona, na tym urządzeniu |
| Zapamiętana trasa | na tym urządzeniu, zaszyfrowana, po osobnej zgodzie przy treningu | tylko ona. Nie wchodzi do kopii |
| Grafika do udostępnienia | tworzy ją osoba | bez trasy i miejsca startu |
| Ocena i notatka po treningu | serwer, po zgodzie na dane o zdrowiu | osoba. Trener dopiero po zaznaczeniu „Pokaż” przy tym treningu i zgodzie na odczucia |
| Alarm, „Wstrzymaj treningi” | serwer, bez opisu | tylko osoba. Trener o tym nie wie, chyba że ona sama mu powie (`wstrzymanie.test.mjs`) |
| Tętno z pliku | w przeglądarce | tylko osoba |
| Wiadomości | serwer | dwie osoby rozmowy. Po końcu współpracy: „Pobierz moje dane” |
| Odznaki | serwer | osoba. Inni tylko po wyborze przy profilu |
| Zdjęcia | serwer, po usunięciu danych o miejscu i aparacie | według widoczności wpisu. W domu wyłączone |

## Strefa domu

Kod, który ucina trasę wokół domu, początek i koniec, jest gotowy (Astra I, `mapy/przestrzen.mjs`), ale **nie ma go na ekranie**. Dziś nie jest potrzebny, bo trasa nie opuszcza urządzenia i nie da się jej nikomu pokazać. Zanim powstanie jakiekolwiek udostępnianie trasy, strefa domu musi być włączona i domyślna.

## Ochrona zdrowia po 30 dniach

Dwa gotowe warianty tego samego przełącznika (`poTerminieOchrony`): `wraca`, czyli plan wraca sam, i `potwierdz`, czyli czeka na odpowiedź osoby. W domu działa drugi. Ochrona, 112 i „Pomoc i bezpieczeństwo” działają bez Wiesława. Który wariant ma obowiązywać wszystkich, rozstrzyga Dyrektor po rozmowie z lekarzem.
