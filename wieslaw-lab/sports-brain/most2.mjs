// Most do Sports Brain II Cloud II (kopia tylko do odczytu w sports-brain-2, SHA w MANIFEST.json). Zastępuje most 1.4.6 w serwerze; tamten zostaje dla poprzednich demonstratorów.
// Niczego nie liczy i nie układa liczb: obliczenia robi krok() i kalkulator Cloud II, zdania układa jego poziomy.mjs. Tu jest tylko rejestr obok rozmowy,
// poziom odpowiedzi (głos krótko, tekst normalnie), stan wiedzy i kontrola wysyłki według aktualnych zgód.
import {readFileSync} from 'node:fs'
import {kalkulatorOneButton} from '../sports-brain-2/one/sport-science/one-button.mjs'
import {KONTRAKT_DANYCH} from '../sports-brain-2/one/sport-science/dane-wieslawa.mjs'
import {nowyRejestr,odpowiedzRozmowy,rozpoznaj,krok,narzedziaRozmowy} from '../sports-brain-2/one/sport-science/rozmowa.mjs'
import {odpowiedzSportowa,sladOdpowiedzi} from '../sports-brain-2/one/sport-science/poziomy.mjs'
import {stanWiedzy,skrotStanu} from '../sports-brain-2/one/sport-science/stan-wiedzy.mjs'
import {pakietDlaModelu,filtrujHistorie,filtrujRejestr,kontrolaWysylki,dobierzNarzedzia,fragment,zakresWyniku,INSTRUKCJA,POMINIETE} from '../sports-brain-2/one/sport-science/pakiet.mjs'
import {daneKonta,zdanieDlaczego,faktyDlaczego} from './most.mjs'
export const SPORTS_BRAIN_2=Object.freeze({kontrakt:KONTRAKT_DANYCH,sha:JSON.parse(readFileSync(new URL('../sports-brain-2/MANIFEST.json',import.meta.url))).sha})
export {INSTRUKCJA,POMINIETE,fragment,filtrujHistorie}
const ZRODLO='Sports Brain II Cloud II'
// Pytanie o to, jakie dane sportowe One w ogóle ma. Odpowiada stan wiedzy, bez liczb z dziennika.
const O_DANYCH=/\b(jakie|co) (masz|macie|wiesz|widzisz)\b.*\b(dan\w+|bieg\w*|trening\w*|sportow\w*)\b|\bczego (ci|wam) brakuje\b|\bjakich danych (nie masz|brakuje)\b/i
function zdanieStanu(s){
  const k=skrotStanu(s),cz=[]
  if(k.jest.length)cz.push('Mam w One: '+k.jest.join(', ')+'.')
  if(k.czesciowo.length)cz.push('Częściowo: '+k.czesciowo.map(([o])=>o).join(', ')+'.')
  if(k.brak?.length)cz.push('Nie mam: '+k.brak.map(x=>Array.isArray(x)?x[0]:x).join(', ')+'.')
  cz.push('Czego nie ma w zapisach, tego nie dopowiadam.')
  return cz.join(' ')
}
// Okresy, których port rozmowy Cloud II jeszcze nie nazywa: rok kalendarzowy, ostatnie 365 dni i sezon. To tylko granice dat; liczy Cloud II (statystyki).
// Sezon zaczyna się 1 listopada (definicja z RC XXVI); odpowiedź zawsze mówi, jaki okres policzono.
const MIES=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
const dataSlowem=d=>+d.slice(8)+' '+MIES[+d.slice(5,7)-1]+' '+d.slice(0,4)
const O_ILOSC=/\b(ile|jak\w*)\b.*\b(przebieg\w*|biega\w*|kilometr\w*|km|wybiega\w*|nabiega\w*)\b/i
export function okresRoczny(tekst,dzis){
  const t=String(tekst).toLowerCase(),rok=+dzis.slice(0,4),przed=n=>new Date(Date.parse(dzis+'T12:00:00Z')-n*864e5).toISOString().slice(0,10)
  const sezonOd=dzis.slice(5)>='11-01'?rok:rok-1
  let m
  if(/\bw (zeszłym|ubiegłym|poprzednim|minionym) roku\b/.test(t))return {od:(rok-1)+'-01-01',do:(rok-1)+'-12-31',nazwa:'rok '+(rok-1)}
  if(/\bw tym roku\b|\bod początku roku\b|\bod nowego roku\b/.test(t))return {od:rok+'-01-01',do:dzis,nazwa:'rok '+rok+' do dziś'}
  if((m=/\bw (20\d\d)\b/.exec(t))&&+m[1]<=rok)return {od:m[1]+'-01-01',do:+m[1]===rok?dzis:m[1]+'-12-31',nazwa:'rok '+m[1]+(+m[1]===rok?' do dziś':'')}
  if(/\b(ostatni\w* (365 dni|12 miesi\w+|rok\w*)|przez (ostatni )?rok)\b/.test(t))return {od:przed(364),do:dzis,nazwa:'ostatnie 365 dni'}
  if(/\bw (zeszłym|ubiegłym|poprzednim|minionym) sezonie\b/.test(t))return {od:(sezonOd-1)+'-11-01',do:sezonOd+'-10-31',nazwa:'poprzedni sezon (liczony od 1 listopada)'}
  if(/\bw tym sezonie\b|\bod początku sezonu\b/.test(t))return {od:sezonOd+'-11-01',do:dzis,nazwa:'ten sezon (liczony od 1 listopada) do dziś'}
  return null
}
// Poprawka rekordu w rozmowie. Rekordy wynikają z zapisów biegów w One; rozmowa ich nie zmienia i Wiesław nie przyjmuje nowej liczby na słowo.
const KOREKTA_REKORDU=/rekord|życiów/i,KOREKTA_SLOWA=/^\s*(nie[, ]|pomyłka|poprawka|popraw|źle|błąd|to nie tak)|tak naprawdę|powinno być|ma być|miało być|jest błędn|jest zł|nie zgadza się|popraw|pomyli/i
// ports(konto) dla lab(): calc, why i check jak w moście 1.4.6, a do tego rejestr obliczeń, stan wiedzy i kontrola wysyłki.
export function portySportsBrain2(source){
  const ports=konto=>{
    let rejestr=nowyRejestr(),watek=null
    const dane=()=>daneKonta(source,konto),k=kalkulatorOneButton({dane})
    const wynikowa=(o,poziom)=>{
      if(typeof o.tresc==='string'&&o.tresc.trim()&&poziom!=='krotka')return o.tresc
      if(!o.wynik)return null
      const odp=odpowiedzSportowa(o.wynik,{poziom})
      // Zdanie układa Cloud II; gdyby miało liczbę spoza wyniku, zostaje zapis pełny albo nic.
      return sladOdpowiedzi(odp,o.wynik).zgodne?odp.tekst:typeof o.tresc==='string'?o.tresc:null
    }
    return {
      // glos: odpowiedź do słuchania (poziom „krotka”); inaczej poziom „normalna”.
      calc(tekst,{glos=false}={}){
        if(O_DANYCH.test(tekst)&&!/\d/.test(tekst)){
          let s;try{s=stanWiedzy(dane())}catch{s=null}
          if(s)return {tresc:zdanieStanu(s),zrodlo:ZRODLO+' • stan wiedzy',stan:'policzone',zakres:'sport'}
        }
        let d;try{d=dane()}catch{d=null}
        if(KOREKTA_REKORDU.test(tekst)&&KOREKTA_SLOWA.test(tekst)&&/\d/.test(tekst))
          return {tresc:'Rekordów z rozmowy nie zmieniam: biorę je z zapisów biegów w One. Jeśli któryś zapis jest błędny, popraw ten bieg w dzienniku One, a rekord przeliczy się sam. Zapytaj potem o rekord, to powiem, co stoi w One.',zrodlo:ZRODLO+' • granica',stan:'odmowa',zakres:'pytanie'}
        const okres=d&&O_ILOSC.test(tekst)?okresRoczny(tekst,d.dzis):null
        if(okres){
          let o;try{o=krok(rejestr,'statystyki',{od:okres.od,do:okres.do},{dane:d})}catch{o=null}
          const tresc=o?wynikowa({wynik:o.wynik},glos?'krotka':'normalna'):null
          if(tresc){
            rejestr=o.rejestr
            const pierwszy=d.zapisy.reduce((a,z)=>z.dzien<a?z.dzien:a,'9999-12-31')
            return {tresc:'Okres: '+okres.nazwa+', od '+dataSlowem(okres.od)+' do '+dataSlowem(okres.do)+'. '+tresc+(pierwszy>okres.od&&pierwszy<='9999'?' Dziennik w One zaczyna się '+dataSlowem(pierwszy)+'; wcześniejszych biegów nie widzę.':''),
              zrodlo:ZRODLO+' • statystyki',stan:o.wynik.stan,obliczenie:o.id,zakres:'sport'}
          }
        }
        // „Dlaczego akurat to?” zostaje przy dotychczasowej drodze (why), która pilnuje zgód i granicy wiedzy.
        if(rozpoznaj(tekst,{rejestr,dane:d})?.nazwa==='dlaczego')return null
        let o
        try{o=odpowiedzRozmowy(tekst,{rejestr,dane:d})}catch{o=null}
        if(o&&o.stan!=='nie moje'){
          const tresc=wynikowa(o,glos?'krotka':'normalna')
          if(tresc){
            rejestr=o.rejestr
            return {tresc,zrodlo:ZRODLO+(o.narzedzie?' • '+o.narzedzie:''),stan:o.stan,obliczenie:o.id,zakres:o.wynik?zakresWyniku(o.wynik):'pytanie'}
          }
        }
        // Pozostałe pytania o liczby: port kalkulatora z danymi konta, jak w 1.4.6.
        let p
        try{p=k.odpowiedz(tekst,{watek})}catch{return null}
        if(p.stan==='nie moje'||typeof p.tresc!=='string')return null
        watek=p.watek
        return {tresc:p.tresc,zrodlo:ZRODLO+' • kalkulator',stan:p.stan,zakres:'sport'}
      },
      why({dzien,przesuniecie,dzienTygodnia}={}){
        const dz=Date.parse(source.dzis+'T12:00:00Z'),iso=n=>new Date(dz+n*864e5).toISOString().slice(0,10)
        let d=dzien??(Number.isInteger(przesuniecie)?iso(przesuniecie):null)
        if(!d&&Number.isInteger(dzienTygodnia)){
          const dzis=new Date(dz).getUTCDay(),naprzod=(dzienTygodnia-dzis+7)%7,plan=new Set(source.plan(konto,{od:iso(-7),do:iso(7)}).map(j=>j.data))
          d=plan.has(iso(naprzod))?iso(naprzod):plan.has(iso(naprzod-7))?iso(naprzod-7):iso(naprzod)
        }
        let w
        try{w=k.wywolaj('kalkulator_wyjasnij_jednostke',d?{dzien:d}:{})}catch{return null}
        return w?.stan==='policzone'&&w.wejscie?.jednostka?{wynik:w,zdanie:zdanieDlaczego(w),fakty:faktyDlaczego(w),dzien:w.wejscie.jednostka.dzien,zrodlo:ZRODLO+' • wyjasnij_jednostke'}:null
      },
      check:(wypowiedz,wynik)=>k.sprawdzWypowiedz(wypowiedz,wynik),
      // Wywołanie narzędzia przez model (żywy Haiku): wynik trafia do rejestru, a model dostaje pakiet przycięty do zgód, nie pełny wynik.
      krok(nazwa,argumenty,{zgody={},poziom='normalna'}={}){
        let d;try{d=dane()}catch{d=null}
        const o=krok(rejestr,String(nazwa).replace(/^rozmowa_|^kalkulator_/,''),argumenty,{dane:d})
        rejestr=o.rejestr
        return {id:o.id,pakiet:pakietDlaModelu(o.wynik,{zgody,poziom})}
      },
      narzedzia:(tekst,zgody={})=>{let s=null;try{s=stanWiedzy(dane())}catch{};return dobierzNarzedzia(tekst,{zgody,stan:s,rejestr})},
      stan(){try{return skrotStanu(stanWiedzy(dane()))}catch{return null}},
      // Rejestr w postaci dla modelu: tylko wpisy, na które jest zgoda, bez wątków i argumentów.
      rejestr:(zgody={})=>filtrujRejestr(rejestr,zgody),
      // Ostatnia kontrola żądania: zapis liczby z obliczenia, na którego zakres nie ma zgody, nie może stać nigdzie w treści dla modelu.
      wysylka:(zadanie,zgody={})=>kontrolaWysylki(zadanie,rejestr,zgody),
      wyczysc(){rejestr=nowyRejestr();watek=null}
    }
  }
  return {ports,kalkulator:true,kontrakt:SPORTS_BRAIN_2,narzedzia:narzedziaRozmowy().map(n=>n.name)}
}
