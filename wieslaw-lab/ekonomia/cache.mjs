// Pamięć podręczna odpowiedzi i wygenerowanego dźwięku. Klucz zawsze niesie: konto (albo znak „wspólne”), zamiar, parametry,
// wersję danych, wersję planu, styl i wersję banku tekstów. Zmiana danych albo planu zmienia klucz, więc stara odpowiedź nie wróci.
// Klasy prywatności: 'zdrowie' nie jest zapisywana nigdy, 'osobista' tylko dla swojego konta, 'wspolna' (wiedza ogólna bez danych osoby) dla wszystkich.
import {skrot} from '../rdzen/tekst.mjs'

export const KLASY=Object.freeze({zdrowie:{zapis:false,ttl:0},osobista:{zapis:true,ttl:6*3600000},wspolna:{zapis:true,ttl:30*86400000},dzwiek:{zapis:true,ttl:180*86400000}})
export const WSPOLNE='*'
export function kluczOdpowiedzi({konto,klasa,zamiar,param,wersja,styl,dzis,wersjaBanku=1}){
  if(klasa==='osobista'&&(!konto||konto===WSPOLNE))throw Error('Odpowiedź osobista bez konta')
  const kto=klasa==='wspolna'?WSPOLNE:konto
  // Odpowiedź osobista zależy od dnia („dziś”, „wczoraj”), dlatego dzień jest częścią klucza.
  return kto+'|'+klasa+'|'+skrot(JSON.stringify([zamiar,param,klasa==='wspolna'?null:wersja,klasa==='wspolna'?null:dzis,styl,wersjaBanku]))
}
export function pamiecPodreczna({zegar=Date.now,limit=2000}={}){
  const m=new Map(),stat={trafienia:0,pudla:0,zapisy:0,odmowy:0,wygasle:0}
  return Object.freeze({stat,
    wez(klucz,konto){
      const w=m.get(klucz)
      // Druga kontrola izolacji: wpis osobisty wraca tylko do konta, które go zapisało.
      if(!w||w.konto!==WSPOLNE&&w.konto!==konto){stat.pudla++;return null}
      if(zegar()>=w.do){m.delete(klucz);stat.wygasle++;stat.pudla++;return null}
      stat.trafienia++
      m.delete(klucz);m.set(klucz,w)
      return w.wartosc
    },
    zapisz(klucz,konto,klasa,wartosc){
      const k=Object.hasOwn(KLASY,klasa)?KLASY[klasa]:null
      if(!k?.zapis||!klucz.startsWith((klasa==='wspolna'||klasa==='dzwiek'?WSPOLNE:konto)+'|')){stat.odmowy++;return false}
      m.set(klucz,{konto:klasa==='wspolna'||klasa==='dzwiek'?WSPOLNE:konto,do:zegar()+k.ttl,wartosc})
      stat.zapisy++
      while(m.size>limit)m.delete(m.keys().next().value)
      return true
    },
    // Usunięcie pamięci konta czyści też jego wpisy.
    usunKonto(konto){let n=0;for(const [k,w] of m)if(w.konto===konto){m.delete(k);n++}return n},
    rozmiar:()=>m.size,
    skutecznosc:()=>stat.trafienia+stat.pudla?stat.trafienia/(stat.trafienia+stat.pudla):0
  })
}
// Klucz nagrania: zależy wyłącznie od wypowiadanego tekstu, głosu i wersji silnika. Tekst z danymi osoby dostaje konto w kluczu.
export const kluczDzwieku=({mowa,glos,silnik,konto=null})=>(konto??WSPOLNE)+'|dzwiek|'+skrot(JSON.stringify([mowa,glos,silnik]))
