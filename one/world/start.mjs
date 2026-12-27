import {laboratorium} from './laboratorium.mjs'
import {swiezy,wazny} from './fitness.mjs'
let labRM,lukaRM=false
import {zawody} from './stadion.mjs'
import {komentarzWorld} from './lokalne.mjs'
import {szlaki,proba,komunikat as ocena} from './trasy.mjs'
import {miejsca} from './zycie.mjs'
import {dzwieki} from './audio-world.mjs'
import {kadr,regulator,gra,naped,ruch,petlaKlatek,sladKlatek,czasKlatki} from './gra.mjs'
const $=id=>document.getElementById(id)
const fx=dzwieki($)
const canvas=document.querySelector('canvas')
let swiat,g=gra(),ujecie=0,biegnie=false,ostatni=0,klatki=0,od=0
let komunikat='',gest='',waznyDo=0,ostatniaProba=0
let brakObrazu=false
const adapter=ruch()
const wyniki=new Map(),best=new Map(),rekordy=new Map()
// Liczby po polsku: przecinek, a nie kropka.
const pl=(n,miejsc=1)=>n.toFixed(miejsc).replace('.',',')
let odcinki=[],pilot,blok
let przebieg,poprzedni,klucz,plan=''
const wariant=()=>['szlak','tryb','naped'].map(id=>$(id).value).join('/')+'/'+$('bez').checked
function celSesji(){
  const czas=wyniki.get(wariant())?.[160]
  const rekord=rekordy.get(wariant())
  $('splity').hidden=!rekord
  napis('splity',rekord?'Rekordy co 200 m · '+rekord.map(s=>pl(s,2)+' s').join(' / '):'')
  napis('wczoraj',(czas?'Duch poprzedniej pętli · '+pl(czas,2)+' s':'Duch pojawi się po ukończeniu pętli w tej sesji.')+(best.has(wariant())?' · Rekord '+pl(best.get(wariant()),2)+' s':'')+(plan?' · '+plan:''))
}
window.addEventListener('message',e=>{
  if(parent===window||e.source!==parent||e.origin!==location.origin||e.data?.typ!=='planWorld')return
  odcinki=e.data.odcinki??[]
  $('planPF').disabled=!odcinki.length||!swiat||arenaOd!==null
  $('planPF').title=odcinki.length?'Uruchom odcinki z One':'Brak odcinków na dziś'
  $('format').querySelector('[value=plan]').disabled=!odcinki.length
  $('dopasuj').hidden=!odcinki.length||$('format').value!=='plan'
  plan=String(e.data.plan).slice(0,100)
  celSesji()
})
// Ustawienia Wiesława z One: bez żartów i krócej. Własny wybór w tym oknie ma pierwszeństwo.
let archiwumStadionu
window.addEventListener('message',e=>{
  if(parent!==window&&e.origin===location.origin&&e.source===parent&&e.data?.typ==='atlas')archiwumStadionu=e.data.stan
})
let zarty=true
function zastosujGlos(w){
  if(!w||$('czestosc').dataset.wybrane)return
  if(!['0','20','60','120','-1'].includes(w.odstep)||!['Przy trasie','Obok','Wyłącz'].includes(w.portret))return
  $('czestosc').value=w.odstep
  $('trener3').value=w.portret
  $('czestosc').dataset.wybrane='tak'
  if(swiat)widok()
}
if(parent===window)try{zastosujGlos(JSON.parse(localStorage.getItem('world.glos.v1')))}catch{}
function zapamietajGlos(){
  const w={odstep:$('czestosc').value,portret:$('trener3').value}
  $('czestosc').dataset.wybrane='tak'
  if(parent===window){try{localStorage.setItem('world.glos.v1',JSON.stringify(w))}catch{}}
  else wyslij('glosWorld',w)
}
$('trener3').addEventListener('change',zapamietajGlos)
window.addEventListener('message',e=>{
  if(parent===window||e.source!==parent||e.origin!==location.origin||e.data?.typ!=='wieslawWorld')return
  zastosujGlos(e.data.glos)
  zarty=e.data.zarty!==false
  if(e.data.krotko===true&&!$('czestosc').dataset.wybrane){$('czestosc').value='60';if(swiat)widok()}
})
if(parent!==window)parent.postMessage({typ:'gotowyWorld'},location.origin)
let sterownik=regulator('przygoda')
const trzymane=new Set()
// Jedno krótkie dotknięcie „Bieg” albo klawisz B: bieg bez trzymania. Pauza go nie wyłącza, nowa próba zaczyna od zera.
let samo=false,nacisk=0
function biegSam(v){
  samo=v
  const b=przycisk('bieg')
  b.setAttribute('aria-pressed',String(v))
  b.textContent=(g.s.tryb==='rower'?'Pedałuj':'Bieg')+(v?' · sam':'')
}
function nastaw(v){
  sterownik.ustaw(v)
  $('nastawa').max=sterownik.max
  $('nastawa').value=sterownik.cel
  napis('cel',pl(sterownik.cel)+' km/h')
  $('minus').disabled=sterownik.cel<=1
  $('plus').disabled=sterownik.cel>=sterownik.max
}
function zatrzymaj(){
  trzymane.clear()
  biegnie=false
  sterownik.reset()
  napis('kmh','0,0')
}
const petla=petlaKlatek(klatka)
let pomiar,slad
function resetPomiaru(){
  slad=sladKlatek()
  pomiar={klatki:0,pominiete:0,ponad150:0,maxRaf:0,maxKrok:0,seria:0,maxSeria:0,ostatnia:null}
}
resetPomiaru()
function zapiszPomiar(){
  const {ostatnia,...wynik}=pomiar
  if(swiat)canvas.dataset.scena=JSON.stringify(swiat.info())
  canvas.dataset.pomiar=JSON.stringify({...wynik,wzorzec:slad.wzorzec(),slad:slad.odczyt()})
}
// Tylko ostatnia ukończona klatka. Czas wywołania renderera nie mierzy czasu pracy GPU.
let logikaMs=0,renderMs=0
function napis(id,tekst){
  const pole=$(id)
  if(pole.textContent!==tekst)pole.textContent=tekst
}
function opisPauzy(typ,ms=0){
  canvas.dataset.logikaMs=logikaMs.toFixed(2)
  canvas.dataset.renderMs=renderMs.toFixed(2)
  zapiszPomiar()
  if(!typ)$('alarm').hidden=true
  canvas.dataset.pauza=typ
  canvas.dataset.opoznienie=String(Math.round(ms))
  $('swiatlo').disabled=g.s.stan==='pauza'
  $('oszczedny').hidden=brakObrazu||g.s.stan!=='pauza'||['Potato','Low','UHD605'].includes($('grafika').value)
}
const przycisk=a=>document.querySelector('[data-akcja="'+a+'"]')
// World wypowiada wyłącznie bieżące komunikaty gry, przy użyciu lokalnego polskiego głosu.
const syn=window.speechSynthesis
let glos,wypowiedz
function glosy(){
  glos=syn?.getVoices().find(v=>v.localService&&/^pl(-|$)/i.test(v.lang))
  $('lekt').disabled=!glos
  if(!glos)$('lekt').checked=false
  napis('stanGlosu',glos?'Napisy · głos lokalny dostępny':'Napisy · brak polskiego głosu lokalnego')
}
glosy()
syn?.addEventListener('voiceschanged',glosy)
function cisza(){
  if(!wypowiedz)return
  wypowiedz=null
  syn.cancel()
  if(swiat)swiat.opcje.usta=0
}
$('lekt').onchange=cisza
function powiedz(tekst){
  if(!$('lekt').checked||!glos)return
  const w=wypowiedz=new SpeechSynthesisUtterance(tekst)
  w.volume=+$('glosAt').value/100
  w.voice=glos
  w.lang=glos.lang
  w.onboundary=e=>{
    if(w!==wypowiedz)return
    const c=tekst.slice(e.charIndex).match(/[aeiouyóąę]/i)?.[0]
    swiat.opcje.usta=!c?0:/[ouó]/i.test(c)?3:/[aą]/i.test(c)?4:2
  }
  w.onend=w.onerror=()=>{
    if(w!==wypowiedz)return
    wypowiedz=null
    swiat.opcje.usta=0
  }
  syn.speak(w)
}
$('ciszaAt').onchange=()=>{
  if($('ciszaAt').checked){cisza();fx.ciszej()}
  if(swiat)widok()
}
const milczy=()=>$('ciszaAt').checked||+$('czestosc').value<0||$('trener3').value==='Wyłącz'
let rekord=false,odkrycia=new Set(),spotkania=new Set(),przekroczenie=0
function spotkanie(){
  const s=g.s,id=canvas.dataset.trasa
  if(s.stan!=='gra')return
  const raz=(k,t,poza='skupienie')=>{
    if(spotkania.has(k))return
    if(mow(t,poza))spotkania.add(k)
  }
  if(s.m>=42&&!odkrycia.has(id)){
    odkrycia.add(id)
    if(!pilot)raz('punkt',miejsca[id]+'.','macha')
  }
  const limit=$('limitTempa').valueAsNumber
  przekroczenie=limit>=1&&limit<=45&&s.v*3.6>limit*1.03?przekroczenie||s.t:0
  if(przekroczenie&&s.t-przekroczenie>=3)
    raz('limit',id==='iten'&&zarty?'Powyżej limitu. Spokojnie, Kenijczyków gonimy w przyszłym tygodniu.':'Powyżej ustawionego limitu. Wróć do swojego rytmu.','zegarek')
  if(pilot)return
  if(s.m>685&&wyprawa.droga.length===wyprawa.n)raz('finisz','Ostatnia prosta. Utrzymaj swój rytm.','macha')
  if(!spotkania.has('gora')&&s.m>70&&s.m<650&&swiat.szlak(s.m+30).y-swiat.szlak(s.m).y>.86)raz('gora',s.tryb==='rower'?'Przed nami podjazd. Utrzymaj rytm.':'Za chwilę pod górę. Krótszy krok, równy rytm.')
}
$('szczegolna').onchange=e=>{
  if(e.target.value==='dzien'){
    // Lokalna propozycja, bez zdarzenia na serwerze i bez nowych nagród.
    const d=new Date()
    const i=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)%6
    wybierzDroge([i])
    $('format').value='wyzwanie'
    $('format').dispatchEvent(new Event('change'))
    $('pora').value=['zlota','wschod','dzien','wieczor','noc','noc'][i]
    $('pora').onchange()
    if(i===5){$('wariantA').value='Finał';widok()}
    napis('kronika','Widok dnia · '+miejsca[szlaki[i].id]+' · zbierz 12 obręczy i ukończ 800 m.')
  }else if(e.target.value)wybierzDroge(Array.from(e.target.value,x=>Number(x)-1))
  e.target.value=''
}
function relacja(zdarzenie){
  const metry=(wyprawa.droga.length-1)*800+g.s.m
  const slowa=komentarzWorld({zdarzenie,metry,sekundy:wyprawa.t+g.s.t})
  const sport=$('stylC').value==='sport'
  const dalej=wyprawa.n*800-metry
  return (slowa??'')+(zdarzenie==='postep'&&wyprawa.format==='zawody'?' Do mety '+Math.round(dalej)+' m.':'')+
    (sport&&zdarzenie==='postep'?' Brawo! Następna brama czeka.':'')
}
let komunikatOd=-Infinity,ostatniaV=0,tempoOd=0,zapowiedz=-1
function live(typ){
  if(milczy())return
  const detail=Object.freeze({typ,rola:$('stylC').value,etap:blok,metry:Math.floor((wyprawa.droga.length-1)*800+g.s.m),sekundy:Math.floor(wyprawa.t+g.s.t)})
  window.dispatchEvent(new CustomEvent('czeslaw:world',{detail}))
}
$('czestosc').onchange=()=>{
  zapamietajGlos()
  cisza()
  widok()
}
// Odstęp i wyłącznik dotyczą komentarzy. Powód przerwy i stan obrazu stoją na ekranie zawsze, a głos milczy, gdy człowiek go wyłączył.
function mow(t,stan='skupienie',wazne=false){
  const teraz=performance.now(),odstep=+$('czestosc').value
  if(wazne){napis('alarm',t);$('alarm').hidden=false;cisza()}
  if(milczy()||!wazne&&teraz-komunikatOd<Math.max(3,odstep)*1000)return false
  komunikatOd=teraz
  cisza()
  $('tekst').textContent=wazne?'':t
  swiat.opcje.stan=wazne?'spoczynek':({brawo:'gratulacje',witaj:'powitanie',liczy:'wyjasnianie',macha:'motywowanie',zegarek:'namysl'})[stan]??'mowienie'
  $('trener').dataset.stan=swiat.opcje.stan
  if(!document.hidden&&odstep>=0)powiedz(t)
  return true
}
function opisStartu(){
 const dystans=Number($('etapy').value)*800
 const nap=$('naped').value==='symulator'?'Symulacja':$('naped').selectedOptions[0].textContent
 napis('opisPF',nap+' · '+dystans+' m'+($('format').value==='trening'?'':' · '+$('format').selectedOptions[0].textContent))
}
function ustaw(pomin=false){
  labRM?.ustaw()
  $('info').hidden=false
  celSesji()
  atlas()
  const rower=$('tryb').value==='rower'
  const inter=$('format').value==='interwaly'
  for(const [id,tak] of [['rowerPF',rower],['biegPF',!rower&&!inter],['interPF',inter]])$(id).setAttribute('aria-pressed',String(tak))
  const sym=$('naped').options[1]
  sym.textContent=rower?'Trenażer • sym.':'Bieżnia • sym.'
  $('naped').options[2].disabled=rower
  if(rower&&$('naped').value==='ruch')$('naped').value='symulator'
  opisStartu()
  $('skoki').hidden=$('tryb').value!=='przygoda'
  $('kadencja').max=rower?120:190
  $('kadencja').value=rower?80:150
  g=gra($('tryb').value,$('bez').checked)
  ujecie++
  sterownik=regulator(g.s.tryb)
  nastaw(sterownik.cel)
  $('info').textContent=$('naped').value==='klawisze'?
    'Trzymaj W lub ↑, puść, by zwolnić. Dotknij „Bieg” albo naciśnij B, a pobiegniesz bez trzymania. + / − zmienia cel do '+sterownik.max+' km/h. ← → zmieniają tor. Spacja to skok, ↓ to przysiad.':
    'Symulacja bez sprzętu. Suwak reguluje rytm. Strzałki zmieniają tor. Esc kończy grę.'
  if($('naped').value==='studio')napis('info','Stanowisko • tylko odczyt. W razie braku sygnału gra się zatrzyma. Bez zapisu śladu.')
  if(rower||$('tryb').value==='dzieci'||$('bez').checked)$('info').textContent=$('info').textContent.split('Spacja')[0]+' Gra bez skoków.'
  if(canvas.dataset.obraz==='procesor'){
    $('grafika').value=canvas.dataset.profil
    $('info').textContent+=' Renderowanie CPU · maksymalnie Low.'
  }
  wyswietl()
  if(pomin!==true)rysuj(0)
}
// Jedna pogoda dla obu paneli i dla sceny. Wspólne cząstki obsługuje jezioro.mjs.
const POGODY={sucho:'Pogodnie',mgla:'Mgła',deszcz:'Deszcz',snieg:'Śnieg',kurz:'Kurz',liscie:'Liście'}
function widok(){
  const o=swiat.opcje
  o.auto=$('autoJakosc').checked
  o.kamera=$('kamera').value
  o.pogoda=POGODY[document.body.dataset.meteo]??'Pogodnie'
  o.stabilna=$('stabilna').checked
  o.trener=$('trener3').value
  document.body.dataset.uklad=$('uklad').value
  o.sezon=$('sezon').value
  o.arena=$('wariantA').value
  o.cisza=milczy()
  if(o.cisza){cisza();napis('tekst','')}
  document.body.classList.toggle('cisza',o.cisza)
  $('grafika3').value=$('grafika').value
  $('pogoda3').value=$('pogoda').value
  const p=Array.from({length:161},(_,i)=>swiat.szlak(i*5))
  $('petla').setAttribute('d','M'+p.map(v=>[56+v.x*.34,56+v.z*.34]).join('L')+'Z')
  $('profilH').setAttribute('d','M0 36L'+p.map((v,i)=>[i*170/160,34-v.y*3]).join('L')+'L170 36')
}
function rysuj(dt){
  if(swiat?.opcje.at)return
  if(brakObrazu)return
  fx.aktualizuj(g.s,canvas.dataset.trasa)
  swiat.rysuj(kadr(g,$('stroj').value,ujecie),dt)
  napis('skala',canvas.dataset.skala==='100'?'':' · obraz '+canvas.dataset.skala+'%')
  if(dt===0)canvas.dataset.scena=JSON.stringify(swiat.info())
}
function wyswietl(){
  const s=g.s
  const metry=Math.floor(s.m)
  const v=swiat.szlak(metry)
  $('pozycja').setAttribute('cx',56+v.x*.34)
  $('pozycja').setAttribute('cy',56+v.z*.34)
  $('pozycjaH').setAttribute('d','M'+metry*170/800+' 0v36')
  const stok=(swiat.szlak(metry+1).y-swiat.szlak(metry-1).y)*50
  napis('etap','Etap '+Math.min(4,1+Math.floor(metry/200))+'/4 · '+pl(stok)+'%')
  napis('brakuje',(800-metry)+(wyprawa&&wyprawa.droga.length<wyprawa.n?' m do bramy':' m do mety'))
  const przed=wyprawa&&document.body.classList.contains('gra')?(wyprawa.droga.length-1)*800:0
  napis('metry',(przed+metry)+' m')
  const calosc=s.t+(przed?wyprawa.t:0)
  napis('czas',[Math.floor(calosc/60),Math.floor(calosc%60)].map(n=>String(n).padStart(2,'0')).join(':'))
  napis('punkty',String(s.wynik))
  const tempo=Math.round(1000/s.v)
  napis('tempo',s.v>.2&&s.tryb!=='rower'?Math.floor(tempo/60)+':'+String(tempo%60).padStart(2,'0')+' /km':'')
  const postep=document.querySelector('progress')
  const dl=przed||document.body.classList.contains('gra')?wyprawa.n*800:800
  if(postep.max!==dl)postep.max=dl
  if(postep.value!==metry+przed)postep.value=metry+przed
}
import {program,trasa,prowadz,mapa,wysokosc,kierunki,dystanse,poprawny} from './atlas.mjs'
let napedAreny='symulator',trybAreny='trening',powrotAreny=0
let wyprawa,zapisana,cykl=-1,arenaOd=null,ostatnieM=-1,pakiet=null,ostatnieT=-1,odczytMS
window.addEventListener('message',e=>{
  if(parent===window||e.source!==parent||e.origin!==location.origin)return
  const w=e.data
  if(w?.typ==='toryWorld'){
    swiat?.arena(w)
    const i=w.tor.findIndex(t=>t.nr===w.moj)
    napis('grupaWorld',i<0?'':('Arena · tor '+w.moj+' · '+(i+1)+'/'+w.tor.length+
      (w.format==='sztafeta'?' · sztafeta':'')+(w.tor[i].czas?' · '+pl(w.tor[i].czas/1000,2)+' s':'')))
    return
  }
  if(w?.typ==='arena'){
    arenaOd=performance.now()+w.za
    for(const id of ['sportPF','skrotyPF','trasaPF'])$(id).hidden=true
    const startAreny=arenaOd
    for(const n of [3,2,1])if(w.za>=n*1000)setTimeout(()=>{
      if(arenaOd===startAreny&&g.s.stan!=='gra'&&!document.hidden&&startAreny>performance.now()&&!milczy())
        napis('tekst','Start za '+n+'…')
    },w.za-n*1000)
    powrotAreny=w.metry??0
    trybAreny=w.format==='rower'?'rower':'trening'
    $('tryb').value=trybAreny
    napedAreny=w.sensor?'studio':'symulator'
    if(w.sensor&&!$('naped').querySelector('[value=studio]'))$('naped').add(new Option('Stanowisko • odczyt','studio'))
    $('naped').value=napedAreny
    if(swiat)ustaw()
    for(const id of ['tryb','naped','szlak','etapy'])$(id).disabled=true
    $('atlas').hidden=true
  }
  if(w?.typ==='odczyt')przyjmij(arenaOd===null?w:{...w,okresMs:undefined})
})
const terazRM=()=>performance.timeOrigin+performance.now()
function przyjmij(w){
  if(!w||!['kinect','bieznia','rower'].includes(w.sensor)||!swiezy(w,terazRM())||w.t<=(pakiet?.t??-1))return
  if(g.s.stan==='gra'&&$('naped').value==='studio'&&pakiet&&!wazny(pakiet,terazRM()))
    lukaRM=true
  pakiet=w
  if(w.stan==='rozlaczony'){
    if(g.s.stan==='gra'&&$('naped').value==='studio')pauza('Rozłączono źródło. Połącz ponownie i wznów.','sygnal')
    return
  }
  if(!$('naped').querySelector('[value=studio]'))$('naped').add(new Option('Stanowisko • odczyt','studio'))
}
function sprzet(){
  const p=pakiet,teraz=terazRM()
  if(lukaRM||!wazny(p,teraz)||(p.sensor==='rower')!==(g.s.tryb==='rower'))return NaN
  if(ostatnieT!==p.t){
    ostatnieT=p.t
    if(p.sensor==='kinect'){
      const w=adapter.odczyt({...p.gest,t:p.t},teraz)
      if(w.gest)g.akcja(w.gest)
      odczytMS=w.stan==='utrata'?NaN:w.ms
    }else odczytMS=p.ms
  }
  return odczytMS
}
function wyslij(typ,dane){
  if(parent!==window)parent.postMessage({typ,...dane},location.origin)
}
function atlas(){
  const i=$('szlak').selectedIndex
  const n=+$('etapy').value,droga=wybrana(),wlasna=trasa(droga)&&droga.length===n&&droga[0]===i
  $('mapa').innerHTML=mapa(i,n,wlasna?droga:undefined)
  const h=Array.from({length:81},(_,k)=>wysokosc(i,k*10))
  const suma=h.slice(1).reduce((a,v,j)=>a+Math.max(0,v-h[j]),0)
  napis('profil','Pierwszy sektor: 800 m, podejścia '+pl(suma)+' m. '+(wlasna?'Twoja trasa: '+droga.map(j=>j+1).join(' → ')+'.':'Pomarańczowa linia to sugerowana droga, a wybór należy do Ciebie na bramach.'))
}
function pogoda(){
  const nr=Math.floor(((wyprawa?.t||0)+g.s.t)/90)
  if(nr===cykl)return
  cykl=nr
  const auto=$('pogoda').value==='cykl'
  document.body.dataset.meteo=auto?['sucho','mgla','deszcz','sucho'][nr%4]:$('pogoda').value
  swiat.opcje.pogoda=POGODY[document.body.dataset.meteo]
  $('pogoda3').value=$('pogoda').value
  if(auto)$('pora').value=['wschod','dzien','wieczor','dzien'][nr%4]
  swiat.pora($('pora').value,false)
  napis('swiatlo',$('pora').selectedOptions[0].textContent)
}
function zachowaj(z){
  zapisana=z
  $('wznow').hidden=!z
  wyslij('etap',{z})
}
let kierunek=null
const wybrana=()=>Array.from($('marszruta').value,c=>Number(c)-1)
function wybierzDroge(d){
  if(!trasa(d))return napis('kronika','Kolejne sektory muszą sąsiadować na mapie, na przykład 12321.')
  $('marszruta').value=d.map(i=>i+1).join('')
  $('szlak').selectedIndex=d[0]
  $('szlak').onchange()
  if(![...$('etapy').options].some(o=>+o.value===d.length))$('etapy').add(new Option(d.length+' × 800 m',d.length))
  $('etapy').value=d.length
  atlas()
  napis('kronika','Etapów: '+d.length+', różnych sektorów: '+new Set(d).size+'.')
}
// Dla odcinków czasowych dystans jest szacunkiem. Nie zmieniaj planu One.
$('format').addEventListener('change',()=>{
  $('dopasuj').hidden=!odcinki.length||$('format').value!=='plan'
})
$('dopasuj').onclick=()=>{
  const predkosc=$('tryb').value==='rower'?8:3
  const metry=odcinki.reduce((s,w)=>{
    const n=w.powtorzenia??1
    return s+n*(w.metry??w.sekundy*predkosc)+(n-1)*((w.przerwa||0)+(w.truchtSek||0)*predkosc)
  },0)
  const n=Math.max(1,Math.min(50,Math.ceil(metry/800)))
  wybierzDroge(Array.from({length:n},(_,i)=>($('szlak').selectedIndex+i)%6))
  napis('info','Trasa '+n*800+' m, tyle mniej więcej zajmie plan. Odcinki na czas liczę po '+predkosc+' m/s.'+
    (metry>40000?' Dłuższej niż 40 km nie ma, więc końcówka planu może się nie zmieścić.':''))
}
// Ostatni wybór wygrywa: inny sektor albo inna długość wyprawy unieważnia wpisaną trasę, zamiast blokować start.
function bezWlasnejTrasy(){
  $('marszruta').value=''
  atlas()
}
// Naciśnięcie nie zabiera polu kursora. Inaczej opis trasy skracałby się przed puszczeniem palca, przycisk uciekał spod niego i pierwsze dotknięcie przepadało.
$('dodaj').onmousedown=e=>e.preventDefault()
$('dodaj').onclick=()=>{
  const droga=wybrana()
  wybierzDroge(droga)
  if(trasa(droga))wyslij('ulubione',{droga})
}
$('marszruta').onchange=()=>wybierzDroge(wybrana())
function drogowskaz(){
  const i=wyprawa.droga.at(-1),nr=wyprawa.droga.length
  const miejscowosci=[
    ['Świetlik','Most Północny','Leśne Pole','Zatoka'],
    ['Iten','Akacje','Droga czerwona','Płaskowyż'],
    ['Grań Orła','Polana','Przełęcz','Skalny Próg'],
    ['Przystań','Latarnia','Wydmy','Biała Zatoka'],
    ['Bulwary','Rynek','Śródmieście','Port'],
    ['Stadion','Prosta','Wiraż','Trybuny']
  ]
  napis('okolica',miejscowosci[i][Math.min(3,Math.floor(g.s.m/200))]+' · '+nr+'/'+wyprawa.n)
  const wyb=$('rozwidlenie')
  if(nr>=wyprawa.n||g.s.m<600||wyprawa.naped==='studio')return
  if(!wyb.hidden)return
  wyb.hidden=false
  wyb.textContent='Za bramą '
  for(const [j,n] of kierunki(i).entries()){
    const b=document.createElement('button')
    b.textContent=(j?'← ':'→ ')+szlaki[n].nazwa.split(' ·')[0]
    if(n===wyprawa.droga.at(-2))b.textContent+=' · zawróć'
    if(n===wyprawa.cel?.[nr])kierunek=n
    b.setAttribute('aria-pressed',String(n===kierunek))
    b.onclick=()=>{
      if(g.s.stan!=='gra')return
      kierunek=kierunek===n?null:n
      if(kierunek!==null)swiat.przygotuj(szlaki[n].id)
      for(const x of wyb.children)x.setAttribute('aria-pressed',String(x===b&&kierunek!==null))
    }
    wyb.append(b)
  }
  live('rozwidlenie')
  swiat.przygotuj(szlaki[kierunek??kierunki(i)[0]].id)
  mow('Rozwidlenie za dwieście metrów. Wskaż kolejny odcinek albo zatrzymaj się na bramie.')
}

