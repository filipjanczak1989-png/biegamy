// NEVER REGRESS IV (Astra I, IV-SHARED) i RC XXIV (Wicedyrektor, XXIV-01): druga relacja z trenerem i bieg sprzed zgody.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './convergence/srodowisko.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {plikiW} from './hosting/kopie.mjs'

const org='bm',rola='zawodnik'
async function studio(t){
  const s=srodowisko(t,{docelowy:true,beta:'Zamknięta Beta'})
  let g=await s.start(g=>{
    for(const id of ['ewa','piotr','tola','ola'])g.zarejestruj(SYSTEM,{id,nazwa:'Osoba '+id,dostawca:'test',podmiot:'sub-'+id})
    g.utworzOrganizacje(SYSTEM,{id:org,nazwa:'Studio',wlasciciel:'ewa'})
    for(const konto of ['piotr','tola'])g.nadajRole('ewa',{org,konto,rola:'trener'})
    g.nadajRole('ewa',{org,konto:'ola',rola})
    g.polaczZTrenerem('ewa',{org,zawodnik:'ola',trener:'piotr'})
    g.udzielZgody('ola',{org,odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  })
  const wejdz=async(id,r)=>s.wejscie({typ:'wejdz',org,rola:r,zeton:await s.zetonDla('sub-'+id)})
  return {s,g,wejscia:async()=>Promise.all([['piotr','trener'],['tola','trener'],['ola',rola],['ewa','wlasciciel']].map(async([id,r])=>(await wejdz(id,r)).s)),
    sesja:async(id,r)=>(await wejdz(id,r)).j.sesja,
    polecenie:async q=>s.wejscie({typ:'polecenie',zeton:await s.zetonDla('sub-ewa'),org,rola:'wlasciciel',q})}
}

test('IV-SHARED: drugi trener to odmowa, która niczego nie zapisuje. Wejścia i start serwera działają dalej',async t=>{
  const x=await studio(t),przed=await x.wejscia()
  assert.deepEqual(przed,[200,200,200,200])
  // Dwie karty Centrum: w obu ta sama osoba stoi na liście bez trenera.
  for(const klucz of ['druga-karta','jeszcze-raz','druga-karta']){
    const r=await x.polecenie({typ:'polacz',zawodnik:'ola',trener:'tola',klucz})
    assert.equal(r.s,409)
    assert.deepEqual(x.g.trenerzy(SYSTEM,{org,zawodnik:'ola'}),['piotr'])
    assert.deepEqual(await x.wejscia(),przed)
  }
  assert.throws(()=>x.g.polaczZTrenerem(SYSTEM,{org,zawodnik:'ola',trener:'tola'}),e=>e.kod===409,'także przy przenoszeniu danych')
  let g
  await x.s.stop()
  g=await x.s.start(()=>{})
  assert.deepEqual(await x.wejscia(),przed)
  assert.equal((await x.polecenie({typ:'zmienTrenera',zawodnik:'ola',z:'piotr',na:'tola',klucz:'zmiana'})).s,200)
  assert.deepEqual(await x.wejscia(),przed)
})

test('IV-SHARED: baza, w której druga relacja już jest, startuje. Nikt nie widzi danych tej osoby, a rozłączenie w Centrum przywraca dostęp',async t=>{
  const x=await studio(t)
  await x.s.stop()
  const db=new DatabaseSync(plikiW(x.s.katalog).genesis)
  db.exec("INSERT INTO g_relacje VALUES('bm','ola','tola','aktywna',1,"+Date.now()+")")
  db.close()
  await x.s.start(()=>{})
  assert.deepEqual(await x.wejscia(),[200,200,200,200])
  const raport=async kto=>(await x.s.post('raportTreningow',{od:'2026-12-21',do:'2026-12-27',cel:'ola'},await x.sesja(kto,'trener'))).s
  for(const kto of ['piotr','tola']){
    assert.ok([403,404].includes(await raport(kto)),kto)
    const p=await x.s.ok('panelTrenera',{},await x.sesja(kto,'trener'))
    assert.deepEqual([p.osoby.length,p.bezZgody],[0,0],kto+': nie wskazujemy, kto jest trenerem')
  }
  assert.equal((await x.polecenie({typ:'rozlacz',zawodnik:'ola',trener:'tola',klucz:'naprawa'})).s,200)
  assert.deepEqual([await raport('piotr'),await raport('tola')],[200,403])
  assert.deepEqual(await x.wejscia(),[200,200,200,200])
})

test('XXIV-01: bieg sprzed zgody, wpisany po niej, ma oznaczenie także przy pierwszej zgodzie i u nowego trenera. Kto co widzi, nie zmienia się',async t=>{
  const ms=d=>Date.UTC(2026,6,d,12)
  for(const jak of ['pierwsza','ponowna','nowy trener'])await t.test(jak,async u=>{
    const x=await swiat(u,{teraz:ms(jak==='pierwsza'?10:1),srodowisko:{beta:'Zamknięta Beta'}}),trener=jak==='nowy trener'?'tola':'piotr',q={org,odbiorca:'piotr',zakresy:['treningi']}
    if(jak==='ponowna'){x.czas(ms(2));x.g.cofnijZgody('ania',q)}
    x.czas(ms(10))
    if(jak==='ponowna')x.g.udzielZgody('ania',{...q,tekst:'proba-zgody'})
    if(trener==='tola'){
      x.g.rozlaczZTrenerem('ewa',{org,zawodnik:'ania',trener:'piotr',powod:'zmiana'})
      x.g.polaczZTrenerem('ewa',{org,zawodnik:'ania',trener})
      x.g.udzielZgody('ania',{org,odbiorca:trener,zakresy:['plan','treningi'],tekst:'proba-zgody'})
    }
    x.czas(ms(11))
    await x.s.ok('zapiszReczny',{utc:ms(5),metry:4444,czas:1600,wersja:0,potwierdzam:true},await x.wejdz('ania'))
    x.czas(ms(12))
    await x.s.ok('zapiszReczny',{utc:ms(12)-3600000,metry:5000,czas:1600,wersja:1,potwierdzam:true},await x.wejdz('ania'))
    await x.restart()
    const jej=(await x.s.ok('treningi',{},await x.wejdz('ania'))).wpisy.map(w=>[w.metry,!!w.sprzedZgody]),jego=(await x.s.ok('treningi',{cel:'ania'},await x.wejdz(trener,'trener'))).wpisy
    assert.deepEqual(jej,[[5000,false],[4444,true]])
    assert.deepEqual(jego.map(w=>w.metry),[5000,4444])
    assert.doesNotMatch(JSON.stringify(jego),/sprzedZgody/)
  })
})

test('IV-FULL: gdy w bazie zabraknie miejsca, wraca prawdziwa przyczyna, a nie błąd wycofania. Po zwolnieniu miejsca zapis działa',async t=>{
  // SQLite sam wycofuje transakcję przy braku miejsca. Drugie ROLLBACK rzucało wtedy własny błąd i zasłaniało kod 13.
  const x=await studio(t),{genesis}=await import('./genesis/genesis.mjs'),plik=plikiW(x.s.katalog).genesis
  await x.s.stop()
  const exec=DatabaseSync.prototype.exec
  let ogranicz=false
  DatabaseSync.prototype.exec=function(sql){
    if(ogranicz&&sql==='BEGIN IMMEDIATE'){ogranicz=false;exec.call(this,'PRAGMA max_page_count='+this.prepare('PRAGMA page_count').get().page_count)}
    return exec.call(this,sql)
  }
  t.after(()=>{DatabaseSync.prototype.exec=exec})
  const g=genesis(plik)
  let blad=null
  ogranicz=true
  for(let i=0;i<200&&!blad;i++)try{g.zmienOrganizacje('ewa',{org,nazwa:'Studio '+i+' '+'x'.repeat(60)})}catch(e){blad=e}
  g.zamknij()
  DatabaseSync.prototype.exec=exec
  assert.equal(blad?.errcode,13,String(blad?.message))
  const zdrowa=genesis(plik)
  zdrowa.zmienOrganizacje('ewa',{org,nazwa:'Po zwolnieniu miejsca'})
  assert.equal(zdrowa.organizacja(org).nazwa,'Po zwolnieniu miejsca')
  zdrowa.zamknij()
})
