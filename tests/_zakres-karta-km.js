/* blizna-535: wydzielenie karty „Kilometry” do js/karta-km.mjs to osobny zakres zmian w zawodnik.html i sw.js.
   Testy zakresu starszych paczek (498–522) porównują te pliki z origin/main; tu jest jedno miejsce, które mówi im, co należy do 535.
   Co dokładnie zostało w zawodnik.html, sprawdza tests/blizna-535-karta-km.test.js (treść, nie różnica). */
'use strict';

/** Filtr linii wyniku `git diff -U0`: odrzuca kawałki z wnętrza _renderKmLongterm i linię dołączenia modułu. Stanowy: nowy na każde porównanie. */
function pozaKartaKm() {
  let wKarcie = false;
  return (l) => {
    if (/^@@ /.test(l)) { wKarcie = /@@ window\._renderKmLongterm = async function\(tryb\) \{/.test(l); return true; }
    if (wKarcie && /^[+-]/.test(l)) return false;
    return !/^[+-].*<script src="js\/riegel\.js"><\/script>/.test(l);
  };
}

/** sw.js bez linii precache modułu karty. */
const swBezKartyKm = (t) => String(t).replace(/\n {2}'\/js\/karta-km\.mjs',[^\n]*/, '');

module.exports = { pozaKartaKm, swBezKartyKm };
