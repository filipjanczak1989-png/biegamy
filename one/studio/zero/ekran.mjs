import {radio,dostep,profile} from './radio.mjs'
import {zrodla,pola,pokaz,waznosc} from './zrodla.mjs'
import {czytnik,probka} from '../fitness.mjs'
const host=document.createElement('section')
document.querySelector('#wynik').after(host)
const box=host.attachShadow({mode:'open'})
box.innerHTML=`<link rel="stylesheet" href="/zero/styl.css">
<details id="panel"><summary>Połącz urządzenie · odbiór sprzętu</summary>
<strong id="pochodzenie"></strong><p id="api">Sprawdzam dostępność…</p>
<div class="siatka">
<label>1. Wybierz bieżnię lub rower<select id="sport"><option value="bieznia">Bieżnia · marsz i bieg</option><option value="rower">Rower</option></select></label>
<label>2. Wybierz źródło<select id="typ"><option value="demo">Symulacja</option><option value="adapter">Sprzęt · tylko odczyt</option></select></label>
<label>Prędkość · rytm<select id="hz"><option>0.5</option><option selected>1</option><option>2</option><option>4</option><option>5</option><option>8</option><option>10</option><option>15</option><option>20</option></select> Hz</label>
<label>Układ FTMS<select id="format"><option>GSS9</option><option>Studio</option></select></label>
<label>Obwód koła CSC (m)<input id="obwod" type="number" step="0.001" min="0.2" max="4" placeholder="Opcjonalnie"></label></div>
<p>Wybierz własne urządzenie. Możesz dołączyć oddzielny pas lub miernik. Brak prędkości uniemożliwia start World. Ustal częstotliwość prędkości przed startem. Po ponownym połączeniu wskaż nowe źródło w kartach poniżej.</p>
<button id="dodaj">Połącz demo</button><button id="stop">Rozłącz wszystko</button><button id="czysc">Wyczyść</button>
<p id="status" role="status"></p><div id="lista"></div>
<div id="demo" hidden><label>Symulacja · km/h <select id="tempo"><option>0</option><option>5</option><option>8</option><option>10</option><option>12</option><option>18</option><option>22</option></select></label>
<button id="przerwa">Przerwij sygnał</button></div>
<h3>3. Sprawdź sygnał</h3><p id="gotowosc"></p><div id="dane" class="siatka"></div>
<p>„—” oznacza brak aktualnego pomiaru. Przerwa w grze nie zatrzymuje urządzenia. Konsolą steruje ćwiczący.</p>
<section id="world"></section>
<button id="raport">Pobierz anonimowy raport zgodności</button>
<small>Raport obejmuje profile, dostępne pola, wybór źródeł i statystyki sygnału. Bez wartości pomiarów, nazw i identyfikatorów urządzeń.</small>
</details>`
const $=id=>box.getElementById(id)
const teraz=()=>performance.timeOrigin+performance.now()
const okres=()=>1000/Number($('hz').value)
const typ=()=>$('typ').value
const sport=()=>$('sport').value
const komunikat=t=>$('status').textContent=t
const pisz=(e,t)=>{if(e.textContent!==t)e.textContent=t}
const urzadzenia=new Map(),karty=new Map()
let stan=zrodla(sport(),okres()),timer,przerwa=false,trasa,gotowe=false
const aktywne=()=>[...urzadzenia.values()].some(e=>e!=='rozłączono')
function ustaw(){
 const demo=typ()==='demo'
 $('panel').dataset.tryb=typ()
 $('pochodzenie').textContent=demo?'SYMULACJA · dane demonstracyjne':'SPRZĘT · Bluetooth · tylko odczyt'
 for(const id of ['sport','typ','hz','format','obwod'])$(id).disabled=aktywne()||stan.lista.length>0
 $('dodaj').disabled=typ()==='demo'?!!timer:!navigator.bluetooth?.requestDevice||!isSecureContext
 $('dodaj').textContent=typ()==='demo'?'Połącz demo':'Połącz urządzenie'
 $('demo').hidden=!timer
}
for(const [k,n] of Object.entries(pola)){
 const karta=document.createElement('label'),b=document.createElement('b'),s=document.createElement('select')
 karta.append(n,b,s);$('dane').append(karta);karty.set(k,{b,s})
 s.setAttribute('aria-label',n+' · źródło')
 s.add(new Option('Brak źródła',''))
 s.onchange=()=>{
  if(k==='ms')trasa?.pauza('Zmieniono źródło. Sprawdź sygnał.')
  const a=stan.lista.find(a=>a.nr===Number(s.value))
  if(a)stan.wybor.set(k,a);else stan.wybor.set(k,null)
  odswiez()
 }
}
function odswiez(){
 const t=teraz()
 const naped=stan.wybor.get('ms')
 const v=stan.odczyt('ms',t)
 pisz($('gotowosc'),!aktywne()?'Połącz wybrane źródło.':
  naped?.off?'Źródło rozłączone. Połącz ponownie i wybierz nową pozycję w karcie Prędkość.':
  !v?'Brak bieżących danych prędkości. Sprawdź dostępne pomiary i rytm wysyłania.':
  naped.liczba<5?'Trwa sprawdzanie rytmu. Porównaj odczyt z konsolą.':
  naped.przerwy||naped.bledy||naped.x.bledy?'Wystąpiły przerwy lub błędy. Zweryfikuj źródło przed ćwiczeniem.':
  v.v===0?'Odbieram zero. Przygotuj World i rozpocznij trening.':'Odbieram prędkość. Porównaj ją z konsolą.')
 for(const [k,{b,s}] of karty){
  const a=stan.wybor.get(k)
  pisz(b,pokaz(k,stan.odczyt(k,t)?.v,sport()))
  const nr=a?String(a.nr):''
  if(s.value!==nr)s.value=nr
 }
 for(const a of stan.lista){
  const hz=stan.hz(a)
  const przerwa=waznosc(a.sensor==='pas'?'bpm':'ms',okres())
  const bledy=a.bledy+(a.x.bledy||0)
  const ocena=a.przerwy||bledy?'sprawdź przerwy lub błędy':a.liczba<5?'obserwacja':'stabilny'
  pisz(a.wiersz,'#'+a.nr+' '+a.nazwa+' · '+(a.off?'rozłączono':t-a.ostatni>przerwa?'utrata sygnału':hz===null?'pierwsza próbka':hz+' Hz · '+ocena)+' · przerwy '+a.przerwy+' · błędy '+bledy)
 }
}
function odbierz(x,p,n){
 const a=stan.dodaj(x,p,n,teraz())
 if(!a)return
 if(!a.wiersz){
  a.nazwa=(x.d?.name?x.d.name+' · ':'')+n
  a.wiersz=document.createElement('p');$('lista').append(a.wiersz)
 }
 for(const [k,{s}] of karty)if(a.pola[k]&&![...s.options].some(o=>+o.value===a.nr))s.add(new Option('#'+a.nr+' '+a.nazwa,String(a.nr)))
 if(stan.wybor.get('ms')===a&&p.ms!=null)trasa?.pomiar(stan.odczyt('ms',teraz()))
}
function zmiana(x,status){
 urzadzenia.set(x,status)
 if(status==='rozłączono'){
  if(stan.wybor.get('ms')?.x===x)trasa?.pauza('Rozłączono napęd.')
  stan.odlacz(x)
 }
 const ponownie=status==='połączono'&&[...urzadzenia].some(([pop,stan])=>stan==='rozłączono'&&pop.d===x.d)
 const nazwy=profile.filter(([s])=>x.uslugi?.has(s)).map(z=>z[3].split(' · ')[0])
 komunikat((x.d?.name||'Urządzenie')+' · '+status+(ponownie?' ponownie. Wybierz źródła. ':' ')+[...new Set(nazwy)].join(', '))
 ustaw();odswiez()
}
const ble=radio(navigator.bluetooth,zmiana,odbierz)
function demo(){
 const x={},r=czytnik(sport(),{zrodlo:'demo'}),pas=czytnik('hr',{zrodlo:'demo'})
 let m=0,t=null,v=0,nr=0
 przerwa=false;$('przerwa').textContent='Przerwij sygnał'
 const zegar=new EventSource('/zero/rytm/'+$('hz').value)
 timer=zegar;urzadzenia.set(x,'połączono')
 zegar.onmessage=e=>{
  if(timer!==zegar)return
  const [id,n]=JSON.parse(e.data)
  if(nr&&id!==nr+1)trasa?.pauza('Pominięty takt symulacji.')
  nr=id
  if(t!==null)m+=(n-t)*v/3600
  t=n;v=+$('tempo').value
  if(przerwa)return
  odbierz(x,r(probka(sport()==='rower',v,m),n),'Demo · FTMS')
  odbierz(x,pas(Uint8Array.of(6,v?135:72),n),'Demo · pas')
  if(id===1)odswiez()
 }
 zegar.onerror=()=>{
  if(timer!==zegar)return
  stop();komunikat('Zegar symulacji niedostępny. Połącz demo ponownie.')
 }
 komunikat('Symulacja · połączono');ustaw()
}
$('przerwa').onclick=()=>{przerwa=!przerwa;$('przerwa').textContent=przerwa?'Przywróć sygnał':'Przerwij sygnał'}
function stop(){
 trasa?.pauza('Rozłączono.');ble.rozlacz()
 timer?.close();timer=null
 for(const x of urzadzenia.keys())stan.odlacz(x)
 urzadzenia.clear();komunikat('Rozłączono. Wyczyść przed zmianą osoby lub ustawień.');ustaw();odswiez()
}
function czysc(){
 stop();trasa?.koniec()
 stan=zrodla(sport(),okres());$('lista').replaceChildren()
 for(const {s} of karty.values())s.length=1
 if($('ciagly')){$('ciagly').checked=false;$('wariant').hidden=typ()!=='demo'}
 $('tempo').value='0';ustaw();odswiez();komunikat('Gotowe do wyboru źródła.')
}
$('stop').onclick=stop;$('czysc').onclick=czysc
for(const id of ['sport','typ','hz'])$(id).onchange=czysc
$('dodaj').onclick=async()=>{
 if(typ()==='demo')return demo()
 if(!$('obwod').reportValidity())return
 try{await ble.wybierz({uklad:$('format').value,obwodM:$('obwod').valueAsNumber})}
 catch(e){komunikat(e.message)}
}
$('raport').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(stan.raport(),null,2)],{type:'application/json'}))
 link.download='zgodnosc-fitness.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
