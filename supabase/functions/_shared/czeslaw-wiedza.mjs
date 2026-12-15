/* Plik wiedzy Czesława (blizna 614, etap D2). Treść wpisuje Filip; po zmianie trzeba wdrożyć funkcję czeslaw.

   Czesław mówi o LUDZIACH I WYDARZENIACH tylko to, co jest w tym pliku. Czego tu nie ma, tego nie wie
   i odpowiada „Tego nie wiem, zapytaj trenera”. Dziś plik jest pusty, więc o nikim nie opowiada.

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
];

export { WIEDZA };
