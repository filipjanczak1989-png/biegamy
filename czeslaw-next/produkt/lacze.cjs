// Po utracie procesu nie będzie już odpowiedzi na żadne z otwartych żądań.
// Ich odrzucenie uruchamia bloki finally zamykające serwery laboratorium.
function lacze(pisz) {
  const czeka=new Map();
  let numer=0;
  let koniec=false;
  function zerwij() {
    koniec=true;
    for(const {blad} of czeka.values()) blad(Error('Przerwano połączenie z Chromium.'));
    czeka.clear();
  }
  function wyslij(method,params,sessionId) {
    return new Promise((ok,blad)=>{
      if(koniec) return blad(Error('Połączenie z Chromium jest zamknięte.'));
      const id=++numer;
      czeka.set(id,{ok,blad});
      try {
        pisz(JSON.stringify({id,method,params,sessionId})+'\0',e=>{if(e) zerwij();});
      } catch {
        zerwij();
      }
    });
  }
  function odbierz(m) {
    const wpis=czeka.get(m.id);
    if(!wpis) return;
    czeka.delete(m.id);
    if(m.error) wpis.blad(Error(m.error.message));
    else wpis.ok(m.result);
  }
  return {wyslij,odbierz,zerwij,liczba:()=>czeka.size};
}
module.exports={lacze};

// Każdy blok ma po 15 przykładów czterech scen w jednym rozmiarze.
function pelnyPomiar(w,minuty) {
  if(![1,10,60].includes(minuty) || !w || w.blad || w.minuty!==minuty ||
    !Number.isFinite(w.sekundy) || w.sekundy<minuty*60 ||
    !Number.isSafeInteger(w.rundy) || w.rundy<3 ||
    !Array.isArray(w.rozdzielczosci) || w.rozdzielczosci.length!==3) return false;
  return [320,640,1280].every((szer,i)=>{
    const m=w.rozdzielczosci.find(x=>x?.szer===szer);
    const n=60*Math.ceil((w.rundy-i)/3);
    return m?.n===n && [m.ms,m.fps,m.p50,m.p95].every(x=>Number.isFinite(x) && x>0) &&
      m.p95>=m.p50 && Number.isInteger(m.spoznione) && m.spoznione>=0 && m.spoznione<=n &&
      Array.isArray(m.detekcje) && m.detekcje.length===4 &&
      Array.from(m.detekcje).every(r=>Array.isArray(r) && r.length===3 &&
        r.every(x=>Number.isInteger(x) && x>=0) && r[0]+r[1]+r[2]===n/4);
  });
}
module.exports.pelnyPomiar=pelnyPomiar;
