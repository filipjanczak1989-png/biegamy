// Wymienny adapter modeli językowych. Aplikacja zna tylko `wywolaj(zadanie)` i wynik {tekst, zuzycie, model, symulacja}.
// Opisy dostawców (kształt żądania Claude Haiku i Bielika) pochodzą z One: one/modele/dostawcy.mjs. Tu jest to, czego tam nie ma:
// transport, rozliczenie tokenów, klasy błędów, limit czasu i symulator do prób. Zmiana modelu to inna nazwa w konfiguracji.
// Domyślnie nic nie wychodzi do sieci. Prawdziwy transport trzeba podać jawnie i osobno włączyć płatne wywołania.
import {DOSTAWCY,tresc} from '../../one/modele/dostawcy.mjs'
import {CENNIK,ZNAKOW_NA_TOKEN} from '../../one/modele/koszt.mjs'
import {trescRozmowy} from '../rozmowa/ogolna.mjs'
// Zadanie 'rozmowa' (pytania spoza sportu). One zna dziś tylko cele 'rozumienie' i 'wypowiedz', więc kształt żądania jest tu,
// zbudowany tak samo jak w one/modele/dostawcy.mjs. Propozycja przeniesienia do One: dokumenty/PROPOZYCJE.md.
function zapytanieRozmowy(nazwa,z,model){
  const t=trescRozmowy(z)
  if(nazwa==='bielik')return {model,stream:false,messages:[{role:'system',content:t.system},{role:'user',content:t.uzytkownik}],options:{temperature:.5,num_predict:t.limit,num_ctx:4096}}
  return {model,max_tokens:t.limit,system:[{type:'text',text:t.system,cache_control:{type:'ephemeral'}}],messages:[{role:'user',content:t.uzytkownik}],thinking:{type:'disabled'},output_config:{effort:'low'}}
}

export class BladModelu extends Error{constructor(rodzaj,opis=''){super('Model: '+rodzaj+(opis?' ('+opis+')':''));this.rodzaj=rodzaj}}
export const RODZAJE_BLEDOW=Object.freeze(['wylaczony','brak-sieci','czas','limit','przeciazenie','odmowa','niepelna','klucz','zadanie'])
export const tokeny=t=>Math.ceil(String(t).length/ZNAKOW_NA_TOKEN)
// Poniżej tej długości stałej części dostawca nie zapisuje jej w pamięci podręcznej (dokumentacja prompt caching, grudzień 2026).
export const MIN_PAMIECI_TOKENOW=512

export const CENNIKI=Object.freeze({
  'claude-haiku':{...CENNIK,pamiecZapis1h:CENNIK.wejscie*2,zrodlo:'https://platform.claude.com/docs/en/about-claude/pricing'},
  bielik:{dzien:CENNIK.dzien,model:'bielik (własny sprzęt)',wejscie:0,wyjscie:0,pamiecOdczyt:0,pamiecZapis:0,kursNBP:CENNIK.kursNBP,zrodlo:'model lokalny, koszt to prąd i sprzęt'},
  atrapa:{dzien:CENNIK.dzien,model:'atrapa',wejscie:0,wyjscie:0,pamiecOdczyt:0,pamiecZapis:0,kursNBP:CENNIK.kursNBP,zrodlo:'symulacja'}
})
export const kosztUSD=(z,c)=>((z.wejscie??0)*c.wejscie+(z.wyjscie??0)*c.wyjscie+(z.pamiecOdczyt??0)*c.pamiecOdczyt+(z.pamiecZapis??0)*c.pamiecZapis)/1e6

