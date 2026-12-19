import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {isRunType,rodzajBiegu,kluczDaty} from '../supabase/functions/_shared/reguly-treningow.mjs'

function plik(nazwa,hash){
  const kod=readFileSync(new URL('../'+nazwa,import.meta.url),'utf8').replaceAll('\r','')
  if(createHash('sha256').update(kod).digest('hex')!==hash)throw Error('Zmiana reguł wymaga sprawdzenia.')
  return kod
}
// Wykonujemy tylko przypięte fragmenty aplikacji. Brak kodu użytkownika i połączeń.
const strona=plik('zawodnik.html','2951c05c019151f2163b08716dfaeb9f5701909f0547fc0a87f6c8bee3719811')
export const katalog=plik('js/odznaki-katalog.js','9cdb12d571b1263824239dc572432821a35152e224055ca02ffe5207bc7d0f69')
const obrona={contextCodeGeneration:{strings:false,wasm:false},timeout:2000}
const definicje=runInNewContext(katalog+'\nBADGES',{window:{}},obrona)
const indeks=new Map(definicje.map(b=>[b.id,b]))
if(indeks.size!==144||definicje.length!==144)throw Error('Sprawdź katalog.')
const fragment=re=>strona.match(re)[0]
const zasady=[
  ...['OKNO_OD','OKNO_DO','PROG_INDYW'].map(n=>fragment(new RegExp('const SPOL_'+n+'[^;]+;'))),
  fragment(/const WYZWANIA = \[[\s\S]*?\n\];/),
].join('\n')
export const wyzwania=runInNewContext(zasady+'\nWYZWANIA',{},obrona)
  .map(({id,od,do:koniec,prog_km})=>({id,od,koniec,km:prog_km}))
const kod=[
  zasady,
  fragment(/window\._odznakaWOknie = function \(id\) \{[\s\S]*?\n\};/),
  fragment(/async function _checkBadgeRules\(logs, ctx\) \{[\s\S]*?\n\}/),
  'const awardBadge=id=>{if(window._odznakaWOknie(id)) przyznaj(id)}',
  '_checkBadgeRules(historia,{znajomi:null,signups:null})'
].join('\n')

// Zegar podaje adapter próby. Reguły strony czytają również lokalny tydzień.
export async function ocena(wpisy,teraz){
  if(Intl.DateTimeFormat().resolvedOptions().timeZone!=='Europe/Warsaw')throw Error('Wymagana strefa Europe/Warsaw.')
  if(!Number.isSafeInteger(teraz)||!Number.isFinite(new Date(teraz).getTime()))throw RangeError()
  const unikalne=new Map()
  for(const w of wpisy){
    if(!['gps','sprzet','recznie'].includes(w.zrodlo))continue
    if(!w.id||typeof w.id!=='string'||!Number.isSafeInteger(w.utc)||w.utc>teraz||
      !Number.isSafeInteger(w.metry)||w.metry<0||(!isRunType(w.typ)&&!(w.typ==='Mobilność'&&w.metry===0&&w.zrodlo==='recznie')))throw RangeError()
    const rekord={logged_at:new Date(w.utc).toISOString(),distance_km:w.metry/1000,
      training_type:w.typ,feel:null,pace:null}
    if(unikalne.has(w.id)&&JSON.stringify(unikalne.get(w.id))!==JSON.stringify(rekord))throw Error('Konflikt próbek.')
    unikalne.set(w.id,rekord)
  }
  if(!unikalne.size)return []
  const historia=[...unikalne.values()].sort((a,b)=>a.logged_at.localeCompare(b.logged_at))
  const nowe=new Set()
  class Zegar extends Date{
    constructor(...args){super(...(args.length?args:[teraz]))}
    static now(){return teraz}
  }
  // Zapytania o relacje, urodziny i komentarze nie mają danych w próbie.
  const brak={data:null,count:null,error:true}
  for(const n of ['select','eq','lt','or','maybeSingle'])brak[n]=()=>brak
  await runInNewContext(kod,{historia,Date:Zegar,sb:{from:()=>brak},_athleteId:'proba',
    window:{isRunType,rodzajBiegu,_dzienWaw:d=>kluczDaty(new Date(d))},
    przyznaj(id){
      const b=indeks.get(id)
      if(b&&!b.bez_reguly&&!b.z_bazy)nowe.add(id)
    }},obrona)
  return [...nowe].sort()
}
