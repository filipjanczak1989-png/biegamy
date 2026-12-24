import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'

// Granice, których testy poszczególnych dostaw nie zauważały: celowo zepsuty kod przechodził. Każdy warunek odpowiada jednej takiej usterce.
const BETA={srodowisko:{beta:'Zamknięta Beta'}},PON='2026-12-21',WT='2026-12-22',SR='2026-12-23',nr=n=>String(n).repeat(32).slice(0,32)
const baza=(p,fn)=>{const db=new DatabaseSync(p,{timeout:5000});try{return fn(db)}finally{db.close()}}
const zmianaTrenera=x=>{
  x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
}

test('rozmowa pod treningiem: odpowiedź tylko na to, co pokazano, i tylko w tej współpracy',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  let ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await ok('zapiszReczny',{utc:utc(WT+'T07:00:00Z'),metry:5000,czas:1500,wersja:0,potwierdzam:true},ania)
  const wpis=async(kto,q={})=>(await ok('treningi',q,kto)).wpisy[0],{id}=await wpis(ania)
  const ocena=(wersja,comment,dlaTrenera=true)=>ok('ocenaTreningu',{dostawca:'reczny',id,feel:'good',comment,wersja,dlaTrenera},ania)
  const odp=(znacznik,tekst)=>({cel:'ania',dostawca:'reczny',id,znacznik,tekst}),u=()=>wpis(piotr,{cel:'ania'})
  await ocena(0,'Tylko dla mnie',false)
  assert.equal(await x.st('odpowiedzTreningu',odp('f'.repeat(64),'Hej'),piotr),403,'trener nie odpowiada na wpis, którego mu nie pokazano')
  await ocena(1,'Dla trenera')
  const z=(await u()).znacznik,rewizja=async()=>(await ok('kontekst',{},piotr)).rewizja,przed=await rewizja()
  assert.equal(await x.st('odpowiedzTreningu',odp(z,'x'.repeat(501)),piotr),400)
  await ok('odpowiedzTreningu',odp(z,'x'.repeat(500)),piotr)
  const [{nr:numer}]=(await wpis(ania)).odpowiedzi,czytaj=()=>ok('odczytTreningu',{dostawca:'reczny',id,nr:numer},ania)
  assert.deepEqual([await czytaj(),await czytaj()],[{nowy:true},{nowy:false}])
  assert.equal(await rewizja(),przed)
  await ocena(2,'Zmieniam zdanie',false)
  assert.notEqual(await rewizja(),przed,'otwarty ekran trenera traci ważność, gdy znika to, co pokazywał')
  await ocena(3,'Jednak pokazuję')
  await ok('odpowiedzTreningu',odp((await u()).znacznik,'Dobrze'),piotr)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  assert.deepEqual((await wpis(await x.wejdz('ania'))).odpowiedzi.map(o=>o.aktualna),[false,false],'bez zgody odpowiedź nie jest rozmową w toku')
})

test('zakres odczuć: obie strony wiedzą, czego brakuje, a trener nie dostaje ani słowa, choć zawodnik zaznaczył pole',async t=>{
  const x=await swiat(t,{...BETA,zakresy:['plan','treningi']}),{ok}=x.s
  let ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await ok('zapiszReczny',{utc:utc(WT+'T07:00:00Z'),metry:5000,czas:1500,wersja:0,potwierdzam:true},ania)
  const u=()=>ok('treningi',{cel:'ania'},piotr),moje=()=>ok('treningi',{},ania),[{id}]=(await moje()).wpisy
  await ok('ocenaTreningu',{dostawca:'reczny',id,feel:'good',comment:'Słowa dla trenera',wersja:0,dlaTrenera:true},ania)
  const bez=await u(),swoje=await moje()
  assert.deepEqual([bez.odczucia,bez.wpisy[0].ocena,bez.czekaja,JSON.stringify(bez).includes('Słowa')],[false,null,[],false])
  assert.deepEqual([swoje.wpisy[0].ocena.dlaTrenera,swoje.wgladTrenera.odczucia,Object.hasOwn(swoje,'odczucia')],[true,false,false])
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['odczucia'],tekst:'proba-zgody'})
  ania=await x.wejdz('ania')
  piotr=await x.wejdz('piotr','trener')
  const po=await u()
  assert.deepEqual([po.odczucia,po.wpisy[0].ocena.comment,po.czekaja.length,(await moje()).wgladTrenera.odczucia],[true,'Słowa dla trenera',1,true])
})

