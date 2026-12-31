// Dwuletnie historie syntetycznych zawodników (Sports Brain III, etap II). Rok bieżący to pełny sezon z profile-sezon.mjs; rok wcześniejszy to ten sam
// typ zawodnika z innym ziarnem, przesunięty o 52 tygodnie (364 dni: te same dni tygodnia) i przeskalowany: inna objętość i inne tempo. Dzięki temu
// różnica rok do roku jest znana z konstrukcji, a niezależny wzorzec ma ją policzyć z samych zapisów. Wszystko jest zmyślone; żadna osoba nie istnieje.
// Profile dodatkowe (pochodne): niepełne pomiary, późne importy i korekty po zamknięciu okresu, biegi przez północ.
import {sezon,DZIS_SEZONU,START_SEZONU,PROFILE_SEZONU,opisSezonu} from './profile-sezon.mjs'
import {dodaj,DOBA} from './dziennik.mjs'
export const DZIS_LAT=DZIS_SEZONU,START_LAT=dodaj(START_SEZONU,-364)
// wczesniej: objetosc i tempo roku wcześniejszego wobec bieżącego (tempo>1: wolniej); brak: w poprzednim roku osoba jeszcze nie biegała.
const ROK_WCZESNIEJ={bazaRowna:{objetosc:1,tempo:1},progresja:{objetosc:.8,tempo:1.05},maratonDwa:{objetosc:.85,tempo:1.03},upal:{objetosc:1,tempo:1.01},trasa:{objetosc:.95,tempo:1.02},kontuzja:{objetosc:1.1,tempo:.98},urlop:{objetosc:.9,tempo:1.02},
  cisza:{objetosc:1.15,tempo:.99},poczatek:null,zmianaTrenera:{objetosc:.9,tempo:1.03},poCzasie:{objetosc:1,tempo:1},inaczej:{objetosc:.95,tempo:1.01},opuszcza:{objetosc:1.2,tempo:.98},gory:{objetosc:.9,tempo:1.02},stadion:{objetosc:.85,tempo:1.04},
  bieznia:{objetosc:1,tempo:1.01},bezZegarka:{objetosc:.7,tempo:1.06},dwaZegarki:{objetosc:.95,tempo:1.02},bledy:{objetosc:1,tempo:1},nieregularny:{objetosc:1.3,tempo:.99},skok:{objetosc:.6,tempo:1.04},wieloboj:{objetosc:1,tempo:1},ultra:{objetosc:.8,tempo:1.03},bezPlanu:{objetosc:.9,tempo:1.02}}
const POCHODNE={
  niepelnePomiary:{z:'bazaRowna',nazwa:'Niepełne pomiary',opis:'Regularny trening z zegarkiem, który gubi pomiary: tętno w połowie biegów, wysokość w jednej trzeciej, czas ruchu w dwóch trzecich, bez temperatury.'},
  pozneImporty:{z:'progresja',nazwa:'Późne importy i korekty',opis:'Co dziesiąty bieg trafia do dziennika po kilku tygodniach, część już po zamknięciu roku; trzy biegi z grudnia mają dystans poprawiony w styczniu (nowa wersja zapisu).'},
  nocne:{z:'bazaRowna',nazwa:'Biegi przez północ',opis:'Biega późnym wieczorem: co piąty bieg zaczyna się przed północą i kończy po niej, także w sylwestra, w noc zmiany czasu i w ostatni dzień sezonu.'}}
export const PROFILE_LAT=[...PROFILE_SEZONU,...Object.keys(POCHODNE)]
// Grupy wymagane w zleceniu → profile, które je reprezentują.
export const GRUPY_PROFILI={'początkujący':['poczatek','skok'],'ambitni amatorzy':['progresja','stadion','inaczej'],'maratończycy':['maratonDwa','ultra'],'wracający po przerwie':['kontuzja','cisza','urlop'],'nieregularni':['nieregularny','opuszcza'],
  'bez zegarka':['bezZegarka'],'dwa urządzenia':['dwaZegarki'],'niepełne pomiary':['niepelnePomiary','bezZegarka','bledy'],'późne importy i korekty':['pozneImporty','poCzasie'],'biegi przez północ':['nocne']}
