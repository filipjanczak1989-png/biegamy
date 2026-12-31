import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {ZDROWIE} from './genesis/zdarzenia.mjs'
import {dokumenty,zgody} from './convergence/dokumenty.mjs'
import {NIESIE,ZAPOWIEDZ_TRENERA} from './convergence/zdrowie.mjs'
import {DANE_O_ZDROWIU,MAPA} from './convergence/mapa-danych.mjs'
import {sladyZdrowia} from './convergence/dane-osobowe.mjs'
import {okrazenia,plik} from './convergence/fit-probny.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {poleceniaSerwera} from './convergence/polecenia-serwera.mjs'

const kod=k=>e=>e.kod===k,DZIS='2026-12-23',START=utc('2026-12-23T07:00:00Z')
const klucz=n=>String(n).repeat(32).slice(0,32)
const baza=(p,fn)=>{const db=new DatabaseSync(p);try{return fn(db)}finally{db.close()}}
// Wszystkie liczby tętna w odpowiedzi i w pliku zapisanym na dysku.
const tetna=j=>{const w=[];JSON.stringify(j,(k,v)=>{if(k==='tetno'&&typeof v==='number')w.push(v);return v});return w}
const wBazie=(p,konto)=>baza(p,db=>db.prepare('SELECT dane FROM partie_fit WHERE konto=? ORDER BY plan,pierwszy').all(konto).map(r=>JSON.parse(r.dane)[1].map(w=>w[4])))
// Teksty zgód do zmieniania w trakcie próby. Bez argumentu: te z repozytorium.
function teksty(t){
  const dir=mkdtempSync(join(tmpdir(),'zgody-')),p=join(dir,'ZGODY-ZDROWIE.md')
  cpSync(fileURLToPath(new URL('dokumenty/',import.meta.url)),dir,{recursive:true})
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return {czytaj:()=>dokumenty(dir),zmien:(a,b)=>{const s=readFileSync(p,'utf8');assert.ok(s.includes(a));writeFileSync(p,s.replace(a,b))}}
}
async function osoby(t,{bezDokumentow=false}={}){
  const d=teksty(t),o={dokumenty:()=>bezDokumentow?null:d.czytaj()}
  const x=await swiat(t,{srodowisko:o}),{s}=x
  for(const k of ['ania','ela','piotr'])x.g.powiazKonto(SYSTEM,{konto:k,dostawca:'test',podmiot:'sub-'+k})
  const zeton={}
  x.wpusc=async()=>{for(const k of ['ania','ela','piotr']){
    zeton[k]=await s.zetonDla('sub-'+k)
    const ja=await s.toz(zeton[k],{typ:'ja'})
    if(ja.regulamin===false)await s.toz(zeton[k],{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  }}
  if(!bezDokumentow)await x.wpusc()
  const wersja=async k=>(await s.toz(zeton.ania,{typ:'zdrowie'})).kategorie.find(z=>z.kategoria===k).wersja
  Object.assign(x,{d,zeton,wersja,dokumentyOd:()=>{bezDokumentow=false},
    udziel:async(kto,...lista)=>{for(const kategoria of lista)await s.toz(zeton[kto],{typ:'udzielZdrowie',kategoria,wersja:await wersja(kategoria),klucz:'u-'+Math.random()})},
    cofnij:(kto,kategoria)=>s.toz(zeton[kto],{typ:'cofnijZdrowie',kategoria}),
    stany:async kto=>Object.fromEntries((await s.toz(zeton[kto],{typ:'zdrowie'})).kategorie.map(z=>[z.kategoria,z.stan])),
    trener:async(typ,q)=>s.ok(typ,q,await x.wejdz('piotr','trener'))})
  return x
}
// Wszystko, co One zapisuje w trzech rodzajach danych o zdrowiu, oraz to, co wygląda podobnie, a zgody nie wymaga.
const ZAPISY={
  odczucia:[['ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'good',comment:'TAJNA-NOTATKA',dlaTrenera:true}],['ocenaBiegu',{plan:1,nr:13,wersja:0,feel:null,comment:'TAJNA-NOTATKA',dlaTrenera:false}],
    ['ocenaSerii',{nr:1,wersja:0,feel:'bad',comment:'TAJNA-SERIA',dlaTrenera:false}],...[0,1,3].map(bol=>['generator',{dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol}]),['podgladPlanu',{dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol:2,kolizje:'dodaj'}],
    ['zapiszPlan',{dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol:2,kolizje:'dodaj',klucz:klucz(7),wersja:0,podpis:'x'}]],
  zywienie:[['posilek',{data:DZIS,pora:1,kcal:1234,klucz:klucz(1)}],['porcja',{data:DZIS,pora:1,klucz:klucz(2),gramy:200,kcal:100,bialko:10,tluszcz:5,wegle:20}],
    ['kuchnia',{title:'TAJNY-PRODUKT',kcal:100,bialko:10,tluszcz:5,wegle:20,data:DZIS,wersja:0}],['kuchnia',{celKcal:2000,data:DZIS,wersja:0}],['wpisPosilku',{data:DZIS,klucz:klucz(4),wersja:null,pora:1,nazwa:'TAJNY-POSILEK',kcal:500,etykieta:null,mikro:null}],
    ['zapiszWJadlospisie',{id:klucz(8),wersja:0,dzien:DZIS,pora:1,nazwa:'TAJNY-PLAN',gramy:null,etykieta:null,skladniki:[]}],['kopiujJadlospis',{z:DZIS,do:'2026-12-24',dni:1}],['odhaczZakup',{nazwa:'x',posilki:[klucz(8)],kupione:true}],['zapiszZakupy',{wersja:0,wlasne:[{nazwa:'TAJNY-ZAKUP',kupione:false}]}]]
}
const BEZ_ZGODY=[['planPosilkow',{od:DZIS}],['listaZakupow',{od:DZIS,dni:7}],['usunZJadlospisu',{id:klucz(8),wersja:1}],['kuchnia',{}],['dzien',{}],['posilkiDnia',{data:DZIS}],['tydzienPosilkow',{data:DZIS}],['generator',{dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol:null}],
  ['podgladPlanu',{dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol:null,kolizje:'dodaj'}],['pomiary',{plan:1}],['historiaSerii',{}],['rejestrFit',{}],['porownaj',{}]]

test('bez zgody One nie przyjmuje danych o zdrowiu, a reszta działa: plik zapisuje się bez tętna, bieg można pokazać trenerowi bez oceny',async t=>{
  const x=await osoby(t),{s}=x,ania=await x.wejdz('ania')
  assert.deepEqual(await x.stany('ania'),{tetno:'brak',odczucia:'brak',zywienie:'brak'},'nikt niczego nie zaznaczył za osobę')
  assert.equal(await x.st('zapiszRegeneracje',{dzien:'2026-12-23',wersja:0,sen:450,hrv:null,tetno:48},ania),428,'sen, HRV i tętno spoczynkowe nie mają jeszcze swojej zgody')
  assert.deepEqual([(await s.ok('kontekst',{},ania)).zdrowie,(await s.ok('kontekst',{},await x.wejdz('piotr','trener'))).zdrowie],[{tetno:false,odczucia:false,zywienie:false,regeneracja:false,bol:false},undefined])
  const w=await x.bieg('ania',ania,START)
  assert.deepEqual(wBazie(s.pliki.klub,'ania'),[Array(13).fill(null)],'tętno nie trafia do bazy')
  const moje=await s.ok('pomiary',{plan:1},ania)
  assert.deepEqual([w.metry,moje.wpisy.length,tetna(moje),moje.zdrowie.tetno],[12000,13,[],false])
  assert.ok(moje.wpisy.some(o=>o.moc===310&&o.kadencja===89),'moc i kadencja to nie tętno')
  for(const [kategoria,lista] of Object.entries(ZAPISY))for(const [typ,q] of lista)assert.equal(await x.st(typ,q,ania),428,kategoria+' '+typ+' '+JSON.stringify(q))
  for(const [typ,q] of BEZ_ZGODY)await s.ok(typ,q,ania)
  assert.deepEqual(ZDROWIE.flatMap(k=>sladyZdrowia(s.pliki,'ania',k)),[])
  // Same okrążenia dla trenera, bez oceny. Cofnięcie tej decyzji też nie wymaga zgody.
  const pokaz=(wersja,dlaTrenera)=>s.ok('ocenaBiegu',{plan:1,nr:13,wersja,feel:null,comment:'',dlaTrenera},ania),widzi=()=>x.trener('pomiary',{cel:'ania',plan:1})
  assert.equal((await widzi()).nr,0)
  await pokaz(0,true)
  const u=await widzi()
  assert.deepEqual([u.nr,u.ocena,tetna(u)],[13,{feel:null,comment:''},[]])
  await pokaz(1,false)
  assert.equal((await widzi()).nr,0)
})

test('trzy decyzje są osobne: zgoda na jeden rodzaj nie otwiera pozostałych, a ekran dostaje ten sam tekst, który trafia do dziennika',async t=>{
  const x=await osoby(t),{s}=x
  const z=await s.toz(x.zeton.ania,{typ:'zdrowie'}),nasze=x.d.czytaj().zdrowie
  assert.deepEqual(z.wspolne,nasze.wspolne)
  for(const k of z.kategorie)assert.deepEqual([k.nazwa,k.oswiadczenie,k.punkty,k.wersja,k.stan,k.saDane],[...['nazwa','oswiadczenie','punkty','wersja'].map(p=>nasze.kategorie[k.kategoria][p]),'brak',false])
  assert.equal(new Set(z.kategorie.map(k=>k.wersja)).size,3)
  await x.bieg('ania',await x.wejdz('ania'),START)
  const q=o=>s.wejscie({typ:'udzielZdrowie',zeton:x.zeton.ania,kategoria:'odczucia',wersja:z.kategorie[1].wersja,klucz:'k',...o})
  assert.equal((await q({wersja:'0'.repeat(16)})).s,409,'tekst, którego osoba nie widziała')
  assert.equal((await q({kategoria:'tetno'})).s,409,'wersja innej zgody')
  for(const kategoria of ['plan','wizyty',undefined,'__proto__'])assert.equal((await q({kategoria})).s,404)
  assert.equal((await q({konto:'ela'})).s,400,'zgody za inną osobę nie ma')
  assert.equal((await s.wejscie({typ:'cofnijZdrowie',zeton:x.zeton.ania,kategoria:'plan'})).s,400)
  assert.equal((await q()).s,200)
  assert.equal((await q()).j.powtorzenie,true,'to samo kliknięcie dwa razy')
  assert.deepEqual([await x.stany('ania'),await x.stany('ela')],[{tetno:'brak',odczucia:'udzielona',zywienie:'brak'},{tetno:'brak',odczucia:'brak',zywienie:'brak'}])
  let ania=await x.wejdz('ania')
  await s.ok(...ZAPISY.odczucia[0],ania)
  for(const [typ,o] of ZAPISY.zywienie)assert.equal(await x.st(typ,o,ania),428,typ)
  await x.udziel('ania','zywienie')
  ania=await x.wejdz('ania')
  for(const [typ,o] of ZAPISY.zywienie.slice(0,3))await s.ok(typ,o,ania)
  assert.deepEqual(wBazie(s.pliki.klub,'ania'),[Array(13).fill(null)])
  const kopia=await s.toz(x.zeton.ania,{typ:'kopiaDanych',konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania')})
  assert.deepEqual(kopia.tozsamosc.zdrowie.map(k=>[k.kategoria,k.stan,k.wersja]),[['odczucia','udzielona',z.kategorie[1].wersja],['zywienie','udzielona',z.kategorie[2].wersja]])
  assert.deepEqual(kopia.tozsamosc.historia.filter(h=>h.zdarzenie.startsWith('zdrowie.')).map(h=>[h.zdarzenie,h.kategoria,h.wykonal]),[['zdrowie.udzielona','odczucia','Ty'],['zdrowie.udzielona','zywienie','Ty']])
})

test('tętno: po zgodzie ten sam plik wnosi je do biegu, trener widzi je dopiero po drugiej, osobnej zgodzie, a cofnięcie usuwa je wszystkim',async t=>{
  const x=await osoby(t),{s}=x
  let ania=await x.wejdz('ania')
  await x.bieg('ania',ania,START)
  const zgodaTrenera=async(typ,sesja)=>s.post('genesis',{typ,odbiorca:'piotr',zakresy:['tetno'],klucz:typ+Math.random()},sesja)
  assert.equal((await zgodaTrenera('udziel',ania)).s,428,'najpierw zgoda na zapisywanie, potem na pokazywanie')
  await x.udziel('ania','tetno')
  ania=await x.wejdz('ania')
  const wgraj=async(nr,lapy=okrazenia(START))=>s.post('importFit',{...plik(okrazenia(START),{nr}),lapy},ania)
  assert.equal((await wgraj(13)).s,200)
  const hr=okrazenia(START).map(w=>w[4])
  assert.deepEqual(wBazie(s.pliki.klub,'ania'),[Array(13).fill(null),hr],'pierwszy zapis zostaje w historii taki, jaki był')
  assert.equal((await wgraj(26,okrazenia(START,l=>{l[3][4]++;return l}))).s,409,'inne tętno pod tym samym plikiem')
  assert.equal((await wgraj(26,okrazenia(START,l=>{l[3][3]++;return l}))).s,409,'inny dystans pod tym samym plikiem')
  await s.ok('ocenaBiegu',{plan:1,nr:26,wersja:0,feel:null,comment:'',dlaTrenera:true},ania)
  assert.deepEqual(tetna(await x.trener('pomiary',{cel:'ania',plan:1})),[],'zgoda dla One to nie zgoda dla trenera')
  assert.equal((await zgodaTrenera('udziel',ania)).s,200)
  ania=await x.wejdz('ania')
  const trener=await x.wejdz('piotr','trener')
  assert.equal(new Set(tetna(await s.ok('pomiary',{cel:'ania',plan:1},trener))).size,new Set(hr).size)
  assert.ok((await s.ok('genesis',{typ:'podopieczni'},trener)).find(o=>o.zawodnik==='ania').zakresy.includes('tetno'))
  const {gotowe}=await x.cofnij('ania','tetno')
  assert.equal(gotowe,true)
  assert.equal((await s.post('pomiary',{cel:'ania',plan:1},trener)).s,401,'otwarta strona trenera zamyka się od razu')
  assert.deepEqual(wBazie(s.pliki.klub,'ania'),[Array(13).fill(null),Array(13).fill(null)],'znika też z historii poprawek')
  const po=await x.trener('pomiary',{cel:'ania',plan:1})
  assert.deepEqual([po.wpisy.length,tetna(po)],[13,[]],'okrążenia, które Ania pokazała, trener widzi dalej')
  assert.ok(!(await x.trener('genesis',{typ:'podopieczni'})).find(o=>o.zawodnik==='ania').zakresy.includes('tetno'))
  ania=await x.wejdz('ania')
  const moje=await s.ok('genesis',{typ:'zgody'},ania)
  assert.deepEqual([moje.zdrowie.tetno,moje.trenerzy[0].zakresy.tetno,moje.trenerzy[0].zakresy.treningi],['cofnieta',false,true])
  assert.equal((await wgraj(26)).j.powtorzenie,true,'ten sam plik bez zgody to ten sam zapis, bez tętna')
  // Ponowna zgoda nie przywraca ani danych, ani dostępu trenera.
  await x.udziel('ania','tetno')
  ania=await x.wejdz('ania')
  assert.deepEqual([wBazie(s.pliki.klub,'ania').flat().filter(Boolean),(await s.ok('genesis',{typ:'zgody'},ania)).trenerzy[0].zakresy.tetno],[[],false])
})

test('odczucia: cofnięcie zabiera oceny, notatki i odpowiedzi trenera na nie, a zostawia pokazane okrążenia i cudze wpisy',async t=>{
  const x=await osoby(t),{s}=x
  for(const k of ['ania','ela'])await x.udziel(k,'odczucia')
  const sesja={ania:await x.wejdz('ania'),ela:await x.wejdz('ela')}
  await x.bieg('ania',sesja.ania,START)
  await x.bieg('ania',sesja.ania,utc('2026-12-21T07:00:00Z'),{wersja:1,plan:2})
  await x.bieg('ela',sesja.ela,START)
  const ocen=(k,o)=>s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'good',comment:'NOTATKA-'+k,dlaTrenera:true,...o},sesja[k])
  await ocen('ania')
  await ocen('ania',{plan:2,feel:null,comment:''})
  await ocen('ela')
  const odpowiedz=async(cel,plan,tekst)=>x.trener('uwagaBiegu',{cel,plan,tekst,znacznik:(await x.trener('pomiary',{cel,plan})).znacznik})
  await odpowiedz('ania',1,'ODPOWIEDZ-na-ocene')
  await odpowiedz('ania',2,'ODPOWIEDZ-na-okrazenia')
  await odpowiedz('ela',1,'ODPOWIEDZ-dla-eli')
  // Notatka skasowana w zwykłej pracy leży jeszcze w wolnym miejscu pliku. Cofnięcie zabiera także ją.
  baza(s.pliki.klub,db=>{
    for(const [nr,tekst] of [[7,'NOTATKA-seria'],[8,'NOTATKA-dawna']])db.prepare("INSERT INTO oceny_serii VALUES('bm',?,?,1,'bad',?,NULL,1)").run('ania',nr,tekst)
    db.exec('DELETE FROM oceny_serii WHERE seria=8')
    // Historia wczytana wydaniem, które jeszcze nie pytało o zgodę. Dzisiejsze przejście takich notatek nie przenosi.
    for(const [id,dane] of [['t1',{metry:5000,komentarz:'NOTATKA-z-biegamy',trener:'ODPOWIEDZ-z-biegamy'}],['t2',{metry:6000,trener:'ODPOWIEDZ-druga'}],['t3',{metry:7000}]])
      db.prepare("INSERT INTO dawne VALUES('bm','ania','trening',?,'2026-01-02',NULL,'historia','x',?)").run(id,JSON.stringify(dane))
  })
  assert.ok(readFileSync(s.pliki.klub).includes('NOTATKA-dawna'))
  const trener=await x.wejdz('piotr','trener')
  for(const [kto,q] of [[trener,{cel:'ania',plan:1}],[sesja.ania,{plan:1}]])assert.equal((await s.ok('pomiary',q,kto)).ocena.comment,'NOTATKA-ania')
  assert.deepEqual((await x.cofnij('ania','odczucia')).gotowe,true)
  // Trener widział ocenę bez osobnej zgody na odczucia, bo Ania pokazała mu ten bieg. Jego strona i tak się zamyka.
  for(const [kto,q] of [[trener,{cel:'ania',plan:1}],[sesja.ania,{plan:1}]])assert.equal((await s.post('pomiary',q,kto)).s,401,'otwarte strony z tą oceną zamykają się od razu')
  assert.equal(await x.st('pomiary',{plan:1},sesja.ela),200)
  const plikKlubu=readFileSync(s.pliki.klub)
  for(const slad of ['NOTATKA-ania','NOTATKA-seria','NOTATKA-dawna','NOTATKA-z-biegamy','ODPOWIEDZ-na-ocene','ODPOWIEDZ-z-biegamy','ODPOWIEDZ-druga'])assert.ok(!plikKlubu.includes(slad),slad)
  assert.deepEqual(baza(s.pliki.klub,db=>db.prepare("SELECT dane FROM dawne WHERE konto='ania' ORDER BY id").all().map(r=>JSON.parse(r.dane))),[5000,6000,7000].map(metry=>({metry})),'dawne treningi zostają, bez notatek')
  for(const zostaje of ['NOTATKA-ela','ODPOWIEDZ-na-okrazenia','ODPOWIEDZ-dla-eli'])assert.ok(plikKlubu.includes(zostaje),zostaje)
  assert.deepEqual(baza(s.pliki.klub,db=>db.prepare('SELECT konto,plan,feel,dla IS NOT NULL AS dla FROM oceny_biegu ORDER BY konto,plan').all().map(r=>({...r}))),
    [{konto:'ania',plan:1,feel:'',dla:1},{konto:'ania',plan:2,feel:'',dla:1},{konto:'ela',plan:1,feel:'good',dla:1}],'decyzja o pokazaniu okrążeń zostaje')
  assert.deepEqual([sladyZdrowia(s.pliki,'ania','odczucia'),sladyZdrowia(s.pliki,'ela','odczucia')],[[],['klub.uwagi_biegu','klub.oceny_biegu']])
  sesja.ania=await x.wejdz('ania')
  const moje=await s.ok('pomiary',{plan:1},sesja.ania)
  assert.deepEqual([moje.ocena.feel,moje.ocena.dlaTrenera,moje.uwagi],[null,true,[]])
  assert.equal(await s.ok('sygnaly',{},sesja.ania).then(z=>z.ile),1,'powiadomienie o usuniętej odpowiedzi też znika')
  assert.deepEqual((await x.trener('pomiary',{cel:'ania',plan:1})).ocena,{feel:null,comment:''})
  assert.equal((await x.trener('pomiary',{cel:'ela',plan:1})).ocena.comment,'NOTATKA-ela')
  assert.equal(await x.st('ocenaBiegu',{plan:1,nr:13,wersja:1,feel:'good',comment:'',dlaTrenera:true},sesja.ania),428)
})

test('żywienie: cofnięcie zabiera posiłki, porcje i kuchnię jednej osoby, a dziennik biegów i wiadomości zostają',async t=>{
  const x=await osoby(t),{s}=x
  for(const k of ['ania','ela'])await x.udziel(k,'zywienie')
  const sesja={ania:await x.wejdz('ania'),ela:await x.wejdz('ela')}
  for(const k of ['ania','ela'])for(const [typ,q] of ZAPISY.zywienie.slice(0,3))await s.ok(typ,q,sesja[k])
  for(const k of ['ania','ela'])for(const [typ,q] of ZAPISY.zywienie.filter(([typ])=>['zapiszWJadlospisie','zapiszZakupy'].includes(typ)))await s.ok(typ,q,sesja[k])
  await s.ok('wiadomosc',{klucz:klucz(5),tekst:'Zostaje w rozmowie'},sesja.ania)
  // Trener widzi dietę dopiero z zakresem „żywienie”, a cofnięcie zgody na dane zamyka mu ją razem z nimi.
  const dieta=async()=>x.st('zywienie',{cel:'ania',data:DZIS},await x.wejdz('piotr','trener'))
  assert.equal(await dieta(),403)
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['zywienie'],klucz:'z'},sesja.ania)
  sesja.ania=await x.wejdz('ania')
  assert.equal(await dieta(),403,'dzisiejsza treść zgody mówi, że trener posiłków nie widzi')
  const wierszy=k=>baza(s.pliki.klub,db=>[db.prepare('SELECT count(*) n FROM zdarzenia WHERE konto=? AND rodzaj<>\'okresWspolpracy\'').get(k).n,db.prepare('SELECT count(*) n FROM prywatna_kuchnia WHERE konto=?').get(k).n])
  assert.deepEqual([wierszy('ania'),wierszy('ela')],[[4,1],[3,1]])
  await x.cofnij('ania','zywienie')
  assert.deepEqual([wierszy('ania'),wierszy('ela')],[[1,0],[3,1]])
  assert.equal(await dieta(),403)
  sesja.ania=await x.wejdz('ania')
  const d=await s.ok('dzien',{},sesja.ania)
  const plany=async k=>[(await s.ok('planPosilkow',{od:DZIS},sesja[k])).dni[0].lista.length,(await s.ok('listaZakupow',{od:DZIS,dni:1},sesja[k])).wlasne.length]
  assert.deepEqual([await plany('ania'),await plany('ela')],[[0,0],[1,1]],'jadłospis i zakupy znikają razem z posiłkami')
  assert.deepEqual([d.lista,d.kcal,d.zdrowie.zywienie,(await s.ok('kuchnia',{},sesja.ania)).produkty],[[],0,false,[]])
  assert.equal((await s.ok('dzien',{},sesja.ela)).lista.length,2)
  assert.deepEqual((await s.ok('skrzynka',{},sesja.ania)).wiadomosci.map(w=>w.tekst),['Zostaje w rozmowie'])
})

test('zmieniony tekst zgody: nic nowego nie wpada i trener przestaje widzieć, ale nic nie znika, dopóki osoba nie zdecyduje',async t=>{
  const x=await osoby(t),{s}=x
  await x.udziel('ania','tetno','odczucia','zywienie')
  let ania=await x.wejdz('ania')
  await x.bieg('ania',ania,START)
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'great',comment:'Lekko',dlaTrenera:true},ania)
  // Ta sama zasada obejmuje rozmowę pod każdym innym treningiem.
  await s.ok('zapiszReczny',{utc:utc('2026-12-19T07:00:00Z'),metry:5000,czas:1500,wersja:(await s.ok('porownaj',{},ania)).wersja,potwierdzam:true},ania)
  await s.ok('ocenaTreningu',{dostawca:'reczny',id:(await s.ok('treningi',{},ania)).wpisy.find(w=>w.dostawca==='reczny').id,feel:'good',comment:'Rozbieganie',wersja:0,dlaTrenera:true},ania)
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['tetno'],klucz:'t'},ania)
  await x.trener('szkic',{cel:'ania',z:'ania',dzien:2,trening:'Mobilność',wersja:1,wersjaZ:1})
  await x.trener('zatwierdz',{cel:'ania',wersja:2})
  ania=await x.wejdz('ania')
  const {tydzien,wersja}=await s.ok('seria',{},ania)
  for(let i=0;i<16;i++)await s.ok('krok',{tydzien,dzien:2,plan:wersja,wersja:i},ania)
  await s.ok('zapisSerii',{tydzien,dzien:2,wersja},ania)
  await s.ok('ocenaSerii',{nr:(await s.ok('historiaSerii',{},ania)).wyniki[0].nr,wersja:0,feel:'good',comment:'Seria lekka',dlaTrenera:true},ania)
  await s.ok(...ZAPISY.zywienie[0],await x.wejdz('ania'))
  // Bieg, ocena biegu, ocena serii i lista danych, które trener ma przy nazwisku.
  const widzi=async()=>{
    const u=await x.trener('pomiary',{cel:'ania',plan:1}),serie=await x.trener('historiaSerii',{cel:'ania'}),{zakresy}=(await x.trener('genesis',{typ:'podopieczni'})).find(o=>o.zawodnik==='ania')
    const reczny=(await x.trener('treningi',{cel:'ania'})).wpisy.find(w=>w.dostawca==='reczny')
    return [u.nr,tetna(u).length>0,u.ocena.comment,serie.wyniki[0].ocena?.comment??'',reczny.ocena?.comment??'',zakresy.includes('tetno')]
  }
  assert.deepEqual(await widzi(),[13,true,'Lekko','Seria lekka','Rozbieganie',true])
  await s.stop()
  // Zmienia się tylko rozdział o tętnie. Pozostałe dwie zgody obowiązują dalej.
  x.d.zmien('Dystans, czas i tempo zostaną.','Dystans, czas, tempo i moc zostaną.')
  x.g=await s.start(x.zasiej)
  await x.wpusc()
  assert.deepEqual([await x.stany('ania'),(await s.toz(x.zeton.ania,{typ:'ja'})).zdrowie.tetno],[{tetno:'do-potwierdzenia',odczucia:'udzielona',zywienie:'udzielona'},'do-potwierdzenia'])
  assert.deepEqual(await widzi(),[13,false,'Lekko','Seria lekka','Rozbieganie',false])
  ania=await x.wejdz('ania')
  assert.equal(tetna(await s.ok('pomiary',{plan:1},ania)).length>0,true,'własne dane osoba widzi cały czas')
  await x.bieg('ania',ania,utc('2026-12-21T07:00:00Z'),{wersja:1,plan:2})
  assert.deepEqual(wBazie(s.pliki.klub,'ania')[1],Array(13).fill(null),'nowy plik wchodzi już bez tętna')
  // Część wspólna dotyczy wszystkich trzech.
  await s.stop()
  x.d.zmien('Zgoda jest dobrowolna.','Każda zgoda jest dobrowolna.')
  x.g=await s.start(x.zasiej)
  await x.wpusc()
  assert.deepEqual(await x.stany('ania'),{tetno:'do-potwierdzenia',odczucia:'do-potwierdzenia',zywienie:'do-potwierdzenia'})
  assert.deepEqual(await widzi(),[13,false,'','','',false],'oceny czekają razem ze zgodą, pokazane okrążenia zostają')
  ania=await x.wejdz('ania')
  assert.equal(await x.st(...ZAPISY.zywienie[1],ania),428)
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:1,feel:null,comment:'',dlaTrenera:false},ania)
  assert.deepEqual((({feel,comment,dlaTrenera})=>[feel,comment,dlaTrenera])((await s.ok('pomiary',{plan:1},ania)).ocena),['great','Lekko',false],'sama decyzja o pokazaniu nie rusza oceny')
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:2,feel:null,comment:'',dlaTrenera:true},ania)
  await x.udziel('ania','tetno','odczucia','zywienie')
  assert.deepEqual(await widzi(),[13,true,'Lekko','Seria lekka','Rozbieganie',true],'po nowej zgodzie wszystko jest tak, jak było')
  ania=await x.wejdz('ania')
  await s.ok(...ZAPISY.zywienie[1],ania)
})

