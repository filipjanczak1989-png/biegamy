// Po stronie hosta. Wejście pochodzi z bieżącego widoku, nigdy z tekstu użytkownika
// lub modelu. Żaden identyfikator nie stanowi uprawnienia do odczytu.
import {dlaPowierzchni,NA_SWOIM_EKRANIE,ZATRZYMAJ_SIE} from '../czeslaw/kontrakty.mjs'
const mapowanie={
 dzien:['ogolne','one'],plan:['kalendarz','one'],dziennik:['trening','one'],
 analiza:['trening','one'],profil:['profil','one'],trener:['panel','one'],
 zywnosc:['ogolne','one'],world:['ogolne','world'],stadion:['trening','world'],
 mirror:['studio','lustro'],studio:['studio','studio-os'],miasto:['ogolne','one'],
 telefon:['ogolne','one'],postac:['ogolne','one'],recepcja:['studio','recepcja']
}
export const ekrany=Object.freeze(Object.keys(mapowanie))
const wspolne=new Set(['mirror','recepcja','stadion'])
export function kontekst(ekran,wybor={}){
 if(!Object.hasOwn(mapowanie,ekran)||!wybor||typeof wybor!=='object'||Array.isArray(wybor))return null
 const [miejsce,powierzchnia]=mapowanie[ekran]
 const dozwolone={analiza:['odSek','doSek'],stadion:['pozostalo','tempo'],mirror:['przerwaSek'],plan:['dzien']}
 if(Object.keys(wybor).some(k=>!dozwolone[ekran]?.includes(k)))return null
 const liczba=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
 if(ekran==='analiza'&&Object.keys(wybor).length&&(!liczba(wybor.odSek,86400)||!liczba(wybor.doSek,86400)||wybor.odSek>=wybor.doSek))return null
 if('dzien' in wybor&&!(typeof wybor.dzien==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(wybor.dzien)&&Number.isFinite(Date.parse(wybor.dzien))&&new Date(wybor.dzien).toISOString().startsWith(wybor.dzien)))return null
 for(const [k,max] of Object.entries({przerwaSek:7200,pozostalo:1000,tempo:7200}))if(k in wybor&&!liczba(wybor[k],max))return null
 if(wybor.tempo===0)return null
 return {wersja:1,ekran,miejsce,powierzchnia,wspolny:wspolne.has(ekran),wybor:{...wybor}}
}
export function przekaz(ekran,odpowiedz,{grupa=false}={}){
 const k=kontekst(ekran)
 if(!k)return null
 const w=dlaPowierzchni(odpowiedz,k.powierzchnia)
 if(!w)return null
 if(grupa||k.wspolny)return {tresc:odpowiedz.pilne?ZATRZYMAJ_SIE:NA_SWOIM_EKRANIE,zrodlo:'brak'}
 return w
}
