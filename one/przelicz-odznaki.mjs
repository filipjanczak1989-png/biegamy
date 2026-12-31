// Narzędzie operatora do przeliczenia odznak z całej historii. Serwer One musi być zatrzymany przy każdym poleceniu poza stan i proba.
//   node one/przelicz-odznaki.mjs <katalog baz> stan
//   node one/przelicz-odznaki.mjs <katalog baz> proba                       cała droga na kopii: włączenie, przeliczenie, powtórka, wycofanie. Oryginał bez zmian
//   node one/przelicz-odznaki.mjs <katalog baz> wlacz --kopia <plik>        kopia bazy odznak i włączenie. Konta przeliczą się przy najbliższym wejściu
//   node one/przelicz-odznaki.mjs <katalog baz> przelicz                    to samo dla wszystkich kont od razu, można przerwać i powtórzyć
//   node one/przelicz-odznaki.mjs <katalog baz> wstrzymaj                   nic nowego nie przybywa, przyznane zostają
//   node one/przelicz-odznaki.mjs <katalog baz> przed-powrotem --kopia <plik>  przed powrotem do 1.4.6 lub starszego: odznaki zostają, rejestr przeliczenia znika
//   node one/przelicz-odznaki.mjs <katalog baz> wycofaj --kopia <plik> --potwierdzam
// Wypisuje same liczby, bez kont i nazw.
import {createHash} from 'node:crypto'
import {existsSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {plikiW} from './hosting/kopie.mjs'
import {otworzOne} from './migracja/wczytaj.mjs'
import {przedPowrotem,raport,stanPrzeliczenia,wlacz,wstrzymaj,wycofaj} from './heritage/przeliczenie.mjs'

const baza=(plik,fn,o={})=>{const db=new DatabaseSync(plik,{timeout:5000,...o});try{return fn(db)}finally{db.close()}}
const kopiuj=(z,do_)=>{if(existsSync(do_))throw Error('Plik kopii już istnieje: '+do_);baza(z,db=>db.prepare('VACUUM INTO ?').run(do_),{readOnly:true})
  if(baza(do_,db=>db.prepare('PRAGMA integrity_check').get().integrity_check,{readOnly:true})!=='ok')throw Error('Kopia jest uszkodzona.')}
// Tabele, które wolno zmienić przeliczeniu i zwykłemu odczytowi sportu. Wszystko inne, z akcjami i ich zamkniętymi wynikami, ma zostać co do bajtu.
const WOLNO=new Set(['heritage.heritage_medale','heritage.heritage_oceny','heritage.heritage_sygnaly','heritage.heritage_przeliczenia','heritage.heritage_odzyskane','heritage.heritage_import','heritage.heritage_stan','klub.zdarzenia'])
export function odciski(katalog){
  const w={}
  for(const [nazwa,plik] of Object.entries(plikiW(katalog)))if(existsSync(plik))baza(plik,db=>{
    for(const {name} of db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()){
      const h=createHash('sha256');for(const r of db.prepare(`SELECT * FROM "${name}"`).all().map(r=>JSON.stringify(r,(k,v)=>v instanceof Uint8Array?Buffer.from(v).toString('base64'):v)).sort())h.update(r+'\n')
      w[nazwa+'.'+name]=h.digest('hex')
    }},{readOnly:true})
  return w
}
export const zmienione=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]&&!WOLNO.has(k)).sort()
export async function przelicz(katalog,{zegar=Date.now,poKoncie=()=>{}}={}){
  const one=otworzOne(katalog,{zegar}),w={kont:0,czeka:0,bezDostepu:0}
  try{
    const konta=baza(one.pliki.klub,db=>db.prepare('SELECT DISTINCT org,konto FROM przyjete_importy ORDER BY org,konto').all(),{readOnly:true})
    for(const {org,konto} of konta){
      let s
      try{s=one.p.otworz(konto,org,'zawodnik');await one.spolecznosc({id:s,rewizja:one.p.kontekst(s).rewizja},{typ:'sport'});w.kont++}
      // 409: nierozstrzygnięty import. 401 i 403: konto zamknięte albo bez dostępu. Takie konto przeliczy się samo, gdy osoba wejdzie do aplikacji.
      catch(e){if(e.kod===409)w.czeka++;else if([401,403,404].includes(e.kod))w.bezDostepu++;else throw e}
      finally{if(s)one.p.zamknij(s)}
      await poKoncie(w)
    }
  }finally{one.zamknij()}
  return w
}
const medale=katalog=>baza(plikiW(katalog).heritage,db=>JSON.stringify(db.prepare('SELECT * FROM heritage_medale ORDER BY org,konto,id').all()),{readOnly:true})
export async function proba(katalog,{zegar=Date.now}={}){
  const tmp=mkdtempSync(join(tmpdir(),'odznaki-proba-'))
  try{
    const pliki=plikiW(tmp);for(const [n,plik] of Object.entries(plikiW(katalog)))if(existsSync(plik))kopiuj(plik,pliki[n])
    // Najpierw zwykły odczyt bez włączonego przeliczenia: to, co One i tak by dziś zapisało, nie obciąża wyniku próby.
    await przelicz(tmp,{zegar})
    const przed=odciski(tmp),m0=medale(tmp)
    baza(pliki.heritage,db=>wlacz(db,zegar()))
    const konta=await przelicz(tmp,{zegar}),m1=medale(tmp),r=baza(pliki.heritage,raport)
    await przelicz(tmp,{zegar});const powtorka=medale(tmp)===m1&&baza(pliki.heritage,raport).odzyskanych===r.odzyskanych
    const obce=zmienione(przed,odciski(tmp)),byly=new Map(JSON.parse(m0).map(x=>[x.org+'\n'+x.konto+'\n'+x.id,JSON.stringify(x)])),teraz=new Map(JSON.parse(m1).map(x=>[x.org+'\n'+x.konto+'\n'+x.id,JSON.stringify(x)]))
    const nienaruszone=[...byly].every(([k,x])=>teraz.get(k)===x),w=baza(pliki.heritage,db=>wycofaj(db,zegar(),{potwierdzam:true}))
    const poWycofaniu=new Set(JSON.parse(medale(tmp)).map(x=>x.org+'\n'+x.konto+'\n'+x.id))
    const wynik={konta,...r,stan:undefined,wczesniejszeNienaruszone:nienaruszone,powtorkaNicNieZmienia:powtorka,zmienioneInneTabele:obce,wycofanie:{...w,wczesniejszeZostaly:[...byly.keys()].every(k=>poWycofaniu.has(k))}}
    return {dobrze:nienaruszone&&powtorka&&!obce.length&&wynik.wycofanie.wczesniejszeZostaly,...wynik}
  }finally{rmSync(tmp,{recursive:true,force:true})}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [katalog,polecenie,...reszta]=process.argv.slice(2),plik=reszta.includes('--kopia')?reszta[reszta.indexOf('--kopia')+1]:null
  const heritage=katalog&&plikiW(katalog).heritage
  if(!heritage||!existsSync(heritage)||!['stan','proba','wlacz','przelicz','wstrzymaj','przed-powrotem','wycofaj'].includes(polecenie)){console.error('Użycie: node one/przelicz-odznaki.mjs <katalog baz> stan|proba|wlacz|przelicz|wstrzymaj|przed-powrotem|wycofaj [--kopia plik] [--potwierdzam]');process.exit(2)}
  if(Intl.DateTimeFormat().resolvedOptions().timeZone!=='Europe/Warsaw'){console.error('Uruchom z TZ=Europe/Warsaw.');process.exit(2)}
  if(['wlacz','przed-powrotem','wycofaj'].includes(polecenie)){if(!plik){console.error('Podaj --kopia <plik>: bez kopii nie zaczynamy.');process.exit(2)}if(polecenie==='wycofaj'&&!reszta.includes('--potwierdzam')){console.error('Wycofanie wymaga --potwierdzam.');process.exit(2)}kopiuj(heritage,plik)}
  const t=Date.now()
  let w
  if(polecenie==='stan')w=baza(heritage,raport)
  if(polecenie==='proba')w=await proba(katalog)
  if(polecenie==='wlacz')w=baza(heritage,db=>wlacz(db,t))
  if(polecenie==='przelicz'){if(baza(heritage,stanPrzeliczenia)?.stan!=='czynne'){console.error('Przeliczenie nie jest włączone.');process.exit(2)}w={...await przelicz(katalog),...baza(heritage,raport)}}
  if(polecenie==='wstrzymaj')w=baza(heritage,db=>wstrzymaj(db,t))
  if(polecenie==='przed-powrotem')w=baza(heritage,przedPowrotem)
  if(polecenie==='wycofaj')w=baza(heritage,db=>wycofaj(db,t,{potwierdzam:true}))
  console.log(JSON.stringify(w,null,1))
  if(polecenie==='proba'&&!w.dobrze)process.exit(1)
}
