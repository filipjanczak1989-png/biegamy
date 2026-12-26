import {dokumentSerii} from './seria-sqlite.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {celW,tygodnie} from './cele.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {okrazenia,plik,zatwierdzenie} from './convergence/fit-probny.mjs'

// B14 i B15, próby kontraktów One w Convergence. Cel tygodnia ustala właściciel profilu, a dawne tygodnie zachowują swój.
// Plany otrzymane od poprzednich trenerów zostają u zawodnika i nie trafiają do nowego trenera.
const PON=utc('2026-12-21T07:00:00Z')

test('cel tygodnia: właściciel profilu, wersja ekranu, powtórka, granice i brak historii u trenera',async t=>{
  const x=await swiat(t,{srodowisko:{wzorzec:dane}}),{s,st}=x
  const ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  const w=await s.ok('wlasne',{},ania)
  assert.deepEqual([w.cel,w.wersjaCelu,w.metry,w.maTrenera],[null,0,[],true],'nowa osoba nie dostaje cudzego celu')
  assert.deepEqual(await s.ok('celTygodnia',{},ania),{metry:null,wersja:0,historia:[],tygodnie:[]})
  for(const q of [{metry:999,wersja:0},{metry:500001,wersja:0},{metry:30000.5,wersja:0},{metry:'30000',wersja:0},{metry:30000},{metry:30000,wersja:-1},{metry:30000,wersja:0,cel:'ela'}])
    assert.equal(await st('celTygodnia',q,ania),400,JSON.stringify(q))
  assert.equal(await st('celTygodnia',{metry:30000,wersja:1},ania),409,'wersja, której jeszcze nie ma')
  const pierwszy=await s.ok('celTygodnia',{metry:30000,wersja:0},ania)
  assert.deepEqual([pierwszy.metry,pierwszy.wersja,pierwszy.historia],[30000,1,[['2026-12-21',30000]]])
  assert.deepEqual(await s.ok('celTygodnia',{metry:30000,wersja:0},ania),pierwszy,'to samo żądanie nie zapisuje drugi raz')
  assert.equal(await st('celTygodnia',{metry:35000,wersja:0},ania),409,'zmiana ze starego ekranu')
  const drugi=await s.ok('celTygodnia',{metry:42000,wersja:1},ania)
  assert.deepEqual([drugi.wersja,drugi.historia],[2,[['2026-12-21',42000]]],'jeden tydzień ma jeden cel')
  for(const [konto,rola] of [['piotr','trener'],['ewa','wlasciciel']])for(const q of [{},{metry:1000,wersja:2}])
    assert.equal(await st('celTygodnia',q,await x.wejdz(konto,rola)),403,rola)
  const {profil}=await s.ok('pulpit',{cel:'ania',tekst:'',strona:0},piotr)
  assert.deepEqual([profil.id,profil.cel],['ania',42000])
  const widzi=JSON.stringify([profil,await s.ok('plan',{},piotr),await s.ok('raportBiegu',{cel:'ania'},piotr)])
  for(const pole of ['"cele"','celNr','wersjaCelu'])assert.ok(!widzi.includes(pole),'trener nie widzi '+pole)
  assert.equal((await s.ok('wlasne',{},await x.wejdz('ela'))).cel,null,'cel jednej osoby nie dotyka drugiej')
  await x.restart()
  assert.deepEqual(await s.ok('celTygodnia',{},await x.wejdz('ania')),drugi)
  // Kto odchodzi i wraca, ma swój cel. Po usunięciu celu tydzień jest bez celu, a nie z dawnym.
  x.g.opuscOrganizacje('ania',{org:'bm'})
  x.g.nadajRole('ewa',{org:'bm',konto:'ania',rola:'zawodnik'})
  const znow=await x.wejdz('ania')
  assert.deepEqual((await s.ok('celTygodnia',{},znow)).historia,[['2026-12-21',42000]])
  const bez=await s.ok('celTygodnia',{metry:null,wersja:2},znow)
  const bezTrenera=await s.ok('wlasne',{},znow)
  assert.deepEqual([bez.metry,bezTrenera.cel,bezTrenera.maTrenera],[null,null,false],'ekran wie, że nie ma komu dać dostępu')
})

