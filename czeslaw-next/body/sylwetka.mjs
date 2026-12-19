import { ruchy } from './biblioteka.mjs';

// Uproszczony rzut z przodu. Kolejne punkty to bark, łokieć, dłoń,
// biodro, kolano, kostka i przód stopy. Kończyny rysujemy po obu stronach osi.
function polowa(id,strona,faza) {
  const aktywna=faza===strona;
  const ruch=faza!==0;
  let dx=0,bark=80;
  let lokiec=[39,123],dlon=[43,165],kolano=[17,202],kostka=[20,255],stopa=[34,262];
  const bok=()=>{lokiec=[76,80];dlon=[118,80];};
  const gora=()=>{lokiec=[56,45];dlon=[66,4];};
  if(id==='wahadlo' && ruch) {
    dx=17*faza;
    kolano=[17+dx*strona*.55,202];
  }
  if(id==='barki' && ruch) {
    bark-=10;
    lokiec[1]-=10;
    dlon[1]-=10;
  }
  if(id==='strzep' && ruch) dlon=[43+faza*11,164];
  if(['skrzydla','oddechLuk','otwarcie'].includes(id) && ruch) bok();
  if(id==='otwarcie' && !ruch) {
    lokiec=[34,104];
    dlon=[4,94];
  }
  if(id==='luk' && ruch) gora();
  if(id==='lokcie' && ruch) {
    lokiec=[76,80];
    dlon=[76,38];
  }
  if(id==='palce' && ruch) stopa=[34,244];
  if(id==='pracaRak' || id==='marsz') {
    lokiec=aktywna?[30,116]:[34,120];
    dlon=aktywna?[52,145]:[21,86];
  }
  if(id==='krzyz' && ruch && !aktywna) {
    lokiec=[19,120];
    dlon=[-18,150];
  }
  if(id==='krokRamiona' && ruch) gora();
  if(id==='gwiazda' && ruch) bok();
  if(aktywna) {
    if(id==='siegaj') gora();
    if(['kolano','krzyz','marsz','biodro'].includes(id)) {
      const x=id==='biodro'?58:18;
      const y=id==='marsz'?179:152;
      kolano=[x,y];
      kostka=[x,y+51];
      stopa=[x+14,y+57];
    }
    if(id==='pieta') {kostka=[19,211];stopa=[30,202];}
    if(id==='pietyZmiana') {kolano=[17,194];kostka=[20,244];}
    if(id==='krokPieta') {kolano=[23,198];kostka=[32,245];stopa=[46,236];}
    if(['gwiazda','odwodzenie','bok','krokRamiona'].includes(id)) {
      const wGore=['gwiazda','odwodzenie'].includes(id);
      kolano=wGore?[45,193]:[36,201];
      kostka=wGore?[78,231]:[58,251];
      stopa=wGore?[90,240]:[69,262];
    }
  }
  for(const p of [lokiec,dlon]) p[0]+=dx*strona;
  return [[33+dx*strona,bark],lokiec,dlon,[16+dx*strona,149],kolano,kostka,stopa]
    .map(([x,y])=>[160+x*strona,y]);
}

export function sylwetka(id,ruch,dokument=document) {
  const opis=ruchy[id];
  if(!opis?.nazwa) throw Error('Brak ruchu w dodatkowej bibliotece.');
  const element=(tag,pola,rodzic)=>{
    const x=dokument.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(pola)) x.setAttribute(k,v);
    rodzic?.append(x);
    return x;
  };
  const svg=element('svg',{viewBox:'0 0 320 280',role:'img','aria-label':opis.opis});
  const klatki=[0,-1,0,1,0].map(f=>[-1,1].map(s=>polowa(id,s,f)));
  const droga=p=>'M'+p.map(a=>a.join(' ')).join(' L');
  function kreska(punkty,kolor,w) {
    const dane=klatki.map(k=>droga(punkty(k)));
    const linia=element('path',{d:dane[1],stroke:kolor,'stroke-width':w,
      'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'},svg);
    if(!ruch || dane.every(x=>x===dane[0])) return;
    element('animate',{attributeName:'d',values:dane.join(';'),keyTimes:'0;.25;.5;.75;1',
      calcMode:'spline',keySplines:Array(4).fill('.42 0 .58 1').join(';'),
      dur:id==='oddechLuk'?'16s':id==='strzep'?'2s':'6s',repeatCount:'indefinite'},linia);
  }
  kreska(()=>[[46,271],[274,271]],'#454556',2);
  const x=k=>(k[0][0][0]+k[1][0][0])/2;
  for(const i of [0,1]) {
    kreska(k=>k[i].slice(3,6),'#8192ac',19);
    kreska(k=>k[i].slice(5),'#ff8956',13);
  }
  kreska(k=>[[x(k),93],[x(k),137]],'#e8561e',57);
  kreska(k=>[[x(k),43],[x(k),48]],'#ffd4b0',47);
  for(const i of [0,1]) {
    kreska(k=>k[i].slice(0,3),'#ffd4b0',15);
    kreska(k=>k[i].slice(0,2),'#ff803d',21);
    kreska(k=>[k[i][3],k[i][3]],'#a7bbd9',8);
  }
  return svg;
}
