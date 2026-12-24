import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {ZDROWIE} from './genesis/zdarzenia.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'
import {daneOsobowe,sladyZdrowia,wyczyscZdrowie} from './convergence/dane-osobowe.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {BAZY,czytajRejestr,oczyscKopie,odbudujRejestr,odtworz,plikiW,przedStartem,spisKopii,sprawdzKopie,trzebaOczyscic,usunieciaZBazy,zapiszRejestr,zrobKopie} from './hosting/kopie.mjs'
import {glowa,odcisk} from './hosting/usuniecia.mjs'

// Cofnięta zgoda na dane o zdrowiu a kopie zapasowe. Kopia sprzed cofnięcia pamięta dane, na które nie ma już zgody, więc obowiązuje ją ta sama
// zasada co przy usuniętych kontach: dane znikają z zachowanych kopii, a odtworzona kopia ich nie przywraca.
const TEKST=dokumenty().zdrowie.kategorie,KLUCZ=Buffer.alloc(32,9),MIN=60000
const wDrzewie=k=>Buffer.concat(readdirSync(k,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>readFileSync(join(f.parentPath,f.name))))
const sql=(p,...z)=>{const db=new DatabaseSync(p);try{for(const q of z)db.exec(q)}finally{db.close()}}
const wersja=p=>{const db=new DatabaseSync(p,{readOnly:true});try{return db.prepare('PRAGMA user_version').get().user_version}finally{db.close()}}
const stan=(p,konto='ania')=>{const g=genesis(p.genesis);try{return ZDROWIE.map(k=>g.zdrowie(konto)[k].stan+'/'+g.cofnieciaZdrowia(konto,k))}finally{g.zamknij()}}
const slady=(p,konto='ania')=>ZDROWIE.filter(k=>sladyZdrowia(p,konto,k).length)
async function osoby(t){
  const x=await swiat(t,{teraz:utc('2026-12-23T17:00:00Z'),srodowisko:{dokumenty:dokumenty()}}),{s}=x,cel=mkdtempSync(join(tmpdir(),'zdrowie-'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  const pliki={genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}
  for(const k of ['ania','ela'])x.g.powiazKonto(SYSTEM,{konto:k,dostawca:'test',podmiot:'sub-'+k})
  Object.assign(x,{cel,pliki,ile:0,
    udziel:(kto,...lista)=>{for(const kategoria of lista)x.g.udzielZdrowie(kto,{kategoria,wersja:TEKST[kategoria].wersja})},
    // Osoba cofa zgodę na działającym serwerze, a gospodarz od razu dopisuje to do rejestru.
    cofnij:async(kto,kategoria)=>{
      const r=await s.wejscie({typ:'cofnijZdrowie',zeton:await s.zetonDla('sub-'+kto),kategoria})
      assert.deepEqual([r.s,r.j],[200,{gotowe:true}])
      x.rejestr()
    },
    rejestr:()=>zapiszRejestr(cel,[...x.g.usuniecia(SYSTEM),...x.g.cofnieciaDoRejestru(SYSTEM)],{klucz:KLUCZ}),
    kopia:()=>{x.czas(Date.now()+MIN);return zrobKopie({pliki,cel,klucz:KLUCZ}).katalog},
    daleka:(k,nazwa)=>{const d=join(cel,'daleko',nazwa);mkdirSync(join(cel,'daleko'),{recursive:true});cpSync(k,d,{recursive:true});return d},
    oczysc:()=>oczyscKopie({cel,rejestr:czytajRejestr(cel,{klucz:KLUCZ}),klucz:KLUCZ}),
    czeka:()=>trzebaOczyscic({cel,rejestr:czytajRejestr(cel,{klucz:KLUCZ}),klucz:KLUCZ}),
    // Nowe miejsce na bazy, tak jak po utracie serwera.
    odtworz:(kopia,nazwa,o={})=>{
      const rejestr=czytajRejestr(cel,{klucz:KLUCZ}),dokad=join(cel,nazwa)
      return {...odtworz({kopia,cel:dokad,rejestr,dowod:glowa(rejestr),klucz:KLUCZ,...o}),katalog:dokad,pliki:plikiW(dokad)}
    },
    zapisz:async(kto,slowo)=>{
      const id=await x.wejdz(kto),klucz=(++x.ile+'').repeat(32).slice(0,32)
      await s.ok('kuchnia',{title:'PRODUKT-'+slowo,kcal:100,bialko:10,tluszcz:5,wegle:20,data:'2026-12-23',wersja:(await s.ok('kuchnia',{},id)).wersja},id)
      await s.ok('posilek',{data:'2026-12-23',pora:1,kcal:700,klucz},id)
    }})
  x.rejestr()
  return x
}

test('cofnięcie zgody czyści zachowane kopie z jednego rodzaju danych, a kopia spoza zasięgu dostaje je przy odtworzeniu',async t=>{
  const x=await osoby(t),{s,cel,pliki}=x
  x.udziel('ania','tetno','odczucia','zywienie')
  x.udziel('ela','zywienie')
  await x.zapisz('ania','ani')
  await x.zapisz('ela','eli')
  await x.bieg('ania',await x.wejdz('ania'),utc('2026-12-23T07:00:00Z'))
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'good',comment:'NOTATKA-ani',dlaTrenera:true},await x.wejdz('ania'))
  const k1=x.kopia(),daleka=x.daleka(k1,'stara')
  x.kopia()
  // Bazy odłożone po wycofanej aktualizacji to też kopia, tylko bez manifestu.
  const odlozone=join(cel,'odlozone-20261223T170000000Z')
  mkdirSync(odlozone)
  for(const n of BAZY)cpSync(plikiW(k1)[n],plikiW(odlozone)[n])
  assert.deepEqual([slady(pliki),x.czeka(),x.oczysc()],[['tetno','odczucia','zywienie'],false,{oczyszczone:0,bez:2,bledy:[]}])
  await x.cofnij('ania','zywienie')
  assert.deepEqual([slady(pliki),x.czeka()],[['tetno','odczucia'],true])
  const wpis=JSON.parse(readFileSync(join(cel,'usuniecia.json'),'utf8')).usuniecia
  assert.deepEqual(wpis,[{odcisk:odcisk('ania/zywienie/1',KLUCZ),dzien:'2026-12-23'}],'rejestr nie mówi, kto i czego dotyczyło')
  assert.deepEqual(x.oczysc(),{oczyszczone:3,bez:0,bledy:[]})
  assert.deepEqual([slady(plikiW(odlozone)),slady(plikiW(odlozone),'ela'),wDrzewie(odlozone).includes('PRODUKT-ani')],[['tetno','odczucia'],['zywienie'],false])
  for(const k of spisKopii(cel)){
    assert.ok(sprawdzKopie(k.katalog,{klucz:KLUCZ}).ok)
    const b=wDrzewie(k.katalog)
    assert.deepEqual([b.includes('PRODUKT-ani'),b.includes('PRODUKT-eli'),b.includes('NOTATKA-ani')],[false,true,true],k.nazwa)
    assert.deepEqual([slady(plikiW(k.katalog)),slady(plikiW(k.katalog),'ela')],[['tetno','odczucia'],['zywienie']])
  }
  assert.deepEqual([x.czeka(),x.oczysc()],[false,{oczyszczone:0,bez:2,bledy:[]}],'powtórka niczego nie zmienia')
  // Kopia z drugiej lokalizacji nadal ma te dane. Odtworzenie je zabiera i pamięta, że zgody już nie ma.
  assert.ok(wDrzewie(daleka).includes('PRODUKT-ani'))
  const o=x.odtworz(daleka,'nowy')
  assert.deepEqual([o.ponowioneUsuniecia,slady(o.pliki),slady(o.pliki,'ela')],[1,['tetno','odczucia'],['zywienie']])
  assert.ok(!wDrzewie(o.katalog).includes('PRODUKT-ani'))
  assert.deepEqual([stan(o.pliki),stan(o.pliki,'ela')],[['udzielona/0','udzielona/0','cofnieta/1','brak/0','brak/0'],['brak/0','brak/0','udzielona/0','brak/0','brak/0']])
  const g=genesis(o.pliki.genesis)
  assert.ok(g.sprawdz().ok)
  g.odtworz()
  assert.deepEqual(g.zdrowieDoWyczyszczenia(SYSTEM,{mapa:5}),[])
  g.zamknij()
  assert.equal(przedStartem({katalog:o.katalog,kopie:cel,klucz:KLUCZ}),0,'serwer nie ma już nic do nadrobienia')
})

