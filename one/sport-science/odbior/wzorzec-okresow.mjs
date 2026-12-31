// Wzorzec: oryginalna funkcja reguł ze strony starej aplikacji, bez zmian, z zegarem ustawionym na wskazaną chwilę. Zwraca tylko 26 odznak okresowych.
import {readFileSync} from 'node:fs'
import {Script,createContext} from 'node:vm'
import {isRunType,rodzajBiegu} from '../../../supabase/functions/_shared/reguly-treningow.mjs'
import {dzienWarszawy,ODZNAKI} from '../odznaki-okresy.mjs'
const strona=readFileSync(new URL('../../../zawodnik.html',import.meta.url),'utf8').replaceAll('\r',''),wez=re=>strona.match(re)[0]
const kod=[...['OKNO_OD','OKNO_DO','PROG_INDYW'].map(k=>wez(new RegExp('const SPOL_'+k+'[^;]+;'))),wez(/const WYZWANIA = \[[\s\S]*?\n\];/),wez(/async function _checkBadgeRules\(logs, ctx\) \{[\s\S]*?\n\}/),'_checkBadgeRules'].join('\n')
let teraz=0,znalezione=null
class Zegar extends Date{constructor(...a){super(...(a.length?a:[teraz]))}static now(){return teraz}}
const okresowe=new Set(ODZNAKI),brak={data:null,count:null,error:true};for(const n of ['select','eq','lt','or','maybeSingle'])brak[n]=()=>brak
const kontekst=createContext({Date:Zegar,window:{isRunType,rodzajBiegu,_dzienWaw:x=>dzienWarszawy(typeof x==='number'?x:Date.parse(x))},sb:{from:()=>brak},_athleteId:'x',awardBadge:id=>{if(okresowe.has(id))znalezione.add(id)}})
const funkcja=new Script(kod).runInContext(kontekst)
// Reguły okresowe są w części synchronicznej, przed pierwszym zapytaniem, poza „rakietą” i półmaratońskim tygodniem. Dlatego czekamy na całość.
export async function wzorzec(logi,chwila){teraz=chwila;znalezione=new Set();const z=znalezione;await funkcja(logi,{znajomi:null,signups:null});return z}
export const log=a=>{const s=a.sekundy>0&&a.metry>0?Math.round(a.sekundy*1000/a.metry):null;return {logged_at:new Date(a.utc).toISOString(),training_type:a.typ,distance_km:a.metry/1000,feel:null,pace:s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):null,utc:a.utc}}
