import {cwiczenia,indeks,pokaz,licznik} from './ruch.mjs'
import {rysuj,model,punkty} from './obraz.mjs'
import {polskie} from './glos.mjs'
const $=n=>document.getElementById(n),txt=(n,v)=>$(n).textContent=v
const klucz=location.hash.slice(1),video=document.createElement('video')
video.muted=true;video.playsInline=true
let s={},w,studio,demo,busy=false,i=0,l,z,p,det,ostatnia=-1,slad=[],pocz=0,glos='',generacja=0,kam=false,zmierzono=false
const test=()=>$('wejscie').selectedIndex===1&&!kam
function zamknij(){
 generacja++
 video.srcObject?.getTracks().forEach(t=>t.stop())
 video.srcObject=null;kam=false;ostatnia=-1;p=null;slad=[];z=null
 $('ekran').getContext('2d').clearRect(0,0,640,600)
 $('stop').hidden=true
}
function mowa(tekst){
 if(glos===tekst)return
 glos=tekst;txt('mowa',tekst)
 const v=polskie(window.speechSynthesis)[0]
 if(!v||!$('glos').checked||!tekst||w?.jest===false||document.hidden)return
 const u=new SpeechSynthesisUtterance(tekst);u.voice=v;u.lang='pl-PL'
 speechSynthesis.cancel();speechSynthesis.speak(u)
}
$('glos').onchange=()=>{
 window.speechSynthesis?.cancel();glos=''
 txt('info',$('glos').checked&&!polskie(window.speechSynthesis).length?'Brak lokalnego głosu PL. Pozostają napisy.':'')
}
$('opcje').onclick=()=>$('panel').showModal()
$('zamknij').onclick=()=>$('panel').close()
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('stop').onclick=zamknij
$('kamera').onclick=async()=>{
 zamknij()
 const nr=generacja
 try{
  txt('info','Ładuję model na tym urządzeniu…')
  if(!det){
   const wykrywacz=await model()
   if(nr!==generacja){wykrywacz.close();return}
   det=wykrywacz
   // Pierwsze uruchomienie WASM na pustym buforze, jeszcze przed zgodą systemową.
   det.detectForVideo(document.createElement('canvas'),performance.now())
  }
  if(nr!==generacja||!$('panel').open||document.hidden||s.etap!=='prezentacja')return
  const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480}},audio:false})
  if(nr!==generacja||!$('panel').open||s.etap!=='prezentacja'){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream
  stream.getVideoTracks()[0].onended=zamknij
  await video.play()
  if(nr!==generacja)return
  kam=true;$('stop').hidden=false;$('wejscie').selectedIndex=0;$('widok').selectedIndex=1
  txt('info','');$('panel').close()
 }catch{zamknij();txt('info','Sprawdź model i zgodę na kamerę. Możesz ćwiczyć ręcznie.')}
}
function reset(){
 l=i>=0?licznik(i):null;z=null;p=null;slad=[];pocz=performance.now();zmierzono=false
}
$('wejscie').onchange=()=>{zamknij();reset()}
function guzik(tekst,co,dane=()=>({})){
 const b=document.createElement('button');b.textContent=tekst
 b.onclick=()=>{const q=dane();if(q)wyslij({co,...q})}
 $('akcje').append(b)
}
function pole(typ,id='pole'){
 const a=document.createElement('input');a.type=typ;a.id=id;$('menu').append(a);return a
}
function krok(){
 const e=s.etap
 document.body.dataset.etap=e
 $('menu').replaceChildren();$('akcje').replaceChildren()
 const poza=['wybor','wolne','parowanie','koniec','podsumowanie'].includes(e)
 if(poza||e==='pauza'||e==='zapis'||e==='przerwa'){
  zamknij()
  if(det){det.close();det=null}
 }
 if(poza){
  if(e!=='podsumowanie')syntetyczne=false
  if(e!=='podsumowanie')$('glos').checked=false
  window.speechSynthesis?.cancel()
  $('wejscie').selectedIndex=0;$('widok').selectedIndex=0;$('stawy').checked=true
  $('publiczne').checked=studio;glos='';$('panel').close();txt('info','')
 }
 $('wejscie').disabled=!['wybor','prezentacja','przerwa'].includes(e)
 $('kamera').disabled=e!=='prezentacja'||i<0
 if(e==='wybor'&&!studio){
  const a=document.createElement('select');a.id='plan';a.setAttribute('aria-label','Ćwiczenie')
  for(const [n] of [...cwiczenia,['Obwód · 3 ćwiczenia']])a.add(new Option(n))
  $('menu').append(a)
  a.onchange=()=>{i=a.selectedIndex%10;reset()}
  guzik('Pokaż ćwiczenie','wybierz',()=>({i:a.selectedIndex}))
 }else if(e==='parowanie'){
  const a=pole('password');a.placeholder='Kod';a.autocomplete='off'
  guzik('Połącz','paruj',()=>({kod:a.value.trim()}))
 }else if(e==='prezentacja'){
  guzik('Zaczynam serię','gotowe');guzik('Pomiń','pomin')
 }else if(e==='odliczanie')guzik('Wróć','stoj')
 else if(e==='seria'){guzik('Koniec serii','koniecSerii');guzik('Pauza','pauza')}
 else if(e==='pauza')guzik('Wznów','wznow')
 else if(e==='zapis'){
  const a=pole('number'),sek=s.cel.sekundy!==null
  a.min=sek?1:0;a.max=sek?3600:200;a.required=true;a.setAttribute('aria-label',sek?'Sekundy':'Powtórzenia')
  a.value=sek?(zmierzono?Math.floor((pomiar?.czas||0)/1000):s.czas):s.licznik??0
  const kg=studio&&s.cel.kg!=null&&!sek
  let c,r
  if(kg){
   $('menu').append(' kg ')
   c=pole('number','kg');c.min=0;c.max=600;c.step=.5;c.required=true;c.value=s.cel.kg;c.setAttribute('aria-label','Ciężar w kg')
   $('menu').append(' RIR ')
   r=pole('number','rir');r.min=0;r.max=5;r.placeholder='0–5';r.setAttribute('aria-label','Zapas powtórzeń')
  }
  guzik('Zapisz serię','zapisz',()=>{
   if(!a.reportValidity()||kg&&(!c.reportValidity()||!r.reportValidity()))return
   return {[sek?'sekundy':'powt']:a.valueAsNumber,...(kg?{kg:c.valueAsNumber,rir:r.value?r.valueAsNumber:null}:{})}
  })
 }else if(e==='przerwa'){guzik('Dalej','dalej');guzik('+15 s','dluzej')}
 else if(e==='podsumowanie')guzik(studio?'Potwierdź i zamknij':'Zamknij','potwierdz')
 if(!poza)guzik('Zakończ','zakoncz')
 if(e!=='zapis'){i=s.cwiczenie?indeks(s.cwiczenie.nazwa):0;reset();pomiar=null}
 $('kamera').disabled=e!=='prezentacja'||i<0
}
let pomiar,syntetyczne=false
function ekran(){
 const e=s.etap,sec=Math.ceil(s.zostaloMs/1000),c=s.cel,plank=c?.sekundy!=null
 const plan=studio?'Studio OS · LAB':'Dom · LAB'
 txt('tryb',plan+(kam?' · KAMERA':test()||syntetyczne?' · DEMO':''));txt('etap',s.opisEtapu||'Studio OS')
 txt('nazwa',s.cwiczenie?.nazwa??({parowanie:'Połącz ze Studio',wolne:'Wolne stanowisko',wybor:'Twój trening'}[e]||'Podsumowanie'))
 txt('seria',c?'Seria '+s.seria+' / '+s.serii:'')
 txt('ile',e==='seria'?(plank?Math.floor(zmierzono?(pomiar?.czas??0)/1000:s.trwaMs/1000):s.licznik??0):['odliczanie','przerwa'].includes(e)?sec:s.podsumowanie?.serii??'')
 txt('cel',e==='seria'?'/ '+(plank?c.sekundy+' s':c.powt):s.podsumowanie?'serii':'')
 const cel=c?'Cel '+(plank?c.sekundy+' s':c.powt+' powt.')+(c.kg?' · '+c.kg+' kg':''):''
 txt('opis',({wybor:studio?'Wybierz plan na telefonie.':'Sesja lokalna bez zapisu do One.',prezentacja:cel+' · '+(cwiczenia[i]?.[1]??'Ręcznie'),wolne:'Rozpocznij trening na telefonie.',zapis:'Sprawdź i popraw '+(plank?'czas w sekundach.':'liczbę powtórzeń.')+(c?.kg?' Obciążenie '+c.kg+' kg.':''),przerwa:'Następnie · '+cel,seria:z?.opis||'Wpisz wynik po serii.',pauza:'Wznowienie serii rozpocznie ją od nowa.'})[e]??(s.podsumowanie?s.podsumowanie.powtorzen+' powt. · '+s.podsumowanie.sekundPracy+' s':''))
 $('akcje').firstChild?.toggleAttribute('disabled',e==='prezentacja'&&kam&&(!z?.pewnosc||document.hidden))
 $('mowa').parentElement.hidden=!w?.tekst
 document.querySelector('footer img').hidden=!w?.tekst||w.jest===false
 document.querySelector('footer').dataset.stan=w?.stan||''
 mowa(!w?.tekst?'':w.jest===false?w.tekst:e==='odliczanie'?w.tekst+' '+sec:e==='seria'&&s.licznik?'Powtórzenia: '+s.licznik+'. '+w.tekst:w.tekst)
}
async function wyslij(q={co:'stan'}){
 if(busy){
  if(!['stan','licz'].includes(q.co)){
   const etap=s.etap
   setTimeout(()=>{if(s.etap===etap)wyslij(q)},70)
  }
  return
 }
 busy=true
 try{
  const r=await fetch('/stan',{method:'POST',headers:{'Content-Type':'application/json','X-Key':klucz},body:JSON.stringify(q),signal:AbortSignal.timeout(4500)})
  if(!r.ok)throw Error()
  const a=await r.json()
  const zmiana=s.etap!==a.s.etap||s.seria!==a.s.seria||s.cwiczenie?.nazwa!==a.s.cwiczenie?.nazwa
  ;({s,w,studio,demo}=a)
  if(!demo)$('wejscie').options[1].disabled=true
  $('publiczne').disabled=studio
  if(zmiana)krok()
  ekran()
 }catch{
  zamknij();window.speechSynthesis?.cancel();$('panel').close();$('kamera').disabled=true;pomiar=null
  s={};w=null;glos=''
  for(const n of ['menu','akcje','ile','seria','opis','nazwa','cel','dane','mowa'])txt(n,'')
  txt('nazwa','Sprawdź połączenie lub kod')
 }finally{busy=false}
}
let poprzedni=0,aktualne=0
function klatka(t){
 requestAnimationFrame(klatka)
 if(t-poprzedni<32||!s.etap||document.hidden)return
 poprzedni=t
 const f=(t-pocz)/2200,a=i<0?null:pokaz(i,f),ukryj=$('publiczne').checked,stawy=$('stawy').checked
 const tryb=$('widok').selectedIndex,analiza=(kam||test())&&l&&['prezentacja','odliczanie','seria'].includes(s.etap)
 document.body.classList.toggle('mini',tryb===3)
 $('wzor').hidden=tryb===1&&!!analiza
 $('ekran').hidden=!analiza||tryb===0
 txt('zrodlo',kam?'KAMERA · LOKALNIE':test()?'DEMO · RUCH SYNTETYCZNY':i<0?'TRYB RĘCZNY':'POKAZ · BEZ KAMERY')
 if(analiza&&kam&&video.currentTime===ostatnia&&t-aktualne>450){p=null;slad=[];z=l(null,t)}
 if(analiza&&(!kam||video.currentTime-ostatnia>=.08)){
  if(kam){
   aktualne=t;ostatnia=video.currentTime
   try{p=punkty(det.detectForVideo(video,t),video.videoWidth,video.videoHeight)}
   catch{zamknij();return}
  }else p=a
  z=l(p,t)
  if(kam&&p&&!z.pewnosc&&p.some(a=>a.y<0||a.y>video.videoHeight||a.x<0||a.x>video.videoWidth))z.opis='Odsuń się trochę od kamery'
  if(s.etap==='seria'){
   syntetyczne||=test();zmierzono=true;pomiar=z
   if(!s.cel.sekundy&&z.ile>(s.licznik??0)&&s.pewnosc!==100&&z.ile<=200&&z.pewnosc>=65)wyslij({co:'licz',ile:z.ile,pew:z.pewnosc})
  }
  if(p&&z.pewnosc){
   slad.push(p[[25,13,15,25,29,15,15,15,25,23][i]])
   if(slad.length>24)slad.shift()
  }else slad=[]
 }
 if(!$('wzor').hidden)rysuj($('wzor'),a,{trener:true,szkielet:stawy&&!analiza||stawy&&tryb===0,slad:kam?null:slad})
 if(!$('ekran').hidden)rysuj($('ekran'),p,{video:kam?video:null,ukryj,szkielet:stawy||ukryj||!kam,slad})
 const kat=i!==2&&i!==4
 txt('dane',analiza&&z?(z.pewnosc?z.faza+' · '+z.pewnosc+'%'+(stawy&&kat?' · '+cwiczenia[i][5]+' '+Math.round(z.v)+'°'+(i!==9?' · zakres '+Math.round(z.zakres)+'°':''):''):z.opis):s.cwiczenie?.nazwa&&i>=0?'Wzorzec · '+cwiczenia[i][1]:cwiczenia[i]?.[0]??'Brak wzorca')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){zamknij();window.speechSynthesis?.cancel()}})
window.addEventListener('pagehide',zamknij)
wyslij();setInterval(()=>wyslij(),350);requestAnimationFrame(klatka)
