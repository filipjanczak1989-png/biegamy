// Wejście nauki o bieganiu: dziennik jednej osoby. Tu nie ma żadnego wzoru sportowego: jest porządkowanie zapisów i wspólny kształt liczby.
// Zasada całego modułu: liczy się istniejącymi funkcjami One (forma.mjs, nauka*.mjs, rodzaje.mjs, interwaly.mjs, rekordy.mjs). Tu dochodzi tylko to,
// czego One nie ma, i każda taka rzecz jest opisana w METODY.md.
import {zPlanu,metryTreningu,czasTreningu} from '../rodzaje.mjs'
import {porownaj as tenSam} from '../ten-sam-bieg.mjs'
export const WERSJA='biegamy-sport-science-v1'
export const DOBA=86400000
export const dodaj=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DOBA).toISOString().slice(0,10)
export const dni=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DOBA)
export const zaokr=(x,n=0)=>x===null||x===undefined||!Number.isFinite(x)?null:Math.round(x*10**n)/10**n
// Dzień treningu to dzień w miejscu biegu. Zapis niesie go sam (dzien); gdy go nie ma, powstaje z chwili startu i strefy zapisu, nigdy ze strefy serwera.
const FORMATERY=new Map,formater=strefa=>FORMATERY.get(strefa)??FORMATERY.set(strefa,new Intl.DateTimeFormat('en-CA',{timeZone:strefa,year:'numeric',month:'2-digit',day:'2-digit'})).get(strefa)
export const dzienLokalny=(utc,strefa='Europe/Warsaw')=>formater(strefa).format(new Date(utc))

// Jedna liczba w kontrakcie: wartość, jednostka, źródło, zakres dat i kompletność. Brak pomiaru to null z powodem, nigdy zero.
// Kształt jest zgodny z faktem Wiesława (nazwa, wartosc, jednostka, podstawa, okres, liczbaBiegow, powodBraku, zmiana) i dokłada źródło oraz kompletność.
export function fakt(nazwa,wartosc,jednostka,{zrodlo,okres=null,podstawa=null,biegow=null,pokrycie=null,powod=null,zmiana,zakres}={}){
  const jest=wartosc!==null&&wartosc!==undefined&&!(typeof wartosc==='number'&&!Number.isFinite(wartosc))
  return {nazwa,wartosc:jest?wartosc:null,jednostka,zrodlo:zrodlo??null,podstawa,okres,liczbaBiegow:biegow,
    kompletnosc:{stan:!jest?'brak':pokrycie===null||pokrycie>=.98?'pełne':'częściowe',pokrycie:jest?(pokrycie===null?null:zaokr(pokrycie,3)):null},
    powodBraku:jest?null:(powod??'brak pomiaru'),...(zakres?{zakres}:{}),...(zmiana!==undefined?{zmiana}:{})}
}
// Odmowa wyliczenia z istniejących funkcji One ({stan:'za mało danych',jest,trzeba,czego}) jako zdanie do powodu braku.
export const powod=w=>!w?'brak danych':w.stan==='za mało danych'?'za mało danych: jest '+w.jest+', trzeba '+w.trzeba+(w.czego?' ('+w.czego+')':''):w.stan??'brak danych'

// Gdzie i po co był trening. Jedna klasa na zapis, w tej kolejności. World nigdy nie wchodzi do kilometrów biegowych (decyzja One).
export const SRODOWISKA=['bieg','zawody','bieżnia','stadion','spacer','world','inne']
export function srodowisko(w){
  const s=w.szczegoly??{}
  if(w.zrodlo==='gra'||w.zrodlo==='symulacja'||s.world)return 'world'
  if(w.rodzaj==='Spacer')return 'spacer'
  if(w.grupa!=='bieg')return 'inne'
  // Bieżnia przed zawodami: start na taśmie nie jest wynikiem z zawodów i nie zasila prognoz (zasada rekordów One).
  if(s.teren==='Bieżnia mechaniczna'||s.nawierzchnia==='Taśma'||w.bieznia)return 'bieżnia'
  if(zPlanu(w.rodzaj)==='Start'||s.zawody)return 'zawody'
  if(s.teren==='Stadion')return 'stadion'
  return 'bieg'
}
export const biegowe=w=>w.grupa==='bieg'&&srodowisko(w)!=='world'

// Z surowej historii zapisów do dziennika, z którego wolno liczyć. Poprawki są wersjami tego samego zapisu (zostaje najwyższa), usunięcie to aktywny:false,
// rozstrzygnięty duplikat ma duplikatOd. Para uznana przez One za ten sam bieg, a jeszcze nierozstrzygnięta, wchodzi do sum raz (zostaje wcześniejszy zapis).
// Para „może ten sam” wchodzi w całości, ale wynik mówi, że czeka na decyzję osoby.
export function aktywne(zapisy){
  const ostatnie=new Map,pominiete={starszeWersje:0,usuniete:0,duplikaty:0,tenSamBieg:0,bezDnia:0},doSprawdzenia=[]
  for(const z of zapisy){const k=z.dostawca+'/'+z.id,p=ostatnie.get(k);if(!p||(z.wersja??1)>(p.wersja??1)){if(p)pominiete.starszeWersje++;ostatnie.set(k,z)}else pominiete.starszeWersje++}
  const l=[]
  for(const z of ostatnie.values()){
    if(z.aktywny===false){pominiete.usuniete++;continue}
    if(z.duplikatOd){pominiete.duplikaty++;continue}
    const dzien=z.dzien??(Number.isFinite(z.utc)?dzienLokalny(z.utc,z.strefa):null)
    if(!dzien){pominiete.bezDnia++;continue}
    l.push({...z,dzien})
  }
  l.sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:(a.utc??0)-(b.utc??0))
  const wyrzuc=new Set
  for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length&&dni(l[i].dzien,l[j].dzien)<=1;j++){
    const a=l[i],b=l[j]
    if(wyrzuc.has(a)||wyrzuc.has(b)||a.dostawca===b.dostawca||a.osobnyOd===b.dostawca+'/'+b.id||b.osobnyOd===a.dostawca+'/'+a.id||!Number.isFinite(a.utc)||!Number.isFinite(b.utc))continue
    const jak=tenSam(a,b)
    if(jak==='ten sam'){wyrzuc.add(b);pominiete.tenSamBieg++}
    else if(jak==='moze')doSprawdzenia.push([a.dostawca+'/'+a.id,b.dostawca+'/'+b.id])
  }
  return {wpisy:l.filter(w=>!wyrzuc.has(w)),pominiete,doSprawdzenia}
}
// Pomiary dodatkowe, których dziennik One dziś nie przechowuje (tętno, kadencja, podejścia, czas w strefach). Przychodzą z otwartego pliku
// albo z adaptera Intervals i wiszą na zapisie w polu pomiary. Brak pola znaczy brak pomiaru.
export const pomiar=(w,pole)=>{const v=w.pomiary?.[pole];return typeof v==='number'&&Number.isFinite(v)&&v>0?v:null}
export const maDystansICzas=w=>metryTreningu(w)!==null&&czasTreningu(w)!==null
