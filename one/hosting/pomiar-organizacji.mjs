// Ile studiów, klubów i trenerów mieści jeden serwer One. Prawdziwy gospodarz w osobnym procesie, wszyscy zmyśleni, sieć wyłącznie 127.0.0.1.
//   node one/hosting/pomiar-organizacji.mjs [1 10 30 100] [--osob=50] [--tygodni=26] [--zapisz]
// Każda organizacja ma właściciela, dwóch trenerów, zawodników i pół roku wizyt raz w tygodniu. Pytamy o cztery rzeczy, które rosną razem z liczbą
// organizacji: start serwera, zwykły odczyt, zapis na zajęcia i to, ile czeka jedna organizacja, gdy w innej zmieni się rola albo zgoda.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {cpus,tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {fileURLToPath} from 'node:url'

const tu=fileURLToPath(import.meta.url),org=i=>'klub-'+String(i).padStart(3,'0'),DOBA=86400000
const dzien=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(t),ZAJECIA='z00000001',JUTRO='z00000002'
if(process.send)await serwer()
else await pomiar()

async function serwer(){
  const {gospodarz}=await import('./gospodarz.mjs'),{SYSTEM}=await import('../genesis/genesis.mjs')
  let u
  process.on('message',async ([co,q])=>{
    const start=performance.now()
    if(co==='start'){u=await gospodarz({...q,pisz(){}});return process.send({port:u.port,ms:performance.now()-start,pamiec:process.memoryUsage().rss})}
    if(co==='konta')for(const o of q)u.g.zarejestruj(SYSTEM,{id:o.konto,nazwa:o.nazwa,dostawca:'biegamy',podmiot:o.id})
    if(co==='role')for(const {org,trenerzy,zawodnicy} of q){
      for(const t of trenerzy)u.g.nadajRole(SYSTEM,{org,konto:t.konto,rola:'trener'})
      for(const [i,z] of zawodnicy.entries()){
        const trener=trenerzy[i%trenerzy.length].konto
        u.g.nadajRole(SYSTEM,{org,konto:z.konto,rola:'zawodnik'})
        u.g.polaczZTrenerem(SYSTEM,{org,zawodnik:z.konto,trener})
        u.g.udzielZgody(z.konto,{org,odbiorca:trener,zakresy:['plan','treningi'],tekst:'one-zgoda-trener-v2'})
      }
    }
    // Zmiana, której w tej organizacji nikt nie zauważa: ktoś gdzie indziej poprawia nazwę konta.
    if(co==='zmiana')u.g.zmienKonto(q.konto,{id:q.konto,nazwa:q.nazwa},q.klucz)
    if(co==='kopia')u.kopia()
    if(co==='koniec'){await u.stop();process.exit(0)}
    process.send({ms:performance.now()-start,pamiec:process.memoryUsage().rss})
  })
}

async function pomiar(){
  const liczba=(nazwa,d)=>Number(process.argv.find(a=>a.startsWith('--'+nazwa+'='))?.split('=')[1]??d)
  const ile=process.argv.slice(2).filter(a=>/^\d+$/.test(a)).map(Number),osob=liczba('osob',50),tygodni=liczba('tygodni',26),wyniki=[]
  for(const n of ile.length?ile:[1,10,30,100]){
    const w=await jeden(n,osob,tygodni)
    wyniki.push(w)
    console.log([w.organizacji+' organizacji, '+w.osob+' osób, '+w.wizyt+' wpisów w dzienniku wizyt','start serwera '+w.startMs+' ms, pamięć '+w.pamiecMB+' MB, bazy '+w.bazyMB+' MB','odczyt kalendarza: mediana '+w.odczyt.p50+' ms',
      'zapis na zajęcia: mediana '+w.zapis.p50+' ms, najdłużej '+w.zapis.max+' ms','po zmianie w innej organizacji pierwsze żądanie czeka '+w.poZmianie.p50+' ms, najdłużej '+w.poZmianie.max+' ms','kopia zatrzymuje serwer na '+w.kopiaMs+' ms'].join('\n  '))
  }
  if(process.argv.includes('--zapisz'))writeFileSync(new URL('./POMIAR-ORGANIZACJI.json',import.meta.url),JSON.stringify({maszyna:{procesor:cpus()[0].model,rdzeni:cpus().length},node:process.version,osobWOrganizacji:osob,tygodni,wyniki},null,1)+'\n')
}

