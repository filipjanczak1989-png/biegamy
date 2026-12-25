import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {genesis,SYSTEM,AKCJE} from './genesis/genesis.mjs'
import {zOne,wykonaj,plan,korektaNadmiaru,TEKST_ONE} from './genesis/migracja.mjs'
import {daneOne,straz} from './genesis/most-one.mjs'
import {autoryzacjaHeritage} from './genesis/most-heritage.mjs'
import {ZAKRESY_MIGRACJI as ZAKRESY,ROLE} from './genesis/zdarzenia.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'

// Regresja ustaleń z niezależnego audytu Astry Cloud.
const t0=Date.parse('2026-12-21T12:00:00Z')
const kod=k=>e=>e.kod===k
const nowa=()=>({...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
// Postać paczki sprzed poprawki: flaga One rozszerzona na sześć zakresów, bez rejestru decyzji.
function stara(){
  const p=nowa()
  p.decyzje=[]
  for(const r of p.rekordy)if(r.rodzaj==='zgoda')r.zakresy=[...ZAKRESY]
  return p
}
const widzi=(g,trener='demo',cel='b2',org='bm')=>ZAKRESY.filter(zakres=>g.moze({konto:trener,org,rola:'trener',akcja:'podopieczny.czytaj',cel,zakres}).ok)

test('G5 · decyzja zapada w ramach aktywnej roli, druga rola konta nie dokłada uprawnień',()=>{
  const g=genesis(':memory:',{zegar:()=>t0})
  wykonaj(g,nowa())
  assert.deepEqual(g.kontekst('demo').role.filter(r=>r.org==='bm').map(r=>r.rola),['trener','wlasciciel','zawodnik'])
  const m=(rola,akcja,reszta={})=>g.moze({konto:'demo',org:'bm',rola,akcja,...reszta})
  assert.equal(m(undefined,'wlasne.pisz').powod,'brak aktywnej roli')
  assert.equal(m('trener','wlasne.pisz').ok,false,'aktywny trener nie ma praw zawodnika')
  assert.equal(m('trener','wlasne.czytaj').ok,false)
  assert.equal(m('trener','zgoda.zarzadzaj').ok,false)
  assert.equal(m('wlasciciel','wlasne.pisz').ok,false)
  assert.equal(m('zawodnik','wlasne.pisz').ok,true)
  assert.equal(m('zawodnik','podopieczny.czytaj',{cel:'b2',zakres:'treningi'}).ok,false,'aktywny zawodnik nie ma praw trenera')
  assert.equal(m('wlasciciel','podopieczny.czytaj',{cel:'b2',zakres:'treningi'}).ok,false)
  assert.equal(m('trener','podopieczny.czytaj',{cel:'b2',zakres:'treningi'}).ok,true)
  assert.equal(m('trener','studio.klienci').ok,false)
  assert.equal(m('wlasciciel','studio.klienci').ok,true)
  assert.equal(m('pracownik','studio.klienci').powod,'brak roli','rola spoza członkostwa')
  assert.equal(m('operator','platforma.zarzadzaj').ok,false)
  // Każda akcja należy do zdolności dokładnie tych ról, które ją deklarują.
  for(const akcja of AKCJE)for(const rola of ROLE){
    const ma=g.zdolnosciRoli(rola).includes(akcja)
    if(!ma)assert.equal(m(rola,akcja,{cel:akcja.startsWith('podopieczny')?'b2':undefined,zakres:'plan'}).ok,false,rola+' '+akcja)
  }
  assert.deepEqual(g.zdolnosciRoli('__proto__'),[])
})

test('G5 · adapter Heritage i most One: sesja trenera nie dostaje praw zawodnika tego samego konta',()=>{
  const g=genesis(':memory:',{zegar:()=>t0})
  wykonaj(g,nowa())
  const sesje={t:{konto:'demo',org:'bm',rola:'trener'},z:{konto:'demo',org:'bm',rola:'zawodnik'},w:{konto:'demo',org:'bm',rola:'wlasciciel'},
    b:{konto:'demo',org:'bm'},k:{konto:'demo',org:'fit',rola:'zawodnik'}}
  const auth=autoryzacjaHeritage(g,{zegar:()=>t0,sesja:id=>sesje[id]&&{...sesje[id],rewizja:g.kontekst('demo').rewizja,wygasa:t0+1}})
  assert.equal(auth.aktywnosci('t'),null)
  assert.equal(auth.spolecznosc('t'),null)
  assert.equal(auth.aktywnosci('w'),null)
  assert.equal(auth.aktywnosci('b'),null,'sesja bez aktywnej roli')
  assert.equal(auth.aktywnosci('k'),null,'rola zawodnika w organizacji, w której konto jej nie ma')
  assert.deepEqual(auth.aktywnosci('z').prawa.length,5)
  const p=platforma(daneOne(g,dane),()=>t0),s=straz(g,p)
  const jakoZawodnik=s.otworz('demo','bm','zawodnik')
  assert.throws(()=>s.wykonaj(jakoZawodnik,'raportSerii',{cel:'b2'}),kod(403),'aktywny zawodnik nie czyta podopiecznych konta-trenera')
  const jakoTrener=s.otworz('demo','bm','trener')
  assert.ok(s.wykonaj(jakoTrener,'raportSerii',{cel:'b2'}))
  assert.throws(()=>s.wykonaj(jakoTrener,'wlasne'),kod(403),'aktywny trener nie czyta profilu zawodnika tego samego konta')
})

test('G6 · nadmiarowe zgody z wcześniejszej migracji są cofane nową wersją, historia zostaje',t=>{
  const dir=mkdtempSync(join(tmpdir(),'g6-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'g.sqlite')
  let czas=t0
  let g=genesis(plik,{zegar:()=>czas++})
  wykonaj(g,stara())
  assert.deepEqual(widzi(g),ZAKRESY,'stan sprzed poprawki: sześć zakresów')
  // Zawodnik sam potwierdził jeden zakres nowym tekstem. Tej decyzji korekta nie rusza.
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['zywienie']})
  g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['zywienie'],tekst:'zgoda-v2'})
  const p=platforma(daneOne(g,dane),()=>t0),s=straz(g,p)
  const trener=s.otworz('demo','bm','trener'),zawodnik=s.otworz('b2','bm','zawodnik')
  const przed=g.stan().nr,historiaPrzed=g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'})
  assert.deepEqual(plan(g,nowa()).podsumowanie.konflikty,3,'bez korekty aktualizacja zatrzymuje się na konflikcie')
  const w=wykonaj(g,nowa())
  assert.deepEqual(w.korekta,{rekordy:3,cofniete:11})
  assert.equal(w.konflikty,0)
  assert.deepEqual(widzi(g),['plan','treningi','zywienie'],'zostają zakresy udokumentowane i potwierdzony przez zawodnika')
  assert.deepEqual(widzi(g,'solo','s1','klub'),['plan','treningi'])
  const historia=g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'})
  for(const h of historiaPrzed)assert.ok(historia.some(x=>JSON.stringify(x)===JSON.stringify(h)),'żaden wcześniejszy wpis nie znika')
  assert.deepEqual(historia.filter(z=>z.zakres==='tetno').map(z=>[z.wersja,z.stan,z.tekst]),[[1,'udzielona',TEKST_ONE],[2,'cofnieta',TEKST_ONE]])
  assert.deepEqual(historia.filter(z=>z.zakres==='zywienie').map(z=>[z.wersja,z.stan]),[[1,'udzielona'],[2,'cofnieta'],[3,'udzielona']])
  assert.deepEqual(g.doPotwierdzenia('b2',{org:'bm'}),[],'zakresy z historią nie wracają jako niepotwierdzone')
  assert.ok(g.zdarzenia({od:przed,limit:5000}).some(z=>z.typ==='zgoda.cofnieta'&&z.autor==='system'&&z.dane.powod.startsWith('korekta migracji')))
  assert.equal(g.decyzjeMigracji(SYSTEM).filter(d=>d.decyzja==='korekta').length,3)
  // Stare sesje obu stron tracą ważność.
  for(const id of [trener,zawodnik])assert.throws(()=>s.wykonaj(id,id===trener?'pulpit':'wlasne'),kod(401))
  // Ponowienie migracji i samej korekty niczego nie zmienia.
  const stan=g.stan()
  assert.equal(wykonaj(g,nowa()).zdarzenia,0)
  assert.deepEqual(korektaNadmiaru(g,nowa()),{rekordy:0,cofniete:0})
  assert.deepEqual(g.stan(),stan)
  // Powrót do starej paczki nie przywraca zakresów.
  assert.throws(()=>wykonaj(g,stara()),kod(409))
  assert.deepEqual(widzi(g),['plan','treningi','zywienie'])
  // Restart i odtworzenie z dziennika.
  g.zamknij()
  g=genesis(plik,{zegar:()=>czas++})
  assert.deepEqual(g.stan(),stan)
  assert.ok(g.sprawdz().ok)
  g.odtworz()
  assert.deepEqual(widzi(g),['plan','treningi','zywienie'])
  // Zmiana aktywnej organizacji po korekcie: nowa sesja, zakresy bez zmian.
  const p2=platforma(daneOne(g,dane),()=>t0),s2=straz(g,p2)
  const id=s2.otworz('demo','bm','trener')
  assert.ok(s2.wykonaj(id,'raportSerii',{cel:'b2'}))
  assert.throws(()=>s2.otworz('demo','klub','trener'),kod(403))
  assert.deepEqual(widzi(g,'demo','s1','klub'),[])
  g.zamknij()
})

