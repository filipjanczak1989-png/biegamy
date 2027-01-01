import {mapaTrasy,zegar} from '../mapa.mjs'
import {indeks,most,dolna,wymagaj} from './os.mjs'
import {dopasuj} from './dopasuj.mjs'
const ok=Number.isFinite
const liczba=new Intl.NumberFormat('pl-PL',{maximumFractionDigits:2})
const fmt=(x,u='')=>ok(x)?liczba.format(x)+u:'Brak pomiaru'
const pola=[
 ['tempo','Tempo',q=>q.v>0?1000/q.v:null,'/km'],
 ['tetno','Tętno',q=>q.tetno,' ud./min'],
 ['wys','Wysokość',q=>q.wys,' m'],
 ['v','Prędkość',q=>ok(q.v)?q.v*3.6:null,' km/h'],
 ['nach','Nachylenie',q=>q.nach,' %'],
 ['kad','Kadencja',q=>q.kad,'/min'],
 ['krok','Długość kroku',q=>q.krok,' m'],
 ['temp','Temperatura',q=>q.temp,' °C'],
 ['oscylacja','Oscylacja pionowa',q=>q.oscylacja,' mm'],
 ['kontakt','Kontakt z podłożem',q=>q.kontakt,' ms'],
 ['moc','Moc',q=>q.moc,' W']]
