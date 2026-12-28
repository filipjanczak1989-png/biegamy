import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {dane} from './dane.mjs'
import {genesis} from './genesis/genesis.mjs'
import {tozsamosc} from './convergence/tozsamosc.mjs'
import {ORG,OSOBY,PODOPIECZNI} from './zywe/obsada.mjs'
import {kontaOsob,otworz} from './zywe/serwer.mjs'
import {zegarekOsoby} from './zywe/zegarek.mjs'
import {chwila,dodaj,dzis,poniedzialek} from './zywe/zycie.mjs'

const plik=n=>fileURLToPath(new URL('zywe/'+n,import.meta.url)),DOBA=86400000
const zbuduj=(katalog,teraz)=>spawnSync(process.execPath,['--no-warnings',plik('zbuduj.mjs'),katalog],{encoding:'utf8',timeout:600000,env:{...process.env,...(teraz?{BM_ZYWE_TERAZ:String(teraz)}:{})}})
// Każda odmowa podczas budowy to błąd generatora: prosił o coś, czego człowiek w tej chwili nie mógłby zrobić.
const odmowy=t=>t.split('\n').filter(l=>/^\d+× /.test(l))

test('żywe laboratorium: historia powstaje z poleceń produktu, dogania dni, w których było wyłączone, i jest spójna',async t=>{
  const katalog=mkdtempSync(join(tmpdir(),'one-zywe-'))
  let L
  // Windows nie kasuje katalogu z otwartą bazą, więc serwer zamyka się przed sprzątaniem.
  t.after(async()=>{
    await L?.zamknij()
    rmSync(katalog,{recursive:true,force:true})
  })
  // Ślad po budowie przerwanej w połowie: baza bez pliku stanu.
  writeFileSync(join(katalog,'klub.sqlite'),'przerwana budowa')
  const przedwczoraj=Date.now()-2*DOBA-3*3600000,pierwszy=zbuduj(katalog,przedwczoraj)
  assert.deepEqual([pierwszy.status,odmowy(pierwszy.stdout)],[0,[]],pierwszy.stdout+pierwszy.stderr)
  const odlozone=readdirSync(katalog).find(n=>n.startsWith('przerwane-'))
  assert.equal(readFileSync(join(katalog,odlozone,'klub.sqlite'),'utf8'),'przerwana budowa','dawny plik leży obok, nie znika')
  const stan=()=>JSON.parse(readFileSync(join(katalog,'stan.json'),'utf8')),s1=stan()
  assert.equal(s1.do,przedwczoraj)
  const drugi=zbuduj(katalog)
  assert.deepEqual([drugi.status,odmowy(drugi.stdout)],[0,[]],drugi.stdout+drugi.stderr)
  assert.match(drugi.stdout,/dogonione dni, wydarzeń [1-9]/)
  const s2=stan()
  assert.ok(Date.now()-s2.do<600000)
  assert.deepEqual([s2.poczatek,s2.budowa,s2.ulica],[s1.poczatek,s1.budowa,s1.ulica],'daty studia i ulicy nie jadą za kalendarzem')
  const trzeci=zbuduj(katalog)
  assert.deepEqual([trzeci.status,/wydarzeń/.test(trzeci.stdout),stan()],[0,false,s2],'świeżego studia nic nie dopisuje')

  L=await otworz(katalog,kontaOsob(katalog,OSOBY),{budowa:true,ulica:s2.ulica})
  assert.equal(new URL(L.adres).hostname,'127.0.0.1')
  const post=async(typ,q,s)=>{
    const r=await fetch(L.adres+'/v1',{method:'POST',headers:{origin:L.adres,'content-type':'application/json'},body:JSON.stringify({typ,q,...(s?{sesja:s.id,rewizja:s.rewizja}:{})})})
    assert.equal(r.status,200,typ+' '+JSON.stringify(q).slice(0,100))
    return r.json()
  }
  async function wejdz(id,rola){
    const {zeton}=await post('wejscie',{typ:'zaloguj',dostawca:'test',dowod:L.testowy.wystaw('sub-'+id,{waznosc:3600000})}),{sesja}=await post('wejscie',{typ:'wejdz',org:ORG,rola,zeton})
    const s={id:sesja}
    s.rewizja=(await post('kontekst',{},s)).rewizja
    return (typ,q={})=>post(typ,q,s)
  }
  const dzien=dzis(Date.now()),pon=poniedzialek(dzien),filip=await wejdz('filip','zawodnik')
  const {biegowy}=(await filip('dzien')).tydzien
  assert.equal(biegowy.length,7)
  for(const [i,l] of biegowy.entries())assert.equal(l.length,1,'Filip ma jeden trening w dniu '+dodaj(pon,i))
  // Kilometry tygodnia na „Dziś” to dokładnie biegi z dziennika od poniedziałku.
  const biegi=(await filip('treningi',{})).wpisy.filter(w=>w.metry)
  const tygodnia=biegi.filter(w=>w.dzien>=pon).reduce((a,b)=>a+b.metry,0)
  assert.equal((await filip('wlasne',{tydzien:true})).metry.reduce((a,b)=>a+b,0),tygodnia)
  assert.ok(biegi.length)
  // Trening z dnia, w którym studio zamknięto przed wieczorem, jest domknięty, więc forma liczy się dalej. Zawody za nim dają prognozę przed startem.
  const {forma,prognozy}=await filip('analiza')
  assert.equal(forma.stan,'policzona')
  assert.equal(prognozy.find(p=>p.dystans==='10 km').zrodlo.dystans,'5 km')
  assert.ok((await filip('mojeStarty')).starty.some(w=>w.stan==='zapisany'&&w.dzien>=dzien),'przed Filipem jest start')
  const trener=await wejdz('filip','trener')
  for(const [id,p] of Object.entries(PODOPIECZNI))if(!p.nowy){
    const {plan}=(await trener('historiaBiegow',{cel:id,kalendarz:true})).biegi
    assert.ok(plan.some(w=>w.data>=pon&&w.data<=dodaj(pon,6)),id+' ma plan na ten tydzień')
  }
  const {ulica}=await filip('heritage',{typ:'akcje'})
  assert.ok(ulica.metry>0&&ulica.liczby.uczestnicy>=3&&ulica.poziom>=1)
  const zdarzenia=(await filip('zdarzenia')).zdarzenia
  assert.ok(zdarzenia.length>10)
  assert.ok(zdarzenia.filter(z=>z.nowa).length<=8,'dziesięć tygodni powiadomień nie czeka jako nowe')
})

