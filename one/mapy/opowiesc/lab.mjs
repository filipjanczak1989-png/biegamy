import {nazwy,proba} from './scenariusze.mjs'
import {otworz} from './widok.mjs'
import {indeks} from './os.mjs'
import {zPliku} from '../zrodla.mjs'
import {zTelefonu} from './telefon.mjs'
const $=id=>document.getElementById(id)
const select=$('trening'),plik=$('plik'),panel=$('wynik'),w=$('wieslaw')
select.add(new Option('Wybierz trening',''))
nazwy.forEach((s,i)=>select.add(new Option(s,i+1)))
let wersja=0,modul,current
function reset(){
 wersja++;modul?.zamknij();modul=current=null;panel.replaceChildren();$('blad').textContent=''
}
function otworzDane(data){
 current=data
 const {raw,opcje,ref}=data
 const id=wersja
 try{
  const zakres={...ref}
  const poprzedni=proba(9)
  const demo=ref.zrodlo==='symulacja'
  modul=otworz(panel,raw,zakres,{...opcje,aktywny:()=>({...zakres,dostep:wersja===id,zgodaAnaliza:demo,wieslaw:w.checked&&demo}),
   porownanie:demo&&ref.trening==='bieg-2'?indeks(poprzedni.raw,poprzedni.ref,poprzedni.opcje):null,
   zapytaj:(_tekst,q)=>'Symulacja · widzę wskazanie od '+q.od.toLocaleString('pl-PL')+' do '+q.koniec.toLocaleString('pl-PL')+' s. Interpretację dostarczy moduł sportowy.'})
  if(w.checked&&demo){
   const cel=opcje.zdarzenia[0]?.id??(ref.trening==='bieg-7'?'lap-3':'poczatek')
   modul.wskazanie(cel,ref.trening==='bieg-2'?'Wiesław · spójrz na podbieg na siódmym kilometrze.':'Wiesław · przyjrzyjmy się temu miejscu.')
  }
 }catch(e){$('blad').textContent=raw.probki?.length?'Nie udało się odczytać treningu. Sprawdź kolejność pomiarów i format.':'Jest tylko podsumowanie · '+raw.metry+' m. Nie ma próbek do odtworzenia.'}
}
select.onchange=()=>{reset();plik.value='';if(select.value)otworzDane(proba(+select.value))}
w.onchange=()=>{const old=current;reset();if(old)otworzDane(old)}
$('zamknij').onclick=()=>{reset();select.value=plik.value=''}
plik.onchange=async()=>{
 const file=plik.files[0]
 if(!file)return
 reset();const id=wersja;select.value=''
 try{
  if(file.size>32*1024*1024)throw Error()
  const b=new Uint8Array(await file.arrayBuffer());if(id!==wersja)return
  let raw
  if(/\.json$/i.test(file.name)){const z=JSON.parse(new TextDecoder().decode(b));raw=zTelefonu(z)}
  else raw=zPliku(b,file.name)
  otworzDane({raw,ref:{konto:'lab',sesja:'lab',trening:crypto.randomUUID(),zrodlo:'plik',wersja:'1'}})
 }catch{if(id===wersja)$('blad').textContent='Nie udało się odczytać treningu. Sprawdź czas, format i rozmiar do 32 MB.'}
}
select.value='2';select.onchange()
