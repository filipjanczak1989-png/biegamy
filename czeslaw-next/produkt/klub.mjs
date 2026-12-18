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
export function powtorka(probki,tempo) {
  if(!Number.isFinite(tempo)||tempo<=0) throw RangeError('Tempo.');
  const punkty=probki.map(([s,bpm])=>({
    tempo:Number.isFinite(s) && s>0?s:null,
    bpm:Number.isInteger(bpm) && bpm>0 && bpm<=255?bpm:null,
  }));
  function klatka(i) {
    if(!Number.isSafeInteger(i)||i<0||i>=punkty.length) return null;
    const p=punkty[i];
    const roznica=p.tempo===null?null:Math.round(p.tempo-tempo);
    return {...p,roznica,klucz:roznica===null?'gps':roznica < -10?'zaSzybko':
      p.bpm===null?'brakPulsu':'cisza'};
  }
  return {klatka,ilosc:punkty.length};
}
