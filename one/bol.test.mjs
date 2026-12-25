import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'
import {swiat} from './convergence/swiat-fit.mjs'

const DZIS='2026-12-23',ID=n=>String(n).padStart(32,'0')
const Z=(o={})=>({id:ID(1),wersja:0,dzien:'2026-12-21',miejsce:'Kolano',strona:'lewa',nasilenie:'Lekki',wplyw:'Trenuję mniej',opis:'Boli przy schodzeniu',stan:'trwa',koniec:null,dlaTrenera:true,...o})
const BETA={srodowisko:{beta:'Zamknięta Beta'}}
// Świat z zakresem „bol” dla trenera. Bez dokumentów zgód, jak laboratorium: pilnujemy tu samego zakresu, okresu i pokazania.
const zBolem=async t=>{
  const x=await swiat(t,{...BETA,zakresy:['plan','treningi','odczucia','bol']})
  x.ania=await x.wejdz('ania')
  x.trener=()=>x.wejdz('piotr','trener')
  return x
}

test('zgłoszenie od wpisu do ustąpienia: wersje, historia, stary ekran i granice pól',async t=>{
  const x=await zBolem(t),{ok}=x.s
  assert.deepEqual(await ok('zapiszBol',Z(),x.ania),{wersja:1,ponowienie:false})
  assert.deepEqual(await ok('zapiszBol',Z(),x.ania),{wersja:1,ponowienie:true},'drugie kliknięcie')
  assert.equal(await x.st('zapiszBol',Z({nasilenie:'Silny'}),x.ania),409,'stary ekran')
  await ok('zapiszBol',Z({wersja:1,stan:'ustąpił',koniec:DZIS}),x.ania)
  const {zgloszenia:[w],...reszta}=await ok('bol',{},x.ania)
  assert.deepEqual([w.wersja,w.stan,w.koniec,w.historia.map(h=>[h.stan,h.nasilenie]),reszta.trener,reszta.dzis],[2,'ustąpił',DZIS,[['trwa','Lekki']],true,DZIS])
  for(const [o,co] of [[{dzien:'2026-12-24'},'jutro'],[{dzien:'2026-01-01'},'za dawno'],[{miejsce:'Łokieć tenisisty'},'rozpoznanie zamiast miejsca'],[{strona:'środek'},'strona'],[{nasilenie:'8/10'},'nasilenie'],
    [{wplyw:''},'wpływ'],[{stan:'trwa',koniec:DZIS},'trwa z końcem'],[{stan:'ustąpił'},'koniec bez dnia'],[{stan:'ustąpił',koniec:'2026-12-20'},'koniec przed początkiem'],[{opis:'a'.repeat(501)},'długi opis'],[{opis:' a'},'spacja'],[{opis:'\u0007'},'znak'],[{id:'x'},'numer'],[{dlaTrenera:1},'pokazanie'],[{wersja:-1},'wersja'],[{diagnoza:'x'},'obce pole']])
    assert.equal(await x.st('zapiszBol',Z({id:ID(2),...o}),x.ania),400,co)
  assert.equal(await x.st('usunBol',{id:ID(1),wersja:1},x.ania),409)
  assert.deepEqual([await ok('usunBol',{id:ID(1),wersja:2},x.ania),await ok('usunBol',{id:ID(1),wersja:2},x.ania)],[{usunieto:true},{usunieto:false}])
  assert.deepEqual((await ok('bol',{},x.ania)).zgloszenia,[])
})

