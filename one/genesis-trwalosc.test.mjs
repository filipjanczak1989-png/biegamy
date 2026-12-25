import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,readFileSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {BAZA_V4} from './genesis/baza-v4.mjs'
import {zOne,wykonaj} from './genesis/migracja.mjs'
import {dane} from './dane.mjs'

const t0=Date.parse('2026-12-21T12:00:00Z')
const kod=k=>e=>e.kod===k
function katalog(t){
  const d=mkdtempSync(join(tmpdir(),'genesis-'))
  t.after(()=>rmSync(d,{recursive:true,force:true}))
  return join(d,'genesis.sqlite')
}
const paczka=()=>({...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
function zasiej(plik,opcje){
  let czas=t0
  const g=genesis(plik,{zegar:()=>czas++,...opcje})
  return g
}

test('restart: stan, rewizje, historia i łańcuch są identyczne po zamknięciu i ponownym otwarciu',t=>{
  const plik=katalog(t)
  let g=zasiej(plik)
  wykonaj(g,paczka())
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']},'cofniecie-1')
  const przed={migawka:g.migawka(),stan:g.stan(),zgody:g.zgody('b2',{org:'bm',zawodnik:'b2'}),kontekst:g.kontekst('demo')}
  g.zamknij()
  for(let i=0;i<3;i++){
    g=genesis(plik,{zegar:()=>t0+100000+i})
    assert.deepEqual({migawka:g.migawka(),stan:g.stan(),zgody:g.zgody('b2',{org:'bm',zawodnik:'b2'}),kontekst:g.kontekst('demo')},przed)
    assert.deepEqual(g.sprawdz(),{ok:true,nr:przed.stan.nr,skrot:przed.stan.skrot})
    assert.deepEqual(g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']},'cofniecie-1'),{powtorzenie:true,zdarzenia:0},
      'klucz ponowienia działa także po restarcie')
    assert.equal(wykonaj(g,paczka()).zdarzenia,0)
    g.zamknij()
  }
})

test('przerwanie w dowolnym punkcie operacji nie zostawia częściowego zapisu',t=>{
  const plik=katalog(t)
  let awaria=null
  const g=zasiej(plik,{punkt:nazwa=>{if(nazwa===awaria)throw Error('przerwanie '+nazwa)}})
  wykonaj(g,paczka())
  const przed=[g.migawka(),g.stan()]
  const proby=[
    ['zgoda.cofnieta',()=>g.rozlaczZTrenerem('demo',{org:'bm',zawodnik:'b2',trener:'demo',powod:'test'})],
    ['relacja.zakonczona',()=>g.rozlaczZTrenerem('demo',{org:'bm',zawodnik:'b2',trener:'demo',powod:'test'})],
    ['czlonkostwo.odebrane',()=>g.odbierzRole('demo',{org:'bm',konto:'b2',rola:'zawodnik',powod:'test'})],
    ['przed-commit',()=>g.odbierzRole('demo',{org:'bm',konto:'b2',rola:'zawodnik',powod:'test'})],
    ['czlonkostwo.nadane',()=>g.utworzOrganizacje(SYSTEM,{id:'nowa',nazwa:'Nowa',wlasciciel:'b2'})],
    ['przed-commit',()=>g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan'],tekst:'zgoda-v2'},'k-awaria')]
  ]
  for(const [punkt,fn] of proby){
    awaria=punkt
    assert.throws(fn,/przerwanie/)
    awaria=null
    assert.deepEqual([g.migawka(),g.stan()],przed,punkt)
    assert.ok(g.sprawdz().ok)
  }
  assert.throws(()=>g.organizacja('nowa'),kod(404))
  assert.deepEqual(g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan'],tekst:'zgoda-v2'},'k-awaria'),{powtorzenie:false,zdarzenia:1},
    'klucz z wycofanej operacji nie jest zajęty')
  g.zamknij()
  const h=genesis(plik)
  assert.ok(h.sprawdz().ok)
  h.odtworz()
  h.zamknij()
})

test('zabicie procesu w trakcie serii zapisów: po otwarciu łańcuch jest spójny i odtwarzalny',async t=>{
  const plik=katalog(t)
  const skrypt=join(plik,'..','pisarz.mjs')
  writeFileSync(skrypt,`import {genesis,SYSTEM} from ${JSON.stringify(new URL('./genesis/genesis.mjs',import.meta.url).href)}
const g=genesis(process.argv[2])
const proba=fn=>{try{fn()}catch(e){if(![404,409].includes(e.kod))throw e}}
const q={org:'o',odbiorca:'t',zakresy:['plan','treningi','tetno']}
proba(()=>g.razem(SYSTEM,()=>{
  for(const id of ['w','z','t'])g.utworzKonto(SYSTEM,{id,nazwa:id.toUpperCase()})
  g.utworzOrganizacje(SYSTEM,{id:'o',nazwa:'O',wlasciciel:'w'})
  g.nadajRole('w',{org:'o',konto:'z',rola:'zawodnik'})
  g.nadajRole('w',{org:'o',konto:'t',rola:'trener'})
  g.polaczZTrenerem('w',{org:'o',zawodnik:'z',trener:'t'})
}))
process.stdout.write('start\\n')
for(;;){
  proba(()=>g.udzielZgody('z',{...q,tekst:'zgoda-v1'}))
  proba(()=>g.cofnijZgody('z',q))
  process.stdout.write('.')
}`)
  let poprzedni=0
  for(let runda=0;runda<3;runda++){
    const p=spawn(process.execPath,['--no-warnings',skrypt,plik],{stdio:['ignore','pipe','inherit']})
    const koniec=once(p,'exit')
    // Najpierw kilka pełnych obrotów, potem jeszcze chwila, żeby śmierć wypadła w dowolnym miejscu zapisu.
    let postep=''
    const rusza=new Promise(ok=>p.stdout.on('data',d=>{postep+=d;if(postep.split('.').length>4)ok()}))
    await Promise.race([rusza,koniec.then(()=>assert.fail('pisarz zakończył się przed startem'))])
    await new Promise(r=>setTimeout(r,120+runda*60))
    p.kill('SIGKILL')
    await koniec
    const g=genesis(plik)
    const w=g.sprawdz()
    assert.ok(w.ok,JSON.stringify(w))
    assert.ok(w.nr>poprzedni+6,'każda runda dopisała zdarzenia')
    poprzedni=w.nr
    const zgody=g.zgody(SYSTEM,{org:'o',zawodnik:'z'})
    assert.equal(zgody.length%3,0,'trzy zakresy zapisują się razem albo wcale')
    const szczyt=Math.max(...zgody.map(z=>z.wersja))
    const ostatnie=zgody.filter(z=>z.wersja===szczyt)
    assert.equal(ostatnie.length,3)
    assert.equal(new Set(ostatnie.map(z=>z.stan)).size,1)
    g.odtworz()
    g.zamknij()
  }
})

test('manipulacja bazą poza Genesis jest wykrywana przez łańcuch i odtworzenie projekcji',t=>{
  const plik=katalog(t)
  const g=zasiej(plik)
  wykonaj(g,paczka())
  g.zamknij()
  const zmiany=[
    ["UPDATE g_zdarzenia SET dane=replace(dane,'zawodnik','wlasciciel') WHERE nr=(SELECT min(nr) FROM g_zdarzenia WHERE typ='czlonkostwo.nadane' AND dane LIKE '%zawodnik%')",'lancuch'],
    ["DELETE FROM g_zdarzenia WHERE nr=5",'lancuch'],
    ["UPDATE g_zdarzenia SET autor='b2' WHERE nr=7",'lancuch'],
    ["UPDATE g_zgody SET stan='cofnieta' WHERE zakres='treningi'",'projekcja'],
    ["DELETE FROM g_zgody WHERE zakres='plan'",'projekcja'],
    ["UPDATE g_relacje SET stan='zakonczona' WHERE zawodnik='b2'",'projekcja'],
    ["INSERT INTO g_czlonkostwa VALUES('bm','b2','wlasciciel','aktywne',1,0)",'projekcja'],
    ["UPDATE g_konta SET rewizja=0 WHERE id='demo'",'projekcja']
  ]
  for(const [nr,[sql,gdzie]] of zmiany.entries()){
    const kopia=plik+'.'+nr
    copyFileSync(plik,kopia)
    const db=new DatabaseSync(kopia)
    assert.ok(db.prepare(sql).run().changes>0,sql)
    db.close()
    const h=genesis(kopia)
    if(gdzie==='lancuch')assert.equal(h.sprawdz().ok,false,sql)
    else{
      if(sql.includes('g_relacje'))assert.equal(h.moze({konto:'demo',rola:'trener',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false,
        'zgoda bez aktywnej relacji nie daje dostępu')
      assert.equal(h.sprawdz().ok,true)
      assert.throws(()=>h.odtworz(),kod(500),sql)
      assert.throws(()=>h.odtworz(),kod(500),'nieudane odtworzenie niczego nie naprawia po cichu')
    }
    h.zamknij()
  }
  const czysta=genesis(plik)
  assert.ok(czysta.sprawdz().ok)
  czysta.odtworz()
  czysta.zamknij()
})

test('obca lub nowsza baza nie jest otwierana ani modyfikowana',t=>{
  const plik=katalog(t)
  const obca=new DatabaseSync(plik)
  obca.exec('CREATE TABLE cos(x INTEGER); INSERT INTO cos VALUES(1)')
  obca.close()
  assert.throws(()=>genesis(plik),kod(503))
  const po=new DatabaseSync(plik)
  assert.deepEqual(po.prepare('SELECT name FROM sqlite_master').all().map(x=>x.name),['cos'])
  po.exec('DROP TABLE cos')
  po.close()
  rmSync(plik)
  genesis(plik).zamknij()
  const nowsza=new DatabaseSync(plik)
  nowsza.exec('PRAGMA user_version=9')
  nowsza.close()
  assert.throws(()=>genesis(plik),kod(503))
})

test('bazy zapisane starszym kodem są podnoszone do wersji 8: dziennik nietknięty, nikt nie dostaje dostępu',t=>{
  for(const [wersja,usun] of [[1,['g_decyzje','g_zaproszenia','g_powiazania','g_dopuszczenia']],[2,['g_zaproszenia','g_powiazania','g_dopuszczenia']],[3,['g_dopuszczenia']],[4,[]]]){
    const plik=katalog(t),db=new DatabaseSync(plik)
    for(const sql of BAZA_V4)db.exec(sql)
    db.exec(usun.map(n=>'DROP TABLE '+n+';').join('')+' PRAGMA user_version='+wersja)
    const przed=db.prepare('SELECT * FROM g_zdarzenia ORDER BY nr').all()
    db.close()
    const h=genesis(plik,{zegar:()=>t0+86400000})
    assert.deepEqual(h.stan(),{nr:przed.length,skrot:przed.at(-1).skrot})
    assert.ok(h.sprawdz().ok,'dziennik w schemacie 1 nadal się zgadza')
    assert.equal(h.kontekst('ola').nazwa,'Ola Zmieniona')
    assert.equal(h.zdarzenia({podmiot:'ola'}).find(z=>z.typ==='zgoda.cofnieta').dane.powod,'powód wpisany przez Olę')
    assert.equal(h.decyzjeMigracji(SYSTEM).length,wersja>=2?1:0)
    if(wersja<4)assert.deepEqual(h.dopuszczenia(SYSTEM,'studio'),[],'podniesienie wersji nikogo nie dopuszcza')
    if(wersja===4){
      h.odtworz()
      assert.equal(h.kontoPodmiotu('test','sub-ola'),'ola')
    }
    // Klucz użyty przed podniesieniem wersji nadal rozpoznaje to samo i inne żądanie.
    assert.equal(h.zmienKonto('ola',{id:'ola',nazwa:'Ola Zmieniona'},'n-1').powtorzenie,true)
    assert.throws(()=>h.zmienKonto('ola',{id:'ola',nazwa:'Inna'},'n-1'),kod(409))
    // Treść starych wpisów jest częścią łańcucha, więc takiego konta nie da się usunąć po cichu tylko w połowie.
    assert.deepEqual(h.przeszkodyUsuniecia('ola',{konto:'ola'}).map(x=>x.powod),['Konto z laboratorium sprzed schematu 2'])
    assert.throws(()=>h.usunKonto('ola',{konto:'ola',powod:'decyzja-uzytkownika'}),kod(409))
    h.utworzKonto(SYSTEM,{id:'ela',nazwa:'Ela'})
    h.zapros('ewa',{org:'studio',konto:'ela',rola:'zawodnik'})
    h.powiazKonto(SYSTEM,{konto:'ela',dostawca:'test',podmiot:'p-ela'})
    assert.ok(h.zdarzenia({podmiot:'ela'}).every(z=>z.schemat===2))
    h.usunKonto('ela',{konto:'ela',powod:'decyzja-uzytkownika'})
    assert.ok(h.sprawdz().ok)
    if(wersja===4)h.odtworz()
    h.zamknij()
    const v=new DatabaseSync(plik)
    assert.equal(v.prepare('PRAGMA user_version').get().user_version,8)
    assert.deepEqual(v.prepare('SELECT * FROM g_zdarzenia WHERE nr<=? ORDER BY nr').all(przed.length),przed,'stare wpisy bez zmian co do bajtu')
    v.close()
  }
})

// Wersja 5 to baza sprzed zaproszeń do Bety, 6 sprzed przyjmowania regulaminu, a 7 sprzed zgód na dane o zdrowiu: te same, tylko bez kilku tabel.
const ZDROWIE='DROP TABLE g_zdrowie; DROP TABLE g_zdrowie_cofniecia'
for(const [wersja,bez] of [[5,'DROP TABLE g_wstepy; DROP TABLE g_dokumenty; '+ZDROWIE],[6,'DROP TABLE g_dokumenty; '+ZDROWIE],[7,ZDROWIE]])test('baza w wersji '+wersja+' dostaje puste nowe tabele, a konta, usunięcia i dziennik zostają bez zmian',t=>{
  const plik=katalog(t),g=zasiej(plik)
  g.utworzKonto(SYSTEM,{id:'znika',nazwa:'Znika'})
  g.usunKonto(SYSTEM,{konto:'znika',powod:'decyzja-operatora'})
  g.zamknij()
  const db=new DatabaseSync(plik)
  db.exec(bez+'; PRAGMA user_version='+wersja)
  const tabele=['g_zdarzenia','g_tresci','g_konta','g_usuniecia','g_moderatorzy','g_zgody'],odczyt=()=>tabele.map(n=>db.prepare('SELECT * FROM '+n+' ORDER BY 1,2').all()),przed=odczyt()
  const h=genesis(plik,{zegar:()=>t0+86400000})
  assert.deepEqual(odczyt(),przed)
  assert.deepEqual([h.wstepy(SYSTEM).czekaja,h.przyjety('b2','regulamin'),Object.values(h.zdrowie('b2')).map(z=>z.stan)],[0,null,['brak','brak','brak','brak','brak']])
  h.odtworz()
  assert.ok(h.sprawdz().ok)
  h.zamknij()
  db.close()
})

test('dwa otwarte uchwyty tej samej bazy nie rozwidlają dziennika',t=>{
  const plik=katalog(t)
  const a=zasiej(plik)
  wykonaj(a,paczka())
  const b=genesis(plik,{zegar:()=>t0+900000})
  b.zmienKonto('b2',{id:'b2',nazwa:'Z drugiego uchwytu'})
  assert.equal(a.kontekst('b2').nazwa,'Z drugiego uchwytu')
  let czas=t0+600000
  const c=genesis(plik,{zegar:()=>czas++})
  assert.throws(()=>c.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']}),kod(409))
  czas=t0+900000
  c.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']})
  b.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan'],tekst:'zgoda-v2'})
  assert.throws(()=>a.zmienKonto('b2',{id:'b2',nazwa:'Stary zegar'}),kod(409),'cofnięty zegar nie dopisuje do dziennika')
  for(const g of [a,b,c]){
    assert.ok(g.sprawdz().ok)
    assert.equal(g.stan().nr,c.stan().nr)
  }
  assert.deepEqual(c.zgody('b2',{org:'bm',zawodnik:'b2'}).filter(z=>z.zakres==='plan').map(z=>z.stan),['udzielona','cofnieta','udzielona'])
  c.odtworz()
  for(const g of [a,b,c])g.zamknij()
})

test('odczyt ról jednego konta nie czyta członkostw wszystkich ludzi na serwerze, także w bazie założonej przez starsze wydanie',t=>{
  const nowa=katalog(t),stara=katalog(t),db4=new DatabaseSync(stara)
  for(const q of BAZA_V4)db4.exec(q)
  db4.close()
  for(const plik of [nowa,stara]){
    genesis(plik).zamknij()
    const db=new DatabaseSync(plik,{readOnly:true})
    try{assert.match(db.prepare("EXPLAIN QUERY PLAN SELECT org,rola FROM g_czlonkostwa WHERE konto='a' AND stan='aktywne' ORDER BY org,rola").all().map(r=>r.detail).join(),/SEARCH g_czlonkostwa USING INDEX g_czlonkostwa_konta/)}finally{db.close()}
  }
})
