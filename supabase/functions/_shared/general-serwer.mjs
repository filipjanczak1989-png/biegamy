// general na serwerze (G1): TEN SAM plik js/generator-planu.js co w przeglądarce, bez kopii. Pliki js/ to zwykłe skrypty (jak js/riegel.js, js/koperta-planu.js):
// import z efektem ubocznym wystawia je na globalThis, a ten moduł tylko oddaje je jako eksporty. Kolejność importów jest kolejnością wykonania.
import "../../../js/riegel.js";
import "../../../js/generator-planu.js";
import "../../../js/koperta-planu.js";

const g = globalThis;
const general = g.GeneratorPlanu;
const Koperta = g.BM_KOPERTA;
if (!general || !Koperta) throw new Error("general-serwer: silnik lub koperta nie wystawione na globalThis");

export { general as GeneratorPlanu, Koperta };
export const uloz = general.uloz;
export const ulozZWariantem = general.ulozZWariantem;
export const koperta = Koperta.koperta;
export const sprawdz = Koperta.sprawdz;