test('kto odszedł, ma po powrocie swój cel, choć w międzyczasie serwer przy starcie zapisał wszystkich od nowa',async t=>{
  const x=await swiat(t,{srodowisko:{wzorzec:dane}}),{s}=x
  await s.ok('celTygodnia',{metry:42000,wersja:0},await x.wejdz('ania'))
  x.g.opuscOrganizacje('ania',{org:'bm'})
  await s.ok('celTygodnia',{metry:30000,wersja:0},await x.wejdz('ela'))
  await s.stop()
  // Zgoda zmieniona przy wyłączonym One. Start zapisuje wtedy bieżące okresy wszystkich osób naraz, a nie jednej.
  await s.start(g=>g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi']}))
  await x.restart()
  x.g.nadajRole('ewa',{org:'bm',konto:'ania',rola:'zawodnik'})
  assert.deepEqual((await s.ok('celTygodnia',{},await x.wejdz('ania'))).historia,[['2026-12-21',42000]])
  assert.deepEqual((await s.ok('celTygodnia',{},await x.wejdz('ela'))).historia,[['2026-12-21',30000]])
})

test('cel tygodnia: zmiana od poniedziałku w Polsce nie ocenia na nowo wcześniejszych tygodni, także w Heritage',async t=>{
  const x=await swiat(t,{srodowisko:{wzorzec:dane}}),{s}=x
  let ania=await x.wejdz('ania')
  await s.ok('celTygodnia',{metry:24000,wersja:0},ania)
  await s.her(ania,zatwierdzenie(await x.bieg('ania',ania,PON),'k1'))
  assert.deepEqual((await s.ok('wlasne',{tydzien:true},ania)).metry,[12000],'kilometry tygodnia liczy dziennik')
  const pulpit=async()=>(await s.ok('pulpit',{cel:'ania',tekst:'',strona:0},await x.wejdz('piotr','trener'))).profil
  assert.deepEqual((await pulpit()).metry,[12000],'trener widzi ten sam postęp')
  const heritage=async()=>{const w=await x.sport(ania);return [w.celOne,w.celImportu.procent,w.post.dystans?.procent??null]}
  assert.deepEqual(await heritage(),[24000,50,50])
  // Skrzynka czyta zapisane sygnały sportowe. Podniesiony cel wycofuje je od razu, a nie dopiero po otwarciu sportu.
  const osiagniety=async()=>(await s.ok('skrzynka',{},ania)).zdarzenia.some(z=>z.typ==='Osiągnięty cel')
  await s.ok('celTygodnia',{metry:12000,wersja:1},ania)
  assert.deepEqual([await heritage(),await osiagniety()],[[12000,100,100],true])
  await s.ok('celTygodnia',{metry:24000,wersja:2},ania)
  assert.equal(await osiagniety(),false)
  // Niedziela 23:30 w Polsce to jeszcze ten tydzień. Pół godziny po północy zaczyna się następny, choć w UTC trwa niedziela.
  x.czas(utc('2026-12-27T22:30:00Z'))
  ania=await x.wejdz('ania')
  assert.deepEqual((await s.ok('celTygodnia',{metry:30000,wersja:3},ania)).historia,[['2026-12-21',30000]])
  x.czas(utc('2026-12-27T23:30:00Z'))
  ania=await x.wejdz('ania')
  assert.equal(await x.st('celTygodnia',{metry:30000,wersja:3},ania),409,'powtórka z poprzedniego tygodnia nie udaje zapisu w nowym')
  const po=await s.ok('celTygodnia',{metry:60000,wersja:4},ania)
  assert.deepEqual(po.historia,[['2026-12-21',30000],['2026-12-28',60000]])
  assert.deepEqual(po.tygodnie,[{od:'2026-12-21',metry:[12000],cel:30000}])
  assert.deepEqual([(await s.ok('wlasne',{tydzien:true},ania)).metry,(await pulpit()).metry],[[],[]],'nowy tydzień zaczyna od zera')
  assert.deepEqual(await heritage(),[60000,40,0],'tydzień ostatniej aktywności ma swój cel, 12 z 30 km')
  await x.restart()
  ania=await x.wejdz('ania')
  assert.deepEqual([(await s.ok('celTygodnia',{},ania)).tygodnie,await heritage()],[po.tygodnie,[60000,40,0]])
  // Zegar cofnięty o tydzień nie nadpisze celu tygodnia, który już się zaczął.
  x.czas(utc('2026-12-23T17:00:00Z'))
  assert.equal(await x.st('celTygodnia',{metry:10000,wersja:5},await x.wejdz('ania')),409)
})

test('zapis celu: uszkodzona historia zatrzymuje start, a cele czyta tylko sesja zawodnika',async t=>{
  const x=await swiat(t,{srodowisko:{wzorzec:dane}}),{s}=x
  await s.ok('celTygodnia',{metry:30000,wersja:0},await x.wejdz('ania'))
  await s.stop()
  const db=new DatabaseSync(s.pliki.serie),m=dokumentSerii(db),dobra=JSON.stringify(m)
  const nr=m.profile.findIndex(p=>p.cele)
  const zapisz=w=>db.prepare('UPDATE migawka SET dane=?').run(w)
  for(const zle of [{cele:[]},{cele:null},{celNr:0},{celNr:undefined},{cele:[['2026-12-21',30000],['2026-12-14',20000]]},{cele:[['2026-12-21',30000],['2026-12-21',20000]]},{cele:[['21.12.2026',30000]]},{cele:[['2026-12-21',0]]},{cele:[['2026-12-21','30000']]}]){
    zapisz(JSON.stringify({...m,profile:m.profile.map((p,i)=>i===nr?{...p,...zle}:p)}))
    await assert.rejects(s.start(),e=>e.kod===503,JSON.stringify(zle))
  }
  zapisz(dobra)
  db.close()
  x.g=await s.start()
  assert.equal((await s.ok('wlasne',{},await x.wejdz('ania'))).cel,30000)
  const p=platforma(dane)
  assert.deepEqual(p.celeTygodni(p.otworz('b2','bm','zawodnik')),[['2000-01-03',30000]])
  assert.throws(()=>p.celeTygodni(p.otworz('demo','bm','trener')),{kod:403})
})

test('cel w profilu próbnym obowiązuje wstecz do pierwszej zmiany, a lista tygodni ma swoje cele i granicę',()=>{
  const cele=[['2000-01-03',30000],['2026-12-14',null],['2026-12-21',50000]]
  assert.deepEqual(['1999-12-27','2026-12-07','2026-12-14','2026-12-21','2027-01-04'].map(od=>celW(cele,od)),[null,30000,null,50000,50000])
  const wpisy=[['2026-12-20',5000],['2026-12-21',7000],['2026-12-27',9000],['2026-12-13',4000]].map(([dzien,metry])=>({dzien,metry}))
  assert.deepEqual(tygodnie(cele,wpisy),[{od:'2026-12-21',metry:[7000,9000],cel:50000},{od:'2026-12-14',metry:[5000],cel:null},{od:'2026-12-07',metry:[4000],cel:30000}])
  assert.deepEqual(tygodnie(cele,wpisy,1).map(w=>w.od),['2026-12-21'])
  assert.deepEqual(tygodnie([],[]),[])
})

test('dwa treningi jednego dnia, plik i wpis ręczny: po zmianie trenera zawodnik widzi przy obu ten sam rodzaj co przedtem',async t=>{
  const x=await swiat(t),{s,g}=x,ania=await x.wejdz('ania')
  await s.her(ania,zatwierdzenie(await x.bieg('ania',ania,PON),'k1'))
  await s.ok('zlecBieg',{cel:'ania',data:'2026-12-21',typ:'Długi bieg',metry:11800,id:null,wersja:1},await x.wejdz('piotr','trener'))
  await s.ok('zapiszReczny',{utc:utc('2026-12-21T16:00:00Z'),metry:11800,czas:4000,wersja:1,potwierdzam:true},ania)
  const rodzaje=async()=>(await s.ok('treningi',{},await x.wejdz('ania'))).wpisy.map(w=>[w.dostawca,w.rodzaj,w.skad??null]).sort()
  const przed=await rodzaje()
  assert.deepEqual(przed,[['fit','Interwały','plik'],['reczny','Długi','plan']])
  g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  assert.deepEqual(await rodzaje(),przed)
})

test('plany od poprzedniego trenera: zawodnik ma wszystkie, nowy trener żadnego, wykonanie nie miesza numerów',async t=>{
  const x=await swiat(t),{s,g}=x
  let ania=await x.wejdz('ania')
  const w=await x.bieg('ania',ania,PON)
  await s.her(ania,zatwierdzenie(w,'k1'))
  const piotr=await x.wejdz('piotr','trener')
  const zlec=(sesja,data,metry,wersja,id=null)=>s.ok('zlecBieg',{cel:'ania',data,typ:'Rytmy',metry,id,wersja},sesja)
  await zlec(piotr,'2026-12-22',8123,1)
  await zlec(piotr,'2026-12-24',7001,2)
  await zlec(piotr,'2026-12-24',7345,3,3)
  await zlec(piotr,'2026-12-26',9111,4)
  await s.ok('decyzjaBiegu',{cel:'ania',id:5,wersja:5,decyzja:'odwołano'},piotr)
  const plan=async()=>{
    const h=await s.ok('historiaSerii',{},await x.wejdz('ania'))
    return [h.biegi?.plan.map(b=>[b.data,b.metry,!!b.dawny])??null,h.dawneWykonane.map(b=>[b.data,b.metry,b.wykonano])]
  }
  const przed=await plan()
  assert.deepEqual(przed,[[['2026-12-21',12000,false],['2026-12-22',8123,false],['2026-12-24',7345,false]],[]],'plan bieżącego trenera pozostaje jego planem')
  g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  const bezZgody=await plan()
  const wykonany=[['2026-12-21',12000,12000]]
  assert.deepEqual(bezZgody,[[['2026-12-22',8123,true],['2026-12-24',7345,true]],wykonany],'ostatnie wersje bez odwołanych, jeszcze przed nową zgodą')
  await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan','treningi'],klucz:'n'},await x.wejdz('ania'))
  const tola=()=>x.wejdz('tola','trener')
  await zlec(await tola(),'2026-12-22',6478,0)
  await x.restart()
  assert.deepEqual(await plan(),[[['2026-12-22',6478,false],['2026-12-22',8123,true],['2026-12-24',7345,true]],wykonany],'według dat, bieżący plan pierwszy')
  // Nowy bieg ma ten sam numer i wersję co dawny. Zatwierdzony FIT należy do dawnego i nie zalicza nowego.
  const h=await s.ok('historiaSerii',{},await x.wejdz('ania'))
  assert.deepEqual(h.realizacja.map(r=>[r.id,r.plan,r.wykonanie]),[[1,6478,null]])
  // Żaden odczyt nowej trenerki nie niesie dawnego planu ani wykonania.
  const id=await tola(),widzi=[]
  for(const [typ,q] of [['historiaSerii',{cel:'ania'}],['historiaBiegow',{cel:'ania',wersja:1,od:1}],['raportBiegu',{cel:'ania'}],['raportSerii',{cel:'ania'}],['decyzjePlanu',{cel:'ania'}],
    ['pulpit',{cel:'ania',tekst:'',strona:0}],['plan',{}]])widzi.push(await s.ok(typ,q,id))
  for(const slad of ['8123','7345','9111','12000','dawny','dawneWykonane'])assert.ok(!JSON.stringify(widzi).includes(slad),'nowa trenerka widzi '+slad)
  assert.equal(await x.st('historiaSerii',{cel:'ania'},await x.wejdz('piotr','trener')),403)
  assert.deepEqual((await s.ok('historiaSerii',{},await x.wejdz('ela'))).dawneWykonane,[],'cudze plany nie wychodzą')
  // Rozstanie bez następcy. Bieg numer 1 Toli nie dziedziczy wykonania po biegu numer 1 Piotra.
  x.g.rozlaczZTrenerem('ania',{org:'bm',zawodnik:'ania',trener:'tola',powod:'koniec'})
  assert.deepEqual(await plan(),[[['2026-12-22',8123,true],['2026-12-22',6478,true],['2026-12-24',7345,true]],wykonany])
  // Wycofany FIT: jednostka przestaje być wykonana, ale z historii nie znika.
  await s.ok('importFit',plik(okrazenia(PON),{nr:13,id:w.id,wycofaj:true}),await x.wejdz('ania'))
  assert.deepEqual(await plan(),[[['2026-12-21',12000,true],['2026-12-22',8123,true],['2026-12-22',6478,true],['2026-12-24',7345,true]],[]])
})