test('dane sprzed pierwszego pytania: osoba się o nich dowiaduje, nikt poza nią ich nie widzi, a odpowiedź „nie” je usuwa',async t=>{
  const x=await osoby(t,{bezDokumentow:true}),{s}=x,ania=await x.wejdz('ania')
  await x.bieg('ania',ania,START)
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'bad',comment:'Dawna notatka',dlaTrenera:true},ania)
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['tetno'],klucz:'t'},ania)
  await s.ok(...ZAPISY.zywienie[0],await x.wejdz('ania'))
  assert.deepEqual([(await s.wejscie({typ:'zdrowie',zeton:await s.zetonDla('sub-ania')})).s,(await s.ok('kontekst',{},await x.wejdz('ania'))).zdrowie],[404,undefined],'laboratorium bez dokumentów działa po staremu')
  const przed=await x.trener('pomiary',{cel:'ania',plan:1})
  assert.deepEqual([tetna(przed).length>0,przed.ocena.comment],[true,'Dawna notatka'])
  const jeszczeRaz=async lapy=>s.post('importFit',{...plik(okrazenia(START),{nr:13}),lapy},await x.wejdz('ania'))
  assert.equal((await jeszczeRaz(okrazenia(START))).j.powtorzenie,true)
  assert.equal((await jeszczeRaz(okrazenia(START).map(w=>w.with(4,null)))).s,409,'dopóki nikt nie pyta o zgodę, inne liczby to inny plik')
  await s.stop()
  x.dokumentyOd()
  x.g=await s.start(x.zasiej)
  await x.wpusc()
  const z=(await s.toz(x.zeton.ania,{typ:'zdrowie'})).kategorie
  assert.deepEqual(z.map(k=>[k.stan,k.saDane]),[['brak',true],['brak',true],['brak',true]])
  assert.deepEqual((await s.toz(x.zeton.ela,{typ:'zdrowie'})).kategorie.map(k=>k.saDane),[false,false,false])
  const po=await x.trener('pomiary',{cel:'ania',plan:1})
  assert.deepEqual([po.nr,tetna(po),po.ocena],[13,[],{feel:null,comment:''}])
  assert.deepEqual([(await s.ok('dzien',{},await x.wejdz('ania'))).kcal,ZDROWIE.map(k=>sladyZdrowia(s.pliki,'ania',k).length>0)],[1234,[true,true,true,false,false]],'nic nie zniknęło bez decyzji osoby')
  await x.cofnij('ania','tetno')
  await x.udziel('ania','zywienie')
  await x.cofnij('ania','odczucia')
  assert.deepEqual(ZDROWIE.map(k=>sladyZdrowia(s.pliki,'ania',k).length),[0,0,1,0,0])
  assert.deepEqual(await x.stany('ania'),{tetno:'cofnieta',odczucia:'cofnieta',zywienie:'udzielona'})
  assert.equal((await s.wejscie({typ:'cofnijZdrowie',zeton:x.zeton.ania,kategoria:'tetno'})).s,409)
})