test('kopia zna swoje cofnięcia po kolei: danych zebranych po nowej zgodzie nie rusza nikt',async t=>{
  const x=await osoby(t)
  x.udziel('ania','zywienie')
  await x.zapisz('ania','pierwszy')
  const przed=x.daleka(x.kopia(),'przed')
  await x.cofnij('ania','zywienie')
  x.udziel('ania','zywienie')
  await x.zapisz('ania','drugi')
  const srodek=x.daleka(x.kopia(),'srodek')
  assert.deepEqual([x.oczysc(),x.czeka()],[{oczyszczone:1,bez:1,bledy:[]},false],'kopia po nowej zgodzie zostaje nietknięta')
  assert.equal(przedStartem({katalog:x.s.katalog,kopie:x.cel,klucz:KLUCZ}),0)
  const b=x.odtworz(srodek,'b')
  assert.deepEqual([b.ponowioneUsuniecia,wDrzewie(b.katalog).includes('PRODUKT-drugi'),stan(b.pliki)[2]],[0,true,'udzielona/1'])
  await x.cofnij('ania','zywienie')
  assert.deepEqual(x.oczysc(),{oczyszczone:1,bez:1,bledy:[]})
  for(const [k,ile] of [[przed,2],[srodek,1]]){
    const o=x.odtworz(k,'po-'+ile)
    assert.deepEqual([o.ponowioneUsuniecia>0,slady(o.pliki),stan(o.pliki)[2]],[true,[],'cofnieta/2'])
    assert.ok(!/PRODUKT-(pierwszy|drugi)/.test(wDrzewie(o.katalog).toString('latin1')))
  }
})