// Powyższa próba dogania dwa ostatnie dni, więc to, co sprawdza, zależy od dnia tygodnia. Tu zawsze mija poniedziałek, a z nim zapisy na cały nowy tydzień.
test('studio zamknięte w piątek i otwarte we wtorek: żadnej odmowy, a piątkowy trening Filipa nie czeka na odpowiedź',async t=>{
  const katalog=mkdtempSync(join(tmpdir(),'one-zywe-')),piatek='2026-12-11'
  let L
  t.after(async()=>{
    await L?.zamknij()
    rmSync(katalog,{recursive:true,force:true})
  })
  for(const d of [piatek,'2026-12-15']){
    const w=zbuduj(katalog,Date.parse(d+'T14:00:00Z'))
    assert.deepEqual([w.status,odmowy(w.stdout)],[0,[]],d+' '+w.stdout+w.stderr)
  }
  L=await otworz(katalog,kontaOsob(katalog,OSOBY),{budowa:true})
  const post=async(typ,q,s)=>(await fetch(L.adres+'/v1',{method:'POST',headers:{origin:L.adres,'content-type':'application/json'},body:JSON.stringify({typ,q,...s})})).json()
  const {zeton}=await post('wejscie',{typ:'zaloguj',dostawca:'test',dowod:L.testowy.wystaw('sub-filip',{waznosc:3600000})}),{sesja}=await post('wejscie',{typ:'wejdz',org:ORG,rola:'zawodnik',zeton})
  const {rewizja}=await post('kontekst',{},{sesja}),{jednostki}=await post('tydzienPlanu',{od:poniedzialek(piatek)},{sesja,rewizja})
  assert.deepEqual(jednostki.filter(j=>j.data===piatek).map(j=>j.stan),['wykonany'])
})

