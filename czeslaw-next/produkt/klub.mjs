import { wydarzenie } from '../analizy/fakty.mjs';

// Wyłącznie lokalny adapter. W wersji publicznej brak skonfigurowanego źródła.
// Model, pole tekstowe i parametry URL nie mają dostępu do zatwierdzania wyniku.
export function publiczne(dane, uprawniony) {
  if (typeof uprawniony!=='function' || uprawniony(dane)!==true) return null;
  return wydarzenie(dane??{});
}

export function wyzwanie(raport, katalog) {
  const km=raport?.razem?.km;
  if(!Number.isFinite(km) || km<0) return null;
  return {
    cel:raport.procentCelu!==null && raport.procentCelu>=100,
    progi:katalog.filter(x=>x.km>0 && km>=x.km).map(x=>x.name),
  };
}

// Dane szeregu to wyłącznie wyniki. Bez śladu GPS, czasu kalendarzowego ani tożsamości.
export { powtorka } from './powtorka.mjs';
