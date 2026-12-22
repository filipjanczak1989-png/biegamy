import {execFile} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {czytajRejestr,spisKopii,sprawdzKopie} from './kopie.mjs'
import {glowa,kluczKopii,napis,obejmuje} from './usuniecia.mjs'

// Druga lokalizacja kopii i świadek usunięć. Działa w osobnym procesie i na osobnym koncie systemowym: serwer One, który
// rozmawia z internetem, nie ma klucza do drugiej lokalizacji.
//
// Kolejność ma znaczenie. Najpierw rejestr i świadek, potem kopie: przerwane połączenie może zostawić starą kopię z nowym
// rejestrem (odtworzenie ponowi usunięcia), ale nie nową kopię ze starym rejestrem.
//   <cel>/rejestr/usuniecia-000017-ab12cd34.json.age   tylko dopisywane. Starszy rejestr nigdy nie zastąpi nowszego.
//   <cel>/kopie/kopia-….tar.age                        lustro: czego nie ma na serwerze, znika i tam (usunięte konta, rotacja).
//   świadek (adres https)                              głowa rejestru i zaszyfrowany rejestr. Trzecie, niezależne miejsce.
const wykonaj=promisify(execFile),STAN='stan.json'
const numer=n=>String(n).padStart(6,'0')
export function stanLustra(plik){
  try{return JSON.parse(readFileSync(plik,'utf8'))}catch{return null}
}
export async function lustro({kopie,robocze,odbiorca,cel,swiadek=null,ssh=null,klucz=null,laboratorium=false,zegar=Date.now,pobierz=fetch}){
  wymagaj(/^age1[02-9ac-hj-np-z]{58}$/.test(odbiorca??''),503,'Nieprawidłowy klucz publiczny kopii')
  wymagaj(typeof cel==='string'&&cel.length>1&&!cel.startsWith('-'),503,'Brak adresu drugiej lokalizacji')
  if(swiadek){
    const u=new URL(swiadek)
    wymagaj(u.protocol==='https:'||laboratorium&&u.protocol==='http:'&&u.hostname==='127.0.0.1',503,'Świadek wymaga adresu https')
  }
  const wKopie=join(robocze,'kopie'),wRejestr=join(robocze,'rejestr'),plikStanu=join(robocze,STAN)
  for(const k of [wKopie,wRejestr])mkdirSync(k,{recursive:true,mode:0o700})
  const stan=stanLustra(plikStanu)??{}
  // Stan nie zawiera danych osób: czasy, liczba i skrót. Czyta go nadzór One.
  const zapisz=zm=>{
    Object.assign(stan,zm)
    writeFileSync(plikStanu+'.nowy',JSON.stringify(stan),{mode:0o644})
    renameSync(plikStanu+'.nowy',plikStanu)
  }
  const daleko=cel.endsWith('/')?cel:cel+'/'
  const wyslij=(co,opcje)=>wykonaj('rsync',['-a','--mkpath','--timeout=60',...opcje,...(ssh?['-e',ssh]:[]),join(robocze,co)+'/',daleko+co+'/'],{timeout:3600000})
  const zaszyfruj=(skad,dokad,armor=false)=>wykonaj('age',[...(armor?['-a']:[]),'-r',odbiorca,'-o',dokad,skad])

  const rejestr=czytajRejestr(kopie,{klucz}),g=glowa(rejestr)
  // Rejestr krótszy albo inny niż ten, który już wyszedł, oznacza cofnięte dane. Wtedy niczego nie wysyłamy.
  for(const [kto,znana] of [['Świadek',stan.swiadek],['Druga lokalizacja',stan.rejestr]])wymagaj(!znana||obejmuje(rejestr,znana),409,kto+' zna usunięcia, których nie ma w rejestrze na serwerze. Niczego nie wysyłam.')
  const nazwa='usuniecia-'+numer(g.numer)+'-'+g.skrot.slice(0,8)+'.json.age'
  if(!existsSync(join(wRejestr,nazwa))){
    await zaszyfruj(join(kopie,'usuniecia.json'),join(wRejestr,'.nowy'))
    renameSync(join(wRejestr,'.nowy'),join(wRejestr,nazwa))
    for(const n of readdirSync(wRejestr))if(n!==nazwa)rmSync(join(wRejestr,n))
  }
  const bledy=[],probuj=async(co,fn)=>{try{await fn()}catch(e){bledy.push(co+': '+(e.kod?e.message:e.code??e.name))}}
  await probuj('rejestr',async()=>{
    await wyslij('rejestr',['--ignore-existing'])
    zapisz({rejestr:{...g,czas:zegar()}})
  })
  if(swiadek)await probuj('świadek',async()=>{
    const arkusz=join(robocze,'swiadek.txt')
    rmSync(arkusz,{force:true})
    await zaszyfruj(join(kopie,'usuniecia.json'),arkusz,true)
    const r=await pobierz(swiadek,{method:'POST',body:napis(g)+'\n'+readFileSync(arkusz,'utf8'),redirect:'error',headers:{'content-type':'text/plain'},signal:AbortSignal.timeout(20000)})
    await r.body?.cancel()
    wymagaj(r.ok,503,'odpowiedź '+r.status)
    zapisz({swiadek:{...g,czas:zegar()}})
  })
  await probuj('kopie',async()=>{
    const dobre=spisKopii(kopie).filter(k=>sprawdzKopie(k.katalog,{klucz}).ok).map(k=>k.nazwa)
    // Pusty dysk albo świeży serwer nie może wyczyścić drugiej lokalizacji.
    wymagaj(dobre.length,409,'brak sprawnej kopii na serwerze, drugiej lokalizacji nie ruszam')
    for(const n of dobre){
      const gotowy=join(wKopie,n+'.tar.age')
      if(existsSync(gotowy))continue
      await wykonaj('bash',['-o','pipefail','-c','tar -C "$1" -cf - "$2" | age -r "$3" -o "$4"','lustro',kopie,n,odbiorca,join(wKopie,'.nowy')])
      renameSync(join(wKopie,'.nowy'),gotowy)
    }
    for(const n of readdirSync(wKopie))if(!dobre.includes(n.replace('.tar.age','')))rmSync(join(wKopie,n))
    await wyslij('kopie',['--delete-delay','--delay-updates'])
    zapisz({kopie:{czas:zegar(),ile:dobre.length,ostatnia:dobre.at(-1)}})
  })
  return {ok:!bledy.length,rejestr:napis(g),kopii:stan.kopie?.ile??0,bledy}
}

// Najnowszy rejestr z katalogu pobranego z drugiej lokalizacji.
export const najnowszyRejestr=katalog=>readdirSync(katalog).filter(n=>/^usuniecia-\d{6}-[0-9a-f]{8}\.json\.age$/.test(n)).sort().at(-1)??null

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {plikKlucza,...u}=JSON.parse(readFileSync(process.argv[2],'utf8'))
  try{
    const w=await lustro({...u,laboratorium:false,klucz:kluczKopii(readFileSync(plikKlucza,'utf8'))})
    console.log(JSON.stringify(w))
    process.exitCode=w.ok?0:1
  }catch(e){console.error(e.message);process.exitCode=1}
}
