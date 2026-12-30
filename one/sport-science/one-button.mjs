// Podłączenie kalkulatora sportowego do rozmowy jednym przyciskiem (laboratorium Let's Talk Cloud III: lab.mjs, tools.mjs). Moduł laboratoryjny.
// Niczego nie wysyła i nie zna modelu. Daje trzy rzeczy: porty w postaci, której oczekuje tools.mjs, jedno wywołanie z argumentami
// oraz dwie kontrole liczb: czy argumenty wybrane przez model stoją w pytaniu i czy wypowiedź nie niesie liczby spoza wyniku.
import {wywolaj,narzedzia,KONTRAKT_KALKULATORA} from './kalkulator.mjs'
export const KONTRAKT_ONE_BUTTON='biegamy-kalkulator-one-button-v1'
const PRZEDROSTEK='kalkulator_',POLA_BEZ_LICZB=new Set(['od','do','dzien','skala','strategia','jednostka','nazwa','rodzaj'])
// Liczby z tekstu: 46:40 i 1:45:30 w całości, poza tym liczby z przecinkiem albo kropką. „3×1000” i „3x1000” to dwie liczby.
const liczby=t=>(String(t??'').match(/\d+(?::\d{2}){1,2}|\d+(?:[.,]\d+)?/g)??[]).map(x=>x.replace(',','.').replace(/^(\d+)\.0+$/,'$1').replace(/^0+(?=\d)/,''))
const zArgumentow=(a,klucz=null,w=[])=>{
  if(a===null||a===undefined||POLA_BEZ_LICZB.has(klucz))return w
  if(typeof a==='number'){w.push(String(a));return w}
  if(typeof a==='string'){w.push(...liczby(a));return w}
  if(typeof a==='object')for(const [k,v] of Array.isArray(a)?a.entries():Object.entries(a))zArgumentow(v,Array.isArray(a)?klucz:k,w)
  return w
}
// Każda liczba w argumentach musi stać w pytaniu osoby. Model przepisuje, nie liczy: 2800 sekund zamiast „46 minut i 40 sekund” nie przejdzie,
// tak samo liczba z poprzedniej tury albo z pamięci modelu. Zero części czasu („godziny”: 0) nie musi padać.
export function argumentyZPytania(tekst,argumenty){
  const wPytaniu=new Set(liczby(tekst)),brak=[...new Set(zArgumentow(argumenty).filter(x=>x!=='0'&&!wPytaniu.has(x)&&!wPytaniu.has(x.replace(/^0:/,''))))]
  return {ok:!brak.length,brak}
}
const zapisy=(o,w=[])=>{
  if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){if((k==='zapis'||k==='od'||k==='do'||k==='dzien'||k==='nazwa')&&typeof v==='string')w.push(v);else if(k==='zapis'&&v&&typeof v==='object')w.push(...Object.values(v).filter(x=>typeof x==='string'));else zapisy(v,w)}
  return w
}
// Każda liczba w gotowej wypowiedzi musi pochodzić z zapisów wyniku (liczby, tabela, przedziały, wejście). Liczba spoza wyniku to liczba policzona
// albo zmieniona po drodze: wypowiedź nie wychodzi.
export function sprawdzWypowiedz(wypowiedz,wynik){
  const dozwolone=new Set(zapisy({liczby:wynik?.liczby,tabela:wynik?.tabela,wejscie:wynik?.wejscie,pytanie:wynik?.pytanie?{zapis:wynik.pytanie.opis}:null}).flatMap(liczby)),obce=[...new Set(liczby(wypowiedz).filter(x=>!dozwolone.has(x)))]
  return {ok:!obce.length,obce}
}
// dane: () => {zapisy, jednostki, treningi, dzis, rekordy?} dla konta związanego przez gospodarza. port: portObliczen z One (opcjonalny).
export function kalkulatorOneButton({dane=()=>null,port}={}){
  const licz=(nazwa,argumenty)=>wywolaj(String(nazwa??'').replace(PRZEDROSTEK,''),argumenty,{dane:dane(),port})
  // Postać z tools.mjs: ({revision,today}) → {source,data}. Bez liczb nie ma data, więc tools.mjs odda „unavailable”.
  const jakoPort=(nazwa,argumenty={})=>()=>{const w=licz(nazwa,argumenty);return w.liczby.some(l=>l.wartosc!==null)?{source:KONTRAKT_KALKULATORA+' • '+w.funkcja,data:w}:{source:KONTRAKT_KALKULATORA,data:null}}
  return {kontrakt:KONTRAKT_ONE_BUTTON,narzedzia:narzedzia(),
    // Porty bez argumentów: liczą z dziennika konta. Międzyczasy wymagają liczb z pytania, więc idą przez wywolaj.
    porty:{intervals:jakoPort('interwaly_wykonanie'),load:jakoPort('obciazenie')},
    // Jedno wywołanie z argumentami wybranymi przez orkiestratora albo model. Z tekstem pytania argumenty są najpierw sprawdzane.
    wywolaj(nazwa,argumenty,{pytanie=null}={}){
      if(pytanie!==null){
        const k=argumentyZPytania(pytanie,argumenty)
        if(!k.ok)return {kontrakt:KONTRAKT_KALKULATORA,funkcja:String(nazwa??'').replace(PRZEDROSTEK,''),stan:'dopytaj',wejscie:{},liczby:[],zalozenia:[],uwagi:[],
          pytanie:{co:'liczba spoza pytania',opis:'W argumentach są liczby, których nie ma w pytaniu: '+k.brak.join(', ')+'. Poproś osobę o podanie ich cyframi.',brak:k.brak}}
      }
      return licz(nazwa,argumenty)
    },
    sprawdzWypowiedz}
}