// Pół roku cotygodniowych zajęć w każdej organizacji, w tej postaci, w jakiej zapisuje je One. Odtworzenie przy starcie sprawdza każdy wpis.
function historia(organizacje,tygodni,teraz){
  const wizyty=[],start=teraz-tygodni*7*DOBA
  for(const {org,zawodnicy} of organizacje){
    const zaj=(id,nazwa,godzina)=>({id,nazwa,godzina,miejsce:'a',limit:200}),wzor=zaj(ZAJECIA,'Trening grupowy','18:00'),jutro=zaj(JUTRO,'Otwarte','19:00')
    for(const z of [wzor,jutro])wizyty.push({org,typ:'noweZajecia',zajecia:z,czas:start})
    for(const {konto} of zawodnicy)wizyty.push({org,typ:'wejscia',klient:konto,ile:100,czas:start})
    for(let t=0;t<tygodni;t++){
      const kiedy=start+t*7*DOBA
      if(t%12===0)wizyty.push({org,typ:'cyklGrafiku',wzor,q:{wzor:ZAJECIA,od:dzien(kiedy),tygodnie:Math.min(12,tygodni-t),wyjatki:[]},czas:kiedy})
      const zajecia=ZAJECIA+'-'+dzien(kiedy)
      for(const typ of ['rezerwuj','obecnosc'])for(const {konto} of zawodnicy)wizyty.push({org,klient:konto,zajecia,typ,czas:kiedy})
    }
    wizyty.push({org,typ:'cyklGrafiku',wzor:jutro,q:{wzor:JUTRO,od:dzien(teraz+DOBA),tygodnie:1,wyjatki:[]},czas:teraz})
  }
  return wizyty
}

