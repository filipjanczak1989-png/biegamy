(() => {
  'use strict';
  // Robocze progi geometryczne prototypu, do kalibracji z trenerem.
  const PROGI = Object.freeze({ pewnosc: .55, gora: 165, zejscie: 145, dol: 105, biodra: .08, kolana: .75, tulow: 55, alfa: .5, przerwa: 250, glos: 4000 });
  const BRAK = 'Nie widzę cię całego. Odsuń się trochę.';
  const BOL = 'Jak coś boli, przerywamy i mówimy trenerowi.';
  const liczby = 'Jeden,Dwa,Trzy,Cztery,Pięć,Sześć,Siedem,Osiem,Dziewięć,Dziesięć,Jedenaście,Dwanaście,Trzynaście,Czternaście,Piętnaście,Szesnaście,Siedemnaście,Osiemnaście,Dziewiętnaście,Dwadzieścia'.split(',').map(x => x + '.');
  const kwestie = () => [BRAK, BOL, 'Głębiej.', 'Kolana na zewnątrz.', 'Plecy prosto.', 'Biodra wyżej.', 'Biodra niżej.', 'Dobrze, trzymaj.', 'Kolejne powtórzenie.', ...liczby];
  const odleglosc = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function kat(a,b,c) {
    const d = odleglosc(a,b)*odleglosc(c,b);
    return d ? Math.acos(Math.max(-1,Math.min(1,((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/d)))*180/Math.PI : NaN;
  }
  const pewny = p => !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.score >= PROGI.pewnosc;
  function utworz(cwiczenie='przysiad') {
    let faza='czekaj', licznik=0, czas=0, ostatni=null, poprzednie=null;
    const glos = new Map();
    function krok(punkty,t) {
      let wskazowka='', mowa=[], powtorzenie=false;
      const wynik = () => ({licznik,czas,wskazowka,mowa,powtorzenie});
      const boki = [[5,11,13,15],[6,12,14,16]];
      const widoczne = boki.filter(b => b.every(i=>pewny(punkty[i])));
      function powiedz() {
        if(wskazowka && t-(glos.get(wskazowka) ?? -Infinity)>=PROGI.glos) {
          glos.set(wskazowka,t); mowa.push(wskazowka);
        }
      }
      if (!widoczne.length || !pewny(punkty[0])) {
        faza='czekaj'; poprzednie=null; ostatni=null; wskazowka=BRAK; powiedz(); return wynik();
      }
      if(ostatni!==null && t-ostatni>PROGI.przerwa) { faza='czekaj'; poprzednie=null; ostatni=null; }
      const dt=ostatni===null?0:Math.max(0,t-ostatni); ostatni=t;
      const p=punkty.map((v,i)=>pewny(v)&&pewny(poprzednie?.[i])?{...v,x:v.x*PROGI.alfa+poprzednie[i].x*(1-PROGI.alfa),y:v.y*PROGI.alfa+poprzednie[i].y*(1-PROGI.alfa)}:v);
      poprzednie=p;
      const [s,h,k,a]=widoczne[0].map(i=>p[i]);
      const zgiecie=kat(h,k,a);
      if(cwiczenie==='deska') {
        const dx=a.x-s.x;
        if(Math.abs(dx)<odleglosc(s,a)*.7 || !Number.isFinite(zgiecie) || zgiecie<150) { wskazowka=BRAK; powiedz(); return wynik(); }
        const blad=(h.y-s.y-(a.y-s.y)*(h.x-s.x)/dx)/odleglosc(s,a);
        wskazowka=blad>PROGI.biodra?'Biodra wyżej.':blad< -PROGI.biodra?'Biodra niżej.':'Dobrze, trzymaj.';
        if(wskazowka==='Dobrze, trzymaj.') czas+=dt;
      } else {
        const gleboko=zgiecie<=PROGI.dol && h.y>=k.y;
        if(faza==='czekaj' && zgiecie>=PROGI.gora) faza='gora';
        else if(faza==='gora' && zgiecie<=PROGI.zejscie) faza='zejscie';
        else if(faza==='zejscie' && gleboko) faza='dol';
        else if(faza==='dol' && zgiecie>=PROGI.gora) {
          faza='gora'; licznik++; powtorzenie=true; mowa.push(liczby[licznik-1]||'Kolejne powtórzenie.');
        } else if(faza==='zejscie' && zgiecie>=PROGI.gora) { faza='gora'; wskazowka='Głębiej.'; }
        if(faza==='zejscie' && !gleboko) wskazowka='Głębiej.';
        if(zgiecie<PROGI.zejscie && Math.atan2(Math.abs(s.x-h.x),h.y-s.y)*180/Math.PI>PROGI.tulow) wskazowka='Plecy prosto.';
        if(widoczne.length===2 && zgiecie<PROGI.zejscie && Math.abs(p[15].x-p[16].x)>odleglosc(s,h)*.6 && Math.abs(p[13].x-p[14].x)<Math.abs(p[15].x-p[16].x)*PROGI.kolana) wskazowka='Kolana na zewnątrz.';
      }
      powiedz(); return wynik();
    }
    return {krok};
  }
  globalThis.BM_CZESLAW_KAMERA=Object.freeze({PROGI,kat,pewny,utworz,kwestie,BOL});
})();
