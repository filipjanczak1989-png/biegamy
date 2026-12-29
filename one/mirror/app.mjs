import {rejestr,porownaj} from './diagnostyka.mjs'
let raport=null
const porownania=[]
function wyczysc(){
 if($('obserwator')){
  for(const el of $('menu').querySelectorAll('label[for="obserwator"],#obserwator,#zatwierdz,#roznica7,details'))el.remove()
  $('pole').hidden=false;$('popraw').hidden=false
 }
 raport=null;$('diag').checked=false;txt('lab5','');$('lab5').hidden=true
 $('odbior5')?.remove();$('wyniki6')?.remove();porownania.length=0
}
function dom(){return !studio&&$('tryby').value==='HOME'&&!$('publiczne').checked}
function diagnostyka(){return dom()&&$('diag').checked}
function straty(){return kam?video.getVideoPlaybackQuality?.().droppedVideoFrames:null}
function niezalezna(){
 return s.proba&&diagnostyka()&&(s.etap==='seria'||s.etap==='zapis'&&!$('obserwator')?.readOnly)
}
function widokLab(){
 const pokaz=!niezalezna()&&diagnostyka()&&raport&&['seria','zapis'].includes(s.etap)
 $('lab5').hidden=!pokaz;txt('lab5',pokaz?raport.opis():'')
}
function pobierz(nazwa,dane){
 const link=document.createElement('a')
 link.download=nazwa
 link.href=URL.createObjectURL(new Blob([JSON.stringify(dane)],{type:'application/json'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function wyniki(){
 if(!diagnostyka()||!porownania.length)return
 const b=document.createElement('button'),x=porownania.at(-1),box=document.createElement('div')
 box.id='wyniki6'
 box.append('Obserwator '+x.obserwator+' · automat '+(x.automat??'—')+' · różnica '+(x.roznica??'—')+' ')
 b.textContent='Pobierz raport M7 ('+porownania.length+')'
 b.onclick=()=>{if(diagnostyka())pobierz('lustro-m7.json',{wersja:2,serie:porownania})}
 box.append(b);$('menu').append(box)
}
function odbior(dane){
 const box=document.createElement('div'),b=document.createElement('button')
 box.id='odbior5';box.append('Automat '+dane.automat+' · potwierdzono '+dane.potwierdzono+' ')
 b.textContent='Eksport JSON bez obrazu'
 b.onclick=()=>{
  if(!diagnostyka())return
  pobierz('lustro-m5.json',dane)
 }
 box.append(b);$('menu').append(box)
}
import {biblioteka,kalibracja,ruch,profile,regulator,obserwacja} from './lab.mjs'
import {cwiczenia,pokaz,licznik} from './ruch.mjs'
import {rysuj,model,punkty} from './obraz.mjs'
import {polskie} from './glos.mjs'
import {wymowa} from './wymowa.mjs'
const $=n=>document.getElementById(n),txt=(n,v)=>$(n).textContent=v
const klucz=location.hash.slice(1),video=document.createElement('video')
video.muted=true;video.playsInline=true
let s={},w,studio,demo,busy=false,i=0,l,z,p,det,ostatnia=-1,slad=[],pocz=0,glos='',generacja=0,kam=false,zmierzono=false
const test=()=>$('wejscie').selectedIndex===1&&!kam
let utrata=null,dowod=[],znak,kal,gotowa=false,wskaz='',ocena,uwaga='',ostatniRuch,blokada=false,czestosc
const historia=new Map(),wypowiedzi=new Map()
const probnik=document.createElement('canvas')
probnik.width=16;probnik.height=12
const probka=probnik.getContext('2d',{willReadFrequently:true})
for(const n of Object.keys(profile))$('profil').add(new Option(n))
$('profil').value='Automatycznie'
const param=()=>profile[$('profil').value]
$('tryby').onchange=()=>{
 const tryb=$('tryby').value
 if(tryb!=='HOME')wyczysc()
 document.body.dataset.tryb=tryb
 $('publiczne').checked=studio||['GYM','PRIVACY','STUDIO'].includes(tryb)
 $('publiczne').disabled=$('publiczne').checked
 $('widok').selectedIndex=tryb==='PRIVACY'?3:tryb==='PERSONAL TRAINING'?2:0
 $('stawy').checked=tryb!=='PRIVACY'
}
$('diag').onchange=()=>{if(!$('diag').checked){$('odbior5')?.remove();$('wyniki6')?.remove();porownania.length=0}widokLab()}
$('publiczne').onchange=()=>{if(!dom())wyczysc()}
$('styl').onchange=()=>{glos='';window.speechSynthesis?.cancel()}
function zamknij(){
 generacja++;txt('stanKam','')
 video.srcObject?.getTracks().forEach(t=>t.stop())
 video.srcObject=null;kam=false;ostatnia=-1;p=null;slad=[];z=null
 $('ekran').getContext('2d').clearRect(0,0,640,600)
 $('stop').hidden=$('wylacz').hidden=true
 $('profil').disabled=false
 utrata=null;gotowa=false;wskaz='';probka.clearRect(0,0,16,12)
 if(det){det.close();det=null}
}
function mowa(tekst){
 const poziom=$('styl').selectedIndex
 if(!poziom)tekst=''
 if(glos===tekst)return
 glos=tekst;txt('mowa',tekst)
 if(poziom===1&&['odliczanie','seria'].includes(s.etap)&&!blokada)return
 const teraz=performance.now()
 if(teraz-(wypowiedzi.get(tekst)??-Infinity)<12000)return
 wypowiedzi.set(tekst,teraz)
 const v=polskie(window.speechSynthesis)[0]
 if(wyciszony||!v||!$('glos').checked||!tekst||w?.jest===false||document.hidden)return
 const u=new SpeechSynthesisUtterance(wymowa(tekst));u.voice=v;u.lang='pl-PL'
 speechSynthesis.cancel();speechSynthesis.speak(u)
}
$('glos').onchange=()=>{
 window.speechSynthesis?.cancel();glos=''
 txt('info',$('glos').checked&&!polskie(window.speechSynthesis).length?'Brak lokalnego głosu PL. Pozostają napisy.':'')
}
$('opcje').onclick=()=>$('panel').showModal()
$('zamknij').onclick=()=>$('panel').close()
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('stop').onclick=$('wylacz').onclick=zamknij
let koszt=Infinity,wyciszony=false
$('cisza').onclick=()=>{
 wyciszony=!wyciszony
 window.speechSynthesis?.cancel()
 txt('cisza',wyciszony?'Włącz dźwięk':'Wycisz')
 $('cisza').setAttribute('aria-pressed',String(wyciszony))
}
$('kamera').onclick=$('wlacz').onclick=async event=>{
 const panel=event.currentTarget===$('kamera')
 const wolno=()=>!document.hidden&&s.etap==='prezentacja'&&i>=0&&(panel?$('panel').open:!$('panel').open)
 if(!wolno())return
 zamknij()
 const nr=generacja
 try{
  txt(panel?'info':'stanKam','Przygotowuję kamerę…')
  if(!det){
   const wykrywacz=await model()
   if(nr!==generacja){wykrywacz.close();return}
   det=wykrywacz
   // Pierwsze uruchomienie WASM na pustym buforze, jeszcze przed zgodą systemową.
   det.detectForVideo(document.createElement('canvas'),performance.now())
  }
  if(nr!==generacja||!wolno())return
  const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:param()[0]},height:{ideal:param()[1]}},audio:false})
  if(nr!==generacja||!wolno()){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream
  stream.getVideoTracks()[0].onended=()=>{if(video.srcObject===stream)przerwijPomiar('Rozłączono kamerę')}
  await video.play()
  if(nr!==generacja)return
  if(!wolno()){zamknij();return}
  reset();kam=true;czestosc=regulator(param()[2]);kal=kalibracja(i)
  $('profil').disabled=true;$('stop').hidden=$('wylacz').hidden=false;$('wejscie').selectedIndex=0;$('widok').selectedIndex=1
  txt('info','');$('panel').close()
 }catch{if(nr!==generacja)return;zamknij();txt(panel?'info':'stanKam','Kamera niedostępna. Możesz wpisać wynik ręcznie.')}
}
function reset(){
 ocena=obserwacja(i);uwaga='';blokada=false;ostatniRuch=null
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
 window.speechSynthesis?.cancel();glos=''
 const e=s.etap
 document.body.dataset.etap=e
 $('menu').replaceChildren();$('akcje').replaceChildren()
 const poza=['wybor','wolne','parowanie','koniec','podsumowanie'].includes(e)
 if(poza||e==='pauza'||e==='zapis'||e==='przerwa'){
  zamknij()
  }
 if(poza){
  if(e!=='podsumowanie')wyczysc()
  historia.clear();wypowiedzi.clear()
  $('tryby').value=studio?'STUDIO':'HOME';$('tryby').onchange()
  $('styl').selectedIndex=2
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
  for(const x of biblioteka)a.add(new Option(x.n))
  a.add(new Option('Rozgrzewka + obwód'));a.add(new Option('Test dyrektorski · 11 prób'))
  $('menu').append(a)
  const szybki=document.createElement('div')
  szybki.id='szybki'
  szybki.append('Szybki start · wybierz ruch')
  const audyt=biblioteka.length+1
  for(const nr of [0,1,3,4,9,audyt]){
   const b=document.createElement('button')
   b.textContent=nr===audyt?'Diagnostyka · 11 prób':biblioteka[nr].n
   b.onclick=()=>{
    if(nr===audyt&&!dom()){txt('opis','Wybierz HOME na prywatnym stanowisku.');return}
    $('diag').checked=nr===audyt
    wyslij({co:'wybierz',i:nr})
   }
   szybki.append(b)
  }
  $('menu').append(szybki)
  a.onchange=()=>{i=biblioteka[a.selectedIndex]?.i??0;reset()}
  guzik('Pokaż ćwiczenie','wybierz',()=>{
   if(a.selectedIndex===biblioteka.length+1&&dom())$('diag').checked=true
   return {i:a.selectedIndex}
  })
 }else if(e==='parowanie'){
  const a=pole('password');a.placeholder='Kod';a.autocomplete='off'
  guzik('Połącz','paruj',()=>({kod:a.value.trim()}))
 }else if(e==='prezentacja'){
  guzik('Rozpocznij','gotowe');guzik('Pomiń','pomin')
 }else if(e==='odliczanie')guzik('Wróć','stoj')
 else if(e==='seria'){guzik('Zakończ serię','koniecSerii');guzik('Pauza','pauza')}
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
  if(s.proba&&diagnostyka()){
   const et=document.createElement('label')
   et.htmlFor='obserwator';et.textContent='Niezależna obserwacja · '+(sek?'sekundy':'powtórzenia')
   $('menu').append(et)
   const o=pole('number','obserwator')
   o.min=0;o.max=a.max;o.step=1;o.required=true
   const opis=document.createElement('div')
   opis.id='roznica7'
   const dane=raport?.wynik()
   const blokada=document.createElement('button')
   blokada.id='zatwierdz';blokada.textContent='Zatwierdź obserwację'
   a.hidden=true
   blokada.onclick=()=>{
    if(!o.reportValidity())return
    o.readOnly=true
    blokada.remove()
    a.hidden=false;$('popraw').hidden=false
    const lista=$('menu').querySelector('details')
    if(lista)lista.hidden=false
    widokLab();ekran()
    opis.textContent=o.validity.valid&&dane?.probki?'Automat '+dane.automat+' · różnica '+(dane.automat-o.valueAsNumber)+' · stabilność '+dane.stabilne+'% · '+dane.hz+' Hz · przerwy '+dane.zaniki+' · '+(Object.keys(dane.przyczyny).join(', ')||'bez odrzuceń'):''
   }
   $('menu').append(blokada,opis)
  }
  guzik('Zapisz serię','zapisz',()=>{
   if(niezalezna())return
   if(!a.reportValidity()||kg&&(!c.reportValidity()||!r.reportValidity()))return
   return {[sek?'sekundy':'powt']:a.valueAsNumber,...(kg?{kg:c.valueAsNumber,rir:r.value?r.valueAsNumber:null}:{})}
  })
 }else if(e==='przerwa'){guzik('Dalej','dalej');guzik('+15 s','dluzej')}
 else if(e==='podsumowanie')guzik(studio?'Potwierdź i wróć do One na telefonie':'Wróć do wyboru treningu','potwierdz')
 $('popraw').hidden=e!=='zapis'||niezalezna()
 $('popraw').onclick=()=>{$('pole').focus();$('pole').select()}
 $('podglad').hidden=e!=='podsumowanie'
 $('koniec').hidden=true
 txt('podglad','Zobacz podsumowanie')
 txt('koniec',e==='podsumowanie'?(studio?'Potwierdź wynik. Sprawdź zapis w One na telefonie.':'Tylko w tym oknie. Bez zapisu do One i bez wznowienia.'):'')
 $('podglad').onclick=()=>{
  $('koniec').hidden=!$('koniec').hidden
  txt('podglad',$('koniec').hidden?'Zobacz podsumowanie':'Zwiń podsumowanie')
 }
 if(!poza)guzik('Zakończ','zakoncz')
 if(e==='zapis'&&pomiar?.faza==='Powrót'&&!blokada){uwaga='Ostatni ruch niepotwierdzony. Sprawdź liczbę.';dowod.push(uwaga)}
 if(e==='zapis'&&dowod.length){
  const lista=document.createElement('details'),tytul=document.createElement('summary')
  tytul.textContent='Przebieg pomiaru · '+(test()?'demo':'lokalnie')
  lista.hidden=!!niezalezna();lista.append(tytul)
  const tekst=document.createElement('div')
  tekst.textContent=dowod.join('  ·  ')
  lista.append(tekst);$('menu').append(lista)
 }else if(e!=='zapis')dowod=[]
 if(e==='zapis'&&pomiar?.faza!=='Powrót'&&ostatniRuch?.amplituda&&!blokada&&!raport?.ostrzez&&!test()){
  const n=s.cwiczenie.nazwa,last=historia.get(n)
  uwaga=last&&ostatniRuch.amplituda<last*.8?'Ostatni cykl miał mniejszy zakres w obrazie.':''
  historia.set(n,ostatniRuch.amplituda)
 }
 if(e!=='zapis'){i=s.cwiczenie?ruch(s.cwiczenie.nazwa).i:0;reset();pomiar=null}
 if(e==='seria')raport=(kam||test())&&i>=0&&ruch(s.cwiczenie.nazwa).klasa==='A'?rejestr(i,test()):null
 else if(e!=='zapis')raport=null
 widokLab()
 if(e==='seria'){
  const b=document.createElement('button');b.textContent='Przerwij'
  b.onclick=()=>{zamknij();$('styl').selectedIndex=0;window.speechSynthesis?.cancel();wyslij({co:'zakoncz'})}
  $('akcje').lastChild.replaceWith(b)
 }
 $('kamera').disabled=e!=='prezentacja'||i<0
}
let pomiar,syntetyczne=false
function txtStart(t){
 const b=$('akcje').firstChild
 if(b.textContent!==t)b.textContent=t
}
function ekran(){
 $('diag').disabled=!dom()||!!s.proba&&['seria','zapis'].includes(s.etap)
 const e=s.etap,sec=Math.ceil(s.zostaloMs/1000),c=s.cel,plank=c?.sekundy!=null
 const plan=$('tryby').value,x=ruch(s.cwiczenie?.nazwa),brak=Math.max(0,(c?.powt??0)-(s.licznik??0))
 $('postep').hidden=!c
 $('postep').value=c?Math.min(1,(s.seria-1+(e==='zapis'?1:e==='seria'?Math.min(1,plank?s.trwaMs/1000/c.sekundy:(s.licznik??0)/c.powt):0))/s.serii):0
 txt('dalej',c?[s.proba,e==='seria'&&!s.zerowa&&!plank&&x.klasa==='A'&&!raport?.ostrzez&&(test()||kam)?'Pozostało '+brak:'',s.nastepne?'Dalej · '+s.nastepne:''].filter(Boolean).join(' • '):'')
 $('zgoda').hidden=kam||e!=='prezentacja'||i<0||test()
 $('dane').hidden=!diagnostyka()
 if(e==='prezentacja'&&$('akcje').firstChild)txtStart(kam||test()?'Rozpocznij':'Rozpocznij bez kamery')
 const karta=({0:'Stań bokiem. Pokaż bark, biodro, kolano i stopę.',1:'Ustaw kamerę nisko i poziomo. Z boku pokaż dłonie i stopy.',3:'Stań bokiem. Zostaw miejsce na krok i pokaż obie nogi.',4:'Pokaż piętę i palce z boku. Zostaw zapas nad głową.',9:'Ustaw kamerę poziomo z boku. Pokaż całe ciało od barków do stóp.'})[i]
 const etykieta=$('sygnal')
 etykieta.hidden=!karta||!['prezentacja','seria','zapis'].includes(e)
 if(!etykieta.hidden){
  const stan=blokada||!kam&&e!=='zapis'||kam&&!gotowa?'NIEDOSTĘPNY':raport?.sygnal??(kam?'OGRANICZONY':'NIEDOSTĘPNY')
  const rada=stan==='NIEDOSTĘPNY'?'Wpisz wynik ręcznie. Bez powtarzania.':stan==='OGRANICZONY'?'Sprawdź wynik po serii.':'Jakość sygnału, bez oceny techniki.'
  txt('sygnal',e==='prezentacja'?karta:(test()?'DEMO · ':'')+'POMIAR '+stan+' · '+rada)
  etykieta.dataset.stan=e==='prezentacja'?'KADR':stan
 }
 txt('jakosc',kam?(gotowa&&czestosc.poziom==='niski'?'Za mało klatek. Wyłącz kamerę i wpisz wynik ręcznie.':raport?.ostrzez&&gotowa?'Pomiar niepewny. Sprawdź wynik ręcznie.':wskaz):blokada?uwaga+' Sprawdź wynik ręcznie.':e==='zapis'?uwaga:e==='prezentacja'?(x.klasa==='A'?'Z kamerą pomiar automatyczny. ':'Wynik wpisujesz ręcznie. ')+x.limit:'')
 txt('instr',i<0||x.klasa==='B'&&(!kam||$('widok').selectedIndex===0)?(s.cwiczenie?.opis||x.opis):'')
 txt('tryb',plan+(kam?' · KAMERA':test()||syntetyczne?' · DEMO':''));txt('etap',s.opisEtapu||'Studio OS')
 txt('nazwa',s.cwiczenie?.nazwa??({parowanie:'Połącz ze Studio',wolne:'Wolne stanowisko',wybor:'Twój trening'}[e]||'Podsumowanie'))
 txt('seria',c?'Seria '+s.seria+' / '+s.serii:'')
 txt('ile',e==='seria'?(plank?Math.floor(zmierzono?(pomiar?.czas??0)/1000:s.trwaMs/1000):s.licznik??0):['odliczanie','przerwa'].includes(e)?sec:s.podsumowanie?.serii??'')
 txt('cel',e==='seria'&&s.zerowa?'· próba zerowa':e==='seria'?'/ '+(plank?c.sekundy+' s':c.powt):s.podsumowanie?s.podsumowanie.serii===1?'seria':'serii':'')
 const cel=s.zerowa?'Bez pełnego powtórzenia':c?'Cel '+(plank?c.sekundy+' s':c.powt+' powt.')+(c.kg?' · '+c.kg+' kg':''):''
 txt('opis',({wybor:studio?'Wybierz plan na telefonie.':'Sesja lokalna bez zapisu do One.',prezentacja:cel+' · '+(cwiczenia[i]?.[1]??'Ręcznie'),wolne:'Rozpocznij trening na telefonie.',zapis:'Sprawdź i popraw '+(plank?'czas w sekundach.':'liczbę powtórzeń.')+(c?.kg?' Obciążenie '+c.kg+' kg.':''),przerwa:'Następnie · '+cel,seria:blokada?'Zachowuję potwierdzone ruchy.':uwaga||z?.opis||'Wpisz wynik po serii.',pauza:'Kamera jest wyłączona. Po wznowieniu seria zacznie się od nowa.'})[e]??(s.podsumowanie?[s.podsumowanie.powtorzen+' powt.',s.podsumowanie.sekundPracy?s.podsumowanie.sekundPracy+' s':'',studio?'Potwierdź na koniec.':'Tylko w tym oknie.'].filter(Boolean).join(' · '):''))
 $('akcje').firstChild?.toggleAttribute('disabled',!!(e==='zapis'&&niezalezna())||e==='prezentacja'&&kam&&(!gotowa||!z?.pewnosc||document.hidden))
 $('mowa').parentElement.hidden=!w?.tekst
 document.querySelector('footer img').hidden=!w?.tekst||w.jest===false
 document.querySelector('footer').dataset.stan=w?.stan||''
 let tekst=w?.tekst||''
 if(tekst&&w.jest!==false){
  if(e==='wybor')tekst='Cześć! Wybierz ćwiczenie, a potem ustawimy kamerę.'
  else if(e==='prezentacja')tekst=kam?(gotowa?'Możemy zaczynać.':'Ustaw kamerę stabilnie i zostaw miejsce nad głową.') : s.cwiczenie.nazwa+'. '+(cwiczenia[i]?.[1]??'Zaczynamy, kiedy chcesz.')
  else if(e==='przerwa')tekst='Czas na przerwę.'+(s.nastepne?' Potem '+s.nastepne+'.':'')
  else if(e==='podsumowanie')tekst='Dziękuję za trening. Sprawdźmy wynik.'
  else if(utrata!==null)tekst=wskaz
  else if(blokada)tekst=e==='zapis'?'Sprawdźmy razem wynik.':'Nie musisz powtarzać ruchu. Po serii możesz wpisać wynik.'
  else if(e==='seria'&&(raport?.tempo||z?.opis.includes('Za szybko')))tekst='Przy tym tempie mogę nie policzyć wszystkich ruchów.'
  else if(e==='zapis'&&raport&&x.klasa==='A')tekst='Pomiar potwierdził '+raport.wynik().automat+(plank?' s.':' powt.')+' Sprawdźmy razem wynik.'
  else if(e==='seria'&&raport?.ostrzez&&x.klasa==='A')tekst='Mogę nie policzyć wszystkich ruchów. Potwierdź wynik po serii.'
  else if(e==='odliczanie')tekst+=' '+sec
  else if(e==='seria'&&s.zerowa)tekst='Obserwujmy, czy licznik pozostanie na zerze.'
  else if(e==='seria'&&s.licznik){
   if(brak===0)tekst='Cel osiągnięty. '+w.tekst
   else if(brak===2)tekst='Potwierdzone ruchy: '+s.licznik+'.'
   else if($('styl').selectedIndex===3||s.licznik%5===0)tekst='Powtórzenia: '+s.licznik+'.'
   else tekst=glos||tekst
  }else if(e==='seria'&&s.cwiczenie?.nazwa==='Rozgrzewka biegowa')tekst=s.cwiczenie.opis
 }
 if(niezalezna()){
  $('postep').hidden=$('dane').hidden=true
  txt('ile','—');txt('dalej',s.proba)
  tekst=e==='zapis'?'Najpierw wpisz wynik obserwatora.':utrata!==null?wskaz:'Obserwator liczy samodzielnie.'
  if(e==='zapis')txt('opis','Po zatwierdzeniu zobaczysz automat i pole korekty.')
 }
 mowa(tekst)
}
async function wyslij(q={co:'stan'}){
 if(!otwarte)return
 if(q.co!=='stan'&&q.co!=='paruj')q.etap??=znak?.etap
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
  const wpis=q.co==='zapisz'&&diagnostyka()&&raport?{...raport.wynik(),potwierdzono:q.powt??q.sekundy}:null
  const por=q.co==='zapisz'&&diagnostyka()&&s.proba&&$('obserwator')?porownaj(s.seria,$('obserwator').valueAsNumber,q.powt??q.sekundy,wpis):null
  const nowa=znak?.sesja!==a.znak?.sesja
  if(nowa){
   wyczysc()
   dowod=[];pomiar=null;ostatniRuch=null;zmierzono=false;uwaga=''
   $('styl').selectedIndex=2;glos=''
   zamknij();historia.clear();wypowiedzi.clear();$('panel').close()
   $('wejscie').selectedIndex=0;$('glos').checked=false;window.speechSynthesis?.cancel()
   $('tryby').value='STUDIO';$('tryby').onchange();syntetyczne=false
  }
  znak=a.znak
  const zmiana=nowa||s.etap!==a.s.etap||s.seria!==a.s.seria||s.cwiczenie?.nazwa!==a.s.cwiczenie?.nazwa
  ;({s,w,studio,demo}=a)
  $('wejscie').options[1].disabled=!demo||s.cwiczenie&&ruch(s.cwiczenie.nazwa).klasa!=='A'
  if(s.cwiczenie&&ruch(s.cwiczenie.nazwa).klasa!=='A')$('wejscie').selectedIndex=0
  if(studio)$('publiczne').disabled=true
  if(zmiana)krok()
  if(por&&!nowa&&diagnostyka()&&['przerwa','podsumowanie','prezentacja'].includes(s.etap)){
   porownania.push(por)
  }
  if(zmiana&&['przerwa','podsumowanie','prezentacja'].includes(s.etap))wyniki()
  if(wpis&&!por&&!nowa&&diagnostyka()&&['przerwa','podsumowanie','prezentacja'].includes(s.etap))odbior(wpis)
  ekran()
 }catch{
  wyczysc();zamknij();window.speechSynthesis?.cancel();$('panel').close();$('kamera').disabled=true;pomiar=null
  for(const id of ['zgoda','popraw','podglad','koniec'])$(id).hidden=true
  s={};w=null;glos='';znak=null;dowod=[];reset();$('postep').value=0;$('wzor').getContext('2d').clearRect(0,0,640,600);historia.clear();wypowiedzi.clear();$('wejscie').selectedIndex=0
  for(const n of ['menu','akcje','ile','seria','opis','nazwa','cel','dane','mowa','instr','jakosc','dalej','zrodlo'])txt(n,'')
  txt('nazwa','Sprawdź połączenie lub kod')
 }finally{busy=false}
}
function zdarzenie(tekst){
 if(s.etap==='seria'){
  dowod.push(((performance.now()-pocz)/1000).toFixed(1)+' s · '+tekst)
  if(dowod.length>250)dowod.shift()
 }
}
function przerwijPomiar(powod){
 zdarzenie(powod)
 blokada=true;zamknij();uwaga=powod.startsWith('Stań w')?'Nie widzę osoby w kadrze.':powod
 if(s.etap==='odliczanie')wyslij({co:'stoj'})
}
let poprzedni=0,aktualne=0,obrazOd=0
function klatka(t){
 if(!otwarte)return
 klatkaId=requestAnimationFrame(klatka)
 if(t-poprzedni<1000/param()[3]-1||!s.etap||document.hidden)return
 poprzedni=t
 const f=(t-pocz)/2200,a=i<0||s.cwiczenie&&ruch(s.cwiczenie.nazwa).klasa==='B'?null:pokaz(i,f),ukryj=$('publiczne').checked,stawy=$('stawy').checked
 const tryb=$('widok').selectedIndex,analiza=(kam||test()&&a)&&l&&['prezentacja','odliczanie','seria'].includes(s.etap)
 document.body.classList.toggle('mini',tryb===3)
 $('wzor').hidden=tryb===1&&!!analiza
 $('ekran').hidden=!analiza||tryb===0
 txt('zrodlo',kam?'KAMERA · LOKALNIE':test()?'DEMO · RUCH SYNTETYCZNY':i<0?'TRYB RĘCZNY':'POKAZ · BEZ KAMERY')
 if(analiza&&kam&&t-aktualne>450&&ostatnia>=0){
  p=null;slad=[];z=l(null,t);raport?.zmierz(t,z,'Brak nowych klatek',true);widokLab();gotowa=false;wskaz='Brak nowych klatek'
  if(s.etap!=='prezentacja'){przerwijPomiar('Brak nowych klatek');return}
 }
 if(analiza&&(!kam||video.currentTime-ostatnia>=(z?.sprawdz&&koszt<65?Math.min(.067,1/czestosc.hz):1/czestosc.hz))){
  let wynik
  if(kam){
   aktualne=t;ostatnia=video.currentTime
   try{
    const w=video.videoWidth,h=video.videoHeight,start=performance.now()
    const r=det.detectForVideo(video,t)
    koszt=performance.now()-start;czestosc.dodaj(koszt,t)
    p=punkty(r,w,h)
    probka.drawImage(video,0,0,16,12)
    const rgb=probka.getImageData(0,0,16,12).data
    let suma=0
    for(let k=0;k<rgb.length;k+=4)suma+=(rgb[k]+rgb[k+1]+rgb[k+2])/3
    wynik=kal(p,t,w,h,suma/192,r.landmarks.length,s.etap==='seria')
    gotowa=wynik.ok
    wskaz=wynik.tekst
    if(!gotowa&&s.etap!=='prezentacja'){
     // Tylko chwilowa niepewność punktów przy jednej sylwetce.
     // Brak osoby lub druga osoba kończy odczyt bez automatycznego wznowienia.
     z=l(null,t,wynik);raport?.zmierz(t,z,wynik.tekst,!wynik.pauza,straty());widokLab()
     if(!p||s.etap==='odliczanie'){przerwijPomiar(wynik.tekst);return}
     if(utrata===null)zdarzenie(wynik.tekst)
     utrata??=t
     z.opis=wynik.tekst;uwaga=wynik.tekst;p=null;slad=[]
     $('ekran').getContext('2d').clearRect(0,0,640,600)
     if(t-utrata>=2000)przerwijPomiar('Za długo bez wiarygodnych punktów')
     return
    }
    utrata=null
   }
   catch{przerwijPomiar('Błąd pomiaru');return}
  }else p=a
  z=l(p,t,wynik)
  raport?.zmierz(t,z,'',!z.pewnosc,straty());widokLab()
  if(kam&&p&&!z.pewnosc&&p.some(a=>a.y<0||a.y>video.videoHeight||a.x<0||a.x>video.videoWidth))z.opis='Odsuń się trochę od kamery'
  if(s.etap==='seria'){
   if(z.ile>(pomiar?.ile??0))zdarzenie('✓ '+z.ile+' ('+z.pewnosc+'%)')
   if(z.faza==='Powrót'&&pomiar?.faza!=='Powrót')zdarzenie('Osiągnięty próg B')
   if(!z.pewnosc&&pomiar?.pewnosc)zdarzenie(z.opis)
   ostatniRuch=ocena(z,t,p);uwaga=raport?.ostrzez?'Możesz zakończyć serię i poprawić wynik.':ostatniRuch.tekst
   if(kam&&!z.pewnosc&&z.opis.includes('stawów')){przerwijPomiar(z.opis);return}
   syntetyczne||=test();zmierzono=true;pomiar=z
   if(ruch(s.cwiczenie.nazwa).klasa==='A'&&!s.cel.sekundy&&z.ile>(s.licznik??0)&&s.pewnosc!==100&&z.ile<=200&&z.pewnosc>=65)wyslij({co:'licz',ile:z.ile,pew:z.pewnosc})
  }
  if(p&&z.pewnosc){
   slad.push(p[[25,13,15,25,29,15,15,15,25,23][i]])
   if(slad.length>24)slad.shift()
  }else slad=[]
 }
 // Pomiar pracuje niezależnie od odświeżania podglądu.
 if(kam&&['niski','lekki'].includes(czestosc.poziom)&&t-obrazOd<80)return
 obrazOd=t
 if(!$('wzor').hidden)rysuj($('wzor'),a,{trener:true,szkielet:stawy&&!analiza||stawy&&tryb===0,slad:kam?null:slad})
 if(!$('ekran').hidden)rysuj($('ekran'),p,{video:kam?video:null,ukryj,szkielet:stawy||ukryj||!kam,slad})
 const kat=i!==2&&i!==4
 if(diagnostyka()||!z?.pewnosc)txt('dane',analiza&&z?(z.pewnosc?z.faza+' · '+z.pewnosc+'%'+(stawy&&kat?' · '+cwiczenia[i][5]+' '+Math.round(z.v)+'°'+(i!==9?' · zakres '+Math.round(z.zakres)+'°':''):''):z.opis):s.cwiczenie?.nazwa&&i>=0?'Wzorzec · '+cwiczenia[i][1]:cwiczenia[i]?.[0]??'Brak wzorca')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){wyczysc();blokada=kam;zamknij();window.speechSynthesis?.cancel()}})
let otwarte=false,klatkaId,odczytId
function otworzWidok(){
 if(otwarte)return
 otwarte=true
 wyslij();odczytId=setInterval(()=>wyslij(),350);klatkaId=requestAnimationFrame(klatka)
}
window.addEventListener('pagehide',()=>{
 otwarte=false
 clearInterval(odczytId);cancelAnimationFrame(klatkaId)
 wyczysc();zamknij();window.speechSynthesis?.cancel()
})
window.addEventListener('pageshow',otworzWidok)
otworzWidok()
