import {execFile} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {wymagaj} from '../genesis/zdarzenia.mjs'
import {PELNE_GODZINY,czasKopii,czytajRejestr,spisKopii,sprawdzKopie} from './kopie.mjs'
import {glowa,glowaPo,kluczKopii,napis,obejmuje,podpisz,podstawa} from './usuniecia.mjs'

// Druga lokalizacja kopii i świadek usunięć. Działa w osobnym procesie i na osobnym koncie systemowym: serwer One, który
// rozmawia z internetem, nie ma klucza do drugiej lokalizacji.
//
// Kolejność ma znaczenie. Najpierw rejestr i świadek, potem kopie: przerwane połączenie może zostawić starą kopię z nowym
// rejestrem (odtworzenie ponowi usunięcia), ale nie nową kopię ze starym rejestrem.
//   <cel>/rejestr/usuniecia-000017-<skrót>-<podpis>.json.age   najnowszy rejestr. Poprzednie znikają dopiero, gdy ten je zawiera.
//   <cel>/kopie/kopia-….tar.age                                lustro: czego nie ma na serwerze, znika i tam.
//   świadek (adres https)                                      głowa rejestru i zaszyfrowany rejestr. Trzecie miejsce.
// Serwer cofnięty do starego obrazu nie zastąpi niczego nowszego, nawet gdy razem z nim cofnęły się jego własne zapiski.
// Podpis w nazwie: kto ma dostęp tylko do drugiej lokalizacji, nie zatrzyma One podłożonym plikiem.
const wykonaj=promisify(execFile),STAN='stan.json',WZOR=/^usuniecia-(\d{6})-([0-9a-f]{16})(?:-([0-9a-f]{16}))?\.json\.age$/
const podpisNazwy=(klucz,numer,poczatek)=>klucz?podpisz(klucz,'nazwa-rejestru',numer+':'+poczatek).slice(0,16):undefined
export function nazwaRejestru(g,klucz=null){
  const poczatek=g.skrot.slice(0,16),podpis=podpisNazwy(klucz,g.numer,poczatek)
  return 'usuniecia-'+String(g.numer).padStart(6,'0')+'-'+poczatek+(podpis?'-'+podpis:'')+'.json.age'
}
export function stanLustra(plik){
  try{return JSON.parse(readFileSync(plik,'utf8'))}catch{return null}
}
export const biezacyRozruch=()=>readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim()
// Stan nie zawiera danych osób: czasy, liczby i skróty. Czyta go nadzór i start One.
function otworzStan(robocze){
  mkdirSync(robocze,{recursive:true})
  const plik=join(robocze,STAN),stan=stanLustra(plik)??{}
  return {stan,zapisz(zm){
    // Potwierdzenie przed startem i cogodzinna wysyłka potrafią iść naraz. Dopisujemy do tego, co jest teraz na dysku.
    Object.assign(stan,stanLustra(plik),zm)
    writeFileSync(plik+'.nowy',JSON.stringify(stan),{mode:0o644})
    renameSync(plik+'.nowy',plik)
  }}
}
const zeSlashem=cel=>cel.endsWith('/')?cel:cel+'/'
const adres=cel=>wymagaj(typeof cel==='string'&&cel.length>1&&!cel.startsWith('-'),503,'Brak adresu drugiej lokalizacji')
const rsync=(ssh,...a)=>wykonaj('rsync',['--timeout=60',...(ssh?['-e',ssh]:[]),...a],{timeout:3600000,maxBuffer:1e8})
// Nazwy plików w drugiej lokalizacji. null: nie ma takiego katalogu.
async function spisZdalny(ssh,katalog){
  try{return (await rsync(ssh,'--list-only',katalog)).stdout.split('\n').map(w=>w.trim().split(/\s+/).at(-1)).filter(Boolean)}
  catch(e){
    if(e.code===23)return null
    throw e
  }
}
// Rejestry wysłane przez ten serwer. Reszta to obce pliki.
function rejestryZ(nazwy,klucz){
  const nasze=nazwy.map(n=>WZOR.exec(n)).filter(m=>m&&m[3]===podpisNazwy(klucz,Number(m[1]),m[2])).map(m=>({nazwa:m[0],numer:Number(m[1]),poczatek:m[2]}))
  return Object.assign(nasze,{obce:nazwy.filter(n=>n!=='.'&&!nasze.some(z=>z.nazwa===n)).length})
}
// Rejestry z drugiej lokalizacji, których ten nie zawiera. Wpisy sprzed jego podstawy są po terminie, więc ich nie porównujemy.
const nieznane=(rejestr,zdalne)=>zdalne.filter(z=>{
  const n=z.numer-podstawa(rejestr).numer
  return n>=0&&(n>rejestr.length||!glowaPo(rejestr,n).skrot.startsWith(z.poczatek))
})

