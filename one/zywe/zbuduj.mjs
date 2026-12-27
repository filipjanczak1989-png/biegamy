// Budowa historii: osobny proces z własnym zegarem. Zaczyna kilkadziesiąt dni temu, przeżywa każdy dzień i kończy na chwili obecnej.
//   node one/zywe/zbuduj.mjs <katalog>
import {closeSync,existsSync,fsyncSync,mkdirSync,openSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {basename,join,resolve} from 'node:path'

const Prawdziwy=Date
let przesuniecie=0
globalThis.Date=class Date extends Prawdziwy{
  constructor(...a){a.length?super(...a):super(Prawdziwy.now()+przesuniecie)}
  static now(){return Prawdziwy.now()+przesuniecie}
}
// Zegar tylko do przodu: dzienniki One i Genesis nie przyjmują zdarzeń z przeszłości.
const ustaw=ms=>{if(ms>Date.now())przesuniecie=ms-Prawdziwy.now()}
const katalog=resolve(process.argv[2]??''),plik=join(katalog,'stan.json'),stan=existsSync(plik)?JSON.parse(readFileSync(plik,'utf8')):null
// Historia powstaje raz i w razie przerwania buduje się od zera, więc nie czekamy na dysk po każdym zapisie, tylko raz, na końcu.
// Doganianie dni pracuje już na gotowych danych i czeka na dysk jak zwykły start.
if(!stan){
  const wykonaj=DatabaseSync.prototype.exec,znane=new WeakSet()
  DatabaseSync.prototype.exec=function(sql){
    if(!znane.has(this)){
      znane.add(this)
      wykonaj.call(this,'PRAGMA synchronous=OFF; PRAGMA journal_mode=MEMORY')
    }
    return wykonaj.call(this,sql.replaceAll('synchronous=FULL','synchronous=OFF'))
  }
}
if(process.argv.includes('--director'))await import('../product-first/para.mjs')
const {OSOBY,ulica}=await import('./obsada.mjs'),{bazy,kontaOsob,otworz}=await import('./serwer.mjs'),{SYSTEM}=await import('../genesis/genesis.mjs')
const {zycie,dzis,dodaj,poniedzialek}=await import('./zycie.mjs')
// BM_ZYWE_TERAZ: chwila udawana przez test, który sprawdza doganianie dni.
const TYGODNI=10,WERSJA=2,teraz=Number(process.env.BM_ZYWE_TERAZ)||Prawdziwy.now()-60000,dzien=dzis(teraz)
if(stan&&stan.wersja!==WERSJA){console.error('To studio zbudowało inne wydanie One. Uruchom z --od-nowa, dawne zostanie obok jako kopia.');process.exit(1)}
// Budowa przerwana w połowie nie ma pliku stanu. Jej bazy odkładamy na bok i zaczynamy od zera.
const przerwane=stan?[]:Object.values(bazy(katalog)).flatMap(p=>[p,p+'-wal',p+'-shm']).filter(p=>existsSync(p))
if(przerwane.length){
  const obok=join(katalog,'przerwane-'+new Date().toISOString().replace(/\D/g,'').slice(0,14))
  mkdirSync(obok)
  for(const p of przerwane)renameSync(p,join(obok,basename(p)))
}
const konta=kontaOsob(katalog,OSOBY)
let t0=performance.now()
const lap=co=>{console.log(co,Math.round(performance.now()-t0),'ms');t0=performance.now()}
const zapisz=s=>writeFileSync(plik,JSON.stringify(s)+'\n')
async function przezyj(od,fn,opis){
  przesuniecie=od-Prawdziwy.now()
  const L=await otworz(katalog,konta,{budowa:true,ulica:opis})
  try{
    const z=zycie({adres:L.adres,wystaw:id=>L.testowy.wystaw('sub-'+id,{waznosc:3600000}),g:L.g,SYSTEM,konta,ulica:opis,ustaw,pisz:t=>console.log(t)})
    await fn(z)
    for(const [k,l] of z.odmowy)console.log(l.length+'× '+k+(process.env.BM_ZYWE_POKAZ?'\n   '+l.slice(0,3).join('\n   '):''))
  }finally{await L.zamknij()}
}
if(!stan){
  const poczatek=dodaj(poniedzialek(dzien),-7*TYGODNI),opis=ulica(dodaj(poniedzialek(dzien),-28),dodaj(poniedzialek(dzien),69)),przed=dodaj(poczatek,-1)
  if(process.argv.includes('--director')){
    // Obie ulice od pierwszego dnia. Dołączenie tylko do Świetlików.
    const {org,id,nazwa,okno:{start,koniec,limitM,celM}}=opis
    const d={nazwa,organizator:'Klub laboratoryjny',opis:'Wspólne kilometry studia. Dane syntetyczne.',rodzaj:'Społeczna',aktywnosc:'Biegi One',celM,limitM,start,koniec,prywatnosc:'Organizacja · od 3 osób',miejsce:1,styl:'Las',znak:'Liść'}
    Object.assign(opis,{soul:true,identity:true,siec:[{org,id,d},{org,id:'fabianka',d:{...d,nazwa:'Ulica Fabianka',celM:100000,miejsce:0,styl:'Bursztyn',znak:'Serce'}}]})
  }
  await przezyj(Prawdziwy.parse(przed+'T06:00:00Z'),async z=>{
    await z.otworzStudio(przed)
    lap('otwarcie')
    const ile=await z.zyj({od:Prawdziwy.parse(przed+'T20:00:00Z'),do:teraz,poczatek,ostatni:dzien,sceny:true})
    lap('życie, wydarzeń '+ile)
    await z.przyszlosc(dzien)
    await z.dalszeZajecia(poczatek)
    const suma=await z.sumaUlicy()
    if(suma&&!opis.siec)opis.okno.celM=Math.ceil((suma+1500)*8/6/10000)*10000
    lap('przyszłość')
  },opis)
  for(const p of Object.values(bazy(katalog))){const f=openSync(p,'r+');fsyncSync(f);closeSync(f)}
  zapisz({wersja:WERSJA,poczatek,budowa:dzien,do:teraz,ulica:opis})
}else if(teraz-stan.do>3600000){
  // Laboratorium było wyłączone. Ludzie żyli dalej, więc przeżywamy brakujące dni tak samo jak historię, od chwili, w której przerwaliśmy.
  await przezyj(stan.do+1000,async z=>{
    const ile=await z.zyj({od:stan.do,do:teraz,poczatek:stan.poczatek,budowa:stan.budowa,ostatni:dzien})
    lap('dogonione dni, wydarzeń '+ile)
  },stan.ulica)
  zapisz({...stan,do:teraz})
}
