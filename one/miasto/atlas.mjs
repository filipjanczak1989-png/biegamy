import {rysuj,pory,sezony,miejsca,punkt,faza,etap} from './diorama.mjs'
import {MIEJSCA} from '../heritage/ulica-scena.mjs'
import {el,btn,wybor,km,plakat} from './pracownia.mjs'
export function atlas(root,m,{styl='B',pora=1,sezon=1,lab=false,szlak}={}){
 const z=m.ulica,u=m.udzial||z,znane=Number.isFinite(z?.metry)&&z.celM>0
 const p=znane?Math.min(z.metry/z.celM,1):null
 const s=el(root,'section','','bm-atlas')
 el(s,'small',lab?'MAKIETA  /  DANE PRZYKŁADOWE':'MIASTO DOBRA  /  WIRTUALNA BUDOWA')
 el(s,'h2',u?.nazwa||'Miasto Dobra')
 const metry=el(s,'div','','bm-metry')
 if(znane){
  el(metry,'strong',km(z.metry)+' / '+km(z.celM))
  if(Number.isFinite(z.procent))el(metry,'span','· '+Math.floor(z.procent)+'%')
  el(metry,'span',p===1?'Ukończono':km(z.celM-z.metry)+' do celu')
 }else el(metry,'span',u?'Wynik wspólny jest niedostępny.':'Brak aktywnej ulicy.')
 if(m.wklad)el(metry,'strong','Twój wkład · '+km(m.wklad.metry))
 if(m.wklad?.czeka)el(metry,'span','Czeka na organizatora · '+km(m.wklad.czeka)+'. To drugi pomiar z tego samego czasu, dlatego nie wchodzi do sumy.')
 if(m.wklad?.pozycje?.length){
  const miesiace=new Map()
  for(const a of m.wklad.pozycje){
   const miesiac=a.dzien.slice(0,7)
   miesiace.set(miesiac,(miesiace.get(miesiac)||0)+a.metry)
  }
  const zestawienie=el(s,'details')
  el(zestawienie,'summary','Wkład miesiąc po miesiącu')
  for(const [okres,n] of miesiace)el(zestawienie,'p',okres+' · '+km(n))
 }
 const rama=el(s,'div','','bm-rama'),c=el(rama,'canvas'),g=c.getContext('2d')
 c.tabIndex=0;c.setAttribute('aria-label','Makieta. Strzałki przesuwają, plus i minus zmieniają skalę, Home przywraca całość. Poniżej lista miejsc.')
 const narz=el(rama,'div','','bm-narz')
 const opcje=el(s,'div','','bm-opcje')
 const czas=wybor(opcje,'Światło',pory,pora),rok=wybor(opcje,'Pora roku',sezony,sezon)
 const redukcja=matchMedia('(prefers-reduced-motion: reduce)')
 const slaby=(navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4)
 const tryb=wybor(opcje,'Ruch',['Płynny','Oszczędny','Statyczny'],redukcja.matches||document.documentElement.classList.contains("so-lekko")?2:slaby?1:0)
 const cel=wybor(opcje,'Dzielnica',['Całe miasto',...miejsca.map(a=>a[2]),'Jezioro Spokoju'])
 const komunikat=el(s,'p');komunikat.setAttribute('role','status')
 let x=640,y=370,k=1,skala=1,stop=false,last=0,klatka,przeciagniecie,spoznienia=0
 const tlo=document.createElement('canvas')
 const model=()=>({p,szlak,pora:czas.selectedIndex,sezon:rok.selectedIndex,styl,lekki:tryb.selectedIndex!==0})
 function maluj(t=performance.now()){
  const r=model()
  skala=Math.min(c.width/1280,c.height/740)*k
  g.setTransform(skala,0,0,skala,c.width/2-x*skala,c.height/2-y*skala)
  g.drawImage(tlo,-480,-480,2240,1700)
  rysuj(g,r,true,tryb.selectedIndex===2?0:t/1000)
  c.dataset.klatka=String(Math.round(t))
 }
 function petla(t){
  if(!s.isConnected){obserwator.disconnect();return}
  if(stop||tryb.selectedIndex===2)return
  if(t-last>=(tryb.selectedIndex?78:31)){
   spoznienia=t-last>83&&!tryb.selectedIndex?spoznienia+1:0
   if(spoznienia>7){tryb.selectedIndex=1;odswiez();return}
   last=t;maluj(t)
  }
  klatka=requestAnimationFrame(petla)
 }
 function odswiez(){
  cancelAnimationFrame(klatka)
  const lekki=model().lekki,q=lekki?1:1.55
  tlo.width=2240*q;tlo.height=1700*q
  const b=tlo.getContext('2d');b.setTransform(q,0,0,q,480*q,480*q);rysuj(b,model())
  c.width=Math.floor(c.clientWidth*Math.min(devicePixelRatio,lekki?1:2))
  c.height=Math.round(c.width*740/1280)
  maluj();klatka=requestAnimationFrame(petla)
 }
 function ustaw(a,b,j){
  k=Math.max(1,Math.min(4,j))
  x=Math.max(200,Math.min(1080,a));y=Math.max(60,Math.min(680,b))
  maluj()
 }
 function spojrz(i){
  cel.selectedIndex=i+1
  const q=miejsca[i],v=faza(p,i)
  if(q)ustaw(...punkt(q[0],q[1],27),2.75)
  else if(i===8)ustaw(...punkt(6.7,11),2.5)
  else ustaw(640,370,1)
  komunikat.textContent=q?MIEJSCA[i].nazwa+' · '+etap(v)+(v===null?'':' · '+Math.floor(v*100)+'% etapu'):i===8?'Pomost nad wodą · fragment krajobrazu':'Każdy kilometr zostawia ślad.'
 }
 btn(narz,'−',()=>ustaw(x,y,k-.5)).setAttribute('aria-label','Oddal')
 btn(narz,'+',()=>ustaw(x,y,k+.5)).setAttribute('aria-label','Przybliż')
 btn(narz,'Całość',()=>spojrz(-1))
 const lista=el(s,'details','','bm-miejsca')
 el(lista,'summary','Lista miejsc i postęp budowy')
 const spis=el(lista,'div','','bm-spis')
 for(const [i,b] of MIEJSCA.entries()){
  const a=el(spis,'div'),v=faza(p,i)
  btn(a,b.nazwa,()=>{spojrz(i);c.focus();c.scrollIntoView({block:'center'})})
  el(a,'p',miejsca[i][2]+' · '+etap(v)+(znane?' · '+Math.floor(v*100)+'%':''))
 }
 el(s,'p','Mieszkańcy są częścią animacji. Dzielnice ilustrują osiem etapów jednej ulicy. Kilometry nie oznaczają wpłaty ani realnej budowy.')
 el(s,'small','Deklaracje, potwierdzenia wsparcia i wykonana pomoc wymagają osobnych dowodów. Ta mapa ich nie rejestruje.')
 if(znane)plakat(s,3,[['Ulica',u.nazwa],['Razem',km(z.metry)],['Cel',km(z.celM)]])
 if(m.wklad)plakat(s,4,[['Mój wkład',km(m.wklad.metry)],['Ulica',u?.nazwa]])
 if(z?.liczby){
  const stan=el(s,'details')
  el(stan,'summary','Co zostało potwierdzone?')
  for(const [opis,v] of [['Deklaracje',z.liczby.deklaracje],['Potwierdzone wpłaty',z.liczby.potwierdzoneWplaty],['Zrealizowana pomoc',null]])
   el(stan,'p',opis+' · '+(v??'brak danych'))
 }
 c.onkeydown=e=>{
  const a={ArrowLeft:[-55,0],ArrowRight:[55,0],ArrowUp:[0,-55],ArrowDown:[0,55],'+':[0,0,.5],'-':[0,0,-.5]}[e.key]
  if(!a&&e.key!=='Home')return
  e.preventDefault()
  if(a)ustaw(x+a[0]/k,y+a[1]/k,k+(a[2]||0))
  else spojrz(-1)
 }
 c.onpointerdown=e=>{
  c.setPointerCapture(e.pointerId)
  przeciagniecie=[e.clientX,e.clientY,x,y]
 }
 c.onpointermove=e=>{
  if(!przeciagniecie)return
  const [a,b,u,v]=przeciagniecie,w=c.width/c.clientWidth/skala
  ustaw(u+(a-e.clientX)*w,v+(b-e.clientY)*w,k)
 }
 c.onpointercancel=()=>{przeciagniecie=null}
 c.onpointerup=e=>{
  if(!przeciagniecie)return
  const [a,b]=przeciagniecie
  przeciagniecie=null
  if(Math.hypot(a-e.clientX,b-e.clientY)>6)return
  const w=c.width/c.clientWidth/skala
  const dystans=miejsca.map(([u,v])=>{
   const [l,h]=punkt(u,v,24)
   return Math.hypot(l-x-(e.offsetX-c.clientWidth/2)*w,h-y-(e.offsetY-c.clientHeight/2)*w)
  })
  if(Math.min(...dystans)<85)spojrz(dystans.indexOf(Math.min(...dystans)))
 }
 cel.onchange=()=>spojrz(cel.selectedIndex-1)
 czas.onchange=rok.onchange=tryb.onchange=odswiez
 const zmiana=e=>{if(e.matches){tryb.selectedIndex=2;odswiez()}}
 redukcja.addEventListener('change',zmiana)
 const porzadki=new MutationObserver(()=>{
  if(!s.isConnected){
   redukcja.removeEventListener('change',zmiana)
   rozmiar.disconnect();obserwator.disconnect();porzadki.disconnect()
   cancelAnimationFrame(klatka)
  }
 })
 porzadki.observe(document.body,{childList:true,subtree:true})
 const obserwator=new IntersectionObserver(([w])=>{
  stop=!w.isIntersecting
  if(!s.isConnected){obserwator.disconnect();rozmiar.disconnect()}
  cancelAnimationFrame(klatka)
  if(!stop)klatka=requestAnimationFrame(petla)
 })
 const rozmiar=new ResizeObserver(odswiez)
 rozmiar.observe(rama);obserwator.observe(rama);spojrz(-1);odswiez()
 return s
}