test('bieg z pliku ma rozmowę przy odcinkach tylko dopóki te odcinki są w planie obecnego trenera',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  let ania=await x.wejdz('ania')
  await x.s.her(ania,zatwierdzenie(await x.bieg('ania',ania,utc(SR+'T07:00:00Z')),'k1'))
  const f=async()=>(await ok('treningi',{},ania)).wpisy[0],piotr=await x.wejdz('piotr','trener'),{id,odcinki}=await f()
  assert.equal(odcinki.wersja,1)
  assert.equal(await x.st('odpowiedzTreningu',{cel:'ania',dostawca:'fit',id,znacznik:'f'.repeat(64),tekst:'Hej'},piotr),409,'trener odpowiada przy odcinkach, a nie obok')
  await ok('decyzjaBiegu',{cel:'ania',id:1,wersja:1,decyzja:'odwołano'},piotr)
  await ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'good',comment:'Równo',dlaTrenera:true},ania)
  assert.ok((await f()).odcinki)
  assert.match(JSON.stringify(await ok('pomiary',{cel:'ania',plan:1},piotr)),/Równo/,'odwołanie zrobionego treningu nie zabiera rozmowy nikomu')
  zmianaTrenera(x)
  ania=await x.wejdz('ania')
  assert.deepEqual([(await f()).odcinki,(await f()).ocena],[undefined,null],'odcinki poprzedniego trenera nie zamykają rozmowy z nową trenerką')
})

test('rower, siła i pozostałe: poprawka nie zaokrągla czasu z zegarka, nie zmienia adresata i nie omija wycofania',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  let ania=await x.wejdz('ania')
  const piotr=await x.wejdz('piotr','trener')
  // Tabela, którą zakłada adapter zegarka. Dwa wiersze nie są propozycją: jeden zniknął u źródła, drugi to bieg, któremu zegarek zmienił rodzaj.
  baza(x.s.pliki.klub,db=>{
    db.exec('CREATE TABLE intervals_aktywnosci(org TEXT,konto TEXT,id TEXT,dzien TEXT,dane TEXT,stan TEXT,brak INTEGER) STRICT')
    for(const [id,stan,brak] of [['i1','inna',null],['i2','inna',1],['i3','inny rodzaj',null]])
      db.prepare('INSERT INTO intervals_aktywnosci VALUES(?,?,?,?,?,?,?)').run('bm','ania',id,WT,JSON.stringify({nazwa:'Rower',czas:4503,metry:31200}),stan,brak)
  })
  const propozycje=async()=>(await ok('treningi',{},ania)).propozycje.map(w=>w.id),rower=async(kto=ania,q={})=>(await ok('treningi',q,kto)).wpisy.find(w=>w.grupa==='rower')
  assert.deepEqual(await propozycje(),['i1'])
  await ok('przyjmijZZegarka',{id:nr(1),zegarek:'i1'},ania)
  const popraw=(wersja,o={})=>({id:nr(1),wersja,rodzaj:'Rower',dzien:WT,minuty:75,metry:30000,...o})
  await ok('zapiszAktywnosc',popraw(1),ania)
  assert.deepEqual([(await rower()).czas,(await rower()).metry,(await rower()).zegarek,await propozycje()],[4503,30000,true,[]],'czas co do sekundy, a zegarek nie proponuje tego samego drugi raz')
  await ok('zapiszAktywnosc',popraw(2,{minuty:80}),ania)
  assert.equal((await rower()).czas,4800)
  const wycofaj=(wersja,aktywna)=>({id:nr(1),wersja,aktywna})
  assert.deepEqual([await x.st('wycofajAktywnosc',wycofaj(3,false),piotr),await x.st('wycofajAktywnosc',wycofaj(1,false),ania)],[403,409],'trener i nieaktualny ekran')
  await ok('wycofajAktywnosc',wycofaj(3,false),ania)
  assert.equal(await x.st('zapiszAktywnosc',popraw(4),ania),409,'wycofanego treningu nie poprawia się bez przywrócenia')
  await ok('wycofajAktywnosc',wycofaj(4,true),ania)
  assert.ok(await rower(piotr,{cel:'ania'}))
  zmianaTrenera(x)
  ania=await x.wejdz('ania')
  await ok('zapiszAktywnosc',popraw(5,{metry:29000}),ania)
  assert.equal(await rower(await x.wejdz('tola','trener'),{cel:'ania'}),undefined,'poprawka dawnego treningu nie pokazuje go nowej trenerce')
})