test('start żywego laboratorium: osoby do wyboru, ten komputer i nic poza nim; inne wydanie nie dotyka cudzego studia',async t=>{
  const katalog=mkdtempSync(join(tmpdir(),'one-zywe-'))
  let sprzatanie
  t.after(async()=>{
    await sprzatanie?.()
    rmSync(katalog,{recursive:true,force:true})
  })
  writeFileSync(join(katalog,'stan.json'),JSON.stringify({wersja:1,do:Date.now()}))
  const obce=zbuduj(katalog)
  assert.deepEqual([obce.status,existsSync(join(katalog,'konta.json'))],[1,false])
  assert.match(obce.stderr,/--od-nowa/)
  // Start sam nie sprawdza treści historii, więc do tej próby wystarczy puste studio z dzisiejszą datą.
  const dzien=dzis(Date.now()),konta=kontaOsob(katalog,OSOBY),puste=await otworz(katalog,konta,{budowa:true})
  await puste.zamknij()
  writeFileSync(join(katalog,'stan.json'),JSON.stringify({wersja:2,poczatek:dzien,budowa:dzien,do:Date.now(),ulica:null}))
  const p=spawn(process.execPath,['--no-warnings',plik('start.mjs')],{env:{...process.env,BM_ZYWE:katalog},stdio:['pipe','pipe','pipe']}),koniec=new Promise(r=>p.once('exit',r))
  sprzatanie=async()=>{if(p.exitCode===null){p.kill();await koniec}}
  let wyjscie=''
  p.stdout.on('data',d=>wyjscie+=d)
  p.stderr.on('data',d=>wyjscie+=d)
  for(let i=0;i<300&&!/http:/.test(wyjscie);i++)await new Promise(r=>setTimeout(r,100))
  const adres=/http:\/\/127\.0\.0\.1:\d+/.exec(wyjscie)?.[0]
  assert.ok(adres,wyjscie)
  const post=async(typ,q)=>{const r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ,q})});return [r.status,await r.json().catch(()=>null)]}
  const [,{osobyProbne}]=await post('wejscie',{typ:'dostawcy'})
  assert.deepEqual(osobyProbne.map(o=>o.nazwa),OSOBY.filter(o=>o.opis).map(o=>o.nazwa))
  assert.deepEqual(osobyProbne[0].wejscia.map(w=>w.rola),['trener','zawodnik','wlasciciel'])
  assert.ok(osobyProbne.every(o=>o.email.endsWith('@example.test')&&/^\d{6}$/.test(o.kod)))
  assert.deepEqual(await post('czyKod',{}),[200,'osoby'])
  assert.equal((await post('demo',{}))[0],403,'kody z dawnej wersji nie otwierają tego studia')
  const zanim=JSON.parse(readFileSync(join(katalog,'stan.json'),'utf8')).do
  p.stdin.end()
  assert.equal(await koniec,0)
  assert.ok(JSON.parse(readFileSync(join(katalog,'stan.json'),'utf8')).do>=zanim,'zamknięcie zapisuje, do kiedy studio żyło')
})

