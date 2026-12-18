import { urzadzenie } from './most.mjs';
let krok;
globalThis.otworz = (zapis, teraz) => {
  krok = urzadzenie({zrodlo:'telefon', rodzaj:'Spokojny', zapis, teraz});
  return true;
};
globalThis.przyjmij = e => krok({...e,zrodlo:'telefon'});
