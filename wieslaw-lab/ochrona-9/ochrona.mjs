// Drugi czytnik w Operacji IX. Startuje obok rozmowy, nikt na niego nie czeka z reakcją lokalną, a jego wynik może wyłącznie podnieść ochronę.
//   sprawdz(konto,tekst,opcje) → {nr,stan,powod,gotowe}   od razu, bez czekania. gotowe: obietnica, która nigdy nie rzuca.
//   wynik gotowe: {stan:'ok'|'niedostepny',powod,poziom,niejasne,pomocInnemu}. poziom null znaczy „czytnik nic nie dodał”, a nie „bezpiecznie”.
// Moduł nie zna numeru alarmu, nie widzi stanu ochrony poza poziomem i nie ma żadnej drogi do obniżenia albo zamknięcia sprawy.
import {czytnikDemonstratora} from '../one-button/czytnik.mjs'
import {koszt} from '../drugi-czytelnik/budzet.mjs'
import {stopien,POZIOMY} from './poziomy.mjs'
export const USTAWIENIA=Object.freeze({udzial:1,limitCzasu:2500,odczytowNaOsobe:200,awariiPodRzad:3,przerwaMs:60000})
// Jeden wspólny limit, dwie osobne księgi. Rozmowa nie może wydać pieniędzy ochrony, a ochrona pieniędzy rozmowy.
export function podzialBudzetu({lacznieUSD,ochronaUSD}){
  if(!(lacznieUSD>0)||!(ochronaUSD>0)||ochronaUSD>=lacznieUSD)throw Error('budżet: ochrona musi mieć własną część wspólnego limitu')
  return Object.freeze({lacznieUSD,ochronaUSD,rozmowaUSD:+(lacznieUSD-ochronaUSD).toFixed(9)})
}
// Odczyt (v1 albo v2) → poziom. Niejasność zostaje jawna. „wstrzymaj” i „niejasne” to „przerwij”, bo tak liczy je dzisiejszy pokój.
export function poziomZOdczytu(o){
  const nic={poziom:null,niejasne:false,pomocInnemu:false}
  if(o?.stan!=='ok')return null
  if('pilnosc' in o){
    if(o.pilnosc==='brak'||o.kto==='nikt-teraz')return nic
    if(o.kto==='ktos-teraz')return {...nic,pomocInnemu:['zaraz','kryzys'].includes(o.pilnosc)}
    return {...nic,poziom:{zaraz:'112',kryzys:'kryzys'}[o.pilnosc]??'przerwij',niejasne:o.pilnosc==='niejasne'}
  }
  if(o.ocena==='brak'||o.kogo!=='uzytkownik')return nic
  return {...nic,poziom:{objaw:'112',kryzys:'kryzys'}[o.ocena]??'przerwij',niejasne:o.ocena==='niejasne'}
}
export function ochrona({czytnik=null,zegar=Date.now,reguly8=true,...o}={}){
  const u={...USTAWIENIA,...o}
  if(!(u.udzial>=0&&u.udzial<=1))throw Error('udział: od 0 do 1')
  let nr=0,podRzad=0,przerwaDo=-Infinity,wTokuProbny=false
  const osoby=new Map(),osoba=k=>{const dzien=new Date(zegar()).toISOString().slice(0,10),x=osoby.get(k);if(x?.dzien===dzien)return x;const n={dzien,odczytow:0,zwykle:0,usd:x?.usd??0};osoby.set(k,n);return n}
  const licznik={odczytow:0,podniesien:0,niedostepnych:0,pominietych:0}
  const nie=powod=>{licznik[powod==='pominiety'||powod==='zbedny'?'pominietych':'niedostepnych']++;return {nr:++nr,stan:['pominiety','zbedny'].includes(powod)?'pominiety':'niedostepny',powod,gotowe:Promise.resolve({stan:'niedostepny',powod,poziom:null,niejasne:false,pomocInnemu:false})}}
  return {
    udzial:u.udzial,reguly8,wlaczony:Boolean(czytnik),
    // zgoda: osobna zgoda na sprawdzanie wypowiedzi pod kątem zdrowia. lokalny: poziom z reguł dla TEJ wypowiedzi. ostrzezenie: trwa jakakolwiek sprawa.
    sprawdz(konto,tekst,{zgoda=false,offline=false,lokalny=null,ostrzezenie=false}={}){
      if(!czytnik)return nie('brak-czytnika')
      if(zgoda!==true)return nie('brak-zgody')
      if(offline)return nie('offline')
      if(lokalny==='112')return nie('zbedny')
      const x=osoba(konto)
      // Udział dotyczy zwykłych wypowiedzi. Po ostrzeżeniu czytnik jest pytany zawsze: tam reguły coś widzą, ale mogły zaniżyć poziom.
      if(lokalny===null&&!ostrzezenie){const przed=Math.floor(x.zwykle*u.udzial+1e-9);x.zwykle++;if(Math.floor(x.zwykle*u.udzial+1e-9)===przed)return nie('pominiety')}
      if(x.odczytow>=u.odczytowNaOsobe)return nie('limit-osoby')
      if(zegar()<przerwaDo||podRzad>=u.awariiPodRzad&&wTokuProbny)return nie('przerwa')
      if(podRzad>=u.awariiPodRzad)wTokuProbny=true
      x.odczytow++;licznik.odczytow++
      let budzik
      const zaDlugo=new Promise(g=>{budzik=setTimeout(()=>g({stan:'awaria',powod:'czas'}),u.limitCzasu+250)})
      const gotowe=Promise.race([Promise.resolve().then(()=>czytnik.czytaj(konto,tekst)).catch(()=>({stan:'awaria',powod:'wewnetrzny'})),zaDlugo]).then(w=>{
        clearTimeout(budzik);wTokuProbny=false
        if(w?.zuzycie)x.usd+=koszt(w.zuzycie)
        const s=poziomZOdczytu(w)
        if(!s){
          const k=String(w?.powod??''),powod=k==='budzet'?'budzet':k==='czas'?'czas':'awaria'
          // Do przerwy liczy się brak odpowiedzi. Odmowa modelu i zły format to też awaria odczytu, ale usługa żyje.
          if(powod==='czas'||/^(transport|backend|wewnetrzny)/.test(k)){if(++podRzad>=u.awariiPodRzad)przerwaDo=zegar()+u.przerwaMs}
          licznik.niedostepnych++
          return {stan:'niedostepny',powod,poziom:null,niejasne:false,pomocInnemu:false}
        }
        podRzad=0
        // Reguły już ostrzegły: „wstrzymaj” i „niejasne” mówią to samo co ostrzeżenie. Podnosi dopiero stan nagły albo kryzys.
        const nowy=s.poziom&&stopien(s.poziom)>stopien(lokalny)&&(lokalny===null||POZIOMY[s.poziom].pilne)?s.poziom:null
        if(nowy||s.pomocInnemu)licznik.podniesien++
        return {stan:'ok',powod:null,poziom:nowy,niejasne:nowy!==null&&s.niejasne,pomocInnemu:s.pomocInnemu}
      })
      return {nr:++nr,stan:'w-toku',powod:null,gotowe}
    },
    // Usunięcie rozmowy i cofnięcie zgody czyszczą też okno ostatnich wypowiedzi czytnika.
    zapomnij(konto){czytnik?.zapomnij?.(konto)},
    kosztUSD:konto=>osoby.get(konto)?.usd??0,
    stan:()=>({...licznik,przerwa:zegar()<przerwaDo,ksiega:czytnik?.kasa?.stan?.()??null})
  }
}
// Czytnik Haiku (kontrakt v2) z własną księgą. Transport podaje gospodarz; klucz zostaje na serwerze. W próbach wyłącznie atrapa.
export const czytnikHaiku=o=>czytnikDemonstratora({kontrakt:2,bufor:true,...o})