async function jeden(n,osob,tygodni){
  const {wydawcaProbny}=await import('../convergence/wydawca-probny.mjs'),{nowyNumer}=await import('../genesis/uwierzytelnienie.mjs'),{randomBytes,randomUUID}=await import('node:crypto'),{DatabaseSync}=await import('node:sqlite'),{plikiW}=await import('./kopie.mjs')
  let nr=0
  const osoba=imie=>({id:randomUUID(),konto:nowyNumer(),nazwa:imie+' '+ ++nr,email:'osoba-'+nr+'@example.test',haslo:randomBytes(9).toString('hex')})
  const organizacje=Array.from({length:n},(_,i)=>({org:org(i),szef:osoba('Szef'),trenerzy:[osoba('Trener'),osoba('Trener')],zawodnicy:Array.from({length:osob-3},()=>osoba('Zawodnik'))}))
  // Zalogować się musi tylko ten, kto w pomiarze klika. Reszta ma konta, role i zgody.
  const moja=organizacje[0],klikaja=moja.zawodnicy.slice(0,12),wydawca=wydawcaProbny([...organizacje.map(o=>o.szef),...klikaja]),adres=await wydawca.start(),dir=mkdtempSync(join(tmpdir(),'organizacje-')),katalog=join(dir,'bazy')
  const ustawienia={tryb:'proba',katalog,kopie:join(dir,'kopie'),logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny}}
  let proces
  const uruchom=()=>{proces=fork(tu,{execArgv:['--no-warnings','--max-old-space-size=3072'],env:{...process.env,TZ:'Europe/Warsaw'}})}
  const zapytaj=async(co,q)=>{const w=once(proces,'message');proces.send([co,q]);return (await w)[0]},zamknij=async()=>{const k=once(proces,'exit');proces.send(['koniec']);await k}
  try{
    uruchom()
    let {port}=await zapytaj('start',ustawienia)
    async function one(typ,q={},s=null){
      const o='http://127.0.0.1:'+port,r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ,q,...(s?{sesja:s.sesja,rewizja:s.rewizja}:{})})}),j=await r.json().catch(()=>null)
      if(r.status!==200)throw Error(typ+' '+JSON.stringify(q)+' → '+r.status)
      return j
    }
    async function zaloguj(x){
      const s=await (await fetch(adres+'/token?grant_type=password',{method:'POST',headers:{apikey:wydawca.kluczPubliczny,'content-type':'application/json'},body:JSON.stringify({email:x.email,password:x.haslo})})).json()
      return (await one('wejscie',{typ:'zaloguj',dostawca:'biegamy',dowod:s.access_token})).zeton
    }
    await zapytaj('konta',organizacje.flatMap(o=>[o.szef,...o.trenerzy,...o.zawodnicy].map(({konto,nazwa,id})=>({konto,nazwa,id}))))
    for(const [i,o] of organizacje.entries()){
      // Logowanie przyjmuje najwyżej 120 wejść na minutę.
      if(i&&i%100===0)await new Promise(r=>setTimeout(r,61000))
      await one('wejscie',{typ:'zaloz',zeton:await zaloguj(o.szef),id:o.org,nazwa:'Klub '+i,rodzaj:'studio',klucz:'o'})
    }
    await zapytaj('role',organizacje)
    // Jedno żądanie, żeby serwer zapisał migawkę z profilami, a potem dziennik wizyt dopisany przy zatrzymanym serwerze.
    const wejdz=async x=>{const {sesja}=await one('wejscie',{typ:'wejdz',zeton:await zaloguj(x),org:moja.org,rola:'zawodnik'});return {sesja,rewizja:(await one('kontekst',{},{sesja})).rewizja}}
    await wejdz(klikaja[0])
    await zamknij()
    const wizyty=historia(organizacje,tygodni,Date.now()),db=new DatabaseSync(plikiW(katalog).serie)
    try{const {dane}=db.prepare('SELECT dane FROM migawka').get();db.prepare('UPDATE migawka SET dane=?').run(JSON.stringify({...JSON.parse(dane),wizyty}))}finally{db.close()}
    uruchom()
    const start=await zapytaj('start',ustawienia)
    port=start.port
    await new Promise(r=>setTimeout(r,n>=100?61000:0))
    const sesje=[]
    for(const x of klikaja)sesje.push(await wejdz(x))
    const mierz=async f=>{const t=performance.now();await f();return performance.now()-t},rozklad=t=>{const s=t.toSorted((a,b)=>a-b);return {p50:Math.round(s[Math.floor(s.length/2)]*10)/10,max:Math.round(s.at(-1)*10)/10}}
    const odczyt=[],zapis=[],poZmianie=[],jutro=JUTRO+'-'+dzien(Date.now()+DOBA)
    for(let i=0;i<40;i++)odczyt.push(await mierz(()=>one('mojKalendarz',{},sesje[i%sesje.length])))
    for(const s of sesje)zapis.push(await mierz(()=>one('zapiszMnie',{zajecia:jutro,cykl:0},s)))
    const obca=organizacje.at(-1).trenerzy[0].konto
    for(let i=0;i<8;i++){
      await zapytaj('zmiana',{konto:n>1?obca:moja.zawodnicy.at(-1).konto,nazwa:'Nowa nazwa '+i,klucz:'n'+i})
      poZmianie.push(await mierz(()=>one('mojKalendarz',{},sesje[i%sesje.length])))
    }
    const kopia=await zapytaj('kopia'),rozmiar=kat=>readdirSync(kat,{withFileTypes:true}).filter(f=>f.isFile()).reduce((s,f)=>s+statSync(join(kat,f.name)).size,0)
    return {organizacji:n,osob:n*osob,wizyt:wizyty.length,startMs:Math.round(start.ms),pamiecMB:Math.round(kopia.pamiec/1048576),bazyMB:Math.round(rozmiar(katalog)/104857.6)/10,odczyt:rozklad(odczyt),zapis:rozklad(zapis),poZmianie:rozklad(poZmianie),kopiaMs:Math.round(kopia.ms)}
  }finally{
    if(proces?.exitCode===null)await Promise.race([zamknij(),new Promise(r=>setTimeout(r,20000))]).catch(()=>{})
    proces?.kill('SIGKILL')
    await wydawca.zamknij()
    rmSync(dir,{recursive:true,force:true})
  }
}