test('trener dowiaduje się w One: licznik, sygnał w Zespole, treść na ekranie osoby i potwierdzenie przeczytania',async t=>{
  const x=await zBolem(t),{ok}=x.s
  let piotr=await x.trener()
  assert.deepEqual(await ok('noweBole',{},piotr),{osoby:[],nowe:0})
  await ok('zapiszBol',Z(),x.ania)
  const n=await ok('noweBole',{},piotr)
  assert.deepEqual(n,{osoby:[{id:'ania',nazwa:'Konto ania',ile:1,nowe:1,trwa:1,od:'2026-12-21'}],nowe:1})
  const p=await ok('panelTrenera',{},piotr)
  assert.deepEqual([p.osoby[0].id,p.osoby[0].sygnaly[0]],['ania',{rodzaj:'zgłoszony ból',waga:6,nowe:1,trwa:1,od:'2026-12-21'}])
  assert.doesNotMatch(JSON.stringify([n,p]),/Kolano|schodzeniu|Lekki/,'lista i panel nie niosą treści')
  assert.doesNotMatch(JSON.stringify(await ok('porannyBrief',{},piotr)),/ból|Kolano/,'przegląd jest bez zdrowia')
  const w=await ok('bol',{cel:'ania'},piotr)
  assert.deepEqual([w.podopieczny,w.zgloszenia[0].miejsce,w.zgloszenia[0].opis,w.zgloszenia[0].nowe],['Konto ania','Kolano','Boli przy schodzeniu',true])
  assert.equal(await x.st('odczytBolu',{cel:'ania',id:ID(1),wersja:2},piotr),409)
  assert.equal(await x.st('odczytBolu',{cel:'ania',id:ID(9),wersja:1},piotr),404)
  await ok('odczytBolu',{cel:'ania',id:ID(1),wersja:1},piotr)
  assert.ok((await ok('bol',{},x.ania)).zgloszenia[0].odczyt>0)
  assert.equal((await ok('noweBole',{},piotr)).nowe,0)
  assert.deepEqual((await ok('panelTrenera',{},piotr)).osoby[0].sygnaly[0],{rodzaj:'zgłoszony ból',waga:6,nowe:0,trwa:1,od:'2026-12-21'})
  // Zmiana zgłoszenia jest nowa. Przeczytana i zakończona nie zajmuje już miejsca na tablicy.
  await ok('zapiszBol',Z({wersja:1,stan:'ustąpił',koniec:DZIS}),x.ania)
  assert.equal((await ok('noweBole',{},piotr)).nowe,1)
  await ok('odczytBolu',{cel:'ania',id:ID(1),wersja:2},piotr)
  assert.ok(!(await ok('panelTrenera',{},piotr)).osoby.some(o=>o.sygnaly.some(v=>v.rodzaj==='zgłoszony ból')))
  assert.deepEqual((await ok('noweBole',{},piotr)).osoby.map(o=>[o.ile,o.trwa,o.od]),[[1,0,null]])
})

test('granice: bez pokazania, bez zakresu, po cofnięciu, u innego trenera i u innego zawodnika nie ma nic',async t=>{
  const x=await zBolem(t),{ok}=x.s
  await ok('zapiszBol',Z({dlaTrenera:false,opis:'PRYWATNE'}),x.ania)
  await ok('zapiszBol',Z({id:ID(2),miejsce:'Łydka',opis:'POKAZANE'}),x.ania)
  let piotr=await x.trener()
  const widzi=async s=>JSON.stringify([await ok('noweBole',{},s),await ok('panelTrenera',{},s),(await x.s.post('bol',{cel:'ania'},s)).j])
  assert.deepEqual((await ok('bol',{cel:'ania'},piotr)).zgloszenia.map(w=>w.miejsce),['Łydka'])
  assert.doesNotMatch(await widzi(piotr),/PRYWATNE|Kolano/)
  // Pokazanie później nie odsłania tego, co było przedtem tylko dla zawodniczki.
  await ok('zapiszBol',Z({wersja:1,opis:'Teraz pokazuję'}),x.ania)
  assert.doesNotMatch(await widzi(piotr),/PRYWATNE/)
  // Odznaczenie zabiera trenerowi całe zgłoszenie, a otwarta sesja dowiaduje się od razu.
  const otwarty=async()=>(await ok('kontekst',{},piotr)).rewizja
  let przed=await otwarty()
  await ok('zapiszBol',Z({id:ID(2),miejsce:'Łydka',opis:'POKAZANE',wersja:1,dlaTrenera:false}),x.ania)
  assert.notEqual(await otwarty(),przed,'otwarty ekran trenera traci ważność')
  await ok('zapiszBol',Z({id:ID(5),opis:'Do usunięcia'}),x.ania)
  przed=await otwarty()
  await ok('usunBol',{id:ID(5),wersja:1},x.ania)
  assert.notEqual(await otwarty(),przed,'usunięcie pokazanego zgłoszenia też')
  piotr=await x.trener()
  assert.doesNotMatch(await widzi(piotr),/POKAZANE|Łydka/)
  assert.equal(await x.st('odczytBolu',{cel:'ania',id:ID(2),wersja:2},piotr),404)
  for(const [kto,rola] of [['ela','zawodnik'],['tola','trener'],['ewa','wlasciciel']]){
    const s=await x.wejdz(kto,rola)
    for(const [typ,q] of [['bol',{cel:'ania'}],['odczytBolu',{cel:'ania',id:ID(1),wersja:2}]])assert.equal(await x.st(typ,q,s),403,kto+' '+typ)
  }
  for(const [typ,q] of [['zapiszBol',Z({id:ID(3)})],['usunBol',{id:ID(1),wersja:2}]])assert.equal(await x.st(typ,q,piotr),403,'trener nie pisze za zawodnika')
  assert.equal(await x.st('noweBole',{},x.ania),403)
  // Do bólu nie potrzeba zgody na plan.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.equal(await x.st('bol',{cel:'ania'},await x.trener()),200)
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  // Panel zdążył zapamiętać sygnał, więc cofnięcie musi go unieważnić, a nie tylko zamknąć ekran.
  assert.match(await widzi(await x.trener()),/zgłoszony ból/)
  // Samo cofnięcie zakresu „bol” zamyka wgląd. Plan i treningi działają dalej.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['bol']})
  piotr=await x.trener()
  assert.equal(await x.st('bol',{cel:'ania'},piotr),403)
  assert.doesNotMatch(await widzi(piotr),/ból|Teraz/)
  assert.equal(await x.st('treningi',{cel:'ania'},piotr),200)
  x.ania=await x.wejdz('ania')
  assert.equal((await ok('bol',{},x.ania)).trener,false)
  assert.equal(await x.st('zapiszBol',Z({id:ID(4)}),x.ania),409,'nie da się pokazać komuś, kto nie ma zakresu')
  await ok('zapiszBol',Z({id:ID(4),dlaTrenera:false}),x.ania)
  // Nowy okres zgody na treningi zaczyna od czystej karty.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi','bol'],tekst:'proba-zgody'})
  assert.deepEqual((await ok('bol',{cel:'ania'},await x.trener())).zgloszenia,[])
})