test('nowy regulamin nie zamyka drogi do cofnięcia zgody, tylko do udzielenia nowej',async t=>{
  const x=await osoby(t),{s}=x
  await x.udziel('ania','zywienie')
  await s.ok(...ZAPISY.zywienie[0],await x.wejdz('ania'))
  await s.stop()
  const p=x.d.czytaj
  x.d.czytaj=()=>{const d=p();return {...d,regulamin:{...d.regulamin,wersja:'f'.repeat(16)}}}
  x.g=await s.start(x.zasiej)
  x.zeton.ania=await s.zetonDla('sub-ania')
  assert.equal((await s.toz(x.zeton.ania,{typ:'ja'})).regulamin,false)
  assert.equal((await s.wejscie({typ:'udzielZdrowie',zeton:x.zeton.ania,kategoria:'tetno',wersja:await x.wersja('tetno'),klucz:'k'})).s,428)
  assert.deepEqual((await x.cofnij('ania','zywienie')).gotowe,true)
  assert.deepEqual(sladyZdrowia(s.pliki,'ania','zywienie'),[])
})

test('gdy usuwanie stanie w połowie, zgoda i tak już nie obowiązuje, a nowej nie da się udzielić, dopóki dane nie znikną',async t=>{
  const x=await osoby(t),{s}=x
  await x.udziel('ania','zywienie')
  await s.ok(...ZAPISY.zywienie[0],await x.wejdz('ania'))
  // Tabela, o której nikt nie zdecydował, zatrzymuje usuwanie. To ten sam bezpiecznik co przy usuwaniu konta.
  baza(s.pliki.klub,db=>db.exec('CREATE TABLE nieznana(x)'))
  assert.deepEqual([(await x.cofnij('ania','zywienie')).gotowe,sladyZdrowia(s.pliki,'ania','zywienie')],[false,['klub.zdarzenia']])
  assert.match(s.zgloszenia.join(),/Czyszczenie danych wstrzymane: Mapa danych nie zna: klub\.nieznana/)
  const ania=await x.wejdz('ania')
  assert.equal(await x.st(...ZAPISY.zywienie[1],ania),428)
  const wersja=await x.wersja('zywienie'),zgodz=()=>s.wejscie({typ:'udzielZdrowie',zeton:x.zeton.ania,kategoria:'zywienie',wersja})
  assert.equal((await zgodz()).s,409)
  baza(s.pliki.klub,db=>db.exec('DROP TABLE nieznana'))
  // Ponowienie przychodzi samo, najwcześniej po dziesięciu minutach i bez nowego zdarzenia w dzienniku.
  await s.ok('kontekst',{},ania)
  assert.equal(sladyZdrowia(s.pliki,'ania','zywienie').length,1)
  x.czas(Date.now()+600001)
  await s.ok('kontekst',{},await x.wejdz('ela'))
  assert.deepEqual(sladyZdrowia(s.pliki,'ania','zywienie'),[])
  x.zeton.ania=await s.zetonDla('sub-ania')
  assert.equal((await s.wejscie({typ:'udzielZdrowie',zeton:x.zeton.ania,kategoria:'zywienie',wersja})).s,200)
})

