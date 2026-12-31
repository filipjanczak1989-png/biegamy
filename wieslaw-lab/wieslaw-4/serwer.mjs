// THE REAL WIESŁAW IV: jeden serwer laboratoryjny. Łączy pokój i ochronę (lets-talk), sterownik głosu (one-button), duszę (charakter i pamięć),
// Sports Brain Cloud II 1.4.6 i widok Alive III Astry II. Domyślnie symulator: bez klucza, bez sieci, bez kosztów.
//   node serwer.mjs [--open] [--proba] [--wariant dluga|krotka|oszczedna|zwiezla] [--cache] [--live] [--czytnik] [--tryb pisze|pisze-glos|rozmowa] [--widok technika]
// --tryb     domyślny sposób rozmowy na stronach (piszę i czytam; piszę, Wiesław odpowiada głosem; rozmawiam swobodnie). Strona może go zmienić.
// --widok technika   stroną główną jest widok techniczny z wyborem trybu, testem lektora i diagnostyką mowy
// --proba    atrapy mikrofonu i lektora (bez sprzętu), baza w pamięci
// --ochrona  ochrona z Operacji IX: reguły także w karcie, dokładny poziom, drugi czytnik obok rozmowy (../ochrona-9). --udzial 25|50|75|100
//            --atrapa-czytnika  czytnik udawany, tylko do oglądania przepływu; żywy czytnik wymaga --live --czytnik jak dotąd
// --live     Claude Haiku; działa tylko z WIESLAW_LAB_PLATNE=tak-place i kluczem w środowisku (uruchamia Haiku.ps1), z limitami kosztu i liczby wywołań
// --cache    znaczniki pamięci podręcznej dostawcy także w wariancie referencyjnym (ma znaczenie wyłącznie z --live)
// Adresy: /            widok Alive III (jedyny widok rozmowy)   /technika.html   widok techniczny z pełną diagnostyką   /pamiec.html   pamięć
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {createHash} from 'node:crypto'
import {serve} from '../lets-talk/server.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {haiku} from '../lets-talk/model.mjs'
import {widok as widok3,pamiecHttp} from '../one-button-3/serwer.mjs'
import {czytnikDemonstratora} from '../one-button/czytnik.mjs'
import {ochronaSerwera,plikiReguly} from '../ochrona-9/serwer.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {WERSJA_DNA} from '../dusza/dna.mjs'
import {KONFIGURACJE} from '../dusza/pamiec.mjs'
import {symulator3} from '../dusza/model.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain3,SPORTS_BRAIN_3} from '../sports-brain/most3.mjs'
import {portySportsBrain4,SPORTS_BRAIN_4} from '../sports-brain/most4.mjs'
export const WYDANIE='THE REAL WIESŁAW VII'
// Limity żywej próby: dolary na konto i łącznie (pokój odmawia przed wysłaniem, gdy rezerwacja ich nie mieści) oraz 100 wywołań na uruchomienie.
export const LIMITY=Object.freeze({naKontoUSD:.15,lacznieUSD:.25,wywolan:100})
const ALIVE=new URL('../alive-iii/',import.meta.url)
// Widok Astry II jest kopią bez zmian; przed podaniem sprawdzana jest suma każdego pliku z manifestu.
export function widokAlive({proba=false}={}){
  if(!existsSync(new URL('MANIFEST.json',ALIVE)))return null
  const {pliki}=JSON.parse(readFileSync(new URL('MANIFEST.json',ALIVE),'utf8')),czytaj=n=>{
    const b=readFileSync(new URL(n,ALIVE))
    if(createHash('sha256').update(b).digest('hex')!==pliki[n])throw Error('Widok Alive III: plik '+n+' różni się od dostawy Astry II')
    return b
  }
  const m=new Map([['/wieslaw.html',Buffer.from(czytaj('studio.html').toString().replace('PORTRAIT',()=>czytaj('portrait.svg').toString()).replace('LAB_TEST',proba?'yes':'no'))]])
  for(const n of ['view.mjs','persona.mjs','memory.mjs','diagnostics.mjs','style.css','expression.mjs'])m.set('/'+n,czytaj(n))
  return m
}
// Jeden zestaw plików: widok Alive III jako strona główna, widok techniczny III pod /technika.html. Moduły głosu są wspólne.
export function widok({proba=false,technika=false}={}){
  const m=widok3({proba}),alive=widokAlive({proba})
  m.set('/technika.html',m.get('/rozmowa.html'))
  if(!alive)return {pliki:m,index:'/technika.html',alive:false}
  for(const [k,v] of alive)m.set(k,v)
  // Widok Alive III ładuje atrapy tylko w próbie, a moduły Chrome tylko poza nią; oba komplety pochodzą z one-button.
  for(const n of ['atrapy.mjs','proba.mjs','ucho-chrome.mjs','usta-chrome.mjs'])if(!m.has('/'+n))m.set('/'+n,readFileSync(new URL('../one-button/'+n,import.meta.url)))
  return {pliki:m,index:technika?'/technika.html':'/wieslaw.html',alive:true}
}
export function uruchom({argv=[],env=process.env,sciezka=null}={}){
  const ma=x=>argv.includes(x),proba=ma('--proba'),live=ma('--live')&&!proba
  const w=argv[argv.indexOf('--wariant')+1],konfiguracja=argv.includes('--wariant')&&Object.hasOwn(KONFIGURACJE,w)?w:'dluga'
  // Żywy model wymaga świadomej zgody w środowisku i klucza; inaczej haiku() odmawia i serwer się nie uruchamia.
  // Tylko w próbie bez sprzętu: sztuczne opóźnienie odpowiedzi symulatora, żeby dało się sprawdzić zachowanie przy spóźnionej odpowiedzi.
  const zwloka=proba?Math.min(10000,Number(env.WIESLAW_PROBA_OPOZNIENIE)||0):0
  const engine=live?haiku(env):zwloka?{...symulator3,ask:async b=>{await new Promise(r=>setTimeout(r,zwloka));return symulator3.ask(b)}}:symulator3
  const nowa=ma('--ochrona')?ochronaSerwera({lacznieUSD:LIMITY.lacznieUSD,klucz:live&&ma('--czytnik')?env.ANTHROPIC_API_KEY:null,atrapa:!live&&ma('--atrapa-czytnika'),sciezka,udzial:({25:.25,50:.5,75:.75})[argv[argv.indexOf('--udzial')+1]]??1}):null
  const czytnik=!nowa&&live&&ma('--czytnik')?czytnikDemonstratora({klucz:env.ANTHROPIC_API_KEY,ksiega:join(sciezka??'.','czytnik-ksiega.json')}):null
  const source=zrodloSyntetyczne({dniWstecz:760}),trzy=env.WIESLAW_SPORTS_BRAIN==='3',SPORTS_BRAIN=trzy?SPORTS_BRAIN_3:SPORTS_BRAIN_4,{ports}=(trzy?portySportsBrain3:portySportsBrain4)(source)
  const app=lab({path:proba||!sciezka?':memory:':join(sciezka,'wieslaw4.db'),engine,source,ports,cap:LIMITY.naKontoUSD,total:nowa?nowa.budzet.rozmowaUSD:LIMITY.lacznieUSD,ochrona:nowa?.ochrona??null,
    host:czytnik?{secondReader:czytnik.secondReader}:null,soul:dusza({konfiguracja,cache:ma('--cache')?true:null})})
  const t=argv[argv.indexOf('--tryb')+1],tryb=argv.includes('--tryb')&&['pisze','pisze-glos','rozmowa'].includes(t)?t:null
  const {pliki,index,alive}=widok({proba,technika:argv[argv.indexOf('--widok')+1]==='technika'&&argv.includes('--widok')})
  if(nowa){for(const [k,v] of plikiReguly())pliki.set(k,v);const t=pliki.get('/technika.html');if(t)pliki.set('/technika.html',Buffer.from(t.toString().replace('<meta name="lab"','<meta name="ochrona9" content="tak"><meta name="lab"')))}
  const server=serve(app,{extra:pliki,index,tryb,routes:new Map([['/memory',pamiecHttp()]])})
  const opis=[WYDANIE,live?'LIVE '+engine.model+' (limit '+LIMITY.lacznieUSD+' USD, '+LIMITY.wywolan+' wywołań)':'symulator, bez klucza i bez kosztów','pamięć '+konfiguracja,WERSJA_DNA,
    'Sports Brain '+(trzy?'III':'IV')+' Cloud II ('+SPORTS_BRAIN.sha.slice(0,8)+')',alive?'widok Alive III':'widok techniczny (brak plików Alive III)',tryb?'tryb '+tryb:'',nowa?.opis??'',proba?'PRÓBA BEZ SPRZĘTU':''].filter(Boolean).join(' | ')
  return {app,server,opis,live,alive}
}
if(import.meta.main){
  const dir=join(process.env.LOCALAPPDATA||homedir(),'.Wieslaw4')
  mkdirSync(dir,{recursive:true,mode:0o700})
  const argv=process.argv.slice(2)
  if(!argv.includes('--live'))delete process.env.ANTHROPIC_API_KEY
  const {server,opis}=uruchom({argv,sciezka:dir})
  delete process.env.ANTHROPIC_API_KEY
  server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',async()=>{
    const adres='http://127.0.0.1:'+server.address().port
    console.log(adres,'|',opis)
    console.log('Widok techniczny:',adres+'/technika.html','| Pamięć:',adres+'/pamiec.html')
    if(process.platform==='win32'&&argv.includes('--open')){
      const {spawn}=await import('node:child_process')
      spawn('explorer.exe',[adres],{stdio:'ignore'}).unref()
    }
  })
}