test('próbny zegarek: dzisiejszy trening, jeden na dzień, i pamięć po ponownym uruchomieniu',async t=>{
  const katalog=mkdtempSync(join(tmpdir(),'one-zywe-'))
  t.after(()=>rmSync(katalog,{recursive:true,force:true}))
  const q={osoba:'filip',nazwa:'Filip',powrot:'http://127.0.0.1:8191/zegarek'},plan=PODOPIECZNI.filip.tydzien
  const lista=async(z,zeton)=>(await fetch(z.ustawienia.adresy.api+'/athlete/0/activities?oldest=2026-12-01&newest=2026-12-31',{headers:{authorization:'Bearer '+zeton}})).json()
  const zgoda=async z=>{
    const kod=z.icu.wydaj('i2014'),r=await fetch(z.ustawienia.adresy.zeton,{method:'POST',body:new URLSearchParams({client_id:z.ustawienia.klient,client_secret:z.ustawienia.sekret,code:kod})})
    return (await r.json()).access_token
  }
  // Tuż po północy zegarek jest jeszcze pusty, a po południu ma jeden trening, zgodny z planem dnia.
  const noc=await zegarekOsoby(katalog,{...q,teraz:chwila('2026-12-25','00:20')})
  assert.deepEqual(await lista(noc,await zgoda(noc)),[])
  await noc.zamknij()
  const piatek=await zegarekOsoby(katalog,{...q,teraz:chwila('2026-12-25','15:00')}),zeton=await zgoda(piatek),[bieg,...reszta]=await lista(piatek,zeton)
  assert.deepEqual([reszta.length,bieg.start_date_local.slice(0,10),bieg.type],[0,'2026-12-25','Run'])
  assert.ok(Math.abs(bieg.distance/plan[4].metry-1)<.05,'dystans jak w planie: '+bieg.distance)
  assert.ok(Date.parse(bieg.start_date)+bieg.elapsed_time*1000<chwila('2026-12-25','15:00'))
  await piatek.zamknij()
  // Następnego dnia zgoda i wczorajszy bieg zostają, a dochodzi jeden nowy.
  const sobota=await zegarekOsoby(katalog,{...q,teraz:chwila('2026-12-26','15:00')}),dwa=await lista(sobota,zeton)
  assert.deepEqual(dwa.map(a=>a.id),['i20261226','i20261225'])
  assert.deepEqual(sobota.ustawienia.klucz,piatek.ustawienia.klucz)
  await sobota.zamknij()
  // W dniu siły zegarek ma trening bez dystansu.
  const sroda=await zegarekOsoby(mkdtempSync(join(katalog,'sroda-')),{...q,teraz:chwila('2026-12-23','15:00')}),[sila]=await lista(sroda,await zgoda(sroda))
  assert.deepEqual([sila.type,sila.distance],['WeightTraining',0])
  await sroda.zamknij()
})

test('konta próbne nie istnieją poza laboratorium',()=>{
  const g=genesis(':memory:')
  try{assert.throws(()=>tozsamosc(g,dane,{osobyProbne:()=>[],uwierzytelnienie:{laboratorium:false}}),/tylko w laboratorium/)}finally{g.zamknij()}
  const katalog=fileURLToPath(new URL('convergence/',import.meta.url))
  // Hosting, start Bety i środowiska prób nie znają żywego laboratorium. Zna je lista celowych usterek.
  for(const n of readdirSync(katalog).filter(n=>n.endsWith('.mjs')&&!['tozsamosc.mjs','centrum.mjs','mutacje.mjs'].includes(n)))
    assert.doesNotMatch(readFileSync(join(katalog,n),'utf8'),/osobyProbne|\/zywe\/|zywe\/start/,n)
})

test('chwila w dniu zmiany czasu wypada o właściwej godzinie w Polsce',()=>{
  for(const [d,g] of [['2026-10-25','08:00'],['2027-03-28','08:00'],['2026-12-25','18:30']]){
    const f=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'short'}).format(chwila(d,g))
    assert.equal(f,d+' '+g)
  }
})

test('sobotnia budowa i poniedziałkowy powrót nie rezerwują powtórnie tej samej środy',t=>{
  const katalog=mkdtempSync(join(tmpdir(),'one-tydzien-'))
  t.after(()=>rmSync(katalog,{recursive:true,force:true}))
  for(const dzien of ['2026-12-26','2026-12-28']){
    const r=zbuduj(katalog,chwila(dzien,'14:00'))
    assert.deepEqual([r.status,odmowy(r.stdout)],[0,[]],r.stdout+r.stderr)
  }
})
