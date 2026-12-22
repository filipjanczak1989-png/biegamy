import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// B14, próba kontraktu One w Convergence. Nowe studio jest puste: zajęcia i wejścia dodaje jego obsługa, a wszystko leży w dzienniku wizyt.
const ORG='las',dzien=(za=0)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+za*86400000)
async function swiat(t){
  const s=srodowisko(t,{docelowy:true}),x={s,z:{},g:await s.start()}
  const role={wiola:'wlasciciel',rita:'pracownik',igor:'zawodnik',lena:'zawodnik'}
  for(const id in role)x.z[id]=await s.zarejestruj(id,'Osoba '+id)
  await s.toz(x.z.wiola,{typ:'zaloz',id:ORG,nazwa:'Studio Las',rodzaj:'studio',klucz:'org'})
  x.wl=q=>s.cmd(x.z.wiola,ORG,'wlasciciel',q)
  x.dolacz=async(id,klucz='z')=>{
    await x.wl({typ:'zapros',konto:id,rola:role[id],klucz:klucz+id})
    await s.toz(x.z[id],{typ:'odpowiedz',org:ORG,rola:role[id],tak:true,klucz:klucz+id})
  }
  for(const id of ['rita','igor'])await x.dolacz(id)
  x.wejdz=async(id,rola=role[id])=>(await s.toz(x.z[id],{typ:'wejdz',org:ORG,rola})).sesja
  x.st=async(typ,q,id)=>(await s.post(typ,q,await x.wejdz(id))).s
  x.studio=async()=>{
    const w=await s.ok('studio',{},await x.wejdz('wiola'))
    return {...w,wejscia:Object.fromEntries(w.klienci.map(k=>[k.id,k.wejscia])),nazwy:w.zajecia.map(z=>(z.data??'wzór')+' '+z.nazwa)}
  }
  // Sesje tożsamości nie przeżywają restartu, więc po nim każdy loguje się jeszcze raz.
  x.start=async()=>{
    x.g=await s.start()
    for(const id in role)x.z[id]=await s.zetonDla('sub-'+id)
  }
  x.restart=async()=>{await s.stop();await x.start()}
  return x
}
const JOGA={nazwa:'Joga (grupa A)',godzina:'18:30',limit:2,miejsce:'a'}

