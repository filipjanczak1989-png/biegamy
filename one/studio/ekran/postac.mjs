// Wiesław na ekranach klubu. Portret jest jeden i dotychczasowy (/media/czeslaw.webp). Zdanie zawsze stoi obok jako tekst.
// Trzy sposoby pokazania: animowany (spokojny ruch portretu), nieruchomy i sam tekst. Prośba systemu o mniej ruchu wygrywa z ustawieniem.
// Paczka Wiesław Alive wejdzie przez ALIVE: moduł z funkcją zbuduj z kontraktu INTEGRACJA-ALIVE.md. Dopóki jej wygląd nie jest zatwierdzony, zostaje null.
const ALIVE=null
export const TRYBY=[['animowany','Z ruchem'],['statyczny','Bez ruchu'],['tekst','Sam tekst']]
const KLUCZ='studio-postac',spokojnie=matchMedia('(prefers-reduced-motion: reduce)')
export const tryb=()=>{let t=null;try{t=localStorage.getItem(KLUCZ)}catch{}return TRYBY.some(([x])=>x===t)?t:'animowany'}
export const ustawTryb=t=>{try{localStorage.setItem(KLUCZ,t)}catch{}}
const zrob=(p,t,c='',v='')=>{const n=document.createElement(t);n.className=c;n.textContent=v;p.append(n);return n}
// Jeden element na ekran. Przy przerysowaniu wraca ten sam, więc ruch nie zaczyna się od nowa.
export function postac(){
  const r=document.createElement('section'),ramka=zrob(r,'div','wieslaw-portret'),i=zrob(ramka,'img'),t=zrob(r,'p','wieslaw-mowi')
  r.className='wieslaw';r.setAttribute('aria-label','Wiesław');i.src='/media/czeslaw.webp';i.alt='';i.width=i.height=320
  let zywa=null
  return {el:r,mow(w){
    r.hidden=!w
    if(!w)return r
    r.dataset.jest=w.jest?'tak':'nie';r.dataset.tryb=tryb()==='animowany'&&(spokojnie.matches||!w.jest)?'statyczny':tryb()
    if(r.dataset.stan!==w.stan){r.dataset.stan=w.stan;zywa?.stan(w.stan)}
    if(t.textContent!==w.tekst)t.textContent=w.tekst
    if(ALIVE&&!zywa&&r.dataset.tryb!=='tekst')zywa=ALIVE.zbuduj({kontener:ramka,kadr:'popiersie',ograniczony:r.dataset.tryb==='statyczny'})
    return r
  }}
}
// Pokaz ruchu: dwie fazy widziane z boku. To schemat, nie wzorzec dla konkretnego ciała.
// Punkty: głowa, bark, biodro, kolano, kostka, palce, łokieć, dłoń. Druga noga tylko tam, gdzie pracuje osobno.
const STOI=[[100,42],[100,64],[100,112],[102,146],[100,174],[116,180]]
const F={
  przysiad:[[...STOI,[116,82],[136,76]],[[104,82],[98,102],[70,140],[112,142],[100,174],[116,180],[118,112],[138,104]]],
  zawias:[[...STOI,[102,88],[106,112]],[[146,88],[130,96],[80,108],[94,144],[98,174],[114,180],[130,120],[128,144]]],
  wykrok:[[...STOI,[98,88],[102,110],[98,146],[96,174]],[[100,64],[100,86],[100,132],[138,140],[136,174],[152,180],[98,110],[102,132],[84,172],[58,174]]],
  lydka:[[...STOI,[98,88],[102,110]],[[100,30],[100,52],[100,100],[102,134],[100,162],[114,180],[98,76],[102,98]]],
  pchanie:[[[38,108],[56,122],[106,142],[138,158],[166,172],[174,180],[58,150],[58,180]],[[34,146],[54,154],[106,160],[138,167],[166,174],[174,180],[82,156],[58,180]]],
  nadglowe:[[...STOI,[116,88],[114,60]],[...STOI,[112,40],[104,14]]],
  wioslo:[[[146,88],[130,96],[80,108],[94,144],[98,174],[114,180],[130,120],[128,146]],[[146,88],[130,96],[80,108],[94,144],[98,174],[114,180],[104,92],[112,116]]],
  drazek:[[[100,70],[100,92],[100,140],[138,142],[138,174],[154,180],[110,58],[112,24]],[[98,72],[100,92],[100,140],[138,142],[138,174],[154,180],[124,104],[114,78]]],
  tulow:[[[36,128],[54,140],[106,152],[138,162],[166,172],[174,180],[54,180],[80,180]],[[36,124],[54,137],[106,146],[138,159],[166,172],[174,180],[54,180],[80,180]]],
  noszenie:[[[100,42],[100,64],[100,112],[118,144],[122,174],[138,180],[98,90],[100,116],[88,144],[72,172]],[[100,42],[100,64],[100,112],[92,146],[74,172],[88,180],[98,90],[100,116],[116,144],[122,174]]],
  skok:[[[108,80],[100,100],[74,138],[114,142],[102,174],[118,180],[78,110],[64,130]],[[100,16],[100,38],[100,86],[102,118],[100,146],[110,158],[118,24],[126,4]]],
  mobilnosc:[[[86,70],[86,92],[84,138],[124,140],[126,174],[142,180],[92,114],[106,128],[72,176],[42,178]],[[104,72],[102,94],[100,140],[136,144],[126,174],[142,180],[108,116],[122,130],[72,176],[42,178]]],
  ramiona:[[...STOI,[100,90],[104,114]],[...STOI,[100,90],[118,70]]]
}
const NS='http://www.w3.org/2000/svg',svg=(p,t,a)=>{const n=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);p.append(n);return n}
const linie=k=>[[k[1],k[2],k[3],k[4],k[5]],...(k[8]?[[k[2],k[8],k[9]]]:[]),[k[1],k[6],k[7]]].map(l=>l.map(x=>x.join(',')).join(' '))
export function ruch(wzorzec){
  const [a,b]=F[wzorzec]??F.przysiad,stoi=tryb()!=='animowany'||spokojnie.matches,s=document.createElementNS(NS,'svg')
  s.setAttribute('viewBox',stoi?'20 0 340 190':'20 0 170 190');s.setAttribute('class','studio-ruch');s.setAttribute('role','img');s.setAttribute('aria-label','Schemat ruchu: '+(stoi?'początek i koniec':'z pozycji początkowej do końcowej i z powrotem'))
  svg(s,'line',{x1:24,x2:stoi?356:186,y1:184,y2:184,class:'podloga'})
  const rysuj=(k,k2,dx)=>{
    const g=svg(s,'g',dx?{transform:'translate('+dx+')'}:{}),l=linie(k),m=k2&&linie(k2),anim=(n,attr,x,y)=>k2&&svg(n,'animate',{attributeName:attr,values:x+';'+x+';'+y+';'+y+';'+x,keyTimes:'0;0.12;0.45;0.6;1',dur:'3.6s',repeatCount:'indefinite',calcMode:'spline',keySplines:'0 0 1 1;.4 0 .2 1;0 0 1 1;.4 0 .2 1'})
    l.forEach((p,i)=>anim(svg(g,'polyline',{points:p,class:i===l.length-1?'reka':i===1&&k[8]?'tyl':'cialo'}),'points',p,m?.[i]))
    const h=svg(g,'circle',{cx:k[0][0],cy:k[0][1],r:14,class:'glowa'});anim(h,'cx',k[0][0],k2?.[0][0]);anim(h,'cy',k[0][1],k2?.[0][1])
    const d=svg(g,'circle',{cx:k[7][0],cy:k[7][1],r:6,class:'dlon'});anim(d,'cx',k[7][0],k2?.[7][0]);anim(d,'cy',k[7][1],k2?.[7][1])
  }
  if(stoi){rysuj(a,null,0);rysuj(b,null,170)}else rysuj(a,b,0)
  return s
}
