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