test('tekst zgód: trzy rozdziały o stałych nazwach, zdanie zgody w pierwszej osobie i lista, a wszystko inne zatrzymuje start',()=>{
  const nasz=readFileSync(new URL('dokumenty/ZGODY-ZDROWIE.md',import.meta.url),'utf8'),w=t=>Object.values(zgody(t).kategorie).map(k=>k.wersja),dzis=w(nasz)
  const roznice=t=>w(t).map((v,i)=>v!==dzis[i])
  assert.deepEqual(roznice(nasz.replace('średnie tętno','Średnie tętno')),[true,false,false])
  assert.deepEqual(roznice(nasz.replace('Możesz zgodzić się','Możesz się zgodzić')),[true,true,true])
  assert.deepEqual(roznice(nasz+'\n'),[false,false,false],'pusta linia na końcu to nie zmiana')
  for(const [a,b] of [['## Tętno','## Puls'],['## Żywienie','## Tętno'],['Zgadzam się, żeby BiegaMy One zapisywał moje tętno','Zapisujemy Twoje tętno'],['- Co zapisujemy: posiłki','Co zapisujemy: posiłki'],
    ['## Odczucia\n\n','## Odczucia\n\nDodatkowy akapit.\n\n']])assert.throws(()=>zgody(nasz.replace(a,b)),kod(503),b)
  assert.throws(()=>zgody(nasz.slice(0,nasz.indexOf('## Żywienie'))),kod(503),'brak rozdziału')
  assert.throws(()=>zgody(nasz.trim()+'\n\n'+nasz.slice(nasz.indexOf('## Tętno'),nasz.indexOf('## Odczucia'))),kod(503),'dwa teksty tej samej zgody')
  const tekst=JSON.stringify(zgody(nasz))
  assert.ok(!/\*\*|\]\(|PROJEKT/.test(tekst),'na ekran idzie sam tekst, bez znaczników i bez uwagi dla redakcji')
})