test('decyzje o wykonaniu planu: granica dni, plik i wybór przy imporcie, okres zgody trenera',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  let ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  await x.s.her(ania,zatwierdzenie(await x.bieg('ania',ania,utc(SR+'T07:00:00Z')),'k1'))
  await ok('zlecBieg',{cel:'ania',id:null,data:WT,typ:'Spokojny bieg',metry:9000,wersja:1},piotr)
  await ok('zlecBieg',{cel:'ania',id:null,data:PON,typ:'Rower',metry:null,minuty:60,wersja:2},piotr)
  const wersja=async()=>(await ok('porownaj',{},ania)).wersja
  await ok('zapiszReczny',{utc:utc('2026-12-10T07:00:00Z'),metry:9000,czas:2700,wersja:await wersja(),potwierdzam:true},ania)
  const j=async(id,kto=ania,q={})=>(await ok('tydzienPlanu',q,kto)).jednostki.find(j=>j.id===id)
  const decyzja=async(id,stan,wpis=null)=>{const a=await j(id);return x.st('wykonanieTreningu',{id,wersja:a.wersja,nr:a.decyzja,stan,dostawca:wpis?.dostawca??null,wpis:wpis?.id??null},ania)}
  const dawny=(await ok('treningi',{},ania)).wpisy.find(w=>w.dzien==='2026-12-10')
  assert.equal(await decyzja(2,'wykonany',dawny),409,'bieg sprzed dwunastu dni nie jest tym treningiem')
  assert.equal(await decyzja(1,'niewykonany'),409,'pliku, który zaliczył plan, decyzja nie przykrywa po cichu')
  // Decyzja jest dla trenera z okresu zgody, w którym zapadła.
  assert.equal(await decyzja(3,'niewykonany'),200)
  assert.equal((await j(3,piotr,{cel:'ania'})).stan,'niewykonany')
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  ania=await x.wejdz('ania')
  const wlasny={id:null,wersja:0,data:'2026-12-24',typ:'Spokojny bieg',metry:6000}
  await ok('wlasnyTrening',wlasny,ania)
  assert.equal((await ok('tydzienPlanu',{},ania)).jednostki.find(j=>j.autor==='zawodnik').dlaTrenera,false,'bez zgody na plan ekran nie mówi, że trener to widzi')
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  piotr=await x.wejdz('piotr','trener')
  assert.equal((await j(3,piotr,{cel:'ania'})).stan,'brak danych')
})