test('kopia z wydania sprzed zgód: dane znikają, budowa bazy zostaje, a wpis o cofnięciu powstaje dopiero przed startem serwera',async t=>{
  const x=await osoby(t),{cel,pliki}=x
  x.udziel('ania','zywienie')
  for(const k of ['ania','ela'])x.udziel(k,'tetno')
  await x.zapisz('ania','ani')
  const stara=x.kopia()
  // Tak wygląda kopia zrobiona przez RC3: bez dwóch tabel i bez żadnej zgody w dzienniku.
  const budowa=['DROP TABLE g_zdrowie','DROP TABLE g_zdrowie_cofniecia',"DELETE FROM g_tresci WHERE nr IN (SELECT nr FROM g_zdarzenia WHERE typ LIKE 'zdrowie.%')"]
  await x.s.stop()
  const g=genesis(join(cel,'wzor.sqlite'),{zegar:()=>1})
  for(const id of ['ania','ela'])g.utworzKonto(SYSTEM,{id,nazwa:id})
  g.zamknij()
  sql(join(cel,'wzor.sqlite'),...budowa,'PRAGMA user_version=7')
  const stare=join(cel,'stare-bazy')
  mkdirSync(stare)
  for(const n of BAZY)cpSync(n==='genesis'?join(cel,'wzor.sqlite'):pliki[n],plikiW(stare)[n])
  rmSync(stara,{recursive:true})
  const k=zrobKopie({pliki:plikiW(stare),cel,klucz:KLUCZ}).katalog,daleka=x.daleka(k,'sprzed-zgod')
  assert.deepEqual([wersja(plikiW(k).genesis),slady(plikiW(k)),x.czeka()],[7,['zywienie'],false],'bez cofnięcia kopii nikt nie rusza')
  zapiszRejestr(cel,[{konto:'ania/zywienie/1',czas:Date.now()},{konto:'ela/tetno/1',czas:Date.now()}],{klucz:KLUCZ})
  assert.equal(x.czeka(),true)
  assert.deepEqual(x.oczysc(),{oczyszczone:1,bez:0,bledy:[]})
  const [po]=spisKopii(cel)
  assert.deepEqual([wersja(plikiW(po.katalog).genesis),slady(plikiW(po.katalog)),x.czeka(),x.oczysc().bez],[7,[],false,1],'raz wyczyszczona nie wraca do kolejki, choć nie ma gdzie tego zapisać')
  const o=x.odtworz(daleka,'nowy')
  assert.deepEqual([o.ponowioneUsuniecia,wersja(o.pliki.genesis),slady(o.pliki)],[1,7,[]])
  // Dawne wydanie mogło w międzyczasie zebrać dane bez pytania. Nowe zaczyna od rejestru.
  sql(o.pliki.klub,"INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc) VALUES('bm','ania','posilek','2026-12-23','zawodnik','x',10700)")
  assert.equal(przedStartem({katalog:o.katalog,kopie:cel,klucz:KLUCZ}),2)
  assert.deepEqual([wersja(o.pliki.genesis),slady(o.pliki),stan(o.pliki),stan(o.pliki,'ela')],[8,[],['brak/0','brak/0','cofnieta/1','brak/0','brak/0'],['cofnieta/1','brak/0','brak/0','brak/0','brak/0']])
  assert.equal(przedStartem({katalog:o.katalog,kopie:cel,klucz:KLUCZ}),0)
})