// Nowe polecenie One nie może wejść bez odpowiedzi na pytanie, czy przekazuje dane o zdrowiu. Ta lista to ta odpowiedź.
// ochrona, ochronaZglos i ochronaWyjasnij: rodzaj sprawy i godzina, bez słów, tylko dla tej osoby. Zatrzymanie treningu nie może czekać na zgodę.
// Podstawa prawna tego zapisu to otwarta decyzja (SPIS-1.4.7, ALFA-01 i WIE-02), taka sama jak dla alarmu z rozmowy.
// kluczSzkicu niesie materiał klucza i kontekst konta. Treść pól nie opuszcza urządzenia.
const NIE_NIESIE=`ochrona ochronaZglos ochronaWyjasnij telefonBiegu kluczSzkicu kalendarzZespolu zestawienieZespolu zapiszSezon teczka podgladZmian zmienWiele cofnijZmiany kalendarzOkresu planPosilkow listaZakupow usunZJadlospisu kalendarzZawodow zapiszZawody zapiszSie zapiszWynik przyjmijTermin statystykiStartow porownajStarty rozmowy rozmowa napisz odczytRozmowy wycofajWiadomosc zglosWiadomosc zgloszoneWiadomosci zdjecieZgloszone rozstrzygnijZgloszenie wyslijZdjecie zdjecieRozmowy usunZdjecieRozmowy ustawieniaPowiadomien telefon dodajTelefon usunTelefon mojePlany kopiujTydzien cofnijPlan mojeStarty zapiszStart usunStart zywienie usunPosilek analiza trendy rekordyOsoby wykonaniaJednostki raportOkresu zapiszRekord regeneracja usunRegeneracje warsztat nowySzkic nazwijSzkic usunSzkic jednostkaSzkicu tydzienSzkicu wstawSzablon generujSzkic szkicZPlanu podgladWdrozenia wdrozPlan wdrozenia cofnijWdrozenie panelTrenera porannyBrief bol usunBol odczytBolu noweBole profilSportowy zapiszProfilSportowy porownanie ustawPorownania porownajOsoby ustawGrupe notatkiTrenera zapiszNotatke usunNotatke blokiPlanu zapiszBlok usunBlok tydzienPlanu wlasnyTrening decyzjaWlasna przesunTrening wykonanieTreningu raportTreningow zapiszAktywnosc przyjmijZZegarka wycofajAktywnosc rodzajBiegu prawoImportu treningi odpowiedzTreningu odczytTreningu kontekst obserwuj wejscie wyjdz zmien demo czyKod wyzwania genesis zdarzenia zegarek dawne wygaszanie heritage glos historiaBiegow odczytBiegow decyzjaBiegu grupaBiegow kopiujBiegi
  cofnijKopie zapiszGpx zapiszReczny podgladFit rozstrzygnijFit rejestrFit importFit sygnaly otworzUwage pomiar pomiary uwagaBiegu zlecBieg historiaSerii sezon komentuj zapisSerii ocenSerie koryguj medale symuluj odcinek
  treningWizyty dzien etykietaPorcji tydzienPosilkow posilkiDnia probaAkcji zamknijProbe skrzynka wiadomosc powiadomienia przeczytano publikacja wycofaj tablica wpisyGrupy reakcja wsparcie konta podgladKorekty
  celTygodnia importuj rozstrzygnij czekaj nieCzekaj zapiszMnie wypiszMnie mojeWizyty historiaGry wynikGry seria krok wlasne zgoda gra porownaj studioOs urzadzenie
  mojKalendarz umowKonsultacje odwolajKonsultacje atlas arena udzialUlica`.trim().split(/\s+/)
