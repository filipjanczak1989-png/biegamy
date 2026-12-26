// Paczka z wyglądem Wiesława (czeslaw/INTEGRACJA-ALIVE.md, części 3 i 9). Klaudiusz V podmienia pliki w czeslaw/alive/, a One wpuszcza tylko to,
// co zgadza się z manifestem: suma, wymiary, budżet i zgoda na wygląd. Zła część wypada sama. Bez dobrego spoczynku albo bez zgody wypada całość
// i zostaje dotychczasowy rysunek. Sprawdzenie przed złożeniem wydania: node one/paczka-postaci.mjs [katalog]
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,realpathSync} from 'node:fs'
import {join,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {STANY} from './czeslaw/stany.mjs'

export const BUDZET=Object.freeze({portret:60*1024,lite:500*1024,full:5*1024*1024,bok:2048})
export const ZGODA='Filip i Kasia',PROBA='próba'
const KATALOG=fileURLToPath(new URL('./czeslaw/alive/',import.meta.url))
const TYPY={webp:'image/webp',mjs:'text/javascript;charset=utf-8',glb:'model/gltf-binary',json:'application/json;charset=utf-8'}
const SCIEZKA=/^[a-z0-9_-]+(\/[a-z0-9_-]+){0,3}\.(webp|mjs|glb|json)$/i,kb=n=>Math.ceil(n/1024)+' kB'
const jest=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)

// Prawdziwe wymiary z nagłówka WebP. Manifest może się pomylić, a wtedy kadr twarzy pokazałby czapkę.
export function wymiaryWebp(b){
  if(b.length<30||b.toString('latin1',0,4)!=='RIFF'||b.toString('latin1',8,12)!=='WEBP')return null
  const rodzaj=b.toString('latin1',12,16)
  if(rodzaj==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]
  if(rodzaj==='VP8L'){const n=b.readUInt32LE(21);return b[20]===0x2f?[(n&0x3fff)+1,(n>>>14&0x3fff)+1]:null}
  if(rodzaj==='VP8 ')return b.readUIntBE(23,3)===0x9d012a?[b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff]:null
  return null
}

