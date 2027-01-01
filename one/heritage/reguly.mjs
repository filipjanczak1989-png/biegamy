import {kluczDaty} from './dzien.mjs'
import {serialize} from 'node:v8'
// Port wyłącznie dla zaufanej projekcji po uzgodnieniu importu. Brak wejścia HTTP.
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {katalog,wyzwania} from '../odznaki.mjs'
import {jedenWysilek,osiagniecia} from '../sport-science/odznaki-okresy.mjs'
import {isRunType,rodzajBiegu} from '../../supabase/functions/_shared/reguly-treningow.mjs'

const root=new URL('../../',import.meta.url)
const html=readFileSync(new URL('zawodnik.html',root),'utf8').replaceAll('\r','')
export const wersja=createHash('sha256').update(html).digest('hex')
if(wersja!=='2951c05c019151f2163b08716dfaeb9f5701909f0547fc0a87f6c8bee3719811')throw Error('Sprawdź reguły strony')
const opcje={timeout:3000,contextCodeGeneration:{strings:false,wasm:false}}
const grafiki={}
const lista=structuredClone(runInNewContext(katalog+'\nBADGES',{window:grafiki},opcje))
const linie=html.split("\n")
const funkcja=html.match(/async function _checkBadgeRules\(logs, ctx\) \{[\s\S]*?\n\}/)[0]
export const definicje=Object.freeze(lista.map(b=>{
  const src=grafiki.bmOdznakaSrc(b.id,144)
  const lokalna=src.startsWith('assets/')&&existsSync(new URL(src,root))
  const miniatura='assets/odznaki/male/'+b.id+'.webp'
  const plik=lokalna?src:existsSync(new URL(miniatura,root))?miniatura:null
  const okno=wyzwania.find(w=>w.id===b.id)
  const linia=linie.findIndex(l=>l.includes(okno?'awardBadge(w.id)':"awardBadge('"+b.id+"')"))
  return Object.freeze({...b,src,plik,lokalna,poziom:grafiki.bmOdznakaPoziom(b.id)?.poziom??null,
    regula:b.bez_reguly?'brak':b.z_bazy?'baza':okno?'okno':linia>=0?'strona':'do weryfikacji',
    linia:linia<0?null:linia+1})
}))
const wskaznik=new Map(definicje.map(b=>[b.id,b]))
export function wymagaj(ok){if(!ok)throw RangeError('Niepełne lub sprzeczne dane Heritage')}

// Każda rewizja jest pełnym stanem. Powtórzenie nie zmienia kolejności ani źródła.
export function aktywnosci(zmiany,teraz){
  wymagaj(Array.isArray(zmiany)&&Number.isSafeInteger(teraz)&&Number.isFinite(+new Date(teraz)))
  const ostatnie=new Map(),znane=new Map()
  for(const z of zmiany){
    const {id,wersja,zrodlo,utc,metry,typ,aktywna,sekundy=null,feel=null,ext=null}=z
    wymagaj(typeof id==='string'&&/^[a-z0-9_-]{1,48}$/.test(id)&&Number.isSafeInteger(wersja)&&wersja>0&&
      ['gps','sprzet','recznie','world','symulacja'].includes(zrodlo)&&typeof aktywna==='boolean'&&
      Number.isSafeInteger(utc)&&Number.isFinite(+new Date(utc))&&utc<=teraz&&
      Number.isSafeInteger(metry)&&metry>=0&&typeof typ==='string'&&typ.trim()&&
      (sekundy===null||Number.isSafeInteger(sekundy)&&sekundy>0)&&
      (ext===null||typeof ext==='string')&&[null,'bad','ok','good','great'].includes(feel))
    const stan={id,wersja,zrodlo,utc,metry,typ,aktywna,sekundy,feel,ext}
    const klucz=id+':'+wersja,podpis=JSON.stringify(stan)
    if(znane.has(klucz)){wymagaj(znane.get(klucz)===podpis);continue}
    const p=ostatnie.get(id)
    wymagaj(wersja===(p?.wersja??0)+1&&(!p||p.zrodlo===zrodlo))
    znane.set(klucz,podpis)
    ostatnie.set(id,stan)
  }
  return [...ostatnie.values()].filter(z=>z.aktywna&&['gps','sprzet','recznie'].includes(z.zrodlo))
    .sort((a,b)=>a.utc-b.utc||a.id.localeCompare(b.id))
}
export function logi(wpisy){
  return wpisy.map(z=>{
    const s=z.sekundy&&z.metry?Math.round(z.sekundy*1000/z.metry):null
    return {logged_at:new Date(z.utc).toISOString(),training_type:z.typ,distance_km:z.metry/1000,
      feel:z.feel,pace:s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):null}
  })
}
const program=[
  ...['OKNO_OD','OKNO_DO','PROG_INDYW'].map(k=>html.match(new RegExp('const SPOL_'+k+'[^;]+;'))[0]),
  html.match(/const WYZWANIA = \[[\s\S]*?\n\];/)[0],
  html.match(/window\._odznakaWOknie = function \(id\) \{[\s\S]*?\n\};/)[0],
  funkcja,'_checkBadgeRules(logs,ctx)'
].join('\n')