function zuzycieZOdpowiedzi(nazwa,o,zapytanie){
  if(nazwa==='claude-haiku'&&o?.usage)return {wejscie:o.usage.input_tokens??0,wyjscie:o.usage.output_tokens??0,pamiecOdczyt:o.usage.cache_read_input_tokens??0,pamiecZapis:o.usage.cache_creation_input_tokens??0,zmierzone:true}
  if(nazwa==='bielik'&&Number.isFinite(o?.prompt_eval_count))return {wejscie:o.prompt_eval_count,wyjscie:o.eval_count??0,pamiecOdczyt:0,pamiecZapis:0,zmierzone:true}
  return {wejscie:tokeny(JSON.stringify(zapytanie)),wyjscie:0,pamiecOdczyt:0,pamiecZapis:0,zmierzone:false}
}

// nazwa: 'claude-haiku' | 'bielik' | dowolny wpis z DOSTAWCY. transport(zapytanie,{sygnal}) → surowa odpowiedź dostawcy.
export function adapter(nazwa,{transport=null,model=null,limitCzasu={rozumienie:2500,wypowiedz:3500,rozmowa:5000},zegar=Date.now,symulacja=false}={}){
  const d=Object.hasOwn(DOSTAWCY,nazwa)?DOSTAWCY[nazwa]:null
  if(!d)throw new BladModelu('zadanie','nieznany dostawca '+nazwa)
  // Koszt liczony zawsze według cennika dostawcy. W symulacji to koszt, który BYŁBY poniesiony: nic nie jest płacone.
  const cennik=CENNIKI[nazwa]??CENNIKI.atrapa
  return Object.freeze({nazwa,rodzaj:d.rodzaj,model:(symulacja?'symulacja:':'')+(model??d.model),symulacja,cennik,
    podglad:zadanie=>zadanie.cel==='rozmowa'?zapytanieRozmowy(nazwa,zadanie,model??d.model):d.zapytanie(zadanie,model??undefined),
    async wywolaj(zadanie){
      if(typeof transport!=='function')throw new BladModelu('wylaczony','brak transportu')
      const zapytanie=zadanie.cel==='rozmowa'?zapytanieRozmowy(nazwa,zadanie,model??d.model):d.zapytanie(zadanie,model??undefined),od=zegar(),ster=new AbortController(),ms=limitCzasu[zadanie.cel]??3000
      let stoper
      const czas=new Promise((_,odrzuc)=>{stoper=setTimeout(()=>{ster.abort();odrzuc(new BladModelu('czas',ms+' ms'))},ms)})
      let o
      try{o=await Promise.race([transport(zapytanie,{sygnal:ster.signal}),czas])}
      catch(e){throw e instanceof BladModelu?e:new BladModelu(e?.name==='AbortError'?'czas':'brak-sieci',String(e?.message??e).slice(0,80))}
      finally{clearTimeout(stoper)}
      if(o?.stop_reason==='refusal')throw new BladModelu('odmowa')
      const tekst=d.odczytaj(o)
      if(tekst===null||tekst==='')throw new BladModelu('niepelna',o?.stop_reason??'')
      const zuzycie=zuzycieZOdpowiedzi(nazwa,o,zapytanie)
      if(!zuzycie.zmierzone)zuzycie.wyjscie=tokeny(tekst)
      return {tekst,zuzycie,usd:kosztUSD(zuzycie,cennik),model:(symulacja?'symulacja:':'')+(model??d.model),czasMs:zegar()-od,symulacja,platne:!symulacja}
    }})
}

// Zadanie w kształcie, którego oczekuje tresc() z One. Instrukcja jest stała, żeby stała część zapytania trafiała do pamięci podręcznej dostawcy.
export const INSTRUKCJA='Odpowiadaj wyłącznie w ramach podanego zadania.'
export const zadanieRozumienia=(tury,pytanie)=>({cel:'rozumienie',instrukcja:INSTRUKCJA,rekordy:tury,pytanie:{tekst:pytanie}})
export const zadanieWypowiedzi=(pytanie,fakty)=>({cel:'wypowiedz',instrukcja:INSTRUKCJA,rekordy:fakty.map(fakt=>({fakt})),pytanie:{tekst:pytanie}})
export {tresc}