test('każde polecenie zawodnika ma decyzję: niesie dane o zdrowiu albo nie',()=>{
  const nazwy=poleceniaSerwera(['zawodnik']),heritage=new Set(['zatwierdzImport'])
  assert.ok(nazwy.length>50&&nazwy.includes('panelTrenera'),'spis obejmuje moduły podpięte całym obiektem')
  assert.deepEqual(nazwy.filter(n=>!heritage.has(n)&&!Object.hasOwn(NIESIE,n)&&!NIE_NIESIE.includes(n)),[],'polecenie bez decyzji: dopisz je do NIESIE w convergence/zdrowie.mjs albo do listy w tym teście')
  assert.deepEqual(NIE_NIESIE.filter(n=>Object.hasOwn(NIESIE,n)),[])
})

test('mapa danych o zdrowiu: każda tabela istnieje w mapie osobowej, a każda kolumna z oceną albo notatką ma swoje miejsce',()=>{
  const miejsca=Object.keys(DANE_O_ZDROWIU).flatMap(k=>Object.entries(DANE_O_ZDROWIU[k]).flatMap(([p,kroki])=>kroki.map(o=>p+'.'+o.tabela)))
  for(const m of miejsca){const [p,tabela]=m.split('.');assert.ok(MAPA[p][tabela],m)}
  assert.deepEqual(ZDROWIE.filter(k=>!DANE_O_ZDROWIU[k]),[])
  const podejrzane=Object.entries(MAPA).flatMap(([p,tab])=>Object.entries(tab).filter(([,o])=>/\b(feel|comment|tetno|kcal)\b/.test(o.kolumny)).map(([n])=>p+'.'+n))
  assert.deepEqual(podejrzane.filter(m=>!miejsca.includes(m)),[])
})

