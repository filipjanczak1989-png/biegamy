// Wykresy SVG na ciemnym tle panelu. Kolory sprawdzone pod kątem daltonizmu i kontrastu z tłem #15171a.
// Kolor marki klienta nie trafia na wykres: mógłby zlać się z tłem albo z drugą serią.
export const SERIE=['#e8662c','#3987e5','#199e70','#c98500']
const NS='http://www.w3.org/2000/svg'
const s=(p,t,a={},tekst)=>{const e=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(tekst!==undefined)e.textContent=tekst;p.append(e);return e}
const liczba=n=>n.toLocaleString('pl-PL')
export function podzialka(max){
  if(max<=4)return Array.from({length:Math.max(1,max)+1},(_,i)=>i)
  const surowy=max/4,r=10**Math.floor(Math.log10(surowy)),krok=[1,2,2.5,5,10].map(x=>x*r).find(x=>x>=surowy&&Number.isInteger(x))??10*r
  return Array.from({length:Math.ceil(max/krok)+1},(_,i)=>i*krok)
}
function ramka(p,{el},opis){
  const d=el(p,'div','','studio-wykres'),svg=document.createElementNS(NS,'svg'),dymek=el(d,'div','','studio-dymek')
  d.prepend(svg)
  svg.setAttribute('role','img');svg.setAttribute('aria-label',opis)
  dymek.hidden=true
  const pokaz=(x,y,wiersze)=>{
    dymek.replaceChildren()
    wiersze.forEach((w,i)=>el(dymek,i?'span':'b',w))
    dymek.hidden=false
    const b=d.getBoundingClientRect(),sz=dymek.offsetWidth
    dymek.style.left=Math.max(0,Math.min(b.width-sz,x*b.width-sz/2))+'px'
    dymek.style.top=Math.max(0,y*svg.getBoundingClientRect().height-dymek.offsetHeight-10)+'px'
  }
  return {d,svg,pokaz,ukryj:()=>{dymek.hidden=true}}
}
function tabela(p,{el},naglowki,wiersze){
  const d=el(p,'details','','studio-rozwin studio-liczby')
  el(d,'summary','Pokaż liczby')
  const t=el(el(d,'div','','studio-tabela'),'table'),g=el(el(t,'thead'),'tr')
  for(const n of naglowki)el(g,'th',n)
  const b=el(t,'tbody')
  for(const w of wiersze){const r=el(b,'tr');for(const x of w)el(r,'td',typeof x==='number'?liczba(x):x,typeof x==='number'?'liczba':'')}
}
const H=220,L=44,D=26,G=14
// Rysunek ma szerokość miejsca, w którym stoi, więc napisy są tej samej wielkości na telefonie i na dużym ekranie.
function dopasuj(d,rysuj){
  let teraz=640
  rysuj(teraz)
  new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width);if(w>120&&w!==teraz)rysuj(teraz=w)}).observe(d)
}
// Kolumny jednej serii. etykiety: tekst osi, opisy: pełny tekst w dymku.
export function kolumny(p,n,{opis,dane,jednostka='',naglowek='Okres'}){
  const {svg,pokaz,ukryj,d}=ramka(p,n,opis),max=Math.max(1,...dane.map(x=>x.v)),pod=podzialka(max),szczyt=pod.at(-1)
  dopasuj(d,W=>{
  svg.replaceChildren()
  svg.setAttribute('viewBox','0 0 '+W+' '+H)
  const y=v=>G+(H-G-D)*(1-v/szczyt),krok=(W-L)/dane.length,sz=Math.min(24,krok-2),co=Math.ceil(dane.length*(Math.max(...dane.map(x=>x.e.length))*7+10)/(W-L))
  for(const v of pod){s(svg,'line',{x1:L,x2:W,y1:y(v),y2:y(v),class:'siatka'});s(svg,'text',{x:L-8,y:y(v)+4,'text-anchor':'end'},liczba(v))}
  const naj=dane.reduce((a,x,i)=>x.v>dane[a].v?i:a,0)
  dane.forEach((x,i)=>{
    const g=s(svg,'g',{class:'slupek'}),cx=L+krok*(i+.5),h=y(0)-y(x.v),r=Math.min(4,h)
    if(h>0)s(g,'path',{d:`M${cx-sz/2} ${y(0)}v${-(h-r)}q0 ${-r} ${r} ${-r}h${sz-2*r}q${r} 0 ${r} ${r}v${h-r}z`,fill:SERIE[0]})
    if(i===naj&&x.v>0)s(g,'text',{x:cx,y:y(x.v)-4,'text-anchor':'middle',class:'wartosc'},liczba(x.v))
    if(i%co===0)s(g,'text',{x:cx,y:H-8,'text-anchor':'middle'},x.e)
    const pole=s(g,'rect',{x:L+krok*i,y:G,width:krok,height:H-G-D,fill:'transparent'})
    pole.addEventListener('pointerenter',()=>pokaz(cx/W,y(x.v)/H,[liczba(x.v)+(jednostka?' '+jednostka:''),x.o??x.e]))
  })
  })
  d.addEventListener('pointerleave',ukryj)
  tabela(p,n,[naglowek,jednostka||'Wartość'],dane.map(x=>[x.o??x.e,x.v]))
}
// Poziome paski z nazwą nad paskiem: nazwy zajęć i stanowisk bywają długie.
export function paski(p,{el},{dane,opis}){
  const u=el(p,'ul','','studio-paski')
  u.setAttribute('aria-label',opis)
  for(const x of dane){
    const l=el(u,'li'),g=el(l,'div');el(g,'span',x.e);el(g,'b',x.v===null?'brak danych':x.v+'%')
    const t=el(l,'div','','tor'),b=el(t,'i')
    b.style.width=Math.min(100,x.v??0)+'%'
    if(x.o)l.title=x.o
    if(x.o)el(l,'small',x.o,'studio-dopisek')
  }
}
// Linie kilku modeli na jednej osi, z legendą, kreską pod palcem i tabelą.
export function linie(p,n,{opis,etykiety,serie,jednostka}){
  const {el}=n,leg=el(p,'ul','','studio-legenda')
  serie.forEach((x,i)=>{const l=el(leg,'li');el(l,'i').style.background=SERIE[i];l.append(x.nazwa)})
  const {svg,pokaz,ukryj,d}=ramka(p,n,opis),wsz=serie.flatMap(x=>x.v),min=Math.min(0,...wsz),max=Math.max(1,...wsz),krok=podzialka(max-min)[1]
  dopasuj(d,W=>{
  svg.replaceChildren()
  svg.setAttribute('viewBox','0 0 '+W+' 260')
  const h=260,a=Math.floor(min/krok)*krok,b=Math.ceil(max/krok)*krok,LL=58,y=v=>G+(h-G-D)*(1-(v-a)/(b-a)),x=i=>LL+(W-LL-10)*i/(etykiety.length-1)
  for(let v=a;v<=b;v+=krok){s(svg,'line',{x1:LL,x2:W,y1:y(v),y2:y(v),class:v===0?'zero':'siatka'});s(svg,'text',{x:LL-8,y:y(v)+4,'text-anchor':'end'},Math.abs(v)>=1000||krok>=1000?liczba(v/1000)+' tys.':liczba(v))}
  const co=Math.ceil(etykiety.length*64/(W-LL))
  etykiety.forEach((t,i)=>{if(i%co===0)s(svg,'text',{x:x(i),y:h-8,'text-anchor':i?'middle':'start'},t)})
  serie.forEach((q,i)=>s(svg,'path',{d:q.v.map((v,j)=>(j?'L':'M')+x(j)+' '+y(v)).join(''),fill:'none',stroke:SERIE[i],'stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'}))
  const kreska=s(svg,'line',{y1:G,y2:h-D,class:'celownik',visibility:'hidden'}),kropki=serie.map((_,i)=>s(svg,'circle',{r:4,fill:SERIE[i],stroke:'#15171a','stroke-width':2,visibility:'hidden'}))
  svg.onpointermove=e=>{
    const r=svg.getBoundingClientRect(),i=Math.max(0,Math.min(etykiety.length-1,Math.round(((e.clientX-r.left)/r.width*W-LL)/(W-LL-10)*(etykiety.length-1))))
    for(const [k,v] of [['x1',x(i)],['x2',x(i)],['visibility','visible']])kreska.setAttribute(k,v)
    kropki.forEach((k,j)=>{k.setAttribute('cx',x(i));k.setAttribute('cy',y(serie[j].v[i]));k.setAttribute('visibility','visible')})
    pokaz(x(i)/W,.35,[etykiety[i],...serie.map(q=>q.nazwa+': '+liczba(q.v[i])+' '+jednostka)])
  }
  d.onpointerleave=()=>{ukryj();for(const k of [kreska,...kropki])k.setAttribute('visibility','hidden')}
  })
  tabela(p,n,['Miesiąc',...serie.map(q=>q.nazwa+' ('+jednostka+')')],etykiety.map((t,i)=>[t,...serie.map(q=>q.v[i])]))
}
