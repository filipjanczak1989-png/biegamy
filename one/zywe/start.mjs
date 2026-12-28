// Żywe laboratorium One: jedno uruchomienie, studio pełne ludzi i dziesięć tygodni wspólnej historii. Same dane zmyślone, tylko ten komputer.
//   node one/zywe/start.mjs                  otwiera One, a za pierwszym razem najpierw buduje historię
//   node one/zywe/start.mjs --przygotuj      tylko buduje albo dogania dzisiejszy dzień
//   node one/zywe/start.mjs --od-nowa        zaczyna od świeżego studia, dawne zostaje obok jako kopia
//   node one/zywe/start.mjs --diagnostyka    paczka z błędami serwera dla kogoś, kto naprawia. Bez danych osób, działa też przy otwartym One
//   --flagship                               drugi klub: BiegaMy Smart Fitness, pełna siłownia z ruchem na żywo (osobny katalog)
//   --zegarek --port-8191                    do tego próbny zegarek Filipa z dzisiejszym treningiem (Moje konto, Zegarek). Wymaga stałego adresu
import '../przygotuj.mjs'
import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'

const flagship=process.argv.includes('--flagship'),{OSOBY,ORG,TRENER}=await import(flagship?'./flagship-obsada.mjs':'./obsada.mjs')

const jest=n=>process.argv.includes(n)
if(jest('--zegarek')&&!jest('--port-8191')){console.error('Próbny zegarek wymaga też --port-8191.');process.exitCode=1}
if(jest('--zegarek')&&flagship){console.error('Próbny zegarek jest w studiu Świetlik, bez --flagship.');process.exitCode=1}
if(!process.exitCode){
  const katalog=process.env.BM_ZYWE??fileURLToPath(new URL('../zywe-lokalne'+(flagship?'-flagship':''),import.meta.url)),stan=join(katalog,'stan.json')
  if(jest('--diagnostyka')){
    const plik=(await import('./serwer.mjs')).dziennikBledow(katalog).zapiszPaczke(join(katalog,'diagnostyka'),{usluga:null})
    console.log('Paczka: '+plik+'\nNie ma w niej danych osób: tylko rodzaje błędów, miejsca w kodzie i liczby.')
    process.exit(0)
  }
  if(jest('--od-nowa')&&existsSync(katalog))renameSync(katalog,katalog+'-'+new Date().toISOString().replace(/\D/g,'').slice(0,14))
  console.log(flagship?existsSync(stan)?'Otwieram Flagship Studio. Świeżą historię do dziś zbuduje --od-nowa.':'Buduję Flagship Studio: 500 klientów, 56 stanowisk, treningi siłowe i pięć tygodni historii. To potrwa półtorej minuty, tylko za pierwszym razem.':existsSync(stan)?'Sprawdzam, co działo się w studiu od ostatniego razu.':'Buduję studio i dziesięć tygodni historii. To potrwa chwilę, tylko za pierwszym razem.')
  const b=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL(flagship?'zbuduj-flagship.mjs':'zbuduj.mjs',import.meta.url)),katalog,...(jest('--director')?['--director']:[])],{stdio:['ignore','inherit','inherit'],timeout:600000,windowsHide:true})
  if(b.status!==0){console.error('Nie udało się przygotować laboratorium.');process.exit(1)}
  if(jest('--przygotuj'))process.exit(0)
  const {kontaOsob,otworz,przygotujUlice}=await import('./serwer.mjs')
  const nazwyRol={trener:'trener',zawodnik:'zawodnik',wlasciciel:'właściciel',administrator:'administrator',pracownik:'recepcja'},nazwyFunkcji={manager:'menedżer',technik:'technik',ksiegowosc:'księgowość',instruktor:'instruktor'}
  // Na stronie logowania stoją tylko osoby, które warto odwiedzić. Reszta żyje w tle.
  const trasa=konta=>OSOBY.filter(o=>o.opis&&konta.some(k=>k.konto===o.id)).map(o=>{
    const k=konta.find(k=>k.konto===o.id)
    const kolejnosc=['trener','zawodnik','wlasciciel','administrator','pracownik']
    return {nazwa:o.nazwa,opis:o.opis,email:k.email,haslo:k.haslo,kod:k.kod,wejscia:kolejnosc.filter(r=>o.role.includes(r)).map(rola=>({org:ORG,rola,nazwa:nazwyFunkcji[o.funkcja]??nazwyRol[rola]}))}
  })
  const zapis=JSON.parse(readFileSync(stan,'utf8'))
  // Klucz niedokończonych biegów na telefonach (alpha/mobile/klucz.mjs). Powstaje raz, zostaje przy studiu i nie trafia do paczek.
  if(!process.env.BM_ALPHA_DRAFT_SECRET){
    const klucz=join(katalog,'szkice.klucz')
    try{writeFileSync(klucz,randomBytes(32),{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
    process.env.BM_ALPHA_DRAFT_SECRET=klucz
  }
  const zegarek=jest('--zegarek')?await (await import('./zegarek.mjs')).zegarekOsoby(katalog,{osoba:TRENER,nazwa:OSOBY.find(o=>o.id===TRENER).nazwa,powrot:'http://127.0.0.1:8191/zegarek'}):null
  if(jest('--director'))przygotujUlice(zapis.ulica,ORG,OSOBY)
  const L=await otworz(katalog,kontaOsob(katalog,OSOBY),{director:jest('--director'),trasa,ruch:flagship,ulica:zapis.ulica,zegarek:zegarek?.ustawienia,port:jest('--port-8191')?8191:0})
  console.log(L.adres+' • wspólna sesja One, Heritage i Genesis')
  if(process.platform==='win32'&&jest('--director')&&process.env.BM_DIRECTOR_OPEN==='1'){
    const cel=new URL(L.adres)
    if(cel.origin==='http://127.0.0.1:'+cel.port&&cel.port){
      const wynik=spawnSync('rundll32.exe',['url.dll,FileProtocolHandler',cel.origin],{windowsHide:true})
      if(wynik.status!==0)console.log('Otwórz adres One podany powyżej.')
    }
  }
  const klubZywy=flagship?await (async()=>{
    const {ruchy,klubNaZywo}=await import('./ruch.mjs')
    return klubNaZywo(ruchy({adres:L.adres,wystaw:id=>L.testowy.wystaw('sub-'+id,{waznosc:3600000}),org:ORG,osoby:OSOBY}),{urzadzenia:JSON.parse(readFileSync(join(katalog,'urzadzenia.json'),'utf8')),klienci:OSOBY.filter(o=>o.role[0]==='zawodnik').slice(1).map(o=>o.id),pisz:t=>console.log(t)})
  })():null
  // Do tej chwili wszystko działo się naprawdę. Następny start dogania dopiero to, co będzie po niej.
  const zaznacz=()=>{writeFileSync(stan,JSON.stringify({...zapis,do:Date.now()})+'\n');zegarek?.zapisz()}
  const tetno=setInterval(()=>{zaznacz();void L.straznik()?.tura()},60000)
  tetno.unref()
  zaznacz()
  const koniec=()=>{clearInterval(tetno);zaznacz();void Promise.resolve(klubZywy?.stop()).then(()=>L.zamknij()).then(()=>zegarek?.zamknij()).then(()=>process.exit(0))}
  process.once('SIGINT',koniec)
  process.once('SIGTERM',koniec)
  process.stdin.once('end',koniec)
  process.stdin.resume()
}
