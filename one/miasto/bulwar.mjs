import {el,btn,wybor,km} from './pracownia.mjs'
import {atlas} from './atlas.mjs'
import {MIEJSCA,zbudowane} from '../heritage/ulica-scena.mjs'
const barwy={Bursztyn:'#ff8349',Laguna:'#38d7de',Śliwka:'#caabff',Las:'#98e187'}
const znaki=['Serce','Liść','Flaga','Słońce']
const symbole={
 Serce:'M0 9L-8 1C-14 -7 -4 -12 0 -5C4 -12 14 -7 8 1Z',
 Liść:'M-8 9Q-14 -5 9 -10Q12 8 -5 9L5 -5Z',
 Flaga:'M-7 10V-9Q0 -7 8 -9V2H-4V10Z',
 Słońce:'M0 -10L3 -5L9 -6L7 0L10 6L4 6L0 11L-3 6L-10 6L-7 0L-9 -6L-3 -5Z'
}
const metry=u=>u.metry===null?'Suma niedostępna':km(u.metry)+' / '+km(u.d.celM)
const stan=u=>u.stan==='pauza'?'Udział wstrzymany':u.stan==='przed'?'Przed startem':u.stan
function znak(p,d){
 const c=el(p,'canvas')
 c.width=c.height=72;c.setAttribute('aria-label',d.znak)
 const g=c.getContext('2d')
 g.translate(36,36);g.scale(2.6,2.6);g.fillStyle=barwy[d.styl];g.fill(new Path2D(symbole[d.znak]))
}
function tablica(p,d){
 const a=el(p,'div','','uf-tablica')
 znak(a,d);el(a,'strong',d.nazwa)
 return a
}
// Kolejne pierścienie nie przesuwają adresów po dopisaniu działki.
export function adres(slot){
 const n=Math.floor(Math.sqrt(slot)),r=slot-n*n
 const i=r<=n?n:2*n-r,j=r<=n?r:n
 return [165*(i-j),91*(i+j)]
}
function panorama(p,lista,otworz){
 const pole=el(p,'div','','uf-pan'),c=el(pole,'canvas'),ekran=c.getContext('2d')
 let miniatura,etykiety=[]
 c.tabIndex=0;c.setAttribute('aria-label','Plan miasta. Strzałki przesuwają, plus i minus zmieniają skalę. Ulicę można otworzyć na liście poniżej.')
 const obiekty=lista.map(u=>({u,xy:adres(u.d.miejsce)})).sort((a,b)=>a.xy[1]-b.xy[1])
 const xs=obiekty.map(a=>a.xy[0]),ys=obiekty.map(a=>a.xy[1])
 const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2-25
 let x=cx,y=cy,z=1,noc=false,skala=1,drag,anim
 const pasek=el(pole,'div','','uf-tools')
 const ruch=!document.documentElement.classList.contains('so-lekko')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 function maluj(){
  const w=c.clientWidth,h=c.clientHeight
  if(!w||!h)return
  const q=Math.min(2,devicePixelRatio)
  let g=ekran
  if(c.width!==Math.floor(w*q)||c.height!==Math.floor(h*q)){c.width=w*q;c.height=h*q}
  g.setTransform(q,0,0,q,0,0)
  const tlo=g.createLinearGradient(0,0,w,h)
  tlo.addColorStop(0,noc?'#09182e':'#c6f2e7');tlo.addColorStop(1,noc?'#17425b':'#6abdc6')
  g.fillStyle=tlo;g.fillRect(0,0,w,h)
  for(let i=0;i<80;i++){
   g.fillStyle='#ffffff2e';g.fillRect((i*71)%w,(i*49)%h,9+i%9,1.3)
  }
  skala=z*Math.min(w/(Math.max(...xs)-Math.min(...xs)+366),h/(Math.max(...ys)-Math.min(...ys)+270),2.1)
  g.translate(w/2,h/2);g.scale(skala,skala);g.translate(-x,-y)
  function poly(k,...a){g.fillStyle=k;g.beginPath();for(const b of a)g.lineTo(...b);g.closePath();g.fill()}
  function trait(k,b,...a){g.strokeStyle=k;g.beginPath();g.lineWidth=b;for(const t of a)g.lineTo(...t);g.stroke()}
  function point(k,a,b,r,v=r){g.fillStyle=k;g.beginPath();g.ellipse(a,b,r,v,0,0,Math.PI*2);g.fill()}
  function maison(a,b,h,k){
   point('#173e4844',a+9,b+1,19,6)
   poly(noc?'#43627e':'#fff1c9',[a-17,b-8],[a,b],[a,b-h],[a-17,b-h-8])
   poly(noc?'#1f3a5b':'#bf9677',[a,b],[a+17,b-8],[a+17,b-h-8],[a,b-h])
   poly(k,[a,b-h],[a+17,b-h-8],[a,b-h-17],[a-17,b-h-8])
   trait('#fff6d0',1.8,[a-13,b-h-7],[a,b-h-1],[a+15,b-h-8])
   for(let j=6;j<h;j+=9)for(let l=-1;l<=1;l+=2)for(const m of [5,11])point(noc?'#ffe293':'#355971',a+l*m,b-j-m*.48,1.7,2.5)
  }
  const blisko=obiekty.filter(({xy:[a,b]})=>Math.abs(a-x)*skala<w/2+185*skala&&Math.abs(b-y)*skala<h/2+170*skala)
  // Przy dużym oddaleniu raster całej siatki pozostaje stały w czasie przesuwania.
  const daleko=skala<=.28
  const lewy=Math.min(...xs)-170,gora=Math.min(...ys)-100
  if(daleko&&!miniatura){
   miniatura=document.createElement('canvas')
   miniatura.width=Math.ceil((Math.max(...xs)+170-lewy)/2)
   miniatura.height=Math.ceil((Math.max(...ys)+110-gora)/2)
   g=miniatura.getContext('2d')
   g.scale(.5,.5);g.translate(-lewy,-gora)
   parcele(obiekty)
   g=ekran
  }
  if(daleko)g.drawImage(miniatura,lewy,gora,miniatura.width*2,miniatura.height*2)
  else parcele(blisko)
  function parcele(pola){
   for(const {xy:[a,b],u} of pola){
    const k=barwy[u.d.styl]
    g.save();g.translate(a,b)
    poly('#245463',[0,-80],[165,0],[165,10],[0,102],[-165,10],[-165,0])
    poly(noc?'#205256':'#8fc883',[0,-91],[165,0],[0,91],[-165,0])
    for(const v of [-1,1]){
     trait(noc?'#709491':'#fff1c9',19,[-83,45*v],[83,-45*v])
     trait('#45586a',13,[-83,45*v],[83,-45*v])
     g.setLineDash([6,5]);trait('#fff3bc',1,[-83,45*v],[83,-45*v]);g.setLineDash([])
    }
    const t=Math.min(1,(u.metry??0)/u.d.celM)
    trait(k,6,[-83,-45],[83,45])
    if(t)trait('#fff3b2',3,[-83,-45],[166*t-83,90*t-45])
    if(skala>.28){
     const n=u.metry===null?0:zbudowane(u.metry,u.d.celM)
     for(let i=0;i<14;i++){
      const v=i%2?1:-1,l=27+i*5,m=l*.55-21-i%3*3
      point('#17434245',l*v,m,9,4)
      trait('#715039',3,[l*v,m],[l*v,m-16])
      point(i%3?'#23745a':'#46925a',l*v,m-16,7,12)
      point(noc?'#307c7d':'#b0df69',l*v-2,m-20,5,8)
     }
     maison(-13,-47,34,k);maison(15,-40,48,noc?'#52799c':'#307487')
     for(let i=0;i<8;i++){
      const a=(i<4?-1:1)*(41+i%4*22),b=(i%4-1)*11+7
      if(i<n)maison(a,b,17+(i%3)*7,k)
      else point('#fff3b6a1',a,b,10,5)
     }
     for(const a of [-31,31]){
      trait('#254051',2,[a,26],[a,8]);point(noc?'#fff39c':'white',a,8,3)
      if(noc)point('#ffe15335',a,7,12)
     }
    }else{
     const blok=u.d.miejsce%7
     maison(0,-38,22+blok*6,k)
     if(blok%2)maison(31,-29,19,noc?'#52799c':'#307487')
     for(const i of [-1,1]){
      point('#205d50',65*i,4,14,18)
      point(noc?'#46826d':'#b0df69',65*i-4,0,9,12)
     }
     if(noc)point('#ffe39a',0,42,6)
    }
    g.restore()
   }
  }
  etykiety=[]
  for(const {xy:[a,b],u} of blisko){
   if(skala<.66&&u.id!=='fabianka'){point(barwy[u.d.styl],a,b,8);continue}
   g.save();g.translate(a,b+41);g.scale(Math.max(.86,1/skala),Math.max(.86,1/skala))
   g.font='bold 13px Arial';g.textAlign='center'
   const tekst=u.d.nazwa,d=Math.min(177,g.measureText(tekst).width+42)
   const sk=Math.max(.86,1/skala)
   etykiety.push({a,b:b+41,u,w:d*sk/2,h:13*sk})
   g.fillStyle='#102536';g.beginPath();g.roundRect(-d/2,-13,d,26,8);g.fill()
   g.strokeStyle=barwy[u.d.styl];g.lineWidth=1.6;g.stroke()
   g.fillStyle='#fff9ea';g.fillText(tekst,10,4,d-32)
   g.translate(-d/2+14,0);g.scale(.73,.73);g.fillStyle=barwy[u.d.styl];g.fill(new Path2D(symbole[u.d.znak]))
   g.restore()
  }
 }
 function ustaw(a,b,k){
  x=Math.max(Math.min(...xs)-110,Math.min(Math.max(...xs)+110,a))
  y=Math.max(Math.min(...ys)-110,Math.min(Math.max(...ys)+110,b))
  z=Math.max(1,Math.min(96,k));maluj()
 }
 function calosc(){ustaw(cx,cy,1)}
 function zbliz(u){
  cancelAnimationFrame(anim)
  const [a,b]=adres(u.d.miejsce),start=performance.now(),xx=x,yy=y,zz=z,cel=Math.max(1,z*1.6/skala)
  function klatka(t){
   if(!p.isConnected)return
   const r=ruch?Math.max(0,Math.min(1,(t-start)/420)):1,e=r*r*(3-2*r)
   ustaw(xx+(a-xx)*e,yy+(b-yy-15)*e,zz+(cel-zz)*e)
   if(r<1)anim=requestAnimationFrame(klatka)
   else otworz(u)
  }
  anim=requestAnimationFrame(klatka)
 }
 btn(pasek,'−',()=>ustaw(x,y,z/1.6)).setAttribute('aria-label','Oddal miasto')
 btn(pasek,'+',()=>ustaw(x,y,z*1.6)).setAttribute('aria-label','Przybliż miasto')
 btn(pasek,'Całe miasto',calosc)
 const swiatlo=btn(pasek,'Noc',()=>{noc=!noc;miniatura=null;swiatlo.textContent=noc?'Dzień':'Noc';maluj()})
 c.onkeydown=e=>{
  const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],'+':[0,0,1.6],'-':[0,0,1/1.6]}[e.key]
  if(v){e.preventDefault();ustaw(x+v[0]*80/skala,y+v[1]*80/skala,z*(v[2]||1))}
  if(e.key==='Home'){e.preventDefault();calosc()}
 }
 c.onpointerdown=e=>{drag=[e.offsetX,e.offsetY,x,y];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(drag)ustaw(drag[2]+(drag[0]-e.offsetX)/skala,drag[3]+(drag[1]-e.offsetY)/skala,z)}
 c.onpointercancel=()=>{drag=null}
 c.onpointerup=e=>{
  const d=drag;drag=null
  if(!d||Math.hypot(d[0]-e.offsetX,d[1]-e.offsetY)>6)return
  const a=x+(e.offsetX-c.clientWidth/2)/skala,b=y+(e.offsetY-c.clientHeight/2)/skala
  const cel=etykiety.findLast(v=>Math.abs(v.a-a)<=v.w&&Math.abs(v.b-b)<=v.h)||obiekty.find(({xy:[u,v]})=>Math.abs(u-a)/165+Math.abs(v-b)/91<=1)
  if(cel)zbliz(cel.u)
 }
 const obs=new ResizeObserver(()=>{if(!p.isConnected)obs.disconnect();else maluj()})
 obs.observe(c);maluj()
}
function kreator(root,lista,u,wykonaj,wroc){
 const stare=u?.d,blokada=u&&u.stan!=='szkic'
 const s=el(root,'section','','uf-kreator')
 el(s,'small','PRACOWNIA MIASTA   /   TYLKO LABORATORIUM')
 el(s,'h2',u?'Edycja ulicy':'Dodaj ulicę')
 el(s,'p','Używaj wyłącznie fikcyjnych nazw i opisów. Bez danych osób, linków i zbiórek.')
 if(blokada)el(s,'p','Po zatwierdzeniu można zmienić wyłącznie wygląd. Zgody pozostają przy pierwotnych warunkach.')
 const widoki=['Inicjatywa','Zasady i terminy','Wygląd i adres','Podgląd']
 const kroki=widoki.map(n=>{const f=el(s,'fieldset');el(f,'legend',n);return f})
 function pole(i,nazwa,klucz,typ='text',wartosc='',maks=60){
  const l=el(kroki[i],'label',nazwa),a=el(l,typ==='opis'?'textarea':'input')
  if(typ!=='opis')a.type=typ
  if(typ==='number'){a.min=.001;a.max=1000000;a.step=.001}
  if(typ==='text'||typ==='opis'){a.minLength=2;a.maxLength=maks}
  a.name=klucz;a.required=true;a.value=stare?.[klucz]??wartosc;a.disabled=!!blokada
  return a
 }
 function opcja(i,n,k,lista,ustal=false){
  const a=wybor(kroki[i],n,lista);a.name=k
  if(stare)a.value=stare[k]
  a.disabled=ustal||!!blokada&&!['styl','znak'].includes(k)
  return a
 }
 const nazwa=pole(0,'Nazwa ulicy','nazwa'),rodzaj=opcja(0,'Rodzaj inicjatywy','rodzaj',['Społeczna','Sportowa','Sąsiedzka'])
 const opis=pole(0,'Opis projektu','opis','opis','',300),organizator=pole(0,'Organizator','organizator','text','Klub laboratoryjny')
 const cel=pole(1,'Cel w km','cel','number',(stare?.celM??100000)/1000)
 const limit=pole(1,'Limit dzienny w km na osobę','limit','number',(stare?.limitM??30000)/1000)
 const aktywnosc=opcja(1,'Aktywność','aktywnosc',['Biegi One'],true)
 el(kroki[1],'p','Wynik z dziennika w okresie akcji po korektach i limicie. Wirtualne kilometry nie wchodzą do sumy.')
 const start=pole(1,'Od','start','date','2026-12-01'),koniec=pole(1,'Do','koniec','date','2026-12-31')
 const styl=opcja(2,'Kolor szlaku','styl',Object.keys(barwy),u?.id==='fabianka')
 const wolne=Array.from({length:500},(_,i)=>i).filter(i=>!lista.some(v=>v.id!==u?.id&&v.d.miejsce===i))
 const miejsce=wybor(kroki[2],'Adres na mapie',wolne.map(i=>'Pole '+(i+1)),stare?wolne.indexOf(stare.miejsce):0)
 miejsce.disabled=!!blokada;miejsce.name='miejsce'
 const godlo=opcja(2,'Znak na tabliczce','znak',znaki,u?.id==='fabianka')
 const prywatnosc=opcja(2,'Widoczność sumy','prywatnosc',['Organizacja · od 3 osób'],true)
 el(kroki[2],'p','Tylko autorskie znaki z biblioteki One. Prywatność i typ aktywności są stałe.')
 function dane(){
  return {nazwa:nazwa.value.trim(),rodzaj:rodzaj.value,opis:opis.value.trim(),organizator:organizator.value.trim(),celM:Math.round(cel.valueAsNumber*1000),limitM:Math.round(limit.valueAsNumber*1000),aktywnosc:aktywnosc.value,start:start.value,koniec:koniec.value,styl:styl.value,miejsce:wolne[miejsce.selectedIndex],znak:godlo.value,prywatnosc:prywatnosc.value}
 }
 const nav=el(s,'div','','uf-tools')
 const krok=el(s,'p');krok.setAttribute('role','status')
 function pokaz(i){
  krok.textContent='Krok '+(i+1)+' z 4 · '+widoki[i]
  kroki.forEach((f,j)=>{f.hidden=i!==j})
  nav.replaceChildren()
  btn(nav,'Anuluj',wroc)
  if(i)btn(nav,'Wstecz',()=>pokaz(i-1))
  if(i>0)s.scrollIntoView({block:'start'})
  if(i<3)btn(nav,'Dalej',()=>{
   koniec.setCustomValidity(koniec.value<start.value?'Koniec przed startem.':'')
   for(const a of kroki[i].elements)if(!a.reportValidity())return
   if(i===0&&[nazwa,opis,organizator].some(a=>a.value.trim().length<2||/[<>@]/.test(a.value))){krok.textContent='Sprawdź nazwę, opis i organizatora. Bez adresów i znaczników.';return}
   pokaz(i+1)
  }).className='uf-primary'
  else{
   const a=kroki[3],d=dane()
   a.replaceChildren();el(a,'legend','Podgląd ulicy');tablica(a,d)
   el(a,'p',d.opis)
   el(a,'p',d.organizator+' · '+d.rodzaj+' · '+d.aktywnosc+' · '+d.start+' – '+d.koniec)
   el(a,'p','Cel '+km(d.celM)+' · dziennie do '+km(d.limitM)+' · '+d.prywatnosc)
   el(a,'p','Pole '+(d.miejsce+1)+' · '+d.styl+' · '+d.znak)
   panorama(a,[{d,id:u?.id||'nowa',metry:0}],()=>{})
   btn(nav,u?'Zapisz zmiany':'Zapisz szkic',()=>wykonaj(u?{op:'edytuj',id:u.id,wersja:u.wersja,d}:{op:'dodaj',d})).className='uf-primary'
  }
  kroki[i].querySelector('input:not(:disabled),select:not(:disabled)')?.focus({preventScroll:true})
 }
 pokaz(0)
}
export async function bulwar(root,api,medale){
 const s=el(root,'section','','uf-siec'),ramka=el(s,'div'),kom=el(s,'p')
 kom.setAttribute('role','status')
 const soul=document.documentElement.dataset.soul?await import('./soul-city.mjs'):null
 let moje,lista,admin,tekstZgody,zajete=false
 async function pobierz(){
  const v=await api('udzialUlica',{op:'plan'})
  moje=v.moje;lista=v.ulice;admin=v.admin;tekstZgody=v.tekst
 }
 function otworz(fn){
  if(!s.isConnected)return
  ramka.replaceChildren();kom.textContent=''
  fn()
  s.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 async function wykonaj(q){
  if(zajete)return
  zajete=true;ramka.inert=true
  try{
   const r=await api('udzialUlica',q)
   if(!s.isConnected)return
   await pobierz()
   const u=lista.find(v=>v.id===(r.id||q.id))
   otworz(()=>u?szczegoly(u):plan())
   kom.textContent='Zapisano w laboratorium.'
  }catch(e){
   kom.textContent=e.message==='409'?'Sprawdź wersję, termin i dostępność miejsca. Odśwież miasto przed ponowieniem.':'Nie potwierdzono operacji. Sprawdź dane i uprawnienia.'
   kom.scrollIntoView({block:'center'})
  }finally{ramka.inert=false;zajete=false}
 }
 function edycja(u){
  otworz(()=>kreator(ramka,lista,u,wykonaj,()=>otworz(()=>u?szczegoly(u):plan())))
 }
 function plan(){
  const n=el(ramka,'div','','uf-top')
  el(n,'small','BIEGAMY   /   LABORATORIUM   /   DANE SYNTETYCZNE')
  el(n,'h2','Miasto Dobra')
  el(n,'p','Wirtualne ulice · '+lista.length+'   /   Każdy kilometr zostawia ślad.')
  const przyciski=el(n,'div','','uf-tools')
  const fab=lista.find(v=>v.id==='fabianka')
  if(fab)btn(przyciski,'Ulica Fabianka',()=>otworz(()=>szczegoly(fab))).className='uf-primary'
  if(soul&&!admin){
   const cel=lista.find(u=>u.id===(moje.nastepna??moje.domyslna))
   el(n,'p',cel?'Następny bieg · '+cel.d.nazwa+' · '+stan(cel):'Brak wybranej ulicy. Udział jest dobrowolny.')
  }
  if(admin&&lista.length<500)btn(przyciski,'＋ Dodaj ulicę',()=>edycja()).className='uf-primary'
  if(!lista.length){el(n,'p','Tutaj pojawi się pierwsza zatwierdzona ulica tego klubu.');return}
  panorama(n,lista,u=>otworz(()=>szczegoly(u)))
  el(n,'p','Wybierz tabliczkę lub wyszukaj ulicę. Domy w tle to krajobraz. Jasny ślad na szlaku oznacza postęp.')
  const szukaj=el(el(n,'label','Szukaj ulicy'),'input');szukaj.type='search'
  const spis=el(n,'div','','uf-spis'),strony=el(n,'div','','uf-tools')
  function pokaz(od=0){
   spis.replaceChildren();strony.replaceChildren()
   const l=lista.filter(u=>u.d.nazwa.toLocaleLowerCase('pl').includes(szukaj.value.trim().toLocaleLowerCase('pl')))
   for(const u of l.slice(od,od+10)){
    const a=btn(spis,'',()=>otworz(()=>szczegoly(u)))
    znak(a,u.d)
    const opis=el(a,'span')
    el(opis,'strong',u.d.nazwa);el(opis,'span',stan(u)+' · '+metry(u))
   }
   if(!l.length)el(spis,'p','Brak ulic o takiej nazwie.')
   if(od)btn(strony,'Poprzednie',()=>pokaz(od-10))
   if(l.length>10)el(strony,'span',(od+1)+'–'+Math.min(od+10,l.length)+' / '+l.length)
   if(l.length>od+10)btn(strony,'Następne',()=>pokaz(od+10))
  }
  szukaj.oninput=()=>pokaz();pokaz()
 }
 function szczegoly(u){
  const d=u.d,id=u.id,wersja=u.wersja
  const top=el(ramka,'div','','uf-tools')
  btn(top,'← Plan miasta',()=>otworz(plan))
  el(top,'small','POLE '+(d.miejsce+1)+'   /   '+stan(u).toUpperCase()+'   /   LABORATORIUM')
  tablica(ramka,d)
  const opis=el(ramka,'p',d.opis)
  opis.className='uf-lead'
  el(ramka,'p',d.organizator+' · '+d.start+' – '+d.koniec+' · '+d.aktywnosc+' · limit dzienny '+km(d.limitM))
  if(soul&&!admin)soul.kierunek(ramka,u,moje,wykonaj)
  const akcje=el(ramka,'div','','uf-tools')
  if(admin){
   if(!['zamknięta','archiwum'].includes(u.status)&&id!=='fabianka')btn(akcje,'Edytuj ulicę',()=>edycja(u))
   const ops={szkic:[['zatwierdz','Zatwierdź laboratoryjnie']],otwarta:[['pauza','Wstrzymaj udział'],['zamknij','Zamknij projekt']],pauza:[['wznow','Wznów projekt'],['zamknij','Zamknij projekt']],zamknięta:[['wznow','Wznów projekt'],['archiwizuj','Archiwizuj ulicę']]}
   for(const [op,n] of ops[u.status]||[])btn(akcje,n,()=>{
    if(op==='archiwizuj'){
     const a=btn(akcje,'Potwierdzam trwałą archiwizację',()=>wykonaj({op,id,wersja}));a.focus()
    }else wykonaj({op,id,wersja})
   })
  }else if(u.moj)btn(akcje,'Wycofaj zgodę na tę ulicę',()=>wykonaj({op:'wyjdz',id}))
  else if(u.stan==='otwarta'){
   const l=el(akcje,'label'),c=el(l,'input');c.type='checkbox';l.append(' '+d.nazwa+' · '+tekstZgody)
   el(akcje,'p',soul?'Pierwsza ulica staje się domyślna i może objąć wcześniejsze biegi z jej okresu. Jeden bieg wspiera jedną ulicę.':'Liczą się także wcześniejsze biegi w terminie tej inicjatywy. W próbie można mieć jeden zapis na pokrywające się terminy.')
   const b=btn(akcje,'Dołącz do ulicy',()=>wykonaj({op:'dolacz',id,wersja,zgoda:c.checked}))
   b.disabled=true;c.onchange=()=>{b.disabled=!c.checked}
  }
  const sekcja=el(ramka,'div'),kontrola=el(ramka,'div','','uf-tools')
  function rysuj(podglad){
   sekcja.replaceChildren();kontrola.replaceChildren()
   const m=podglad?d.celM:u.metry
   const a=atlas(sekcja,{udzial:{nazwa:d.nazwa},ulica:{metry:m,celM:d.celM},wklad:!podglad&&u.wklad!==null?{metry:u.wklad}:null},{lab:!u.potwierdzone,szlak:barwy[d.styl]})
   a.querySelector('h2').textContent=podglad?'Wizja ukończenia':u.metry===null?'Cel · '+km(d.celM):Math.min(100,Math.floor(100*m/d.celM))+'% szlaku'
   if(podglad){
    a.querySelector('small').textContent='SYMULACJA · BEZ ZAPISU I PRZYZNAŃ'
    for(const f of a.querySelectorAll('.bm-druk'))f.remove()
   }
   if(!podglad&&u.metry===null)el(a,'p',u.stan==='pauza'?'Zapisy i wynik są wstrzymane. Po wznowieniu liczy się cały termin inicjatywy.':u.liczba<3?'Do pokazania sumy potrzeba co najmniej trzech uczestników.':'Brak zatwierdzonego wyniku końcowego.')
   btn(kontrola,podglad?'Wróć do wyniku':'Obejrzyj ukończoną ulicę',()=>{rysuj(!podglad);sekcja.scrollIntoView({block:'start'})})
  }
  rysuj(false)
  if(soul){soul.swieto(ramka,u,barwy[d.styl]);soul.redakcja(ramka,u,admin,wykonaj)}
  const h=el(ramka,'details');el(h,'summary','Historia rozwoju i zmian')
  for(const z of u.historia)el(h,'p','v'+z.wersja+' · '+new Date(z.kiedy).toLocaleDateString('pl-PL')+' · '+z.stan+' · '+({utworzenie:'utworzenie',edytuj:'edycja',zatwierdz:'zatwierdzenie',zamknij:'zamknięcie',wznow:'wznowienie',pauza:'wstrzymanie udziału',archiwizuj:'archiwizacja'})[z.op]+(z.pola?.length?' · '+z.pola.join(', '):''))
  const a=el(ramka,'details');el(a,'summary','Wspólne osiągnięcia · '+(u.metry===null?'brak jawnego wyniku':u.etapy.length+' / 8'))
  el(a,'p','Etapy ulicy odnotowane przy odczycie. Nie nadają medali ani XP.')
  for(const z of u.etapy)el(a,'p',z.etap+' · '+MIEJSCA[z.etap-1].nazwa+' · pierwsza obserwacja '+new Date(z.kiedy).toLocaleDateString('pl-PL'))
  if(medale)btn(a,'Moja gablota',medale)
 }
 await pobierz()
 if(s.isConnected)plan()
}