let odswiezanie
$('panel').ontoggle=async()=>{
 clearInterval(odswiezanie)
 if(!$('panel').open){czysc();return}
 odswiezanie=setInterval(odswiez,200)
 const d=await dostep(navigator)
 if(!$('panel').open)return
 $('api').textContent=(!d.ble?'Przeglądarka nie obsługuje Web Bluetooth. Użyj zgodnego Chrome lub Edge. ':d.stan==='niedostępny'?'Bluetooth wyłączony lub niedostępny. Sprawdź ustawienia systemu. ':'')+'Web Bluetooth '+(d.ble?'tak':'brak')+' · adapter '+d.stan+' · interfejsy '+(['usb','serial','hid'].filter(k=>d[k]).join(', ')||'brak')+'. Dostępność API nie potwierdza odbiornika ANT+.'
 if(!gotowe){gotowe=true;await przygotujWorld()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
document.addEventListener('freeze',stop)
addEventListener('pagehide',()=>{clearInterval(odswiezanie);$('panel').open=false;czysc()})
ustaw();odswiez()
async function przygotujWorld(){
 try{
  const {kilometr}=await import('./trasa.mjs')
  trasa=kilometr($('world'),{sport,okres,typ,predkosc:()=>stan.odczyt('ms',teraz())})
 }catch{gotowe=false;komunikat('Nie udało się przygotować World.')}
}