test('dieta u trenera otwiera się dopiero, gdy zapowie ją treść zgody, osoba ją przyjmie i sama nada zakres',async t=>{
  const x=await osoby(t),{s}=x,dieta=async()=>x.st('zywienie',{cel:'ania',data:DZIS},await x.wejdz('piotr','trener'))
  await x.udziel('ania','zywienie')
  await s.ok(...ZAPISY.zywienie[0],await x.wejdz('ania'))
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['zywienie'],klucz:'z'},await x.wejdz('ania'))
  assert.equal(await dieta(),403)
  assert.equal((await x.trener('plan',{})).osoby.find(o=>o.id==='ania').zakresy.zywienie,false,'ekran nie pokazuje wejścia, które odmówi')
  await s.stop()
  x.d.zmien('Trener dziś tych danych w One nie widzi.',ZAPOWIEDZ_TRENERA.zywienie)
  x.g=await s.start(x.zasiej)
  await x.wpusc()
  assert.equal((await x.stany('ania')).zywienie,'do-potwierdzenia')
  assert.equal(await dieta(),403,'dawny zakres nie wystarcza, dopóki osoba nie przyjmie nowej treści')
  await x.udziel('ania','zywienie')
  assert.equal(await dieta(),200)
  assert.equal((await x.trener('zywienie',{cel:'ania',data:DZIS})).dzien.kcal,1234)
  await x.cofnij('ania','zywienie')
  assert.equal(await dieta(),403)
})
