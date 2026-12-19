// W tej wersji pamięć obejmuje tylko aktualne podsumowanie przykładu.
// Port nowej sesji nie może ani odczytać ani zamknąć poprzedniej.
export function rejestrProb() {
  let aktywna=null;
  function wyczysc() {
    aktywna=null;
  }
  function otworz(profil) {
    wyczysc();
    if(!['A','B'].includes(profil)) throw Error('Wybierz przykład.');
    const klucz=Symbol();
    aktywna={klucz,profil};
    function zapisz(raport) {
      if(aktywna?.klucz!==klucz || aktywna.wynik || !Array.isArray(raport) ||
        !raport.length || raport.length>1000) return false;
      const etapy=[];
      for(const e of raport) {
        if(!e || typeof e.czas!=='boolean' || !Number.isFinite(e.cel) || e.cel<=0 ||
          !Number.isFinite(e.wynik) || e.wynik<e.cel || e.zrodlo!=='własne') return false;
        // Tylko ukończone dawki. Bez identyfikatorów, pomiarów i tekstu.
        etapy.push({jednostka:e.czas?'s':'powt.',wykonano:Math.floor(e.wynik)});
      }
      aktywna.wynik={profil,etapy,demo:true};
      return true;
    }
    function odczyt() {
      return aktywna?.klucz===klucz && aktywna.wynik ? structuredClone(aktywna.wynik) : null;
    }
    return Object.freeze({zapisz,odczyt});
  }
  return {otworz,wyczysc};
}

// Regulator tylko dodaje czas odpoczynku do limitu Vision. Nigdy nie przyspiesza CPU.
export function regulator() {
  let srednia=0;
  let ostatni;
  return (minimum,ms,backend)=>{
    if(backend!==ostatni || !ms) srednia=0;
    ostatni=backend;
    if(!Number.isFinite(ms) || ms<=0) return minimum;
    srednia=srednia ? .8*srednia+.2*ms : ms;
    // Do 20% czasu na obsługę ekranu przy wolnej inferencji.
    return Math.max(minimum,Math.min(100,Math.ceil(srednia/4)));
  };
}

export function pasek(d) {
  if(!d) return 'Kamera wyłączona · detektor wyłączony';
  const liczba=x=>Number.isFinite(x)?x.toFixed(1):'brak';
  return ['Kamera · '+d.stan,'Model · '+d.model,d.backend??d.stanBackendu,
    liczba(d.fps)+' FPS','p50 / p95 · '+liczba(d.p50)+' / '+liczba(d.p95)+' ms',
    'Spóźnione · '+(d.odrzucone??0),'Odrzucone · '+(d.pominiete??0)].join('   /   ');
}