export async function lustro({kopie,robocze,odbiorca,cel,swiadek=null,ssh=null,klucz=null,laboratorium=false,zegar=Date.now,pobierz=fetch}){
  wymagaj(/^age1[02-9ac-hj-np-z]{58}$/.test(odbiorca??''),503,'Nieprawidłowy klucz publiczny kopii')
  adres(cel)
  if(swiadek){
    const u=new URL(swiadek)
    wymagaj(u.protocol==='https:'||laboratorium&&u.protocol==='http:'&&u.hostname==='127.0.0.1',503,'Świadek wymaga adresu https')
  }
  const {stan,zapisz}=otworzStan(robocze),wKopie=join(robocze,'kopie'),wRejestr=join(robocze,'rejestr')
  for(const k of [wKopie,wRejestr])mkdirSync(k,{recursive:true,mode:0o700})
  const daleko=zeSlashem(cel),wyslij=(co,...opcje)=>rsync(ssh,'-a','--mkpath',...opcje,join(robocze,co)+'/',daleko+co+'/')
  const zaszyfruj=(skad,dokad,...o)=>wykonaj('age',[...o,'-r',odbiorca,'-o',dokad,skad])

  const bledy=[],probuj=async(co,fn)=>{try{await fn()}catch(e){bledy.push(co+': '+(e.kod?e.message:e.code??e.name))}}
  // Najpierw spis, potem własny rejestr. Ten tylko rośnie, więc na zdrowym serwerze zawsze zawiera to, co już wyszło.
  let zdalne=null
  await probuj('spis',async()=>{zdalne=rejestryZ(await spisZdalny(ssh,daleko+'rejestr/')??[],klucz)})
  if(zdalne?.obce)bledy.push('rejestr: obce pliki w drugiej lokalizacji: '+zdalne.obce)
  const rejestr=czytajRejestr(kopie,{klucz}),g=glowa(rejestr)
  // Rejestr krótszy albo inny niż ten, który już wyszedł, oznacza cofnięte dane. Wtedy niczego nie wysyłamy.
  for(const [kto,cale] of [['Świadek',!stan.swiadek||obejmuje(rejestr,stan.swiadek)],['Druga lokalizacja',(!stan.rejestr||obejmuje(rejestr,stan.rejestr))&&!nieznane(rejestr,zdalne??[]).length]])
    wymagaj(cale,409,kto+' zna usunięcia, których nie ma w rejestrze na serwerze. Niczego nie wysyłam.')
  const nazwa=nazwaRejestru(g,klucz)
  if(!existsSync(join(wRejestr,nazwa))){
    await zaszyfruj(join(kopie,'usuniecia.json'),join(wRejestr,'.nowy'))
    renameSync(join(wRejestr,'.nowy'),join(wRejestr,nazwa))
    for(const n of readdirSync(wRejestr))if(n!==nazwa)rmSync(join(wRejestr,n))
  }
  if(zdalne)await probuj('rejestr',async()=>{
    await wyslij('rejestr','--ignore-existing')
    zapisz({rejestr:{...g,czas:zegar(),cel}})
    // Poprzednie rejestry są już w całości w tym. Zostając, trzymałyby wpisy po terminie.
    const zbedne=zdalne.filter(z=>z.nazwa!==nazwa).map(z=>'--include='+z.nazwa)
    if(zbedne.length)await rsync(ssh,'-r','--delete',...zbedne,'--exclude=*',wRejestr+'/',daleko+'rejestr/')
  })
  // Po każdym usunięciu od razu, a poza tym raz na dobę na znak życia. Wiadomości co godzinę ktoś by w końcu wyciszył.
  const znany=stan.swiadek?.numer===g.numer&&stan.swiadek.skrot===g.skrot&&zegar()-stan.swiadek.czas<20*3600000
  if(swiadek&&!znany)await probuj('świadek',async()=>{
    const arkusz=join(robocze,'swiadek.txt')
    rmSync(arkusz,{force:true})
    await zaszyfruj(join(kopie,'usuniecia.json'),arkusz,'-a')
    // Numer i skrót także w tytule: powiadomienie na telefonie ucina albo odkłada do załącznika dłuższą treść, a do odtworzenia wystarczy tytuł.
    const r=await pobierz(swiadek,{method:'POST',body:napis(g)+'\n'+readFileSync(arkusz,'utf8'),redirect:'error',headers:{'content-type':'text/plain',title:napis(g)},signal:AbortSignal.timeout(20000)})
    await r.body?.cancel()
    wymagaj(r.ok,503,'odpowiedź '+r.status)
    zapisz({swiadek:{...g,czas:zegar()}})
  })
  if(zdalne)await probuj('kopie',async()=>{
    const nasze=new Set(spisKopii(kopie).map(k=>k.czas)),daleki=(await spisZdalny(ssh,daleko+'kopie/')??[]).map(n=>czasKopii(n.replace('.tar.age',''))).filter(ms=>ms!==null)
    // Nowy serwer przed pierwszą kopią. Nie ma czego wysyłać ani czego pilnować.
    if(!nasze.size&&!daleki.length)return
    const dobre=spisKopii(kopie).filter(k=>sprawdzKopie(k.katalog,{klucz}).ok).map(k=>k.nazwa)
    // Pusty dysk, świeży serwer ani serwer cofnięty w czasie nie mogą wyczyścić drugiej lokalizacji.
    wymagaj(dobre.length,409,'brak sprawnej kopii na serwerze, drugiej lokalizacji nie ruszam')
    // Świeża kopia, o której serwer nic nie wie, znaczy, że stracił ostatnie dane. Po dwóch dobach jej brak to zwykła rotacja.
    wymagaj(!daleki.some(ms=>zegar()-ms<PELNE_GODZINY*3600000&&!nasze.has(ms)),409,'druga lokalizacja ma świeże kopie, których nie ma na serwerze, nie ruszam jej')
    for(const n of dobre){
      const gotowy=join(wKopie,n+'.tar.age')
      if(existsSync(gotowy))continue
      await wykonaj('bash',['-o','pipefail','-c','tar -C "$1" -cf - "$2" | age -r "$3" -o "$4"','lustro',kopie,n,odbiorca,join(wKopie,'.nowy')])
      renameSync(join(wKopie,'.nowy'),gotowy)
    }
    for(const n of readdirSync(wKopie))if(!dobre.includes(n.replace('.tar.age','')))rmSync(join(wKopie,n))
    await wyslij('kopie','--delete-delay','--delay-updates')
    zapisz({kopie:{czas:zegar(),ile:dobre.length,ostatnia:dobre.at(-1)}})
  })
  return {ok:!bledy.length,rejestr:napis(g),kopii:stan.kopie?.ile??0,bledy}
}