test('własne zajęcia: tylko właściciel, sprawdzone pola, wzór nie jest terminem, a usunięcie wzoru nie rusza grafiku',async t=>{
  const x=await swiat(t),{s,st}=x
  const pusty=await x.studio()
  assert.deepEqual([pusty.zajecia,pusty.stanowiska,pusty.sprzet,pusty.wejscia],[[],[],[],{igor:0}])
  for(const id of ['rita','igor'])for(const [typ,q] of [['noweZajecia',JOGA],['usunZajecia',{zajecia:'z'}]])assert.equal(await st(typ,q,id),403,id+' '+typ)
  for(const zle of [{nazwa:''},{nazwa:' Joga'},{nazwa:'Joga '},{nazwa:'<b>Joga</b>'},{nazwa:'J'.repeat(61)},{nazwa:7},{godzina:'24:00'},{godzina:'7:30'},{godzina:'07:60'},{limit:0},{limit:201},{limit:2.5},{limit:'6'},{data:dzien(1)},{id:'zabcdef01'}])
    assert.equal(await st('noweZajecia',{...JOGA,...zle},'wiola'),400,JSON.stringify(zle))
  assert.equal(await st('noweZajecia',{...JOGA,miejsce:'b'},'wiola'),403,'sala spoza studia')
  const {limit,...bezLimitu}=JOGA
  assert.equal(await st('noweZajecia',bezLimitu,'wiola'),400)
  const {zajecia:wzor}=await s.ok('noweZajecia',JOGA,await x.wejdz('wiola'))
  assert.match(wzor,/^z[a-f0-9]{8}$/)
  assert.equal(await st('noweZajecia',{...JOGA,limit:9},'wiola'),409,'te same zajęcia o tej samej godzinie')
  await s.ok('noweZajecia',{...JOGA,godzina:'19:30'},await x.wejdz('wiola'))
  await s.ok('przyznajWejscia',{klient:'igor',ile:3,wejscia:0},await x.wejdz('rita'))
  // Wzór bez daty: nikt się na niego nie zapisze, a klient go nie widzi. Zapisuje się na termin.
  assert.equal(await st('rezerwuj',{zajecia:wzor,klient:'igor'},'wiola'),409)
  for(const typ of ['zapiszMnie','czekaj'])assert.equal(await st(typ,{zajecia:wzor,cykl:0},'igor'),409,typ)
  assert.deepEqual((await s.ok('mojeWizyty',{grafik:true},await x.wejdz('igor'))).terminy,[])
  assert.deepEqual(await s.ok('cyklGrafiku',{wzor,od:dzien(1),tygodnie:2,wyjatki:[]},await x.wejdz('wiola')),{dodano:2})
  const termin=wzor+'-'+dzien(1)
  await s.ok('zapiszMnie',{zajecia:termin,cykl:0},await x.wejdz('igor'))
  const moje=await s.ok('mojeWizyty',{grafik:true},await x.wejdz('igor'))
  assert.deepEqual([moje.terminy.map(z=>[z.data,z.wolne,z.zapisany]),moje.wpisy.map(z=>z.nazwa)],[[[dzien(1),1,true],[dzien(8),2,false]],[JOGA.nazwa]])
  // Usunięty wzór zostawia terminy i zapisy. Terminu z datą tak się nie usuwa.
  assert.equal(await st('usunZajecia',{zajecia:termin},'wiola'),403)
  assert.equal(await st('usunZajecia',{zajecia:'zffffffff'},'wiola'),403)
  assert.deepEqual(await s.ok('usunZajecia',{zajecia:wzor},await x.wejdz('wiola')),{zajecia:wzor})
  assert.equal(await st('usunZajecia',{zajecia:wzor},'wiola'),403)
  assert.equal(await st('cyklGrafiku',{wzor,od:dzien(3),tygodnie:1,wyjatki:[]},'wiola'),403)
  const po=await x.studio()
  assert.deepEqual([po.nazwy,po.zajecia.find(z=>z.id===termin).lista],[['wzór '+JOGA.nazwa,dzien(1)+' '+JOGA.nazwa,dzien(8)+' '+JOGA.nazwa],['igor']])
  await x.restart()
  const znow=await x.studio()
  assert.deepEqual([znow.zajecia,znow.wejscia],[po.zajecia,{igor:3}],'restart odtwarza dokładnie ten sam grafik')
})

test('wejścia na karnecie: obsługa, wersja z ekranu, granice, obecność i powrót klienta',async t=>{
  const x=await swiat(t),{s,st}=x
  const daj=(ile,wejscia,id='rita',klient='igor')=>st('przyznajWejscia',{klient,ile,wejscia},id)
  const termin=await s.termin(await x.wejdz('wiola'),[],{za:0,limit:3,godzina:'23:59'})
  assert.equal(await st('rezerwuj',{zajecia:termin,klient:'igor'},'rita'),409,'bez wejść nie ma rezerwacji')
  assert.equal(await daj(5,0,'igor'),403)
  for(const ile of [0,101,-101,1.5,'5',null])assert.equal(await daj(ile,0),400,String(ile))
  assert.equal(await daj(-1,0),409,'karnet nie schodzi poniżej zera')
  assert.equal(await daj(5,0,'rita','lena'),403,'osoba spoza studia')
  assert.equal(await st('przyznajWejscia',{klient:'igor',ile:5},'rita'),400,'bez stanu z ekranu')
  assert.deepEqual(await s.ok('przyznajWejscia',{klient:'igor',ile:5,wejscia:0},await x.wejdz('rita')),{wejscia:5})
  assert.equal(await daj(5,0),409,'drugie kliknięcie nie dodaje karnetu jeszcze raz')
  assert.equal(await daj(-2,5,'wiola'),200)
  for(const typ of ['rezerwuj','obecnosc','rozpocznij'])assert.equal(await st(typ,{zajecia:termin,klient:'igor',cykl:0},'rita'),200,typ)
  assert.equal((await x.studio()).wejscia.igor,2)
  // Własne zajęcia nie mają ćwiczeń z Czesławem. Ekran klienta ma się otworzyć, a nie zgasnąć.
  const klient=await x.wejdz('igor'),{start}=(await s.ok('mojeWizyty',{grafik:true},klient)).wpisy[0]
  assert.deepEqual(await s.ok('treningWizyty',{zajecia:termin,start},klient),{etapy:[],cel:0,ile:0,koniec:null})
  assert.equal(await st('treningWizyty',{zajecia:termin,start,krok:1},'igor'),409)
  // Odejście zostawia wejścia w dzienniku. Powrót oddaje dokładnie tyle, ile zostało, na żywo i po restarcie.
  await x.dolacz('lena')
  assert.equal(await daj(9,0,'rita','lena'),200)
  x.g.opuscOrganizacje('igor',{org:ORG})
  assert.deepEqual((await x.studio()).wejscia,{lena:9})
  await x.restart()
  assert.deepEqual((await x.studio()).wejscia,{lena:9})
  await x.dolacz('igor','znow-')
  assert.deepEqual((await x.studio()).wejscia,{igor:2,lena:9})
  await x.restart()
  assert.deepEqual((await x.studio()).wejscia,{igor:2,lena:9})
  assert.equal(await daj(100,2)+await daj(100,102),400)
  for(let n=202;n<=802;n+=100)assert.equal(await daj(100,n),200)
  assert.deepEqual([await daj(99,902),await daj(98,902),await daj(1,1000)],[409,200,409],'najwyżej tysiąc wejść')
})