const doOceny=(zmiany,teraz)=>aktywnosci(zmiany,teraz).filter(z=>isRunType(z.typ)||
  (z.typ==='Mobilność'&&z.metry===0&&z.zrodlo==='recznie'))
// Tygodnie i miesiące, także minione: te same warunki po każdej aktywności, według jej daty. Jeden wysiłek z kilku urządzeń liczy się raz.
// rowery: jazdy z zegarka [{utc,czas}]. Wynik: odznaka i chwila treningu, który spełnił warunek.
export function okresowe(zmiany,teraz,rowery=[]){
  const bezGodziny=new Set(zmiany.filter(z=>z.bezGodziny).map(z=>z.id))
  const l=jedenWysilek(doOceny(zmiany,teraz).map(z=>bezGodziny.has(z.id)?{...z,bezGodziny:true}:z),rowery)
  return new Map(osiagniecia(l,{teraz}).map(x=>[x.id,x.utc]))
}
// Tylko liczniki serwera. Brak danych nie jest podstawą do cofania decyzji.
export async function ocena(zmiany,teraz,fakty={}){
  wymagaj(Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Warsaw')
  const logs=logi(doOceny(zmiany,teraz))
  const ids=new Set()
  const licznik=k=>{const n=fakty[k]??null;wymagaj(n===null||Number.isSafeInteger(n)&&n>=0);return n}
  const ctx={znajomi:licznik('znajomi'),signups:licznik('signups')}
  const counts={log_comments:licznik('komentarzeTreningu'),follows:licznik('obserwowani'),
    friendships:licznik('zaakceptowane'),messages:licznik('wiadomosci')}
  const dawne=licznik('dawne')
  const doJednejOsoby=licznik('doJednejOsoby')
  const peer=Array.from({length:Math.min(100,doJednejOsoby??0)},()=>({to_id:'proba'}))
  const sb={from(t){
    return {count:counts[t]??null,data:t==='peer_messages'?peer:null,error:false,select(){return this},eq(){return this},
      lt(){this.count=dawne;return this},or(){return this},
      maybeSingle(){return {data:{date_of_birth:fakty.urodziny??null}}}}
  }}
  class Zegar extends Date{
    constructor(...args){super(...(args.length?args:[teraz]))}
    static now(){return teraz}
  }
  const window={isRunType,rodzajBiegu,_dzienWaw:kluczDaty}
  await runInNewContext(program,{logs,ctx,window,Date:Zegar,sb,_athleteId:'proba',awardBadge(id){
    const b=wskaznik.get(id)
    if(b&&!b.bez_reguly&&!b.z_bazy&&window._odznakaWOknie(id))ids.add(id)
  }},opcje)
  // Cztery zdarzenia poza _checkBadgeRules, zawodnik.html 13668–13858.
  if(licznik('wyslane')>=1)ids.add('pierwszy_pojedynek')
  if(licznik('wygrane')>=1)ids.add('zwyciezca_pojedynku')
  if(licznik('wygrane')>=10)ids.add('mistrz_pojedynkow')
  if(fakty.logo===true)ids.add('easter_egg')
  // Odczucia przychodzą jako dwie liczby, bez treningu i bez treści. Progi z _checkBadgeRules, zawodnik.html 15572–15575 i 15681–15682.
  if(licznik('zle')>=1)ids.add('kiepski_dzien')
  if(licznik('dobre')>=7)ids.add('7_usmiechow')
  if(licznik('dobre')>=10)ids.add('wieczny_optymista')
  return [...ids].sort()
}

// Zegar reguł obejmuje warszawskie okna dnia, tygodnia i miesiąca.
// Licznik relacji starszych niż rok jest dostarczany w faktach serwera.
// Nie zapisujemy aktywności. Skrót porównujemy tylko w tej samej wersji reguł.
export function projekcja(){
  let ostatnia
  return async function przelicz(zmiany,teraz,fakty={}){
    wymagaj(Number.isSafeInteger(teraz)&&Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Warsaw')
    const dzien=kluczDaty(new Date(teraz))
    const podpis=createHash('sha256').update(serialize([wersja,dzien,zmiany,fakty])).digest('hex')
    if(ostatnia?.podpis===podpis&&ostatnia.czas<=teraz)return [...ostatnia.ids]
    const ids=await ocena(zmiany,teraz,fakty)
    ostatnia={podpis,czas:teraz,ids:[...ids]}
    return ids
  }
}