// Po każdym uruchomieniu maszyny, zanim One otworzy bazy. Cały serwer mógł wrócić z obrazu dostawcy, razem z rejestrem i tym stanem,
// i sam z siebie tego nie zauważy. Druga lokalizacja pamięta najwyższy numer rejestru w nazwie pliku, więc klucz prywatny nie jest potrzebny.
// pierwszy: świadome ustawianie nowej drugiej lokalizacji, gdy nic w niej jeszcze nie ma. Później brak rejestru to zawsze odmowa.
export async function potwierdzStart({kopie,robocze,cel,ssh=null,klucz=null,pierwszy=false,rozruch=biezacyRozruch(),zegar=Date.now}){
  adres(cel)
  const {stan,zapisz}=otworzStan(robocze),nowa=pierwszy&&stan.rejestr?.cel!==cel,lista=await spisZdalny(ssh,zeSlashem(cel)+'rejestr/').catch(()=>undefined)
  const rejestr=czytajRejestr(kopie,{klucz}),g=glowa(rejestr)
  wymagaj(lista||lista===null&&nowa,503,'Druga lokalizacja nie odpowiada. Bez niej nie wiadomo, czy rejestr usunięć jest aktualny.')
  // Po pierwszej wysyłce jest tam zawsze co najmniej jeden rejestr. Pusty katalog niczego nie potwierdza.
  const zdalne=rejestryZ(lista??[],klucz),wynik=nieznane(rejestr,zdalne).length?'starszy':'zgodny'
  wymagaj(zdalne.length||nowa,503,'Druga lokalizacja nie ma żadnego rejestru usunięć tego serwera. Bez niego nie wiadomo, czy ten jest aktualny.')
  zapisz({start:{rozruch,wynik,...g,czas:zegar()}})
  return {wynik,rejestr:napis(g),zdalny:Math.max(0,...zdalne.map(z=>z.numer))}
}
// Czy wolno otworzyć bazy: potwierdzenie z tego uruchomienia maszyny, dla rejestru, który mamy teraz. Wystarcza na trzy godziny, bo
// kontener potrafi wrócić do starego obrazu bez nowego rozruchu jądra. Lustro odnawia je co godzinę.
export const WAZNOSC_POTWIERDZENIA=3*3600000
export function potwierdzonyStart(stan,rejestr,{rozruch=biezacyRozruch(),teraz=Date.now()}={}){
  const s=stan?.start
  if(!s||s.rozruch!==rozruch)return {ok:false,czekaj:true,powod:'Czekam na potwierdzenie rejestru usunięć w drugiej lokalizacji'}
  if(s.wynik!=='zgodny'||!obejmuje(rejestr,s))return {ok:false,czekaj:false,powod:'Druga lokalizacja zna usunięcia, których nie ma w rejestrze na tym serwerze. Dane są cofnięte. Odtwórz je z kopii.'}
  if(teraz-s.czas>WAZNOSC_POTWIERDZENIA)return {ok:false,czekaj:true,powod:'Potwierdzenie rejestru usunięć jest nieaktualne. Czekam na drugą lokalizację'}
  return {ok:true}
}

// Najnowszy rejestr z katalogu pobranego z drugiej lokalizacji.
export const najnowszyRejestr=katalog=>readdirSync(katalog).filter(n=>WZOR.test(n)).sort().at(-1)??null

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [plik,opcja]=process.argv.slice(2)
  try{
    const {plikKlucza,...u}=JSON.parse(readFileSync(plik,'utf8')),ustawienia={...u,laboratorium:false,klucz:kluczKopii(readFileSync(plikKlucza,'utf8'))}
    const s=await potwierdzStart({...ustawienia,pierwszy:opcja==='--pierwszy'})
    console.log(JSON.stringify(s))
    if(s.wynik!=='zgodny')process.exitCode=1
    else if(opcja!=='--start'){
      const w=await lustro(ustawienia)
      console.log(JSON.stringify(w))
      process.exitCode=w.ok?0:1
    }
  }catch(e){console.error(e.message);process.exitCode=1}
}