const el=(p,t,text='',a={})=>{const n=Object.assign(document.createElement(t),{textContent:text},a);p.append(n);return n}
const m=z=>ok(z.odM)?fmt(z.doM-z.odM,' m'):'Bez dystansu'
const opis=z=>z.nazwa+' · '+zegar(z.od)+(z.a===z.b?'':' – '+zegar(z.do)+' · '+m(z))
export function otworz(host,raw,ref,{aktywny,signal,zapytaj,porownanie,zmiana,oszczedny=matchMedia('(prefers-reduced-motion: reduce)').matches,...opcje}){
 const ind=indeks(raw,ref,opcje),mostek=most(ind,aktywny)
 const {l,osie,dom,p,events,lista,zakres,last}=ind
 const t=osie.czas,d=osie[dom]
 mostek.sprawdz()
 wymagaj(!signal?.aborted)
 const ctrl=new AbortController()
 const root=el(host,'section','',{className:'opowiesc'})
 let zamkniety=false,gra=false,klatka=0,chwila=t[0],ost=0,skad=0,i=0,A=null,B=null,odA=null,stan,por=null
 const info=el(root,'p','',{className:'komunikat',role:'status'})
 const on=(n,k,fn)=>n.addEventListener(k,e=>{
  if(!sprawdz())return
  try{fn(e)}catch{info.textContent='Nie można otworzyć tego fragmentu. Sprawdź dane i uprawnienia.'}
 },{signal:ctrl.signal})
 function sprawdz(){
  if(zamkniety)return false
  try{const ctx=mostek.sprawdz();if(!root.isConnected)throw Error();if(!ctx.wieslaw||ctx.zgodaAnaliza!==true){mostek.wyczysc();rozmowa.hidden=true;rozmowa.replaceChildren()}return true}
  catch{zamknij();if(host.isConnected)el(host,'p','Dostęp do treningu wygasł. Otwórz aktualne dane.');return false}
 }
 function guzik(h,n,f){const a=el(h,'button',n,{type:'button'});on(a,'click',f);return a}
 function wybor(h,n,lista,f){
  const s=el(el(h,'label',n+' '),'select')
  for(const [a,b] of lista)s.add(new Option(b,a))
  on(s,'change',()=>f(s.value))
  return s
 }
 const gora=el(root,'header')
 const data=ok(raw.utc)?new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'long',timeStyle:'short'}).format(raw.utc)+' · Warszawa':'Brak godziny rozpoczęcia'
 el(gora,'small',data)
 const tytul=el(gora,'h2')
 el(gora,'p',({urzadzenie:'Dystans urządzenia',gps:'Dystans GPS',korekta:'Dystans po korekcie'})[dom]??'Tylko oś czasu')
 el(gora,'small',[...ind.ograniczenia,...p.uwagi].join(' '))
 const rozmowa=el(root,'aside'),odpowiedzi=el(rozmowa,'div')
 odpowiedzi.setAttribute('aria-live','polite')
 const pasek=el(root,'nav')
 const wyb=wybor(pasek,'Międzyczas',[['','Cały trening'],...lista.filter(z=>['kilometry','odcinki'].includes(z.typ)).map(z=>[z.id,z.nazwa])],k=>wybierz(events.get(k)??caly))
 const caly=zakres(0,last,'przebieg','caly','Cały trening')
 guzik(pasek,'Wróć do całej trasy',()=>wybierz(caly))
 const szukaj=el(pasek,'details')
 el(szukaj,'summary','Znajdź punkt')
 const nazwyOsi={czas:'Czas od początku · s',ruch:'Czas ruchu · s',gps:'GPS · m',urzadzenie:'Urządzenie · m',korekta:'Po korekcie · m',zegar:'Godzina · data i strefa',probka:'Numer próbki'}
 const sposob=wybor(szukaj,'Oś',[...Object.keys(osie),'probka'].map(k=>[k,nazwyOsi[k]]),k=>{pole.value='';pole.placeholder=k==='zegar'?'2026-07-07T07:25:00+02:00':'np. 123'})
 const pole=el(el(szukaj,'label','Wartość '),'input','',{placeholder:'np. 123'})
 guzik(szukaj,'Wskaż punkt',()=>{
  const nazwa=sposob.value,str=pole.value.trim(),zegar=nazwa==='zegar'
  if(!str||zegar&&!/(Z|[+-]\d{2}:\d{2})$/i.test(str)){info.textContent=zegar?'Podaj datę i godzinę ze strefą czasową.':'Podaj wartość.';return}
  const a=ind.miejsce(nazwa,zegar?Date.parse(str):Number(str.replace(',','.')))
  wybierz(zakres(a.i));info.textContent='Pierwsza próbka od wskazanej wartości · '+a.i+' · '+(zegar?new Date(a.pomiar).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'})+' Warszawa':fmt(a.pomiar))
 })
 const pomiary=el(root,'div','',{className:'pomiary'})
 const czas=el(pomiary,'strong'),metry=el(pomiary,'strong'),km=el(pomiary,'span'),sygnal=el(pomiary,'span')
 const obszar=el(root,'div','',{className:'widoki'})
 const lewa=el(obszar,'div'),mapHost=el(lewa,'div')
 const projekcja={...p.p,metry:d?.[last]??null,probki:l.map((q,j)=>({...q,d:d?.[j]}))}
 const mapa=p.p.slad?mapaTrasy(mapHost,{przebieg:projekcja,analiza:{postoje:[],okrazenia:p.p.okrazenia,interwaly:{powtorzenia:[]}}}):null
 if(!mapa)el(mapHost,'p','Brak śladu GPS. Pozostałe pomiary są dostępne poniżej.')
 const wizyty=el(lewa,'div')
 const zakresy=el(lewa,'nav')
 guzik(zakresy,'Ustaw A',()=>{odA=i;info.textContent='Początek A · '+zegar(t[i])+'. Przesuń znacznik i ustaw B.'})
 guzik(zakresy,'Ustaw B',()=>{if(odA===null){info.textContent='Najpierw ustaw A.';return}wybierz(zakres(Math.min(odA,i),Math.max(odA,i)));odA=null})
 guzik(zakresy,'Wskaż tę chwilę',()=>wybierz(zakres(i)))
 const suwak=el(lewa,'input','',{type:'range',min:0,max:last,step:1,value:0})
 suwak.setAttribute('aria-label','Próbka na osi treningu')
 on(suwak,'input',()=>{pauza();przesun(+suwak.value)})
 const ctrlBar=el(lewa,'nav')
 const play=guzik(ctrlBar,'Odtwórz fragment',()=>gra?pauza():odtwarzaj(false))
 const powtorz=guzik(ctrlBar,'Od początku',()=>odtwarzaj(true))
 guzik(ctrlBar,'Zatrzymaj',()=>{pauza();przesun(stan.a)})
 for(const delta of [-10,10])guzik(ctrlBar,delta<0?'−10 s':'+10 s',()=>{pauza();przesun(Math.min(last,dolna(t,t[i]+delta)))})
 const tempo=wybor(ctrlBar,'Szybkość',[1,2,5,10,20,50].map(x=>[x,x+'×']),()=>{})
 const przed=wybor(ctrlBar,'Kontekst',[0,10,20,30].map(x=>[x,x+' s']),()=>wybierz(stan))
 function opcja(tekst,checked){const a=el(ctrlBar,'label',tekst);return el(a,'input','',{type:'checkbox',checked})}
 const petla=opcja('Powtarzaj',false),low=opcja('Oszczędnie',oszczedny)
 const mijane=el(lewa,'small')
 const wykresy=el(obszar,'div','',{className:'wykresy'})
 const rysunki=[]
 for(const [klucz,nazwa,fn,jedn] of pola){
  const y=l.map(fn)
  let min=Infinity,max=-Infinity
  for(const v of y)if(ok(v)){min=Math.min(min,v);max=Math.max(max,v)}
  if(!ok(min))continue
  const w=el(wykresy,'div'),opisW=el(w,'label',nazwa),val=el(opisW,'strong')
  const plot=el(w,'div','',{className:'plot'}),c=el(plot,'canvas','',{width:850,height:94,tabIndex:0,role:'img'})
  c.setAttribute('aria-label',nazwa+' · strzałki przesuwają znacznik, Enter zaznacza punkt')
  const g=c.getContext('2d')
  g.strokeStyle=klucz==='tetno'?'#ff8e72':'#75dccc';g.lineWidth=2;g.beginPath()
  let poprzedni=false
  for(let j=0;j<y.length;j++){
    const v=y[j]
    if(!ok(v)){poprzedni=false;continue}
    const x=(t[j]-t[0])/(t[last]-t[0])*850,h=84-(v-min)/(max-min||1)*74
    if(poprzedni&&t[j]-t[j-1]<=10)g.lineTo(x,h);else g.moveTo(x,h)
    poprzedni=true
  }
  g.stroke()
  const mask=el(plot,'i'),drugi=el(plot,'i','',{className:'drugi'}),line=el(plot,'b')
  let down=null
  const at=e=>{const rect=c.getBoundingClientRect();return Math.min(last,dolna(t,t[0]+(t[last]-t[0])*(e.clientX-rect.x)/rect.width))}
  on(c,'pointerdown',e=>{c.setPointerCapture(e.pointerId);pauza();down=at(e)})
  on(c,'pointermove',e=>{if(down!==null||(!gra&&e.pointerType==='mouse'))przesun(at(e))})
  on(c,'pointercancel',()=>{down=null})
  on(c,'pointerup',e=>{if(down===null)return;const j=at(e);wybierz(zakres(Math.min(down,j),Math.max(down,j)));down=null})
  on(c,'keydown',e=>{if(e.key==='Enter')wybierz(zakres(i));else if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();pauza();przesun(Math.min(last,Math.max(0,i+(e.key==='ArrowRight'?1:-1))))}})
  rysunki.push({val,y,jedn,klucz,line,mask,drugi,c})
 }
 if(!rysunki.length)el(wykresy,'p','Brak serii do pokazania na wykresie.')
 const porownaj=el(root,'section')
 el(porownaj,'h3','Porównaj odcinki')
 const panel=el(porownaj,'nav')
 const opisAB=el(porownaj,'p')
 for(const lit of ['A','B']){
  guzik(panel,'Zapamiętaj '+lit,()=>{if(lit==='A')A=stan;else B=stan;rysujAB()})
  guzik(panel,'Pokaż '+lit,()=>{const z=lit==='A'?A:B;if(z)wybierz(z);else info.textContent='Najpierw zapamiętaj ten odcinek.'})
 }
 let duch=null
 const zgodnosc=el(porownaj,'p')
 const metoda=wybor(panel,'Wyrównaj według',[['procent','procentu czasu'],['czas','czasu'],['metry','dystansu']],()=>rysujAB())
 const ab=el(porownaj,'canvas','',{width:900,height:140,role:'img',hidden:true})
 ab.setAttribute('aria-label','Porównanie prędkości. A linia ciągła, B przerywana.')
 function rysujAB(){
  opisAB.textContent=[A,B].map((z,j)=>(j?'B · ':'A · ')+(z?opis(z)+' · '+zegar(z.do-z.od):'nie wybrano')).join(' / ')
  ab.hidden=true
  for(const r of rysunki)podswietl(r.drugi,stan===B?A:B)
  if(!A||!B)return
  const v=rysunki.find(q=>q.klucz==='v')?.y
  const met=metoda.value==='metry'
  if(!v||met&&!d||[A,B].some(z=>z.a===z.b||met&&z.doM===z.odM)){opisAB.textContent+=' · Za mało danych do wykresu.';return}
  ab.hidden=false
  const g=ab.getContext('2d');g.clearRect(0,0,900,140)
  const X=met?d:t,span=z=>X[z.b]-X[z.a]
  let max=1
  for(const x of v)if(ok(x))max=Math.max(max,x)
  for(const z of [A,B]){
   g.strokeStyle=z===A?'#ff8b38':'#75dccc';g.lineWidth=3;g.setLineDash(z===A?[]:[9,5]);g.beginPath()
   let chain=false
   for(let j=z.a;j<=z.b;j++){
    if(!ok(v[j])){chain=false;continue}
    const x=900*(X[j]-X[z.a])/(metoda.value==='procent'?span(z):Math.max(span(A),span(B)))
    g[chain&&t[j]-t[j-1]<=10?'lineTo':'moveTo'](x,136-v[j]/max*132);chain=true
   }
   g.stroke()
  }
 }
 if(porownanie){
  por=dopasuj(ind,porownanie)
  if(por.stan==='silne podobieństwo'&&por.offset===0&&por.kierunek===1&&porownanie.dom===dom&&dom&&Math.abs(d[last]-porownanie.osie[dom].at(-1))<5){
   const b=porownanie
   const refB=b.osie[dom]
   const rownolegle=el(el(porownaj,'label','Pokaż poprzedni bieg · turkusowy punkt '),'input','',{type:'checkbox'})
   const wyr=wybor(porownaj,'Drugie wskazanie',[['czas','od początku fragmentu'],['procent','procent czasu odcinka'],['dystans','ten sam dystans'],['miejsce','miejsce w kolejności trasy']],render)
   on(rownolegle,'change',render)
   duch=()=>{
    if(!rownolegle.checked){zgodnosc.textContent='';return null}
    const a=dolna(refB,stan.odM),k=dolna(refB,stan.doM)
    if(a>=b.l.length||k>=b.l.length||i<stan.a||i>stan.b){zgodnosc.textContent='Poza wspólnym zakresem.';return null}
    let j=dolna(refB,d[i])
    if(wyr.value==='czas')j=dolna(b.osie.czas,b.l[a].t+t[i]-stan.od)
    if(wyr.value==='procent')j=dolna(b.osie.czas,b.l[a].t+(b.l[k].t-b.l[a].t)*(t[i]-stan.od)/(stan.do-stan.od||1))
    if(wyr.value==='miejsce'){
     let best=Infinity
     for(let h=Math.max(a,j-40);h<=Math.min(k,j+40);h++){
      const delta=Math.hypot((b.l[h].lon-l[i].lon)*Math.cos(l[i].lat*Math.PI/180),b.l[h].lat-l[i].lat)*111195
      if(delta<best){best=delta;j=h}
     }
     if(best>35){zgodnosc.textContent='Nie znaleziono wiarygodnego przejścia.';return null}
    }
    if(j>k||j<a){zgodnosc.textContent='Poprzedni bieg poza zakresem.';return null}
    zgodnosc.textContent='Poprzedni bieg · '+zegar(b.l[j].t)+' · '+fmt(refB[j],' m')+' · odcinek '+zegar(b.l[k].t-b.l[a].t)+' / obecnie '+zegar(stan.do-stan.od)
    return b.l[j]
   }
  }
  el(porownaj,'p','Poprzedni bieg · '+por.stan+(por.wszystkie?' · '+por.zgodne+'/201 próbek w pobliżu':''))
 }
 const wydarzenia=el(root,'section')
 el(wydarzenia,'h3','Historia biegu')
 const listaUI=el(wydarzenia,'div','',{className:'historia'})
 const przyciski=[]
 function filtr(k){for(const [e,b] of przyciski)b.hidden=!!k&&e.typ!==k}
 wybor(wydarzenia,'Pokaż',[['','Wszystkie'],...[...new Set(lista.map(z=>z.typ))].map(k=>[k,k])],filtr)
 wydarzenia.append(listaUI)
 for(const z of lista){const b=guzik(listaUI,opis(z),()=>wybierz(z));przyciski.push([z,b])}
 const procent=j=>100*(t[j]-t[0])/(t[last]-t[0])+'%'
 function podswietl(w,z){w.hidden=!z;if(z){w.style.left=procent(z.a);w.style.width=(100*(z.do-z.od)/(t[last]-t[0]))+'%'}}
 function przesun(j){
  i=j;chwila=t[i];render()
 }
 function render(){
  const q=l[i]
  suwak.value=i;czas.textContent=zegar(q.t)
  metry.textContent=fmt(d?.[i],' m')
  const nr=d?Math.min(Math.floor(d[i]/1000)+1,Math.ceil(d[last]/1000)):0
  km.textContent=nr?'Kilometr '+nr:'Bez kilometrażu'
  sygnal.textContent=p.p.przerwy.find(z=>z.od<=q.t&&q.t<z.do)?.skad==='stoper'?'Postój':ok(q.lat)?'GPS':p.p.slad?'Przerwa w zapisie GPS':'Bez GPS'
  suwak.setAttribute('aria-valuetext',czas.textContent+' · '+metry.textContent)
  mapa?.ustaw({wskaz:t[i],drugiPunkt:duch?.()??null})
  mapHost.dataset.i=i
  for(const r of rysunki){
   const v=r.y[i];r.line.style.left=procent(i);r.c.dataset.i=i
   r.val.textContent=ok(v)&&r.klucz==='tempo'?zegar(v)+'/km':fmt(v,r.jedn)
  }
  for(const [z,b] of przyciski)b.classList.toggle('teraz',z.id==='km-'+nr||z.typ==='odcinki'&&i>=z.a&&i<z.b)
  zmiana?.({i,t:q.t,metry:d?.[i]??null,a:stan.a,b:stan.b,od:stan.od,koniec:stan.do})
 }
 function pauza(){
  const graPrzed=gra;gra=false;cancelAnimationFrame(klatka)
  play.textContent=stan&&(graPrzed||i>skad)&&i<stan.b?'Wznów':'Odtwórz fragment'
 }
 function wybierz(z){
  if(!sprawdz())return
  mostek.wybierz(z);stan=z;pauza();mijane.textContent=''
  info.textContent=''
  tytul.textContent=opis(z)
  if(wyb.options[wyb.length-1].value==='wybor')wyb.remove(wyb.length-1)
  const tenSam=lista.find(e=>e.a===z.a&&e.b===z.b&&['kilometry','odcinki'].includes(e.typ))
  if(z!==caly&&!tenSam)wyb.add(new Option('Wybrany fragment','wybor'))
  wyb.value=z===caly?'':tenSam?.id??'wybor'
  for(const r of rysunki)podswietl(r.mask,z)
  for(const [e,b] of przyciski)b.setAttribute('aria-pressed',String(z===e))
  mapa?.ustaw({zaznaczenie:z===caly?null:[z.od,z.do]})
  mapa?.dopasuj(z===caly?null:[z.od,z.do],0)
  skad=dolna(t,z.od-Number(przed.value));przesun(skad);rysujAB()
  play.disabled=z.a===z.b&&skad===z.a;powtorz.disabled=play.disabled
  play.textContent='Odtwórz fragment'
 }
 function krok(now){
  if(!gra||!sprawdz())return
  if(now-ost<(low.checked?100:32)){klatka=requestAnimationFrame(krok);return}
  const od=chwila
  chwila=Math.min(stan.do,chwila+(now-ost)*Number(tempo.value)/1000);ost=now
  const granice=lista.filter(z=>z.od>od&&z.od<=chwila)
  if(granice.length)mijane.textContent=[mijane.textContent,...granice.map(z=>z.nazwa)].filter(Boolean).join(' · ').slice(-300)
  i=Math.min(stan.b,dolna(t,chwila))
  if(t[i]>chwila&&i>0)i--
  render()
  if(t[i]<chwila&&t[i+1]-t[i]>10){
    sygnal.textContent='Brak pomiaru';mapa?.ustaw({wskaz:null})
    for(const r of rysunki)r.val.textContent='Brak pomiaru'
    czas.textContent=zegar(chwila);metry.textContent=km.textContent='—'
  }
  if(chwila>=stan.do){if(!petla.checked){pauza();return}przesun(skad)}
  klatka=requestAnimationFrame(krok)
 }
 function odtwarzaj(reset){
  if(!sprawdz())return
  pauza()
  if(reset||i<skad||i>=stan.b)przesun(skad)
  if(skad===stan.b)return
  gra=true;ost=performance.now();play.textContent='Wstrzymaj';klatka=requestAnimationFrame(krok)
 }
 on(mapHost,'mapa-wskaz',e=>{
  const {t:czas,stale,przejscia}=e.detail
  if(!ok(czas)||!stale)return
  wizyty.replaceChildren()
  if(przejscia.length>1)for(const [k,s] of przejscia.entries())guzik(wizyty,'Przejście '+(k+1)+' · '+zegar(s),()=>wybierz(zakres(ind.punkt('czas',s))))
  wybierz(zakres(ind.punkt('czas',czas)))
 })
 function pokaz(token){
  if(!sprawdz())return
  try{
   const {z,akcja}=mostek.otworz(token)
   if(akcja==='porownaj'){A=stan;B=z}
   wybierz(akcja==='caly'?caly:z)
   if(akcja==='odtworz')odtwarzaj(true)
   if(akcja==='mapa'&&!mapa)info.textContent='Brak śladu GPS.'
   if(akcja==='wykres'&&!rysunki.length)info.textContent='Brak wykresów.'
   ;(akcja==='wykres'?wykresy:akcja==='mapa'?mapHost:tytul).scrollIntoView({block:'start'})
  }catch{info.textContent='Odnośnik wygasł lub brak dostępu. Wskaż fragment ponownie.'}
 }
 if(aktywny().wieslaw&&aktywny().zgodaAnaliza===true&&zapytaj){
  const pyt=el(rozmowa,'input','',{value:'Co tu się wydarzyło?',maxLength:300})
  pyt.setAttribute('aria-label','Pytanie o fragment')
  guzik(rozmowa,'Zapytaj Wiesława o ten fragment',()=>{
   const q=mostek.pytanie()
   Promise.resolve(zapytaj(pyt.value,q)).then(text=>{
    if(sprawdz()&&mostek.aktualne(q.epoka))el(odpowiedzi,'p',String(text))
   }).catch(()=>{if(sprawdz())info.textContent='Nie udało się uzyskać odpowiedzi.'})
  })
 }else rozmowa.hidden=true
 function wskazanie(id,tekst,akcja='pokaz',nazwa='Pokaż ten fragment'){
  wymagaj(sprawdz())
  const token=mostek.link(id,akcja)
  rozmowa.hidden=false
  el(odpowiedzi,'span',tekst+' ')
  guzik(odpowiedzi,nazwa,()=>pokaz(token))
  return token
 }
 const obserwator=new MutationObserver(()=>{if(!root.isConnected)zamknij()})
 obserwator.observe(document.body,{subtree:true,childList:true})
 function zamknij(){if(zamkniety)return;zamkniety=true;obserwator.disconnect();pauza();ctrl.abort();mostek.wyczysc();mapa?.zniszcz();root.remove()}
 on(document,'visibilitychange',()=>{if(document.hidden)pauza()})
 on(window,'pagehide',zamknij)
 on(window,'focus',sprawdz)
 if(signal)on(signal,'abort',zamknij)
 wybierz(caly)
 return {zamknij,sprawdz,pokaz,wskazanie,
  czas:(od,koniec=od)=>{if(sprawdz())wybierz(zakres(ind.punkt('czas',od),ind.punkt('czas',koniec)))},
  kursor:sek=>{if(sprawdz()){pauza();przesun(ind.punkt('czas',sek))}},wybierz:id=>{if(sprawdz()){wymagaj(events.has(id));wybierz(events.get(id))}},stan:()=>sprawdz()?{i,t:t[i],d:d?.[i],gra,z:stan}:null}
}