test('G6 · korekta niczego nie udziela i nie dotyka zgód spoza migracji',()=>{
  const g=genesis(':memory:',{zegar:()=>t0})
  wykonaj(g,nowa())
  const stan=g.stan()
  assert.deepEqual(korektaNadmiaru(g,nowa()),{rekordy:0,cofniete:0})
  assert.deepEqual(g.stan(),stan)
  assert.throws(()=>korektaNadmiaru(g,{...nowa(),syntetyczne:false}),kod(422))
  assert.throws(()=>g.skorygujZgode('demo',{org:'bm',zawodnik:'b2',odbiorca:'demo',zakres:'plan',tekst:TEKST_ONE,powod:'x'}),kod(403))
  g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['tetno'],tekst:'zgoda-v2'})
  assert.throws(()=>g.skorygujZgode(SYSTEM,{org:'bm',zawodnik:'b2',odbiorca:'demo',zakres:'tetno',tekst:TEKST_ONE,powod:'x'}),kod(409),
    'zgoda udzielona przez zawodnika nie podlega korekcie migracji')
  assert.throws(()=>g.skorygujZgode(SYSTEM,{org:'bm',zawodnik:'b2',odbiorca:'demo',zakres:'wizyty',tekst:TEKST_ONE,powod:'x'}),kod(409))
  assert.throws(()=>g.poprawMigracje(SYSTEM,{zrodlo:'one-dane',klucz:'brak',skrot:'0'.repeat(64),powod:'x'}),kod(409))
  assert.throws(()=>g.poprawMigracje('operator',{zrodlo:'one-dane',klucz:'zgoda/bm/b2/demo',skrot:'0'.repeat(64),powod:'x'}),kod(403))
})
