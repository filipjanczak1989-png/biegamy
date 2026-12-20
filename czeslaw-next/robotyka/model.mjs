import { poczatek, zdarzenie, obraz } from '../robot/gesty.mjs';

// Jednostki i geometria wyłącznie ilustracyjne. XYZ, oś Y w górę.
export const gniazda=Array.from({length:6},(_,i)=>{
  const kat=(i-2.5)*.39;
  return [1.15+1.6*Math.sin(kat),.55,.6+1.6*Math.cos(kat)];
});
gniazda.forEach(Object.freeze);
Object.freeze(gniazda);
const tacka=[.55,.55,2.7];
const bark=[1.05,1.9,0];
const spoczynek=[1.4,1.2,.6];
const odleglosc=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const mieszaj=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t*t*(3-2*t));

// Tor chwytaka jest odcinkiem także przy nieliniowej zmianie szybkości.
// Sprawdzamy najmniejszą odległość od przeszkody na całym odcinku.
function przecina(a,b,p,promien) {
  const d=b.map((x,i)=>x-a[i]);
  const kwadrat=d.reduce((s,x)=>s+x*x,0);
  const rzut=d.reduce((s,x,i)=>s+x*(p[i]-a[i]),0);
  const t=kwadrat ? Math.max(0,Math.min(1,rzut/kwadrat)) : 0;
  return odleglosc(a.map((x,i)=>x+t*d[i]),p)<=promien;
}

function zajeta(trasa,przeszkody) {
  return trasa.slice(1).some((b,i)=>przeszkody.some(({punkt,promien})=>
    przecina(trasa[i],b,punkt,promien)));
}

export function stanowisko3d(zasieg=3.6,otoczenie=[]) {
  if(!Array.isArray(otoczenie) || otoczenie.length>32) throw RangeError('Otoczenie.');
  const bariery=Array.from(otoczenie,o=>{
    if(!Array.isArray(o?.punkt) || o.punkt.length!==3 ||
       !Array.from(o.punkt).every(x=>Number.isFinite(x) && Math.abs(x)<=10) ||
       !Number.isFinite(o.promien) || o.promien<=0 || o.promien>5) {
      throw RangeError('Przeszkoda.');
    }
    return {punkt:[...o.punkt],promien:o.promien};
  });
  if (!Number.isFinite(zasieg)||zasieg<1||zasieg>5) throw RangeError('Zasięg.');
  const pelne=gniazda.map(()=>true);
  let ostatni=spoczynek;
  let reka=[-1.6,1.15,1.3];
  let ladunek=null;
  let gest=poczatek();
  let blokada='', ruch=null, naTacy=false;
  let nr=0, teraz=0;
  function zatrzymaj(powod) {
    gest=zdarzenie(gest,{typ:'stop'});
    blokada ||= powod;
    ruch=null;
  }
  function zdarzenie3d(kod,t) {
    if (['stop','awaria','rozlaczenie'].includes(kod)) zatrzymaj(kod);
    if (!Number.isFinite(t)||t<teraz) throw RangeError('Czas.');
    teraz=t;
    let chwyt=spoczynek;
    let stan=blokada||'Gotowy';
    if (!blokada) {
      if (kod==='odbierz' && naTacy) {
        naTacy=false;
        ladunek=null;
      }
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
        else if (t===od && zajeta(trasa,[
          ...bariery,
          ...gniazda.filter((p,n)=>n!==i && pelne[n]).map(punkt=>({punkt,promien:.27})),
        ])) zatrzymaj('Kolizja');
        else {
          if (etap>=2 && (pelne[i] || ladunek===i)) {
            pelne[i]=false;
            ladunek=i;
          }
          if (etap>=5 && ladunek===i) naTacy=true;
          if (etap>=7) ruch=null;
        }
      }
    }
    if(!blokada) ostatni=chwyt;
    const lewa=obraz(gest).lewa ?? {zgiecie:0,uniesienie:0};
    if(!blokada) reka=[-1.6-lewa.zgiecie,1.15+2*lewa.uniesienie,1.3];
    return {stan:blokada||stan,ladunek,blokada,pelne:pelne.slice(),naTacy,zasieg,bark:bark.slice(),chwyt:ostatni.slice(),
      reka:reka.slice()};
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
  // Przeguby są ilustracją. Nie wyznaczamy kątów serw.
  function ramie(baza,koniec,strona,kolor) {
    const lokiec=baza.map((x,i)=>(x+koniec[i])/2);
    lokiec[0]+=strona*.52;
    lokiec[1]+=.29;
    for(const [a,b] of [[baza,lokiec],[lokiec,koniec]]) {
      linia(a,b,'#090a0d',24);
      linia(a,b,kolor,16);
    }
    for(const punkt of [baza,lokiec,koniec]) {
      linia(punkt,punkt,'#797c8b',30);
      linia(punkt,punkt,'#191a23',22);
      linia(punkt,punkt,kolor,9);
    }
  }
  linia([-1,2.6,0],[1,2.6,0],'#10121b',54);
  linia([0,2.94,0],[0,2.98,0],'#7ae4cc',10);
  const [x,y]=p([0,2.6,0]);
  r.font='italic bold 27px system-ui';
  r.textAlign='center';
  r.fillStyle='#ff884b';
  r.fillText('BiegaMy',x,y+8);
  linia([-1,1.9,0],[1.05,1.9,0],'#555866',20);
  ramie([-1,1.9,0],s.reka,-1,'#ff8154');
  gniazda.forEach((v,i)=>{
    if (i) linia(gniazda[i-1],v,'#666870',12);
    if (s.pelne[i]) linia(v,[v[0],i<3?1.1:.76,v[2]],i<3?'#70c6fe':'#fff4d8',i<3?19:31);
  });
  linia([.15,.5,2.7],[.95,.5,2.7],s.naTacy?'#9ae5c7':'#828c99',24);
  ramie(s.bark,s.chwyt,1,s.blokada?'#ff3656':'#ffe6d8');
  if(s.ladunek!=null) {
    const [x,y,z]=s.naTacy?tacka:s.chwyt;
    const butelka=s.ladunek<3;
    linia([x,y,z],[x,y+(butelka?.55:.21),z],butelka?'#70c6fe':'#fff4d8',butelka?19:31);
  }
  const [a,b,z]=s.chwyt;
  for(const d of [-1,1]) linia(s.chwyt,[a+.12*d,b-.18,z],'#abb3bd',7);
}
