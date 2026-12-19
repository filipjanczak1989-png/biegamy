import { urzadzenie } from './most.mjs';
let krok;
globalThis.otworz = (zapis, teraz) => {
  krok = null;
  krok = urzadzenie({zrodlo:'telefon', rodzaj:'Spokojny', zapis, teraz});
  return true;
};
globalThis.przyjmij = e => {
  if(!krok || !e || Object.hasOwn(e,'zrodlo')) return null;
  return krok({...e,zrodlo:'telefon'});
};
