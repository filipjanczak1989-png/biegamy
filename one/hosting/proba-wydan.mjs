// Aktualizacja z prawdziwego poprzedniego wydania i powrót do niego: prawdziwe procesy obu wydań, syntetyczne osoby, tylko ten komputer.
//   node one/hosting/proba-wydan.mjs <katalog poprzedniego wydania>
// Katalog to czysta kopia tamtego commita po „node one/instaluj.mjs”. Testy w hosting-gospodarz.test.mjs grają wydania tym samym kodem, więc nie
// zobaczą, że dawny kod nie czyta wpisów nowego. Ta próba tak.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,mkdtempSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {nowySekret,totp,wydawcaProbny} from '../convergence/wydawca-probny.mjs'
import {plikiW,sprawdzKopie} from './kopie.mjs'
import {bezNowychUwag,cofnij,wdroz} from './wydania.mjs'

if(!process.argv[2])throw Error('Użycie: node one/hosting/proba-wydan.mjs <katalog poprzedniego wydania>')
const dawne=resolve(process.argv[2]),obecne=fileURLToPath(new URL('../../',import.meta.url))
const commit=kat=>execFileSync('git',['-C',kat,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),STARE=commit(dawne),NOWE=commit(obecne)
assert.notEqual(STARE,NOWE,'to jest to samo wydanie')
// Czego dawne wydanie jeszcze nie zna, wynika z jego plików. Od tego zależy, czy powrót po użyciu nowości cokolwiek kosztuje.
const znaKarnety=existsSync(join(dawne,'one/studio/karnety.mjs')),znaKonsultacje=existsSync(join(dawne,'one/konsultacje.mjs'))
const osoby=[{email:'wiola@example.test',haslo:'haslo-wioli-1',totp:nowySekret()},{email:'ania@example.test',haslo:'haslo-ani-22'}]
const dir=mkdtempSync(join(tmpdir(),'wydania-')),bazy=join(dir,'bazy'),kopie=join(dir,'kopie'),w=wydawcaProbny(osoby),wydawca=await w.start(),czekaj=ms=>new Promise(r=>setTimeout(r,ms))
mkdirSync(join(dir,'wydania'))
for(const [sha,kat] of [[STARE,dawne],[NOWE,obecne]])symlinkSync(kat,join(dir,'wydania',sha))
const wolnyPort=async()=>{const s=createServer().listen(0,'127.0.0.1');await once(s,'listening');const {port}=s.address();s.close();await once(s,'close');return port}
const klucz=()=>randomBytes(16).toString('hex'),dzien=za=>new Date(Date.now()+za*86400000).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})

async function uruchom(sha,katalog,cel){
  const port=await wolnyPort(),zdrowie=await wolnyPort(),plik=join(dir,'k-'+randomBytes(4).toString('hex')+'.json')
  writeFileSync(plik,JSON.stringify({tryb:'proba',katalog,kopie:cel,port,zdrowie,logowanie:{wydawca,klucz:w.kluczPubliczny},commit:sha}))
  const p=spawn(process.execPath,['--no-warnings','one/hosting/start.mjs'],{cwd:join(dir,'wydania',sha),stdio:['ignore','ignore','pipe'],env:{...process.env,BIEGAMY_ONE_KONFIGURACJA:plik}})
  let bledy=''
  p.stderr.setEncoding('utf8').on('data',x=>{bledy=(bledy+x).slice(-4000)})
  const koniec=once(p,'exit'),stan=async()=>(await fetch('http://127.0.0.1:'+zdrowie+'/szczegoly')).json()
  for(const kres=Date.now()+60000;Date.now()<kres&&p.exitCode===null;await czekaj(200))if(await stan().catch(()=>null))return {p,port,stan,koniec}
  if(p.exitCode===null){p.kill('SIGKILL');await koniec}
  return {p,koniec,powod:/^\w*Error: (.+)$/m.exec(bledy)?.[1]??bledy.trim().split('\n')[0]}
}
let zywa=null
const usluga={
  start:async()=>{const {readlinkSync}=await import('node:fs');zywa=await uruchom(readlinkSync(join(dir,'biezace')).slice(-40),bazy,kopie)},
  async stop(){if(zywa?.p.exitCode===null){zywa.p.kill('SIGTERM');await zywa.koniec}zywa=null},
  stan:async()=>zywa?.stan?zywa.stan():null,
  async kopia(){
    const bylo=new Set(readdirSync(kopie))
    zywa.p.kill('SIGUSR2')
    for(;;await czekaj(100)){const n=readdirSync(kopie).find(n=>!bylo.has(n)&&!n.startsWith('.')&&sprawdzKopie(join(kopie,n)).ok);if(n)return {katalog:join(kopie,n)}}
  }
}
let powodProby=null
async function probaNaKopii(sha,katalog,dotad){
  const x=await uruchom(sha,katalog,join(katalog,'kopie'))
  if(!x.stan){powodProby=x.powod;return false}
  const s=await x.stan()
  x.p.kill('SIGTERM')
  await x.koniec
  return s.commit===sha&&bezNowychUwag(s,dotad)
}
const o={baza:dir,bazy,kopie,usluga,probaNaKopii,limit:60000,pisz:x=>console.log('  · '+x)}