// proba: katalog podany przez BM_POSTAC, czyli podgląd wyglądu, o którym nikt jeszcze nie zdecydował. Do wydania taka paczka nie wchodzi.
export function paczkaPostaci(katalog=KATALOG,{proba=false}={}){
  const powody=[],brak=powod=>{powody.push(powod);return Object.freeze({jest:false,wydanie:null,opis:null,powody,plik:()=>null})}
  if(!existsSync(join(katalog,'manifest.json')))return brak('Paczki nie ma. Zostaje dotychczasowy rysunek.')
  let m
  try{m=JSON.parse(readFileSync(join(katalog,'manifest.json'),'utf8'))}catch{return brak('Manifest nie jest poprawnym plikiem JSON.')}
  if(!jest(m)||m.format!=='czeslaw-alive'||m.wersja!==1)return brak('Nieznany format albo wersja manifestu.')
  if(typeof m.wydanie!=='string'||!/^\d{4}-\d{2}-\d{2}\.\d{1,3}$/.test(m.wydanie))return brak('Wydanie ma mieć postać RRRR-MM-DD.N.')
  const zgoda=m.referencja?.zatwierdzili
  if(!(zgoda===ZGODA||proba&&zgoda===PROBA)||!/^\d{4}-\d{2}-\d{2}$/.test(m.referencja.dnia??''))return brak('Wygląd nie ma zgody Filipa i Kasi z datą.')
  const korzen=realpathSync(katalog)+sep,pliki=new Map
  // Wczytuje plik tylko spod katalogu paczki i tylko z sumą z manifestu.
  function wez(plik,suma,limit,typy){
    if(typeof plik!=='string'||!SCIEZKA.test(plik)||!typy.includes(plik.split('.').at(-1).toLowerCase()))return 'zła nazwa pliku'
    let dane
    try{
      const adres=realpathSync(join(katalog,plik))
      if(!adres.startsWith(korzen))return 'plik spoza paczki'
      dane=readFileSync(adres)
    }catch{return 'brak pliku '+plik}
    if(typeof suma!=='string'||createHash('sha256').update(dane).digest('hex')!==suma)return 'suma pliku '+plik+' się nie zgadza'
    if(dane.length>limit)return plik+' ma '+kb(dane.length)+', a budżet to '+kb(limit)
    return dane
  }
  const portrety={}
  for(const [stan,p] of Object.entries(jest(m.portrety)?m.portrety:{})){
    const zle=powod=>powody.push('Portret „'+stan+'”: '+powod+'.')
    if(!STANY.includes(stan)||!jest(p)){zle('nie ma takiego stanu');continue}
    const dane=wez(p.plik,p.sha256,BUDZET.portret,['webp'])
    if(typeof dane==='string'){zle(dane);continue}
    const w=wymiaryWebp(dane),t=p.twarz
    if(!w||w[0]!==p.szer||w[1]!==p.wys||Math.max(...w)>BUDZET.bok){zle('wymiary w manifeście nie zgadzają się z obrazem');continue}
    if(!Array.isArray(t)||t.length!==4||!t.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||t[2]<=0||t[3]<=0||t[0]+t[2]>1.001||t[1]+t[3]>1.001){zle('prostokąt twarzy wychodzi poza obraz');continue}
    pliki.set(p.plik,dane)
    portrety[stan]={plik:p.plik,szer:p.szer,wys:p.wys,twarz:t}
  }
  if(!portrety.spoczynek)return brak('Bez portretu „spoczynek” nie ma paczki.')
  // Lite i Full wchodzą w całości albo wcale: moduł bez jednej warstwy pokazałby pół twarzy.
  function ruchomy(nazwa,limit){
    const o=m[nazwa]
    if(o===undefined)return null
    const sumy=jest(o)&&jest(o.sha256)?o.sha256:{},lista=jest(o)?[...new Set([o.modul,...(Array.isArray(o.pliki)?o.pliki:[]),...(o.model?[o.model]:[]),...(o.swiat?[o.swiat]:[]),...Object.keys(sumy)])]:[]
    let razem=0
    const nowe=[]
    for(const plik of lista){
      const dane=wez(plik,sumy[plik],limit,Object.keys(TYPY))
      if(typeof dane==='string'){powody.push('Wariant „'+nazwa+'”: '+dane+'.');return null}
      razem+=dane.length
      nowe.push([plik,dane])
    }
    if(!/\.mjs$/.test(o?.modul??'')||razem>limit){powody.push('Wariant „'+nazwa+'”: '+(razem>limit?'ma '+kb(razem)+', a budżet to '+kb(limit):'brak modułu')+'.');return null}
    for(const [plik,dane] of nowe)pliki.set(plik,dane)
    return {modul:o.modul,razem}
  }
  const lite=ruchomy('lite',BUDZET.lite),full=ruchomy('full',BUDZET.full)
  const opis=Object.freeze({wydanie:m.wydanie,...(zgoda===PROBA?{proba:true}:{}),portrety,...(lite?{lite:{modul:lite.modul}}:{}),...(full?{full:{modul:full.modul}}:{})}),manifest=Buffer.from(JSON.stringify(opis))
  return Object.freeze({jest:true,wydanie:m.wydanie,opis,powody,rozmiar:{portrety:Object.values(portrety).reduce((a,p)=>a+pliki.get(p.plik).length,0),lite:lite?.razem??0,full:full?.razem??0},
    spoczynek:()=>pliki.get(portrety.spoczynek.plik),
    plik(nazwa){
      if(nazwa==='manifest.json')return {dane:manifest,typ:TYPY.json}
      return pliki.has(nazwa)?{dane:pliki.get(nazwa),typ:TYPY[nazwa.split('.').at(-1).toLowerCase()]}:null
    }})
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const p=paczkaPostaci(process.argv[2]??KATALOG,{proba:true}),stany=Object.keys(p.opis?.portrety??{})
  for(const x of p.powody)console.log('• '+x)
  if(p.jest)console.log('Wydanie '+p.wydanie+(p.opis.proba?' (wygląd próbny, nie wejdzie do wydania)':'')+'. Portrety: '+stany.length+' z '+STANY.length+' ('+kb(p.rozmiar.portrety)+'). Lite: '+(p.opis.lite?kb(p.rozmiar.lite):'nie ma')+'. Full: '+(p.opis.full?kb(p.rozmiar.full):'nie ma')+'.')
  // Brak paczki to dzisiejszy stan, a nie błąd. Błędem jest paczka, która nie przeszła sprawdzenia w całości.
  process.exitCode=existsSync(join(process.argv[2]??KATALOG,'manifest.json'))&&(!p.jest||p.powody.length)?1:0
}
