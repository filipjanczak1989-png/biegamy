/* Plik wiedzy Czesława (blizna 614, etap D2). Treść wpisuje Filip; po zmianie trzeba wdrożyć funkcję czeslaw.

   Czesław mówi o LUDZIACH I WYDARZENIACH tylko to, co jest w tym pliku. Czego tu nie ma, tego nie wie
   i odpowiada „Tego nie wiem.” (na stanowisku rozmawia trener; „zapytaj trenera” dokłada tylko tryb klienta). O osobach plik dalej milczy; od blizny 629 ma fakty o studiu, o głosie Czesława i ogólną wiedzę o tętnie.

   ⚠️ REPO JEST PUBLICZNE. Każdy wpis stąd może przeczytać każdy w internecie.
     - Decyzja z 15.12.2026: tu trafia TYLKO wiedza ogólna (studio, wydarzenia, fakty powszechnie znane).
       Fakty o osobach prywatnych (klienci, ich wyniki) nie trafiają do repo: będą w tabeli bazy edytowanej przez trenera.
     - Osoba prywatna wyjątkowo: tylko za jej zgodą na publikację, z datą zgody w polu zgoda.
     - Osoba publiczna albo wydarzenie: tylko fakt powszechnie znany, ze źródłem w polu zrodlo.
     - NIGDY: zdrowie, kontuzje, waga, plany treningowe, adresy, telefony, kwoty.

   FORMAT jednego wpisu (wszystkie pola to napisy):
     { kto: "imię i nazwisko albo nazwa wydarzenia",        do 80 znaków, wymagane
       fakt: "jedno albo dwa zdania, które Czesław może powtórzyć",   do 300 znaków, wymagane
       zgoda: "RRRR-MM-DD",     data zgody osoby prywatnej
       zrodlo: "skąd to wiadomo" }   dla osoby publicznej albo wydarzenia; wymagane jest zgoda ALBO zrodlo

   Przykład (zmyślony, zostaw w komentarzu):
     { kto: "Jan Przykładowy", fakt: "Trener studia, przebiegł sto kilometrów w dziesięć godzin.", zgoda: "2026-12-20" },

   Wpis bez pola kto, fakt albo bez zgody i źródła jest pomijany (pilnuje tego czeslaw-mozg.mjs i test blizna-614). Najwyżej 60 wpisów. */
/** @type {Array<{ kto: string, fakt: string, zgoda?: string, zrodlo?: string }>} */
const WIEDZA = [
  { kto: "Studio BiegaMy", fakt: "W studiu nie ma recepcji ani kasy. Ceny i karnety podaje trener w studiu; Czesław ich nie zna.", zrodlo: "studio BiegaMy, 2026-12-16" },
  { kto: "Głos Czesława", fakt: "Czesław mówi nagranym głosem. Gdy nagranie nie dojdzie, tę samą odpowiedź czyta głos zapasowy urządzenia i dlatego czasem brzmi inaczej.", zrodlo: "studio BiegaMy, 2026-12-16" },
  { kto: "Tętno: strefy", fakt: "Strefy tętna to wskazówka, nie wyrocznia. Spokojny bieg to niska strefa, ale test rozmowy jest prostszy i często lepszy: da się swobodnie mówić pełnymi zdaniami.", zrodlo: "studio BiegaMy, 2026-12-16" },
  { kto: "Tętno: co je podnosi", fakt: "Tętno rośnie w upale, przy odwodnieniu, zmęczeniu, stresie i po złej nocy, więc to samo tempo może dać wyższe tętno. Na długim biegu tętno powoli rośnie przy stałym tempie, to dryf tętna.", zrodlo: "studio BiegaMy, 2026-12-16" },
  { kto: "Tętno: pomiar", fakt: "Pomiar z nadgarstka bywa niedokładny przy interwałach i w zimnie, pas na klatce piersiowej jest pewniejszy. Tętno maksymalne ze wzoru 220 minus wiek to tylko przybliżenie; dokładniej wychodzi z testu albo z zawodów.", zrodlo: "studio BiegaMy, 2026-12-16" },
  { kto: "Tętno spoczynkowe", fakt: "Podwyższone tętno spoczynkowe rano przez kilka dni to sygnał zmęczenia albo choroby: odpuścić mocne treningi; o dalszym planie decyduje trener prowadzący.", zrodlo: "studio BiegaMy, 2026-12-16" },
];

export { WIEDZA };