async function dowod(osoba){
  const zapytaj=async(sciezka,tresc,z)=>(await fetch(wydawca+sciezka,{method:'POST',headers:{apikey:w.kluczPubliczny,'content-type':'application/json',...(z?{authorization:'Bearer '+z}:{})},body:JSON.stringify(tresc)})).json()
  const s=await zapytaj('/token?grant_type=password',{email:osoba.email,password:osoba.haslo})
  if(!osoba.totp)return s.access_token
  const [f]=s.user.factors,c=await zapytaj('/factors/'+f.id+'/challenge',{},s.access_token)
  return (await zapytaj('/factors/'+f.id+'/verify',{challenge_id:c.id,code:totp(osoba.totp,Date.now())},s.access_token)).access_token
}
async function one(typ,q,sesja,rewizja){
  const adres='http://127.0.0.1:'+zywa.port,r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})}),j=await r.json().catch(()=>null)
  assert.equal(r.status,200,typ+' '+JSON.stringify(q).slice(0,160)+' → '+r.status+' '+(j?.opis??''))
  return j
}
const zetony=[]
async function jako(kto,rola){
  zetony[kto]=(await one('wejscie',{typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(osoby[kto])})).zeton
  const {sesja}=await one('wejscie',{typ:'wejdz',zeton:zetony[kto],org:'las',rola})
  return async(typ,q={})=>one(typ,q,sesja,(await one('kontekst',{},sesja)).rewizja)
}
const biegi=async()=>(await (await jako(1,'zawodnik'))('treningi')).wpisy.map(x=>x.metry).sort()
const wizyty=pliki=>{const db=new DatabaseSync(pliki.serie,{readOnly:true});try{return JSON.parse(db.prepare('SELECT dane FROM migawka').get().dane).wizyty.filter(z=>z.karnet).length}finally{db.close()}}
const konsultacje=pliki=>{const db=new DatabaseSync(pliki.klub,{readOnly:true});try{return db.prepare("SELECT 1 FROM sqlite_master WHERE name='konsultacje'").get()?db.prepare('SELECT count(*) n FROM konsultacje').get().n:0}finally{db.close()}}
const krok=t=>console.log('OK '+t)

