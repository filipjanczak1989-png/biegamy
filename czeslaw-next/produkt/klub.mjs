import { wydarzenie } from '../analizy/fakty.mjs';

// Wyłącznie lokalny adapter. W wersji publicznej brak skonfigurowanego źródła.
// Model, pole tekstowe i parametry URL nie mają dostępu do zatwierdzania wyniku.
export function publiczne(dane, uprawniony) {
  if (typeof uprawniony!=='function' || uprawniony(dane)!==true) return null;
  return wydarzenie(dane??{});
}

export { wyzwanie } from './wyzwanie.mjs';

// Dane szeregu to wyłącznie wyniki. Bez śladu GPS, czasu kalendarzowego ani tożsamości.
export { powtorka } from './powtorka.mjs';
