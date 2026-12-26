// Przebieg treningu przed lustrem i na tablecie przy stanowisku. Czysty automat: stan, zdarzenie, godzina → nowy stan.
//
//   wybor → prezentacja → odliczanie → seria → zapis → przerwa → prezentacja … → podsumowanie → koniec
//   pauza zatrzymuje każdy etap. zakoncz działa z każdego etapu i zawsze zapisuje to, co już zrobione.
//
// Dwie zasady bezpieczeństwa: serię zaczyna człowiek, nigdy upływ przerwy, a powtórzenia zatwierdza człowiek, nigdy licznik.
// Automat nie ocenia techniki. Licznik lustra podaje liczbę powtórzeń i to, na ile jest jej pewny.
import {wymagaj,pola,liczba,zListy} from './wspolne.mjs'
import {RUCH,zamienniki,rpe} from './ruch.mjs'

export const ETAPY=Object.freeze({wybor:'Wybór treningu',prezentacja:'Pokaz ćwiczenia',odliczanie:'Odliczanie',seria:'Seria',zapis:'Zapis serii',przerwa:'Przerwa',pauza:'Pauza',podsumowanie:'Podsumowanie',koniec:'Koniec'})
export const ODLICZANIE_MS=5000,BEZCZYNNOSC_MS=600000,PODSUMOWANIE_MS=60000,PEWNOSC=60
const CZYNNOSCI={wybierz:'plan',gotowe:'',stoj:'',koniecSerii:'',zapisz:'',dalej:'',dluzej:'',pomin:'',pominCwiczenie:'',zamien:'nazwa',pauza:'',wznow:'',zakoncz:'',potwierdz:'',popraw:'powt'}
export const nowa=teraz=>({etap:'wybor',nr:0,od:teraz,do:null,licznik:null,pewnosc:null,czas:null,wyniki:[],pominiete:0,wroc:null,ruch:teraz,start:null,przerwana:false,dluzej:0})
const na=(s,etap,teraz,do_=null,z={})=>({...s,etap,od:teraz,do:do_,...z})
const pokaz=(s,teraz)=>na(s,'prezentacja',teraz,null,{licznik:null,pewnosc:null,czas:null,dluzej:0})
function poSerii(s,serie,teraz){
  const x=serie[s.nr],nr=s.nr+1
  if(nr>=serie.length)return na({...s,nr},'podsumowanie',teraz,teraz+PODSUMOWANIE_MS)
  return x.przerwa?na({...s,nr},'przerwa',teraz,teraz+x.przerwa*1000,{licznik:null,pewnosc:null,czas:null,dluzej:0}):pokaz({...s,nr},teraz)
}
// To, co dzieje się samo z upływem czasu. Wynik nie zależy od tego, jak często ktoś pyta.
export function czas(s,serie,teraz){
  for(let i=0;i<8;i++){
    if(s.etap==='koniec')return s
    const do_=s.do,cisza=Math.max(s.ruch,s.od)+BEZCZYNNOSC_MS
    if(do_===null){
      if(s.etap==='podsumowanie'||teraz<cisza)return s
      s=na({...s,wroc:null,przerwana:true},'podsumowanie',cisza,cisza+PODSUMOWANIE_MS);continue
    }
    if(teraz<do_)return s
    if(s.etap==='odliczanie')s=na(s,'seria',do_,serie[s.nr].sekundy===null?null:do_+serie[s.nr].sekundy*1000,{licznik:0})
    else if(s.etap==='seria')s=na(s,'zapis',do_,null,{czas:serie[s.nr].sekundy})
    else if(s.etap==='przerwa')s=pokaz(s,do_)
    else s=na(s,'koniec',do_)
  }
  return s
}
export function krok(s0,serie,q,teraz,{wolne=null}={}){
  zListy(q.co,Object.keys(CZYNNOSCI))
  pola(q,'co '+CZYNNOSCI[q.co],q.co==='zapisz'?'powt sekundy kg rir rpe':'')
  let s={...czas(s0,serie,teraz),ruch:teraz}
  const x=serie[s.nr],w=(...e)=>wymagaj(e.includes(s.etap),409,'Tego nie można teraz zrobić. Trwa: '+ETAPY[s.etap].toLocaleLowerCase('pl')+'.')
  switch(q.co){
    case 'wybierz':w('wybor');return pokaz({...s,start:teraz},teraz)
    case 'gotowe':w('prezentacja');return na(s,'odliczanie',teraz,teraz+ODLICZANIE_MS)
    case 'stoj':w('odliczanie');return pokaz(s,teraz)
    case 'koniecSerii':w('seria');return na(s,'zapis',teraz,null,{czas:x.sekundy===null?null:Math.max(1,Math.min(x.sekundy,Math.round((teraz-s.od)/1000)))})
    case 'popraw':w('seria','zapis');return {...s,licznik:liczba(q.powt,0,200),pewnosc:100}
    case 'zapisz':{
      w('zapis')
      const zCzasem=x.sekundy!==null,powt=zCzasem?null:liczba(q.powt,0,200),sek=zCzasem?liczba(q.sekundy??s.czas,1,3600):null
      wymagaj(q.kg===undefined||q.kg===null||typeof q.kg==='number'&&q.kg>=0&&q.kg<=600&&Math.round(q.kg*2)===q.kg*2,400,'Ciężar podaje się co pół kilograma.')
      wymagaj(q.rir===undefined||q.rpe===undefined,400,'Podaj RIR albo RPE, nie oba naraz.')
      const rir=q.rpe!==undefined&&q.rpe!==null?10-liczba(q.rpe,5,10):q.rir===undefined||q.rir===null?null:liczba(q.rir,0,5),kg=q.kg===undefined?x.kg:q.kg
      return poSerii(powt===0?{...s,pominiete:s.pominiete+1}:{...s,wyniki:[...s.wyniki,[x.nazwa,powt,kg,sek,rir]]},serie,teraz)
    }
    case 'dalej':w('przerwa');return pokaz(s,teraz)
    case 'dluzej':w('przerwa');wymagaj(s.dluzej<8,409);return {...s,do:s.do+15000,dluzej:s.dluzej+1}
    case 'pomin':w('prezentacja','przerwa');return s.nr+1>=serie.length?na({...s,nr:s.nr+1,pominiete:s.pominiete+1},'podsumowanie',teraz,teraz+PODSUMOWANIE_MS):pokaz({...s,nr:s.nr+1,pominiete:s.pominiete+1},teraz)
    case 'pominCwiczenie':{
      w('prezentacja','przerwa')
      let nr=s.nr;while(nr<serie.length&&serie[nr].nazwa===x.nazwa&&serie[nr].blok===x.blok)nr++
      const z={...s,nr,pominiete:s.pominiete+nr-s.nr}
      return nr>=serie.length?na(z,'podsumowanie',teraz,teraz+PODSUMOWANIE_MS):pokaz(z,teraz)
    }
    // Zamiana dotyczy pozostałych serii. Ciężar z innego ćwiczenia nie przechodzi na nowe.
    case 'zamien':{
      w('prezentacja','przerwa')
      wymagaj(zamienniki(x.nazwa,wolne).some(z=>z.nazwa===q.nazwa),409,'To ćwiczenie nie zastępuje tego z planu.')
      serie.forEach((y,i)=>{if(i>=s.nr&&y.nazwa===x.nazwa)serie[i]={...y,nazwa:q.nazwa,zamiast:x.nazwa,kg:null}})
      return pokaz(s,teraz)
    }
    case 'pauza':wymagaj(!['wybor','pauza','podsumowanie','koniec'].includes(s.etap),409);return {...s,wroc:{etap:s.etap,zostalo:s.do===null?null:s.do-teraz,minelo:teraz-s.od},etap:'pauza',od:teraz,do:null}
    case 'wznow':{w('pauza');const p=s.wroc,z={...s,wroc:null};return p.etap==='odliczanie'||p.etap==='seria'?pokaz(z,teraz):{...z,etap:p.etap,od:teraz-p.minelo,do:p.zostalo===null?null:teraz+p.zostalo}}
    case 'zakoncz':wymagaj(!['podsumowanie','koniec'].includes(s.etap),409);return na({...s,wroc:null,przerwana:s.nr<serie.length},'podsumowanie',teraz,teraz+PODSUMOWANIE_MS)
    case 'potwierdz':w('podsumowanie');return na(s,'koniec',teraz)
  }
}
// Liczba z lustra. Poza serią nic nie znaczy, a niepewna liczba nie trafia do licznika.
export function licz(s0,serie,{powtorzen,pewnosc},teraz){
  const s=czas(s0,serie,teraz)
  if(s.etap!=='seria'||s.pewnosc===100)return s
  return {...s,ruch:teraz,pewnosc,...(pewnosc>=PEWNOSC?{licznik:Math.min(200,powtorzen)}:{})}
}
export function podsumuj(s,serie){
  const p=s.wyniki
  return {serii:p.length,zPlanu:serie.length,powtorzen:p.reduce((n,x)=>n+(x[1]??0),0),kg:Math.round(p.reduce((n,x)=>n+(x[1]&&x[2]?x[1]*x[2]:0),0)),sekundPracy:p.reduce((n,x)=>n+(x[3]??0),0),minut:s.start===null?0:Math.max(1,Math.round(((s.etap==='koniec'||s.etap==='podsumowanie'?s.od:s.ruch)-s.start)/60000)),cwiczen:new Set(p.map(x=>x[0])).size,przerwana:s.przerwana}
}
// Co pokazuje ekran przy stanowisku. Stoi przy ludziach, więc nie ma tu historii, rekordów ani uwag do ćwiczeń.
export function widok(s,serie,teraz,{plany=[],wolne=null,katalog=RUCH}={}){
  const x=serie[s.nr],o={etap:s.etap,opisEtapu:ETAPY[s.etap],seria:Math.min(s.nr+1,serie.length),serii:serie.length,zostaloMs:s.do===null?null:Math.max(0,s.do-teraz),trwaMs:Math.max(0,teraz-s.od)}
  if(s.etap==='wybor')return {...o,plany}
  if(['podsumowanie','koniec'].includes(s.etap))return {...o,podsumowanie:podsumuj(s,serie)}
  const r=katalog[x.nazwa],nast=serie.slice(s.nr+1).find(y=>y.nazwa!==x.nazwa)
  return {...o,cwiczenie:{nazwa:x.nazwa,wzorzec:r.wzorzec,opis:r.opis,uwaga:r.uwaga,...(x.zamiast?{zamiast:x.zamiast}:{})},cel:{powt:x.powt,sekundy:x.sekundy,kg:x.kg,rir:x.rir,rpe:rpe(x.rir)},runda:x.runda,rund:x.rund,uklad:x.uklad,
    licznik:s.licznik,pewnosc:s.pewnosc,niepewny:s.pewnosc!==null&&s.pewnosc<PEWNOSC,czas:s.czas,nastepne:nast?.nazwa??null,...(['prezentacja','przerwa'].includes(s.etap)?{zamienniki:zamienniki(x.nazwa,wolne).filter(z=>z.teraz!==false).map(z=>z.nazwa)}:{}),...(s.etap==='pauza'?{pauzaW:s.wroc.etap}:{})}
}