try{
  assert.equal((await wdroz({...o,sha:STARE})).wynik,'wdrozone')
  for(const [i,nazwa] of ['Wiola','Ania'].entries())await one('wejscie',{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(osoby[i]),nazwa}).then(x=>{osoby[i].konto=x.konto;zetony[i]=x.zeton})
  await one('wejscie',{typ:'zaloz',zeton:zetony[0],id:'las',nazwa:'Studio Las',rodzaj:'studio',klucz:'o'})
  await one('wejscie',{typ:'polecenie',zeton:zetony[0],org:'las',rola:'wlasciciel',q:{typ:'zapros',konto:osoby[1].konto,rola:'zawodnik',klucz:'z'}})
  await one('wejscie',{typ:'odpowiedz',zeton:zetony[1],org:'las',rola:'zawodnik',tak:true,klucz:'z'})
  // Wiola prowadzi studio i jest też trenerką Ani.
  await one('wejscie',{typ:'polecenie',zeton:zetony[0],org:'las',rola:'wlasciciel',q:{typ:'zapros',konto:osoby[0].konto,rola:'trener',klucz:'t1'}})
  await one('wejscie',{typ:'odpowiedz',zeton:zetony[0],org:'las',rola:'trener',tak:true,klucz:'t2'})
  await one('wejscie',{typ:'polecenie',zeton:zetony[0],org:'las',rola:'wlasciciel',q:{typ:'polacz',zawodnik:osoby[1].konto,trener:osoby[0].konto,klucz:'p'}})
  await one('wejscie',{typ:'polecenie',zeton:zetony[1],org:'las',rola:'zawodnik',q:{typ:'udziel',odbiorca:osoby[0].konto,zakresy:['plan','treningi'],klucz:'zg'}})
  const zapisz=async(metry,godzin,wersja)=>(await jako(1,'zawodnik'))('zapiszReczny',{utc:Date.now()-godzin*3600000,metry,czas:Math.round(metry*.36),wersja,potwierdzam:true})
  await zapisz(4000,30,0)
  krok('poprzednie wydanie '+STARE.slice(0,8)+' działa, ma studio, dwie osoby i trening')

  assert.equal((await wdroz({...o,sha:NOWE})).wynik,'wdrozone')
  assert.deepEqual(await biegi(),[4000])
  await zapisz(5000,3,1)
  krok('aktualizacja do '+NOWE.slice(0,8)+': wczorajszy trening jest, nowy się zapisał')

  const bez=await cofnij({...o,sha:STARE,kopia:ostatnia('przed-aktualizacja')})
  assert.deepEqual([bez.wynik,bez.bazy,(await usluga.stan()).commit,await biegi()],['cofniete','bez zmian',STARE,[4000,5000]])
  krok('powrót, gdy nikt nie użył nowości: nic nie ginie, także trening po aktualizacji'+(bez.uwaga?'. '+bez.uwaga.slice(0,120):''))

  assert.equal((await wdroz({...o,sha:NOWE})).wynik,'wdrozone')
  const wiola=await jako(0,'wlasciciel'),os=(typ,q={})=>wiola('studioOs',{typ,...q})
  const {id:produkt}=await os('produkt',{nazwa:'Miesiąc',rodzaj:'czasowy',dni:30,obejmuje:'wszystko'})
  await os('wydajKarnet',{klucz:klucz(),konto:osoby[1].konto,produkt})
  const {wzor}=await os('zaplanuj',{nazwa:'Interwały',godzina:'18:00',miejsce:'a',limit:3,rodzaj:'grupowe',minuty:60,od:dzien(1),tygodnie:1})
  await (await jako(1,'zawodnik'))('zapiszMnie',{zajecia:wzor+'-'+dzien(1),cykl:0})
  await (await jako(0,'trener'))('umowKonsultacje',{id:klucz(),wersja:0,zawodnik:osoby[1].konto,dzien:dzien(2),od:1080,minuty:30,forma:'telefon'})
  assert.deepEqual([wizyty(plikiW(bazy)),konsultacje(plikiW(bazy))],[1,1],'zapis na zajęcia opłacony karnetem i konsultacja')
  const {od}=await usluga.stan(),powrot=await cofnij({...o,sha:STARE,kopia:ostatnia('przed-aktualizacja')})
  if(znaKarnety){
    // Dawne wydanie czyta wszystko poza tabelą, której nie zna. Zapisy zostają w pliku i wracają na ekran po następnej aktualizacji.
    assert.deepEqual([powrot.wynik,powrot.bazy,(await usluga.stan()).commit,await biegi()],['cofniete','bez zmian',STARE,[4000,5000]])
    assert.deepEqual([wizyty(plikiW(bazy)),konsultacje(plikiW(bazy))],[1,1])
    assert.equal(/konsultacje/.test(powrot.uwaga??''),!znaKonsultacje,powrot.uwaga)
    krok('powrót po użyciu nowości: sam kod, zapisy zostają w bazach'+(powrot.uwaga?'. '+powrot.uwaga:''))

    assert.equal((await wdroz({...o,sha:NOWE})).wynik,'wdrozone')
    const kalendarz=(await (await jako(1,'zawodnik'))('mojKalendarz',{od:dzien(1)})).wpisy.map(x=>x.co)
    assert.deepEqual([await biegi(),wizyty(plikiW(bazy)),kalendarz.filter(x=>x==='konsultacja').length,kalendarz.filter(x=>x==='zajecia').length],[[4000,5000],1,1,1])
    assert.deepEqual((await usluga.stan()).uwagi?.filter(u=>/nie zna|konsultacje/.test(u))??[],[])
    krok('druga aktualizacja: konsultacja i zajęcia są znowu w kalendarzu zawodniczki')
  }else{
    assert.deepEqual([powrot.wynik,powrot.dziala,(await usluga.stan()).od],['zgoda',NOWE,od])
    krok('powrót po użyciu karnetów: dawny kod nie czyta wizyty („'+powodProby+'”), więc polecenie pyta o zgodę, a usługa pracuje bez przerwy')

    const po=await cofnij({...o,sha:STARE,kopia:ostatnia('przed-aktualizacja'),zDanymi:true})
    assert.deepEqual([po.wynik,(await usluga.stan()).commit,await biegi()],['cofniete',STARE,[4000,5000]])
    assert.equal(wizyty(plikiW(join(kopie,po.bazy.odlozone))),1,'zapisy z czasu po aktualizacji leżą obok')
    krok('po zgodzie wracają dane z chwili aktualizacji, a nowsze bazy są odłożone')

    assert.equal((await wdroz({...o,sha:NOWE})).wynik,'wdrozone')
    assert.deepEqual([await biegi(),wizyty(plikiW(bazy))],[[4000,5000],0])
    krok('druga aktualizacja z tych samych danych')
  }
}finally{
  await usluga.stop()
  await w.zamknij()
  rmSync(dir,{recursive:true,force:true})
}
function ostatnia(powod){
  const l=readdirSync(kopie).filter(n=>existsSync(join(kopie,n,'manifest.json'))).map(n=>({n,m:sprawdzKopie(join(kopie,n)).manifest})).filter(x=>x.m?.powod===powod&&x.m.commit===STARE).sort((a,b)=>a.m.czas-b.m.czas)
  return join(kopie,l.at(-1).n)
}
