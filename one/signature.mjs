// Wspólne komponenty wizualne BiegaMy One. Sam wygląd: bez zapytań do serwera i bez decyzji o dostępie.
// Teksty trafiają na ekran wyłącznie przez textContent. Brak pomiaru jest przerwą albo słowem, nigdy zerem.
const NS='http://www.w3.org/2000/svg'
export const KOLORY={forma:'#e8561e',druga:'#4a90e2',reszta:'#5b5f68'}
const IKONY={
  bieg:'M2 12h5l3-9 4 18 3-9h5',tydzien:'M4 5h16v16H4ZM8 3v4m8-4v4M8 14l3 3 5-6',forma:'M3 17l6-6 4 4 8-9M15 6h6v6',cel:'M21 12a9 9 0 1 1-9-9m4 9a4 4 0 1 1-4-4m0 4L22 2',
  jedzenie:'M4 3v6q3 6 6 0V3M7 3v18m12 0V3q-6 4-5 11h5',start:'M5 22V3h14l-3 5 3 5H5',ludzie:'M2 21a7 7 0 0 1 14 0M5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M17 5a4 4 0 0 1 0 7m0 3q5 1 5 6',
  wiadomosc:'M3 4h18v13H9l-6 4ZM7 9h10m-10 4h7',dziennik:'M5 3h14v18H5ZM9 8h6m-6 4h6m-6 4h4',uwaga:'M12 3v10m0 5v.5M3 21h18L12 3Z',gotowe:'M4 12l6 6L20 6',menu:'M4 6h16M4 12h16M4 18h16',
  studio:'M3 21V8l9-5 9 5v13M9 21v-7h6v7',puchar:'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3c0 4 1 6 4 6m10-6h4c0 4-1 6-4 6m-5 4v6m-4 0h8',zegar:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l4 2'
}
export function el(p,t,v='',c=''){
  const n=document.createElement(t)
  n.textContent=v
  if(c)n.className=c
  p.append(n)
  return n
}
export function rysuj(p,t,cechy={},tekst){
  const n=document.createElementNS(NS,t)
  for(const [k,v] of Object.entries(cechy))n.setAttribute(k,v)
  if(tekst!==undefined)n.textContent=tekst
  p.append(n)
  return n
}
export function ikona(p,nazwa){
  const s=rysuj(p,'svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'sig-ikona'})
  rysuj(s,'path',{d:IKONY[nazwa]??IKONY.bieg})
  return s
}
export function karta(p,tytul,{znak,klasa='',poziom='h2'}={}){
  const k=el(p,'section','','sig-karta '+klasa)
  if(tytul){
    const n=el(k,poziom,'','sig-tytul')
    if(znak)ikona(n,znak)
    n.append(tytul)
  }
  return k
}
export const plytki=p=>el(p,'div','','sig-plytki')
// Kafel jednej miary: nazwa, duża wartość, zdanie, które mówi, co ona znaczy.
export function kafel(p,{nazwa,wartosc,jednostka='',opis='',znak,ton='',akcja}){
  const k=el(p,akcja?'button':'div','','sig-kafel'+(ton?' ton-'+ton:''))
  const g=el(k,'span','','sig-nazwa')
  if(znak)ikona(g,znak)
  g.append(nazwa)
  const w=el(k,'strong',wartosc)
  if(jednostka)el(w,'small',' '+jednostka)
  if(opis)el(k,'span',opis,'sig-opis')
  if(akcja){
    k.type='button'
    k.onclick=akcja
  }
  return k
}
// Pusty ekran mówi, czego brakuje, i prowadzi do pierwszego kroku.
export function pusty(p,{znak='bieg',tytul,tekst,akcje=[]},przycisk){
  const k=el(p,'section','','sig-pusty')
  ikona(k,znak)
  el(k,'b',tytul)
  if(tekst)el(k,'p',tekst)
  if(akcje.length){
    const r=el(k,'div','','wiersz')
    for(const [i,[nazwa,fn]] of akcje.entries())przycisk(r,nazwa,fn,i?'':'glowny')
  }
  return k
}
export function niepowodzenie(p,tekst){
  const k=el(p,'p','','sig-blad')
  ikona(k,'uwaga')
  k.append(tekst)
  return k
}
export function szkielet(p,ile=3){
  const k=el(p,'div','','sig-szkielet')
  k.setAttribute('aria-hidden','true')
  for(let i=0;i<ile;i++)el(k,'i')
  return k
}
export function pierscien(p,{wartosc,cel,opis}){
  const procent=Math.max(0,Math.min(100,100*wartosc/cel)),s=rysuj(p,'svg',{viewBox:'0 0 120 120',class:'sig-pierscien',role:'img','aria-label':opis})
  for(const [klasa,ile] of [['tor',100],['wynik',procent]])if(ile)rysuj(s,'circle',{class:klasa,cx:60,cy:60,r:51,pathLength:100,'stroke-dasharray':ile+' 100',transform:'rotate(-90 60 60)'})
  rysuj(s,'text',{x:60,y:73,'text-anchor':'middle'},Math.round(100*wartosc/cel)+'%')
  return s
}
// Pasek planu. Kolejność i nazwy są stałe, a stan mówi także deseń i podpis, nie sam kolor.
export const STANY_PLANU=[['wykonane','wykonane'],['niewykonane','niewykonane'],['brakDanych','bez danych'],['przedNami','przed nami']]
export function pasekPlanu(p,plan,{podpis=true}={}){
  const jest=STANY_PLANU.filter(([k])=>plan[k]),opis=jest.map(([k,n])=>n+' '+plan[k]).join(', ')
  const k=el(p,'div','','sig-pasek'),b=el(k,'div','','sig-pasek-tor')
  b.setAttribute('role','img')
  b.setAttribute('aria-label','Plan: '+(opis||'brak treningów'))
  for(const [stan] of jest){
    const o=el(b,'i')
    o.dataset.stan=stan
    o.style.flexGrow=plan[stan]
  }
  if(podpis&&jest.length)legenda(k,jest.map(([stan,n])=>({nazwa:n+' · '+plan[stan],stan})))
  return k
}
function legenda(p,l){
  const d=el(p,'div','','sig-legenda')
  for(const x of l){
    const w=el(d,'span'),z=el(w,'i')
    if(x.stan)z.dataset.stan=x.stan
    else z.style.background=x.kolor
    if(x.linia)z.className='linia-serii'
    w.append(x.nazwa)
  }
  return d
}
const zaokraglij=n=>{
  const p=10**Math.floor(Math.log10(n)),r=n/p
  return (r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*p
}
function podzialka(min,max,ile=4){
  if(max===min)max=min+1
  const krok=zaokraglij((max-min)/ile),l=[]
  for(let v=Math.floor(min/krok)*krok;v<max+krok*.999;v+=krok)l.push(Math.round(v*1000)/1000)
  return l
}
const slupek=(x,y,w,h,wDol)=>{
  const r=Math.min(4,w/2,h)
  return wDol?`M${x} ${y}h${w}v${h-r}q0 ${r} ${-r} ${r}h${2*r-w}q${-r} 0 ${-r} ${-r}Z`:`M${x} ${y+h}v${r-h}q0 ${-r} ${r} ${-r}h${w-2*r}q${r} 0 ${r} ${r}v${h-r}Z`
}
/* Wykres z jedną osią. x: etykiety punktów, serie: {nazwa,kolor,rodzaj:'linia'|'slupek',wartosci}, null to brak danych.
   Celownik działa myszą, dotykiem i strzałkami, a te same liczby są w tabeli pod wykresem. */
export function wykres(p,{tytul,opis='',x,etykieta=v=>v,krotko=etykieta,serie,wartosc=v=>v.toLocaleString('pl-PL'),osY=wartosc,wysokosc=210,odZera=false,niepelny=[],odniesienie,dodatkowo,odwrotnie=false}){
  const k=el(p,'figure','','sig-wykres')
  k.dataset.wykres=tytul
  const glowa=el(k,'figcaption')
  el(glowa,'b',tytul)
  if(opis)el(glowa,'span',opis)
  if(serie.length>1)legenda(k,serie.map(s=>({nazwa:s.nazwa,kolor:s.kolor,linia:s.rodzaj!=='slupek'})))
  const pole=el(k,'div','','sig-pole'),s=rysuj(pole,'svg',{class:'sig-plotno',tabindex:0,role:'group','aria-label':tytul+'. Strzałki w lewo i w prawo pokazują kolejne wartości.'})
  const dymek=el(pole,'div','','sig-dymek')
  dymek.hidden=true
  dymek.setAttribute('role','status')
  const znane=serie.flatMap(z=>z.wartosci).filter(v=>v!==null),slupki=serie.some(z=>z.rodzaj==='slupek')
  const osie=podzialka(Math.min(...znane,...(odniesienie?[odniesienie.wartosc]:[]),...(slupki||odZera?[0]:[])),Math.max(...znane,...(odniesienie?[odniesienie.wartosc]:[]),...(slupki||odZera?[0]:[])))
  const min=osie[0],max=osie.at(-1)
  let szer=0,wybrany=null,rysX=()=>0,krok=1
  function rys(){
    if(!szer)return
    s.replaceChildren()
    s.setAttribute('viewBox','0 0 '+szer+' '+wysokosc)
    s.setAttribute('height',wysokosc)
    const lewy=12+Math.max(...osie.map(v=>osY(v).length))*7,gora=10,dol=26,prawy=slupki?16:8,W=szer-lewy-prawy,H=wysokosc-gora-dol
    const Y=v=>odwrotnie?gora+H*(v-min)/(max-min):gora+H-H*(v-min)/(max-min)
    krok=slupki?W/x.length:x.length>1?W/(x.length-1):W
    rysX=i=>slupki?lewy+krok*(i+.5):x.length>1?lewy+krok*i:lewy+W/2
    for(const v of osie){
      rysuj(s,'line',{class:v===0&&min<0?'zero':'siatka',x1:lewy,x2:szer-prawy,y1:Y(v),y2:Y(v)})
      rysuj(s,'text',{x:lewy-8,y:Y(v)+4,'text-anchor':'end'},osY(v))
    }
    const co=Math.max(1,Math.ceil(x.length*58/W))
    for(let i=x.length-1;i>=0;i-=co)rysuj(s,'text',{x:rysX(i),y:wysokosc-6,'text-anchor':slupki?'middle':i===x.length-1&&x.length>1?'end':i*krok<20&&x.length>1?'start':'middle'},krotko(x[i]))
    if(odniesienie){
      rysuj(s,'line',{class:'odniesienie',x1:lewy,x2:szer-prawy,y1:Y(odniesienie.wartosc),y2:Y(odniesienie.wartosc)})
    }
    const stupy=serie.filter(z=>z.rodzaj==='slupek')
    for(const [n,z] of stupy.entries())for(const [i,v] of z.wartosci.entries()){
      if(v===null)continue
      const g=Math.min(24,krok*.72/stupy.length),w=Math.max(2,g-2),y0=Y(0),y1=Y(v),h=Math.max(v===0?0:2,Math.abs(y1-y0))
      if(h)rysuj(s,'path',{class:'slupek'+(niepelny.includes(i)?' niepelny':'')+(wybrany===i?' wybrany':''),fill:z.kolorDla?.(v)??z.kolor,d:slupek(rysX(i)-g*stupy.length/2+n*g+1,v<0?y0:y0-h,w,h,v<0)})
    }
    for(const z of serie.filter(z=>z.rodzaj!=='slupek')){
      let d='',poprzedni=null
      for(const [i,v] of z.wartosci.entries()){
        if(v!==null)d+=(poprzedni===null?'M':'L')+rysX(i)+' '+Y(v)
        poprzedni=v
      }
      rysuj(s,'path',{class:'linia',stroke:z.kolor,d})
      const ost=z.wartosci.findLastIndex(v=>v!==null)
      for(const [i,v] of z.wartosci.entries())if(v!==null&&(z.punkty||i===ost||i===wybrany||z.wartosci[i-1]==null&&z.wartosci[i+1]==null))rysuj(s,'circle',{class:'punkt',cx:rysX(i),cy:Y(v),r:4.5,fill:z.kolor})
    }
    if(wybrany!==null&&!slupki)rysuj(s,'line',{class:'celownik',x1:rysX(wybrany),x2:rysX(wybrany),y1:gora,y2:gora+H})
  }
  // Sprzężenie tylko dla wykresów z tym samym wektorem dat w obrębie jednego widoku.
  p.addEventListener('ds-odczyt',e=>{
    if(e.detail.x===x&&e.detail.k!==k) pokaz(e.detail.i,false)
  })
  function pokaz(i,nadaj=true){
    if(nadaj)p.dispatchEvent(new CustomEvent('ds-odczyt',{detail:{i,x,k}}))
    wybrany=i
    rys()
    dymek.hidden=i===null
    if(i===null)return
    dymek.replaceChildren()
    el(dymek,'span',etykieta(x[i])+(niepelny.includes(i)?' · trwa':''))
    for(const z of serie){
      const w=el(dymek,'p'),znak=el(w,'i')
      znak.style.background=z.kolorDla&&z.wartosci[i]!==null?z.kolorDla(z.wartosci[i]):z.kolor
      el(w,'b',z.wartosci[i]===null?'brak danych':wartosc(z.wartosci[i]))
      if(serie.length>1)w.append(z.nazwa)
    }
    const wiecej=dodatkowo?.(i)
    if(wiecej)el(dymek,'span',wiecej)
    dymek.style.left=Math.max(0,Math.min(szer-dymek.offsetWidth,rysX(i)-dymek.offsetWidth/2))+'px'
  }
  const zMiejsca=e=>{
    const mysz=e.clientX-s.getBoundingClientRect().left
    pokaz(Math.max(0,Math.min(x.length-1,Math.round((mysz-rysX(0))/krok))))
  }
  s.onpointermove=s.onpointerdown=zMiejsca
  s.onpointerleave=e=>{if(e.pointerType==='mouse')pokaz(null)}
  s.onblur=()=>pokaz(null)
  s.onkeydown=e=>{
    const r={ArrowLeft:-1,ArrowRight:1}[e.key]
    if(e.key==='Escape')return pokaz(null)
    if(!r)return
    e.preventDefault()
    pokaz(Math.max(0,Math.min(x.length-1,(wybrany??(r>0?-1:x.length))+r)))
  }
  new ResizeObserver(l=>{
    const w=Math.floor(l[0].contentRect.width)
    if(w===szer)return
    szer=w
    rys()
    if(wybrany!==null)pokaz(wybrany)
  }).observe(pole)
  if(odniesienie)el(k,'p',odniesienie.opis,'sig-odniesienie')
  const d=el(k,'details','','sig-tabela')
  el(d,'summary','Liczby w tabeli')
  d.ontoggle=()=>{
    if(!d.open||d.querySelector('table'))return
    const t=el(el(d,'div'),'table'),h=el(el(t,'thead'),'tr'),b=el(t,'tbody')
    el(t,'caption',tytul)
    for(const n of ['Okres',...serie.map(z=>z.nazwa)])el(h,'th',n).scope='col'
    for(let i=x.length-1;i>=0;i--){
      const w=el(b,'tr')
      el(w,'th',etykieta(x[i])+(niepelny.includes(i)?' · trwa':'')).scope='row'
      for(const z of serie)el(w,'td',z.wartosci[i]===null?'brak danych':wartosc(z.wartosci[i]))
    }
  }
  return k
}
// Mała linia trendu w kaflu. Ozdoba do liczby, która stoi obok, więc czytnik ekranu ją pomija.
export function iskra(p,wartosci){
  const l=wartosci.filter(v=>v!==null)
  if(l.length<2)return
  const min=Math.min(...l),roz=Math.max(...l)-min||1,s=rysuj(p,'svg',{viewBox:'0 0 100 28',preserveAspectRatio:'none','aria-hidden':'true',class:'sig-iskra'})
  rysuj(s,'path',{d:'M'+l.map((v,i)=>(100*i/(l.length-1)).toFixed(1)+' '+(25-22*(v-min)/roz).toFixed(1)).join('L')})
}

// Filtr dotyczy tylko otwartej strony. Korzysta wyłącznie z etykiet przekazanych do widoku.
export function filtrStrony(p,etykieta,karty){
  if(karty.length<2)return
  const pas=el(p,'div','','ds-filtr')
  const pole=el(el(pas,'label',etykieta),'input')
  pole.type='search'
  pole.autocomplete='off'
  const wynik=el(pas,'output')
  const reset=el(pas,'button','Wyczyść')
  reset.type='button'
  function odswiez(){
    const q=pole.value.trim().toLocaleLowerCase('pl')
    let ile=0
    for(const [w,nazwa] of karty){
      w.hidden=!nazwa.toLocaleLowerCase('pl').includes(q)
      if(!w.hidden)ile++
    }
    wynik.textContent=ile?'Wyniki na stronie · '+ile+' z '+karty.length:'Brak wyników na tej stronie.'
  }
  pole.oninput=odswiez
  reset.onclick=()=>{pole.value='';odswiez();pole.focus()}
  odswiez()
  return pas
}

// Każdy blok ma równą szerokość. Kreski oznaczają kolejne powtórzenia, nie intensywność.
export function struktura(p,odcinki,opisy){
  if(!odcinki.length)return
  const grupa=el(p,'div','','ds-etapy')
  const przyciski=el(grupa,'div')
  const tekst=el(grupa,'output')
  odcinki.forEach((o,i)=>{
    const b=el(przyciski,'button')
    b.type='button'
    b.setAttribute('aria-label','Etap '+(i+1)+' · '+opisy[i].join(' '))
    const n=Math.min(24,o.powtorzenia??1)
    const s=rysuj(b,'svg',{viewBox:'0 0 120 18','aria-hidden':'true',preserveAspectRatio:'none'})
    for(let j=0;j<n;j++)rysuj(s,'rect',{x:j*120/n,y:0,width:120/n-2,height:18,rx:1})
    el(b,'span',opisy[i][0])
    function wybierz(){
      for(const x of przyciski.children)x.setAttribute('aria-pressed',String(x===b))
      tekst.textContent=opisy[i].join(' ')
    }
    b.onclick=wybierz
  })
  przyciski.children[Math.floor(odcinki.length/2)].onclick()
}