export const opisLat=k=>POCHODNE[k]?{klucz:k,nazwa:POCHODNE[k].nazwa,opis:POCHODNE[k].opis}:opisSezonu(k)
const los=z=>()=>{z=(z*1103515245+12345)%2147483648;return z/2147483648}
const przesun=(z,f)=>{const ms=364*DOBA,start=z.szczegoly?.zawody===true||z.rodzaj==='Start',ob=start?1:f.objetosc,m=z.metry>0?Math.round(z.metry*ob):z.metry,skala=ob*f.tempo,c=z.czas>0?Math.round(z.czas*skala*10)/10:z.czas
  return {...z,id:'p-'+z.id,utc:z.utc-ms,dzien:dodaj(z.dzien,-364),metry:m,czas:c,ruch:z.ruch>0?Math.round(z.ruch*skala*10)/10:z.ruch,...(Number.isFinite(z.zapisano)?{zapisano:z.zapisano-ms}:{}),...(z.duplikatOd?{duplikatOd:z.duplikatOd.replace('/','/p-')}:{}),
    ...(z.nazwa?{nazwa:z.nazwa.replace('2026','2025')}:{}),...(z.pomiary?.podejscia!==undefined?{pomiary:{...z.pomiary,podejscia:Math.round(z.pomiary.podejscia*ob)}}:{})}}
const NOCE=['2025-03-29','2025-10-25','2025-10-31','2025-12-31','2026-02-28','2026-03-28','2026-10-24','2026-10-31']
export function historia(klucz,{dzis=DZIS_LAT,ziarno=0}={}){
  const po=POCHODNE[klucz],baza=po?.z??klucz,teraz=sezon(baza,{dzis,ziarno}),f=ROK_WCZESNIEJ[baza],wcz=f?sezon(baza,{dzis:DZIS_SEZONU,ziarno:ziarno+1000}):null
  let zapisy=[...(wcz?wcz.zapisy.map(z=>przesun(z,f)):[]),...teraz.zapisy]
  const jednostki=[...(wcz?wcz.jednostki.map(j=>({...j,id:'p-'+j.id,data:dodaj(j.data,-364),cel:j.cel&&j.typ!=='Start'?{...j.cel,metry:j.cel.metry>0?Math.round(j.cel.metry*f.objetosc):j.cel.metry}:j.cel})):[]),...teraz.jednostki]
  const dawne=l=>wcz?l.map(x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?dodaj(v,-364):v]))):[]
  const r=los(77+PROFILE_LAT.indexOf(klucz)*131+ziarno*7919)
  if(klucz==='niepelnePomiary')zapisy=zapisy.map(z=>{const p={...(z.pomiary??{})};if(r()<.5)delete p.tetno;if(r()<.67)delete p.podejscia;delete p.temperatura;return {...z,pomiary:p,ruch:r()<.33?null:z.ruch}})
  if(klucz==='pozneImporty'){
    zapisy=zapisy.map(z=>z.grupa==='bieg'&&!z.szczegoly?.zawody&&r()<.1?{...z,zapisano:z.utc+Math.round((14+r()*40)*DOBA)}:z)
    const grudzien=zapisy.filter(z=>z.grupa==='bieg'&&z.dzien>='2025-12-10'&&z.dzien<='2025-12-31'&&!z.szczegoly?.zawody).slice(0,3)
    for(const [i,z] of grudzien.entries())zapisy.push({...z,wersja:(z.wersja??1)+1,metry:z.metry+[1200,-800,2500][i],zapisano:Date.parse('2026-01-0'+(3+i)+'T18:00:00Z'),korektaOd:z.zapisano??z.utc})
  }
  if(klucz==='nocne'){
    let n=0;zapisy=zapisy.map(z=>{if(z.grupa!=='bieg'||z.szczegoly?.zawody)return z;const noc=NOCE.includes(z.dzien);if(!noc&&n++%5)return z
      const utc=Date.parse(z.dzien+'T23:40:00+0'+(z.dzien>='2025-03-30'&&z.dzien<'2025-10-26'||z.dzien>='2026-03-29'&&z.dzien<'2026-10-25'?'2':'1')+':00');return {...z,utc,zapisano:utc+z.czas*1000+600000}})
    for(const d of NOCE)if(d<=dzis&&!zapisy.some(z=>z.dzien===d&&z.grupa==='bieg')){const utc=Date.parse(d+'T22:45:00Z')-(d>='2025-03-30'&&d<'2025-10-26'||d>='2026-03-29'&&d<'2026-10-25'?3600000:0)
      zapisy.push({dostawca:'biegamy',wersja:1,strefa:'Europe/Warsaw',zrodlo:'gps',utc,dzien:d,metry:8000,czas:2880,ruch:2850,grupa:'bieg',rodzaj:'Spokojny',szczegoly:{},zapisano:utc+3500000,pomiary:{tetno:148},id:'noc-'+d})}
  }
  zapisy.sort((a,b)=>a.utc-b.utc||(a.wersja??1)-(b.wersja??1))
  return {...teraz,klucz,...opisLat(klucz),zapisy,jednostki,niedostepnosci:[...dawne(wcz?.niedostepnosci??[]),...teraz.niedostepnosci],zgloszenia:[...dawne(wcz?.zgloszenia??[]),...teraz.zgloszenia],lata:wcz?2:1,rokWczesniej:f}
}
