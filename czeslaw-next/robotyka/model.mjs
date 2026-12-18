import { poczatek, zdarzenie, obraz } from '../robot/gesty.mjs';

// Jednostki i geometria wyłącznie ilustracyjne. XYZ, oś Y w górę.
export const gniazda=Array.from({length:6},(_,i)=>{
  const kat=(i-2.5)*.39;
  return [1.15+1.6*Math.sin(kat),.55,.6+1.6*Math.cos(kat)];
});
const tacka=[.55,.55,2.7];
const bark=[1.05,1.9,0];
const spoczynek=[1.4,1.2,.6];
const odleglosc=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const mieszaj=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t*t*(3-2*t));

export function stanowisko3d(zasieg=3.6) {
  if (!Number.isFinite(zasieg)||zasieg<1||zasieg>5) throw RangeError('Zasięg.');
  const pelne=gniazda.map(()=>true);
  let gest=poczatek();
  let blokada='', ruch=null, naTacy=false;
  let nr=0, teraz=0;
  function zatrzymaj(powod) {
    gest=zdarzenie(gest,{typ:'stop'});
    blokada=powod;
    ruch=null;
  }
  function zdarzenie3d(kod,t) {
    if (['stop','awaria','rozlaczenie'].includes(kod)) zatrzymaj(kod);
    if (!Number.isFinite(t)||t<teraz) throw RangeError('Czas.');
    teraz=t;
    let chwyt=spoczynek;
    let stan=blokada||'Gotowy';
    if (!blokada) {
      if (kod==='odbierz') naTacy=false;
      if (kod==='przeszkoda') zatrzymaj('Kolizja');
      if (Number.isInteger(kod) && kod>=0 && kod<6 && !ruch) {
        if (!pelne[kod]) stan='Puste gniazdo';
        else if (naTacy) stan='Opróżnij tackę';
        else ruch={od:t,i:kod};
      }
      if (!ruch && ['machanie','wskazanie','gratulacje'].includes(kod)) {
        gest=zdarzenie(gest,{typ:'gest',czas:t,numer:++nr,gest:kod,
          strona:kod==='gratulacje'?undefined:'lewa'});
      }
      gest=zdarzenie(gest,{typ:'tik',czas:t});
      if (ruch) {
        const {od,i}=ruch;
        const punkt=gniazda[i];
        const nad=[punkt[0],1.3,punkt[2]];
        const trasa=[spoczynek,nad,punkt,nad,[.55,1.3,2.7],tacka,[.55,1.3,2.7],spoczynek];
        const etap=Math.min(7,(t-od)/550);
        const j=Math.floor(etap);
        chwyt=mieszaj(trasa[j],trasa[j+1]??spoczynek,etap-j);
        stan='Podawanie';
        if (trasa.some(p=>odleglosc(bark,p)>zasieg)) zatrzymaj('Poza zasięgiem');
        else if (gniazda.some((p,n)=>n!==i && pelne[n] && odleglosc(p,chwyt)<.27)) zatrzymaj('Kolizja');
        else {
          if (etap>=2) pelne[i]=false;
          if (etap>=5) naTacy=true;
          if (etap>=7) ruch=null;
        }
      }
    }
    const lewa=obraz(gest).lewa ?? {zgiecie:0,uniesienie:0};
    return {stan:blokada||stan,blokada,pelne:pelne.slice(),naTacy,zasieg,bark,chwyt,
      reka:[-1.6-lewa.zgiecie,1.15+2*lewa.uniesienie,1.3]};
  }
  return zdarzenie3d;
}

export function rysuj3d(c,s,kat) {
  const r=c.getContext('2d');
  const p=([x,y,z])=>{
    const a=kat*Math.PI/180;
    const g=z*Math.cos(a)-x*Math.sin(a);
    const k=820/(10-g);
    return [400+(x*Math.cos(a)+z*Math.sin(a))*k,340+(g*.39-y)*k];
  };
  r.clearRect(0,0,c.width,c.height);
  function linia(a,b,kolor,w=2) {
    r.beginPath();
    r.moveTo(...p(a));
    r.lineTo(...p(b));
    r.strokeStyle=kolor;
    r.lineWidth=w;
    r.lineCap='round';
    r.stroke();
  }
  for(let i=-4;i<=4;i++) {
    linia([i,0,-1],[i,0,4],'#30323d');
    linia([-4,0,i],[4,0,i],'#30323d');
  }
  for(let i=0;i<80;i++) {
    const luk=t=>[1.05+s.zasieg*Math.cos(t),0,s.zasieg*Math.sin(t)];
    linia(luk(i*.04),luk((i+1)*.04),'#477d73',3);
  }
  linia([0,0,0],[0,2.5,0],'#555866',56);
  linia([-1,2.6,0],[1,2.6,0],'#dbdce8',64);
  linia([-1,1.9,0],s.reka,'#ff8154',15);
  gniazda.forEach((v,i)=>{
    if (i) linia(gniazda[i-1],v,'#666870',12);
    if (s.pelne[i]) linia(v,[v[0],i<3?1.1:.76,v[2]],i<3?'#70c6fe':'#fff4d8',i<3?19:31);
  });
  linia([.15,.5,2.7],[.95,.5,2.7],s.naTacy?'#9ae5c7':'#828c99',24);
  linia(s.bark,s.chwyt,s.blokada?'#ff3656':'#ffe6d8',16);
}