function przejdz(z,i,poprzednie){
  const ciaglosc=kierunek!==null&&!z.punkt
  const klawisze=poprzednie??[],cel=sterownik.cel,sam=samo
  const czas=performance.now(),kadencja=$('kadencja').value
  for(const k of ['tryb','naped','format'])$(k).value=z[k]
  $('bez').checked=z.bez
  if(![...$('etapy').options].some(o=>+o.value===z.n))$('etapy').add(new Option(z.n+' × 800 m',z.n))
  $('etapy').value=z.n
  $('szlak').selectedIndex=i
  $('szlak').onchange(true)
  if(kierunek!==null)$('kadencja').value=kadencja
  start({...z,droga:[...z.droga,i]})
  if(ciaglosc){
    nastaw(cel)
    for(const k of klawisze)trzymane.add(k)
    // Bieg bez trzymania przechodzi przez bramę tak samo jak trzymany klawisz.
    if(sam&&!przycisk('bieg').hidden)biegSam(true)
  }
  const ms=performance.now()-czas
  if(ms>500)pauza('Wczytano trasę. Wznów, gdy będziesz gotowy.','klatka',ms)
}
function brama(z){
  const box=$('wezel')
  box.hidden=false
  box.replaceChildren()
  box.textContent='Za Tobą '+pl(z.droga.length*.8)+' z '+pl(z.n*.8)+' km · wybierz kierunek '
  for(const i of kierunki(z.droga.at(-1))){
    const b=document.createElement('button')
    b.textContent=szlaki[i].nazwa
    b.onclick=()=>przejdz(z,i)
    box.append(b)
  }
  $('menu').scrollTop=0
}
window.addEventListener('message',e=>{
  if(parent===window||e.source!==parent||e.origin!==location.origin||e.data?.typ!=='atlas')return
  for(const r of e.data.stan.duchy??[]){
    wyniki.set(r.szlak,JSON.parse(r.slad));best.set(r.szlak,r.czas)
    if(r.odcinki)rekordy.set(r.szlak,r.odcinki)
  }
  celSesji()
  const {ulubione=[],odwiedzone=[]}=e.data.stan
  $('trasy').replaceChildren()
  for(const d of ulubione){
    for(const usun of [false,true]){
      const b=document.createElement('button')
      b.textContent=usun?'Usuń':d.map(i=>i+1).join(' → ')
      if(usun)b.setAttribute('aria-label','Usuń trasę '+d.map(i=>i+1).join(' → '))
      b.onclick=()=>usun?wyslij('ulubione',{droga:d,usun}):wybierzDroge(d)
      $('trasy').append(b)
    }
  }
  napis('kronika','Odkryte sektory: '+odwiedzone.length+' z 6'+(odwiedzone.length?' · '+odwiedzone.map(i=>szlaki[i].nazwa.split(' ·')[0]).join(', '):''))
  const z=e.data.stan.etap
  zapisana=poprawny(z)&&(z.punkt||z.droga.length<z.n)?z:null
  $('wznow').hidden=!zapisana
})

