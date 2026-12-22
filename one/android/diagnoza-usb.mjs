// Odczyt diagnostyczny. Bez instalacji aplikacji i bez zapisywania pełnych logów.
import {spawnSync,spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline'
import {setTimeout as czekaj} from 'node:timers/promises'
import {wynik,weryfikacja} from './logcat.mjs'

const pakiet='run.biegamy.one.lab'
export const adb=fileURLToPath(new URL('./.cache/sdk/platform-tools/adb.exe',import.meta.url))
const suma=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
const opcje={windowsHide:true,encoding:'utf8',timeout:15000,maxBuffer:8*1024*1024}
function odczyt(...args){
  const r=spawnSync(adb,args,opcje)
  return r.status===0?r.stdout.trim():null
}
export function transport(stan,serial,lista){
  if(stan!=='device'||!serial||serial==='unknown'||!lista)return null
  const pasuje=lista.split(/\r?\n/).map(x=>x.trim().split(/\s+/))
    .filter(([id,tryb])=>id===serial&&tryb==='device')
  if(pasuje.length!==1)return null
  return pasuje[0].find(x=>/^transport_id:\d+$/.test(x))?.split(':')[1]??null
}
export function wersja(tekst){
  if(!tekst)return 'nie udało się potwierdzić wersji'
  const kod=tekst.match(/\bversionCode=(\d+)\b/)?.[1]
  const nazwa=tekst.match(/\bversionName=(0\.\d+-local)\b/)?.[1]
  return kod?'kod '+kod+(nazwa?' · '+nazwa:''):'brak potwierdzonego wpisu'
}
export function filtr(pisz){
  const linie=new Set(),sprawdz=weryfikacja()
  return linia=>{
    for(const wpis of [...wynik(linia),...sprawdz(linia)]){
      if(linie.has(wpis)||linie.size>=80||wpis.startsWith('NIEPRZYPISANY')&&wpis.endsWith(' STATUS_SUCCESS'))continue
      linie.add(wpis)
      pisz(wpis)
    }
  }
}
function obserwuj(id,pisz){
  return new Promise(ok=>{
    const klient=spawn(adb,['-t',id,'logcat','-b','main','-b','system','-v','threadtime','-T','1'],
      {windowsHide:true,stdio:['ignore','pipe','ignore']})
    const czytaj=createInterface({input:klient.stdout,crlfDelay:Infinity})
    czytaj.on('line',filtr(pisz))
    let koniec=false
    const zakoncz=()=>{
      if(koniec)return
      koniec=true
      clearTimeout(timer)
      process.stdin.off('data',zakoncz)
      process.stdin.pause()
      // Wyłącznie własny klient logcat, bez zatrzymywania serwera ADB ani aplikacji.
      if(klient.pid&&klient.exitCode===null)klient.kill()
    }
    const timer=setTimeout(zakoncz,120000)
    if(process.stdin.isTTY)process.stdin.once('data',zakoncz)
    klient.once('error',()=>{zakoncz();ok(false)})
    klient.once('close',()=>{const oczekiwany=koniec;zakoncz();ok(oczekiwany)})
  })
}
export async function diagnoza(pisz,czytaj,monitor,odczekaj=czekaj){
  pisz('Odblokuj Samsunga i zaakceptuj debugowanie USB na tym komputerze. Czekam do 90 s.')
  let id
  const doKiedy=Date.now()+90000
  for(let i=0;i<45&&Date.now()<doKiedy;i++){
    const stan=czytaj('-d','get-state')
    if(stan==='device')id=transport(stan,czytaj('-d','get-serialno'),czytaj('devices','-l'))
    if(id)break
    await odczekaj(2000)
  }
  if(!id)throw Error('Brak jednego autoryzowanego telefonu USB. Sprawdź kabel danych, odblokowanie, zgodę i odłącz inne telefony.')
  return sprawdzTelefon(id,pisz,czytaj,monitor)
}
export async function sprawdzTelefon(id,pisz,czytaj,monitor){
  const shell=(...args)=>czytaj('-t',id,'shell',...args)
  if(shell('getprop','ro.product.manufacturer')?.toLowerCase()!=='samsung')throw Error('Nie potwierdzono telefonu Samsung. Przerywam.')
  const api=shell('getprop','ro.build.version.sdk')
  pisz('Samsung · Android API '+(/^\d+$/.test(api)?api:'nieustalone'))
  const wolne=shell('df','-k','/data')?.split('\n').at(-1).trim().split(/\s+/)[3]
  if(/^\d+$/.test(wolne))pisz('Wolne miejsce na /data · '+Math.floor(Number(wolne)/1024)+' MiB')
  const sprawdz=()=>wersja(shell('dumpsys','package',pakiet))
  const przed=sprawdz()
  pisz('Pakiet przed obserwacją · '+przed)
  pisz('Ostatnie zdarzenia. NIEPRZYPISANY może dotyczyć innej aplikacji.')
  const log=czytaj('-t',id,'logcat','-b','main','-b','system','-v','threadtime','-d','-t','2000')
  if(log===null)pisz('Brak odczytu wcześniejszych logów.')
  else log.split(/\r?\n/).forEach(filtr(pisz))
  const decyzje=czytaj('-t',id,'logcat','-b','main','-b','system','-v','threadtime','-d','-s','Finsky')
  if(decyzje===null)pisz('Historia weryfikacji Google Play niedostępna.')
  else{
    const sprawdz=weryfikacja()
    for(const wpis of decyzje.split(/\r?\n/).flatMap(sprawdz).slice(-12))pisz(wpis)
  }
  pisz('Obserwacja przez 2 minuty. Enter kończy odczyt wcześniej.')
  pisz('Jeżeli instalator nadal czeka, nie uruchamiaj go ponownie. Nie omijaj ostrzeżeń.')
  pisz('Program tylko odczytuje zdarzenia. Nie instaluje aplikacji.')
  if(!await monitor(id,pisz))pisz('Odczyt na żywo przerwany lub niedostępny.')
  if(czytaj('-t',id,'get-state')!=='device')throw Error('Połączenie z telefonem zostało przerwane.')
  pisz('Pakiet po obserwacji · '+sprawdz())
  pisz('Brak kodu nie oznacza sukcesu. Dołącz dokładny napis z ekranu telefonu i godzinę próby.')
}
export async function start(proba=diagnoza){
  const pulpit=dirname(process.argv[2])
  const raport=join(pulpit,'BiegaMy-Diagnoza-'+new Date().toISOString().replace(/[:.]/g,'-')+'.txt')
  writeFileSync(raport,'\uFEFFBiegaMy One · 0.11 · '+new Date().toLocaleString('pl-PL')+'\r\n',{flag:'wx'})
  console.log('Raport:',raport)
  const pisz=s=>{console.log(s);appendFileSync(raport,s+'\r\n')}
  try{
    if(suma(adb)!=='bae5ce98846b19caa74a34900850caa8b21d01976932b2ad83baeb5de5651aee')throw Error('Niezgodna wersja ADB.')
    try{
      pisz(suma(join(pulpit,'BiegaMy-One-0.11.apk'))==='b88ca735f284b5c19ae687e9d874eb2a37966aa970fa0c0f936b1def9e1dc55a'?
        'APK na pulpicie · zgodny SHA-256':'APK na pulpicie ma inną sumę. Nie instaluj go.')
    }catch{pisz('Brak odczytu APK na pulpicie.')}
    await proba(pisz,odczyt,obserwuj)
  }catch(e){
    pisz(e.code?'Nie udało się odczytać pliku narzędzia.':e.message)
    process.exitCode=1
  }
  console.log('Przekaż tylko raport BiegaMy-Diagnoza z pulpitu.')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv[2]&&process.argv[3]==='--odczyt-usb')await start()
  else console.log('Uruchom DIAGNOZA-BIEGAMY.cmd z pulpitu.')
}
