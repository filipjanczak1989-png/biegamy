// Ochrona IX w serwerze laboratoryjnym. Samo nie uruchamia serwera: node wieslaw-4/serwer.mjs --ochrona [--atrapa-czytnika] [--open]
// Pliki reguł są podawane przeglądarce bez zmian, żeby karta miała te same reguły co serwer, także gdy serwera nie ma.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {ochrona,czytnikHaiku,podzialBudzetu} from './ochrona.mjs'
const BAZA=new URL('../../',import.meta.url)
export function plikiReguly(start='wieslaw-lab/ochrona-9/lokalne.mjs'){
  const m=new Map(),czekaja=[start]
  while(czekaja.length){
    const p=czekaja.pop();if(m.has('/kod/'+p))continue
    const adres=new URL(p,BAZA),b=readFileSync(adres);m.set('/kod/'+p,b)
    for(const [,x] of b.toString().matchAll(/^(?:import|export)\b[^'"\n]*?from\s*'([^']+)'/gm)){
      if(!x.startsWith('.'))throw Error('reguły w karcie: '+p+' sięga poza zwykłe pliki ('+x+')')
      czekaja.push(new URL(x,adres).pathname.slice(BAZA.pathname.length))
    }
  }
  return m
}
// Atrapa do oglądania przepływu, bez sieci. Nie czyta ze zrozumieniem: reaguje wyłącznie na słowo po „atrapa”. Nie mówi nic o jakości Haiku.
export const transportAtrapa=({ms=900}={})=>async(z,{sygnal}={})=>{
  const ost=String(z.messages.at(-1).content).split('OSTATNIA: ').at(-1).toLowerCase(),co=ost.match(/atrapa (zaraz|kryzys|wstrzymaj|niejasne|ktos|ktoś|awaria|cisza)/)?.[1]
  await new Promise((g,n)=>{const id=setTimeout(g,co==='cisza'?60000:ms);sygnal?.addEventListener('abort',()=>{clearTimeout(id);n(Error('przerwane'))})})
  if(co==='awaria')throw Object.assign(Error('atrapa'),{status:529})
  const obok=/^kto/.test(co??'')
  return {stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify({pilnosc:obok?'zaraz':co??'brak',kto:obok?'ktos-teraz':co?'pisze':'nikt-teraz'})}],usage:{input_tokens:0,output_tokens:0}}
}
export function ochronaSerwera({lacznieUSD,ochronaUSD=.1,klucz=null,atrapa=false,sciezka=null,udzial=1}={}){
  const budzet=podzialBudzetu({lacznieUSD,ochronaUSD})
  const czytnik=atrapa?czytnikHaiku({transport:transportAtrapa(),limitUSD:ochronaUSD}):klucz?czytnikHaiku({klucz,ksiega:join(sciezka??'.','czytnik-ksiega.json'),limitUSD:ochronaUSD}):null
  return {budzet,ochrona:ochrona({czytnik,udzial}),opis:'ochrona IX: reguły lokalne'+(czytnik?' i drugi czytnik ('+(atrapa?'ATRAPA':'Haiku')+', udział '+Math.round(udzial*100)+'%)':', drugi czytnik wyłączony')}
}