function start(z=null){
  if(arenaOd===null&&!z&&$('naped').value==='studio'&&!wazny(pakiet,terazRM())){
    $('info').hidden=false;napis('info','Połącz źródło i sprawdź sygnał.');return
  }
  $('info').hidden=false
  if(arenaOd!==null){
    if(performance.now()<arenaOd){napis('info','Do startu '+Math.ceil((arenaOd-performance.now())/1000)+' s');return}
    if(z||$('szlak').value!=='polska'||$('tryb').value!==trybAreny||$('naped').value!==napedAreny||$('etapy').value!=='1'){
      napis('info','Arena · wybierz Polskę, 800 m, swobodny bieg i symulator.');return
    }
  }
  wyprawa=z??{n:+$('etapy').value,droga:[$('szlak').selectedIndex],tryb:$('tryb').value,naped:$('naped').value,format:$('format').value,bez:$('bez').checked,t:0}
  if(!z&&$('marszruta').value&&arenaOd===null){
    const d=wybrana()
    if(!trasa(d)||d.length!==wyprawa.n||d[0]!==wyprawa.droga[0]){napis('info','Popraw lub wyczyść własną trasę w mapie.');return}
    wyprawa.cel=d
  }
  $('wezel').hidden=true
  $('rozwidlenie').hidden=true
  kierunek=null
  cykl=-1
  if(wyprawa.format==='moc'&&wyprawa.tryb!=='rower'){napis('info','Wybierz rower do treningu mocy.');return}
  const lista=program(wyprawa.format,odcinki)
  try{
    if(lista&&!lista.length)throw Error()
    pilot=lista?prowadz(lista,wyprawa.kursor):null
  }catch{napis('info','Plan zmieniony lub niedostępny. Wybierz nową sesję.');return}
  blok=null
  if(!z)$('strefa').value=''
  if(wyprawa.format!=='plan'||wyprawa.naped==='studio')wyslij('krokWorld',{nr:-1})
  klucz=wariant()
  document.querySelector('progress').setAttribute('aria-label','Trasa '+wyprawa.n*800+' m')
  poprzedni=wyniki.get(klucz)
  przebieg=proba(poprzedni)
  napis('roznica','')
  napis('potem','')
  napis('okolica','')
  g=gra($('tryb').value,$('bez').checked)
  ujecie++
  pogoda()
  g.akcja('start')
  if(arenaOd!==null){g.s.m=powrotAreny;ostatnieM=powrotAreny}
  if(z?.punkt){g.s.m=z.punkt.m;g.s.t=z.punkt.t}
  resetPomiaru()
  logikaMs=renderMs=0
  opisPauzy('')
  klatki=od=0
  $('fps').textContent=''
  odczytMS=NaN
  lukaRM=false
  ostatnieT=-1
  adapter.reset()
  gest=''
  zatrzymaj()
  ostatni=0
  if(!$('ustawienia').hidden)$('obraz').click()
  $('metaPF').hidden=true
  $('menu').hidden=true
  labRM?.start()
  napis('swiatlo',$('pora').selectedOptions[0].textContent)
  document.body.classList.add('gra')
  for(const id of ['pauza','stop','hud'])$(id).hidden=false
  $('pauza').textContent='Pauza'
  const jazda=g.s.tryb==='rower'
  przycisk('skok').hidden=jazda||g.s.tryb==='dzieci'||$('bez').checked
  przycisk('przysiad').hidden=jazda
  przycisk('bieg').hidden=$('naped').value!=='klawisze'
  biegSam(false)
  $('regulator').hidden=przycisk('bieg').hidden
  $('suwak').hidden=!przycisk('bieg').hidden||$('naped').value==='studio'
  $('puls').hidden=wyprawa.naped!=='symulator'||!(wyprawa.format==='plan'||lista?.some(x=>x.strefa))
  $('kartka').hidden=true
  $('alarm').hidden=true
  if(!z||z.punkt)odkrycia=new Set(wyprawa.droga.slice(0,-1).map(i=>szlaki[i].id))
  spotkania.clear()
  przekroczenie=0
  rekord=false
  swiat.opcje.odcinek=wyprawa.droga.length-1
  komunikatOd=-Infinity
  ostatniaV=tempoOd=0
  zapowiedz=-1
  live(z?'wznowienie':'start')
  mow(pilot?plan||'Zacznijmy od rozgrzewki.':relacja('start')+' '+($('format').value==='wyzwanie'?'Zbierz dwanaście obręczy i dotrzyj do mety.':$('format').value==='zawody'?'Zaczynamy próbę na czas. Pilnuj własnego rytmu.':plan||'Najpierw spokojnie. Zbieraj obręcze i mijaj bramki.'),'witaj')
  $('start').blur()
  napis('liczby',$('naped').value==='klawisze'?'Gra · klawiatura':'Symulacja')
  petla.start()
  rysuj(0)
  $('dalej').textContent='Ruszamy!'
  wyswietl()
}
let nrZapisu=0
window.addEventListener('message',e=>{
 if(parent===window||e.source!==parent||e.origin!==location.origin)return
 const d=e.data
 if(d?.typ!=='stanWynikuWorld'||d.nr!==nrZapisu)return
 napis('statusPF',d.stan==='ok'?'Zapisano w historii World w One.':d.stan==='brak'?'Bez potwierdzenia. Sprawdź profil w One.':'Brak połączenia. Ponawiam zapis. Zostań na ekranie.')
 $('onePF').disabled=d.stan==='czeka'
})
function koniec(){
  if(!document.body.classList.contains('gra'))return
  const przedStop=[...trzymane]
  petla.stop()
  zapiszPomiar()
  $('alarm').hidden=true
  fx.ciszej()
  const dotyczy=arenaOd===null&&!wyprawa.punkt&&g.s.m>=1&&parent!==window
  if(dotyczy)nrZapisu++
  g.akcja('stop')
  $('oszczedny').hidden=true
  zatrzymaj()
  odczytMS=NaN
  adapter.reset()
  document.body.classList.remove('gra')
  for(const id of ['pauza','stop','hud'])$(id).hidden=true
  $('menu').hidden=false
  labRM?.koniec()
  $('menu').scrollTop=0
  $('fps').textContent=''
  $('info').textContent='Twój wynik w grze · '+$('metry').textContent+' · '+$('czas').textContent+' · '+g.s.wynik+' pkt · obręcze '+g.s.monety+' · bramki '+g.s.bramy
  // Plan może zakończyć się wcześniej niż sektor o długości 800 m.
  if(!pilot||g.s.m>=800)$('info').textContent+=' · '+ocena($('format').value,g.s,poprzedni)
  if(pilot)$('info').textContent+=' · '+pilot.raport()
  const zapis=arenaOd===null&&przebieg.meta()
  if(zapis){
    live('odcinek')
    if(!wyprawa.punkt&&best.has(klucz)&&zapis[160]<best.get(klucz)){rekord=true;live('rekord')}
    if(wyprawa.droga.length===wyprawa.n)live('meta')
    if(!wyprawa.punkt)wyniki.set(klucz,zapis)
    if(!wyprawa.punkt&&wyprawa.naped!=='studio')wyslij('duch',{klucz,slad:zapis})
    const z={...wyprawa,punkt:undefined,kursor:pilot?.stan(),t:wyprawa.t+g.s.t}
    if(z.droga.length<z.n){
      if(wyprawa.naped!=='studio')zachowaj(z)
      if(kierunek!==null&&!document.hidden&&!brakObrazu){
        przejdz(z,kierunek,przedStop)
        return
      }
      brama(z)
    }else if(z.n>1||wyprawa.punkt||zapisana?.punkt){
      // Także pojedynczy odcinek z przerwą po drodze: ukończonego nie da się już wznowić.
      if(wyprawa.naped!=='studio')wyslij('etap',{z})
      $('info').textContent+=' · Meta '+z.n*800+' m / '+pl(z.t)+' s'
    }
  }
  celSesji()
  $('start').textContent='Rozpocznij trening　→'
  const podsumowanie=relacja(g.s.m<800?'stop':wyprawa.droga.length===wyprawa.n?'meta':'postep')
  $('info').textContent+=' · '+podsumowanie
  $('metaPF').hidden=false
  $('info').hidden=true
  $('konfiguracja').ontoggle=()=>{if($('konfiguracja').open)$('info').hidden=false}
  $('konfiguracja').open=false
  $('trasaPF').hidden=true
  $('wybierzPF').setAttribute('aria-expanded','false')
  $('onePF').hidden=parent===window
  $('onePF').disabled=dotyczy
  $('detalePF').hidden=true;$('pokazPF').setAttribute('aria-expanded','false')
  napis('pokazPF','Zobacz podsumowanie')
  napis('liczbyPF',(g.s.tryb==='rower'?'Rower':'Bieg')+' · '+$('metry').textContent+' · '+$('czas').textContent)
  napis('detalePF',$('info').textContent)
  napis('statusPF',dotyczy?'Czekam na zapis w One…':parent===window?'Trening wirtualny tylko w tym oknie.':wyprawa.punkt?'Wznowiony odcinek. Bez drugiego wpisu.':'Brak osobnego zapisu w One.')
  napis('pozniejPF',zapisana?.punkt&&g.s.m<800?'Możesz wrócić do ostatniej pauzy.':zapisana&&!zapisana.punkt?'Możesz kontynuować wyprawę.':'Bez wznowienia tego odcinka.')
  if(g.s.m>=800&&wyprawa.droga.length===wyprawa.n){zapisana=null;$('wznow').hidden=true}
  $('menu').scrollTop=0
  if(zapis&&wyprawa.droga.length===wyprawa.n){
    $('kartka').hidden=false
    napis('kartka',(rekord?'★ Rekord odcinka · ':'✓ Meta · ')+wyprawa.n*800+' m wirtualnie · '+[...odkrycia].map(k=>miejsca[k]).join(' / '))
  }
  komunikatOd=-Infinity
  mow((rekord?'Nowy rekord odcinka! ':'')+podsumowanie,zapis?'brawo':'skupienie')
  rysuj(0)
}
function pauza(powod,typ='reczna',ms=0){
  if(brakObrazu&&!powod)return
  if(!powod&&g.s.stan==='pauza'&&$('naped').value==='studio'&&(!wazny(pakiet,terazRM())||pakiet.t<=ostatnieT)){
    napis('dalej','Poczekaj na nowy pomiar');return
  }
  if(g.s.stan!=='gra'&&g.s.stan!=='pauza')return
  klatki=od=0
  const stop=g.s.stan==='gra'||powod
  g.akcja(stop?'pauza':'start')
  if(stop){
    fx.ciszej()
    petla.stop()
    if(arenaOd===null&&wyprawa.naped!=='studio'&&g.s.m<800&&g.s.t>0)
      zachowaj({...wyprawa,punkt:{m:g.s.m,t:g.s.t},kursor:pilot?.stan()})
  }
  else{
    slad.wznow()
    pomiar.ostatnia=null
    pomiar.seria=0
    petla.start()
  }
  opisPauzy(stop?typ:'',ms)
  $('fps').textContent=''
  if(stop)$('liczby').textContent=ms?'Opóźnienie · '+Math.round(ms)+' ms':'Pauza'
  $('pauza').textContent=stop?'Wznów':'Pauza'
  $('dalej').textContent=stop?'Przerwa':'Wracamy'
  mow(powod||(stop?'Chwila przerwy. Trasa poczeka.':'Wracamy do gry.'),stop?'zegarek':'skupienie',!!powod)
  zatrzymaj()
  gest=''
  komunikat=''
  if(stop)napis('tempo','')
  lukaRM=false
  odczytMS=NaN
  if(stop&&$('naped').value==='studio'&&pakiet)ostatnieT=pakiet.t
  adapter.reset()
  ostatni=0
}
function steruj(a){
  if(g.s.stan!=='gra')return
  if(a==='bieg'){if($('naped').value==='klawisze')biegnie=true;return}
  if($('naped').value==='ruch'){
    gest=a
    waznyDo=performance.now()+260
  }else g.akcja(a)
}
function sygnal(t){
  const n=+$('kadencja').value
  if(t-ostatniaProba>250){adapter.reset();komunikat=''}
  ostatniaProba=t
  if(t>waznyDo)gest=''
  const neutralny=komunikat!=='gra'
  const p={t,osoby:1,jakosc:1,x:gest==='lewo'?-.26:gest==='prawo'?.26:0,
    kadencja:neutralny?0:n,gest:neutralny?'stoj':['skok','przysiad'].includes(gest)?gest:'bieg'}
  const w=adapter.odczyt(p,t)
  if(w.stan==='utrata'){komunikat='';return 0}
  if(w.stan==='kalibracja'){komunikat='kalibracja';return 0}
  komunikat='gra'
  if(w.gest)g.akcja(w.gest)
  return w.ms
}
function klatka(t){
  const teraz=performance.now()
  const {baza,dt}=czasKlatki(t,teraz,ostatni)
  if(g.s.stan==='gra'){
    const przerwa=slad.krok(t,teraz,ostatni,pomiar.seria,logikaMs,renderMs,g.s.m)
    pomiar.maxOdstepMs=Math.max(przerwa,pomiar.maxOdstepMs??0)
    pomiar.klatki++
    if(pomiar.ostatnia!==null){
      const odstep=t-pomiar.ostatnia
      pomiar.maxRaf=Math.max(pomiar.maxRaf,odstep)
      if(odstep>150)pomiar.ponad150++
    }
    pomiar.ostatnia=t
    // Znacznik RAF sprzed blokady może jeszcze wyglądać poprawnie, choć
    // pomiar już wygasł. Zatrzymaj przed odczytem i przed krokiem fizyki.
    if(przerwa>500&&dt<=.5){
      pauza('Obraz zwolnił. Wznów, gdy będziesz gotowy.','klatka',przerwa)
      return
    }
    // Zachowaj rzeczywisty odstęp i limit pauzy również przy przeciążeniu GPU.
    if(!dt){
      ostatni=baza
      return
    }
    if(dt<=.5&&!swiat.gotowa()){
      pomiar.pominiete++
      pomiar.maxSeria=Math.max(++pomiar.seria,pomiar.maxSeria)
      return
    }
    pomiar.seria=0
    pomiar.maxKrok=Math.max(pomiar.maxKrok,dt*1000)
    ostatni=t
    const startKlatki=performance.now()
    const nap=$('naped').value
    const jazda=g.s.tryb==='rower'
    const klaw=nap==='klawisze'
    const dane=nap==='symulator'?naped(jazda?'rower':'bieg',+$('kadencja').value):null
    const v=nap==='studio'?sprzet():klaw?sterownik.krok(dt,biegnie||samo||trzymane.size>0):nap==='ruch'?sygnal(t):dane?.ms

    const e=g.krok(dt,v)
    if(e==='przerwa'){
      const przyczyna=dt>.5?'klatka':'sygnal'
      pauza(dt>.5?'Obraz zwolnił. Wznów, gdy będziesz gotowy.':'Sprawdź sygnał i wznów grę.',przyczyna,dt>.5?dt*1000:0)
      return
    }
    else{
      if(arenaOd!==null&&(g.s.m-ostatnieM>=10||g.s.m===800)){
        ostatnieM=Math.floor(g.s.m)
        wyslij('arena',{m:ostatnieM})
      }
      pogoda()
      spotkanie()
      g.duch=przebieg.krok(g.s)
      const delta=g.duch===null?'':('Duch · '+(g.s.m>=g.duch?'+':'')+Math.round(g.s.m-g.duch)+' m')
      const etap=wyprawa.droga.length-1
      const instrukcja=pilot?.(g.s.m+800*etap,g.s.t+wyprawa.t,g.s.v,dane?.wat,nap==='symulator'?+$('strefa').value:null)
      if(instrukcja&&blok!==instrukcja.nr){
        blok=instrukcja.nr
        if(wyprawa.format==='plan'&&nap!=='studio')wyslij('krokWorld',{nr:blok})
        live(instrukcja.pozostalo?'etap':'cel')
        mow(instrukcja.nazwa+' '+instrukcja.pozostalo+(instrukcja.dalej?'. Następnie '+instrukcja.dalej:''),'liczy')
      }
      if(instrukcja?.dalej&&parseInt(instrukcja.pozostalo)<=10*(instrukcja.pozostalo.endsWith(' m')?g.s.v:1)&&zapowiedz!==blok){
        zapowiedz=blok
        live('zapowiedz')
        mow('Za '+instrukcja.pozostalo+' · '+instrukcja.dalej)
      }
      if(g.s.t-tempoOd>=10&&Math.abs(g.s.v-ostatniaV)>.5){
        ostatniaV=g.s.v
        tempoOd=g.s.t
        live('tempo')
      }
      g.partner=+$('partner').value?g.s.t*+$('partner').value:null
      napis('roznica',[instrukcja&&instrukcja.nazwa+' '+instrukcja.pozostalo,instrukcja?.cel,g.partner!==null?'Partner (sym.) '+Math.round(g.s.m-g.partner)+' m':'',$('format').value==='wyzwanie'?g.s.monety+' / 12 obręczy':'',delta].filter(Boolean).join(' · '))
      napis('potem',instrukcja?.dalej?'→ '+instrukcja.dalej:'')
      if(e==='moneta'&&!pilot&&$('stylC').value==='sport')mow('Obręcz złapana. Dziesięć punktów!','liczy')
      if(e==='sukces')mow('Ładnie minięte!','macha')
      if(e==='omin')mow('Następną przeszkodę możesz ominąć bokiem.','slucha')
      if(e==='brama'){
        zapiszPomiar()
        live('brama')
        if(!instrukcja||instrukcja.pozostalo==='')mow($('stylC').value==='przewodnik'?$('okolica').textContent:relacja('postep'),'brawo')
      }
      drogowskaz()
      const z=g.naTrasie(Math.floor(g.s.m/25))
      const odleglosc=z.m-g.s.m
      if(odleglosc<=12 && odleglosc+dt*v>12){
        if(z.typ==='skok')mow('Niska barierka. Omiń ją albo użyj przycisku skoku.')
        if(z.typ==='unik')mow('Przed Tobą blok. Wybierz inny tor.')
        if(z.typ==='przysiad')mow('Wybierz przysiad lub wolny tor obok.')
      }
      const tekst={moneta:'Obręcz',skok:'Skok lub bok',unik:'Zmień tor',przysiad:'Przysiad lub bok',brama:'Brama'}[z.typ]
      napis('dalej',tekst+' · '+Math.ceil(z.m-g.s.m)+' m')
      napis('kmh',pl(klaw?sterownik.predkosc:g.s.v*3.6))
      napis('liczby',nap==='ruch'&&komunikat!=='gra'?'Kalibracja symulatora':
        (klaw?'Gra · klawiatura':nap==='studio'?'Odczyt · tylko gra':'Symulacja')+(jazda&&dane?' · '+dane.wat+' W':'')+(dane?' · '+$('kadencja').value+(jazda?' rpm':' spm'):''))
      wyswietl()
      if(g.s.stan==='koniec'){koniec();return}
    }
    const render=performance.now()
    logikaMs=render-startKlatki
    rysuj(dt)
    renderMs=performance.now()-render
    if(!od)od=t
    else klatki++
    if(t-od>1500){
      zapiszPomiar()
      $('fps').textContent=Math.round(klatki*1000/(t-od))+' FPS'
      od=t
      klatki=0
    }
  }
}
async function uruchom(){
  const {krajobraz}=await import('./swiat.mjs')
  for(const n of dystanse)$('etapy').add(new Option(pl(n*.8)+' km · '+n+' × 800 m',n))
  $('etapy').onchange=()=>{bezWlasnejTrasy();opisStartu()}
  $('szlak').addEventListener('change',bezWlasnejTrasy)
  $('pogoda').onchange=()=>{cykl=-1;pogoda()}
  $('wznow').onclick=()=>{if(zapisana?.punkt){
    const z=zapisana
    przejdz({...z,droga:z.droga.slice(0,-1)},z.droga.at(-1))
  }else if(zapisana){brama(zapisana);$('wezel').scrollIntoView()}}
  $('mapa').onclick=e=>{
    const j=e.target.closest('g')?.dataset.szlak
    if(j!==undefined){$('szlak').selectedIndex=Number(j);$('szlak').onchange();bezWlasnejTrasy()}
  }
  for(const z of szlaki)$('szlak').add(new Option(z.nazwa,z.id))
  if(arenaOd===null){$('tryb').value='trening';$('naped').value='symulator'}
  labRM=laboratorium($,p=>przyjmij({...p,sensor:p.typ}),opisStartu)
  swiat=krajobraz(canvas)
  const trasa=id=>{
    document.body.dataset.trasa=id
    $('kartka').hidden=true
    if($('pogoda').selectedOptions[0].disabled)$('pogoda').value='sucho'
  }
  $('szlak').onchange=brama=>{
    if(document.body.classList.contains('gra')||brakObrazu)return
    const z=szlaki[$('szlak').selectedIndex]
    swiat=swiat.wybierz(z.id)
    trasa(z.id)
    widok()
    swiat.jakosc($('grafika').value)
    swiat.pora($('pora').value)
    canvas.setAttribute('aria-label',z.nazwa)
    const [pierwsze,...reszta]=z.nazwa.split(' · ')[1].split(' '),akcent=document.createElement('span')
    akcent.textContent=reszta.join(' ')
    document.querySelector('#menu h1').replaceChildren(pierwsze+' ',akcent)
    ustaw(brama===true)
  }
  if(canvas.dataset.obraz==='procesor'||navigator.deviceMemory<=4)$('grafika').value='Potato'
  if(canvas.dataset.oszczedny==='1')$('grafika').value='UHD605'
  $('grafika3').innerHTML=$('grafika').innerHTML
  $('pogoda3').innerHTML=$('pogoda').innerHTML
  trasa('polska')
  $('stabilna').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
  $('obraz').onclick=()=>{
    $('ustawienia').hidden=!$('ustawienia').hidden
    $('obraz').setAttribute('aria-expanded',String(!$('ustawienia').hidden))
  }
  $('pelny').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{$('pelny').textContent='Użyj F11'}
  }
  document.onfullscreenchange=()=>{$('pelny').textContent=document.fullscreenElement?'Zamknij':'Pełny ekran'}
  $('ustawienia').onchange=e=>{
    if(e.target===$('grafika3')){
      swiat.jakosc(e.target.value)
      $('grafika').value=canvas.dataset.profil
    }
    if(e.target===$('pogoda3')){
      $('pogoda').value=e.target.value
      $('pogoda').onchange()
    }
    widok()
    if(g.s.stan!=='gra')rysuj(0)
  }
  widok()
  swiat.jakosc($('grafika').value)
  ustaw()
  zawody({stan:()=>archiwumStadionu,$,widok,fx,mow:(t,stan)=>{
    if((stan==='witaj'||stan==='brawo'&&t.startsWith('Brawo.'))&&$('czestosc').value==='0')komunikatOd=-Infinity
    return mow(t,stan)
  },cisza,wyslij,canvas,one:()=>odcinki,gra:()=>swiat,odswiez:()=>rysuj(0),dostep:()=>arenaOd===null&&!brakObrazu})
  $('start').disabled=false
  $('planPF').disabled=!odcinki.length||arenaOd!==null
  if(parent===window)$('planPF').hidden=true
  $('onePF').onclick=()=>wyslij('powrotWorld',{})
  $('pokazPF').onclick=()=>{
   const p=$('detalePF')
   p.hidden=!p.hidden;$('pokazPF').setAttribute('aria-expanded',String(!p.hidden))
   napis('pokazPF',p.hidden?'Zobacz podsumowanie':'Zwiń podsumowanie')
  }
  $('wybierzPF').onclick=()=>{
   const panel=$('trasaPF')
   panel.hidden=!panel.hidden
   $('wybierzPF').setAttribute('aria-expanded',String(!panel.hidden))
   if(!panel.hidden){$('szlak').focus();panel.scrollIntoView({block:'nearest'})}
  }
  function szybki(tryb,format){
   if(arenaOd!==null||brakObrazu)return
   $('tryb').value=tryb;$('format').value=format;$('naped').value='symulator'
   $('dopasuj').hidden=format!=='plan'
   ustaw()
  }
  $('biegPF').onclick=()=>szybki('trening','trening')
  $('rowerPF').onclick=()=>szybki('rower','trening')
  $('interPF').onclick=()=>szybki('trening','interwaly')
  $('format').addEventListener('change',()=>ustaw())
  $('planPF').onclick=()=>{
   if(!odcinki.length||arenaOd!==null||brakObrazu)return
   szybki('trening','plan');$('dopasuj').click();$('start').click()
  }
  $('start').onclick=()=>{komunikat='';start()}
  $('tryb').onchange=$('naped').onchange=$('bez').onchange=ustaw
  $('stroj').onchange=()=>rysuj(0)
  $('grafika').onchange=()=>{
    if(swiat.jakosc($('grafika').value))rysuj(0)
    $('grafika').value=canvas.dataset.profil
    widok()
  }
  $('pora').onchange=()=>{swiat.pora($('pora').value);rysuj(0)}
  $('swiatlo').onclick=()=>{
    const pole=$('pora')
    pole.selectedIndex=(pole.selectedIndex+1)%pole.length
    swiat.pora(pole.value,false)
    napis('swiatlo',pole.selectedOptions[0].textContent)
  }
  $('stop').onclick=koniec
  $('pauza').onclick=()=>{pauza();$('pauza').blur()}
  // Podczas biegu rysuje wyłącznie pętla gry po sprawdzeniu gotowości karty.
  window.addEventListener('resize',()=>{
    if(brakObrazu)return
    swiat.rozmiar()
    if(g.s.stan!=='gra')rysuj(0)
  })
  $('oszczedny').onclick=()=>{
    if(brakObrazu||g.s.stan!=='pauza')return
    $('grafika').value='Low'
    $('grafika3').value='Low'
    swiat.jakosc('Low')
    rysuj(0)
    $('oszczedny').hidden=true
    $('pauza').focus()
    mow('Lżejsza grafika gotowa. Wznów, kiedy chcesz.','skupienie',true)
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    brakObrazu=true
    pauza('Utracono obraz. Możesz poczekać albo zakończyć grę.','webgl')
    $('pauza').disabled=$('start').disabled=true
    $('info').textContent='Czekam na przywrócenie obrazu.'
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    try{
      brakObrazu=false
      swiat.jakosc($('grafika').value,true)
      rysuj(0)
      $('pauza').disabled=$('start').disabled=false
      if(g.s.stan==='pauza'){
        opisPauzy('odzyskano')
        mow('Obraz wrócił. Wybierz Wznów albo Stop.','skupienie',true)
      }else if(g.s.stan==='gotowy')ustaw()
    }catch{
      brakObrazu=true
      $('info').textContent='Nie można odzyskać obrazu. Otwórz trasę ponownie.'
      mow('Nie udało się odzyskać obrazu. Zakończ grę.','skupienie',true)
    }
  })
  $('nastawa').oninput=e=>nastaw(e.target.valueAsNumber)
  $('nastawa').onpointerup=()=> $('nastawa').blur()
  $('minus').onclick=()=>nastaw(sterownik.cel-.5)
  $('plus').onclick=()=>nastaw(sterownik.cel+.5)
  const klawisze={ArrowLeft:'lewo',ArrowRight:'prawo',ArrowDown:'przysiad',Space:'skok',ArrowUp:'bieg',KeyW:'bieg'}
  addEventListener('keydown',e=>{
    if(swiat?.opcje.at||swiat?.opcje.stadionMenu||e.target.tagName==='SELECT')return
    if(e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
      const k=$('kamera')
      k.selectedIndex=(k.selectedIndex+1)%k.length
      widok()
    }
    if(e.code==='Escape')koniec()
    if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(g.s.stan==='gra'&&$('naped').value==='klawisze'){
      const plus=['Equal','NumpadAdd'].includes(e.code)||e.key==='+'
      if(plus||['Minus','NumpadSubtract'].includes(e.code)||e.key==='-'){
        e.preventDefault()
        nastaw(sterownik.cel+(plus?.5:-.5))
        return
      }
      if(e.code==='KeyW'||(e.code==='ArrowUp'&&e.target.tagName!=='INPUT')){
        e.preventDefault()
        if(!e.repeat)trzymane.add(e.code)
        return
      }
      if(e.code==='KeyB'&&!e.repeat){biegSam(!samo);return}
    }
    if(e.repeat||!$('menu').hidden||(e.target.tagName==='INPUT'&&e.code!=='KeyP'&&e.code!=='Space'))return
    if(e.code==='KeyP')pauza()
    if(klawisze[e.code]){e.preventDefault();steruj(klawisze[e.code])}
  })
  addEventListener('keyup',e=>{trzymane.delete(e.code)})
  for(const b of document.querySelectorAll('[data-akcja]')){
    const bieg=b.dataset.akcja==='bieg'
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);nacisk=e.timeStamp;steruj(b.dataset.akcja)}
    b.onlostpointercapture=e=>{
      if(!bieg)return
      biegnie=false
      if(e.timeStamp-nacisk<300)biegSam(!samo)
    }
    b.onclick=e=>{if(e.detail===0)bieg?biegSam(!samo):steruj(b.dataset.akcja)}
  }
  function ukryj(){if(g.s.stan==='gra')pauza('Pauza po opuszczeniu gry.','widok')}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ukryj()})
  addEventListener('blur',ukryj)
  addEventListener('pagehide',e=>{
    ukryj()
    petla.stop()
    if(!e.persisted)swiat.zwolnij()
  })
}
uruchom().catch(e=>{
  $('info').textContent='Nie można otworzyć trasy. Sprawdź WebGL 2 i instalację Three.js.'
  console.error(e.message)
})