const ROZDZIAL=`

## Ból i dyskomfort

Zgadzam się, żeby BiegaMy One zapisywał moje zgłoszenia bólu i dyskomfortu.

- Co zapisujemy: dzień, miejsce, nasilenie, wpływ na trening i opis, które wpisujesz sam.
- Po cofnięciu usuwamy wszystkie zgłoszenia.
`
async function zTekstem(t,rozdzial){
  const dir=mkdtempSync(join(tmpdir(),'bol-'))
  cpSync(fileURLToPath(new URL('dokumenty/',import.meta.url)),dir,{recursive:true})
  if(rozdzial)appendFileSync(join(dir,'ZGODY-ZDROWIE.md'),ROZDZIAL)
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',dokumenty:()=>dokumenty(dir)}}),{s}=x
  x.g.powiazKonto(SYSTEM,{konto:'ania',dostawca:'test',podmiot:'sub-ania'})
  x.zeton=await s.zetonDla('sub-ania')
  if((await s.toz(x.zeton,{typ:'ja'})).regulamin===false)await s.toz(x.zeton,{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  x.ekran=async()=>(await s.toz(x.zeton,{typ:'zdrowie'})).kategorie
  return x
}

test('bez zatwierdzonego tekstu zgody zgłoszenia są zamknięte: nie ma ich na ekranie zgód, nie da się ich zapisać ani dać trenerowi',async t=>{
  const x=await zTekstem(t,false),ania=await x.wejdz('ania')
  assert.ok(!/^## Ból/m.test(readFileSync(new URL('dokumenty/ZGODY-ZDROWIE.md',import.meta.url),'utf8')),'niezatwierdzony tekst nie trafił do wydania')
  assert.ok(!(await x.ekran()).some(k=>k.kategoria==='bol'))
  assert.equal(await x.st('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['bol'],klucz:'b1'},ania),428)
  assert.equal(await x.st('zapiszBol',Z({dlaTrenera:false}),ania),428)
  assert.equal((await x.s.ok('kontekst',{},ania)).zdrowie.bol,false)
  assert.deepEqual((await x.s.ok('noweBole',{},await x.wejdz('piotr','trener'))).osoby,[])
})

test('z zatwierdzonym rozdziałem: osobna zgoda otwiera zapis, a jej cofnięcie usuwa wszystkie zgłoszenia i wygasza zakres trenera',async t=>{
  const x=await zTekstem(t,true),{s}=x
  assert.equal(await x.st('zapiszBol',Z({dlaTrenera:false}),await x.wejdz('ania')),428,'sam tekst nie wystarcza')
  const k=(await x.ekran()).find(v=>v.kategoria==='bol')
  assert.equal((await s.wejscie({typ:'udzielZdrowie',zeton:x.zeton,kategoria:'bol',wersja:k.wersja,klucz:'u1'})).s,200)
  let ania=await x.wejdz('ania')
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['bol'],klucz:'b1'},ania)
  ania=await x.wejdz('ania')
  await s.ok('zapiszBol',Z(),ania)
  assert.equal((await s.ok('noweBole',{},await x.wejdz('piotr','trener'))).nowe,1)
  assert.equal((await s.wejscie({typ:'cofnijZdrowie',zeton:x.zeton,kategoria:'bol',klucz:'c1'})).s,200)
  assert.equal(await x.st('bol',{cel:'ania'},await x.wejdz('piotr','trener')),403)
  ania=await x.wejdz('ania')
  assert.deepEqual((await s.ok('bol',{},ania)).zgloszenia,[])
  assert.equal(await x.st('zapiszBol',Z({dlaTrenera:false}),ania),428)
  const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
  assert.equal(db.prepare('SELECT count(*) n FROM zgloszenia_bolu').get().n,0)
  db.close()
})
