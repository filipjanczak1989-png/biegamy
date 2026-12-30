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
export function pamiecPodreczna({zegar=Date.now,limit=2000,magazyn=null,limitTrwaly=300}={}){
  const m=new Map(),stat={trafienia:0,pudla:0,zapisy:0,odmowy:0,wygasle:0,wstrzymane:0}
  // Trwale zapisywane są wyłącznie odpowiedzi wspólne (wiedza ogólna bez danych osoby). Odpowiedzi osobiste żyją tylko w pamięci procesu.
  let brudna=false,wersja=0,wczytana=!magazyn
  return Object.freeze({stat,
    // sprawdz: kontrola bezpieczeństwa wołana przed oddaniem wpisu. Zwraca powód wstrzymania albo null. Wpis wstrzymany zostaje, ale nie wraca.
    wez(klucz,konto,{sprawdz=null}={}){
      const w=m.get(klucz)
      // Druga kontrola izolacji: wpis osobisty wraca tylko do konta, które go zapisało.
      if(!w||w.konto!==WSPOLNE&&w.konto!==konto){stat.pudla++;return null}
      if(zegar()>=w.do){m.delete(klucz);stat.wygasle++;stat.pudla++;return null}
      if(sprawdz?.(w.wartosc)){stat.wstrzymane++;stat.pudla++;return null}
      stat.trafienia++
      m.delete(klucz);m.set(klucz,w)
      return w.wartosc
    },
    zapisz(klucz,konto,klasa,wartosc){
      const k=Object.hasOwn(KLASY,klasa)?KLASY[klasa]:null
      if(!k?.zapis||!klucz.startsWith((klasa==='wspolna'||klasa==='dzwiek'?WSPOLNE:konto)+'|')){stat.odmowy++;return false}
      m.set(klucz,{konto:klasa==='wspolna'||klasa==='dzwiek'?WSPOLNE:konto,do:zegar()+k.ttl,wartosc})
      stat.zapisy++
      if(klasa==='wspolna')brudna=true
      while(m.size>limit)m.delete(m.keys().next().value)
      return true
    },
    // Usunięcie pamięci konta czyści też jego wpisy.
    usunKonto(konto){let n=0;for(const [k,w] of m)if(w.konto===konto){m.delete(k);n++}return n},
    async wczytaj(){
      if(!magazyn||wczytana)return true
      try{
        const r=await magazyn.czytaj('cache',WSPOLNE)
        for(const w of r?.dane?.wpisy??[])if(typeof w?.k==='string'&&w.k.startsWith(WSPOLNE+'|wspolna|')&&typeof w.wartosc==='string'&&!m.has(w.k))m.set(w.k,{konto:WSPOLNE,do:w.do,wartosc:w.wartosc})
        wersja=r?.wersja??0;wczytana=true
        return true
      }catch(e){if(e?.rodzaj==='uszkodzony'){wersja=-1;wczytana=true}return false}
    },
    async utrwal(){
      if(!magazyn||!brudna)return true
      const moje=()=>[...m].filter(([k,w])=>w.konto===WSPOLNE&&k.startsWith(WSPOLNE+'|wspolna|')&&zegar()<w.do).slice(-limitTrwaly).map(([k,w])=>({k,do:w.do,wartosc:w.wartosc}))
      for(let i=0;i<3;i++){
        try{wersja=(await magazyn.zapisz('cache',WSPOLNE,{schemat:1,wpisy:moje()},wersja)).wersja;brudna=false;return true}
        catch(e){
          if(e?.rodzaj!=='konflikt')return false
          try{const r=await magazyn.czytaj('cache',WSPOLNE);for(const w of r?.dane?.wpisy??[])if(!m.has(w.k))m.set(w.k,{konto:WSPOLNE,do:w.do,wartosc:w.wartosc});wersja=r?.wersja??0}catch{return false}
        }
      }
      return false
    },
    rozmiar:()=>m.size,
    skutecznosc:()=>stat.trafienia+stat.pudla?stat.trafienia/(stat.trafienia+stat.pudla):0
  })
}
// Klucz nagrania: zależy wyłącznie od wypowiadanego tekstu, głosu i wersji silnika. Tekst z danymi osoby dostaje konto w kluczu.
export const kluczDzwieku=({mowa,glos,silnik,konto=null})=>(konto??WSPOLNE)+'|dzwiek|'+skrot(JSON.stringify([mowa,glos,silnik]))
