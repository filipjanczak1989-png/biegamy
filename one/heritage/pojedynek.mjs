import {typBiegu} from './typ.mjs'
import {wynik} from './postep.mjs'
import {wymagaj} from './reguly.mjs'

// Wywoływane wewnątrz serwera One. Dane po decyzji o duplikacie nie opuszczają dostawcy.
export function punkty(importy,{tryb,start,koniec},teraz){
  wymagaj(!importy.para&&Number.isSafeInteger(importy.wersja)&&importy.wersja>=0)
  const ids=new Set()
  const zmiany=importy.wpisy.map((w,i)=>{
    const klucz=JSON.stringify([w.dostawca,w.id])
    wymagaj(!ids.has(klucz)&&['gps','sprzet','recznie'].includes(w.zrodlo))
    ids.add(klucz)
    return {id:String(i),wersja:1,typ:w.dostawca==='fit'?typBiegu(w):(w.typ??'Spokojny'),metry:w.metry,sekundy:w.czas,
      utc:w.utc,zrodlo:w.zrodlo,aktywna:true}
  })
  return {wynik:wynik(tryb,zmiany,start,koniec,teraz),wersja:importy.wersja}
}

// Oba wyniki pochodzą z jednego odczytu uprawnień każdej strony.
// Ponowna kontrola przed COMMIT wykrywa zmianę roli, wyniku lub wersji.
export function paraWynikow(port,s,p,d,teraz){
  const odmowa=()=>{throw Object.assign(Error('Brak zgody na wynik'),{kod:403})}
  if(!port||d.stan!=='trwa'||![d.od,d.do].includes(p.kto)||d.od===d.do||
    !d.zgodaAutora||!d.zgodaAdresata)odmowa()
  const {id,od,do:adresat,tryb,start,koniec}=d
  const zakres=Object.freeze({org:p.org,id,od,do:adresat,tryb,start,koniec})
  function odczyt(){
    const lista=port(s,zakres,teraz)
    wymagaj(Array.isArray(lista)&&lista.length===2)
    return lista.map((w,i)=>{
      if(w.org!==p.org||w.konto!==[od,adresat][i]||w.id!==id||w.dostep!==true)odmowa()
      wymagaj(Number.isSafeInteger(w.wersja)&&w.wersja>=0&&Number.isFinite(w.wynik)&&w.wynik>=0)
      return [w.wersja,w.wynik]
    })
  }
  const oba=odczyt()
  const sprawdz=p.sprawdz
  p.sprawdz=()=>{
    sprawdz()
    if(JSON.stringify(odczyt())!==JSON.stringify(oba))throw Object.assign(Error('Korekta w trakcie oceny'),{kod:409})
    sprawdz()
  }
  return oba.map(x=>x[1])
}