test('bieg świadomie zostawiony bez planu nie zalicza niczego, także własnego planu, a bieg bez rodzaju nie zasila odznak za rodzaj',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  for(const [i,metry] of [8000,6000].entries())await ok('zlecBieg',{cel:'ania',id:null,data:WT,typ:'Spokojny bieg',metry,wersja:i},piotr)
  await ok('zapiszReczny',{utc:utc(WT+'T07:00:00Z'),metry:7000,czas:2200,wersja:0,potwierdzam:true},ania)
  const [o]=(await ok('historiaSerii',{},ania)).wybory
  await ok('koryguj',{operacja:'przypisz',dostawca:'reczny',id:o.id,wersja:o.wersja,plan:null,stan:o.stan},ania)
  await ok('wlasnyTrening',{id:null,wersja:0,data:WT,typ:'Spokojny bieg',metry:7000},ania)
  for(const j of (await ok('tydzienPlanu',{},ania)).jednostki)if(j.autor==='trener')await ok('wykonanieTreningu',{id:j.id,wersja:j.wersja,nr:j.decyzja,stan:'niewykonany',dostawca:null,wpis:null},ania)
  const t1=await ok('tydzienPlanu',{},ania)
  assert.deepEqual([t1.jednostki.map(j=>j.stan),t1.pozaPlanem.map(w=>w.metry)],[['niewykonany','niewykonany','brak danych'],[7000]],'automat nie dopasowuje go do ostatniej wolnej jednostki')
  // Dwadzieścia biegów bez oznaczenia to kilometry, a nie dwadzieścia spokojnych treningów.
  for(let i=2;i<=20;i++)await ok('zapiszReczny',{utc:utc('2026-12-'+String(i).padStart(2,'0')+'T07:00:00Z'),metry:5000,czas:1600,wersja:(await ok('porownaj',{},ania)).wersja,potwierdzam:true},ania)
  const odznaka=async()=>(await x.sport(ania)).spelnione.includes('easy_rider')
  assert.equal(await odznaka(),false)
  for(let od=0;od<20;od+=10)for(const w of (await ok('treningi',{od},ania)).wpisy)await ok('rodzajBiegu',{dostawca:w.dostawca,id:w.id,rodzaj:'Spokojny',wersja:w.rewizja},ania)
  assert.equal(await odznaka(),true)
})

test('warsztat trenera: zatwierdza się dokładnie to, co sprawdzono, a cofnięcie nie rusza osoby, która cofnęła zgodę',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,JUTRO='2026-12-24'
  let piotr=await x.wejdz('piotr','trener')
  const plan=async kto=>(await ok('tydzienPlanu',{},await x.wejdz(kto))).jednostki.map(j=>j.typ)
  let w=await ok('nowySzkic',{id:nr(1),nazwa:'Tydzień'},piotr)
  w=await ok('jednostkaSzkicu',{id:nr(1),wersja:w.wersja,nr:null,jednostka:{dzien:0,typ:'Spokojny bieg',metry:8000}},piotr)
  const q={klucz:nr(5),id:nr(1),wersja:w.wersja,od:JUTRO,osoby:[{cel:'ania',wersja:0},{cel:'ela',wersja:0}],kolizje:'dodaj'}
  await ok('jednostkaSzkicu',{id:nr(1),wersja:w.wersja,nr:null,jednostka:{dzien:0,typ:'Rower',metry:null,minuty:60}},piotr)
  assert.equal(await x.st('wdrozPlan',q,piotr),409,'szkic zmienił się po podglądzie, choćby na drugim urządzeniu')
  await ok('wdrozPlan',{...q,wersja:w.wersja+1},piotr)
  await ok('ustawGrupe',{cel:'ania',grupa:'Poranna',nalezy:true},piotr)
  x.g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  piotr=await x.wejdz('piotr','trener')
  assert.equal((await ok('cofnijWdrozenie',{nr:1},piotr)).odwolano,2)
  x.g.udzielZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  assert.deepEqual([await plan('ania'),await plan('ela')],[[],['Spokojny bieg','Rower']])
  zmianaTrenera(x)
  const {grupy,osoby}=await ok('panelTrenera',{},await x.wejdz('tola','trener'))
  assert.deepEqual([grupy,osoby.map(o=>[o.id,o.grupy])],[[],[['ania',[]]]],'grupy poprzedniego trenera zostają u niego')
})

test('tydzień w siedmiu nazwach: mobilność ma pierwszeństwo dla prowadzenia z Czesławem, a bez zgody jest pusty',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,piotr=await x.wejdz('piotr','trener')
  for(const [i,w] of [{typ:'Spokojny bieg',metry:8000},{typ:'Mobilność',metry:null,minuty:20}].entries())await ok('zlecBieg',{cel:'ania',id:null,data:WT,wersja:i,...w},piotr)
  const siatka=async()=>(await ok('wlasne',{},await x.wejdz('ania'))).plan
  assert.deepEqual([await siatka(),(await ok('pulpit',{cel:'ania'},piotr)).profil.plan],[['','Mobilność','','','','',''],['','Mobilność','','','','','']])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi']})
  assert.deepEqual(await siatka(),Array(7).fill(''))
})