test('bazy podmienione ręcznie, kopia z połowy usuwania i konto usunięte po cofnięciu zgody',async t=>{
  const x=await osoby(t),{cel,pliki,s}=x
  for(const k of ['ania','ela'])x.udziel(k,'zywienie')
  await x.zapisz('ania','ani')
  await x.zapisz('ela','eli')
  const przed=x.daleka(x.kopia(),'przed')
  // Kopia trafia dokładnie między wpis o cofnięciu a usunięcie danych.
  x.g.cofnijZdrowie('ania',{kategoria:'zywienie'})
  const polowa=x.kopia()
  assert.deepEqual([slady(plikiW(polowa)),x.czeka()],[['zywienie'],true],'kopia sama wie, że nie skończyła')
  await s.ok('kontekst',{},await x.wejdz('ela'))
  x.rejestr()
  x.g.usunKonto('ela',{konto:'ela',powod:'decyzja-uzytkownika'})
  x.rejestr()
  assert.equal(czytajRejestr(cel,{klucz:KLUCZ}).length,2)
  assert.deepEqual([x.oczysc().bledy,x.czeka()],[[],false])
  for(const k of spisKopii(cel))assert.ok(!/PRODUKT/.test(wDrzewie(k.katalog).toString('latin1')),k.nazwa)
  await s.stop()
  // Ktoś wgrał starą kopię w miejsce baz, z pominięciem odtwarzania.
  for(const n of BAZY)cpSync(join(przed,n+'.sqlite'),pliki[n])
  assert.deepEqual(slady(pliki),['zywienie'])
  assert.equal(przedStartem({katalog:s.katalog,kopie:cel,klucz:KLUCZ}),2)
  assert.deepEqual([slady(pliki),stan(pliki)[2]],[[],'cofnieta/1'])
  assert.ok(!/PRODUKT/.test(wDrzewie(s.katalog).toString('latin1')))
  // Rejestr zaginął. Bazy pamiętają jedno i drugie.
  assert.deepEqual(usunieciaZBazy(pliki.genesis).map(u=>u.konto).sort(),['ania/zywienie/1','ela'])
  rmSync(join(cel,'usuniecia.json'))
  odbudujRejestr({katalog:s.katalog,kopie:cel,klucz:KLUCZ,oswiadczenie:'Bazy pochodzą wprost z tego serwera.'})
  assert.deepEqual(czytajRejestr(cel,{klucz:KLUCZ}).map(u=>u.odcisk).sort(),['ania/zywienie/1','ela'].map(u=>odcisk(u,KLUCZ)).sort())
})

test('rejestr niedostępny: dane i tak znikają, ale cofnięcie nie udaje skończonego i czeka na ponowienie',async t=>{
  const x=await osoby(t),{pliki,cel,g}=x
  x.udziel('ania','zywienie')
  await x.zapisz('ania','ani')
  const stara=x.daleka(x.kopia(),'stara'),uwagi=[],usluga=zarejestruj=>daneOsobowe(g,{pliki,zarejestruj,zglos:u=>uwagi.push(u)})
  g.cofnijZdrowie('ania',{kategoria:'zywienie'})
  const bez=usluga(()=>{throw Error('dysk pełny')})
  assert.equal(bez.dokoncz(()=>{}),0)
  assert.deepEqual([slady(pliki),bez.zalegle(),bez.gotoweZdrowie('ania','zywienie'),uwagi],[[],1,false,['Czyszczenie danych wstrzymane: dysk pełny']])
  assert.throws(()=>x.udziel('ania','zywienie'),e=>e.kod===409,'nowa zgoda dopiero po zapisie w rejestrze')
  const z=usluga(x.rejestr)
  assert.deepEqual([z.dokoncz(()=>{}),z.zalegle(),czytajRejestr(cel,{klucz:KLUCZ}).map(u=>u.odcisk)],[1,0,[odcisk('ania/zywienie/1',KLUCZ)]])
  assert.deepEqual(slady(x.odtworz(stara,'nowy').pliki),[],'dopiero ten wpis pilnuje starej kopii')
})

test('usunięcie jednego rodzaju danych jest całe albo żadne i nie dotyka baz, których mapa nie zna',async t=>{
  const x=await osoby(t),{pliki}=x
  x.udziel('ania','zywienie')
  await x.zapisz('ania','ani')
  assert.throws(()=>wyczyscZdrowie(pliki,'ania','plan'),e=>e.kod===400)
  assert.throws(()=>wyczyscZdrowie(pliki,'ania/x','zywienie'),e=>e.kod===400)
  sql(pliki.klub,"CREATE TRIGGER stop BEFORE DELETE ON prywatna_kuchnia BEGIN SELECT RAISE(ABORT,'stop'); END")
  const przed=wDrzewie(x.s.katalog).toString('latin1').split('PRODUKT-ani').length
  assert.throws(()=>wyczyscZdrowie(pliki,'ania','zywienie'),/stop/)
  assert.deepEqual([sladyZdrowia(pliki,'ania','zywienie').length,wDrzewie(x.s.katalog).toString('latin1').split('PRODUKT-ani').length],[2,przed],'posiłki nie znikają bez kuchni')
  sql(pliki.klub,'DROP TRIGGER stop')
  assert.equal(wyczyscZdrowie(pliki,'ania','zywienie').wiersze,2)
  assert.equal(wyczyscZdrowie(pliki,'ania','zywienie').wiersze,0)
})