test('termin z cyklu zachowuje ćwiczenia swojego wzoru, a zajęć ze wzorca One nie da się usunąć',async t=>{
  const s=srodowisko(t)
  await s.start(g=>{
    for(const id of ['ewa','igor','demo'])g.utworzKonto(SYSTEM,{id,nazwa:'Osoba '+id})
    g.utworzOrganizacje(SYSTEM,{id:'bm',nazwa:'Studio próbne',wlasciciel:'ewa'})
    g.nadajRole('ewa',{org:'bm',konto:'demo',rola:'wlasciciel'})
    g.nadajRole('ewa',{org:'bm',konto:'igor',rola:'zawodnik'})
  })
  const ewa=await s.zaloguj('ewa','bm','wlasciciel'),igor=await s.zaloguj('igor','bm','zawodnik')
  assert.equal((await s.post('usunZajecia',{zajecia:'rano'},ewa)).s,403)
  // Dwie sale: kto prowadzi tylko główną, nie widzi i nie usunie zajęć bocznej.
  const demo=await s.zaloguj('demo','bm','wlasciciel'),{zajecia:boczne}=await s.ok('noweZajecia',{...JOGA,miejsce:'b'},demo)
  assert.ok(!(await s.ok('studio',{},ewa)).zajecia.some(z=>z.id===boczne))
  assert.equal((await s.post('usunZajecia',{zajecia:boczne},ewa)).s,403)
  await s.ok('usunZajecia',{zajecia:boczne},demo)
  await s.ok('cyklGrafiku',{wzor:'wieczor',od:dzien(),tygodnie:1,wyjatki:[]},ewa)
  const zajecia='wieczor-'+dzien()
  for(const typ of ['rezerwuj','obecnosc','rozpocznij'])await s.ok(typ,{zajecia,klient:'igor',cykl:0},ewa)
  const {start}=(await s.ok('mojeWizyty',{grafik:true},igor)).wpisy[0]
  assert.deepEqual(await s.ok('treningWizyty',{zajecia,start},igor),{etapy:['birdDog','deadBug'],cel:8,ile:0,koniec:null})
  assert.equal((await s.ok('treningWizyty',{zajecia,start,krok:1},igor)).ile,1)
})

