// Jedna wypowiedź, jedna sesja. Wyłącznie nad autoryzowanym odczytem silnika.
import {ODCZYTY} from './narzedzia.mjs'
const data=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
const metry=n=>Number.isSafeInteger(n)&&n>=0
const definicje={
 cel:['cel-tygodnia','Cel tygodniowy',x=>[x.metry]],
 plan:['plan-tygodnia','Plan na dziś',(x,d)=>{
   const j=x.jednostki.filter(a=>a.data===d)
   return j.length===1?[j[0].metry]:[]
 }],
 tydzien:['ostatnie-treningi','Bieganie od początku tygodnia',x=>[x.bieg?.metry,x.tydzienOd]],
 ostatni:['ostatnie-treningi','Ostatni bieg',x=>bieg(x,0)],
 poprzedni:['ostatnie-treningi','Poprzedni bieg',x=>bieg(x,1)],
 start:['starty','Najbliższy start',(x,d)=>{
   const s=x.starty.filter(a=>a.dzien>=d).sort((a,b)=>a.dzien.localeCompare(b.dzien))[0]
   return [s?.metry,s?.dzien]
 }],
 aktywnosc:['ostatnie-treningi','Dystans ostatniej aktywności',x=>[x.treningi[0]?.metry,x.treningi[0]?.dzien]],
 regularnosc:['forma','Dni treningowe w ostatnim zamkniętym tygodniu',x=>{
   const t=x.tygodnie.filter(w=>w.trwa===false).sort((a,b)=>b.od.localeCompare(a.od))[0]
   return [t?.dni,t?.od]
 },'dni'],
 obciazenie:['forma','Obciążenie w bieżącym tygodniu',x=>{
   const t=x.tygodnie.find(w=>w.trwa===true)
   return [t?.punkty,t?.od]
 },'pkt'],
 rekordy:['rekordy','Dystanse z rekordem w zestawieniu',x=>[x.rekordy.length],'szt.'],
 studio:['grafik','Wolne miejsca na pierwszych zajęciach z datą',x=>{
   const z=x.zajecia.find(w=>w.data)
   return [metry(z?.limit)&&metry(z?.zapisanych)?Math.max(0,z.limit-z.zapisanych):null,z?.data]
 },'os.'],
 grupa:['zespol','Liczba podopiecznych',x=>[x.liczba],'os.'],
 world:['world','Liczba wyników w podglądzie World',x=>[x.wyniki.length],'szt.']
}
function bieg(x,i){
 const w=x.treningi.filter(t=>t.grupa==='bieg')[i]
 return [w?.metry,w?.dzien]
}
export function kontekstPytania(odczyt,dzis){
 // teraz: odczyty tej reguły, która właśnie próbuje odpowiedzieć. Zostają te, po których padła odpowiedź, i o nich mówi „skąd to wiesz?”.
 const narzedzia=new Set(),zrodla=new Set(),teraz=new Set()
 const daj=async(n,arg=null)=>{
   if(!Object.hasOwn(ODCZYTY,n))return null
   narzedzia.add(n)
   const x=await odczyt(n,arg)
   if(x!=null){zrodla.add(n);teraz.add(n)}
   return x
 }
 daj.od=()=>teraz.clear()
 async function fakt(id){
   if(!Object.hasOwn(definicje,id)||!data(dzis))return null
   const [n,,wybierz,jednostka='m']=definicje[id]
   const x=await daj(n)
   if(!x)return null
   try{
     const wynik=wybierz(x,dzis),[wartosc]=wynik,dzien=wynik.length===1?dzis:wynik[1]
     if(!metry(wartosc)||!data(dzien)||!['start','studio'].includes(id)&&dzien>dzis)return null
     return Object.freeze({id,dzien,wartosc,jednostka})
   }catch{return null}
 }
 // Stare reguły są synchroniczne i czyste. Wznawiamy je po pobraniu brakującej sekcji.
 async function lokalnie(lista,regula){
   const dane={},brak=Symbol()
   const widok=new Proxy(dane,{get(obj,n){
     if(lista.includes(n)&&!Object.hasOwn(obj,n))throw {brak,n}
     return obj[n]
   }})
   for(;;){
     try{return {dane,wynik:regula(widok)}}
     catch(e){
       if(e?.brak!==brak)throw e
       dane[e.n]=(await daj(e.n))??undefined
     }
   }
 }
 return {daj,fakt,lokalnie,slad:()=>({narzedzia:[...narzedzia],zrodla:[...zrodla],odczyty:[...teraz].filter(n=>!ODCZYTY[n].zdrowie),zdrowie:[...zrodla].some(n=>ODCZYTY[n].zdrowie)})}
}
// Nazwy źródeł dla człowieka: to, co widzi na ekranach, a nie nazwy poleceń. Czego tu nie ma, o tym odpowiedź „skąd to wiesz” nie wspomina.
const DLA_CZLOWIEKA={'plan-tygodnia':'plan tego tygodnia','plan-dalej':'plan następnego tygodnia','plan-wstecz':'plany z poprzednich tygodni','moj-kalendarz':'kalendarz','ostatnie-treningi':'dziennik treningów','dziennik-dalej':'dziennik treningów',
 starty:'starty',rekordy:'rekordy','rekordy-historia':'rekordy','rekordy-pelne':'rekordy','cel-tygodnia':'cel tygodnia',forma:'formę i obciążenie',okres:'raport okresu',zakres:'dziennik treningów',trendy:'raport okresu',rok:'podsumowanie roku',jednostka:'wcześniejsze wykonania tego treningu',
 odcinki:'odcinki z zegarka',sprzet:'sprzęt',przerwy:'przerwy w treningu','plany-startow':'plan startu',silownia:'trening siłowy',world:'wyniki z World',wiadomosci:'licznik wiadomości','moj-profil':'Twój profil',wglad:'Twoje zgody',grafik:'zajęcia w studiu',stanowiska:'stanowiska w studiu'}
export const nazwyZrodel=l=>[...new Set(l.map(n=>Object.hasOwn(DLA_CZLOWIEKA,n)?DLA_CZLOWIEKA[n]:null).filter(Boolean))]
// Oczekiwany fakt pochodzi wyłącznie z kontekstu bieżącego pytania. Nie przyjmujemy prozy ani poleceń.
export function sprawdz(f,p){
 const odmowa=powod=>({ok:false,powod,tresc:'Nie mam potwierdzonych danych, żeby podać wynik.'})
 if(!f||!Object.hasOwn(definicje,f.id))return odmowa('brak danych lub dostępu')
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).sort().join()!=='dzien,id,jednostka,wartosc')return odmowa('nieuzasadnione twierdzenie lub działanie')
 for(const k of ['id','dzien','jednostka','wartosc'])if(p[k]!==f[k])return odmowa(k)
 const liczba=f.jednostka==='m'?(f.wartosc/1000).toLocaleString('pl-PL')+' km':f.wartosc+' '+f.jednostka
 return {ok:true,tresc:definicje[f.id][1]+' ('+f.dzien+') · '+liczba+'.'}
}