test('nieaktualny ekran niczego nie zapisuje: odmowa przychodzi przed zapisem, a nie po nim',async t=>{
  const x=await swiat(t,BETA),{ok,surowe}=x.s,JUTRO='2026-12-24'
  const piotr=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania')
  await ok('nowySzkic',{id:nr(1),nazwa:'Tydzień'},piotr)
  await ok('jednostkaSzkicu',{id:nr(1),wersja:1,nr:null,jednostka:{dzien:0,typ:'Rower',metry:null,minuty:60}},piotr)
  await ok('zlecBieg',{cel:'ania',id:null,data:SR,typ:'Spokojny bieg',metry:8000,wersja:0},piotr)
  await ok('zapiszReczny',{utc:utc(WT+'T07:00:00Z'),metry:5000,czas:1500,wersja:0,potwierdzam:true},ania)
  const {id}=(await ok('treningi',{},ania)).wpisy[0],ocena=(wersja,dlaTrenera)=>ok('ocenaTreningu',{dostawca:'reczny',id,feel:'good',comment:'Wersja '+wersja,wersja,dlaTrenera},ania)
  await ocena(0,true)
  const {rewizja}=await ok('kontekst',{},piotr),moja=(await ok('kontekst',{},ania)).rewizja
  // Zawodniczka chowa notatkę, więc otwarta strona trenera przestaje być ważna.
  await ocena(1,false)
  const stan=async()=>[(await ok('warsztat',{},piotr)).szkice.length,(await ok('notatkiTrenera',{cel:'ania'},piotr)).notatki.length,(await ok('tydzienPlanu',{},ania)).jednostki.map(j=>[j.data,j.typ,j.stan])]
  const przed=await stan()
  for(const [typ,q] of [['wdrozPlan',{klucz:nr(5),id:nr(1),wersja:2,od:JUTRO,osoby:[{cel:'ania',wersja:1}],kolizje:'dodaj'}],['zapiszNotatke',{cel:'ania',id:nr(6),wersja:0,dzien:SR,tekst:'Notatka'}],['nowySzkic',{id:nr(7),nazwa:'Drugi'}]])
    assert.equal((await surowe(typ,q,piotr,rewizja)).s,409,typ)
  for(const [typ,q] of [['wlasnyTrening',{id:null,wersja:0,data:JUTRO,typ:'Rower',metry:null,minuty:30}],['przesunTrening',{id:1,wersja:1,data:JUTRO}],['wykonanieTreningu',{id:1,wersja:1,nr:0,stan:'niewykonany',dostawca:null,wpis:null}]])
    assert.equal((await surowe(typ,q,ania,moja+1)).s,409,typ)
  assert.deepEqual(await stan(),przed)
})

test('usunięty posiłek znika razem ze składem, a ten sam numer można zapisać od nowa',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,ania=await x.wejdz('ania')
  const q={data:SR,klucz:nr(1),wersja:null,pora:1,nazwa:'Owsianka',kcal:null,etykieta:{gramy:250,kcal:120,bialko:4,tluszcz:3,wegle:18},mikro:{blonnik:2}}
  const wiersze=()=>baza(x.s.pliki.klub,db=>db.prepare("SELECT count(*) AS n FROM zdarzenia WHERE konto='ania' AND rodzaj IN ('posilek','porcja','etykieta')").get().n)
  await ok('wpisPosilku',q,ania)
  assert.equal(wiersze(),2)
  assert.deepEqual([await ok('usunPosilek',{klucz:nr(1),wersja:1},ania),wiersze()],[{usunieto:true},0])
  await ok('wpisPosilku',{...q,kcal:300,etykieta:null,mikro:null},ania)
  assert.deepEqual([wiersze(),(await ok('zywienie',{data:SR},ania)).dzien.kcal],[1,300])
})
