import {el,btn,wybor,km,plakat} from './pracownia.mjs'
import {rysuj} from './diorama.mjs'
const pola={historia:'Historia ulicy',dedykacja:'Dedykacja',cel:'Cel inicjatywy',beneficjent:'Opis beneficjenta',etapy:'Etapy realizacji',aktualnosci:'Aktualności',podziekowanie:'Podziękowania'}
const obrazy=['','park','szkola','domek-urodzinowy','ulica-zbudowana']
export function redakcja(root,u,admin,zapisz){
 const r=u.redakcja,d=r.d
 if(Object.values(d).some(Boolean)){
  const s=el(root,'details');el(s,'summary','O inicjatywie')
  if(d.ilustracja){
   const img=el(s,'img');img.src='/assets/'+(d.ilustracja==='park'?'ulica':'miasto')+'/'+d.ilustracja+'.webp';img.alt='Ilustracja inicjatywy'
  }
  for(const [k,n] of Object.entries(pola))if(d[k]){el(s,'strong',n);el(s,'p',d[k])}
  if(d.otwarcie)el(s,'p','Data otwarcia · '+d.otwarcie)
 }
 if(!admin||u.status==='archiwum')return
 const s=el(root,'details','','so-karta')
 el(s,'summary','Redakcja ulicy · wersja '+r.wersja)
 el(s,'p','Tylko materiał zatwierdzony do próby. Bez danych osób, informacji zdrowotnych i linków. Zapis jest widoczny w tym klubie po zatwierdzeniu ulicy.')
 const polaUI={}
 for(const [k,n] of Object.entries(pola)){
  const a=el(el(s,'label',n),'textarea');a.maxLength=420;a.value=d[k]||'';polaUI[k]=a
 }
 const img=wybor(s,'Ilustracja One',['Bez ilustracji','Park','Szkoła','Dom','Ulica'],Math.max(0,obrazy.indexOf(d.ilustracja)))
 const data=el(el(s,'label','Potwierdzona data otwarcia (opcjonalna)'),'input')
 data.type='date';data.value=d.otwarcie||'';data.max=document.documentElement.dataset.soul
 btn(s,'Zapisz opis w klubie',()=>{
  if(!data.reportValidity())return
  const d=Object.fromEntries(Object.entries(polaUI).map(([k,a])=>[k,a.value.trim()]))
  zapisz({op:'redakcja',id:u.id,wersja:r.wersja,d:{...d,ilustracja:obrazy[img.selectedIndex],otwarcie:data.value}})
 })
}
export function kierunek(root,u,a,zapisz){
 const s=el(root,'details')
 el(s,'summary','Jeden bieg · jedna ulica')
 el(s,'p','Wariant A w laboratorium. Pierwsza zgoda obejmuje także biegi z okresu ulicy. Zmiana wyboru dotyczy kolejnych wpisów w dzienniku. Przy imporcie grupowym wybór jednorazowy obejmuje pierwszy nowy bieg. Przed zapisem sprawdź termin i limit.')
 el(s,'p','Kilometry wirtualne nie są doliczane. Dystans nie oznacza wpłaty. Po wycofaniu zgody wcześniejsze biegi nie przenoszą się na inną ulicę.')
 if(u.moj){
  for(const [op,n] of [['domyslna','Domyślna'],['nastepna','Tylko następny bieg']]){
   const wybrana=a[op]===u.id
   if(wybrana||u.stan==='otwarta')btn(s,(wybrana?'Usuń wybór · ':'Ustaw · ')+n,()=>zapisz({op,wersja:a.wersja,id:wybrana?null:u.id}))
   if(wybrana)el(root,'small',n+' · '+u.d.nazwa)
  }
  for(const z of u.wpisy||[])el(s,'p',z.dzien+' · '+km(z.metry)+(z.brutto!==z.metry?' po limicie':''))
 }
}
export function progi(m,cel,otwarcie,dzis){
 if(m==null)return []
 const p=m/cel
 const a=[]
 if(m>=1000)a.push('Pierwszy kilometr')
 if(p>=.125)a.push('Pierwszy wspólny etap')
 for(const n of [25,50,75,100])if(p*100>=n)a.push(n+'% celu')
 if(p>=1){
  a.push('Ukończenie budowy')
  if(otwarcie&&otwarcie<=dzis)a.push('Uroczyste otwarcie')
  a.push('Podziękowanie uczestnikom')
  if(otwarcie&&dzis>otwarcie&&dzis.slice(4)===otwarcie.slice(4))a.push('Rocznica inicjatywy')
 }
 return a
}
export function swieto(root,u,kolor){
 const d=u.d,mozliwe=progi(u.metry,d.celM,u.redakcja.d.otwarcie,document.documentElement.dataset.soul)
 const pas=el(root,'div','','uf-tools'),miejsce=el(root,'div')
 const lekko=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('so-lekko')||navigator.hardwareConcurrency<=2
 function pokaz(n,proba){
  miejsce.replaceChildren()
  const s=el(miejsce,'section','','so-karta so-swieto')
  const film=n==='Rozwój ulicy',meta=n==='Uroczyste otwarcie'
  el(s,'small',proba?'SYMULACJA  /  BEZ ZAPISU':'WSPÓLNY ETAP  /  LABORATORIUM')
  btn(s,'Pomiń',()=>miejsce.replaceChildren())
  el(s,'h2',n);el(s,'strong',d.nazwa)
  const c=el(s,'canvas');c.width=1120;c.height=648;c.setAttribute('aria-label',d.nazwa+' · '+n)
  const g=c.getContext('2d'),stan=el(s,'p')
  const suwak=el(el(s,'label','Przebieg ceremonii'),'input');suwak.type='range';suwak.min=0;suwak.max=100
  const cel=proba?1:Math.min(1,u.metry/d.celM)
  function klatka(t){
   const p=film?t:cel,op={p,pora:film?Math.min(3,Math.floor(t*4)):meta?3:2,sezon:1,szlak:kolor,lekki:lekko()}
   g.save();g.scale(.875,.875);rysuj(g,op);rysuj(g,op,true,8*t)
   if(meta){
    const l=640*Math.min(1,Math.max(0,(t-.15)*1.5))
    g.lineWidth=18;g.strokeStyle='#ff722f'
    g.beginPath();g.moveTo(0,510);g.lineTo(640-l,510);g.moveTo(1280,510);g.lineTo(640+l,510);g.stroke()
    if(t>.62){g.fillStyle='#ffdb83';g.font='bold 58px sans-serif';g.textAlign='center';g.fillText('♥',640,530)}
   }
   g.restore();suwak.value=Math.round(t*100)
   stan.textContent=(film?'Symulacja · '+Math.round(p*100)+'%':km(proba?d.celM:u.metry)+' / '+km(d.celM))+(n.includes('Podziękowanie')?' · Dziękujemy za każdy wspólny krok.':'')
  }
  let raf
  suwak.oninput=()=>{cancelAnimationFrame(raf);klatka(suwak.value/100)}
  function odtworz(){
   cancelAnimationFrame(raf)
   if(lekko()){klatka(1);return}
   const poczatek=performance.now()
   function dalej(t){
    if(!s.isConnected)return
    const f=Math.min(1,Math.max(0,(t-poczatek)/(film?10500:4400)))
    klatka(f);if(f<1&&!lekko())raf=requestAnimationFrame(dalej)
   }
   raf=requestAnimationFrame(dalej)
  }
  btn(s,'Jeszcze raz',odtworz)
  if(!proba)plakat(s,3,[['Ulica',d.nazwa],['Etap',n],['Razem',km(u.metry)]])
  s.scrollIntoView({block:'start'});odtworz()
 }
 if(mozliwe.length){
  const co=wybor(pas,'Wspólne chwile',mozliwe,mozliwe.length-1)
  btn(pas,'Obejrzyj chwilę',()=>pokaz(co.value,false))
 }
 btn(pas,'Symulacja budowy',()=>pokaz('Rozwój ulicy',true))
 btn(pas,'Symulacja otwarcia',()=>pokaz('Uroczyste otwarcie',true))
}
