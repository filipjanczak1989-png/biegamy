// Drugi zestaw pytań kontrolnych doboru narzędzi (Sports Brain III — A Year With Your Coach). Sformułowania nowe, napisane PO regułach dobor.mjs
// i przed pierwszym pomiarem; reguł po pomiarze nie strojono pod te pytania. Osiem pytań z zamówienia jest w teście, tu są ich niewidziane wcześniej odmiany.
// trwa: w rejestrze jest wcześniejsze obliczenie.
export const PYTANIA_LAT=[
  ['Idę do przodu czy stoję w miejscu?','lata_postep'],['Widać u mnie jakiś rozwój przez te dwa lata?','lata_postep'],['Czy trenuję coraz lepiej?','lata_postep'],['Jest progres czy nie ma?','lata_postep'],
  ['Czemu moje tempo ostatnio siadło?','lata_wolniej'],['Mam wrażenie, że człapię wolniej niż miesiąc temu. Słusznie?','lata_wolniej'],['Skąd ten spadek tempa na rozbieganiach?','lata_wolniej'],['Biegam słabiej niż wiosną, co się stało?','lata_wolniej'],
  ['Porównaj mi 2026 z 2025.','lata_porownanie'],['Który sezon miałem mocniejszy?','lata_porownanie'],['Przebiegłem w tym roku więcej niż w ubiegłym?','lata_porownanie'],['Jak wypadam na tle zeszłego roku?','lata_porownanie'],
  ['Czy biegam teraz bardziej systematycznie?','lata_regularnosc'],['Częściej opuszczam tygodnie niż kiedyś?','lata_regularnosc'],['Jak u mnie z regularnością rok do roku?','lata_regularnosc'],
  ['W którym miesiącu najbardziej zawaliłem?','lata_strata'],['Kiedy uciekło mi najwięcej kilometrów?','lata_strata'],['Ile dni przepadło mi przez przerwy?','lata_strata'],['Gdzie mam największą dziurę w treningu?','lata_strata'],
  ['To życiówka czy po prostu łatwa trasa?','lata_rekord'],['Pobiłem swój najlepszy czas na dychę?','lata_rekord'],['Czy to mój rekord sezonu?','lata_rekord'],['Na tej samej trasie pobiegłem szybciej niż rok temu?','lata_rekord'],
  ['Ile nabiegałem w całym 2025?','okres_podsumowanie'],['Podsumuj mi poprzedni sezon.','okres_podsumowanie'],['Jak wyglądał mój rok w liczbach?','okres_podsumowanie'],['Ile kilometrów mam z ostatnich 365 dni?','okres_podsumowanie'],
  ['Co by dało obcięcie długich wybiegań do 15 km?','sezon_gdyby'],['A gdyby każdy bieg był o jedną piątą krótszy?','sezon_gdyby',true],['Ile czasu bym zaoszczędził, biegając krócej?','sezon_gdyby'],
  ['Po co trener dał mi dziś interwały?','rozmowa_dlaczego'],['Czemu w planie jest akurat 12 km?','rozmowa_dlaczego'],['Jaki był zamysł tego treningu?','rozmowa_dlaczego'],
  ['Nie, chodziło mi o sezon, nie o rok kalendarzowy','rozmowa_popraw',true],['A w zeszłym roku?','okres_podsumowanie',true],['Jaka dziś pogoda?','(katalog)'],['Dzięki, to wszystko','(katalog)']]