// Studio założone przed RC2 pracowało na dwóch przykładowych zajęciach i czterech wejściach dla każdego.
async function dawne(x,wizyty){
  await x.s.stop()
  const db=new DatabaseSync(x.s.pliki.serie),m=JSON.parse(db.prepare('SELECT dane FROM migawka').get().dane)
  db.prepare('UPDATE migawka SET dane=?').run(JSON.stringify({...m,wizyty}))
  db.close()
  await x.start()
}
test('studio sprzed RC2: dziennik na przykładowym grafiku odtwarza się bez zmian, a cudze puste studio zostaje puste',async t=>{
  const x=await swiat(t),{s}=x,wpis=(typ,czas,dalej={})=>({org:ORG,klient:'igor',zajecia:'rano',typ,czas,...dalej})
  await s.toz(x.z.lena,{typ:'zaloz',id:'puste',nazwa:'Puste',rodzaj:'studio',klucz:'org2'})
  await dawne(x,[wpis('rezerwuj',1),wpis('obecnosc',2),{org:ORG,typ:'cyklGrafiku',czas:Date.now(),q:{wzor:'wieczor',od:dzien(1),tygodnie:1,wyjatki:[]},wzor:{id:'wieczor',nazwa:'Stabilizacja',godzina:'17:00',miejsce:'a',limit:6}}])
  const po=await x.studio()
  assert.deepEqual([po.zajecia.map(z=>[z.id,z.obecni]),po.wejscia],[[['rano',['igor']],['wieczor',[]],['wieczor-'+dzien(1),[]]],{igor:3}])
  await x.dolacz('lena')
  assert.deepEqual((await x.studio()).wejscia,{igor:3,lena:4})
  const {zajecia}=await s.ok('noweZajecia',JOGA,await x.wejdz('wiola'))
  await x.restart()
  const znow=await x.studio()
  assert.deepEqual([znow.wejscia,znow.zajecia.at(-1).id],[{igor:3,lena:4},zajecia],'na żywo i po restarcie to samo')
  const obce=await s.ok('studio',{},(await s.toz(x.z.lena,{typ:'wejdz',org:'puste',rola:'wlasciciel'})).sesja)
  assert.deepEqual(obce.zajecia,[])
  // Studio, które używało przykładów tylko przez cykl.
  const cykl={org:ORG,typ:'cyklGrafiku',czas:Date.now(),q:{wzor:'rano',od:dzien(),tygodnie:1,wyjatki:[]},wzor:{id:'rano',nazwa:'Mobilność',godzina:'08:30',miejsce:'a',limit:1}}
  await dawne(x,[cykl,wpis('rezerwuj',Date.now(),{zajecia:'rano-'+dzien()}),wpis('obecnosc',Date.now(),{zajecia:'rano-'+dzien()})])
  assert.deepEqual((await x.studio()).wejscia,{igor:3,lena:4})
})

test('dziennik studia odrzuca przy starcie wpisy spoza kontraktu zamiast zgadywać',async t=>{
  const x=await swiat(t),{s}=x
  const zajecia={id:'z01234567',...JOGA},dobre={org:ORG,typ:'noweZajecia',czas:1,zajecia}
  await dawne(x,[dobre,{org:ORG,typ:'wejscia',czas:2,klient:'nieznany',ile:4}])
  assert.deepEqual((await x.studio()).nazwy,['wzór '+JOGA.nazwa])
  const zle=[[dobre,dobre],[{...dobre,zajecia:{...zajecia,wzor:true}}],[{...dobre,zajecia:{...zajecia,id:'rano'}}],[{...dobre,zajecia:{...zajecia,miejsce:'b'}}],[{...dobre,klient:'igor'}],[{org:ORG,typ:'usunZajecia',czas:1,zajecia:'z01234567'}],
    [{org:ORG,typ:'wejscia',czas:1,klient:'igor',ile:-1}],[{org:ORG,typ:'wejscia',czas:1,klient:'igor',ile:4,kto:'rita'}],[{org:ORG,typ:'wejscia',czas:1,klient:'nieznany',ile:'4'}],[{org:'brak',typ:'wejscia',czas:1,klient:'igor',ile:4}]]
  for(const wizyty of zle)await assert.rejects(dawne(x,wizyty),e=>e.kod===503,JSON.stringify(wizyty).slice(0,120))
  // Grafik ma granicę 250 pozycji, razem z własnymi wzorami.
  await dawne(x,Array.from({length:250},(_,i)=>({...dobre,zajecia:{...zajecia,id:'z'+String(i).padStart(8,'0'),nazwa:'Zajęcia '+i}})))
  assert.equal(await x.st('noweZajecia',JOGA,'wiola'),409)
})

test('One bez Genesis ma stałą listę klientów, więc wejścia nieznanej osoby zatrzymują start',()=>{
  const start=wizyty=>platforma(dane,Date.now,undefined,{migawka:{format:3,odmowy:[],wizyty,profile:dane.organizacje.flatMap(o=>o.osoby).map((a,i)=>
    ({zakres:i+1,wersja:1,plan:a.plan,zgoda:true,zlecenia:Array(7).fill(0),szkic:null,historia:[]}))},utrwal(){},aktualna(){}})
  const wpis=klient=>({org:'bm',typ:'wejscia',czas:1,klient,ile:2})
  const p=start([wpis('b2')])
  assert.equal(p.wykonaj(p.otworz('recepcja','bm','pracownik'),'studio').klienci.find(k=>k.id==='b2').wejscia,6)
  assert.throws(()=>start([wpis('nikt')]),{kod:503})
})
